// Content script: captures copy/cut on any page and writes straight to
// chrome.storage.local. Writing directly (instead of messaging the service
// worker) avoids MV3 service-worker cold-start races that can silently drop
// the first copy after the worker goes idle.

(function () {
  // Guard against double injection (manifest + programmatic injection on install).
  if (window.__clipifyInjected) return;
  window.__clipifyInjected = true;

  const STORAGE_KEY = 'clipboard_history';
  const SETTINGS_KEY = 'ch_settings';
  const MAX_ITEMS = 100;
  const TAG = '[Clipify]';

  console.debug(TAG + ' content script loaded on', location.href);

  function detectType(text) {
    const t = text.trim();
    if (/^https?:\/\/\S+$/i.test(t)) return 'link';
    if (/^[\w.+-]+@[\w-]+\.[\w.-]+$/.test(t)) return 'email';
    if (/[{}();=>]|^\s{2,}\S/m.test(t) && /[;{}()=]/.test(t)) return 'code';
    return 'text';
  }

  function extensionAlive() {
    try {
      return !!(chrome.runtime && chrome.runtime.id);
    } catch (e) {
      return false;
    }
  }

  function getCopiedText(event) {
    // Prefer the actual selection; fall back to the event's clipboard data.
    let text = '';
    try {
      text = (window.getSelection && window.getSelection().toString()) || '';
    } catch (e) { /* ignore */ }
    if (!text && event && event.clipboardData) {
      try { text = event.clipboardData.getData('text/plain') || ''; } catch (e) { /* ignore */ }
    }
    return text.trim();
  }

  async function saveCopiedText(text) {
    if (!extensionAlive()) return;
    const data = await chrome.storage.local.get([STORAGE_KEY, SETTINGS_KEY]);
    const settings = Object.assign({ autoCapture: true }, data[SETTINGS_KEY] || {});
    if (!settings.autoCapture) {
      console.debug(TAG + ' auto-capture is OFF, skipping');
      return;
    }

    const history = data[STORAGE_KEY] || [];
    const existing = history.find((i) => i.text === text);
    const filtered = history.filter((i) => i.text !== text);

    filtered.unshift({
      id: existing ? existing.id : (crypto.randomUUID ? crypto.randomUUID() : String(Date.now() + Math.random())),
      text,
      type: detectType(text),
      timestamp: Date.now(),
      pinned: existing ? existing.pinned : false
    });

    // Keep pinned on top, newest first, capped.
    const pinned = filtered.filter((i) => i.pinned);
    const unpinned = filtered.filter((i) => !i.pinned).slice(0, MAX_ITEMS - pinned.length);
    const trimmed = filtered.filter((i) => i.pinned || unpinned.includes(i));
    trimmed.sort((a, b) => (a.pinned !== b.pinned ? (a.pinned ? -1 : 1) : b.timestamp - a.timestamp));

    await chrome.storage.local.set({ [STORAGE_KEY]: trimmed });
    console.debug(TAG + ' saved:', text.slice(0, 60));
  }

  function handleCopy(event) {
    // Defer so the selection is finalized.
    setTimeout(() => {
      const text = getCopiedText(event);
      if (!text) {
        console.debug(TAG + ' copy detected but no readable text');
        return;
      }
      saveCopiedText(text).catch((e) => {
        console.debug(TAG + ' save failed:', e && e.message);
      });
    }, 0);
  }

  document.addEventListener('copy', handleCopy, true);
  document.addEventListener('cut', handleCopy, true);
})();
