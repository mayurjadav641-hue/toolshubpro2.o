/* Text & Writing Studio Pro - Premium Client-Side Logic */

// ==========================================
// GLOBALS & STATE
// ==========================================
let activeTab = 'word-counter';
let activeReverseMode = 'letters';

// Stopwords list for meaningful keyword density analysis
const STOPWORDS = new Set([
  'the', 'a', 'an', 'and', 'or', 'but', 'to', 'of', 'in', 'for', 'on', 'with', 'at', 'by', 
  'from', 'is', 'it', 'that', 'this', 'as', 'are', 'was', 'were', 'be', 'been', 'has', 'have',
  'had', 'do', 'does', 'did', 'i', 'you', 'he', 'she', 'they', 'we', 'us', 'me', 'him', 'them',
  'my', 'your', 'his', 'her', 'their', 'our', 'its', 'so', 'if', 'then', 'than', 'but', 'about',
  'who', 'which', 'what', 'where', 'when', 'how', 'why', 'all', 'any', 'both', 'each', 'few',
  'more', 'most', 'other', 'some', 'such', 'no', 'nor', 'not', 'only', 'own', 'same', 'too', 'very'
]);

// Unicode upside down map
const UPSIDE_DOWN_MAP = {
  'a': 'ɐ', 'b': 'q', 'c': 'ɔ', 'd': 'p', 'e': 'ǝ', 'f': 'ɟ', 'g': 'ƃ', 'h': 'ɥ', 'i': 'ᴉ', 
  'j': 'ɾ', 'k': 'ʞ', 'l': 'l', 'm': 'ɯ', 'n': 'u', 'o': 'o', 'p': 'd', 'q': 'b', 'r': 'ɹ', 
  's': 's', 't': 'ʇ', 'u': 'n', 'v': 'ʌ', 'w': 'ʍ', 'x': 'x', 'y': 'ʎ', 'z': 'z',
  'A': '∀', 'B': 'ᗺ', 'C': 'Ɔ', 'D': 'p', 'E': 'Ǝ', 'F': 'Ⅎ', 'G': '⅁', 'H': 'H', 'I': 'I', 
  'J': 'ᒋ', 'K': 'ʞ', 'L': '˥', 'M': 'W', 'N': 'N', 'O': 'O', 'P': 'Ԁ', 'Q': 'Ό', 'R': 'ᴚ', 
  'S': 'S', 'T': '⊥', 'U': '∩', 'V': 'Λ', 'W': 'M', 'X': 'X', 'Y': '⅄', 'Z': 'Z',
  '1': 'Ɩ', '2': 'ᄅ', '3': 'Ɛ', '4': 'ㄣ', '5': 'ϛ', '6': '9', '7': 'ㄥ', '8': '8', '9': '6', '0': '0',
  '.': '˙', ',': '\'', '\'': ',', '"': '„', '?': '¿', '!': '¡', '(': ')', ')': '(', '[': ']', ']': '[',
  '{': '}', '}': '{', '<': '>', '>': '<', '&': '⅋', '_': '‾'
};

// Standard Lorem Ipsum Paragraphs for injection
const LOREM_PARAGRAPHS = [
  "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Proin elementum ligula non dictum sollicitudin. Curabitur sed convallis leo. Ut tempus pretium turpis, sed finibus turpis congue sit amet. Mauris tincidunt felis non leo molestie porta. Sed in tristique tellus, a cursus justo. Vivamus quis magna rhoncus, pretium leo imperdiet, semper massa.",
  "Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum. Pellentesque pellentesque tellus nec ex luctus lobortis. Vestibulum tristique sapien magna, sed congue sapien lobortis sed.",
  "Sed ut perspiciatis unde omnis iste natus error sit voluptatem accusantium doloremque laudantium, totam rem aperiam, eaque ipsa quae ab illo inventore veritatis et quasi architecto beatae vitae dicta sunt explicabo. Nemo enim ipsam voluptatem quia voluptas sit aspernatur aut odit aut fugit.",
  "Nullam et nibh porta, facilisis magna congue, fringilla lectus. Cras hendrerit purus ut purus lobortis placerat. Curabitur vel turpis ante. Integer egestas nibh scelerisque urna iaculis eleifend. Ut a turpis sollicitudin, facilisis ex non, bibendum lorem. Phasellus congue convallis est vitae placerat. Curabitur porta lacus est, ac convallis libero cursus id.",
  "Aenean luctus leo vel convallis accumsan. Quisque in sem tincidunt, consequat lacus id, volutpat ligula. Nam vulputate ligula diam, eu porta ex imperdiet vel. Integer volutpat, metus id pellentesque pellentesque, mi nibh rutrum neque, non facilisis lorem nunc at ante. Mauris condimentum, ex ut scelerisque scelerisque, odio lorem volutpat dui."
];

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
    if (tab.getAttribute('data-tab') === tabId) {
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

  // Trigger recalculations
  processText();
}

function handleUrlHashRouting() {
  const hash = window.location.hash.substring(1);
  const allowed = ['word-counter', 'character-counter', 'case-converter', 'reverse-text'];
  if (hash && allowed.includes(hash)) {
    switchStudioTab(hash);
  } else {
    switchStudioTab('word-counter');
  }
}

// ==========================================
// COHESIVE THEME CONFIGURATION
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

  // Set initial state from storage
  const isCurrentlyDark = htmlElement.classList.contains('dark');
  applyThemeIcons(isCurrentlyDark);

  themeToggle.addEventListener('click', () => {
    const isDark = htmlElement.classList.contains('dark');
    if (isDark) {
      htmlElement.classList.remove('dark');
      localStorage.setItem('theme', 'light');
      applyThemeIcons(false);
      showToast('Switched to Light Mode', 'info');
    } else {
      htmlElement.classList.add('dark');
      localStorage.setItem('theme', 'dark');
      applyThemeIcons(true);
      showToast('Switched to Dark Mode', 'info');
    }
  });
}

// ==========================================
// CORE ANALYTICS ENGINE
// ==========================================

// Estimates syllable count in English words (heuristics)
function countSyllables(word) {
  word = word.toLowerCase().trim();
  if (word.length <= 3) return 1;
  word = word.replace(/(?:[^laeiouy]es|ed|[^laeiouy]e)$/, '');
  word = word.replace(/^y/, '');
  const syllables = word.match(/[aeiouy]{1,2}/g);
  return syllables ? syllables.length : 1;
}

// Formats seconds into human readable duration
function formatDuration(seconds) {
  if (seconds < 60) return `${Math.round(seconds)}s`;
  const m = Math.floor(seconds / 60);
  const s = Math.round(seconds % 60);
  return `${m}m ${s}s`;
}

// Clipboard Write Helper with fallback support
async function copyToClipboard(text) {
  try {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
    // Fallback
    const textArea = document.createElement("textarea");
    textArea.value = text;
    textArea.style.position = "fixed";
    document.body.appendChild(textArea);
    textArea.focus();
    textArea.select();
    const success = document.execCommand('copy');
    document.body.removeChild(textArea);
    return success;
  } catch (err) {
    console.error('Failed to copy text: ', err);
    return false;
  }
}

// Core Text Processing Pipeline
function processText() {
  const textarea = document.getElementById('main-text-input');
  if (!textarea) return;

  const rawText = textarea.value;

  // Reading time estimates (global badge)
  const wordsArray = rawText.trim() === "" ? [] : rawText.trim().split(/\s+/);
  const wordCount = wordsArray.length;
  const readingTimeSeconds = (wordCount / 225) * 60; // 225 wpm average
  const speakTimeSeconds = (wordCount / 130) * 60;   // 130 wpm average
  
  const readingBadge = document.getElementById('badge-reading-time');
  if (readingBadge) {
    readingBadge.innerText = formatDuration(readingTimeSeconds);
  }

  // ROUTE COMPUTATIONS TO CORRESPONDING TABS
  if (activeTab === 'word-counter') {
    updateWordCounterSuite(rawText, wordsArray, wordCount, readingTimeSeconds, speakTimeSeconds);
  } else if (activeTab === 'character-counter') {
    updateCharacterCounterSuite(rawText);
  } else if (activeTab === 'case-converter') {
    updateCaseConverterSuite(rawText);
  } else if (activeTab === 'reverse-text') {
    updateReverseTextSuite(rawText);
  }
}

// 1. Word Counter Tab Processor
function updateWordCounterSuite(text, wordsArray, wordCount, readTimeSec, speakTimeSec) {
  const charsCount = text.length;
  
  // Sentences
  const sentencesCount = text.trim() === "" ? 0 : (text.match(/[.!?]+(\s+|$)/g) || []).length || 1;
  
  // Paragraphs
  const paragraphsCount = text.trim() === "" ? 0 : text.split(/\n+/).filter(p => p.trim() !== "").length;

  // DOM Set
  document.getElementById('wc-words').innerText = wordCount.toLocaleString();
  document.getElementById('wc-chars').innerText = charsCount.toLocaleString();
  document.getElementById('wc-sentences').innerText = sentencesCount.toLocaleString();
  document.getElementById('wc-paragraphs').innerText = paragraphsCount.toLocaleString();

  // Detail panel stats
  document.getElementById('wc-read-time').innerText = formatDuration(readTimeSec);
  document.getElementById('wc-speak-time').innerText = formatDuration(speakTimeSec);

  // Avg word length
  let totalLetters = 0;
  wordsArray.forEach(w => totalLetters += w.replace(/[^a-zA-Z0-9]/g, '').length);
  const avgLen = wordCount > 0 ? (totalLetters / wordCount).toFixed(1) : '0.0';
  document.getElementById('wc-avg-word-len').innerText = `${avgLen} letters`;

  // Syllables estimation & Flesch Readability Score
  let syllablesCount = 0;
  wordsArray.forEach(w => syllablesCount += countSyllables(w));
  
  let flesch = 100;
  let readabilityLabel = "100 (Extremely Easy)";
  if (wordCount > 0 && sentencesCount > 0) {
    flesch = 206.835 - (1.015 * (wordCount / sentencesCount)) - (84.6 * (syllablesCount / wordCount));
    flesch = Math.max(0, Math.min(100, flesch)); // clamp
    
    if (flesch >= 90) readabilityLabel = `${Math.round(flesch)} (5th Grade / Very Easy)`;
    else if (flesch >= 80) readabilityLabel = `${Math.round(flesch)} (6th Grade / Easy)`;
    else if (flesch >= 70) readabilityLabel = `${Math.round(flesch)} (7th Grade / Fairly Easy)`;
    else if (flesch >= 60) readabilityLabel = `${Math.round(flesch)} (8th-9th Grade / Standard)`;
    else if (flesch >= 50) readabilityLabel = `${Math.round(flesch)} (10th-12th Grade / Fairly Hard)`;
    else if (flesch >= 30) readabilityLabel = `${Math.round(flesch)} (College / Hard)`;
    else readabilityLabel = `${Math.round(flesch)} (Graduate / Professional)`;
  }
  document.getElementById('wc-readability').innerText = readabilityLabel;

  // Keyword Density analysis
  const densityList = document.getElementById('wc-density-list');
  if (!densityList) return;

  if (wordCount === 0) {
    densityList.innerHTML = `<div class="text-xs text-slate-400 dark:text-slate-500 italic text-center py-6">Type text to display keyword density diagnostics</div>`;
    return;
  }

  // Map occurrences
  const freqMap = {};
  wordsArray.forEach(w => {
    const cleanWord = w.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (cleanWord.length > 1 && !STOPWORDS.has(cleanWord)) {
      freqMap[cleanWord] = (freqMap[cleanWord] || 0) + 1;
    }
  });

  const sortedFreq = Object.entries(freqMap).sort((a, b) => b[1] - a[1]).slice(0, 5);

  if (sortedFreq.length === 0) {
    densityList.innerHTML = `<div class="text-xs text-slate-400 dark:text-slate-500 italic text-center py-6">Add longer paragraphs to trigger keyword highlights</div>`;
    return;
  }

  densityList.innerHTML = '';
  sortedFreq.forEach(([keyword, freq]) => {
    const percent = Math.round((freq / wordCount) * 100);
    const row = document.createElement('div');
    row.className = 'space-y-1 text-xs';
    row.innerHTML = `
      <div class="flex items-center justify-between font-semibold">
        <span class="text-slate-700 dark:text-slate-300 font-mono">${keyword}</span>
        <span class="text-slate-400 font-normal">${freq} occurrences (${percent}%)</span>
      </div>
      <div class="w-full bg-slate-100 dark:bg-slate-800/60 h-1.5 rounded-full overflow-hidden">
        <div class="bg-blue-500 h-full" style="width: ${percent}%"></div>
      </div>
    `;
    densityList.appendChild(row);
  });
}

// 2. Character Counter Tab Processor
function updateCharacterCounterSuite(text) {
  const totalChars = text.length;
  const noSpaces = text.replace(/\s/g, '').length;
  
  // Bytes UTF-8 count
  const bytesSize = new Blob([text]).size;
  let displayBytes = `${bytesSize} B`;
  if (bytesSize >= 1048576) {
    displayBytes = `${(bytesSize / 1048576).toFixed(2)} MB`;
  } else if (bytesSize >= 1024) {
    displayBytes = `${(bytesSize / 1024).toFixed(2)} KB`;
  }

  // Lines
  const totalLines = text === "" ? 0 : text.split(/\r\n|\r|\n/).length;

  document.getElementById('cc-total-chars').innerText = totalChars.toLocaleString();
  document.getElementById('cc-no-spaces').innerText = noSpaces.toLocaleString();
  document.getElementById('cc-bytes').innerText = displayBytes;
  document.getElementById('cc-lines').innerText = totalLines.toLocaleString();

  // Social limits
  const customLimitVal = parseInt(document.getElementById('cc-custom-limit').value) || 500;

  // Custom bar
  document.getElementById('cc-custom-val').innerText = totalChars.toLocaleString();
  document.getElementById('cc-custom-max').innerText = customLimitVal.toLocaleString();
  const customPercent = Math.min(100, (totalChars / customLimitVal) * 100);
  const customBar = document.getElementById('cc-custom-bar');
  customBar.style.width = `${customPercent}%`;
  customBar.className = `h-full transition-all duration-300 ${totalChars > customLimitVal ? 'bg-rose-500' : 'bg-blue-500'}`;

  // Twitter (280)
  document.getElementById('cc-tw-val').innerText = totalChars.toLocaleString();
  const twPercent = Math.min(100, (totalChars / 280) * 100);
  const twBar = document.getElementById('cc-tw-bar');
  twBar.style.width = `${twPercent}%`;
  twBar.className = `h-full transition-all duration-300 ${totalChars > 280 ? 'bg-rose-500' : totalChars > 240 ? 'bg-amber-500' : 'bg-indigo-500'}`;

  // SMS (160)
  document.getElementById('cc-sms-val').innerText = totalChars.toLocaleString();
  const smsSegments = Math.max(1, Math.ceil(totalChars / 160));
  document.getElementById('cc-sms-segments').innerText = `(${smsSegments} segment${smsSegments > 1 ? 's' : ''})`;
  const smsPercent = Math.min(100, ((totalChars % 161) / 160) * 100);
  const smsBar = document.getElementById('cc-sms-bar');
  smsBar.style.width = `${smsPercent}%`;

  // LinkedIn (3000)
  document.getElementById('cc-li-val').innerText = totalChars.toLocaleString();
  const liPercent = Math.min(100, (totalChars / 3000) * 100);
  const liBar = document.getElementById('cc-li-bar');
  liBar.style.width = `${liPercent}%`;
  liBar.className = `h-full transition-all duration-300 ${totalChars > 3000 ? 'bg-rose-500' : 'bg-blue-600'}`;

  // Instagram (2200)
  document.getElementById('cc-ig-val').innerText = totalChars.toLocaleString();
  const igPercent = Math.min(100, (totalChars / 2200) * 100);
  const igBar = document.getElementById('cc-ig-bar');
  igBar.style.width = `${igPercent}%`;
  igBar.className = `h-full transition-all duration-300 ${totalChars > 2200 ? 'bg-rose-500' : 'bg-rose-500'}`;
}

// 3. Case Converter Tab Processor
function updateCaseConverterSuite(text) {
  const clean = text || '...';
  
  // Previews
  document.getElementById('case-p-upper').innerText = clean.toUpperCase();
  document.getElementById('case-p-lower').innerText = clean.toLowerCase();
  
  // Title case
  const toTitle = clean.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
  document.getElementById('case-p-title').innerText = toTitle;

  // Sentence case
  const toSentence = clean.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
  document.getElementById('case-p-sentence').innerText = toSentence;

  // camelCase
  const toCamel = clean.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/[^a-zA-Z0-9]/g, '');
  document.getElementById('case-p-camel').innerText = toCamel.charAt(0).toLowerCase() + toCamel.slice(1);

  // snake_case
  const toSnake = clean.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
  document.getElementById('case-p-snake').innerText = toSnake;
}

// 4. Reverse Text Tab Processor
function updateReverseTextSuite(text) {
  const outputArea = document.getElementById('reverse-text-output');
  if (!outputArea) return;

  if (!text) {
    outputArea.value = '';
    return;
  }

  let transformed = '';
  if (activeReverseMode === 'letters') {
    transformed = text.split('').reverse().join('');
  } else if (activeReverseMode === 'words') {
    transformed = text.split(/\s+/).reverse().join(' ');
  } else if (activeReverseMode === 'lines') {
    transformed = text.split(/\r?\n/).reverse().join('\n');
  } else if (activeReverseMode === 'upside-down') {
    transformed = text.split('').map(char => UPSIDE_DOWN_MAP[char] || char).reverse().join('');
  }

  outputArea.value = transformed;
}

// ==========================================
// TRANSFORMATION ACTION IMPLEMENTORS
// ==========================================
function triggerCasingTransformation(type) {
  const textarea = document.getElementById('main-text-input');
  if (!textarea || textarea.value.trim() === '') {
    showToast('Please type some text first!', 'error');
    return;
  }

  const raw = textarea.value;
  let result = '';

  switch (type) {
    case 'upper':
      result = raw.toUpperCase();
      break;
    case 'lower':
      result = raw.toLowerCase();
      break;
    case 'title':
      result = raw.replace(/\w\S*/g, (txt) => txt.charAt(0).toUpperCase() + txt.substr(1).toLowerCase());
      break;
    case 'sentence':
      result = raw.toLowerCase().replace(/(^\s*|[.!?]\s+)([a-z])/g, (m, p1, p2) => p1 + p2.toUpperCase());
      break;
    case 'camel':
      const cam = raw.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/[^a-zA-Z0-9]/g, '');
      result = cam.charAt(0).toLowerCase() + cam.slice(1);
      break;
    case 'snake':
      result = raw.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '_').replace(/^_+|_+$/g, '');
      break;
    case 'pascal':
      const pas = raw.toLowerCase().replace(/[^a-zA-Z0-9]+(.)/g, (m, chr) => chr.toUpperCase()).replace(/[^a-zA-Z0-9]/g, '');
      result = pas.charAt(0).toUpperCase() + pas.slice(1);
      break;
    case 'kebab':
      result = raw.toLowerCase().replace(/[^a-zA-Z0-9]+/g, '-').replace(/^-+|-+$/g, '');
      break;
  }

  textarea.value = result;
  processText();
  showToast(`Converted whole buffer to ${type.toUpperCase()} successfully!`, 'success');
}

// ==========================================
// EVENT LISTENERS & SETUP
// ==========================================
function initTextStudio() {
  setupTheme();

  const textInput = document.getElementById('main-text-input');
  
  // Real-time text watcher
  if (textInput) {
    textInput.addEventListener('input', processText);
  }

  // Tab wire-ups
  document.querySelectorAll('.studio-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-tab');
      switchStudioTab(target);
    });
  });

  // Casing convert transform button click listeners
  document.querySelectorAll('.case-transform-btn').forEach(btn => {
    btn.addEventListener('click', () => {
      const mode = btn.getAttribute('data-case');
      triggerCasingTransformation(mode);
    });
  });

  // Casing individual preview block copy triggers
  document.querySelectorAll('.case-copy-btn').forEach(btn => {
    btn.addEventListener('click', async () => {
      const targetId = btn.getAttribute('data-target');
      const text = document.getElementById(targetId)?.innerText;
      if (text && text !== '...') {
        const success = await copyToClipboard(text);
        if (success) {
          showToast('Copied preview variant successfully!', 'success');
        } else {
          showToast('Copy failed. Try manually.', 'error');
        }
      } else {
        showToast('Nothing to copy yet!', 'error');
      }
    });
  });

  // Reversal Subtypes active state and mode triggers
  document.querySelectorAll('[data-reverse-mode]').forEach(btn => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('[data-reverse-mode]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      activeReverseMode = btn.getAttribute('data-reverse-mode');
      updateReverseTextSuite(textInput?.value || '');
    });
  });

  // Paste Action
  const btnPaste = document.getElementById('btn-paste');
  if (btnPaste && textInput) {
    btnPaste.addEventListener('click', async () => {
      try {
        const clipboardText = await navigator.clipboard.readText();
        if (clipboardText) {
          textInput.value = clipboardText;
          processText();
          showToast('Clipboard contents pasted successfully!', 'success');
        } else {
          showToast('Clipboard is empty or permissions denied.', 'error');
        }
      } catch (e) {
        showToast('Clipboard read blocked by browser permissions.', 'error');
      }
    });
  }

  // Clear Action
  const btnClear = document.getElementById('btn-clear');
  if (btnClear && textInput) {
    btnClear.addEventListener('click', () => {
      textInput.value = '';
      processText();
      showToast('Text buffer cleared!', 'info');
    });
  }

  // Copy Reversed Action
  const btnCopyReversed = document.getElementById('btn-copy-reversed');
  const reverseOutput = document.getElementById('reverse-text-output');
  if (btnCopyReversed && reverseOutput) {
    btnCopyReversed.addEventListener('click', async () => {
      if (reverseOutput.value) {
        const success = await copyToClipboard(reverseOutput.value);
        if (success) {
          showToast('Copied reversed text successfully!', 'success');
        } else {
          showToast('Copy failed.', 'error');
        }
      } else {
        showToast('Output buffer empty!', 'error');
      }
    });
  }

  // Social Custom limit tracker input change
  const customLimitInput = document.getElementById('cc-custom-limit');
  if (customLimitInput) {
    customLimitInput.addEventListener('input', () => {
      updateCharacterCounterSuite(textInput?.value || '');
    });
  }

  // Quick Sanitizers:
  // 1. Strip Excess spaces
  document.getElementById('btn-op-strip-spaces')?.addEventListener('click', () => {
    if (textInput && textInput.value) {
      textInput.value = textInput.value.replace(/[ \t]+/g, ' ').trim();
      processText();
      showToast('Removed multiple extra spacing!', 'success');
    } else {
      showToast('Buffer empty!', 'error');
    }
  });

  // 2. Erase empty lines
  document.getElementById('btn-op-remove-lines')?.addEventListener('click', () => {
    if (textInput && textInput.value) {
      textInput.value = textInput.value.split(/\n+/).filter(line => line.trim() !== '').join('\n');
      processText();
      showToast('Removed empty spacing lines!', 'success');
    } else {
      showToast('Buffer empty!', 'error');
    }
  });

  // 3. Clean HTML tags
  document.getElementById('btn-op-strip-html')?.addEventListener('click', () => {
    if (textInput && textInput.value) {
      textInput.value = textInput.value.replace(/<\/?[^>]+(>|$)/g, "");
      processText();
      showToast('Sanitized HTML tags from plain text!', 'success');
    } else {
      showToast('Buffer empty!', 'error');
    }
  });

  // 4. Extract emails
  document.getElementById('btn-op-extract-emails')?.addEventListener('click', async () => {
    if (textInput && textInput.value) {
      const emailRegex = /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
      const emails = textInput.value.match(emailRegex) || [];
      if (emails.length > 0) {
        const uniqueEmails = [...new Set(emails)].join('\n');
        textInput.value = uniqueEmails;
        processText();
        showToast(`Harvested ${emails.length} email addresses successfully!`, 'success');
      } else {
        showToast('No standard email patterns found in text.', 'error');
      }
    } else {
      showToast('Buffer empty!', 'error');
    }
  });

  // 5. Extract URLs
  document.getElementById('btn-op-extract-urls')?.addEventListener('click', async () => {
    if (textInput && textInput.value) {
      const urlRegex = /https?:\/\/(www\.)?[-a-zA-Z0-9@:%._\+~#=]{1,256}\.[a-zA-Z0-9()]{1,6}\b([-a-zA-Z0-9()@:%_\+.~#?&//=]*)/g;
      const urls = textInput.value.match(urlRegex) || [];
      if (urls.length > 0) {
        const uniqueUrls = [...new Set(urls)].join('\n');
        textInput.value = uniqueUrls;
        processText();
        showToast(`Extracted ${urls.length} absolute URLs successfully!`, 'success');
      } else {
        showToast('No web links or URLs found in text.', 'error');
      }
    } else {
      showToast('Buffer empty!', 'error');
    }
  });

  // Lorem Ipsum Injector
  const paraCountInput = document.getElementById('lorem-para-count');
  document.getElementById('btn-inject-lorem')?.addEventListener('click', () => {
    if (textInput) {
      const count = Math.min(10, Math.max(1, parseInt(paraCountInput?.value || 1)));
      let seed = '';
      for (let i = 0; i < count; i++) {
        seed += LOREM_PARAGRAPHS[i % LOREM_PARAGRAPHS.length] + '\n\n';
      }
      textInput.value = seed.trim();
      processText();
      showToast(`Injected ${count} Lorem Ipsum mock paragraph${count > 1 ? 's' : ''}!`, 'success');
    }
  });

  // Trigger Routing logic
  window.addEventListener('hashchange', handleUrlHashRouting);
  handleUrlHashRouting();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initTextStudio);
} else {
  initTextStudio();
}
