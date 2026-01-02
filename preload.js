const { contextBridge, ipcRenderer } = require("electron");

// Expose protected methods that allow the renderer process to use
// the ipcRenderer without exposing the entire object
contextBridge.exposeInMainWorld("electronAPI", {
  // File operations
  selectVideoFile: () => ipcRenderer.invoke("select-video-file"),
  getVideoInfo: (videoPath) => ipcRenderer.invoke("get-video-info", videoPath),
  
  // Video processing operations
  generatePreviewWebp: (options) => ipcRenderer.invoke("generate-preview-webp", options),
  extractPreviewImages: (options) => ipcRenderer.invoke("extract-preview-images", options),
  scaleVideo: (options) => ipcRenderer.invoke("scale-video", options),
  addWatermark: (options) => ipcRenderer.invoke("add-watermark", options),
  
  // Progress updates
  onFFmpegProgress: (callback) => {
    ipcRenderer.on("ffmpeg-progress", callback);
  },
  removeFFmpegProgressListener: (callback) => {
    ipcRenderer.removeListener("ffmpeg-progress", callback);
  }
});
