const { app, BrowserWindow, ipcMain, dialog } = require("electron");
const path = require("path");
const { spawn } = require("child_process");
const fs = require("fs");

// Fix paths for production: binaries are unpacked from ASAR to app.asar.unpacked
function getUnpackedPath(modulePath) {
  if (app.isPackaged) {
    return modulePath.replace("app.asar", "app.asar.unpacked");
  }
  return modulePath;
}

const ffmpegPath = getUnpackedPath(require("ffmpeg-static"));
const ffprobePath = getUnpackedPath(require("ffprobe-static").path);

let mainWindow;

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 800,
    minHeight: 600,
    webPreferences: {
      nodeIntegration: false,
      contextIsolation: true,
      preload: path.join(__dirname, "preload.js"),
    },
    icon: path.join(__dirname, "build/favicon.ico"),
  });

  mainWindow.loadFile(path.join(__dirname, "index.html"));

  // Open DevTools in development
  if (process.argv.includes("--dev")) {
    mainWindow.webContents.openDevTools();
  }
}

// IPC Handlers
ipcMain.handle("select-video-file", async () => {
  const result = await dialog.showOpenDialog(mainWindow, {
    properties: ["openFile"],
    filters: [
      { name: "Video Files", extensions: ["mp4", "avi", "mov", "mkv", "webm"] },
      { name: "All Files", extensions: ["*"] }
    ]
  });

  if (!result.canceled && result.filePaths.length > 0) {
    return result.filePaths[0];
  }
  return null;
});

ipcMain.handle("get-video-info", async (event, videoPath) => {
  return new Promise((resolve, reject) => {
    const ffprobe = spawn(ffprobePath, [
      "-v", "quiet",
      "-print_format", "json",
      "-show_format",
      "-show_streams",
      videoPath
    ]);

    let output = "";
    ffprobe.stdout.on("data", (data) => {
      output += data.toString();
    });

    ffprobe.on("close", (code) => {
      if (code === 0) {
        try {
          const info = JSON.parse(output);
          const videoStream = info.streams.find(s => s.codec_type === "video");
          resolve({
            width: videoStream.width,
            height: videoStream.height,
            duration: parseFloat(info.format.duration),
            format: info.format.format_name,
            size: parseInt(info.format.size)
          });
        } catch (error) {
          reject(error);
        }
      } else {
        reject(new Error("Failed to get video info"));
      }
    });
  });
});

ipcMain.handle("generate-preview-webp", async (event, options) => {
  const { videoPath, outputPath, startTime, duration, fps, scale } = options;
  
  return new Promise((resolve, reject) => {
    const args = [
      "-ss", startTime.toString(),
      "-i", videoPath,
      "-t", duration.toString(),
      "-vf", `fps=${fps},scale=${scale}:-1:flags=lanczos`,
      "-loop", "0",
      "-y", // Overwrite output file
      outputPath
    ];

    const ffmpeg = spawn(ffmpegPath, args);
    
    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg process exited with code ${code}`));
      }
    });

    ffmpeg.stderr.on("data", (data) => {
      // Send progress updates if needed
      const output = data.toString();
      if (output.includes("time=")) {
        // Parse progress and send to renderer
        mainWindow.webContents.send("ffmpeg-progress", output);
      }
    });
  });
});

ipcMain.handle("extract-preview-images", async (event, options) => {
  const { videoPath, outputDir, fps } = options;
  
  return new Promise((resolve, reject) => {
    // Ensure output directory exists
    if (!fs.existsSync(outputDir)) {
      fs.mkdirSync(outputDir, { recursive: true });
    }

    const args = [
      "-i", videoPath,
      "-vf", `fps=${fps}`,
      "-y",
      path.join(outputDir, "frame_%03d.jpg")
    ];

    const ffmpeg = spawn(ffmpegPath, args);
    
    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(outputDir);
      } else {
        reject(new Error(`FFmpeg process exited with code ${code}`));
      }
    });

    ffmpeg.stderr.on("data", (data) => {
      mainWindow.webContents.send("ffmpeg-progress", data.toString());
    });
  });
});

ipcMain.handle("scale-video", async (event, options) => {
  const { videoPath, outputPath, targetHeight } = options;
  
  return new Promise((resolve, reject) => {
    const args = [
      "-i", videoPath,
      "-vf", `scale=-2:${targetHeight}`,
      "-c:a", "copy",
      "-y",
      outputPath
    ];

    const ffmpeg = spawn(ffmpegPath, args);
    
    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg process exited with code ${code}`));
      }
    });

    ffmpeg.stderr.on("data", (data) => {
      mainWindow.webContents.send("ffmpeg-progress", data.toString());
    });
  });
});

ipcMain.handle("add-watermark", async (event, options) => {
  const { videoPath, outputPath, watermarks } = options;
  
  return new Promise((resolve, reject) => {
    // Build filter complex string for multiple watermarks
    let filterComplex = watermarks.map(w => {
      return `drawtext=text='${w.text}':fontfile='${w.fontPath}':x=${w.x}:y=${w.y}:fontsize=${w.fontSize}:fontcolor=${w.color}:shadowx=2:shadowy=2`;
    }).join(", ");

    const args = [
      "-i", videoPath,
      "-filter_complex", filterComplex,
      "-c:a", "copy",
      "-y",
      outputPath
    ];

    const ffmpeg = spawn(ffmpegPath, args);
    
    ffmpeg.on("close", (code) => {
      if (code === 0) {
        resolve(outputPath);
      } else {
        reject(new Error(`FFmpeg process exited with code ${code}`));
      }
    });

    ffmpeg.stderr.on("data", (data) => {
      mainWindow.webContents.send("ffmpeg-progress", data.toString());
    });
  });
});

app.whenReady().then(createWindow);

app.on("window-all-closed", () => {
  if (process.platform !== "darwin") {
    app.quit();
  }
});

app.on("activate", () => {
  if (BrowserWindow.getAllWindows().length === 0) {
    createWindow();
  }
});
