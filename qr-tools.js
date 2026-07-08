/* QR & Barcode Studio Pro - Premium Offline Utility Script */

// ==========================================
// GLOBALS & STATE
// ==========================================
let activeTab = 'qr-generator';
let qrActiveType = 'text';
let qrLogoType = 'none';
let qrCustomLogoFile = null;
let scanHistory = [];

// Audio Synthesizer for success beep (Zero dependencies, offline)
let audioContext = null;
function playSuccessBeep() {
  try {
    if (!audioContext) {
      audioContext = new (window.AudioContext || window.webkitAudioContext)();
    }
    const osc = audioContext.createOscillator();
    const gain = audioContext.createGain();
    
    osc.connect(gain);
    gain.connect(audioContext.destination);
    
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, audioContext.currentTime); // High pitched beep
    gain.gain.setValueAtTime(0.15, audioContext.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.01, audioContext.currentTime + 0.15);
    
    osc.start(audioContext.currentTime);
    osc.stop(audioContext.currentTime + 0.16);
  } catch (e) {
    console.warn('Audio Context beep failed:', e);
  }
}

// ==========================================
// TOAST NOTIFICATIONS
// ==========================================
function showToast(message, type = 'success') {
  const container = document.getElementById('toast-container');
  if (!container) return;

  const toast = document.createElement('div');
  toast.className = `flex items-center gap-3 p-4 rounded-2xl bg-white dark:bg-slate-900 border text-sm font-medium shadow-2xl pointer-events-auto transform translate-y-2 opacity-0 transition-all duration-300 ${
    type === 'success' 
      ? 'border-emerald-500/20 dark:border-emerald-500/20 text-emerald-600 dark:text-emerald-400' 
      : type === 'error'
      ? 'border-rose-500/20 dark:border-rose-500/20 text-rose-600 dark:text-rose-400'
      : 'border-blue-500/20 dark:border-blue-500/20 text-blue-600 dark:text-blue-400'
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
  }, 4000);
}

// ==========================================
// TAB ROUTING & SWITCHING
// ==========================================
function switchStudioTab(tabId) {
  activeTab = tabId;
  
  // Update UI Tabs
  document.querySelectorAll('.studio-tab').forEach(tab => {
    if (tab.id === `tab-${tabId}`) {
      tab.classList.add('active');
    } else {
      tab.classList.remove('active');
    }
  });

  // Toggle Panels
  document.querySelectorAll('.studio-panel').forEach(panel => {
    if (panel.id === `panel-${tabId}`) {
      panel.classList.remove('hidden');
    } else {
      panel.classList.add('hidden');
    }
  });

  // URL hash sync
  window.location.hash = tabId;

  // Cleanup active camera feeds if switching away from Scanner
  if (tabId !== 'qr-scanner') {
    stopLiveCameraScanner();
  } else {
    // Refresh history
    renderScanHistory();
  }
}

function handleUrlHashRouting() {
  const hash = window.location.hash.substring(1);
  const allowed = ['qr-generator', 'qr-scanner', 'barcode-generator'];
  if (hash && allowed.includes(hash)) {
    switchStudioTab(hash);
  } else {
    switchStudioTab('qr-generator');
  }
}

// ==========================================
// THEME SWITCHER CONTROLLER
// ==========================================
function setupTheme() {
  const htmlElement = document.documentElement;
  const themeToggle = document.getElementById('theme-toggle');
  const sunIcon = document.getElementById('theme-sun');
  const moonIcon = document.getElementById('theme-moon');

  if (!themeToggle || !sunIcon || !moonIcon) return;

  function applyThemeIcons(isDark) {
    if (isDark) {
      sunIcon.classList.remove('hidden');
      moonIcon.classList.add('hidden');
    } else {
      sunIcon.classList.add('hidden');
      moonIcon.classList.remove('hidden');
    }
  }

  const savedTheme = localStorage.getItem('theme') || 'dark';
  applyThemeIcons(savedTheme === 'dark');

  themeToggle.addEventListener('click', () => {
    const isDark = htmlElement.classList.contains('dark');
    if (isDark) {
      htmlElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      applyThemeIcons(false);
      showToast('Theme switched to Light Mode', 'info');
    } else {
      htmlElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      applyThemeIcons(true);
      showToast('Theme switched to Dark Mode', 'info');
    }
  });
}

// ==========================================
// 1. QR CODE GENERATOR LOGIC
// ==========================================
const QR_PRESET_ICONS = {
  github: `<svg viewBox="0 0 24 24" fill="currentColor" class="w-12 h-12"><path d="M12 0c-6.626 0-12 5.373-12 12 0 5.302 3.438 9.8 8.207 11.387.599.111.793-.261.793-.577v-2.234c-3.338.726-4.033-1.416-4.033-1.416-.546-1.387-1.333-1.756-1.333-1.756-1.089-.745.083-.729.083-.729 1.205.084 1.839 1.237 1.839 1.237 1.07 1.834 2.807 1.304 3.492.997.107-.775.418-1.305.762-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22v3.293c0 .319.192.694.801.576 4.765-1.589 8.199-6.086 8.199-11.386 0-6.627-5.373-12-12-12z"/></svg>`,
  link: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-12 h-12"><path stroke-linecap="round" stroke-linejoin="round" d="M13.828 10.172a4 4 0 00-5.656 0l-4 4a4 4 0 105.656 5.656l1.102-1.101m-.758-4.899a4 4 0 005.656 0l4-4a4 4 0 00-5.656-5.656l-1.1 1.1"/></svg>`,
  wifi: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" class="w-12 h-12"><path stroke-linecap="round" stroke-linejoin="round" d="M8.111 16.404a5.5 5.5 0 017.778 0M12 20h.01m-7.08-7.071a10 10 0 0114.142 0M1.343 5.807a16 16 0 0121.314 0" /></svg>`,
  email: `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="w-12 h-12"><path stroke-linecap="round" stroke-linejoin="round" d="M3 8l7.89 5.26a2 2 0 002.22 0L21 8M5 19h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v10a2 2 0 002 2z"/></svg>`
};

function renderQrInputsPanel() {
  const container = document.getElementById('qr-inputs-container');
  if (!container) return;

  if (qrActiveType === 'text') {
    container.innerHTML = `
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Text Content</label>
        <textarea id="qr-input-text" rows="3" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-sans" placeholder="Enter message payload, contact card JSON, or raw text..."></textarea>
      </div>
    `;
    const input = document.getElementById('qr-input-text');
    input.value = "Welcome to ToolHub Pro Premium QR Suite!";
    input.addEventListener('input', generateQrCode);

  } else if (qrActiveType === 'url') {
    container.innerHTML = `
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Target Website URL</label>
        <div class="flex">
          <span class="inline-flex items-center px-4 rounded-l-xl border border-r-0 border-slate-200 dark:border-slate-800 bg-slate-100 dark:bg-slate-900 text-xs font-semibold text-slate-500">https://</span>
          <input type="text" id="qr-input-url" class="flex-1 min-w-0 px-4 py-3 rounded-r-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none focus:ring-1 focus:ring-blue-500 font-mono" placeholder="google.com/build" />
        </div>
      </div>
    `;
    const input = document.getElementById('qr-input-url');
    input.value = "ai.studio/build";
    input.addEventListener('input', generateQrCode);

  } else if (qrActiveType === 'wifi') {
    container.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-3 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Network SSID (Name)</label>
          <input type="text" id="qr-input-wifi-ssid" value="ToolHub_Pro_5G" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="Home WiFi" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Network Password</label>
          <input type="password" id="qr-input-wifi-pass" value="propass3000" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="password" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Security Level</label>
          <select id="qr-input-wifi-sec" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-xs text-slate-700 dark:text-slate-300 focus:outline-none">
            <option value="WPA" selected>WPA/WPA2 (Standard)</option>
            <option value="WEP">WEP (Legacy)</option>
            <option value="nopass">None (Open Network)</option>
          </select>
        </div>
      </div>
    `;
    const inputs = ['qr-input-wifi-ssid', 'qr-input-wifi-pass', 'qr-input-wifi-sec'];
    inputs.forEach(id => {
      document.getElementById(id).addEventListener('input', generateQrCode);
    });

  } else if (qrActiveType === 'email') {
    container.innerHTML = `
      <div class="space-y-4">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Recipient Email Address</label>
            <input type="email" id="qr-input-email-to" value="contact@toolhub.pro" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="name@example.com" />
          </div>
          <div>
            <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Subject Heading</label>
            <input type="text" id="qr-input-email-sub" value="Custom Workspace Request" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="Feedback / Inquiry" />
          </div>
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Email Body Message</label>
          <textarea id="qr-input-email-body" rows="2" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="Type email context here..."></textarea>
        </div>
      </div>
    `;
    const inputs = ['qr-input-email-to', 'qr-input-email-sub', 'qr-input-email-body'];
    inputs.forEach(id => {
      document.getElementById(id).addEventListener('input', generateQrCode);
    });

  } else if (qrActiveType === 'phone') {
    container.innerHTML = `
      <div>
        <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Phone Number (International format)</label>
        <input type="tel" id="qr-input-phone" value="+155501999" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none font-mono" placeholder="+1 (555) 019-9999" />
      </div>
    `;
    document.getElementById('qr-input-phone').addEventListener('input', generateQrCode);

  } else if (qrActiveType === 'sms') {
    container.innerHTML = `
      <div class="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Destination Phone Number</label>
          <input type="tel" id="qr-input-sms-to" value="+155501999" class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none font-mono" />
        </div>
        <div>
          <label class="block text-xs font-bold uppercase tracking-wider text-slate-400 mb-1.5">Pre-filled SMS Text</label>
          <input type="text" id="qr-input-sms-body" value="Hello ToolHub! Sending code." class="w-full px-4 py-3 rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-sm focus:outline-none" placeholder="SMS Text Body" />
        </div>
      </div>
    `;
    const inputs = ['qr-input-sms-to', 'qr-input-sms-body'];
    inputs.forEach(id => {
      document.getElementById(id).addEventListener('input', generateQrCode);
    });
  }

  // Trigger immediate generation
  generateQrCode();
}

function getQrPayload() {
  if (qrActiveType === 'text') {
    return document.getElementById('qr-input-text')?.value || '';
  } else if (qrActiveType === 'url') {
    const val = document.getElementById('qr-input-url')?.value || '';
    if (!val) return '';
    return val.startsWith('http://') || val.startsWith('https://') ? val : `https://${val}`;
  } else if (qrActiveType === 'wifi') {
    const ssid = document.getElementById('qr-input-wifi-ssid')?.value || '';
    const pass = document.getElementById('qr-input-wifi-pass')?.value || '';
    const sec = document.getElementById('qr-input-wifi-sec')?.value || 'WPA';
    return `WIFI:S:${ssid};T:${sec};P:${pass};;`;
  } else if (qrActiveType === 'email') {
    const to = document.getElementById('qr-input-email-to')?.value || '';
    const sub = encodeURIComponent(document.getElementById('qr-input-email-sub')?.value || '');
    const body = encodeURIComponent(document.getElementById('qr-input-email-body')?.value || '');
    return `mailto:${to}?subject=${sub}&body=${body}`;
  } else if (qrActiveType === 'phone') {
    const phone = document.getElementById('qr-input-phone')?.value || '';
    return `tel:${phone}`;
  } else if (qrActiveType === 'sms') {
    const to = document.getElementById('qr-input-sms-to')?.value || '';
    const body = encodeURIComponent(document.getElementById('qr-input-sms-body')?.value || '');
    return `sms:${to}?body=${body}`;
  }
  return '';
}

function generateQrCode() {
  const payload = getQrPayload();
  const canvas = document.getElementById('qr-canvas');
  if (!canvas) return;

  if (!payload || payload.trim() === '') {
    const ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    return;
  }

  const qrSize = parseInt(document.getElementById('qr-slider-size')?.value || '512');
  const qrMargin = parseInt(document.getElementById('qr-slider-margin')?.value || '1');
  const qrColorFg = document.getElementById('qr-color-fg')?.value || '#000000';
  let qrColorBg = document.getElementById('qr-color-bg')?.value || '#ffffff';
  
  // Custom transparent check
  const isTransparent = document.getElementById('qr-color-bg')?.getAttribute('data-transparent') === 'true';
  const finalBgColor = isTransparent ? '#ffffff00' : qrColorBg;

  const ecl = document.getElementById('qr-select-ecl')?.value || 'M';

  // Format label strings
  document.getElementById('qr-size-label').innerText = `QR Size: ${qrSize} x ${qrSize} px`;
  document.getElementById('qr-margin-label').innerText = `Quiet Zone Margin: ${qrMargin} modules`;

  // Draw options
  const options = {
    width: qrSize,
    margin: qrMargin,
    errorCorrectionLevel: ecl,
    color: {
      dark: qrColorFg,
      light: finalBgColor
    }
  };

  QRCode.toCanvas(canvas, payload, options, (error) => {
    if (error) {
      console.error('QR code generation failed:', error);
      return;
    }

    // Process center logo overlay if applicable
    drawQrLogoOverlay(canvas, qrSize, finalBgColor);
  });
}

function drawQrLogoOverlay(canvas, qrSize, bgColor) {
  if (qrLogoType === 'none' && !qrCustomLogoFile) return;

  const ctx = canvas.getContext('2d');
  const logoSize = Math.floor(qrSize * 0.18); // Recommended maximum bounds (18%) to ensure scannability at High/Medium ecl
  const logoX = (qrSize - logoSize) / 2;
  const logoY = (qrSize - logoSize) / 2;

  // Function to draw the logo with background card container
  const renderLogoImageToContext = (img) => {
    // 1. Draw a white/background rounded container rect behind the logo
    ctx.fillStyle = bgColor === '#ffffff00' ? '#ffffff' : bgColor;
    const padding = Math.floor(logoSize * 0.15);
    const boxSize = logoSize + padding * 2;
    const boxX = logoX - padding;
    const boxY = logoY - padding;
    
    // Rounded rect path
    const radius = Math.floor(boxSize * 0.25);
    ctx.beginPath();
    ctx.moveTo(boxX + radius, boxY);
    ctx.lineTo(boxX + boxSize - radius, boxY);
    ctx.quadraticCurveTo(boxX + boxSize, boxY, boxX + boxSize, boxY + radius);
    ctx.lineTo(boxX + boxSize, boxY + boxSize - radius);
    ctx.quadraticCurveTo(boxX + boxSize, boxY + boxSize, boxX + boxSize - radius, boxY + boxSize);
    ctx.lineTo(boxX + radius, boxY + boxSize);
    ctx.quadraticCurveTo(boxX, boxY + boxSize, boxX, boxY + boxSize - radius);
    ctx.lineTo(boxX, boxY + radius);
    ctx.quadraticCurveTo(boxX, boxY, boxX + radius, boxY);
    ctx.closePath();
    ctx.fill();

    // 2. Draw actual logo image centered
    ctx.drawImage(img, logoX, logoY, logoSize, logoSize);
  };

  // Check if custom logo upload exists
  if (qrCustomLogoFile) {
    const reader = new FileReader();
    reader.onload = (e) => {
      const img = new Image();
      img.onload = () => {
        renderLogoImageToContext(img);
      };
      img.src = e.target.result;
    };
    reader.readAsDataURL(qrCustomLogoFile);
    return;
  }

  // Draw preset vector icon
  if (qrLogoType !== 'none') {
    const svgMarkup = QR_PRESET_ICONS[qrLogoType];
    if (!svgMarkup) return;

    // Create blobs from SVG
    const svgBlob = new Blob([svgMarkup], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    
    const img = new Image();
    img.onload = () => {
      renderLogoImageToContext(img);
      URL.revokeObjectURL(url);
    };
    img.src = url;
  }
}

function setupQrGeneratorHandlers() {
  renderQrInputsPanel();

  // QR Type navigation
  document.querySelectorAll('.qr-type-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.qr-type-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      qrActiveType = btn.getAttribute('data-type');
      renderQrInputsPanel();
    });
  });

  // Default type selection on startup
  const defaultTypeBtn = document.querySelector(`.qr-type-btn[data-type="${qrActiveType}"]`);
  defaultTypeBtn?.classList.add('active');

  // Slider controls triggers
  const sizeSlider = document.getElementById('qr-slider-size');
  const marginSlider = document.getElementById('qr-slider-margin');
  const selectEcl = document.getElementById('qr-select-ecl');

  sizeSlider?.addEventListener('input', generateQrCode);
  marginSlider?.addEventListener('input', generateQrCode);
  selectEcl?.addEventListener('change', generateQrCode);

  // Fg Color Picker & presets
  const colorFg = document.getElementById('qr-color-fg');
  colorFg?.addEventListener('input', generateQrCode);

  document.querySelectorAll('#qr-fg-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-color');
      if (color && colorFg) {
        colorFg.value = color;
        generateQrCode();
      }
    });
  });

  // Bg Color Picker & presets
  const colorBg = document.getElementById('qr-color-bg');
  colorBg?.addEventListener('input', () => {
    colorBg.removeAttribute('data-transparent');
    generateQrCode();
  });

  document.querySelectorAll('#qr-bg-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-color');
      if (color === 'transparent') {
        colorBg.setAttribute('data-transparent', 'true');
        generateQrCode();
      } else if (color && colorBg) {
        colorBg.removeAttribute('data-transparent');
        colorBg.value = color;
        generateQrCode();
      }
    });
  });

  // Center Logo preset handlers
  document.querySelectorAll('.qr-logo-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('.qr-logo-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      qrLogoType = btn.getAttribute('data-logo');
      qrCustomLogoFile = null; // reset custom uploads if they click presets
      
      // Clear logo file input
      const fileInput = document.getElementById('qr-logo-upload');
      if (fileInput) fileInput.value = '';

      generateQrCode();
    });
  });

  // Logo preset active trigger
  document.querySelector('.qr-logo-btn[data-logo="none"]')?.classList.add('active');

  // File logo upload trigger
  const fileInput = document.getElementById('qr-logo-upload');
  fileInput?.addEventListener('change', (e) => {
    if (fileInput.files && fileInput.files.length > 0) {
      qrCustomLogoFile = fileInput.files[0];
      qrLogoType = 'custom';
      
      // De-active other preset button outlines
      document.querySelectorAll('.qr-logo-btn').forEach(b => b.classList.remove('active'));
      showToast('Custom center logo loaded successfully.', 'info');
      generateQrCode();
    }
  });

  // Setup Download triggers
  document.getElementById('qr-btn-download-png')?.addEventListener('click', () => {
    triggerQrDownload('png');
  });
  document.getElementById('qr-btn-download-svg')?.addEventListener('click', () => {
    triggerQrDownload('svg');
  });
  document.getElementById('qr-btn-download-jpg')?.addEventListener('click', () => {
    triggerQrDownload('jpg');
  });

  // Copy QR Image to Clipboard trigger
  document.getElementById('qr-btn-copy')?.addEventListener('click', copyQrToClipboard);
}

function triggerQrDownload(format) {
  const canvas = document.getElementById('qr-canvas');
  if (!canvas) return;

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `toolhub-qr-${qrActiveType}-${timestamp}`;

  if (format === 'png') {
    const url = canvas.toDataURL('image/png');
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.png`;
    link.click();
    showToast('High resolution PNG downloaded successfully.', 'success');
  } else if (format === 'jpg') {
    // JPG doesn't support transparency, we must draw onto a temporary canvas with white bg first
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = canvas.width;
    tempCanvas.height = canvas.height;
    const tempCtx = tempCanvas.getContext('2d');
    
    tempCtx.fillStyle = '#ffffff';
    tempCtx.fillRect(0, 0, tempCanvas.width, tempCanvas.height);
    tempCtx.drawImage(canvas, 0, 0);

    const url = tempCanvas.toDataURL('image/jpeg', 1.0);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.jpg`;
    link.click();
    showToast('Full color JPG downloaded successfully.', 'success');
  } else if (format === 'svg') {
    // Let's generate vector SVG markup from the qrcode package natively
    const payload = getQrPayload();
    const qrColorFg = document.getElementById('qr-color-fg')?.value || '#000000';
    let qrColorBg = document.getElementById('qr-color-bg')?.value || '#ffffff';
    const isTransparent = document.getElementById('qr-color-bg')?.getAttribute('data-transparent') === 'true';
    const finalBgColor = isTransparent ? 'none' : qrColorBg;
    const ecl = document.getElementById('qr-select-ecl')?.value || 'M';

    QRCode.toString(payload, {
      type: 'svg',
      errorCorrectionLevel: ecl,
      color: {
        dark: qrColorFg,
        light: finalBgColor
      }
    }, (err, svgString) => {
      if (err) {
        showToast('SVG generation failed.', 'error');
        return;
      }
      const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
      const url = URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = url;
      link.download = `${filename}.svg`;
      link.click();
      URL.revokeObjectURL(url);
      showToast('Scalable vector SVG downloaded successfully.', 'success');
    });
  }
}

async function copyQrToClipboard() {
  const canvas = document.getElementById('qr-canvas');
  if (!canvas) return;

  try {
    canvas.toBlob(async (blob) => {
      if (!blob) {
        showToast('Failed to convert canvas to clipboard item.', 'error');
        return;
      }
      const data = [new ClipboardItem({ 'image/png': blob })];
      await navigator.clipboard.write(data);
      showToast('QR Code image copied directly to clipboard!', 'success');
    });
  } catch (err) {
    console.error('Clipboard copy error:', err);
    showToast('Clipboard permissions block or not supported by this browser.', 'error');
  }
}

// ==========================================
// 2. QR CODE SCANNER LOGIC
// ==========================================
let scannerStream = null;
let scannerLoopId = null;

function setupQrScannerHandlers() {
  // Scanner Tab toggles (File vs Camera)
  const tabUpload = document.getElementById('scan-tab-upload');
  const tabCamera = document.getElementById('scan-tab-camera');
  const secUpload = document.getElementById('scan-section-upload');
  const secCamera = document.getElementById('scan-section-camera');

  tabUpload?.addEventListener('click', () => {
    tabUpload.className = 'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs';
    tabCamera.className = 'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    secUpload?.classList.remove('hidden');
    secCamera?.classList.add('hidden');
    stopLiveCameraScanner();
  });

  tabCamera?.addEventListener('click', () => {
    tabCamera.className = 'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer bg-white dark:bg-slate-800 text-slate-900 dark:text-white shadow-xs';
    tabUpload.className = 'px-3.5 py-1.5 rounded-lg transition-all cursor-pointer text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white';
    secCamera?.classList.remove('hidden');
    secUpload?.classList.add('hidden');
    startLiveCameraScanner();
  });

  // Drag & drop dropzone handlers
  const dropzone = document.getElementById('scan-dropzone');
  const fileInput = document.getElementById('scan-file-input');

  dropzone?.addEventListener('dragover', (e) => {
    e.preventDefault();
    dropzone.classList.add('drag-over-dropzone');
  });

  dropzone?.addEventListener('dragleave', () => {
    dropzone.classList.remove('drag-over-dropzone');
  });

  dropzone?.addEventListener('drop', (e) => {
    e.preventDefault();
    dropzone.classList.remove('drag-over-dropzone');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      processScannedFile(e.dataTransfer.files[0]);
    }
  });

  fileInput?.addEventListener('change', () => {
    if (fileInput.files && fileInput.files.length > 0) {
      processScannedFile(fileInput.files[0]);
    }
  });

  // Clear upload file
  document.getElementById('scan-clear-image-btn')?.addEventListener('click', () => {
    document.getElementById('scan-image-preview-container')?.classList.add('hidden');
    dropzone?.classList.remove('hidden');
    fileInput.value = '';
    resetScanResults();
  });

  // Copy result action
  document.getElementById('scan-action-copy')?.addEventListener('click', () => {
    const text = document.getElementById('scan-result-text')?.innerText;
    if (text) {
      navigator.clipboard.writeText(text);
      showToast('Scanned result copied to clipboard!', 'success');
    }
  });

  // Camera stream start buttons
  document.getElementById('scan-camera-start-btn')?.addEventListener('click', startLiveCameraScanner);
  document.getElementById('scan-camera-stop-action')?.addEventListener('click', stopLiveCameraScanner);

  // Torch toggle trigger
  document.getElementById('scan-torch-toggle')?.addEventListener('click', toggleCameraTorch);

  // Clear Session History trigger
  document.getElementById('scan-btn-clear-history')?.addEventListener('click', () => {
    scanHistory = [];
    renderScanHistory();
    showToast('Session scanned history cleared.', 'info');
  });
}

function processScannedFile(file) {
  if (!file || !file.type.startsWith('image/')) {
    showToast('Invalid file format. Please upload a QR image.', 'error');
    return;
  }

  const dropzone = document.getElementById('scan-dropzone');
  const previewContainer = document.getElementById('scan-image-preview-container');
  const canvas = document.getElementById('scan-image-canvas');
  if (!previewContainer || !canvas || !dropzone) return;

  const reader = new FileReader();
  reader.onload = (e) => {
    const img = new Image();
    img.onload = () => {
      // Setup Canvas
      const ctx = canvas.getContext('2d');
      canvas.width = img.width;
      canvas.height = img.height;
      ctx.drawImage(img, 0, 0);

      // Perform decoding with jsQR
      const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
      const decoded = jsQR(imgData.data, imgData.width, imgData.height);

      // Transition visibility states
      dropzone.classList.add('hidden');
      previewContainer.classList.remove('hidden');

      if (decoded) {
        // Draw green bounding polygon highlighting detected code
        drawScannedCodeHighlight(ctx, decoded.location);
        
        // Success actions
        handleScannedSuccess(decoded.data);
      } else {
        // Red framing boundary if not decoded
        showToast('No valid QR code detected in this file.', 'error');
        resetScanResults();
      }
    };
    img.src = e.target.result;
  };
  reader.readAsDataURL(file);
}

function drawScannedCodeHighlight(ctx, location) {
  ctx.strokeStyle = '#10b981'; // Emerald 500
  ctx.lineWidth = 4;
  ctx.lineJoin = 'round';
  
  ctx.beginPath();
  ctx.moveTo(location.topLeftCorner.x, location.topLeftCorner.y);
  ctx.lineTo(location.topRightCorner.x, location.topRightCorner.y);
  ctx.lineTo(location.bottomRightCorner.x, location.bottomRightCorner.y);
  ctx.lineTo(location.bottomLeftCorner.x, location.bottomLeftCorner.y);
  ctx.closePath();
  ctx.stroke();
}

function handleScannedSuccess(text) {
  playSuccessBeep();

  const emptyBox = document.getElementById('scan-result-empty');
  const dataBox = document.getElementById('scan-result-data-box');
  const resText = document.getElementById('scan-result-text');
  const badge = document.getElementById('scan-result-type-badge');
  const timestamp = document.getElementById('scan-result-timestamp');

  if (!emptyBox || !dataBox || !resText || !badge || !timestamp) return;

  // Sync timestamps
  const now = new Date();
  timestamp.innerText = `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')} Local`;

  // Filter type
  const isUrl = text.startsWith('http://') || text.startsWith('https://');
  badge.innerText = isUrl ? 'WEBSITE LINK' : 'PLAIN TEXT';
  badge.className = `inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold ${
    isUrl ? 'bg-blue-500/10 border border-blue-200/30 text-blue-600 dark:text-blue-400' : 'bg-emerald-500/10 border border-emerald-200/30 text-emerald-600 dark:text-emerald-400'
  }`;

  resText.innerText = text;

  // Toggle buttons
  const linkAction = document.getElementById('scan-action-link');
  if (linkAction) {
    if (isUrl) {
      linkAction.href = text;
      linkAction.classList.remove('hidden');
    } else {
      linkAction.classList.add('hidden');
    }
  }

  // Toggle search button
  const searchAction = document.getElementById('scan-action-search');
  if (searchAction) {
    if (!isUrl) {
      searchAction.classList.remove('hidden');
      // On click search the text
      searchAction.onclick = () => {
        window.open(`https://www.google.com/search?q=${encodeURIComponent(text)}`, '_blank');
      };
    } else {
      searchAction.classList.add('hidden');
    }
  }

  // View state transitions
  emptyBox.classList.add('hidden');
  dataBox.classList.remove('hidden');

  // Push history log
  if (!scanHistory.some(item => item.text === text)) {
    scanHistory.unshift({ text, type: isUrl ? 'URL' : 'TEXT', time: now.toLocaleTimeString() });
    renderScanHistory();
  }

  showToast('QR code scanned successfully!', 'success');
}

function resetScanResults() {
  document.getElementById('scan-result-empty')?.classList.remove('hidden');
  document.getElementById('scan-result-data-box')?.classList.add('hidden');
}

function renderScanHistory() {
  const container = document.getElementById('scan-history-list');
  if (!container) return;

  if (scanHistory.length === 0) {
    container.innerHTML = `<div class="text-[10px] text-slate-400 dark:text-slate-500 italic text-center py-4">No logged scans in this session.</div>`;
    return;
  }

  container.innerHTML = scanHistory.map((item, idx) => `
    <div class="flex items-center justify-between p-2.5 rounded-xl border border-slate-100 dark:border-slate-800/40 bg-white/50 dark:bg-slate-900/40 text-xs gap-3">
      <div class="flex-1 min-w-0">
        <div class="flex items-center gap-1.5 mb-1">
          <span class="text-[9px] font-bold px-1.5 py-0.5 rounded-md ${
            item.type === 'URL' ? 'bg-blue-500/10 text-blue-500' : 'bg-emerald-500/10 text-emerald-500'
          }">${item.type}</span>
          <span class="text-[9px] text-slate-400 font-mono">${item.time}</span>
        </div>
        <div class="font-mono text-[10px] text-slate-600 dark:text-slate-300 truncate">${item.text}</div>
      </div>
      <div class="flex gap-1.5">
        <button class="p-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:text-blue-500 cursor-pointer" onclick="navigator.clipboard.writeText('${item.text}'); showToast('Copied history item!', 'success');" title="Copy text">
          <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5a2 2 0 002 2h2a2 2 0 002-2" /></svg>
        </button>
        ${item.type === 'URL' ? `
          <a href="${item.text}" target="_blank" class="p-1 rounded-md bg-slate-100 dark:bg-slate-800 hover:text-blue-500 flex items-center justify-center">
            <svg class="w-3.5 h-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2"><path stroke-linecap="round" stroke-linejoin="round" d="M10 6H6a2 2 0 00-2 2v10a2 2 0 002 2h10a2 2 0 002-2v-4M14 4h6m0 0v6m0-6L10 14" /></svg>
          </a>
        ` : ''}
      </div>
    </div>
  `).join('');
}

// Webcam stream controllers
async function startLiveCameraScanner() {
  const fallbackBox = document.getElementById('scan-camera-fallback');
  const video = document.getElementById('scan-video');
  const viewfinder = document.getElementById('scan-viewfinder');
  const controlsBox = document.getElementById('scan-camera-controls');

  if (!video || !viewfinder) return;

  try {
    stopLiveCameraScanner(); // clean existing tracks if any

    const stream = await navigator.mediaDevices.getUserMedia({
      video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } }
    });

    scannerStream = stream;
    video.srcObject = stream;
    video.setAttribute('playsinline', true);
    video.classList.remove('hidden');

    // UI state transitions
    fallbackBox?.classList.add('hidden');
    viewfinder.classList.remove('hidden');
    controlsBox?.classList.remove('hidden');

    // Play video
    await video.play();

    // Spawn enumerations
    enumerateCameraInputDevices();

    // Spawn camera decoding tick loop
    scannerLoopId = requestAnimationFrame(webcamTickLoop);
    showToast('Webcam stream started successfully.', 'info');
  } catch (err) {
    console.error('Camera capture error:', err);
    showToast('Camera access blocked or device unavailable.', 'error');
  }
}

function stopLiveCameraScanner() {
  if (scannerStream) {
    scannerStream.getTracks().forEach(track => track.stop());
    scannerStream = null;
  }
  if (scannerLoopId) {
    cancelAnimationFrame(scannerLoopId);
    scannerLoopId = null;
  }

  const video = document.getElementById('scan-video');
  const viewfinder = document.getElementById('scan-viewfinder');
  const fallbackBox = document.getElementById('scan-camera-fallback');
  const controlsBox = document.getElementById('scan-camera-controls');

  if (video) {
    video.srcObject = null;
    video.classList.add('hidden');
  }
  viewfinder?.classList.add('hidden');
  fallbackBox?.classList.remove('hidden');
  controlsBox?.classList.add('hidden');
}

// Fast Web Video frame processing pipeline
function webcamTickLoop() {
  const video = document.getElementById('scan-video');
  if (video && video.readyState === video.HAVE_ENOUGH_DATA) {
    // We draw frames onto a temporary canvas offscreen for parsing
    const tempCanvas = document.createElement('canvas');
    tempCanvas.width = video.videoWidth;
    tempCanvas.height = video.videoHeight;
    const tempCtx = tempCanvas.getContext('2d');
    tempCtx.drawImage(video, 0, 0, tempCanvas.width, tempCanvas.height);

    const imgData = tempCtx.getImageData(0, 0, tempCanvas.width, tempCanvas.height);
    const decoded = jsQR(imgData.data, imgData.width, imgData.height);

    if (decoded) {
      // Decode lock success
      handleScannedSuccess(decoded.data);
      // Wait for 3 seconds before continuing scans to prevent repeat trigger bouncings
      stopLiveCameraScanner();
      return;
    }
  }

  if (scannerStream) {
    scannerLoopId = requestAnimationFrame(webcamTickLoop);
  }
}

async function enumerateCameraInputDevices() {
  const selector = document.getElementById('scan-device-select');
  if (!selector) return;

  try {
    const devices = await navigator.mediaDevices.enumerateDevices();
    const videoInputs = devices.filter(d => d.kind === 'videoinput');

    selector.innerHTML = videoInputs.map((device, idx) => `
      <option value="${device.deviceId}">${device.label || `Camera ${idx + 1}`}</option>
    `).join('');

    selector.addEventListener('change', async () => {
      stopLiveCameraScanner();
      const selectedId = selector.value;

      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { deviceId: { exact: selectedId }, width: { ideal: 1280 }, height: { ideal: 720 } }
        });

        scannerStream = stream;
        const video = document.getElementById('scan-video');
        video.srcObject = stream;
        await video.play();

        scannerLoopId = requestAnimationFrame(webcamTickLoop);
      } catch (err) {
        showToast('Failed to change camera device.', 'error');
      }
    });
  } catch (e) {
    console.warn('Media devices enumeration failed:', e);
  }
}

let isTorchActive = false;
async function toggleCameraTorch() {
  if (!scannerStream) {
    showToast('Webcam is not active.', 'error');
    return;
  }

  const track = scannerStream.getVideoTracks()[0];
  const capabilities = track.getCapabilities();

  if (!capabilities.torch) {
    showToast('Flashlight torch constraint not supported on this device/camera.', 'error');
    return;
  }

  try {
    isTorchActive = !isTorchActive;
    await track.applyConstraints({
      advanced: [{ torch: isTorchActive }]
    });
    showToast(isTorchActive ? 'Torch light turned ON.' : 'Torch light turned OFF.', 'success');
  } catch (err) {
    showToast('Failed to toggle camera flash.', 'error');
  }
}

// ==========================================
// 3. BARCODE GENERATOR LOGIC
// ==========================================
const BARCODE_FORMAT_DESCRIPTIONS = {
  CODE128: "CODE128: Alphanumeric variable-width barcode. Ideal for custom letters, numbers, and symbols.",
  EAN13: "EAN-13: Requires exactly 12 or 13 numeric digits. Common on international retail products.",
  EAN8: "EAN-8: Requires exactly 7 or 8 numeric digits. Used for smaller items.",
  UPC: "UPC-A: Requires exactly 11 or 12 numeric digits. Standard US retail marking.",
  CODE39: "CODE39: Variable alphanumeric format. Requires uppercase letters, digits, and space/symbols (- . $ / + %).",
  ITF14: "ITF-14: Requires exactly 13 or 14 numeric digits. Ideal for logistics packaging cartons.",
  codabar: "Codabar: Variable length numbers with specific start/stop uppercase letters (A, B, C, D) around digits.",
  MSI: "MSI Barcode: Variable length numeric format. Frequently used in warehouse inventory.",
  pharmacode: "Pharmacode: Numerical only, range 3 to 131070. Used on medication packaging controls."
};

function updateBarcodeHelpText() {
  const format = document.getElementById('bc-select-format')?.value || 'CODE128';
  const label = document.getElementById('bc-format-help');
  if (label) {
    label.innerText = BARCODE_FORMAT_DESCRIPTIONS[format] || '';
  }
}

function validateBarcodeData(format, value) {
  if (!value || value.trim() === '') {
    return 'Value is required';
  }

  const numericOnly = /^\d+$/;

  switch (format) {
    case 'EAN13':
      if (!numericOnly.test(value)) return 'EAN-13 requires numerical characters only';
      if (value.length !== 12 && value.length !== 13) return 'EAN-13 must be exactly 12 or 13 digits long';
      break;
    case 'EAN8':
      if (!numericOnly.test(value)) return 'EAN-8 requires numerical characters only';
      if (value.length !== 7 && value.length !== 8) return 'EAN-8 must be exactly 7 or 8 digits long';
      break;
    case 'UPC':
      if (!numericOnly.test(value)) return 'UPC-A requires numerical characters only';
      if (value.length !== 11 && value.length !== 12) return 'UPC-A must be exactly 11 or 12 digits long';
      break;
    case 'ITF14':
      if (!numericOnly.test(value)) return 'ITF-14 requires numerical characters only';
      if (value.length !== 13 && value.length !== 14) return 'ITF-14 must be exactly 13 or 14 digits long';
      break;
    case 'pharmacode':
      if (!numericOnly.test(value)) return 'Pharmacode requires numerical characters only';
      const num = parseInt(value, 10);
      if (isNaN(num) || num < 3 || num > 131070) return 'Pharmacode number must be between 3 and 131070';
      break;
    case 'MSI':
      if (!numericOnly.test(value)) return 'MSI format requires numbers only';
      break;
    case 'CODE39':
      const code39Regex = /^[0-9A-Z\-.\s$/+%=*]+$/;
      if (!code39Regex.test(value)) return 'CODE39 characters limited to A-Z, 0-9, and symbols (- . $ / + % space)';
      break;
    case 'codabar':
      const codabarRegex = /^[A-D]?[0-9\-$:/.+]+[A-D]?$/i;
      if (!codabarRegex.test(value)) return 'Codabar requires numbers with optional start/stop chars (A, B, C, D)';
      break;
  }
  return null;
}

function generateBarcode() {
  const format = document.getElementById('bc-select-format')?.value || 'CODE128';
  let value = document.getElementById('bc-input-data')?.value || '';
  
  const errorLabel = document.getElementById('bc-validation-error');
  const previewBox = document.getElementById('bc-svg');
  if (!previewBox) return;

  // Format help labels
  updateBarcodeHelpText();

  // Validate characters before drawing
  const validationError = validateBarcodeData(format, value);
  if (validationError) {
    if (errorLabel) {
      errorLabel.innerText = `Validation Error: ${validationError}`;
      errorLabel.classList.remove('hidden');
    }
    previewBox.style.opacity = '0.15'; // shade out old preview
    return;
  }

  // Hide errors on success
  if (errorLabel) {
    errorLabel.classList.add('hidden');
  }
  previewBox.style.opacity = '1.0';

  // Read config settings
  const barWidth = parseFloat(document.getElementById('bc-slider-width')?.value || '2');
  const barHeight = parseFloat(document.getElementById('bc-slider-height')?.value || '100');
  const displayValue = document.getElementById('bc-check-text')?.checked;
  const bcColorLines = document.getElementById('bc-color-fg')?.value || '#000000';
  const bcColorBg = document.getElementById('bc-color-bg')?.value || '#ffffff';

  const textPosition = document.getElementById('bc-select-text-pos')?.value || 'bottom';
  const textAlign = document.getElementById('bc-select-text-align')?.value || 'center';
  const textMargin = parseFloat(document.getElementById('bc-slider-text-margin')?.value || '2');
  const fontSize = parseFloat(document.getElementById('bc-slider-font-size')?.value || '20');

  // Sync Slider labels
  document.getElementById('bc-width-label').innerText = `Bar Width Scale: ${barWidth} px`;
  document.getElementById('bc-height-label').innerText = `Bar Height: ${barHeight} px`;
  document.getElementById('bc-text-margin-label').innerText = `Text Margin/Padding: ${textMargin} px`;
  document.getElementById('bc-font-size-label').innerText = `Font Size: ${fontSize} px`;

  try {
    JsBarcode("#bc-svg", value, {
      format: format,
      lineColor: bcColorLines,
      background: bcColorBg,
      width: barWidth,
      height: barHeight,
      displayValue: displayValue,
      textPosition: textPosition,
      textAlign: textAlign,
      textMargin: textMargin,
      fontSize: fontSize,
      fontOptions: 'bold',
      valid: (valid) => {
        if (!valid) {
          if (errorLabel) {
            errorLabel.innerText = "Error: Invalid symbology check digit rules.";
            errorLabel.classList.remove('hidden');
          }
          previewBox.style.opacity = '0.15';
        }
      }
    });
  } catch (err) {
    console.warn('JsBarcode drawing crashed:', err);
    if (errorLabel) {
      errorLabel.innerText = "Rendering crashed. Check symbol integrity formats.";
      errorLabel.classList.remove('hidden');
    }
    previewBox.style.opacity = '0.15';
  }
}

function setupBarcodeGeneratorHandlers() {
  const inputs = [
    'bc-select-format', 'bc-input-data', 'bc-slider-width', 'bc-slider-height',
    'bc-check-text', 'bc-select-text-pos', 'bc-select-text-align',
    'bc-slider-text-margin', 'bc-slider-font-size', 'bc-color-fg', 'bc-color-bg'
  ];

  inputs.forEach(id => {
    document.getElementById(id)?.addEventListener('input', generateBarcode);
    document.getElementById(id)?.addEventListener('change', generateBarcode);
  });

  // Toggle Text Settings Subpanels
  const checkText = document.getElementById('bc-check-text');
  const textControls = document.getElementById('bc-text-controls');
  checkText?.addEventListener('change', () => {
    if (checkText.checked) {
      textControls?.classList.remove('opacity-40', 'pointer-events-none');
    } else {
      textControls?.classList.add('opacity-40', 'pointer-events-none');
    }
  });

  // Presets Fg Colors
  const bcColorLines = document.getElementById('bc-color-fg');
  document.querySelectorAll('#bc-fg-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-color');
      if (color && bcColorLines) {
        bcColorLines.value = color;
        generateBarcode();
      }
    });
  });

  // Presets Bg Colors
  const bcColorBg = document.getElementById('bc-color-bg');
  document.querySelectorAll('#bc-bg-presets button').forEach(btn => {
    btn.addEventListener('click', () => {
      const color = btn.getAttribute('data-color');
      if (color && bcColorBg) {
        bcColorBg.value = color;
        generateBarcode();
      }
    });
  });

  // Trigger setup format update immediately
  updateBarcodeHelpText();

  // Trigger initial generate
  generateBarcode();

  // Bind downloads
  document.getElementById('bc-btn-download-svg')?.addEventListener('click', () => {
    triggerBarcodeDownload('svg');
  });
  document.getElementById('bc-btn-download-png')?.addEventListener('click', () => {
    triggerBarcodeDownload('png');
  });
  document.getElementById('bc-btn-download-jpg')?.addEventListener('click', () => {
    triggerBarcodeDownload('jpg');
  });

  document.getElementById('bc-btn-copy')?.addEventListener('click', copyBarcodeToClipboard);
}

function triggerBarcodeDownload(format) {
  const svg = document.getElementById('bc-svg');
  if (!svg) return;

  const timestamp = new Date().toISOString().replace(/[:.]/g, '-');
  const filename = `toolhub-barcode-${timestamp}`;

  // SVG direct extraction is highly precise & scalable
  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svg);

  if (format === 'svg') {
    const blob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.svg`;
    link.click();
    URL.revokeObjectURL(url);
    showToast('Vector barcode SVG downloaded successfully!', 'success');
    return;
  }

  // Draw SVG onto canvas to export raster PNG or JPG
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);
  
  const img = new Image();
  img.onload = () => {
    // Canvas dimensions should matching SVG bounding box exactly
    const bbox = svg.getBBox();
    const padding = 20;

    const canvas = document.getElementById('bc-hidden-canvas');
    canvas.width = bbox.width + padding * 2;
    canvas.height = bbox.height + padding * 2;
    
    const ctx = canvas.getContext('2d');
    
    // Clear / background fill
    ctx.fillStyle = format === 'jpg' ? '#ffffff' : (document.getElementById('bc-color-bg')?.value || '#ffffff');
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Draw centering
    ctx.drawImage(img, padding - bbox.x, padding - bbox.y);

    const dataUrl = canvas.toDataURL(format === 'png' ? 'image/png' : 'image/jpeg', 1.0);
    const link = document.createElement('a');
    link.href = dataUrl;
    link.download = `${filename}.${format}`;
    link.click();

    URL.revokeObjectURL(url);
    showToast(`${format.toUpperCase()} barcode image downloaded successfully!`, 'success');
  };
  img.src = url;
}

function copyBarcodeToClipboard() {
  const svg = document.getElementById('bc-svg');
  if (!svg) return;

  const serializer = new XMLSerializer();
  const svgString = serializer.serializeToString(svg);
  const svgBlob = new Blob([svgString], { type: 'image/svg+xml;charset=utf-8' });
  const url = URL.createObjectURL(svgBlob);

  const img = new Image();
  img.onload = () => {
    const bbox = svg.getBBox();
    const padding = 20;

    const canvas = document.getElementById('bc-hidden-canvas');
    canvas.width = bbox.width + padding * 2;
    canvas.height = bbox.height + padding * 2;
    const ctx = canvas.getContext('2d');

    ctx.fillStyle = document.getElementById('bc-color-bg')?.value || '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, padding - bbox.x, padding - bbox.y);

    canvas.toBlob(async (blob) => {
      if (!blob) {
        showToast('Clipboard conversion failed.', 'error');
        return;
      }
      try {
        const data = [new ClipboardItem({ 'image/png': blob })];
        await navigator.clipboard.write(data);
        showToast('Barcode image copied directly to clipboard!', 'success');
      } catch (err) {
        showToast('Clipboard permissions block or not supported.', 'error');
      }
      URL.revokeObjectURL(url);
    });
  };
  img.src = url;
}

// ==========================================
// CORE SYSTEM LOADER
// ==========================================
function initQrTools() {
  setupTheme();
  
  // Hash routing activation
  handleUrlHashRouting();
  window.addEventListener('hashchange', handleUrlHashRouting);

  // Setup tab button triggers
  document.querySelectorAll('.studio-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.getAttribute('data-tab');
      if (tabId) {
        switchStudioTab(tabId);
      }
    });
  });

  // Setup sub-handlers
  setupQrGeneratorHandlers();
  setupQrScannerHandlers();
  setupBarcodeGeneratorHandlers();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initQrTools);
} else {
  initQrTools();
}
