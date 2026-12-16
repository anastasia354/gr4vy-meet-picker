// Gr4vy: toolbar icon opens the picker on a Meet tab, or the options page anywhere else.
// The picker's own scripts (the entry that isn't Meet's page world).
const CONTENT_FILES = chrome.runtime.getManifest().content_scripts.find((c) => c.world !== 'MAIN').js;

chrome.action.onClicked.addListener(async (tab) => {
  if (tab && tab.url && tab.url.startsWith('https://meet.google.com/')) {
    try { await chrome.tabs.sendMessage(tab.id, { type: 'gravy:open' }); return; } catch (e) { /* content script not ready */ }
  }
  chrome.runtime.openOptionsPage();
});

chrome.runtime.onInstalled.addListener(async (details) => {
  if (details.reason === 'install') chrome.runtime.openOptionsPage();
  // After an install, update or reload, Meet tabs that were already open still run the old,
  // disconnected copy. Inject the new copy so the G button works without refreshing the tab.
  // (The part that sends sound to the call can't be added late: Meet sets up the call when the
  // tab loads, so the picker asks you to refresh the tab once for that.)
  try {
    const tabs = await chrome.tabs.query({ url: 'https://meet.google.com/*' });
    for (const tab of tabs) {
      chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CONTENT_FILES }).catch(() => {});
    }
  } catch (e) { /* no Meet tabs or no access */ }
});

// Speech for the countdown and commentator, using Chrome's text-to-speech.
chrome.runtime.onMessage.addListener((msg, sender, sendResponse) => {
  if (!msg) return;
  if (msg.type === 'gravy:speak') {
    // Answer only once speech has really started (or failed), so the picker can fall back to the
    // page's voice when Chrome's text-to-speech can't speak.
    let answered = false;
    const answer = (ok, error) => {
      if (answered) return;
      answered = true;
      if (!ok) chrome.storage.local.set({ speechError: `${new Date().toLocaleString()}: ${error || 'no speech'}` });
      sendResponse({ ok, error });
    };
    try {
      chrome.tts.speak(String(msg.text || ''), {
        rate: msg.rate || 1, pitch: msg.pitch || 1, volume: msg.volume == null ? 1 : msg.volume, enqueue: false,
        onEvent: (e) => {
          if (e.type === 'start' || e.type === 'word' || e.type === 'end') answer(true);
          else if (e.type === 'error') answer(false, e.errorMessage || 'text-to-speech error');
        },
      }, () => { if (chrome.runtime.lastError) answer(false, chrome.runtime.lastError.message); });
      setTimeout(() => answer(false, 'text-to-speech did not start'), 2000);
    } catch (e) { answer(false, e.message); }
    return true; // answer asynchronously
  }
  if (msg.type === 'gravy:findMusic') {
    chrome.tabs.create({ url: chrome.runtime.getURL('options/options.html#find-music') });
    return;
  }
  if (msg.type === 'gravy:stopSpeech') {
    try { chrome.tts.stop(); } catch (e) { /* ignore */ }
  }
});
