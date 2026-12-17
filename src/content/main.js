// Gr4vy: boot on meet.google.com. Shows the G button while you're in a meeting.
(function () {
  const G = globalThis.Gravy;

  // An earlier copy is still on the page (the extension was reloaded or updated): retire it
  // and start fresh, so the page always runs the newest code.
  const prev = window.__gravyBoot;
  if (prev) prev.teardown();
  document.querySelectorAll('#gravy-picker-root').forEach((n) => n.remove());

  const MEETING_PATH = /^\/[a-z]{3}-[a-z]{4}-[a-z]{3}(\/|$)/i;
  let picker = null;
  let timer = null;
  let retired = false;

  function alive() {
    try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; }
  }

  function teardown() {
    retired = true;
    clearInterval(timer);
    document.removeEventListener('visibilitychange', onVisibility);
    if (picker) { try { picker.teardown(); } catch (e) { /* already gone */ } picker = null; }
  }

  async function ensurePicker() {
    if (retired) return null;
    if (picker) return picker;
    picker = new G.Picker();
    await picker.init();
    return picker;
  }

  async function check() {
    if (retired) return;
    if (!alive()) { teardown(); return; }
    const inMeeting = MEETING_PATH.test(location.pathname) || location.pathname.startsWith('/lookup/') || G.meet.isInCall();
    if (inMeeting) {
      const p = await ensurePicker();
      if (p) p.setFabVisible(true);
    } else if (picker) {
      picker.setFabVisible(false);
      picker.close();
    }
  }

  window.__gravyBoot = { alive, teardown };

  // Opened from the toolbar icon.
  chrome.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'gravy:open' && !retired) ensurePicker().then((p) => { if (p) { p.setFabVisible(true); p.open(); } });
  });

  // Poll only while the tab is visible; check right away when it comes back.
  // check() can retire this copy synchronously (the extension was reloaded), so never restart after that.
  function startPolling() { clearInterval(timer); if (!retired) timer = setInterval(check, 2000); }
  function onVisibility() {
    if (retired) return;
    if (document.hidden) clearInterval(timer);
    else { check(); startPolling(); }
  }
  document.addEventListener('visibilitychange', onVisibility);

  check();
  if (!document.hidden) startPolling();
})();
