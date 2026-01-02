// Global variables
let currentVideoPath = null;
let currentVideoInfo = null;
let watermarkCount = 0;

// DOM elements
const fileUploadArea = document.getElementById('fileUploadArea');
const selectFileBtn = document.getElementById('selectFileBtn');
const videoInfo = document.getElementById('videoInfo');
const videoResolution = document.getElementById('videoResolution');
const videoDuration = document.getElementById('videoDuration');
const videoFormat = document.getElementById('videoFormat');
const videoSize = document.getElementById('videoSize');
const resolutionOptions = document.getElementById('resolutionOptions');

// Preview elements
const previewStartTime = document.getElementById('previewStartTime');
const previewDuration = document.getElementById('previewDuration');
const previewFps = document.getElementById('previewFps');
const previewScale = document.getElementById('previewScale');
const generatePreviewBtn = document.getElementById('generatePreviewBtn');
const imageExtractionFps = document.getElementById('imageExtractionFps');
const extractImagesBtn = document.getElementById('extractImagesBtn');

// Scaling elements
const scaleVideoBtn = document.getElementById('scaleVideoBtn');

// Watermark elements
const watermarkContainer = document.getElementById('watermarkContainer');
const addWatermarkBtn = document.getElementById('addWatermarkBtn');
const applyWatermarksBtn = document.getElementById('applyWatermarksBtn');

// Progress elements
const progressContainer = document.getElementById('progressContainer');
const progressFill = document.getElementById('progressFill');
const progressText = document.getElementById('progressText');
const statusContainer = document.getElementById('statusContainer');
const previewContainer = document.getElementById('previewContainer');

// Utility functions
function formatFileSize(bytes) {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

function formatDuration(seconds) {
    const hours = Math.floor(seconds / 3600);
    const minutes = Math.floor((seconds % 3600) / 60);
    const secs = Math.floor(seconds % 60);
    
    if (hours > 0) {
        return `${hours}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`;
    }
    return `${minutes}:${secs.toString().padStart(2, '0')}`;
}

function showStatus(message, type = 'info') {
    const statusDiv = document.createElement('div');
    statusDiv.className = `status-message status-${type}`;
    statusDiv.textContent = message;
    
    statusContainer.appendChild(statusDiv);
    
    // Auto-remove after 5 seconds
    setTimeout(() => {
        if (statusDiv.parentNode) {
            statusDiv.parentNode.removeChild(statusDiv);
        }
    }, 5000);
}

function showProgress(show = true) {
    progressContainer.style.display = show ? 'block' : 'none';
    if (!show) {
        progressFill.style.width = '0%';
        progressText.textContent = 'Processing...';
    }
}

function updateProgress(percentage, text) {
    progressFill.style.width = `${percentage}%`;
    progressText.textContent = text;
}

// File selection handlers
selectFileBtn.addEventListener('click', async () => {
    try {
        const filePath = await window.electronAPI.selectVideoFile();
        if (filePath) {
            await loadVideoFile(filePath);
        }
    } catch (error) {
        showStatus(`Error selecting file: ${error.message}`, 'error');
    }
});

fileUploadArea.addEventListener('click', () => {
    selectFileBtn.click();
});

// Drag and drop handlers
fileUploadArea.addEventListener('dragover', (e) => {
    e.preventDefault();
    fileUploadArea.classList.add('dragover');
});

fileUploadArea.addEventListener('dragleave', () => {
    fileUploadArea.classList.remove('dragover');
});

fileUploadArea.addEventListener('drop', async (e) => {
    e.preventDefault();
    fileUploadArea.classList.remove('dragover');
    
    const files = e.dataTransfer.files;
    if (files.length > 0) {
        await loadVideoFile(files[0].path);
    }
});

// Load video file and get info
async function loadVideoFile(filePath) {
    try {
        showProgress(true);
        updateProgress(20, 'Loading video information...');
        
        currentVideoPath = filePath;
        currentVideoInfo = await window.electronAPI.getVideoInfo(filePath);
        
        // Update UI with video info
        videoResolution.textContent = `${currentVideoInfo.width}x${currentVideoInfo.height}`;
        videoDuration.textContent = formatDuration(currentVideoInfo.duration);
        videoFormat.textContent = currentVideoInfo.format;
        videoSize.textContent = formatFileSize(currentVideoInfo.size);
        
        videoInfo.style.display = 'block';
        
        // Update preview start time max value
        previewStartTime.max = Math.floor(currentVideoInfo.duration - 1);
        
        // Generate resolution options
        generateResolutionOptions();
        
        // Enable buttons
        enableButtons();
        
        updateProgress(100, 'Video loaded successfully!');
        showStatus(`Video loaded: ${filePath.split('\\').pop()}`, 'success');
        
        setTimeout(() => showProgress(false), 1000);
        
    } catch (error) {
        showProgress(false);
        showStatus(`Error loading video: ${error.message}`, 'error');
    }
}

function generateResolutionOptions() {
    const currentHeight = currentVideoInfo.height;
    const standardResolutions = [2160, 1440, 1080, 720, 480, 360, 240];
    
    resolutionOptions.innerHTML = '';
    
    standardResolutions.forEach(height => {
        if (height < currentHeight) {
            const checkboxItem = document.createElement('div');
            checkboxItem.className = 'checkbox-item';
            
            const checkbox = document.createElement('input');
            checkbox.type = 'checkbox';
            checkbox.id = `res_${height}`;
            checkbox.value = height;
            
            const label = document.createElement('label');
            label.htmlFor = `res_${height}`;
            label.textContent = `${height}p`;
            
            checkboxItem.appendChild(checkbox);
            checkboxItem.appendChild(label);
            resolutionOptions.appendChild(checkboxItem);
        }
    });
}

function enableButtons() {
    generatePreviewBtn.disabled = false;
    extractImagesBtn.disabled = false;
    scaleVideoBtn.disabled = false;
    applyWatermarksBtn.disabled = false;
}

// Preview generation
generatePreviewBtn.addEventListener('click', async () => {
    try {
        const startTime = parseInt(previewStartTime.value);
        const duration = parseInt(previewDuration.value);
        const fps = parseInt(previewFps.value);
        const scale = parseInt(previewScale.value);
        
        if (startTime >= currentVideoInfo.duration) {
            showStatus('Start time cannot be greater than video duration', 'error');
            return;
        }
        
        showProgress(true);
        updateProgress(0, 'Generating Video preview...');
        
        const videoDir = currentVideoPath.substring(0, currentVideoPath.lastIndexOf('\\'));
        const outputPath = `${videoDir}\\preview.webp`;
        
        const result = await window.electronAPI.generatePreviewWebp({
            videoPath: currentVideoPath,
            outputPath: outputPath,
            startTime: startTime,
            duration: duration,
            fps: fps,
            scale: scale
        });
        
        updateProgress(100, 'Video preview generated!');
        showStatus('Video preview generated successfully!', 'success');
        
        // Add to preview container
        addPreviewItem(result, 'Video Preview');
        
        setTimeout(() => showProgress(false), 1000);
        
    } catch (error) {
        showProgress(false);
        showStatus(`Error generating preview: ${error.message}`, 'error');
    }
});

// Image extraction
extractImagesBtn.addEventListener('click', async () => {
    try {
        const fps = imageExtractionFps.value;
        
        showProgress(true);
        updateProgress(0, 'Extracting preview images...');
        
        const videoDir = currentVideoPath.substring(0, currentVideoPath.lastIndexOf('\\'));
        const outputDir = `${videoDir}\\preview`;
        
        const result = await window.electronAPI.extractPreviewImages({
            videoPath: currentVideoPath,
            outputDir: outputDir,
            fps: fps
        });
        
        updateProgress(100, 'Images extracted!');
        showStatus(`Images extracted to: ${result}`, 'success');
        
        setTimeout(() => showProgress(false), 1000);
        
    } catch (error) {
        showProgress(false);
        showStatus(`Error extracting images: ${error.message}`, 'error');
    }
});

// Video scaling
scaleVideoBtn.addEventListener('click', async () => {
    try {
        const selectedResolutions = Array.from(resolutionOptions.querySelectorAll('input[type="checkbox"]:checked'))
            .map(checkbox => parseInt(checkbox.value));
        
        if (selectedResolutions.length === 0) {
            showStatus('Please select at least one resolution', 'error');
            return;
        }
        
        showProgress(true);
        
        const videoDir = currentVideoPath.substring(0, currentVideoPath.lastIndexOf('\\'));
        const videoName = currentVideoPath.substring(currentVideoPath.lastIndexOf('\\') + 1, currentVideoPath.lastIndexOf('.'));
        const videoExt = currentVideoPath.substring(currentVideoPath.lastIndexOf('.'));
        
        for (let i = 0; i < selectedResolutions.length; i++) {
            const resolution = selectedResolutions[i];
            const outputPath = `${videoDir}\\${videoName}_${resolution}p${videoExt}`;
            
            updateProgress((i / selectedResolutions.length) * 100, `Scaling to ${resolution}p...`);
            
            await window.electronAPI.scaleVideo({
                videoPath: currentVideoPath,
                outputPath: outputPath,
                targetHeight: resolution
            });
        }
        
        updateProgress(100, 'All videos scaled successfully!');
        showStatus(`Videos scaled to ${selectedResolutions.join(', ')}p`, 'success');
        
        setTimeout(() => showProgress(false), 1000);
        
    } catch (error) {
        showProgress(false);
        showStatus(`Error scaling video: ${error.message}`, 'error');
    }
});

// Watermark functionality
addWatermarkBtn.addEventListener('click', () => {
    addWatermarkSection();
});

function addWatermarkSection() {
    watermarkCount++;
    
    const watermarkSection = document.createElement('div');
    watermarkSection.className = 'watermark-section';
    watermarkSection.id = `watermark_${watermarkCount}`;
    
    watermarkSection.innerHTML = `
        <div class="watermark-header">
            <h4>Watermark ${watermarkCount}</h4>
            <button class="remove-watermark" onclick="removeWatermark(${watermarkCount})">Remove</button>
        </div>
        
        <div class="form-group">
            <label>Text:</label>
            <input type="text" class="form-control watermark-text" placeholder="Enter watermark text">
        </div>
        
        <div class="form-group">
            <label>Position:</label>
            <select class="form-control watermark-position">
                <option value="top-left">Top Left</option>
                <option value="top-right">Top Right</option>
                <option value="bottom-left">Bottom Left</option>
                <option value="bottom-right">Bottom Right</option>
                <option value="center">Center</option>
                <option value="top-center">Top Center</option>
                <option value="bottom-center">Bottom Center</option>
                <option value="moving">Moving (left to right)</option>
            </select>
        </div>
        
        <div class="form-group">
            <label>Font Size:</label>
            <input type="number" class="form-control watermark-fontsize" value="36" min="12" max="200">
        </div>
        
        <div class="form-group">
            <label>Color:</label>
            <select class="form-control watermark-color">
                <option value="white">White</option>
                <option value="black">Black</option>
                <option value="red">Red</option>
                <option value="blue">Blue</option>
                <option value="green">Green</option>
                <option value="yellow">Yellow</option>
                <option value="orange">Orange</option>
                <option value="purple">Purple</option>
            </select>
        </div>
    `;
    
    watermarkContainer.appendChild(watermarkSection);
}

function removeWatermark(id) {
    const watermarkSection = document.getElementById(`watermark_${id}`);
    if (watermarkSection) {
        watermarkSection.remove();
    }
}

// Apply watermarks
applyWatermarksBtn.addEventListener('click', async () => {
    try {
        const watermarkSections = watermarkContainer.querySelectorAll('.watermark-section');
        
        if (watermarkSections.length === 0) {
            showStatus('Please add at least one watermark', 'error');
            return;
        }
        
        const watermarks = [];
        
        watermarkSections.forEach(section => {
            const text = section.querySelector('.watermark-text').value;
            const position = section.querySelector('.watermark-position').value;
            const fontSize = section.querySelector('.watermark-fontsize').value;
            const color = section.querySelector('.watermark-color').value;
            
            if (text.trim()) {
                const watermark = {
                    text: text,
                    fontSize: fontSize,
                    color: color,
                    fontPath: 'C\\\\:/Windows/Fonts/arial.ttf'
                };
                
                // Set position coordinates
                switch (position) {
                    case 'top-left':
                        watermark.x = '10';
                        watermark.y = '50';
                        break;
                    case 'top-right':
                        watermark.x = 'w-tw-10';
                        watermark.y = '50';
                        break;
                    case 'bottom-left':
                        watermark.x = '10';
                        watermark.y = 'h-th-10';
                        break;
                    case 'bottom-right':
                        watermark.x = 'w-tw-10';
                        watermark.y = 'h-th-10';
                        break;
                    case 'center':
                        watermark.x = '(w-tw)/2';
                        watermark.y = '(h-th)/2';
                        break;
                    case 'top-center':
                        watermark.x = '(w-tw)/2';
                        watermark.y = '50';
                        break;
                    case 'bottom-center':
                        watermark.x = '(w-tw)/2';
                        watermark.y = 'h-th-10';
                        break;
                    case 'moving':
                        watermark.x = 'w-mod(t*100\\,w+tw)';
                        watermark.y = '50';
                        break;
                }
                
                watermarks.push(watermark);
            }
        });
        
        if (watermarks.length === 0) {
            showStatus('Please enter text for at least one watermark', 'error');
            return;
        }
        
        showProgress(true);
        updateProgress(0, 'Applying watermarks...');
        
        const videoDir = currentVideoPath.substring(0, currentVideoPath.lastIndexOf('\\'));
        const videoName = currentVideoPath.substring(currentVideoPath.lastIndexOf('\\') + 1, currentVideoPath.lastIndexOf('.'));
        const videoExt = currentVideoPath.substring(currentVideoPath.lastIndexOf('.'));
        const outputPath = `${videoDir}\\${videoName}_watermarked${videoExt}`;
        
        const result = await window.electronAPI.addWatermark({
            videoPath: currentVideoPath,
            outputPath: outputPath,
            watermarks: watermarks
        });
        
        updateProgress(100, 'Watermarks applied!');
        showStatus('Watermarks applied successfully!', 'success');
        
        setTimeout(() => showProgress(false), 1000);
        
    } catch (error) {
        showProgress(false);
        showStatus(`Error applying watermarks: ${error.message}`, 'error');
    }
});

// Add preview item to container
function addPreviewItem(filePath, title) {
    const previewItem = document.createElement('div');
    previewItem.className = 'preview-item';
    
    const img = document.createElement('img');
    img.src = `file://${filePath}`;
    img.alt = title;
    
    const titleElement = document.createElement('h4');
    titleElement.textContent = title;
    titleElement.style.marginTop = '10px';
    titleElement.style.color = 'var(--text-main)';
    
    previewItem.appendChild(img);
    previewItem.appendChild(titleElement);
    
    // Clear placeholder text if this is the first preview
    if (previewContainer.children.length === 1 && previewContainer.children[0].tagName === 'P') {
        previewContainer.innerHTML = '';
    }
    
    previewContainer.appendChild(previewItem);
}

// Progress listener
window.electronAPI.onFFmpegProgress((event, data) => {
    // Parse FFmpeg progress output if needed
    console.log('FFmpeg progress:', data);
});

// Add initial watermark section
addWatermarkSection();

// Initialize
showStatus('Welcome to Video Converter Pro! Select a video file to get started.', 'info');
