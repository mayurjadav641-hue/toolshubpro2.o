// ==========================================
// CORE STATE CONTROLLER
// ==========================================
let originalImage = null;
let originalFileName = "";
let originalFileType = "";
let originalFileSize = 0;
let activeTool = "compress"; // compress, resize, crop, convert

// ==========================================
// THEME SYNC ENGINE
// ==========================================
function initTheme() {
  const htmlElement = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = document.getElementById('theme-sun');
  const moonIcon = document.getElementById('theme-moon');

  if (!themeToggle || !sunIcon || !moonIcon) return;

  const savedTheme = localStorage.getItem('theme') || 'dark';
  
  if (savedTheme === 'dark') {
    htmlElement.classList.add('dark');
    sunIcon.classList.remove('hidden');
    moonIcon.classList.add('hidden');
  } else {
    htmlElement.classList.remove('dark');
    sunIcon.classList.add('hidden');
    moonIcon.classList.remove('hidden');
  }

  themeToggle.addEventListener('click', () => {
    const isDark = htmlElement.classList.contains('dark');
    if (isDark) {
      htmlElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
      showToast('Switched to Light Mode', 'info');
    } else {
      htmlElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
      showToast('Switched to Dark Mode', 'info');
    }
  });
}

// ==========================================
// PREMIUM CUSTOM TOAST NOTIFICATION HUB
// ==========================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border text-sm font-medium shadow-2xl pointer-events-auto transform translate-y-2 opacity-0 transition-all duration-300 ${
    type === 'success' 
      ? 'border-emerald-500/25 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
      : type === 'error'
      ? 'border-rose-500/25 dark:border-rose-500/20 text-rose-600 dark:text-rose-400'
      : 'border-blue-500/25 dark:border-blue-500/20 text-blue-600 dark:text-blue-400'
  }`;

  const iconMarkup = type === 'success' 
    ? `<svg class="w-5 h-5 shrink-0 text-emerald-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`
    : type === 'error'
    ? `<svg class="w-5 h-5 shrink-0 text-rose-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`
    : `<svg class="w-5 h-5 shrink-0 text-blue-500" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>`;

  toast.innerHTML = `
    ${iconMarkup}
    <span class="flex-1">${message}</span>
    <button class="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 focus:outline-none shrink-0 cursor-pointer">
      <svg class="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5"><path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" /></svg>
    </button>
  `;

  const closeBtn = toast.querySelector('button');
  if (closeBtn) {
    closeBtn.addEventListener('click', () => {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    });
  }

  container.appendChild(toast);

  requestAnimationFrame(() => {
    toast.classList.remove('translate-y-2', 'opacity-0');
  });

  setTimeout(() => {
    if (toast.parentNode) {
      toast.classList.add('opacity-0', 'translate-y-2');
      setTimeout(() => toast.remove(), 300);
    }
  }, 4500);
}

// ==========================================
// BYTE FORMATTER UTILITY
// ==========================================
function formatBytes(bytes) {
  if (bytes === 0) return '0.00 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

// ==========================================
// CANVAS PREVIEW RENDERER
// ==========================================
function renderPreview() {
  if (!originalImage) return;

  const canvas = document.getElementById('preview-canvas');
  if (!canvas) return;

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  // Let display dimensions match visual boundaries while retaining high scale
  let targetWidth = originalImage.naturalWidth;
  let targetHeight = originalImage.naturalHeight;

  // Set physical drawing boundaries
  canvas.width = targetWidth;
  canvas.height = targetHeight;

  // Draw full image
  ctx.clearRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(originalImage, 0, 0, canvas.width, canvas.height);

  // Update visual Metrics indicators in preview bar
  updateMetricsDisplay();
  
  // Refresh Crop Overlay Box placement
  updateCropOverlay();
}

// ==========================================
// METRICS & ESTIMATES CALCULATOR
// ==========================================
function updateMetricsDisplay() {
  if (!originalImage) return;

  const metricRes = document.getElementById('metric-resolution');
  const metricWeight = document.getElementById('metric-weight');
  if (!metricRes || !metricWeight) return;

  let outW = originalImage.naturalWidth;
  let outH = originalImage.naturalHeight;
  let outSize = originalFileSize;
  let percentDiff = 0;

  if (activeTool === "compress") {
    // Quality slider estimates lossy reduction
    const quality = parseInt(document.getElementById('input-quality').value, 10);
    const scaleFactor = (quality / 100);
    
    // Smooth estimation curve for file sizes
    outSize = Math.round(originalFileSize * (0.15 + (scaleFactor * scaleFactor * 0.85)));
    percentDiff = Math.round(((outSize - originalFileSize) / originalFileSize) * 100);
  } else if (activeTool === "resize") {
    // Resolution scaling estimates raw size
    const resizeW = parseInt(document.getElementById('resize-width').value, 10) || outW;
    const resizeH = parseInt(document.getElementById('resize-height').value, 10) || outH;
    outW = resizeW;
    outH = resizeH;

    const areaFactor = (resizeW * resizeH) / (originalImage.naturalWidth * originalImage.naturalHeight);
    outSize = Math.round(originalFileSize * areaFactor);
    percentDiff = Math.round(((outSize - originalFileSize) / originalFileSize) * 100);
  } else if (activeTool === "crop") {
    // Cropping reduction calculation
    const cropWPercent = parseInt(document.getElementById('crop-slider-w').value, 10);
    const cropHPercent = parseInt(document.getElementById('crop-slider-h').value, 10);
    
    outW = Math.round(originalImage.naturalWidth * (cropWPercent / 100));
    outH = Math.round(originalImage.naturalHeight * (cropHPercent / 100));

    const areaFactor = (cropWPercent * cropHPercent) / 10000;
    outSize = Math.round(originalFileSize * areaFactor);
    percentDiff = Math.round(((outSize - originalFileSize) / originalFileSize) * 100);
  } else if (activeTool === "convert") {
    // Format change size estimate conversions
    const targetFormat = document.getElementById('convert-format').value;
    if (targetFormat === 'png') {
      outSize = Math.round(originalFileSize * 1.3); // PNG is generally heavier than compressed JPG
    } else if (targetFormat === 'webp') {
      outSize = Math.round(originalFileSize * 0.7); // WebP is tighter
    } else if (targetFormat === 'jpeg') {
      outSize = Math.round(originalFileSize * 0.85);
    } else {
      outSize = originalFileSize;
    }
    percentDiff = Math.round(((outSize - originalFileSize) / originalFileSize) * 100);
  } else if (activeTool === "bg-remover") {
    outSize = Math.round(originalFileSize * 0.65);
    percentDiff = Math.round(((outSize - originalFileSize) / originalFileSize) * 100);
  }

  // Formatting strings
  metricRes.innerText = `${outW} x ${outH} px`;
  
  const formattedSize = formatBytes(outSize);
  const ratioText = percentDiff < 0 
    ? `<span class="text-emerald-500 font-semibold text-xs ml-1">(${percentDiff}%)</span>`
    : percentDiff > 0
    ? `<span class="text-amber-500 font-semibold text-xs ml-1">(+${percentDiff}%)</span>`
    : `<span class="text-slate-400 font-semibold text-xs ml-1">(0%)</span>`;
  
  metricWeight.innerHTML = `${formattedSize} ${ratioText}`;
}

// ==========================================
// CROP BOX OVERLAY SYNC ENGINE
// ==========================================
function updateCropOverlay() {
  const overlayBox = document.getElementById('crop-overlay-box');
  const canvas = document.getElementById('preview-canvas');
  const viewport = document.getElementById('canvas-viewport');

  if (!overlayBox || !canvas || !viewport || !originalImage) return;

  if (activeTool !== 'crop') {
    overlayBox.classList.add('hidden');
    return;
  }

  overlayBox.classList.remove('hidden');

  // Sliders values
  const offX = parseInt(document.getElementById('crop-slider-x').value, 10);
  const offY = parseInt(document.getElementById('crop-slider-y').value, 10);
  const cropW = parseInt(document.getElementById('crop-slider-w').value, 10);
  const cropH = parseInt(document.getElementById('crop-slider-h').value, 10);

  // Get display dimensions of canvas inside viewport container
  const canvasRect = canvas.getBoundingClientRect();
  const viewportRect = viewport.getBoundingClientRect();

  // Position relative to viewport container
  const leftOffset = canvasRect.left - viewportRect.left;
  const topOffset = canvasRect.top - viewportRect.top;

  // Convert percentage sliders to relative pixel dimensions of the display canvas
  const boxX = leftOffset + (canvasRect.width * (offX / 100));
  const boxY = topOffset + (canvasRect.height * (offY / 100));
  const boxW = canvasRect.width * (cropW / 100);
  const boxH = canvasRect.height * (cropH / 100);

  // Apply absolute positioning styles
  overlayBox.style.left = `${boxX}px`;
  overlayBox.style.top = `${boxY}px`;
  overlayBox.style.width = `${boxW}px`;
  overlayBox.style.height = `${boxH}px`;
}

// ==========================================
// CROP SPECIFIC VALUE SYNC
// ==========================================
function setupCropSliders() {
  const sliders = ['crop-slider-x', 'crop-slider-y', 'crop-slider-w', 'crop-slider-h'];
  const presets = document.querySelectorAll('.crop-ratio-btn');

  sliders.forEach(id => {
    const el = document.getElementById(id);
    if (!el) return;

    el.addEventListener('input', () => {
      // Bounds protection: Offset + Crop size must not overflow 100% boundary
      const offX = parseInt(document.getElementById('crop-slider-x').value, 10);
      const offY = parseInt(document.getElementById('crop-slider-y').value, 10);
      const cropW = parseInt(document.getElementById('crop-slider-w').value, 10);
      const cropH = parseInt(document.getElementById('crop-slider-h').value, 10);

      if (id === 'crop-slider-x' && (offX + cropW > 100)) {
        document.getElementById('crop-slider-w').value = 100 - offX;
      }
      if (id === 'crop-slider-y' && (offY + cropH > 100)) {
        document.getElementById('crop-slider-h').value = 100 - offY;
      }
      if (id === 'crop-slider-w' && (offX + cropW > 100)) {
        document.getElementById('crop-slider-x').value = 100 - cropW;
      }
      if (id === 'crop-slider-h' && (offY + cropH > 100)) {
        document.getElementById('crop-slider-y').value = 100 - cropH;
      }

      // Update Slider Labels
      document.getElementById('crop-label-x').innerText = `Offset X: ${document.getElementById('crop-slider-x').value}%`;
      document.getElementById('crop-label-y').innerText = `Offset Y: ${document.getElementById('crop-slider-y').value}%`;
      document.getElementById('crop-label-w').innerText = `Width: ${document.getElementById('crop-slider-w').value}%`;
      document.getElementById('crop-label-h').innerText = `Height: ${document.getElementById('crop-slider-h').value}%`;

      updateMetricsDisplay();
      updateCropOverlay();
    });
  });

  // Aspect ratio presets
  presets.forEach(btn => {
    btn.addEventListener('click', () => {
      presets.forEach(b => b.classList.remove('active'));
      btn.classList.add('active');

      const ratio = btn.getAttribute('data-ratio');
      if (ratio === 'free') {
        // Unlock inputs
        showToast('Aspect Ratio Lock Released', 'info');
      } else {
        // Enforce locked ratio on width and height sliders
        const numericRatio = parseFloat(ratio);
        const originalRatio = originalImage.naturalWidth / originalImage.naturalHeight;
        
        // Determine constrained settings
        if (numericRatio === 1) { // Square
          document.getElementById('crop-slider-x').value = 10;
          document.getElementById('crop-slider-y').value = 10;
          
          if (originalRatio > 1) {
            // Wider image: Crop height can be e.g. 80%, width matches
            const heightPercent = 80;
            const widthPercent = Math.round((heightPercent / originalRatio));
            document.getElementById('crop-slider-w').value = widthPercent;
            document.getElementById('crop-slider-h').value = heightPercent;
          } else {
            // Taller image: Crop width can be 80%
            const widthPercent = 80;
            const heightPercent = Math.round((widthPercent * originalRatio));
            document.getElementById('crop-slider-w').value = widthPercent;
            document.getElementById('crop-slider-h').value = heightPercent;
          }
        } else {
          // Other visual presets (16:9, 4:3)
          document.getElementById('crop-slider-x').value = 5;
          document.getElementById('crop-slider-y').value = 5;
          
          const targetWPercent = 80;
          const targetHPercent = Math.round(targetWPercent * (originalRatio / numericRatio));
          
          document.getElementById('crop-slider-w').value = Math.min(targetWPercent, 90);
          document.getElementById('crop-slider-h').value = Math.min(targetHPercent, 90);
        }

        // Trigger updates
        document.getElementById('crop-label-x').innerText = `Offset X: ${document.getElementById('crop-slider-x').value}%`;
        document.getElementById('crop-label-y').innerText = `Offset Y: ${document.getElementById('crop-slider-y').value}%`;
        document.getElementById('crop-label-w').innerText = `Width: ${document.getElementById('crop-slider-w').value}%`;
        document.getElementById('crop-label-h').innerText = `Height: ${document.getElementById('crop-slider-h').value}%`;

        showToast(`Aspect Ratio Locked: ${btn.innerText}`, 'success');
      }

      updateMetricsDisplay();
      updateCropOverlay();
    });
  });
}

// ==========================================
// RESIZER SPECIFIC ASPECT LOCKED CONTROL
// ==========================================
function setupResizeControls() {
  const widthInput = document.getElementById('resize-width');
  const heightInput = document.getElementById('resize-height');
  const aspectLock = document.getElementById('resize-aspect-ratio');

  if (!widthInput || !heightInput || !aspectLock) return;

  widthInput.addEventListener('input', () => {
    if (aspectLock.checked && originalImage) {
      const originalRatio = originalImage.naturalWidth / originalImage.naturalHeight;
      const targetW = parseInt(widthInput.value, 10) || 0;
      if (targetW > 0) {
        heightInput.value = Math.round(targetW / originalRatio);
      }
    }
    updateMetricsDisplay();
  });

  heightInput.addEventListener('input', () => {
    if (aspectLock.checked && originalImage) {
      const originalRatio = originalImage.naturalWidth / originalImage.naturalHeight;
      const targetH = parseInt(heightInput.value, 10) || 0;
      if (targetH > 0) {
        widthInput.value = Math.round(targetH * originalRatio);
      }
    }
    updateMetricsDisplay();
  });

  aspectLock.addEventListener('change', () => {
    if (aspectLock.checked && originalImage) {
      const originalRatio = originalImage.naturalWidth / originalImage.naturalHeight;
      const targetW = parseInt(widthInput.value, 10) || 0;
      if (targetW > 0) {
        heightInput.value = Math.round(targetW / originalRatio);
      }
      showToast('Aspect Ratio Lock Enabled', 'info');
    } else {
      showToast('Aspect Ratio Lock Disabled', 'info');
    }
    updateMetricsDisplay();
  });
}

// ==========================================
// DYNAMIC COMPILER LOGS HUB
// ==========================================
function openLoaderModal() {
  const overlay = document.getElementById('loader-overlay');
  const content = document.getElementById('loader-content');
  const logsPanel = document.getElementById('loader-terminal-logs');

  if (!overlay || !content || !logsPanel) return;

  logsPanel.innerHTML = '';
  updateProgressPercent(0);

  overlay.classList.remove('hidden');
  document.body.classList.add('overflow-hidden');

  requestAnimationFrame(() => {
    overlay.classList.add('opacity-100');
    content.classList.remove('scale-95', 'opacity-0');
    content.classList.add('scale-100', 'opacity-100');
  });
}

function closeLoaderModal() {
  const overlay = document.getElementById('loader-overlay');
  const content = document.getElementById('loader-content');

  if (!overlay || !content) return;

  content.classList.remove('scale-100', 'opacity-100');
  content.classList.add('scale-95', 'opacity-0');
  overlay.classList.remove('opacity-100');

  setTimeout(() => {
    overlay.classList.add('hidden');
    document.body.classList.remove('overflow-hidden');
  }, 300);
}

function writeTerminalLog(text, colorClass = 'text-slate-400') {
  const logsPanel = document.getElementById('loader-terminal-logs');
  if (!logsPanel) return;

  const timestamp = new Date().toLocaleTimeString();
  const line = document.createElement('div');
  line.className = `py-0.5 leading-relaxed truncate ${colorClass}`;
  line.innerHTML = `<span class="text-slate-500 font-bold select-none">[${timestamp}]</span> ${text}`;
  
  logsPanel.appendChild(line);
  logsPanel.scrollTop = logsPanel.scrollHeight;
}

function updateProgressPercent(percent) {
  const numeric = document.getElementById('loader-percent');
  const circle = document.getElementById('loader-progress-ring');
  
  if (!numeric || !circle) return;

  const boundedPercent = Math.min(Math.max(percent, 0), 100);
  numeric.innerText = `${Math.floor(boundedPercent)}%`;

  const offset = 264 - (boundedPercent / 100) * 264;
  circle.style.strokeDashoffset = offset;
}

// ==========================================
// FILE QUEUE STREAM MANAGERS
// ==========================================
function addImageToWorkspace(file) {
  const sizeMB = file.size / (1024 * 1024);
  if (sizeMB > 50) {
    showToast('Image weight exceeds 50MB constraint. Compile aborted.', 'error');
    return;
  }

  originalFileName = file.name;
  originalFileType = file.type || "image/png";
  originalFileSize = file.size;

  const reader = new FileReader();
  reader.onload = function(e) {
    originalImage = new Image();
    originalImage.onload = function() {
      // Reset config defaults
      document.getElementById('resize-width').value = originalImage.naturalWidth;
      document.getElementById('resize-height').value = originalImage.naturalHeight;

      // Enable configs panels
      const settingsCard = document.getElementById('settings-card');
      settingsCard.classList.remove('opacity-50', 'pointer-events-none');

      // Populate Meta Info bar
      document.getElementById('meta-file-name').innerText = file.name;
      document.getElementById('meta-file-size').innerText = `${formatBytes(file.size)} • ${originalImage.naturalWidth} x ${originalImage.naturalHeight} px`;
      document.getElementById('file-meta-banner').classList.remove('hidden');

      // Unhide Preview Viewport and Ratios action panel
      document.getElementById('canvas-viewport').classList.remove('hidden');
      document.getElementById('canvas-actions-panel').classList.remove('hidden');
      document.getElementById('preview-tag-indicator').classList.remove('hidden');
      document.getElementById('canvas-wrapper-empty').classList.add('hidden');
      document.getElementById('btn-reset-image').classList.remove('hidden');

      // Draw standard preview to canvas
      renderPreview();
      showToast(`Loaded "${file.name}" to GPU workspace successfully.`, 'success');
    };
    originalImage.onerror = function() {
      showToast('Parsing image binary failed. Formats may be unsupported or corrupted.', 'error');
    };
    originalImage.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function resetWorkspace() {
  originalImage = null;
  originalFileName = "";
  originalFileType = "";
  originalFileSize = 0;

  document.getElementById('file-input').value = "";
  document.getElementById('file-meta-banner').classList.add('hidden');
  document.getElementById('canvas-viewport').classList.add('hidden');
  document.getElementById('canvas-actions-panel').classList.add('hidden');
  document.getElementById('preview-tag-indicator').classList.add('hidden');
  document.getElementById('canvas-wrapper-empty').classList.remove('hidden');
  document.getElementById('btn-reset-image').classList.add('hidden');

  const settingsCard = document.getElementById('settings-card');
  settingsCard.classList.add('opacity-50', 'pointer-events-none');

  showToast('Image workspace cleared successfully.', 'info');
}

// ==========================================
// WORKSPACE INTERACTIVE TRIGGERS
// ==========================================
function setupUploadListeners() {
  const dropzone = document.getElementById('dropzone');
  const fileInput = document.getElementById('file-input');
  const btnReset = document.getElementById('btn-reset-image');
  const btnCancel = document.getElementById('btn-cancel');

  if (!dropzone || !fileInput) return;

  dropzone.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over-dropzone');
  });

  dropzone.addEventListener('dragleave', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over-dropzone');
  });

  dropzone.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over-dropzone');
    if (e.dataTransfer && e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      if (file.type.startsWith('image/')) {
        addImageToWorkspace(file);
      } else {
        showToast('Rejected. File is not an image.', 'error');
      }
    }
  });

  fileInput.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      addImageToWorkspace(fileInput.files[0]);
    }
  });

  if (btnReset) {
    btnReset.addEventListener('click', resetWorkspace);
  }
  if (btnCancel) {
    btnCancel.addEventListener('click', resetWorkspace);
  }
}

// ==========================================
// TABS SWITCHING ARCHITECTURE
// ==========================================
function setupTabSwitchers() {
  const tabBtns = document.querySelectorAll('.tool-tab-btn');
  const panels = document.querySelectorAll('.tool-config-panel');

  tabBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      tabBtns.forEach(b => {
        b.classList.remove('active', 'text-blue-600', 'dark:text-blue-400', 'bg-white', 'dark:bg-slate-800', 'shadow-xs');
        b.classList.add('text-slate-500', 'dark:text-slate-400');
      });

      // Highlight target active state button
      btn.classList.add('active', 'text-blue-600', 'dark:text-blue-400', 'bg-white', 'dark:bg-slate-800', 'shadow-xs');
      btn.classList.remove('text-slate-500', 'dark:text-slate-400');

      // Show matching pane
      const tool = btn.getAttribute('data-tool');
      activeTool = tool;

      panels.forEach(p => p.classList.add('hidden'));
      document.getElementById(`panel-${tool}`).classList.remove('hidden');

      // Notify and trigger UI updates
      showToast(`Selected: ${btn.innerText} tool`, 'info');
      updateMetricsDisplay();
      updateCropOverlay();
    });
  });

  // Slider adjustments compression quality
  const qualityInput = document.getElementById('input-quality');
  if (qualityInput) {
    qualityInput.addEventListener('input', () => {
      document.getElementById('label-quality').innerText = `Quality Factor: ${qualityInput.value}%`;
      updateMetricsDisplay();
    });
  }

  // Format convert changes
  const convertFormat = document.getElementById('convert-format');
  if (convertFormat) {
    convertFormat.addEventListener('change', () => {
      updateMetricsDisplay();
    });
  }
}

// ==========================================
// CANVAS GRAPHICS COMPILING SYSTEM
// ==========================================
async function compileAndDownload() {
  if (!originalImage) {
    showToast('Load an image before compiling parameters.', 'error');
    return;
  }

  openLoaderModal();

  try {
    writeTerminalLog('Initiating GPU-accelerated graphic compilers...', 'text-blue-400');
    await new Promise(resolve => setTimeout(resolve, 300));

    writeTerminalLog('Allocating offscreen render frames...', 'text-slate-400');
    updateProgressPercent(15);
    await new Promise(resolve => setTimeout(resolve, 300));

    // Dynamic compilation logic using offscreen canvas to retain high resolution
    const offscreenCanvas = document.createElement('canvas');
    const offscreenCtx = offscreenCanvas.getContext('2d');

    if (!offscreenCtx) {
      throw new Error("Local WebGL/Canvas context allocation failed.");
    }

    // Process parameters based on activeTool
    let targetWidth = originalImage.naturalWidth;
    let targetHeight = originalImage.naturalHeight;
    let exportFormat = "image/png";
    let exportQuality = 1.0;
    let fileExtension = "png";

    // Standard base filename suffix
    let suffix = "_studio";

    if (activeTool === "compress") {
      suffix = "_optimized";
      const quality = parseInt(document.getElementById('input-quality').value, 10);
      exportQuality = quality / 100;
      
      // Determine format fallback
      const keepMime = document.getElementById('compress-keep-original-type').checked;
      if (keepMime && originalFileType) {
        exportFormat = originalFileType;
        fileExtension = originalFileType.split('/')[1] || "png";
      } else {
        exportFormat = "image/jpeg"; // Default compression to jpg
        fileExtension = "jpg";
      }

      writeTerminalLog(`Compressing image vectors with quality density: ${quality}%...`, 'text-purple-400');
      updateProgressPercent(35);
      await new Promise(resolve => setTimeout(resolve, 350));

      offscreenCanvas.width = targetWidth;
      offscreenCanvas.height = targetHeight;
      offscreenCtx.drawImage(originalImage, 0, 0, targetWidth, targetHeight);
    } 
    else if (activeTool === "resize") {
      suffix = "_resized";
      const resizeW = parseInt(document.getElementById('resize-width').value, 10) || targetWidth;
      const resizeH = parseInt(document.getElementById('resize-height').value, 10) || targetHeight;
      const interp = document.getElementById('resize-interpolation').value;

      writeTerminalLog(`Resizing matrices to resolution: ${resizeW} x ${resizeH} px...`, 'text-purple-400');
      updateProgressPercent(30);
      await new Promise(resolve => setTimeout(resolve, 300));

      offscreenCanvas.width = resizeW;
      offscreenCanvas.height = resizeH;

      if (interp === 'nearest') {
        offscreenCtx.imageSmoothingEnabled = false;
        writeTerminalLog('Setting scaling interpolation to Nearest-Neighbor...', 'text-slate-400');
      } else {
        offscreenCtx.imageSmoothingEnabled = true;
        writeTerminalLog('Setting scaling interpolation to Bilinear smoothing...', 'text-slate-400');
      }

      offscreenCtx.drawImage(originalImage, 0, 0, resizeW, resizeH);
      updateProgressPercent(55);

      // Default export matching original format
      exportFormat = originalFileType || "image/png";
      fileExtension = exportFormat.split('/')[1] || "png";
    } 
    else if (activeTool === "crop") {
      suffix = "_cropped";
      const offXPercent = parseInt(document.getElementById('crop-slider-x').value, 10);
      const offYPercent = parseInt(document.getElementById('crop-slider-y').value, 10);
      const cropWPercent = parseInt(document.getElementById('crop-slider-w').value, 10);
      const cropHPercent = parseInt(document.getElementById('crop-slider-h').value, 10);

      // Compute physical pixel cropping bounds
      const sourceX = Math.floor(originalImage.naturalWidth * (offXPercent / 100));
      const sourceY = Math.floor(originalImage.naturalHeight * (offYPercent / 100));
      const sourceW = Math.floor(originalImage.naturalWidth * (cropWPercent / 100));
      const sourceH = Math.floor(originalImage.naturalHeight * (cropHPercent / 100));

      writeTerminalLog(`Cropping pixel boundaries: Offset (${sourceX}, ${sourceY}), Size (${sourceW}x${sourceH})...`, 'text-purple-400');
      updateProgressPercent(40);
      await new Promise(resolve => setTimeout(resolve, 350));

      offscreenCanvas.width = sourceW;
      offscreenCanvas.height = sourceH;
      offscreenCtx.drawImage(originalImage, sourceX, sourceY, sourceW, sourceH, 0, 0, sourceW, sourceH);
      
      exportFormat = originalFileType || "image/png";
      fileExtension = exportFormat.split('/')[1] || "png";
    } 
    else if (activeTool === "convert") {
      const format = document.getElementById('convert-format').value;
      suffix = "_converted";
      fileExtension = format;

      if (format === 'png') exportFormat = "image/png";
      else if (format === 'jpeg') exportFormat = "image/jpeg";
      else if (format === 'webp') exportFormat = "image/webp";
      else if (format === 'gif') exportFormat = "image/gif";
      else exportFormat = "image/png"; // Fallback raw

      writeTerminalLog(`Encoding color arrays to format: ${exportFormat.toUpperCase()}...`, 'text-purple-400');
      updateProgressPercent(40);
      await new Promise(resolve => setTimeout(resolve, 350));

      offscreenCanvas.width = targetWidth;
      offscreenCanvas.height = targetHeight;

      // Handle transparent pixel fallbacks if exporting to JPEG
      const transparentFallback = document.getElementById('convert-transparency').checked;
      if (format === 'jpeg' && !transparentFallback) {
        writeTerminalLog('Transparency disabled. Filling white background vector stream...', 'text-slate-400');
        offscreenCtx.fillStyle = '#FFFFFF';
        offscreenCtx.fillRect(0, 0, targetWidth, targetHeight);
      }

      offscreenCtx.drawImage(originalImage, 0, 0, targetWidth, targetHeight);
    }
    else if (activeTool === "bg-remover") {
      suffix = "_no_bg";
      const tolerance = parseInt(document.getElementById('bg-tolerance').value, 10);
      const keyHex = document.getElementById('bg-color-key').value;
      const feather = parseInt(document.getElementById('bg-feather').value, 10);
      const replaceMode = document.getElementById('bg-replace-mode').value;
      const fillColorHex = document.getElementById('bg-fill-color').value;

      writeTerminalLog(`Removing background color matching ${keyHex} with tolerance ${tolerance}...`, 'text-purple-400');
      updateProgressPercent(30);
      await new Promise(resolve => setTimeout(resolve, 300));

      offscreenCanvas.width = targetWidth;
      offscreenCanvas.height = targetHeight;
      offscreenCtx.drawImage(originalImage, 0, 0, targetWidth, targetHeight);

      const imgData = offscreenCtx.getImageData(0, 0, targetWidth, targetHeight);
      const data = imgData.data;

      const keyR = parseInt(keyHex.slice(1, 3), 16);
      const keyG = parseInt(keyHex.slice(3, 5), 16);
      const keyB = parseInt(keyHex.slice(5, 7), 16);

      let fillR = 0, fillG = 0, fillB = 0;
      if (replaceMode === 'solid') {
        fillR = parseInt(fillColorHex.slice(1, 3), 16);
        fillG = parseInt(fillColorHex.slice(3, 5), 16);
        fillB = parseInt(fillColorHex.slice(5, 7), 16);
      }

      writeTerminalLog('Processing pixel color distances...', 'text-slate-400');
      updateProgressPercent(50);
      await new Promise(resolve => setTimeout(resolve, 200));

      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];
        const a = data[i + 3];

        const dist = Math.sqrt(
          (r - keyR) * (r - keyR) +
          (g - keyG) * (g - keyG) +
          (b - keyB) * (b - keyB)
        );

        if (dist <= tolerance) {
          if (replaceMode === 'transparent') {
            if (feather > 0 && dist > tolerance - feather * 5) {
              const ratio = (tolerance - dist) / (feather * 5);
              data[i + 3] = Math.floor(ratio * a);
            } else {
              data[i + 3] = 0;
            }
          } else {
            if (feather > 0 && dist > tolerance - feather * 5) {
              const ratio = (tolerance - dist) / (feather * 5);
              data[i] = Math.floor(ratio * fillR + (1 - ratio) * r);
              data[i + 1] = Math.floor(ratio * fillG + (1 - ratio) * g);
              data[i + 2] = Math.floor(ratio * fillB + (1 - ratio) * b);
            } else {
              data[i] = fillR;
              data[i + 1] = fillG;
              data[i + 2] = fillB;
              data[i + 3] = 255;
            }
          }
        }
      }

      offscreenCtx.putImageData(imgData, 0, 0);
      updateProgressPercent(70);

      if (replaceMode === 'transparent') {
        exportFormat = "image/png";
        fileExtension = "png";
      } else {
        exportFormat = originalFileType || "image/png";
        fileExtension = exportFormat.split('/')[1] || "png";
      }
    }

    // Encoding compile progress
    writeTerminalLog('Compiling buffers into output stream...', 'text-amber-400');
    updateProgressPercent(75);
    await new Promise(resolve => setTimeout(resolve, 400));

    writeTerminalLog('Building export file attachments...', 'text-amber-400');
    updateProgressPercent(90);
    await new Promise(resolve => setTimeout(resolve, 300));

    // Export offscreen canvas as raw Blob array
    offscreenCanvas.toBlob((blob) => {
      if (!blob) {
        showToast('Canvas parsing failed. Check browser capabilities.', 'error');
        closeLoaderModal();
        return;
      }

      const blobUrl = URL.createObjectURL(blob);
      const downloadLink = document.createElement('a');
      downloadLink.href = blobUrl;

      // Formatting filename
      const baseName = originalFileName.substring(0, originalFileName.lastIndexOf('.')) || originalFileName;
      downloadLink.download = `${baseName}${suffix}.${fileExtension}`;

      document.body.appendChild(downloadLink);
      downloadLink.click();
      document.body.removeChild(downloadLink);

      // Clean heap cache
      setTimeout(() => URL.revokeObjectURL(blobUrl), 100);

      updateProgressPercent(100);
      writeTerminalLog('Pixel buffers successfully saved. Download triggered!', 'text-emerald-400 font-bold');
      
      setTimeout(() => {
        closeLoaderModal();
        showToast(`Image processed successfully: saved file with suffix ${suffix}`, 'success');
      }, 700);

    }, exportFormat, exportQuality);

  } catch (error) {
    console.error('Graphics Compiling Failed: ', error);
    writeTerminalLog(`COMPILE ERROR: ${error.message}`, 'text-rose-500 font-bold');
    await new Promise(resolve => setTimeout(resolve, 1500));
    closeLoaderModal();
    showToast('Failed to compile image buffers.', 'error');
  }
}

// ==========================================
// APPLICATION ENTRY POINT
// ==========================================
function initImageTools() {
  initTheme();
  setupUploadListeners();
  setupTabSwitchers();
  setupCropSliders();
  setupResizeControls();
  setupBgRemoverControls();

  // Attach compile triggers
  const compileBtn = document.getElementById('btn-compile');
  if (compileBtn) {
    compileBtn.addEventListener('click', compileAndDownload);
  }

  // Handle live window resizes mapping crop overlay positions
  window.addEventListener('resize', () => {
    if (originalImage && activeTool === 'crop') {
      updateCropOverlay();
    }
  });

  // Routing initialization
  initRouting();
  window.addEventListener('hashchange', initRouting);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initImageTools);
} else {
  initImageTools();
}

// ==========================================
// BACKGROUND REMOVER CONTROLLER & SAMPLER
// ==========================================
function setupBgRemoverControls() {
  const bgKey = document.getElementById('bg-color-key');
  const bgHex = document.getElementById('bg-color-hex');
  const bgTolerance = document.getElementById('bg-tolerance');
  const labelTolerance = document.getElementById('label-tolerance');
  const bgFeather = document.getElementById('bg-feather');
  const labelFeather = document.getElementById('label-feather');
  const bgReplaceMode = document.getElementById('bg-replace-mode');
  const bgFillColorContainer = document.getElementById('bg-fill-color-container');
  const bgFillColor = document.getElementById('bg-fill-color');
  const bgFillColorHex = document.getElementById('bg-fill-color-hex');
  const canvas = document.getElementById('preview-canvas');

  if (bgKey && bgHex) {
    bgKey.addEventListener('input', () => {
      bgHex.innerText = bgKey.value;
      updateMetricsDisplay();
    });
  }

  if (bgTolerance && labelTolerance) {
    bgTolerance.addEventListener('input', () => {
      labelTolerance.innerText = bgTolerance.value;
      updateMetricsDisplay();
    });
  }

  if (bgFeather && labelFeather) {
    bgFeather.addEventListener('input', () => {
      labelFeather.innerText = `${bgFeather.value}px`;
      updateMetricsDisplay();
    });
  }

  if (bgReplaceMode && bgFillColorContainer) {
    bgReplaceMode.addEventListener('change', () => {
      if (bgReplaceMode.value === 'solid') {
        bgFillColorContainer.classList.remove('hidden');
      } else {
        bgFillColorContainer.classList.add('hidden');
      }
      updateMetricsDisplay();
    });
  }

  if (bgFillColor && bgFillColorHex) {
    bgFillColor.addEventListener('input', () => {
      bgFillColorHex.innerText = bgFillColor.value;
      updateMetricsDisplay();
    });
  }

  // Click on preview-canvas to sample background color
  if (canvas) {
    canvas.addEventListener('click', (e) => {
      if (activeTool !== 'bg-remover' || !originalImage) return;
      const rect = canvas.getBoundingClientRect();
      const scaleX = canvas.width / rect.width;
      const scaleY = canvas.height / rect.height;
      const x = Math.floor((e.clientX - rect.left) * scaleX);
      const y = Math.floor((e.clientY - rect.top) * scaleY);
      
      const ctx = canvas.getContext('2d');
      if (ctx) {
        try {
          const imgData = ctx.getImageData(x, y, 1, 1).data;
          // Format hex
          const r = imgData[0];
          const g = imgData[1];
          const b = imgData[2];
          const hex = "#" + ((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1);
          
          if (bgKey && bgHex) {
            bgKey.value = hex;
            bgHex.innerText = hex;
            showToast(`Sampled background color: ${hex.toUpperCase()} from coordinates (${x}, ${y})`, 'success');
            updateMetricsDisplay();
          }
        } catch (err) {
          console.error("Failed to sample color: ", err);
        }
      }
    });
  }
}

// ==========================================
// ROUTING ROUTINES BY FRAGMENT HASH
// ==========================================
function initRouting() {
  const hash = window.location.hash.replace('#', '');
  const tabBtns = document.querySelectorAll('.tool-tab-btn');
  
  const map = {
    'bg-remover': 'bg-remover',
    'image-converter': 'convert',
    'image-resizer': 'resize',
    'crop-image': 'crop',
    'compress-image': 'compress',
    
    // Direct matches
    'bg_remover': 'bg-remover',
    'convert': 'convert',
    'resize': 'resize',
    'crop': 'crop',
    'compress': 'compress'
  };

  const targetTool = map[hash] || 'compress';

  tabBtns.forEach(btn => {
    if (btn.getAttribute('data-tool') === targetTool) {
      btn.click();
    }
  });
}
