// ============================================================
// Calculator & Currency Converter Logic
// CalcX – script.js
// ============================================================

// ---------- State ----------
let expression    = '';
let displayValue  = '0';
let justEvaluated = false;
let hasError      = false;

// ---------- DOM Refs (Calculator) ----------
const exprEl   = document.getElementById('calc-expression');
const resultEl = document.getElementById('calc-result');

// ---------- DOM Refs (Currency) ----------
const fromAmountEl = document.getElementById('from-amount');
const toAmountEl   = document.getElementById('to-amount');
const fromSelectEl = document.getElementById('from-currency');
const toSelectEl   = document.getElementById('to-currency');
const convertBtn   = document.getElementById('convert-btn');
const swapBtn      = document.getElementById('swap-btn');
const convResultEl = document.getElementById('conversion-result');
const convValueEl  = document.getElementById('conversion-result-value');
const convRateEl   = document.getElementById('conversion-result-rate');
const convLabelEl  = document.getElementById('conversion-result-label');
const currErrorEl  = document.getElementById('currency-error');

// ---------- Mode Toggle ----------
const modeToggle   = document.getElementById('mode-toggle');
const calcToggle   = document.getElementById('calc-toggle');
const currToggle   = document.getElementById('curr-toggle');
const calcView     = document.getElementById('calc-view');
const currencyView = document.getElementById('currency-view');

calcToggle.addEventListener('click', () => setMode('calc'));
currToggle.addEventListener('click', () => setMode('currency'));

function isDesktop() {
  return window.matchMedia('(min-width: 768px)').matches;
}

function setMode(mode) {
  // On desktop both panels are always visible - do nothing
  if (isDesktop()) return;

  if (mode === 'calc') {
    modeToggle.classList.remove('currency-mode');
    calcToggle.classList.add('active');
    currToggle.classList.remove('active');
    calcView.classList.add('active');
    currencyView.classList.remove('active');
  } else {
    modeToggle.classList.add('currency-mode');
    currToggle.classList.add('active');
    calcToggle.classList.remove('active');
    currencyView.classList.add('active');
    calcView.classList.remove('active');
  }
}

// ============================================================
// CALCULATOR LOGIC
// ============================================================

function handleBtn(value) {
  addRipple(event.currentTarget);

  // Clear / All Clear
  if (value === 'AC') {
    expression    = '';
    displayValue  = '0';
    justEvaluated = false;
    hasError      = false;
    updateDisplay('', '0');
    return;
  }

  // Backspace (CE)
  if (value === 'CE') {
    if (expression.length > 0) {
      expression   = expression.slice(0, -1);
      displayValue = expression || '0';
    }
    hasError = false;
    updateDisplay('', displayValue);
    return;
  }

  // Ignore input when there's an error (except AC/CE handled above)
  if (hasError) return;

  // Toggle sign
  if (value === '+/-') {
    if (expression === '' || expression === '0') return;
    // Wrap or unwrap negation
    if (expression.startsWith('(-') && expression.endsWith(')')) {
      expression = expression.slice(2, -1);
    } else {
      expression = '(-' + expression + ')';
    }
    displayValue = expression;
    updateDisplay('', displayValue);
    return;
  }

  // Percentage
  if (value === '%') {
    try {
      // Replace display operators with JS operators for eval
      const evalExpr = expression.replace(/×/g, '*').replace(/÷/g, '/');
      const num = Function('"use strict"; return (' + evalExpr + ')')();
      expression   = String(num / 100);
      displayValue = expression;
      updateDisplay('', expression);
    } catch (e) {}
    return;
  }

  // Equals
  if (value === '=') {
    if (expression === '') return;
    try {
      const evalExpr = expression.replace(/×/g, '*').replace(/÷/g, '/');
      const result   = Function('"use strict"; return (' + evalExpr + ')')();
      if (!isFinite(result)) throw new Error('Infinity or NaN');

      const formatted = formatResult(result);
      updateDisplay(expression + ' =', formatted);
      expression    = formatted;
      displayValue  = formatted;
      justEvaluated = true;
      hasError      = false;
      // Pulse animation
      resultEl.classList.remove('pulse');
      void resultEl.offsetWidth;
      resultEl.classList.add('pulse');
      setTimeout(() => resultEl.classList.remove('pulse'), 250);
    } catch (e) {
      displayValue = 'Error';
      updateDisplay(expression + ' =', 'Error');
      expression = '';
      hasError   = true;
    }
    return;
  }

  // If just evaluated and user presses a number, start fresh
  const isOperator = ['×', '÷', '+', '-'].includes(value);
  if (justEvaluated) {
    justEvaluated = false;
    if (!isOperator) {
      // Start fresh with new number
      expression = value;
      updateDisplay('', expression);
      return;
    }
    // Continue from result with operator
  }

  // Prevent leading operators (except minus)
  if (expression === '' && isOperator && value !== '-') return;

  // Prevent consecutive operators
  if (expression !== '' && isOperator) {
    const last = expression[expression.length - 1];
    if (['×', '÷', '+', '-'].includes(last)) {
      expression = expression.slice(0, -1);
    }
  }

  // Append to expression
  expression += value;
  displayValue = expression;

  // Show running result
  try {
    const evalExpr = expression.replace(/×/g, '*').replace(/÷/g, '/');
    const r = Function('"use strict"; return (' + evalExpr + ')')();
    if (isFinite(r)) {
      updateDisplay(expression, formatResult(r));
      return;
    }
  } catch (e) {}
  updateDisplay('', expression);
}

function formatResult(num) {
  if (Math.abs(num) >= 1e12 || (Math.abs(num) < 1e-6 && num !== 0)) {
    return num.toExponential(4);
  }
  // Remove trailing zeros
  return parseFloat(num.toFixed(8)).toString();
}

function updateDisplay(expr, result) {
  exprEl.textContent   = expr;
  resultEl.textContent = result;
}

function addRipple(btn) {
  btn.classList.remove('ripple');
  void btn.offsetWidth;
  btn.classList.add('ripple');
}

// Keyboard support
document.addEventListener('keydown', (e) => {
  if (!calcView.classList.contains('active')) return;
  const map = {
    '0':'0', '1':'1', '2':'2', '3':'3', '4':'4',
    '5':'5', '6':'6', '7':'7', '8':'8', '9':'9',
    '.':'.', '+':'+', '-':'-', '*':'×', '/':'÷',
    'Enter':'=', '=':'=', 'Backspace':'CE', 'Escape':'AC',
    '%':'%'
  };
  const v = map[e.key];
  if (v) {
    e.preventDefault();
    const fakeEvent = { currentTarget: document.createElement('button') };
    handleBtn.call(fakeEvent, v);
    // Highlight corresponding button
    const btn = [...document.querySelectorAll('.btn')].find(b => b.dataset.val === v);
    if (btn) {
      btn.classList.add('ripple');
      setTimeout(() => btn.classList.remove('ripple'), 300);
    }
  }
});

// ============================================================
// CURRENCY CONVERTER
// ============================================================

const CURRENCIES = [
  { code: 'USD', name: 'US Dollar',          flag: '🇺🇸' },
  { code: 'EUR', name: 'Euro',               flag: '🇪🇺' },
  { code: 'GBP', name: 'British Pound',      flag: '🇬🇧' },
  { code: 'JPY', name: 'Japanese Yen',       flag: '🇯🇵' },
  { code: 'CNY', name: 'Chinese Yuan',       flag: '🇨🇳' },
  { code: 'INR', name: 'Indian Rupee',       flag: '🇮🇳' },
  { code: 'AUD', name: 'Australian Dollar',  flag: '🇦🇺' },
  { code: 'CAD', name: 'Canadian Dollar',    flag: '🇨🇦' },
  { code: 'CHF', name: 'Swiss Franc',        flag: '🇨🇭' },
  { code: 'SGD', name: 'Singapore Dollar',   flag: '🇸🇬' },
  { code: 'HKD', name: 'Hong Kong Dollar',   flag: '🇭🇰' },
  { code: 'KRW', name: 'South Korean Won',   flag: '🇰🇷' },
  { code: 'MXN', name: 'Mexican Peso',       flag: '🇲🇽' },
  { code: 'BRL', name: 'Brazilian Real',     flag: '🇧🇷' },
  { code: 'RUB', name: 'Russian Ruble',      flag: '🇷🇺' },
  { code: 'ZAR', name: 'South African Rand', flag: '🇿🇦' },
  { code: 'NGN', name: 'Nigerian Naira',     flag: '🇳🇬' },
  { code: 'GHS', name: 'Ghanaian Cedi',      flag: '🇬🇭' },
  { code: 'KES', name: 'Kenyan Shilling',    flag: '🇰🇪' },
  { code: 'EGP', name: 'Egyptian Pound',     flag: '🇪🇬' },
  { code: 'AED', name: 'UAE Dirham',         flag: '🇦🇪' },
  { code: 'SAR', name: 'Saudi Riyal',        flag: '🇸🇦' },
  { code: 'TRY', name: 'Turkish Lira',       flag: '🇹🇷' },
  { code: 'NOK', name: 'Norwegian Krone',    flag: '🇳🇴' },
  { code: 'SEK', name: 'Swedish Krona',      flag: '🇸🇪' },
  { code: 'DKK', name: 'Danish Krone',       flag: '🇩🇰' },
  { code: 'PLN', name: 'Polish Zloty',       flag: '🇵🇱' },
  { code: 'THB', name: 'Thai Baht',          flag: '🇹🇭' },
  { code: 'IDR', name: 'Indonesian Rupiah',  flag: '🇮🇩' },
  { code: 'MYR', name: 'Malaysian Ringgit',  flag: '🇲🇾' },
  { code: 'PHP', name: 'Philippine Peso',    flag: '🇵🇭' },
  { code: 'PKR', name: 'Pakistani Rupee',    flag: '🇵🇰' },
  { code: 'BDT', name: 'Bangladeshi Taka',   flag: '🇧🇩' },
  { code: 'CZK', name: 'Czech Koruna',       flag: '🇨🇿' },
  { code: 'HUF', name: 'Hungarian Forint',   flag: '🇭🇺' },
  { code: 'ILS', name: 'Israeli Shekel',     flag: '🇮🇱' },
  { code: 'CLP', name: 'Chilean Peso',       flag: '🇨🇱' },
  { code: 'COP', name: 'Colombian Peso',     flag: '🇨🇴' },
  { code: 'VND', name: 'Vietnamese Dong',    flag: '🇻🇳' },
  { code: 'UAH', name: 'Ukrainian Hryvnia',  flag: '🇺🇦' },
];

let ratesCache    = {};
let lastFetchBase = null;

function populateSelects() {
  [fromSelectEl, toSelectEl].forEach(sel => {
    sel.innerHTML = '';
    CURRENCIES.forEach(c => {
      const opt = document.createElement('option');
      opt.value       = c.code;
      opt.textContent = `${c.flag} ${c.code} – ${c.name}`;
      sel.appendChild(opt);
    });
  });
  fromSelectEl.value = 'USD';
  toSelectEl.value   = 'EUR';
}

async function fetchRates(base) {
  if (lastFetchBase === base && Object.keys(ratesCache).length > 0) {
    return ratesCache;
  }
  try {
    // Primary: open.er-api.com (free, no key needed)
    const res  = await fetch(`https://open.er-api.com/v6/latest/${base}`);
    const data = await res.json();
    if (data && data.rates) {
      ratesCache    = data.rates;
      lastFetchBase = base;
      return data.rates;
    }
    throw new Error('No rates');
  } catch (e) {
    // Fallback: exchangerate-api
    try {
      const res  = await fetch(`https://api.exchangerate-api.com/v4/latest/${base}`);
      const data = await res.json();
      if (data && data.rates) {
        ratesCache    = data.rates;
        lastFetchBase = base;
        return data.rates;
      }
    } catch (_) {}
    throw new Error('Failed to fetch rates');
  }
}

// ============================================================
// CURRENCY REDESIGN LOGIC
// ============================================================

// State
let rawAmount = ''; // Holds the raw unformatted string (e.g. "-1234.56")
let convDebounce = null;

// Elements
const cvFromInput = document.getElementById('from-amount');
const cvToInput = document.getElementById('to-amount');
const cvFromSelect = document.getElementById('from-currency');
const cvToSelect = document.getElementById('to-currency');
const cvRateCard = document.getElementById('cv-rate-card');
const cvRateText = document.getElementById('cv-rate-text');
const cvSwapBtn = document.getElementById('swap-btn');
const cvError = document.getElementById('currency-error');
const cvClearBtn = document.getElementById('from-clear-btn');

function populateSelects() {
  [cvFromSelect, cvToSelect].forEach(sel => {
    sel.innerHTML = '';
    CURRENCIES.forEach(c => {
      const opt = document.createElement('option');
      opt.value = c.code;
      opt.textContent = `${c.code} – ${c.name}`;
      sel.appendChild(opt);
    });
  });
  cvFromSelect.value = 'USD';
  cvToSelect.value   = 'EUR';
}

function formatWithCommas(str) {
  if (!str) return '';
  const parts = str.split('.');
  parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, ',');
  return parts.join('.');
}

function stripFormatting(str) {
  return str.replace(/,/g, '');
}

function isValidNumberStr(str) {
  if (str === '' || str === '-') return true; // valid intermediate states
  return !isNaN(str) && !isNaN(parseFloat(str));
}

function updateFromDisplay() {
  cvFromInput.value = formatWithCommas(rawAmount);
}

function handleInputEvent(e) {
  // Strip commas from input value to get raw text
  let newRaw = stripFormatting(e.target.value);
  
  // Basic validation - block letters/symbols early
  newRaw = newRaw.replace(/[^\d.-]/g, '');
  
  // Ensure only one negative sign at start, and one decimal
  const hasMinus = newRaw.startsWith('-');
  newRaw = newRaw.replace(/-/g, '');
  if (hasMinus) newRaw = '-' + newRaw;
  
  const parts = newRaw.split('.');
  if (parts.length > 2) {
    newRaw = parts[0] + '.' + parts.slice(1).join('');
  }
  
  rawAmount = newRaw;
  updateFromDisplay();
  scheduleConversion();
}

function handleNumpadEvent(key) {
  if (key === 'AC') {
    rawAmount = '';
  } else if (key === 'DEL') {
    rawAmount = rawAmount.slice(0, -1);
  } else if (key === '.') {
    if (!rawAmount.includes('.')) {
      rawAmount += (rawAmount === '' || rawAmount === '-') ? '0.' : '.';
    }
  } else {
    // Digit
    if (rawAmount === '0') rawAmount = key;
    else if (rawAmount === '-0') rawAmount = '-' + key;
    else rawAmount += key;
  }
  
  if (rawAmount.replace(/[^0-9]/g, '').length > 15) {
    rawAmount = rawAmount.slice(0, -1); // cap length
  }
  
  updateFromDisplay();
  scheduleConversion();
}

function scheduleConversion() {
  clearTimeout(convDebounce);
  cvError.textContent = '';
  
  if (!rawAmount || rawAmount === '-') {
    cvToInput.value = '';
    cvRateText.textContent = 'Enter an amount to see the rate';
    return;
  }
  
  cvToInput.value = '⋯';
  convDebounce = setTimeout(performConversion, 300);
}

async function performConversion() {
  const amount = parseFloat(rawAmount);
  if (isNaN(amount)) return;
  
  const from = cvFromSelect.value;
  const to = cvToSelect.value;
  
  try {
    const rates = await fetchRates(from);
    const rate = rates[to];
    if (!rate) throw new Error(`No rate for ${to}`);
    
    const result = amount * rate;
    
    // Format result
    cvToInput.value = formatWithCommas(result.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4,
      useGrouping: false // we handle grouping ourselves
    }));
    
    cvRateText.textContent = `1 ${from} = ${rate.toLocaleString(undefined, {
      minimumFractionDigits: 4, maximumFractionDigits: 6
    })} ${to}`;
    
  } catch (err) {
    cvToInput.value = '—';
    cvError.textContent = `⚠️ ${err.message}`;
    cvRateText.textContent = 'Rate unavailable';
  }
}

function swapCurrencies() {
  // Animate icon
  cvSwapBtn.classList.add('animating');
  setTimeout(() => cvSwapBtn.classList.remove('animating'), 400);

  const tmpCur = cvFromSelect.value;
  cvFromSelect.value = cvToSelect.value;
  cvToSelect.value = tmpCur;

  // Swap amounts
  const tmpVal = stripFormatting(cvToInput.value);
  rawAmount = (tmpVal && tmpVal !== '—' && tmpVal !== '⋯') ? tmpVal : '';
  
  updateFromDisplay();
  ratesCache = {};
  lastFetchBase = null;
  scheduleConversion();
}

// Event Listeners
cvFromInput.addEventListener('input', handleInputEvent);

// Clear button
cvClearBtn.addEventListener('click', () => {
  rawAmount = '';
  updateFromDisplay();
  scheduleConversion();
  cvFromInput.focus();
});

// Numpad clicks
document.querySelectorAll('.cv-key').forEach(btn => {
  btn.addEventListener('click', () => {
    handleNumpadEvent(btn.dataset.key);
  });
});
document.getElementById('cv-ac-btn').addEventListener('click', () => handleNumpadEvent('AC'));

// Swap
cvSwapBtn.addEventListener('click', swapCurrencies);

// Select change
[cvFromSelect, cvToSelect].forEach(sel => {
  sel.addEventListener('change', () => {
    ratesCache = {};
    lastFetchBase = null;
    scheduleConversion();
  });
});

// Popular pairs
document.querySelectorAll('.popular-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    cvFromSelect.value = chip.dataset.from;
    cvToSelect.value = chip.dataset.to;
    if (!rawAmount || rawAmount === '-') {
      rawAmount = '1';
      updateFromDisplay();
    }
    ratesCache = {};
    lastFetchBase = null;
    scheduleConversion();
  });
});

// Allow negative sign from keyboard even if cursor is at start
cvFromInput.addEventListener('keydown', (e) => {
  if (e.key === '-' && !rawAmount.includes('-')) {
    e.preventDefault();
    rawAmount = '-' + rawAmount;
    updateFromDisplay();
    scheduleConversion();
  }
});

// Init
populateSelects();

