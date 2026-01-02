# Video Converter Pro

A professional Electron application for video processing using FFmpeg with a beautiful, modern interface.

## Features

### 🎬 Video Processing Capabilities
- **WebP Preview Generation**: Create animated WebP previews with customizable start time, duration, FPS, and scale
- **Image Extraction**: Extract preview images as JPG files with configurable frame rate
- **Video Scaling**: Scale videos to multiple resolutions (360p, 480p, 720p, etc.) - only shows resolutions lower than the original
- **Watermark Support**: Add multiple watermarks with various positioning options and animations

### 🎨 User Interface
- Modern, responsive design with gradient backgrounds
- Drag-and-drop file upload
- Real-time progress tracking
- Preview display for generated content
- Status notifications for all operations

### 🔧 Technical Features
- Built with Electron for cross-platform compatibility
- Uses FFmpeg for professional video processing
- Secure IPC communication between main and renderer processes
- Automatic video information detection (resolution, duration, format, file size)

## Installation

1. **Install Dependencies**:
   ```bash
   npm install
   ```

2. **Run the Application**:
   ```bash
   npm start
   ```

3. **Development Mode** (with DevTools):
   ```bash
   npm run dev
   ```

## Usage Guide

### 1. Select Video File
- Click "Select Video File" or drag and drop a video file
- Supported formats: MP4, AVI, MOV, MKV, WebM
- Video information will be automatically displayed

### 2. Generate WebP Preview
- **Start Time**: Set the starting point in seconds (default: 600)
- **Duration**: Set preview length in seconds (default: 20)
- **FPS**: Set frames per second (default: 10)
- **Scale Width**: Set preview width in pixels (default: 320)
- Click "Generate WebP Preview" to create an animated preview

### 3. Extract Preview Images
- **FPS Setting**: Use format like "1/60" for 1 image per 60 seconds
- Images are saved in a "preview" folder next to your video
- Files are named as frame_001.jpg, frame_002.jpg, etc.

### 4. Scale Video
- Available resolutions are automatically calculated based on your video's resolution
- Only shows resolutions lower than the original (e.g., if your video is 1080p, you can scale to 720p, 480p, 360p)
- Select multiple resolutions to create multiple scaled versions
- Scaled videos are saved with resolution suffix (e.g., video_720p.mp4)

### 5. Add Watermarks
- Click "Add Watermark" to create a new watermark section
- **Text**: Enter your watermark text
- **Position Options**:
  - Top Left, Top Right, Bottom Left, Bottom Right
  - Center, Top Center, Bottom Center
  - Moving (animated left-to-right scrolling)
- **Font Size**: Adjust text size (12-200px)
- **Color**: Choose from predefined colors
- Add multiple watermarks for complex layouts
- Watermarked video is saved with "_watermarked" suffix

## FFmpeg Commands Used

The application uses these FFmpeg commands internally:

### WebP Preview Generation
```bash
ffmpeg -ss {startTime} -i {input} -t {duration} -vf "fps={fps},scale={width}:-1:flags=lanczos" -loop 0 {output}.webp
```

### Image Extraction
```bash
ffmpeg -i {input} -vf "fps={fps}" ./preview/frame_%03d.jpg
```

### Video Scaling
```bash
ffmpeg -i {input} -vf "scale=-2:{height}" -c:a copy {output}
```

### Watermark Application
```bash
ffmpeg -i {input} -filter_complex "drawtext=text='{text}':fontfile='C\\:/Windows/Fonts/arial.ttf':x={x}:y={y}:fontsize={size}:fontcolor={color}:shadowx=2:shadowy=2" -c:a copy {output}
```

## File Structure

```
video-convertor/
├── main.js          # Electron main process
├── preload.js       # Secure IPC bridge
├── index.html       # UI layout and styling
├── renderer.js      # Frontend JavaScript logic
├── package.json     # Dependencies and scripts
└── README.md        # This file
```

## Dependencies

- **electron**: Cross-platform desktop app framework
- **ffmpeg-static**: Bundled FFmpeg binary
- **ffprobe-static**: Bundled FFprobe binary for video analysis

## Output Files

All processed files are saved in the same directory as your input video:

- **WebP Preview**: `preview.webp`
- **Preview Images**: `preview/frame_001.jpg`, `frame_002.jpg`, etc.
- **Scaled Videos**: `{filename}_360p.mp4`, `{filename}_720p.mp4`, etc.
- **Watermarked Video**: `{filename}_watermarked.mp4`

## Tips

1. **Start Time Selection**: Use the video duration information to choose appropriate start times for previews
2. **Preview Quality**: Lower FPS and smaller scale create smaller file sizes
3. **Batch Processing**: Select multiple resolutions to create all scaled versions at once
4. **Watermark Positioning**: Use "Moving" position for eye-catching animated watermarks
5. **File Management**: The app creates files in the same folder as your input video for easy organization

## Troubleshooting

- **FFmpeg Errors**: Check that your video file is not corrupted and in a supported format
- **Permission Issues**: Ensure the application has write permissions to the video's directory
- **Large Files**: Processing very large videos may take significant time
- **Memory Usage**: Close other applications when processing large videos

## License

ISC License - Feel free to modify and distribute as needed.
