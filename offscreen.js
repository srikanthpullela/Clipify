// Offscreen document: polls the system clipboard so copies are captured no
// matter where they happen (chrome:// pages, PDFs, the Web Store, other apps,
// or tabs where the content script isn't running). Offscreen documents can't
// use chrome.storage, so new clips are sent to the service worker to persist.

const POLL_MS = 1000;
const ta = document.getElementById('paste-target');

let lastText = null; // null = not seeded yet
let timer = null;

function readClipboardText() {
  // navigator.clipboard.readText() requires focus, which offscreen documents
  // never have — execCommand('paste') is the documented pattern here.
  ta.value = '';
  ta.focus();
  try {
    document.execCommand('paste');
  } catch (e) {
    return '';
  }
  return ta.value;
}

function poll() {
  const text = readClipboardText();

  if (lastText === null) {
    // First read after startup: seed without saving so stale clipboard
    // contents from before the browser launched aren't re-added.
    lastText = text;
    return;
  }
  if (!text || text === lastText) return;

  lastText = text;
  chrome.runtime.sendMessage({ type: 'clipify-new-clip', text }).catch(() => {
    /* service worker restarting; next change will retry */
  });
}

function setPolling(enabled) {
  if (enabled && !timer) {
    timer = setInterval(poll, POLL_MS);
    poll();
  } else if (!enabled && timer) {
    clearInterval(timer);
    timer = null;
    lastText = null;
  }
}

chrome.runtime.onMessage.addListener((msg) => {
  if (msg && msg.type === 'clipify-set-polling') {
    setPolling(!!msg.enabled);
  }
});

// Ask the service worker for the current auto-capture setting on startup.
chrome.runtime.sendMessage({ type: 'clipify-offscreen-ready' }).catch(() => {});
