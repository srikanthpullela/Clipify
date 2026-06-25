// Storage helpers for clipboard history.
// History is persisted in chrome.storage.local so it survives browser restarts.

const STORAGE_KEY = 'clipboard_history';
const SETTINGS_KEY = 'ch_settings';
const MAX_ITEMS = 100;

const DEFAULT_SETTINGS = { autoCapture: true };

async function getSettings() {
  const result = await chrome.storage.local.get(SETTINGS_KEY);
  return { ...DEFAULT_SETTINGS, ...(result[SETTINGS_KEY] || {}) };
}

async function setSettings(patch) {
  const next = { ...(await getSettings()), ...patch };
  await chrome.storage.local.set({ [SETTINGS_KEY]: next });
  return next;
}

function detectType(text) {
  const trimmed = text.trim();
  if (/^https?:\/\/\S+$/i.test(trimmed)) return 'link';
  if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(trimmed)) return 'email';
  // crude code heuristic: common code symbols / multiple lines with indentation
  if (/[{}();=>]|^\s{2,}\S/m.test(trimmed) && /[;{}()=]/.test(trimmed)) return 'code';
  return 'text';
}

async function getHistory() {
  const result = await chrome.storage.local.get(STORAGE_KEY);
  return result[STORAGE_KEY] || [];
}

async function saveHistory(items) {
  await chrome.storage.local.set({ [STORAGE_KEY]: items });
}

async function addItem(text) {
  if (!text || !text.trim()) return null;
  const history = await getHistory();

  // Preserve the pinned state if this exact text already exists.
  const existing = history.find((item) => item.text === text);

  // Remove any existing duplicate so the freshest copy floats to the top
  // with an updated timestamp (every copy "registers").
  const filtered = history.filter((item) => item.text !== text);

  const newItem = {
    id: existing ? existing.id : crypto.randomUUID(),
    text,
    type: detectType(text),
    timestamp: Date.now(),
    pinned: existing ? existing.pinned : false
  };

  filtered.unshift(newItem);

  // Enforce cap while always keeping pinned items
  const pinned = filtered.filter((i) => i.pinned);
  const unpinned = filtered.filter((i) => !i.pinned).slice(0, MAX_ITEMS - pinned.length);
  const trimmed = [...filtered.filter((i) => i.pinned || unpinned.includes(i))];

  // Keep pinned items on top, newest first within each group
  trimmed.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.timestamp - a.timestamp;
  });

  await saveHistory(trimmed);
  return newItem;
}

async function deleteItem(id) {
  const history = await getHistory();
  await saveHistory(history.filter((item) => item.id !== id));
}

async function togglePin(id) {
  const history = await getHistory();
  const item = history.find((i) => i.id === id);
  if (item) item.pinned = !item.pinned;
  // Re-sort: pinned first (by pin time preserved via stable order), then by timestamp
  history.sort((a, b) => {
    if (a.pinned !== b.pinned) return a.pinned ? -1 : 1;
    return b.timestamp - a.timestamp;
  });
  await saveHistory(history);
}

async function clearAll(keepPinned = true) {
  const history = await getHistory();
  await saveHistory(keepPinned ? history.filter((i) => i.pinned) : []);
}

export {
  STORAGE_KEY,
  SETTINGS_KEY,
  getSettings,
  setSettings,
  getHistory,
  saveHistory,
  addItem,
  deleteItem,
  togglePin,
  clearAll,
  detectType
};
