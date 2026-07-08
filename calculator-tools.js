/* Calculators Suite Pro - Premium Offline Utility Script */

// ==========================================
// GLOBALS & STATE
// ==========================================
let activeTab = 'bmi-calculator';
let bmiUnitSystem = 'metric'; // 'metric' | 'imperial'
let bmiActiveGender = 'female';
let ageClockInterval = null;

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
      panel.classList.add('animate-fade-in');
    } else {
      panel.classList.add('hidden');
      panel.classList.remove('animate-fade-in');
    }
  });

  // URL hash sync
  window.location.hash = tabId;

  // Initialize/start page timers if necessary
  if (tabId === 'age-calculator') {
    startAgeCalculationLoop();
  } else {
    stopAgeCalculationLoop();
  }
}

function handleUrlHashRouting() {
  const hash = window.location.hash.substring(1);
  const allowed = ['bmi-calculator', 'age-calculator', 'percentage-calculator'];
  if (hash && allowed.includes(hash)) {
    switchStudioTab(hash);
  } else {
    switchStudioTab('bmi-calculator');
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
// 1. BMI CALCULATOR ENGINE
// ==========================================
function setupBMICalculator() {
  // Inputs
  const metricBtn = document.getElementById('bmi-unit-metric');
  const imperialBtn = document.getElementById('bmi-unit-imperial');
  const heightSlider = document.getElementById('bmi-height-range');
  const heightNumInput = document.getElementById('bmi-height-num');
  const weightSlider = document.getElementById('bmi-weight-range');
  const weightNumInput = document.getElementById('bmi-weight-num');
  const resetBtn = document.getElementById('bmi-btn-reset');
  
  // Containers
  const heightMetricBox = document.getElementById('bmi-height-metric-box');
  const heightImperialBox = document.getElementById('bmi-height-imperial-box');
  
  // Labels
  const heightDisplay = document.getElementById('bmi-height-display');
  const weightDisplay = document.getElementById('bmi-weight-display');
  const weightUnitLabel = document.getElementById('bmi-weight-unit-label');
  
  // Outputs
  const scoreVal = document.getElementById('bmi-score-val');
  const categoryBadge = document.getElementById('bmi-category-badge');
  const briefSummary = document.getElementById('bmi-brief-summary');
  const needle = document.getElementById('bmi-gauge-needle');
  const healthyRangeVal = document.getElementById('bmi-healthy-range-val');
  const ponderalVal = document.getElementById('bmi-ponderal-val');
  const bsaVal = document.getElementById('bmi-bsa-val');

  if (!heightSlider || !heightNumInput || !weightSlider || !weightNumInput) return;

  // Toggle unit system
  metricBtn?.addEventListener('click', () => {
    if (bmiUnitSystem === 'metric') return;
    bmiUnitSystem = 'metric';
    
    // Toggle system buttons
    metricBtn.classList.add('bg-white', 'dark:bg-slate-800', 'text-slate-800', 'dark:text-slate-100', 'shadow-xs');
    metricBtn.classList.remove('text-slate-500', 'dark:text-slate-400');
    imperialBtn.classList.remove('bg-white', 'dark:bg-slate-800', 'text-slate-800', 'dark:text-slate-100', 'shadow-xs');
    imperialBtn.classList.add('text-slate-500', 'dark:text-slate-400');

    // Show metric input, hide imperial ft-in boxes
    heightMetricBox.classList.remove('hidden');
    heightImperialBox.classList.add('hidden');
    weightUnitLabel.innerText = 'kg';

    // Convert values
    const currentWeightLbs = parseFloat(weightNumInput.value);
    const convertedWeightKg = Math.round(currentWeightLbs / 2.20462);
    
    const ft = parseInt(document.getElementById('bmi-height-feet').value) || 5;
    const inch = parseInt(document.getElementById('bmi-height-inches').value) || 7;
    const convertedHeightCm = Math.round((ft * 12 + inch) * 2.54);

    // Update weight controls
    weightSlider.min = '30';
    weightSlider.max = '200';
    weightSlider.value = convertedWeightKg;
    weightNumInput.value = convertedWeightKg;

    // Update height controls
    heightSlider.value = convertedHeightCm;
    heightNumInput.value = convertedHeightCm;

    recalculateBMI();
  });

  imperialBtn?.addEventListener('click', () => {
    if (bmiUnitSystem === 'imperial') return;
    bmiUnitSystem = 'imperial';

    // Toggle system buttons
    imperialBtn.classList.add('bg-white', 'dark:bg-slate-800', 'text-slate-800', 'dark:text-slate-100', 'shadow-xs');
    imperialBtn.classList.remove('text-slate-500', 'dark:text-slate-400');
    metricBtn.classList.remove('bg-white', 'dark:bg-slate-800', 'text-slate-800', 'dark:text-slate-100', 'shadow-xs');
    metricBtn.classList.add('text-slate-500', 'dark:text-slate-400');

    // Show imperial ft-in boxes, hide metric range slider
    heightMetricBox.classList.add('hidden');
    heightImperialBox.classList.remove('hidden');
    weightUnitLabel.innerText = 'lbs';

    // Convert values
    const currentWeightKg = parseFloat(weightNumInput.value);
    const convertedWeightLbs = Math.round(currentWeightKg * 2.20462);

    const currentHeightCm = parseFloat(heightNumInput.value);
    const totalInches = currentHeightCm / 2.54;
    const feet = Math.floor(totalInches / 12);
    const inches = Math.round(totalInches % 12);

    document.getElementById('bmi-height-feet').value = feet;
    document.getElementById('bmi-height-inches').value = inches;

    // Update weight controls
    weightSlider.min = '60';
    weightSlider.max = '450';
    weightSlider.value = convertedWeightLbs;
    weightNumInput.value = convertedWeightLbs;

    recalculateBMI();
  });

  // Gender Buttons selection
  document.querySelectorAll('.bmi-gender-btn').forEach(btn => {
    btn.addEventListener('click', (e) => {
      document.querySelectorAll('.bmi-gender-btn').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      bmiActiveGender = btn.getAttribute('data-gender');
      recalculateBMI();
    });
  });

  // Wire sliders with number inputs
  heightSlider.addEventListener('input', (e) => {
    heightNumInput.value = e.target.value;
    recalculateBMI();
  });

  heightNumInput.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    if (val >= 100 && val <= 250) {
      heightSlider.value = val;
    }
    recalculateBMI();
  });

  weightSlider.addEventListener('input', (e) => {
    weightNumInput.value = e.target.value;
    recalculateBMI();
  });

  weightNumInput.addEventListener('input', (e) => {
    const val = parseInt(e.target.value);
    if (val >= 10 && val <= 500) {
      weightSlider.value = val;
    }
    recalculateBMI();
  });

  document.getElementById('bmi-height-feet').addEventListener('input', recalculateBMI);
  document.getElementById('bmi-height-inches').addEventListener('input', recalculateBMI);

  resetBtn?.addEventListener('click', () => {
    if (bmiUnitSystem === 'metric') {
      heightSlider.value = '170';
      heightNumInput.value = '170';
      weightSlider.value = '65';
      weightNumInput.value = '65';
    } else {
      document.getElementById('bmi-height-feet').value = '5';
      document.getElementById('bmi-height-inches').value = '7';
      weightSlider.value = '145';
      weightNumInput.value = '145';
    }
    recalculateBMI();
    showToast('BMI parameters reset successfully', 'info');
  });

  function recalculateBMI() {
    let heightCm = 170;
    let weightKg = 65;
    let bmiValue = 0;

    if (bmiUnitSystem === 'metric') {
      heightCm = parseFloat(heightNumInput.value) || 170;
      weightKg = parseFloat(weightNumInput.value) || 65;
      
      heightDisplay.innerText = `${Math.round(heightCm)} cm`;
      weightDisplay.innerText = `${Math.round(weightKg)} kg`;

      const heightMeters = heightCm / 100;
      if (heightMeters > 0) {
        bmiValue = weightKg / (heightMeters * heightMeters);
      }
    } else {
      const feet = parseInt(document.getElementById('bmi-height-feet').value) || 5;
      const inches = parseInt(document.getElementById('bmi-height-inches').value) || 7;
      const weightLbs = parseFloat(weightNumInput.value) || 145;

      const totalInches = (feet * 12) + inches;
      heightCm = totalInches * 2.54;
      weightKg = weightLbs / 2.20462;

      heightDisplay.innerText = `${feet} ft ${inches} in`;
      weightDisplay.innerText = `${Math.round(weightLbs)} lbs`;

      if (totalInches > 0) {
        bmiValue = (weightLbs / (totalInches * totalInches)) * 703;
      }
    }

    if (isNaN(bmiValue) || bmiValue <= 0 || !isFinite(bmiValue)) {
      scoreVal.innerText = '0.0';
      return;
    }

    // Set BMI display score
    scoreVal.innerText = bmiValue.toFixed(1);

    // Dynamic Category assessment
    let category = '';
    let categoryClass = '';
    let briefDesc = '';
    let healthColor = '';

    if (bmiValue < 18.5) {
      category = 'Underweight';
      categoryClass = 'bg-blue-500/15 text-blue-600 dark:text-blue-400 border-blue-500/10';
      briefDesc = 'Your Body Mass Index indicates an underweight status. Ensure a diet with rich, healthy nutrients or check with a dietician.';
      healthColor = 'text-blue-500';
    } else if (bmiValue >= 18.5 && bmiValue <= 24.9) {
      category = 'Normal Weight';
      categoryClass = 'bg-emerald-500/15 text-emerald-600 dark:text-emerald-400 border-emerald-500/10';
      briefDesc = 'Your Body Mass Index is perfectly inside the healthy average. Continue your active lifestyle and nutritious habits!';
      healthColor = 'text-emerald-500';
    } else if (bmiValue >= 25 && bmiValue <= 29.9) {
      category = 'Overweight';
      categoryClass = 'bg-amber-500/15 text-amber-600 dark:text-amber-400 border-amber-500/10';
      briefDesc = 'Your Body Mass Index indicates an overweight status. Subtle modifications in daily cardio and portion sizes could be very useful.';
      healthColor = 'text-amber-500';
    } else if (bmiValue >= 30 && bmiValue <= 34.9) {
      category = 'Obese Class I';
      categoryClass = 'bg-rose-500/15 text-rose-600 dark:text-rose-400 border-rose-500/10';
      briefDesc = 'Your Body Mass Index falls in the obese spectrum. A professional dietary strategy and consistent fitness loops are recommended.';
      healthColor = 'text-rose-500';
    } else {
      category = 'Severely Obese';
      categoryClass = 'bg-purple-500/15 text-purple-600 dark:text-purple-400 border-purple-500/10';
      briefDesc = 'Your Body Mass Index indicates severe clinical obesity. It is highly advisable to seek professional medical guidance.';
      healthColor = 'text-purple-500';
    }

    categoryBadge.className = `inline-flex items-center px-3 py-1 rounded-full text-xs font-bold uppercase tracking-wider ${categoryClass} border`;
    categoryBadge.innerText = category;
    briefSummary.innerText = briefDesc;

    // Gauge Needle slide calculations
    // Needle spans from left: 0% to 100%. We map BMI 15 to BMI 40 linearly.
    const minBmiRange = 15;
    const maxBmiRange = 40;
    let gaugePercent = ((bmiValue - minBmiRange) / (maxBmiRange - minBmiRange)) * 100;
    if (gaugePercent < 0) gaugePercent = 0;
    if (gaugePercent > 100) gaugePercent = 100;
    needle.style.left = `${gaugePercent}%`;

    // Healthy weights logic
    const heightM = heightCm / 100;
    const minHealthyKg = 18.5 * (heightM * heightM);
    const maxHealthyKg = 24.9 * (heightM * heightM);

    if (bmiUnitSystem === 'metric') {
      healthyRangeVal.innerText = `${minHealthyKg.toFixed(1)} kg - ${maxHealthyKg.toFixed(1)} kg`;
    } else {
      const minHealthyLbs = minHealthyKg * 2.20462;
      const maxHealthyLbs = maxHealthyKg * 2.20462;
      healthyRangeVal.innerText = `${Math.round(minHealthyLbs)} lbs - ${Math.round(maxHealthyLbs)} lbs`;
    }

    // Ponderal Index: kg / m^3
    const ponderal = weightKg / (heightM * heightM * heightM);
    ponderalVal.innerText = `${ponderal.toFixed(1)} kg/m³`;

    // Body Surface Area (DuBois formula): 0.007184 * W^0.425 * H^0.725
    const bsa = 0.007184 * Math.pow(weightKg, 0.425) * Math.pow(heightCm, 0.725);
    bsaVal.innerText = `${bsa.toFixed(2)} m²`;
  }

  // Initial calculation
  recalculateBMI();
}

// ==========================================
// 2. AGE CALCULATOR ENGINE
// ==========================================
function setupAgeCalculator() {
  const birthdateInput = document.getElementById('age-birthdate');
  const targetdateInput = document.getElementById('age-targetdate');
  const timeToggle = document.getElementById('age-time-toggle');
  const timeContainer = document.getElementById('age-time-input-container');
  const setTodayBtn = document.getElementById('age-btn-set-today');

  if (!birthdateInput || !targetdateInput) return;

  // Set initial target date to current date
  const todayStr = new Date().toISOString().substring(0, 10);
  targetdateInput.value = todayStr;

  // Event Listeners
  birthdateInput.addEventListener('input', triggerAgeRecalculation);
  targetdateInput.addEventListener('input', triggerAgeRecalculation);
  document.getElementById('age-birthtime').addEventListener('input', triggerAgeRecalculation);
  
  timeToggle.addEventListener('change', (e) => {
    if (e.target.checked) {
      timeContainer.classList.remove('hidden');
    } else {
      timeContainer.classList.add('hidden');
    }
    triggerAgeRecalculation();
  });

  setTodayBtn?.addEventListener('click', () => {
    const freshToday = new Date();
    targetdateInput.value = freshToday.toISOString().substring(0, 10);
    triggerAgeRecalculation();
    showToast('Target date synchronized to today', 'info');
  });

  triggerAgeRecalculation();
}

function triggerAgeRecalculation() {
  stopAgeCalculationLoop();
  if (activeTab === 'age-calculator') {
    startAgeCalculationLoop();
  }
}

function startAgeCalculationLoop() {
  calculateAgeAndCountdown();
  ageClockInterval = setInterval(calculateAgeAndCountdown, 1000);
}

function stopAgeCalculationLoop() {
  if (ageClockInterval) {
    clearInterval(ageClockInterval);
    ageClockInterval = null;
  }
}

function calculateAgeAndCountdown() {
  const birthdateVal = document.getElementById('age-birthdate').value;
  const targetdateVal = document.getElementById('age-targetdate').value;
  const includeTime = document.getElementById('age-time-toggle').checked;
  const birthtimeVal = document.getElementById('age-birthtime').value || '00:00';

  if (!birthdateVal || !targetdateVal) return;

  // Prepare Date Objects
  let birthDate = new Date(birthdateVal + 'T00:00:00');
  let targetDate = new Date(targetdateVal + 'T00:00:00');

  if (includeTime) {
    birthDate = new Date(`${birthdateVal}T${birthtimeVal}:00`);
    // If target date is today, match exact current time for high precision clock!
    const todayStr = new Date().toISOString().substring(0, 10);
    if (targetdateVal === todayStr) {
      targetDate = new Date();
    } else {
      targetDate = new Date(`${targetdateVal}T00:00:00`);
    }
  } else {
    // Exact day tracking. If target date is today, use current local time
    const todayStr = new Date().toISOString().substring(0, 10);
    if (targetdateVal === todayStr) {
      targetDate = new Date();
    }
  }

  // Prevent calculation if birth date is ahead of target
  if (birthDate > targetDate) {
    document.getElementById('age-large-summary').innerText = 'Future Date Selected';
    document.getElementById('age-sub-details').innerText = 'The birth date must occur before the target date.';
    return;
  }

  // Exact Years, Months, Days logic
  let years = targetDate.getFullYear() - birthDate.getFullYear();
  let months = targetDate.getMonth() - birthDate.getMonth();
  let days = targetDate.getDate() - birthDate.getDate();

  if (days < 0) {
    months--;
    // get previous month's days limit
    const prevMonth = new Date(targetDate.getFullYear(), targetDate.getMonth(), 0);
    days += prevMonth.getDate();
  }

  if (months < 0) {
    years--;
    months += 12;
  }

  // Precise life counter summaries
  const diffMs = targetDate.getTime() - birthDate.getTime();
  const totalSeconds = Math.floor(diffMs / 1000);
  const totalMinutes = Math.floor(totalSeconds / 60);
  const totalHours = Math.floor(totalMinutes / 60);
  const totalDays = Math.floor(totalHours / 24);
  const totalWeeks = Math.floor(totalDays / 7);
  const totalMonthsExact = (years * 12) + months;

  // Update Summary DOM
  document.getElementById('age-large-summary').innerText = `${years} Years, ${months} Months, and ${days} Days`;
  document.getElementById('age-sub-details').innerText = `Or precisely ${totalDays.toLocaleString()} days total.`;

  // Lifespan Stats grid
  document.getElementById('age-stat-months').innerText = totalMonthsExact.toLocaleString();
  document.getElementById('age-stat-weeks').innerText = totalWeeks.toLocaleString();
  document.getElementById('age-stat-days').innerText = totalDays.toLocaleString();
  document.getElementById('age-stat-hours').innerText = totalHours.toLocaleString();
  document.getElementById('age-stat-minutes').innerText = totalMinutes.toLocaleString();
  document.getElementById('age-stat-seconds').innerText = totalSeconds.toLocaleString();

  // Day of week of birth
  const daysOfWeek = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  document.getElementById('age-birth-day-name').innerText = daysOfWeek[birthDate.getDay()];

  // Leap Year calculation
  const bYear = birthDate.getFullYear();
  const isLeap = (bYear % 4 === 0 && bYear % 100 !== 0) || (bYear % 400 === 0);
  document.getElementById('age-is-leap').innerText = isLeap ? 'Yes' : 'No';

  // Countdown timer for next Birthday
  const currentYear = targetDate.getFullYear();
  let nextBday = new Date(currentYear, birthDate.getMonth(), birthDate.getDate(), birthDate.getHours(), birthDate.getMinutes(), 0);

  // If next bday has already passed this year, make it next year
  if (nextBday < targetDate) {
    nextBday.setFullYear(currentYear + 1);
  }

  const bdayDiffMs = nextBday.getTime() - targetDate.getTime();
  const bdayDays = Math.floor(bdayDiffMs / (1000 * 60 * 60 * 24));
  const bdayHours = Math.floor((bdayDiffMs % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const bdayMins = Math.floor((bdayDiffMs % (1000 * 60 * 60)) / (1000 * 60));
  const bdaySecs = Math.floor((bdayDiffMs % (1000 * 60)) / 1000);

  // Month Names
  const monthsNames = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  document.getElementById('age-next-bday-date').innerText = `${monthsNames[nextBday.getMonth()]} ${nextBday.getDate()}, ${nextBday.getFullYear()}`;

  // Clock units
  document.getElementById('age-clock-days').innerText = bdayDays;
  document.getElementById('age-clock-hours').innerText = bdayHours.toString().padStart(2, '0');
  document.getElementById('age-clock-minutes').innerText = bdayMins.toString().padStart(2, '0');
  document.getElementById('age-clock-seconds').innerText = bdaySecs.toString().padStart(2, '0');

  // Zodiac Sign logic
  calculateZodiacs(birthDate);
}

function calculateZodiacs(birthDate) {
  const day = birthDate.getDate();
  const month = birthDate.getMonth() + 1; // 1-indexed

  let westernSign = '';
  let westernDesc = '';

  if ((month === 3 && day >= 21) || (month === 4 && day <= 19)) {
    westernSign = 'Aries';
    westernDesc = 'Bold, pioneering, energetic, and highly confident. Rule Planet: Mars. Element: Fire.';
  } else if ((month === 4 && day >= 20) || (month === 5 && day <= 20)) {
    westernSign = 'Taurus';
    westernDesc = 'Reliable, patient, practical, and highly dedicated. Rule Planet: Venus. Element: Earth.';
  } else if ((month === 5 && day >= 21) || (month === 6 && day <= 20)) {
    westernSign = 'Gemini';
    westernDesc = 'Expressive, curious, versatile, and highly intellectual. Rule Planet: Mercury. Element: Air.';
  } else if ((month === 6 && day >= 21) || (month === 7 && day <= 22)) {
    westernSign = 'Cancer';
    westernDesc = 'Intuitive, protective, compassionate, and highly sentimental. Rule Planet: Moon. Element: Water.';
  } else if ((month === 7 && day >= 23) || (month === 8 && day <= 22)) {
    westernSign = 'Leo';
    westernDesc = 'Fiery, playful, generous, and highly charismatic. Rule Planet: Sun. Element: Fire.';
  } else if ((month === 8 && day >= 23) || (month === 9 && day <= 22)) {
    westernSign = 'Virgo';
    westernDesc = 'Analytical, structured, dedicated, and highly practical. Rule Planet: Mercury. Element: Earth.';
  } else if ((month === 9 && day >= 23) || (month === 10 && day <= 22)) {
    westernSign = 'Libra';
    westernDesc = 'Harmonious, artistic, diplomatic, and highly sociable. Rule Planet: Venus. Element: Air.';
  } else if ((month === 10 && day >= 23) || (month === 11 && day <= 21)) {
    westernSign = 'Scorpio';
    westernDesc = 'Intense, passionate, secretive, and highly strong-willed. Rule Planet: Pluto. Element: Water.';
  } else if ((month === 11 && day >= 22) || (month === 12 && day <= 21)) {
    westernSign = 'Sagittarius';
    westernDesc = 'Adventurous, generous, philosophical, and highly optimistic. Rule Planet: Jupiter. Element: Fire.';
  } else if ((month === 12 && day >= 22) || (month === 1 && day <= 19)) {
    westernSign = 'Capricorn';
    westernDesc = 'Disciplined, patient, practical, and highly ambitious. Rule Planet: Saturn. Element: Earth.';
  } else if ((month === 1 && day >= 20) || (month === 2 && day <= 18)) {
    westernSign = 'Aquarius';
    westernDesc = 'Innovative, original, humanitarian, and highly independent. Rule Planet: Uranus. Element: Air.';
  } else {
    westernSign = 'Pisces';
    westernDesc = 'Compassionate, artistic, intuitive, and highly gentle. Rule Planet: Neptune. Element: Water.';
  }

  document.getElementById('age-zodiac-western').innerText = westernSign;
  document.getElementById('age-zodiac-western-desc').innerText = westernDesc;

  // Chinese Zodiac Sign
  const year = birthDate.getFullYear();
  const animalIndex = (year - 4) % 12;
  const animals = ['Rat', 'Ox', 'Tiger', 'Rabbit', 'Dragon', 'Snake', 'Horse', 'Goat', 'Monkey', 'Rooster', 'Dog', 'Pig'];
  const chineseAnimal = animals[animalIndex >= 0 ? animalIndex : animalIndex + 12];

  // Chinese Element based on year last digit
  const lastDigit = year % 10;
  let element = '';
  if (lastDigit === 0 || lastDigit === 1) element = 'Metal';
  else if (lastDigit === 2 || lastDigit === 3) element = 'Water';
  else if (lastDigit === 4 || lastDigit === 5) element = 'Wood';
  else if (lastDigit === 6 || lastDigit === 7) element = 'Fire';
  else element = 'Earth';

  let chineseTraits = '';
  switch (chineseAnimal) {
    case 'Rat': chineseTraits = 'Quick-witted, resourceful, versatile, and highly ambitious.'; break;
    case 'Ox': chineseTraits = 'Diligent, dependable, strong, and highly determined.'; break;
    case 'Tiger': chineseTraits = 'Brave, competitive, unpredictable, and highly confident.'; break;
    case 'Rabbit': chineseTraits = 'Gentle, quiet, elegant, alert, and highly responsible.'; break;
    case 'Dragon': chineseTraits = 'Confident, intelligent, powerful, and highly enthusiastic.'; break;
    case 'Snake': chineseTraits = 'Wise, enigmatic, intuitive, and highly structured.'; break;
    case 'Horse': chineseTraits = 'Animated, active, energetic, and highly independent.'; break;
    case 'Goat': chineseTraits = 'Gentle, calm, empathetic, and highly creative.'; break;
    case 'Monkey': chineseTraits = 'Sharp, smart, curious, and highly innovative.'; break;
    case 'Rooster': chineseTraits = 'Observant, hardworking, courageous, and highly active.'; break;
    case 'Dog': chineseTraits = 'Lovely, honest, prudent, loyal, and highly trustworthy.'; break;
    case 'Pig': chineseTraits = 'Honest, compassionate, generous, and highly peace-loving.'; break;
  }

  document.getElementById('age-zodiac-chinese').innerText = `${chineseAnimal} (${element} Element)`;
  document.getElementById('age-zodiac-chinese-desc').innerText = chineseTraits;
}

// ==========================================
// 3. PERCENTAGE CALCULATOR ENGINE
// ==========================================
function setupPercentageCalculator() {
  const inputs = [
    'pct-1-x', 'pct-1-y',
    'pct-2-x', 'pct-2-y',
    'pct-3-x', 'pct-3-y',
    'pct-4-op', 'pct-4-x', 'pct-4-y',
    'pct-5-x', 'pct-5-y'
  ];

  inputs.forEach(id => {
    const el = document.getElementById(id);
    if (el) {
      el.addEventListener('input', recalculatePercentages);
    }
  });

  function recalculatePercentages() {
    // Mode 1: What is X% of Y?
    const p1x = parseFloat(document.getElementById('pct-1-x').value);
    const p1y = parseFloat(document.getElementById('pct-1-y').value);
    const p1Res = document.getElementById('pct-1-result');
    const p1Step = document.getElementById('pct-1-step');
    
    if (!isNaN(p1x) && !isNaN(p1y) && p1y !== 0) {
      const outcome = (p1x / 100) * p1y;
      p1Res.innerText = Number(outcome.toFixed(4));
      p1Step.innerText = `(${p1x} / 100) * ${p1y} = ${p1Res.innerText}`;
    } else {
      p1Res.innerText = '0';
      p1Step.innerText = 'Invalid Input';
    }

    // Mode 2: X is what percent of Y?
    const p2x = parseFloat(document.getElementById('pct-2-x').value);
    const p2y = parseFloat(document.getElementById('pct-2-y').value);
    const p2Res = document.getElementById('pct-2-result');
    const p2Step = document.getElementById('pct-2-step');
    
    if (!isNaN(p2x) && !isNaN(p2y) && p2y !== 0) {
      const outcome = (p2x / p2y) * 100;
      p2Res.innerText = `${Number(outcome.toFixed(4))}%`;
      p2Step.innerText = `(${p2x} / ${p2y}) * 100 = ${p2Res.innerText}`;
    } else {
      p2Res.innerText = '0%';
      p2Step.innerText = 'Invalid Input';
    }

    // Mode 3: Percentage change from X to Y
    const p3x = parseFloat(document.getElementById('pct-3-x').value);
    const p3y = parseFloat(document.getElementById('pct-3-y').value);
    const p3Res = document.getElementById('pct-3-result');
    const p3Step = document.getElementById('pct-3-step');
    
    if (!isNaN(p3x) && !isNaN(p3y) && p3x !== 0) {
      const change = p3y - p3x;
      const outcome = (change / p3x) * 100;
      const typeStr = outcome >= 0 ? 'Increase' : 'Decrease';
      const absOutcome = Math.abs(outcome);
      
      p3Res.innerText = `${outcome >= 0 ? '+' : '-'}${Number(absOutcome.toFixed(4))}% (${typeStr})`;
      if (outcome >= 0) {
        p3Res.className = 'font-bold text-emerald-500 font-mono';
      } else {
        p3Res.className = 'font-bold text-rose-500 font-mono';
      }
      p3Step.innerText = `((${p3y} - ${p3x}) / ${p3x}) * 100 = ${outcome.toFixed(4)}%`;
    } else {
      p3Res.innerText = '0%';
      p3Res.className = 'font-bold text-blue-500 font-mono';
      p3Step.innerText = 'Invalid Input';
    }

    // Mode 4: Add/Subtract X% from Y
    const p4op = document.getElementById('pct-4-op').value;
    const p4x = parseFloat(document.getElementById('pct-4-x').value);
    const p4y = parseFloat(document.getElementById('pct-4-y').value);
    const p4Res = document.getElementById('pct-4-result');
    const p4Step = document.getElementById('pct-4-step');

    if (!isNaN(p4x) && !isNaN(p4y)) {
      const percentVal = (p4x / 100) * p4y;
      const outcome = p4op === 'add' ? p4y + percentVal : p4y - percentVal;
      p4Res.innerText = Number(outcome.toFixed(4));
      p4Step.innerText = p4op === 'add' 
        ? `${p4y} + (${p4x} / 100 * ${p4y}) = ${p4Res.innerText}`
        : `${p4y} - (${p4x} / 100 * ${p4y}) = ${p4Res.innerText}`;
    } else {
      p4Res.innerText = '0';
      p4Step.innerText = 'Invalid Input';
    }

    // Mode 5: X is Y% of what?
    const p5x = parseFloat(document.getElementById('pct-5-x').value);
    const p5y = parseFloat(document.getElementById('pct-5-y').value);
    const p5Res = document.getElementById('pct-5-result');
    const p5Step = document.getElementById('pct-5-step');

    if (!isNaN(p5x) && !isNaN(p5y) && p5y !== 0) {
      const outcome = p5x / (p5y / 100);
      p5Res.innerText = Number(outcome.toFixed(4));
      p5Step.innerText = `${p5x} / (${p5y} / 100) = ${p5Res.innerText}`;
    } else {
      p5Res.innerText = '0';
      p5Step.innerText = 'Invalid Input';
    }
  }

  // Initial recalculations
  recalculatePercentages();
}

// ==========================================
// INITIALIZER
// ==========================================
function initCalculatorTools() {
  setupTheme();
  setupBMICalculator();
  setupAgeCalculator();
  setupPercentageCalculator();

  // Tab trigger wireups
  document.querySelectorAll('.studio-tab').forEach(tab => {
    tab.addEventListener('click', () => {
      const tabId = tab.getAttribute('data-tab');
      if (tabId) {
        switchStudioTab(tabId);
      }
    });
  });

  // Handle Hash routing on load
  handleUrlHashRouting();
  window.addEventListener('hashchange', handleUrlHashRouting);
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', initCalculatorTools);
} else {
  initCalculatorTools();
}
