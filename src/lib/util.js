// Gr4vy: shared helpers (dates, storage, colors, fonts).
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});

  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const DAY_SHORT = { sun: 'Sun', mon: 'Mon', tue: 'Tue', wed: 'Wed', thu: 'Thu', fri: 'Fri', sat: 'Sat' };
  const DAY_LONG = { sun: 'Sunday', mon: 'Monday', tue: 'Tuesday', wed: 'Wednesday', thu: 'Thursday', fri: 'Friday', sat: 'Saturday' };
  const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];

  function pad(n) { return String(n).padStart(2, '0'); }
  function isoDate(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function todayKey(now = new Date()) { return isoDate(now); }
  function dayKey(now = new Date()) { return DAY_KEYS[now.getDay()]; }
  // Monday of the current week (local time), as YYYY-MM-DD.
  function weekStartKey(now = new Date()) {
    const d = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const offset = (d.getDay() + 6) % 7; // Mon=0 … Sun=6
    d.setDate(d.getDate() - offset);
    return isoDate(d);
  }

  // People colors from the design.
  const PERSON_COLORS = ['#8ab4f8', '#f28b82', '#81c995', '#fdd663', '#c58af9', '#78d9ec', '#fcad70', '#ff8bcb'];
  function hash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return h >>> 0;
  }
  function personColor(name) { return PERSON_COLORS[hash(normName(name)) % PERSON_COLORS.length]; }
  function normName(name) { return String(name || '').trim().replace(/\s+/g, ' ').toLowerCase(); }
  function initial(name) { const t = String(name || '?').trim(); return (t[0] || '?').toUpperCase(); }
  function firstName(name) { return String(name || '').trim().split(/\s+/)[0] || name; }

  function shuffle(arr) {
    const a = arr.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; }
    return a;
  }
  function pick(arr) { return arr[Math.floor(Math.random() * arr.length)]; }
  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  const ease = {
    inCubic: (t) => t * t * t,
    outCubic: (t) => 1 - Math.pow(1 - t, 3),
    outQuart: (t) => 1 - Math.pow(1 - t, 4),
    outQuint: (t) => 1 - Math.pow(1 - t, 5),
    inOutCubic: (t) => (t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2),
    outBack: (t) => { const c1 = 1.70158, c3 = c1 + 1; return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2); },
    outBounce: (t) => {
      const n1 = 7.5625, d1 = 2.75;
      if (t < 1 / d1) return n1 * t * t;
      if (t < 2 / d1) return n1 * (t -= 1.5 / d1) * t + 0.75;
      if (t < 2.5 / d1) return n1 * (t -= 2.25 / d1) * t + 0.9375;
      return n1 * (t -= 2.625 / d1) * t + 0.984375;
    },
  };
  function sleep(ms) { return new Promise((r) => setTimeout(r, ms)); }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  }
  function fmtDuration(sec) { sec = Math.round(sec); return Math.floor(sec / 60) + ':' + pad(sec % 60); }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }

  // Animation helper: runs fn(t in 0..1) for ms, resolves when done. Cancellable via token.
  function tween(ms, fn, token) {
    return new Promise((resolve) => {
      const start = performance.now();
      function frame(now) {
        if (token && token.cancelled) return resolve(false);
        const t = Math.min(1, (now - start) / ms);
        fn(t);
        if (t < 1) requestAnimationFrame(frame); else resolve(true);
      }
      requestAnimationFrame(frame);
    });
  }
  function wait(ms, token) {
    return new Promise((resolve) => {
      const id = setTimeout(() => resolve(!(token && token.cancelled)), ms);
      if (token) token.onCancel = () => { clearTimeout(id); resolve(false); };
    });
  }

  // chrome.storage.local wrappers.
  // After the extension is reloaded or updated, an old copy left on a Meet tab loses access to
  // chrome.* APIs. These calls then do nothing instead of throwing "Extension context invalidated".
  function connected() { try { return !!(chrome.runtime && chrome.runtime.id); } catch (e) { return false; } }
  const store = {
    async get(key, fallback) {
      if (!connected()) return fallback;
      const res = await chrome.storage.local.get(key);
      return res[key] === undefined ? fallback : res[key];
    },
    async set(key, value) { if (connected()) await chrome.storage.local.set({ [key]: value }); },
    async remove(key) { if (connected()) await chrome.storage.local.remove(key); },
  };

  // Bundled fonts (SIL Open Font License, from Google Fonts). Loaded with the FontFace API so
  // Meet's content security policy does not get in the way.
  const FONT_FILES = [
    ['Inter', 'Inter.woff2', 'latin'], ['Inter', 'Inter-ext.woff2', 'ext'],
    ['Space Grotesk', 'SpaceGrotesk.woff2', 'latin'], ['Space Grotesk', 'SpaceGrotesk-ext.woff2', 'ext'],
    ['Orbitron', 'Orbitron.woff2', 'latin'],
    ['Rye', 'Rye.woff2', 'latin'], ['Rye', 'Rye-ext.woff2', 'ext'],
    ['Press Start 2P', 'PressStart2P.woff2', 'latin'], ['Press Start 2P', 'PressStart2P-ext.woff2', 'ext'],
    ['Limelight', 'Limelight.woff2', 'latin'], ['Limelight', 'Limelight-ext.woff2', 'ext'],
    ['Monoton', 'Monoton.woff2', 'latin'], ['Monoton', 'Monoton-ext.woff2', 'ext'],
  ];
  const RANGES = {
    latin: 'U+0000-00FF, U+0131, U+0152-0153, U+02BB-02BC, U+02C6, U+02DA, U+02DC, U+0304, U+0308, U+0329, U+2000-206F, U+20AC, U+2122, U+2191, U+2193, U+2212, U+2215, U+FEFF, U+FFFD',
    ext: 'U+0100-02BA, U+02BD-02C5, U+02C7-02CC, U+02CE-02D7, U+02DD-02FF, U+0304, U+0308, U+0329, U+1D00-1DBF, U+1E00-1E9F, U+1EF2-1EFF, U+2020, U+20A0-20AB, U+20AD-20C4, U+2113, U+2C60-2C7F, U+A720-A7FF',
  };
  // Characters only the "ext" subsets cover (accented Latin beyond Latin-1, and so on).
  const NEEDS_EXT = /[Ā-˿ᴀ-ᶿḀ-ỿ₠-⃄ℓⱠ-Ɀ꜠-ꟿ]/;
  // The picker UI always uses Inter and Space Grotesk; each show adds its own display font.
  const UI_FAMILIES = ['Inter', 'Space Grotesk'];
  const fontLoads = new Map(); // file -> Promise
  function loadFontFile(family, file, range) {
    if (!fontLoads.has(file)) {
      fontLoads.set(file, (async () => {
        try {
          const res = await fetch(chrome.runtime.getURL('assets/fonts/' + file));
          const buf = await res.arrayBuffer();
          const face = new FontFace(family, buf, { weight: '100 900', unicodeRange: RANGES[range], display: 'swap' });
          await face.load();
          document.fonts.add(face);
        } catch (e) { /* fall back to system fonts */ }
      })());
    }
    return fontLoads.get(file);
  }
  // Loads only what is needed: the given families (plus the UI fonts), and their "ext" subsets
  // only when `text` (for example the lineup names) has characters outside basic Latin.
  // Each file is fetched at most once per page.
  function loadFonts(families = [], text = '', withUi = true) {
    const want = new Set([...(withUi ? UI_FAMILIES : []), ...families]);
    const ext = NEEDS_EXT.test(text);
    return Promise.all(FONT_FILES
      .filter(([family, , range]) => want.has(family) && (range === 'latin' || ext))
      .map(([family, file, range]) => loadFontFile(family, file, range)));
  }
  // First family named in a CSS font-family list: "Orbitron, 'Space Grotesk', sans-serif" -> Orbitron.
  function primaryFamily(css) { return String(css || '').split(',')[0].replace(/["']/g, '').trim(); }

  Object.assign(G, {
    DAY_KEYS, DAY_SHORT, DAY_LONG, WEEKDAYS, PERSON_COLORS,
    isoDate, todayKey, dayKey, weekStartKey, personColor, normName, initial, firstName,
    shuffle, pick, clamp, lerp, ease, sleep, esc, fmtDuration, uid, tween, wait, store, loadFonts, primaryFamily, hash,
  });
})();
