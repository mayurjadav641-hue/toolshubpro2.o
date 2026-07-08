/**
 * Dev & Coding Studio - Core Engine Script
 * 100% client-side, offline-secure processing.
 */

function initDevTools() {
  // ==========================================
  // STATE MANAGEMENT & ROUTING
  // ==========================================
  let activeTabId = 'json-formatter';
  let activeIndent = '  '; // Default 2 Spaces
  let activeEncodeMode = 'text'; // 'text' | 'file'
  let activeDecodeMode = 'text'; // 'text' | 'file'
  
  // Selected encoder file storage
  let encodedFileBase64 = '';
  let encodedFileName = '';
  let encodedFileSizeStr = '';
  let encodedFileType = '';

  // DOM elements cache
  const tabs = document.querySelectorAll('.studio-tab');
  const sections = document.querySelectorAll('.workspace-section');
  const themeToggle = document.getElementById('theme-toggle');
  const themeSun = document.getElementById('theme-sun');
  const themeMoon = document.getElementById('theme-moon');

  // Init Theme and Icons
  setupTheme();

  // Navigation Controller (URL hash based or Click based)
  function initRouting() {
    const hash = window.location.hash.replace('#', '');
    if (hash && ['json-formatter', 'json-validator', 'uuid-generator', 'base64-encoder', 'base64-decoder'].includes(hash)) {
      switchTab(hash);
    } else {
      switchTab('json-formatter');
    }
  }

  function switchTab(targetId) {
    activeTabId = targetId;
    
    // Update tabs visual state
    tabs.forEach(tab => {
      if (tab.getAttribute('data-target') === targetId) {
        tab.classList.add('active');
      } else {
        tab.classList.remove('active');
      }
    });

    // Toggle content sections
    sections.forEach(sec => {
      if (sec.id === `workspace-${targetId}`) {
        sec.classList.remove('hidden');
      } else {
        sec.classList.add('hidden');
      }
    });

    // Update URL hash without scroll jump
    history.replaceState(null, null, `#${targetId}`);
  }

  // Bind Navigation Clicks
  tabs.forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-target');
      switchTab(target);
      showToast(`Switched to ${tab.textContent.trim()}`, 'info');
    });
  });

  // Handle back/forward buttons
  window.addEventListener('hashchange', () => {
    const hash = window.location.hash.replace('#', '');
    if (hash) switchTab(hash);
  });

  initRouting();

  // ==========================================
  // THEME SWITCHER
  // ==========================================
  function setupTheme() {
    const isDark = document.documentElement.classList.contains('dark');
    if (isDark) {
      themeSun.classList.remove('hidden');
      themeMoon.classList.add('hidden');
    } else {
      themeSun.classList.add('hidden');
      themeMoon.classList.remove('hidden');
    }

    themeToggle.addEventListener('click', () => {
      const html = document.documentElement;
      if (html.classList.contains('dark')) {
        html.classList.remove('dark');
        localStorage.setItem('theme', 'light');
        themeSun.classList.add('hidden');
        themeMoon.classList.remove('hidden');
        showToast('Switched to Light Theme', 'info');
      } else {
        html.classList.add('dark');
        localStorage.setItem('theme', 'dark');
        themeSun.classList.remove('hidden');
        themeMoon.classList.add('hidden');
        showToast('Switched to Dark Theme', 'info');
      }
    });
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

  // Helper: Copy string to clipboard
  function copyToClipboard(text, successMsg = 'Copied to clipboard!') {
    if (!text || text.trim() === '') {
      showToast('Nothing to copy!', 'error');
      return;
    }
    navigator.clipboard.writeText(text).then(() => {
      showToast(successMsg, 'success');
    }).catch(() => {
      showToast('Copy failed, please copy manually.', 'error');
    });
  }

  // ==========================================
  // UTILITY 1: JSON FORMATTER
  // ==========================================
  const jsonInput = document.getElementById('json-input');
  const jsonOutput = document.getElementById('json-output');
  const jsonInputStats = document.getElementById('json-input-stats');
  const jsonOutputStats = document.getElementById('json-output-stats');
  const btnJsonFormat = document.getElementById('btn-json-format');
  const btnJsonMinify = document.getElementById('btn-json-minify');
  const btnJsonCopy = document.getElementById('btn-json-copy');
  const btnJsonClear = document.getElementById('btn-json-clear');
  const btnJsonSample = document.getElementById('btn-json-sample');

  const indentBtns = {
    '2': document.getElementById('indent-2'),
    '4': document.getElementById('indent-4'),
    'tab': document.getElementById('indent-tab')
  };

  // Indent setting toggle
  Object.keys(indentBtns).forEach(key => {
    indentBtns[key].addEventListener('click', () => {
      Object.values(indentBtns).forEach(btn => btn.classList.remove('active'));
      indentBtns[key].classList.add('active');
      if (key === '2') activeIndent = '  ';
      else if (key === '4') activeIndent = '    ';
      else activeIndent = '\t';
      
      showToast(`Indentation set to ${key === 'tab' ? 'Tabs' : key + ' Spaces'}`, 'info');
      
      // Auto-reformat if input exists
      if (jsonInput.value.trim() !== '') {
        formatJSON();
      }
    });
  });

  function updateJSONStats() {
    const inLen = jsonInput.value.length;
    const outLen = jsonOutput.value.length;
    jsonInputStats.textContent = `${inLen.toLocaleString()} chars`;
    jsonOutputStats.textContent = `${outLen.toLocaleString()} chars`;
  }

  jsonInput.addEventListener('input', updateJSONStats);

  function formatJSON() {
    const rawValue = jsonInput.value.trim();
    if (rawValue === '') {
      showToast('Please provide some JSON content.', 'error');
      return;
    }

    try {
      const parsed = JSON.parse(rawValue);
      const formatted = JSON.stringify(parsed, null, activeIndent);
      jsonOutput.value = formatted;
      updateJSONStats();
      showToast('JSON beautified successfully!');
    } catch (err) {
      jsonOutput.value = '';
      updateJSONStats();
      showToast(`Invalid JSON syntax: ${err.message}`, 'error');
    }
  }

  function minifyJSON() {
    const rawValue = jsonInput.value.trim();
    if (rawValue === '') {
      showToast('Please provide some JSON content.', 'error');
      return;
    }

    try {
      const parsed = JSON.parse(rawValue);
      const minified = JSON.stringify(parsed);
      jsonOutput.value = minified;
      updateJSONStats();
      showToast('JSON compressed successfully!');
    } catch (err) {
      jsonOutput.value = '';
      updateJSONStats();
      showToast(`Invalid JSON syntax: ${err.message}`, 'error');
    }
  }

  btnJsonFormat.addEventListener('click', formatJSON);
  btnJsonMinify.addEventListener('click', minifyJSON);
  
  btnJsonCopy.addEventListener('click', () => {
    copyToClipboard(jsonOutput.value, 'Formatted JSON copied to clipboard!');
  });

  btnJsonClear.addEventListener('click', () => {
    jsonInput.value = '';
    jsonOutput.value = '';
    updateJSONStats();
    showToast('Workspace cleared', 'info');
  });

  btnJsonSample.addEventListener('click', () => {
    const sample = {
      name: "ToolHub Pro",
      version: "1.4.0",
      releaseDate: "2026-07-06",
      offlineMode: true,
      technologies: ["HTML5", "CSS3", "JavaScript ES6", "Tailwind CSS"],
      author: {
        role: "Senior Full-Stack Engineer",
        portfolio: "Premium Static Studios"
      },
      stats: {
        activeToolsCount: 45,
        rating: 4.95,
        reviews: 24050
      },
      supportedBrowsers: ["Chrome", "Safari", "Edge", "Firefox"]
    };
    jsonInput.value = JSON.stringify(sample, null, 2);
    formatJSON();
  });


  // ==========================================
  // UTILITY 2: JSON VALIDATOR & LINTER
  // ==========================================
  const validatorInput = document.getElementById('validator-input');
  const validatorStatus = document.getElementById('validator-status');
  const btnJsonValidate = document.getElementById('btn-json-validate');
  const btnValidatorSample = document.getElementById('btn-validator-sample');
  const btnValidatorClear = document.getElementById('btn-validator-clear');
  const validatorActionsPanel = document.getElementById('validator-actions-panel');
  const btnJsonAutofix = document.getElementById('btn-json-autofix');

  function validateJSON() {
    const rawValue = validatorInput.value.trim();
    if (rawValue === '') {
      showToast('Please provide some JSON to validate.', 'error');
      validatorStatus.classList.add('hidden');
      validatorActionsPanel.classList.add('hidden');
      return;
    }

    validatorStatus.classList.remove('hidden');

    try {
      const parsed = JSON.parse(rawValue);
      
      // Success Render
      validatorStatus.className = "rounded-2xl border border-emerald-500/20 bg-emerald-500/5 text-emerald-600 dark:text-emerald-400 p-5 flex items-start gap-4 transition-all";
      validatorStatus.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-emerald-500/10 text-emerald-500 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <div>
          <div class="font-bold text-sm">Valid JSON!</div>
          <div class="text-[11px] text-slate-500 dark:text-slate-400 mt-1 leading-relaxed">
            The document complies perfectly with the official RFC 8259 specifications. All nodes, double quotes, nested elements, and structures are verified.
          </div>
        </div>
      `;
      validatorActionsPanel.classList.add('hidden');
      showToast('JSON validation passed!', 'success');

    } catch (err) {
      // Parse Error location
      const errorMsg = err.message;
      let lineNum = null;
      let colNum = null;

      // Extract error coordinates
      // Chrome/V8: "Unexpected token } in JSON at position 234" or "Unexpected number in JSON at position 12"
      // Firefox: "JSON.parse: expected double-quoted property name at line 3 column 5"
      const ffMatch = errorMsg.match(/line (\d+) column (\d+)/);
      if (ffMatch) {
        lineNum = parseInt(ffMatch[1], 10);
        colNum = parseInt(ffMatch[2], 10);
      } else {
        // Fallback finder using position
        const posMatch = errorMsg.match(/position (\d+)/);
        if (posMatch) {
          const pos = parseInt(posMatch[1], 10);
          const linesBefore = rawValue.substring(0, pos).split('\n');
          lineNum = linesBefore.length;
          colNum = linesBefore[linesBefore.length - 1].length + 1;
        }
      }

      // Generate visual error pointer
      let helperLinterLine = '';
      if (lineNum !== null && colNum !== null) {
        const lines = rawValue.split('\n');
        const targetLineStr = lines[lineNum - 1] || '';
        const marker = ' '.repeat(Math.max(0, colNum - 1)) + '▲';
        helperLinterLine = `
          <div class="mt-3 p-3 bg-rose-950/20 rounded-lg border border-rose-500/10 text-rose-300 font-mono text-[10px] space-y-1 overflow-x-auto">
            <div class="text-slate-500 text-[9px] uppercase tracking-wider font-bold mb-1">Snippet Linter:</div>
            <div>Line ${lineNum}: <span class="text-rose-400 font-bold">${targetLineStr}</span></div>
            <div class="text-rose-500 font-bold">${marker}</div>
          </div>
        `;
      }

      // Error Render
      validatorStatus.className = "rounded-2xl border border-rose-500/20 bg-rose-500/5 text-rose-600 dark:text-rose-400 p-5 flex items-start gap-4 transition-all";
      validatorStatus.innerHTML = `
        <div class="w-10 h-10 rounded-full bg-rose-500/10 text-rose-500 flex items-center justify-center shrink-0">
          <svg class="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2.5">
            <path stroke-linecap="round" stroke-linejoin="round" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" />
          </svg>
        </div>
        <div class="flex-1">
          <div class="font-bold text-sm">JSON Syntax Error Found</div>
          <div class="text-xs text-rose-500/90 font-semibold mt-1 font-mono">${errorMsg}</div>
          ${lineNum ? `<div class="text-[10px] text-slate-500 dark:text-slate-400 mt-0.5">Location: Row ${lineNum}, Col ${colNum}</div>` : ''}
          ${helperLinterLine}
        </div>
      `;

      // Show auto-fix suggestions
      validatorActionsPanel.classList.remove('hidden');
      showToast('JSON validation failed. See error details.', 'error');
    }
  }

  // Auto-Fix Parser
  function autoFixJSON() {
    let raw = validatorInput.value;
    if (!raw.trim()) return;

    try {
      // 1. Convert single quotes surrounding keys or strings to double quotes
      // Simple regex for string conversions
      raw = raw.replace(/'([^'\\]*(?:\\.[^'\\]*)*)'/g, '"$1"');

      // 2. Wrap unquoted keys with double quotes
      // e.g. { name: "John" } -> { "name": "John" }
      raw = raw.replace(/([{,]\s*)([a-zA-Z0-9_$]+)\s*:/g, '$1"$2":');

      // 3. Strip trailing commas before closing braces/brackets
      raw = raw.replace(/,\s*([}\]])/g, '$1');

      // Attempt parsing to see if it works now
      const parsed = JSON.parse(raw);
      validatorInput.value = JSON.stringify(parsed, null, 2);
      validateJSON();
      showToast('Successfully repaired common JSON syntax bugs!', 'success');
    } catch (e) {
      // Attempt generic outer bracket repair
      try {
        let repaired = raw.trim();
        if (repaired.startsWith('{') && !repaired.endsWith('}')) repaired += '}';
        else if (repaired.startsWith('[') && !repaired.endsWith(']')) repaired += ']';
        
        const parsed = JSON.parse(repaired);
        validatorInput.value = JSON.stringify(parsed, null, 2);
        validateJSON();
        showToast('Syntax balanced & repaired!', 'success');
      } catch (innerErr) {
        showToast('Syntax is too broken for automatic repair. Please fix it manually.', 'error');
      }
    }
  }

  btnJsonValidate.addEventListener('click', validateJSON);
  btnJsonAutofix.addEventListener('click', autoFixJSON);
  
  btnValidatorClear.addEventListener('click', () => {
    validatorInput.value = '';
    validatorStatus.classList.add('hidden');
    validatorActionsPanel.classList.add('hidden');
    showToast('Linter cleared', 'info');
  });

  btnValidatorSample.addEventListener('click', () => {
    // Paste an explicitly broken JSON with trailing commas, unquoted key, and single quotes
    const errorSample = `{
  name: 'Broken JSON Example',
  'issue': "contains single quotes and trailing commas",
  details: {
    unquotedKeys: true,
    trailingComma: "here",
  },
}`;
    validatorInput.value = errorSample;
    validateJSON();
  });


  // ==========================================
  // UTILITY 3: UUID GENERATOR
  // ==========================================
  const uuidQtySlider = document.getElementById('uuid-qty-slider');
  const uuidQtyDisplay = document.getElementById('uuid-qty-display');
  const uuidUppercase = document.getElementById('uuid-uppercase');
  const uuidHyphens = document.getElementById('uuid-hyphens');
  const uuidBraces = document.getElementById('uuid-braces');
  const uuidOutput = document.getElementById('uuid-output');
  const uuidLogStats = document.getElementById('uuid-log-stats');
  const btnUuidGenerate = document.getElementById('btn-uuid-generate');
  const btnUuidCopy = document.getElementById('btn-uuid-copy');
  const btnUuidDownload = document.getElementById('btn-uuid-download');
  const uuidPresetBtns = document.querySelectorAll('.uuid-preset-btn');

  // Handle preset quantities
  uuidPresetBtns.forEach(btn => {
    btn.addEventListener('click', () => {
      const val = btn.getAttribute('data-value');
      uuidQtySlider.value = val;
      uuidQtyDisplay.textContent = val;
    });
  });

  uuidQtySlider.addEventListener('input', (e) => {
    uuidQtyDisplay.textContent = e.target.value;
  });

  // Unique state components for V1 generator
  let uuidV1ClockSeq = Math.floor(Math.random() * 0x3fff);
  let uuidV1Node = new Uint8Array(6);
  crypto.getRandomValues(uuidV1Node);
  uuidV1Node[0] |= 0x01; // multicast bit set

  // Real-spec generators
  function getUUIDv4() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => {
      const r = crypto.getRandomValues(new Uint8Array(1))[0] & 15;
      const v = c === 'x' ? r : (r & 3 | 8);
      return v.toString(16);
    });
  }

  function getUUIDv7() {
    const timestamp = Date.now(); // ms unix timestamp
    const hexTimestamp = timestamp.toString(16).padStart(12, '0');
    
    const randBytes = new Uint8Array(10);
    crypto.getRandomValues(randBytes);
    
    const timeHighAndVersion = ((randBytes[0] & 0x0f) | 0x70).toString(16).padStart(2, '0') + randBytes[1].toString(16).padStart(2, '0');
    const variantAndRandom = ((randBytes[2] & 0x3f) | 0x80).toString(16).padStart(2, '0') + randBytes[3].toString(16).padStart(2, '0');
    const rest = Array.from(randBytes.slice(4)).map(b => b.toString(16).padStart(2, '0')).join('');
    
    return `${hexTimestamp.slice(0, 8)}-${hexTimestamp.slice(8, 12)}-${timeHighAndVersion}-${variantAndRandom}-${rest.slice(0, 12)}`;
  }

  function getUUIDv1() {
    const GREGORIAN_OFFSET = 12219292800000; // ms offset from 1582
    const nowMs = Date.now() + GREGORIAN_OFFSET;
    const ticks = BigInt(nowMs) * 10000n + BigInt(Math.floor(Math.random() * 10000));
    
    const timeLow = Number(ticks & 0xffffffffn).toString(16).padStart(8, '0');
    const timeMid = Number((ticks >> 32n) & 0xffffn).toString(16).padStart(4, '0');
    const timeHighAndVersion = Number(((ticks >> 48n) & 0x0fffn) | 0x1000n).toString(16).padStart(4, '0');
    
    const clockSeqHiAndReserved = ((uuidV1ClockSeq >> 8) & 0x3f) | 0x80;
    const clockSeqLow = uuidV1ClockSeq & 0xff;
    const clockSeq = clockSeqHiAndReserved.toString(16).padStart(2, '0') + clockSeqLow.toString(16).padStart(2, '0');
    
    const node = Array.from(uuidV1Node).map(b => b.toString(16).padStart(2, '0')).join('');
    
    return `${timeLow}-${timeMid}-${timeHighAndVersion}-${clockSeq}-${node}`;
  }

  function generateUUIDBatch() {
    const count = parseInt(uuidQtySlider.value, 10);
    const verInput = document.querySelector('input[name="uuid-ver"]:checked');
    const ver = verInput ? verInput.value : 'v4';
    
    const isUpper = uuidUppercase.checked;
    const isHyphens = uuidHyphens.checked;
    const isBraces = uuidBraces.checked;

    const list = [];
    for (let i = 0; i < count; i++) {
      let id = '';
      if (ver === 'v7') id = getUUIDv7();
      else if (ver === 'v1') id = getUUIDv1();
      else id = getUUIDv4();

      if (!isHyphens) {
        id = id.replace(/-/g, '');
      }
      
      if (isUpper) {
        id = id.toUpperCase();
      } else {
        id = id.toLowerCase();
      }

      if (isBraces) {
        id = `{${id}}`;
      }

      list.push(id);
    }

    uuidOutput.value = list.join('\n');
    uuidLogStats.textContent = `${count} generated (${ver.toUpperCase()})`;
    showToast(`Successfully generated ${count} UUIDs!`);
  }

  btnUuidGenerate.addEventListener('click', generateUUIDBatch);

  btnUuidCopy.addEventListener('click', () => {
    copyToClipboard(uuidOutput.value, 'UUID batch copied to clipboard!');
  });

  btnUuidDownload.addEventListener('click', () => {
    const text = uuidOutput.value.trim();
    if (!text) {
      showToast('Generate some UUIDs first.', 'error');
      return;
    }

    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `uuids-${Date.now()}.txt`;
    a.click();
    URL.revokeObjectURL(url);
    showToast('Download started successfully!');
  });

  // Auto run initial batch
  generateUUIDBatch();


  // ==========================================
  // UTILITY 4: BASE64 ENCODER (TEXT & FILE)
  // ==========================================
  const encodeTabText = document.getElementById('encode-tab-text');
  const encodeTabFile = document.getElementById('encode-tab-file');
  const encodeTextContainer = document.getElementById('encode-text-container');
  const encodeFileContainer = document.getElementById('encode-file-container');
  const encodeTextInput = document.getElementById('encode-text-input');
  
  const encodeFileInput = document.getElementById('encode-file-input');
  const encodeFileDropzone = document.getElementById('encode-file-dropzone');
  const encodeFileMeta = document.getElementById('encode-file-meta');
  const encodeFilename = document.getElementById('encode-filename');
  const encodeFilesize = document.getElementById('encode-filesize');
  const btnEncodeFileRemove = document.getElementById('btn-encode-file-remove');

  const encodeOutput = document.getElementById('encode-output');
  const encodeUrlsafe = document.getElementById('encode-urlsafe');
  const encodeDatauri = document.getElementById('encode-datauri');
  const encodeDatauriWrapper = document.getElementById('encode-datauri-wrapper');
  
  const btnEncodeAction = document.getElementById('btn-encode-action');
  const btnEncodeCopy = document.getElementById('btn-encode-copy');

  // Tab selections
  encodeTabText.addEventListener('click', () => {
    encodeTabText.classList.add('active');
    encodeTabFile.classList.remove('active');
    encodeTextContainer.classList.remove('hidden');
    encodeFileContainer.classList.add('hidden');
    encodeDatauriWrapper.classList.add('hidden');
    activeEncodeMode = 'text';
    resetEncoderOutput();
  });

  encodeTabFile.addEventListener('click', () => {
    encodeTabText.classList.remove('active');
    encodeTabFile.classList.add('active');
    encodeTextContainer.classList.add('hidden');
    encodeFileContainer.classList.remove('hidden');
    encodeDatauriWrapper.classList.remove('hidden');
    activeEncodeMode = 'file';
    resetEncoderOutput();
  });

  function resetEncoderOutput() {
    encodeOutput.value = '';
  }

  // Text encoder algorithm with robust UTF-8 support
  function utf8ToBase64(str) {
    return window.btoa(unescape(encodeURIComponent(str)));
  }

  function makeUrlSafeBase64(base64Str) {
    return base64Str
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=+$/, '');
  }

  // Run encoder
  function runEncoder() {
    const isUrlSafe = encodeUrlsafe.checked;

    if (activeEncodeMode === 'text') {
      const textVal = encodeTextInput.value;
      if (!textVal.trim()) {
        showToast('Please type some text to encode.', 'error');
        return;
      }
      try {
        let encoded = utf8ToBase64(textVal);
        if (isUrlSafe) {
          encoded = makeUrlSafeBase64(encoded);
        }
        encodeOutput.value = encoded;
        showToast('Text payload encoded!');
      } catch (err) {
        showToast('Failed to encode: ' + err.message, 'error');
      }
    } else {
      // File mode
      if (!encodedFileBase64) {
        showToast('Please upload or drag a local file first.', 'error');
        return;
      }

      let payload = encodedFileBase64;
      const includePrefix = encodeDatauri.checked;

      // Extract raw base64 if user does NOT want data URI prefix
      if (!includePrefix && payload.includes(';base64,')) {
        payload = payload.split(';base64,')[1];
      }

      if (isUrlSafe) {
        // Strip data prefix anyway if making URL-safe as a prefix is not standard there
        if (payload.includes(';base64,')) {
          payload = payload.split(';base64,')[1];
        }
        payload = makeUrlSafeBase64(payload);
      }

      encodeOutput.value = payload;
      showToast('File binary payload encoded!');
    }
  }

  btnEncodeAction.addEventListener('click', runEncoder);
  
  btnEncodeCopy.addEventListener('click', () => {
    copyToClipboard(encodeOutput.value, 'Base64 string copied!');
  });

  // Dropzone mechanics
  encodeFileDropzone.addEventListener('click', () => {
    encodeFileInput.click();
  });

  encodeFileInput.addEventListener('change', (e) => {
    const file = e.target.files[0];
    if (file) handleSelectedFile(file);
  });

  // Drag and drop event binders
  ['dragenter', 'dragover'].forEach(eventName => {
    encodeFileDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      encodeFileDropzone.classList.add('active');
    }, false);
  });

  ['dragleave', 'drop'].forEach(eventName => {
    encodeFileDropzone.addEventListener(eventName, (e) => {
      e.preventDefault();
      encodeFileDropzone.classList.remove('active');
    }, false);
  });

  encodeFileDropzone.addEventListener('drop', (e) => {
    const file = e.dataTransfer.files[0];
    if (file) handleSelectedFile(file);
  });

  function handleSelectedFile(file) {
    if (file.size > 50 * 1024 * 1024) {
      showToast('File size exceeds the 50MB ceiling limit.', 'error');
      return;
    }

    encodedFileName = file.name;
    encodedFileType = file.type || 'application/octet-stream';
    
    // File size formatting
    if (file.size < 1024) encodedFileSizeStr = `${file.size} Bytes`;
    else if (file.size < 1024 * 1024) encodedFileSizeStr = `${(file.size / 1024).toFixed(1)} KB`;
    else encodedFileSizeStr = `${(file.size / (1024 * 1024)).toFixed(1)} MB`;

    const reader = new FileReader();
    reader.onload = (event) => {
      encodedFileBase64 = event.target.result; // Dynamic Data URI
      
      // Update details card
      encodeFilename.textContent = encodedFileName;
      encodeFilesize.textContent = encodedFileSizeStr;
      
      encodeFileDropzone.classList.add('hidden');
      encodeFileMeta.classList.remove('hidden');
      showToast('File loaded and parsed locally!');
      
      // Auto run encode
      runEncoder();
    };
    reader.onerror = () => {
      showToast('Failed to read the chosen file.', 'error');
    };
    reader.readAsDataURL(file);
  }

  btnEncodeFileRemove.addEventListener('click', () => {
    encodedFileBase64 = '';
    encodedFileName = '';
    encodedFileSizeStr = '';
    encodedFileType = '';
    encodeFileInput.value = '';
    
    encodeFileDropzone.classList.remove('hidden');
    encodeFileMeta.classList.add('hidden');
    encodeOutput.value = '';
    showToast('File removed', 'info');
  });


  // ==========================================
  // UTILITY 5: BASE64 DECODER (TEXT & FILE EXPORT)
  // ==========================================
  const decodeTabText = document.getElementById('decode-tab-text');
  const decodeTabFile = document.getElementById('decode-tab-file');
  const decodeInput = document.getElementById('decode-input');
  
  const decodeTextOutputContainer = document.getElementById('decode-text-output-container');
  const decodeFileOutputContainer = document.getElementById('decode-file-output-container');
  const decodeOutput = document.getElementById('decode-output');
  
  const decodeOutFilename = document.getElementById('decode-out-filename');
  const decodeOutExtension = document.getElementById('decode-out-extension');
  const decodeFileReadyCard = document.getElementById('decode-file-ready-card');
  
  const btnDecodeClear = document.getElementById('btn-decode-clear');
  const btnDecodeAction = document.getElementById('btn-decode-action');
  const btnDecodeExport = document.getElementById('btn-decode-export');
  const btnDecodeCopy = document.getElementById('btn-decode-copy');

  // Memory buffer for downloaded blobs
  let decodedBlob = null;
  let decodedMimeType = '';

  decodeTabText.addEventListener('click', () => {
    decodeTabText.classList.add('active');
    decodeTabFile.classList.remove('active');
    decodeTextOutputContainer.classList.remove('hidden');
    decodeFileOutputContainer.classList.add('hidden');
    btnDecodeExport.classList.add('hidden');
    btnDecodeCopy.classList.remove('hidden');
    activeDecodeMode = 'text';
  });

  decodeTabFile.addEventListener('click', () => {
    decodeTabText.classList.remove('active');
    decodeTabFile.classList.add('active');
    decodeTextOutputContainer.classList.add('hidden');
    decodeFileOutputContainer.classList.remove('hidden');
    btnDecodeCopy.classList.add('hidden');
    if (decodedBlob) {
      btnDecodeExport.classList.remove('hidden');
    }
    activeDecodeMode = 'file';
  });

  // Base64 to Unicode Text Decoder with emoji handling
  function base64ToUtf8(base64Str) {
    // Strip any leading data uri prefix if present
    let rawBase64 = base64Str.trim();
    if (rawBase64.includes(';base64,')) {
      rawBase64 = rawBase64.split(';base64,')[1];
    }
    
    // Convert URL-safe characters back to standard
    rawBase64 = rawBase64.replace(/-/g, '+').replace(/_/g, '/');
    
    // Restore stripped padding '=' characters
    while (rawBase64.length % 4) {
      rawBase64 += '=';
    }

    return decodeURIComponent(escape(window.atob(rawBase64)));
  }

  // Base64 to Binary Blob
  function base64ToBlob(base64Str, defaultMime = 'application/octet-stream') {
    let rawBase64 = base64Str.trim();
    let detectedMime = defaultMime;

    // Check for Data URI prefix
    if (rawBase64.includes(';base64,')) {
      const parts = rawBase64.split(';base64,');
      detectedMime = parts[0].replace('data:', '');
      rawBase64 = parts[1];
    }

    // Convert URL-safe base64 back
    rawBase64 = rawBase64.replace(/-/g, '+').replace(/_/g, '/');
    while (rawBase64.length % 4) {
      rawBase64 += '=';
    }

    const binaryString = window.atob(rawBase64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
      bytes[i] = binaryString.charCodeAt(i);
    }

    return {
      blob: new Blob([bytes], { type: detectedMime }),
      mime: detectedMime
    };
  }

  function runDecoder() {
    const rawValue = decodeInput.value.trim();
    if (rawValue === '') {
      showToast('Please paste a Base64 string to decode.', 'error');
      return;
    }

    try {
      if (activeDecodeMode === 'text') {
        const decodedText = base64ToUtf8(rawValue);
        decodeOutput.value = decodedText;
        showToast('Payload decoded successfully!');
      } else {
        // File mode
        const result = base64ToBlob(rawValue);
        decodedBlob = result.blob;
        decodedMimeType = result.mime;

        // Auto-detect Extension selector if requested
        if (decodeOutExtension.value === 'auto') {
          updateExtensionDropdownByMime(decodedMimeType);
        }

        decodeFileReadyCard.classList.remove('hidden');
        btnDecodeExport.classList.remove('hidden');
        showToast('Payload decoded to binary stream!');
      }
    } catch (err) {
      showToast('Invalid Base64 payload: ' + err.message, 'error');
      decodeOutput.value = '';
      decodedBlob = null;
      decodeFileReadyCard.classList.add('hidden');
      btnDecodeExport.classList.add('hidden');
    }
  }

  function updateExtensionDropdownByMime(mime) {
    let extensionKey = 'auto';
    if (mime.includes('pdf')) extensionKey = 'pdf';
    else if (mime.includes('png')) extensionKey = 'png';
    else if (mime.includes('jpeg') || mime.includes('jpg')) extensionKey = 'jpg';
    else if (mime.includes('zip')) extensionKey = 'zip';
    else if (mime.includes('json')) extensionKey = 'json';
    else if (mime.includes('text') || mime.includes('plain')) extensionKey = 'txt';
    
    decodeOutExtension.value = extensionKey;
  }

  btnDecodeAction.addEventListener('click', runDecoder);

  btnDecodeCopy.addEventListener('click', () => {
    copyToClipboard(decodeOutput.value, 'Decoded text copied!');
  });

  btnDecodeClear.addEventListener('click', () => {
    decodeInput.value = '';
    decodeOutput.value = '';
    decodedBlob = null;
    decodeFileReadyCard.classList.add('hidden');
    btnDecodeExport.classList.add('hidden');
    showToast('Decoder reset', 'info');
  });

  // Handle Binary Download Export click
  btnDecodeExport.addEventListener('click', () => {
    if (!decodedBlob) return;

    let ext = decodeOutExtension.value;
    if (ext === 'auto') {
      // Default fallback
      ext = 'bin';
    }

    const name = decodeOutFilename.value.trim() || 'decoded_payload';
    const filename = `${name}.${ext}`;

    const url = URL.createObjectURL(decodedBlob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast(`Saved as ${filename}!`);
  });
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initDevTools);
} else {
  initDevTools();
}
