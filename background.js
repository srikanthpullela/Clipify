// Service worker. Capture now happens directly in the content script
// (content.js writes to chrome.storage.local), which is more reliable than
// routing every copy through the service worker. This worker just handles
// install housekeeping.

chrome.runtime.onInstalled.addListener(() => {
  console.log('Clipify installed.');
});
