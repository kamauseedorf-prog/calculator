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
// CURRENCY NUMPAD
// ============================================================

let cnpInput = '';          // raw string being built by the numpad
let cnpConvertTimer = null; // debounce handle

function updateFromDisplay() {
  fromAmountEl.value = cnpInput === '' ? '' : cnpInput;
}

function handleCurrencyNumpad(key) {
  if (key === 'DEL') {
    cnpInput = cnpInput.slice(0, -1);
  } else if (key === 'AC') {
    cnpInput = '';
    toAmountEl.value        = '';
    convValueEl.textContent = '—';
    convRateEl.textContent  = '';
    currErrorEl.textContent = '';
    updateFromDisplay();
    return;
  } else if (key === '.') {
    if (cnpInput.includes('.')) return;       // only one decimal
    if (cnpInput === '') cnpInput = '0';      // leading zero
    cnpInput += '.';
  } else {
    // digit
    if (cnpInput === '0') cnpInput = key;     // replace leading zero
    else cnpInput += key;
    if (cnpInput.length > 15) return;         // cap length
  }

  updateFromDisplay();
  scheduleCurrencyConvert();
}

function scheduleCurrencyConvert() {
  clearTimeout(cnpConvertTimer);
  cnpConvertTimer = setTimeout(performConversion, 350);
}

async function performConversion() {
  const raw    = cnpInput.trim();
  const amount = parseFloat(raw);
  const from   = fromSelectEl.value;
  const to     = toSelectEl.value;

  currErrorEl.textContent = '';

  if (raw === '' || isNaN(amount)) {
    convValueEl.textContent = '—';
    convRateEl.textContent  = '';
    toAmountEl.value        = '';
    return;
  }

  // Show spinner in result
  convValueEl.textContent = '⋯';

  try {
    const rates = await fetchRates(from);
    const rate  = rates[to];
    if (!rate) throw new Error(`Rate not available for ${to}`);

    const result = amount * rate;
    const toCur  = CURRENCIES.find(c => c.code === to);

    convValueEl.textContent = `${toCur.flag} ${result.toLocaleString(undefined, {
      minimumFractionDigits: 2,
      maximumFractionDigits: 4
    })} ${to}`;
    convRateEl.textContent  = `1 ${from} = ${rate.toLocaleString(undefined, {
      minimumFractionDigits: 4,
      maximumFractionDigits: 6
    })} ${to}  ·  open.er-api.com`;
    toAmountEl.value = result.toFixed(4);
  } catch (err) {
    convValueEl.textContent = '—';
    currErrorEl.textContent = `⚠️ ${err.message}`;
  }
}

function swapCurrencies() {
  const tmp = fromSelectEl.value;
  fromSelectEl.value = toSelectEl.value;
  toSelectEl.value   = tmp;

  // Move the "To" value back into the numpad input
  const toVal = toAmountEl.value;
  cnpInput        = toVal ? parseFloat(toVal).toString() : '';
  toAmountEl.value = '';
  updateFromDisplay();

  ratesCache    = {};
  lastFetchBase = null;

  if (cnpInput) scheduleCurrencyConvert();
  else {
    convValueEl.textContent = '—';
    convRateEl.textContent  = '';
  }
}

function setPopularPair(from, to) {
  fromSelectEl.value = from;
  toSelectEl.value   = to;
  if (cnpInput === '') { cnpInput = '1'; updateFromDisplay(); }
  ratesCache    = {};
  lastFetchBase = null;
  performConversion();
}

// Numpad button clicks
document.querySelectorAll('.cnp-btn').forEach(btn => {
  btn.addEventListener('click', () => handleCurrencyNumpad(btn.dataset.cnp));
});
document.getElementById('cnp-ac').addEventListener('click', () => handleCurrencyNumpad('AC'));

// Swap
swapBtn.addEventListener('click', swapCurrencies);

// Re-convert when currency selection changes
[fromSelectEl, toSelectEl].forEach(sel => {
  sel.addEventListener('change', () => {
    ratesCache    = {};
    lastFetchBase = null;
    if (cnpInput) performConversion();
  });
});

// Popular pairs chips
document.querySelectorAll('.popular-chip').forEach(chip => {
  chip.addEventListener('click', () => {
    setPopularPair(chip.dataset.from, chip.dataset.to);
  });
});

// Init
populateSelects();

