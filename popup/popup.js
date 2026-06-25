import { getHistory, addItem, deleteItem, togglePin, clearAll, getSettings, setSettings } from '../lib/storage.js';

const listEl = document.getElementById('list');
const emptyEl = document.getElementById('empty-state');
const searchEl = document.getElementById('search');
const clearSearchEl = document.getElementById('clear-search');
const countLabel = document.getElementById('count-label');
const toastEl = document.getElementById('toast');
const toastText = document.getElementById('toast-text');

let history = [];
let query = '';
let toastTimer = null;

/* ---------- Theme ---------- */
function initTheme() {
  const saved = localStorage.getItem('ch_theme');
  const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches;
  const theme = saved || (prefersDark ? 'dark' : 'light');
  document.documentElement.setAttribute('data-theme', theme);
}
document.getElementById('theme-toggle').addEventListener('click', () => {
  const current = document.documentElement.getAttribute('data-theme');
  const next = current === 'dark' ? 'light' : 'dark';
  document.documentElement.setAttribute('data-theme', next);
  localStorage.setItem('ch_theme', next);
});

/* ---------- Helpers ---------- */
function timeAgo(ts) {
  const s = Math.floor((Date.now() - ts) / 1000);
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  const m = Math.floor(s / 60);
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  const d = Math.floor(h / 24);
  if (d < 7) return `${d}d ago`;
  return new Date(ts).toLocaleDateString();
}

function escapeHtml(str) {
  const div = document.createElement('div');
  div.textContent = str;
  return div.innerHTML;
}

function highlight(text, q) {
  const safe = escapeHtml(text);
  if (!q) return safe;
  const escapedQ = q.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  return safe.replace(new RegExp(`(${escapedQ})`, 'gi'), '<mark>$1</mark>');
}

const ICONS = {
  pin: '<svg viewBox="0 0 24 24" fill="none"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6z" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round"/><path d="M12 17v4" stroke="currentColor" stroke-width="1.7" stroke-linecap="round"/></svg>',
  pinFilled: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M9 4h6l-1 6 3 3v2H7v-2l3-3-1-6z"/><path d="M11 16h2v5h-2z"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none"><rect x="8" y="8" width="12" height="12" rx="2.5" stroke="currentColor" stroke-width="1.7"/><path d="M16 8V6a2 2 0 0 0-2-2H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h2" stroke="currentColor" stroke-width="1.7"/></svg>',
  del: '<svg viewBox="0 0 24 24" fill="none"><path d="M5 7h14M9 7V5.5C9 4.7 9.7 4 10.5 4h3c.8 0 1.5.7 1.5 1.5V7M7 7l1 12c0 .8.7 1.5 1.5 1.5h5c.8 0 1.5-.7 1.5-1.5l1-12" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/></svg>'
};

/* ---------- Render ---------- */
function render() {
  const filtered = query
    ? history.filter((i) => i.text.toLowerCase().includes(query.toLowerCase()))
    : history;

  countLabel.textContent = `${history.length} item${history.length === 1 ? '' : 's'}`;
  clearSearchEl.classList.toggle('visible', !!query);

  if (!filtered.length) {
    listEl.innerHTML = '';
    emptyEl.hidden = false;
    const emptyTitle = emptyEl.querySelector('.empty-title');
    const emptyHint = emptyEl.querySelector('.empty-hint');
    if (query) {
      emptyTitle.textContent = 'No matches';
      emptyHint.textContent = `Nothing found for "${query}".`;
    } else {
      emptyTitle.textContent = 'Nothing copied yet';
      emptyHint.textContent = "Copy any text and it'll appear here automatically.";
    }
    return;
  }
  emptyEl.hidden = true;

  listEl.innerHTML = filtered.map(cardHtml).join('');
}

function cardHtml(item) {
  const isCode = item.type === 'code';
  return `
    <div class="card ${item.pinned ? 'pinned' : ''} ${isCode ? 'code-card' : ''}" data-id="${item.id}">
      ${item.pinned ? `<div class="pin-flag">${ICONS.pinFilled}</div>` : ''}
      <div class="card-top">
        <div class="card-meta">
          <span class="badge ${item.type}">${item.type}</span>
          <span class="time">${timeAgo(item.timestamp)}</span>
        </div>
        <div class="card-actions">
          <button class="act-btn pin ${item.pinned ? 'active' : ''}" data-action="pin" title="${item.pinned ? 'Unpin' : 'Pin'}">${item.pinned ? ICONS.pinFilled : ICONS.pin}</button>
          <button class="act-btn copy" data-action="copy" title="Copy">${ICONS.copy}</button>
          <button class="act-btn del" data-action="delete" title="Delete">${ICONS.del}</button>
        </div>
      </div>
      <div class="card-text">${highlight(item.text, query)}</div>
    </div>`;
}

/* ---------- Actions ---------- */
async function copyText(text, cardEl) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('Copied to clipboard!');
    if (cardEl) {
      cardEl.classList.add('copied');
      setTimeout(() => cardEl.classList.remove('copied'), 600);
    }
  } catch (e) {
    showToast('Copy failed');
  }
}

function showToast(msg) {
  toastText.textContent = msg;
  toastEl.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('show'), 1600);
}

async function refresh() {
  history = await getHistory();
  render();
}

/* ---------- Event delegation ---------- */
listEl.addEventListener('click', async (e) => {
  const card = e.target.closest('.card');
  if (!card) return;
  const id = card.dataset.id;
  const item = history.find((i) => i.id === id);
  if (!item) return;

  const actionBtn = e.target.closest('[data-action]');
  const action = actionBtn?.dataset.action;

  if (action === 'delete') {
    e.stopPropagation();
    card.classList.add('removing');
    setTimeout(async () => {
      await deleteItem(id);
      await refresh();
    }, 240);
    return;
  }

  if (action === 'pin') {
    e.stopPropagation();
    await togglePin(id);
    await refresh();
    return;
  }

  // Default click (card body or copy button) => copy
  await copyText(item.text, card);
});

/* ---------- Search ---------- */
searchEl.addEventListener('input', (e) => {
  query = e.target.value.trim();
  render();
});
clearSearchEl.addEventListener('click', () => {
  query = '';
  searchEl.value = '';
  searchEl.focus();
  render();
});

/* ---------- Clear all ---------- */
document.getElementById('clear-btn').addEventListener('click', async () => {
  if (!history.length) return;
  const hasPinned = history.some((i) => i.pinned);
  const msg = hasPinned
    ? 'Clear all unpinned items? Pinned items will be kept.'
    : 'Clear all clipboard history?';
  if (confirm(msg)) {
    await clearAll(true);
    await refresh();
    showToast('History cleared');
  }
});

/* ---------- Manual capture from system clipboard ---------- */
async function readClipboard() {
  // Reading requires the document to be focused; bail quietly otherwise.
  if (!document.hasFocus()) return '';

  // 1) Async Clipboard API (needs clipboardRead permission + focus)
  try {
    const t = await navigator.clipboard.readText();
    if (t) return t;
  } catch (e) {
    console.debug('clipboard.readText skipped:', e && e.message);
  }
  // 2) Fallback: execCommand('paste') into a focused textarea
  try {
    const ta = document.createElement('textarea');
    ta.style.position = 'fixed';
    ta.style.top = '-9999px';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.focus();
    const ok = document.execCommand('paste');
    const val = ta.value;
    ta.remove();
    if (ok && val) return val;
  } catch (e) {
    console.debug('execCommand paste skipped:', e && e.message);
  }
  return '';
}

document.getElementById('capture-btn').addEventListener('click', async () => {
  const text = await readClipboard();
  if (!text || !text.trim()) {
    showToast('Clipboard empty or blocked');
    return;
  }
  const added = await addItem(text);
  await refresh();
  showToast(added ? 'Added from clipboard!' : 'Already at the top');
});

/* ---------- Settings sheet ---------- */
const backdrop = document.getElementById('settings-backdrop');
const autoSwitch = document.getElementById('auto-capture-switch');

async function loadSettings() {
  const settings = await getSettings();
  autoSwitch.setAttribute('aria-checked', String(settings.autoCapture));
}

function openSettings() {
  backdrop.hidden = false;
  backdrop.classList.remove('closing');
}
function closeSettings() {
  backdrop.classList.add('closing');
  setTimeout(() => {
    backdrop.hidden = true;
    backdrop.classList.remove('closing');
  }, 220);
}

document.getElementById('settings-btn').addEventListener('click', openSettings);
document.getElementById('settings-close').addEventListener('click', closeSettings);
backdrop.addEventListener('click', (e) => {
  if (e.target === backdrop) closeSettings();
});
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !backdrop.hidden) closeSettings();
});

autoSwitch.addEventListener('click', async () => {
  const next = autoSwitch.getAttribute('aria-checked') !== 'true';
  autoSwitch.setAttribute('aria-checked', String(next));
  await setSettings({ autoCapture: next });
  showToast(next ? 'Auto-capture on' : 'Auto-capture off');
});

/* ---------- Live updates while popup is open ---------- */
chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes.clipboard_history) {
    history = changes.clipboard_history.newValue || [];
    render();
  }
});

/* ---------- Init ---------- */
initTheme();
loadSettings();
refresh();
searchEl.focus();
