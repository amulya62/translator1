// ─── DOM Elements ─────────────────────────────────────────────────────────────
const inputText      = document.getElementById('inputText');
const outputText     = document.getElementById('outputText');
const translateBtn   = document.getElementById('translateBtn');
const clearBtn       = document.getElementById('clearBtn');
const copyBtn        = document.getElementById('copyBtn');
const pasteBtn       = document.getElementById('pasteBtn');
const speakBtn       = document.getElementById('speakBtn');
const charCount      = document.getElementById('charCount');
const errorMsg       = document.getElementById('errorMsg');
const errorText      = document.getElementById('errorText');
const copyFeedback   = document.getElementById('copyFeedback');
const historySection = document.getElementById('historySection');
const historyList    = document.getElementById('historyList');
const clearHistoryBtn= document.getElementById('clearHistoryBtn');

const btnIdle    = translateBtn.querySelector('.btn-idle');
const btnLoading = translateBtn.querySelector('.btn-loading');

// ─── State ─────────────────────────────────────────────────────────────────────
let history = JSON.parse(localStorage.getItem('translationHistory') || '[]');
let currentTranslation = '';

// ─── Init ──────────────────────────────────────────────────────────────────────
renderHistory();

// ─── Character Count ───────────────────────────────────────────────────────────
inputText.addEventListener('input', () => {
  const len = inputText.value.length;
  charCount.textContent = `${len} / 5000`;
  charCount.style.color = len > 4500 ? '#fca5a5' : '';
  hideError();
});

// ─── Enter Key (Ctrl+Enter) ────────────────────────────────────────────────────
inputText.addEventListener('keydown', (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
    e.preventDefault();
    doTranslate();
  }
});

// ─── Translate Button ──────────────────────────────────────────────────────────
translateBtn.addEventListener('click', doTranslate);

async function doTranslate() {
  const text = inputText.value.trim();
  if (!text) {
    showError('Please enter some English text to translate.');
    return;
  }

  setLoading(true);
  hideError();
  setOutput('');

  try {
    const res = await fetch('/translate', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    });

    const data = await res.json();

    if (!res.ok) {
      showError(data.error || 'Something went wrong. Please try again.');
      return;
    }

    currentTranslation = data.translated;
    setOutput(data.translated);
    addToHistory(text, data.translated);

  } catch (err) {
    showError('Network error. Make sure the Flask server is running.');
  } finally {
    setLoading(false);
  }
}

// ─── Output ────────────────────────────────────────────────────────────────────
function setOutput(text) {
  if (!text) {
    outputText.innerHTML = '<span class="placeholder-output">Translation will appear here…</span>';
    copyBtn.disabled = true;
    speakBtn.classList.add('hidden');
    return;
  }
  outputText.textContent = text;
  copyBtn.disabled = false;
  speakBtn.classList.remove('hidden');
}

// ─── Loading State ─────────────────────────────────────────────────────────────
function setLoading(state) {
  translateBtn.disabled = state;
  btnIdle.classList.toggle('hidden', state);
  btnLoading.classList.toggle('hidden', !state);
}

// ─── Clear ─────────────────────────────────────────────────────────────────────
clearBtn.addEventListener('click', () => {
  inputText.value = '';
  charCount.textContent = '0 / 5000';
  charCount.style.color = '';
  setOutput('');
  hideError();
  inputText.focus();
});

// ─── Paste ─────────────────────────────────────────────────────────────────────
pasteBtn.addEventListener('click', async () => {
  try {
    const text = await navigator.clipboard.readText();
    inputText.value = text;
    charCount.textContent = `${text.length} / 5000`;
    inputText.focus();
  } catch {
    showError('Clipboard access denied. Please paste manually (Ctrl+V).');
  }
});

// ─── Copy ──────────────────────────────────────────────────────────────────────
copyBtn.addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(currentTranslation);
    copyFeedback.classList.remove('hidden');
    setTimeout(() => copyFeedback.classList.add('hidden'), 2000);
  } catch {
    showError('Could not copy to clipboard.');
  }
});

// ─── Speak (TTS) ──────────────────────────────────────────────────────────────
speakBtn.addEventListener('click', () => {
  if (!currentTranslation) return;
  window.speechSynthesis.cancel();
  const utter = new SpeechSynthesisUtterance(currentTranslation);
  utter.lang = 'kn-IN';

  // Try to find a Kannada voice, fallback to default
  const voices = window.speechSynthesis.getVoices();
  const knVoice = voices.find(v => v.lang.startsWith('kn'));
  if (knVoice) utter.voice = knVoice;

  utter.rate = 0.9;
  window.speechSynthesis.speak(utter);
});

// ─── Error Helpers ─────────────────────────────────────────────────────────────
function showError(msg) {
  errorText.textContent = msg;
  errorMsg.classList.remove('hidden');
}
function hideError() {
  errorMsg.classList.add('hidden');
}

// ─── History ───────────────────────────────────────────────────────────────────
function addToHistory(en, kn) {
  // Avoid duplicate consecutive entries
  if (history.length && history[0].en === en) return;

  history.unshift({ en, kn, time: Date.now() });
  if (history.length > 10) history.pop();
  localStorage.setItem('translationHistory', JSON.stringify(history));
  renderHistory();
}

function renderHistory() {
  historyList.innerHTML = '';

  if (history.length === 0) {
    historySection.style.display = 'none';
    return;
  }

  historySection.style.display = 'block';
  clearHistoryBtn.classList.remove('hidden');

  history.forEach((item, idx) => {
    const el = document.createElement('div');
    el.className = 'history-item';
    el.setAttribute('data-idx', idx);
    el.innerHTML = `
      <span class="hist-en" title="${escapeHtml(item.en)}">${escapeHtml(truncate(item.en, 40))}</span>
      <span class="hist-arrow">→</span>
      <span class="hist-kn" title="${escapeHtml(item.kn)}">${escapeHtml(truncate(item.kn, 40))}</span>
    `;
    el.addEventListener('click', () => {
      inputText.value = item.en;
      charCount.textContent = `${item.en.length} / 5000`;
      currentTranslation = item.kn;
      setOutput(item.kn);
      hideError();
      window.scrollTo({ top: 0, behavior: 'smooth' });
    });
    historyList.appendChild(el);
  });
}

clearHistoryBtn.addEventListener('click', () => {
  history = [];
  localStorage.removeItem('translationHistory');
  renderHistory();
});

// ─── Utilities ─────────────────────────────────────────────────────────────────
function truncate(str, max) {
  return str.length > max ? str.slice(0, max) + '…' : str;
}
function escapeHtml(str) {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
