// Service worker.
// - Maintains an offscreen document that monitors the system clipboard, so
//   auto-capture works everywhere (chrome:// pages, PDFs, other apps, tabs
//   without the content script).
// - Persists clips sent from the offscreen document.
// - Injects the content script into already-open tabs on install/update so
//   in-page copy events are captured immediately without a page reload.

import { addItem, getSettings, SETTINGS_KEY } from './lib/storage.js';

const OFFSCREEN_URL = 'offscreen.html';
const KEEPALIVE_ALARM = 'clipify-offscreen-keepalive';

/* ---------- Offscreen document management ---------- */

let creatingOffscreen = null;

async function hasOffscreenDocument() {
  const contexts = await chrome.runtime.getContexts({
    contextTypes: ['OFFSCREEN_DOCUMENT'],
    documentUrls: [chrome.runtime.getURL(OFFSCREEN_URL)]
  });
  return contexts.length > 0;
}

async function ensureOffscreenDocument() {
  if (await hasOffscreenDocument()) return;
  if (creatingOffscreen) {
    await creatingOffscreen;
    return;
  }
  creatingOffscreen = chrome.offscreen
    .createDocument({
      url: OFFSCREEN_URL,
      reasons: ['CLIPBOARD'],
      justification: 'Monitor the clipboard to auto-capture copied text into local history.'
    })
    .catch((e) => {
      // "Only a single offscreen document" race — safe to ignore.
      if (!String(e && e.message).includes('single offscreen')) throw e;
    })
    .finally(() => {
      creatingOffscreen = null;
    });
  await creatingOffscreen;
}

async function syncPollingState() {
  const settings = await getSettings();
  if (settings.autoCapture) {
    await ensureOffscreenDocument();
    chrome.runtime.sendMessage({ type: 'clipify-set-polling', enabled: true }).catch(() => {});
  } else {
    chrome.runtime.sendMessage({ type: 'clipify-set-polling', enabled: false }).catch(() => {});
    if (await hasOffscreenDocument()) {
      await chrome.offscreen.closeDocument().catch(() => {});
    }
  }
}

/* ---------- Content script injection into existing tabs ---------- */

async function injectIntoExistingTabs() {
  let tabs = [];
  try {
    tabs = await chrome.tabs.query({ url: ['http://*/*', 'https://*/*', 'file://*/*'] });
  } catch (e) {
    return;
  }
  for (const tab of tabs) {
    if (!tab.id) continue;
    chrome.scripting
      .executeScript({
        target: { tabId: tab.id, allFrames: true },
        files: ['content.js']
      })
      .catch(() => {
        /* restricted page (web store, chrome://) — offscreen monitor covers it */
      });
  }
}

/* ---------- Messages from offscreen document / content scripts ---------- */

chrome.runtime.onMessage.addListener((msg, _sender, sendResponse) => {
  if (!msg || typeof msg !== 'object') return;

  if (msg.type === 'clipify-new-clip' && typeof msg.text === 'string') {
    (async () => {
      const settings = await getSettings();
      if (settings.autoCapture && msg.text.trim()) {
        await addItem(msg.text);
      }
      sendResponse({ ok: true });
    })();
    return true; // async response
  }

  if (msg.type === 'clipify-offscreen-ready') {
    (async () => {
      const settings = await getSettings();
      chrome.runtime
        .sendMessage({ type: 'clipify-set-polling', enabled: !!settings.autoCapture })
        .catch(() => {});
      sendResponse({ ok: true });
    })();
    return true;
  }
});

/* ---------- React to the auto-capture setting ---------- */

chrome.storage.onChanged.addListener((changes, area) => {
  if (area === 'local' && changes[SETTINGS_KEY]) {
    syncPollingState();
  }
});

/* ---------- Lifecycle ---------- */

chrome.runtime.onInstalled.addListener(() => {
  injectIntoExistingTabs();
  syncPollingState();
  chrome.alarms.create(KEEPALIVE_ALARM, { periodInMinutes: 0.5 });
});

chrome.runtime.onStartup.addListener(() => {
  syncPollingState();
  chrome.alarms.create(KEEPALIVE_ALARM, { periodInMinutes: 0.5 });
});

// Periodically re-assert the offscreen document in case the browser closed it.
chrome.alarms.onAlarm.addListener((alarm) => {
  if (alarm.name === KEEPALIVE_ALARM) {
    syncPollingState();
  }
});

// Also run on service-worker wake-up (covers updates without reinstall).
syncPollingState();
