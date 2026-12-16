// Gr4vy: settings, weekly history and the picker rules, kept in chrome.storage.local.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { store, normName, weekStartKey, todayKey, dayKey, THEMES, THEME_ORDER, DEFAULT_DAY_THEME } = G;

  function defaultSettings() {
    const extras = {};
    for (const id of THEME_ORDER) {
      extras[id] = {};
      for (const x of THEMES[id].extras) extras[id][x.id] = x.on;
    }
    return {
      dayTheme: { ...DEFAULT_DAY_THEME },
      hiddenBuiltins: {},  // { mon: ['zerog'] }
      selectedTrack: {},   // { mon: 'orbit88' | 'custom:<id>' }
      extras,
      muted: false,
      volume: 0.8,
      autoplay: true,      // start music when the show starts
      shareToCall: true,   // mix picker music and effects into the mic so the call hears them
      buttonPos: null,     // { right, bottom } in px
    };
  }

  async function loadSettings() {
    const saved = await store.get('settings', {});
    const def = defaultSettings();
    const s = { ...def, ...saved };
    s.dayTheme = { ...def.dayTheme, ...(saved.dayTheme || {}) };
    s.extras = { ...def.extras };
    for (const id of THEME_ORDER) s.extras[id] = { ...def.extras[id], ...((saved.extras || {})[id] || {}) };
    s.hiddenBuiltins = { ...(saved.hiddenBuiltins || {}) };
    s.selectedTrack = { ...(saved.selectedTrack || {}) };
    return s;
  }
  async function saveSettings(s) { await store.set('settings', s); }

  async function loadHistory() {
    const h = await store.get('history', null);
    const week = weekStartKey();
    if (!h || h.weekStart !== week) {
      const fresh = { weekStart: week, presented: {} };
      await store.set('history', fresh);
      return fresh;
    }
    return h;
  }
  async function saveHistory(h) { await store.set('history', h); }
  async function resetHistory() { await store.set('history', { weekStart: weekStartKey(), presented: {} }); await store.remove('lastPick'); }

  async function loadSkips() {
    const s = await store.get('skips', null);
    if (!s || s.date !== todayKey()) return { date: todayKey(), names: [] };
    return s;
  }
  async function saveSkips(s) { await store.set('skips', s); }

  async function loadRoster() {
    return { mode: 'auto', manual: [], added: [], removed: [], ...(await store.get('roster', {})) };
  }
  async function saveRoster(r) { await store.set('roster', r); }

  // Build the lineup from detected names plus the manual fallback.
  function lineupNames(detected, roster) {
    const out = [];
    const seen = new Set();
    const push = (n) => {
      const k = normName(n);
      if (!k || seen.has(k) || roster.removed.includes(k)) return;
      seen.add(k); out.push(String(n).trim());
    };
    if (roster.mode === 'manual') roster.manual.forEach(push);
    else { detected.forEach(push); roster.added.forEach(push); }
    return out;
  }

  // Who is in today's draw. Returns { pool, refilled }.
  function computePool(names, history, skips) {
    const skipped = new Set(skips.names);
    const here = names.filter((n) => !skipped.has(normName(n)));
    const pool = here.filter((n) => !history.presented[normName(n)]);
    return { pool, here };
  }

  async function recordPick(name) {
    const h = await loadHistory();
    const k = normName(name);
    await store.set('lastPick', { date: todayKey(), key: k, prev: h.presented[k] || null });
    h.presented[k] = { name, day: dayKey(), date: todayKey() };
    await saveHistory(h);
    return h;
  }
  // Undo today's last pick (used by Pick again, or when the picked person gets skipped).
  async function undoLastPick() {
    const last = await store.get('lastPick', null);
    if (!last || last.date !== todayKey()) return false;
    const h = await loadHistory();
    if (last.prev) h.presented[last.key] = last.prev; else delete h.presented[last.key];
    await saveHistory(h);
    await store.remove('lastPick');
    return true;
  }
  async function lastPickToday() {
    const last = await store.get('lastPick', null);
    return last && last.date === todayKey() ? last.key : null;
  }

  // Custom (uploaded) tracks. Metadata in 'customTracks', audio in 'trackdata:<id>' as a data URL.
  async function loadCustomTracks() { return store.get('customTracks', []); }
  async function saveCustomTracks(list) { await store.set('customTracks', list); }
  async function loadTrackData(id) { return store.get('trackdata:' + id, null); }

  // The soundtrack list for a weekday and theme.
  function trackList(settings, customTracks, day, themeId) {
    const hidden = settings.hiddenBuiltins[day] || [];
    const builtins = THEMES[themeId].tracks
      .filter((t) => !hidden.includes(t.id))
      .map((t) => ({ ...t, key: t.id, builtin: true }));
    const custom = customTracks.filter((t) => t.day === day)
      .map((t) => ({
        id: t.id, key: 'custom:' + t.id, name: t.name, duration: t.duration, builtin: false,
        desc: t.credit ? [t.credit.creator && 'by ' + t.credit.creator, t.credit.licenseName].filter(Boolean).join(' · ') : 'Your upload',
      }));
    return [...builtins, ...custom];
  }

  Object.assign(G, {
    defaultSettings, loadSettings, saveSettings, loadHistory, saveHistory, resetHistory,
    loadSkips, saveSkips, loadRoster, saveRoster, lineupNames, computePool,
    recordPick, undoLastPick, lastPickToday, loadCustomTracks, saveCustomTracks, loadTrackData, trackList,
  });
})();
