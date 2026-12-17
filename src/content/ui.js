// Gr4vy: the picker overlay (floating G button, stage, soundtrack, extras, lineup).
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { esc, normName, personColor, DAY_SHORT, DAY_LONG, THEMES, THEME_ORDER } = G;

  const ICONS = {
    play: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>',
    pause: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 1.5h2.5v9H2.5zM7 1.5h2.5v9H7z" fill="currentColor"/></svg>',
    sound: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM16 9a5 5 0 0 1 0 6M19 6a9 9 0 0 1 0 12"/></svg>',
    muted: '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/></svg>',
    close: '<svg width="12" height="12" viewBox="0 0 12 12" aria-hidden="true"><path d="M2 2l8 8M10 2l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg>',
  };

  class Picker {
    constructor() {
      this.audio = new G.AudioEngine();
      this.audio.onSpeechIssue = () => {
        if (this.voiceWarned) return;
        this.voiceWarned = true;
        this.toast("The voice couldn't play. Open Gr4vy's options and press Test voice to see why.");
      };
      this.detected = { names: [], source: 'none' };
      this.state = 'idle'; // idle | running | result
      this.winner = null;
      this.buffers = new Map();
      this.editing = false;
      this.adding = false;
    }

    async init() {
      this.settings = await G.loadSettings();
      this.audio.muted = this.settings.muted;
      this.audio.shareToCall(this.settings.shareToCall !== false);
      this.audio.volume = this.settings.volume;
      this.host = document.createElement('div');
      this.host.id = 'gravy-picker-root';
      this.shadow = this.host.attachShadow({ mode: 'open' });
      const style = document.createElement('style');
      style.textContent = G.CSS;
      this.shadow.appendChild(style);
      this.root = document.createElement('div');
      this.root.className = 'g-root';
      this.shadow.appendChild(this.root);
      this.root.innerHTML = `
        <button class="g-fab" type="button" aria-label="Open presenter picker" title="Who's sharing today?">G</button>
        <div class="g-overlay" hidden role="dialog" aria-modal="true" aria-label="Presenter picker">
          <div class="g-scrim"></div>
          <div class="g-wrap"><div class="g-panel">
            <section class="g-stage">
              <div class="g-head">
                <div><p class="g-eyebrow"></p><h1 class="g-h1"></h1></div>
                <span class="g-chip" aria-live="polite"></span>
              </div>
              <div class="g-scene-host">
                <div class="g-empty" hidden><strong>No one in the draw yet</strong><span>Open Meet's People panel, or add names by hand in the lineup.</span></div>
              </div>
              <div class="g-result" aria-live="polite">
                <div><span class="g-result-label"></span><span class="g-result-title"></span></div>
              </div>
              <div class="g-actions">
                <button class="g-main" type="button"></button>
                <button class="g-ghost g-again" type="button">Pick again</button>
                <button class="g-icon g-mute" type="button"></button>
              </div>
            </section>
            <aside class="g-aside">
              <div class="g-topbar">
                <select class="g-show" aria-label="Change today's show"></select>
                <button class="g-close" type="button" aria-label="Close picker">${ICONS.close}</button>
              </div>
              <div><h2 class="g-h2 g-sound-h"></h2><div class="g-tracks"></div><button class="g-link g-find" type="button">+ Find more music</button><p class="g-note g-callnote"></p></div>
              <div><h2 class="g-h2 g-extras-h"></h2><div class="g-extras"></div></div>
              <div class="g-lineup-wrap">
                <h2 class="g-h2">Today's lineup<span class="g-links">
                  <button class="g-link g-refresh" type="button">Refresh</button>
                  <button class="g-link g-add" type="button">Add</button>
                  <button class="g-link g-edit" type="button">Edit</button>
                </span></h2>
                <div class="g-lineup-body"></div>
                <p class="g-source"></p>
              </div>
            </aside>
            <canvas class="g-fx"></canvas>
            <div class="g-toast" hidden role="status"></div>
          </div></div>
        </div>`;
      const $ = (s) => this.root.querySelector(s);
      this.el = {
        fab: $('.g-fab'), overlay: $('.g-overlay'), wrap: $('.g-wrap'), panel: $('.g-panel'), scrim: $('.g-scrim'),
        eyebrow: $('.g-eyebrow'), h1: $('.g-h1'), chip: $('.g-chip'), sceneHost: $('.g-scene-host'), empty: $('.g-empty'),
        result: $('.g-result'), rLabel: $('.g-result-label'), rTitle: $('.g-result-title'),
        main: $('.g-main'), again: $('.g-again'), mute: $('.g-mute'), show: $('.g-show'), close: $('.g-close'),
        soundH: $('.g-sound-h'), tracks: $('.g-tracks'), find: $('.g-find'), callNote: $('.g-callnote'), extrasH: $('.g-extras-h'), extras: $('.g-extras'),
        lineupBody: $('.g-lineup-body'), source: $('.g-source'), fx: $('.g-fx'), toast: $('.g-toast'),
        refresh: $('.g-refresh'), add: $('.g-add'), edit: $('.g-edit'),
      };
      this.particles = new G.fx.Particles(this.el.fx);
      this.particles.release(); // sized when the picker opens
      this.bind();
      (document.body || document.documentElement).appendChild(this.host);
      this.applyTheme();
      this.placeFab();
      this.audio.onChange(() => this.renderTracks());
      // Only the G button is on screen until the picker opens: fetch just its font, when idle.
      const idle = window.requestIdleCallback || ((fn) => setTimeout(fn, 1500));
      idle(() => G.loadFonts(['Space Grotesk'], '', false));
    }

    // Fonts for the current show, plus extended-Latin subsets if a name in the lineup needs them.
    loadThemeFonts() {
      const names = (this.names || this.detected.names || []).join(' ');
      G.loadFonts([G.primaryFamily(this.theme.font)], names);
    }

    // ---------- Theme ----------
    get day() { return G.dayKey(); }
    // Weekends borrow Friday's tracks and settings.
    get trackDay() { const d = this.day; return d === 'sat' || d === 'sun' ? 'fri' : d; }
    get themeId() {
      const o = this.settings.todayOverride;
      if (o && o.date === G.todayKey() && THEMES[o.theme]) return o.theme;
      return this.settings.dayTheme[this.day] || G.DEFAULT_DAY_THEME[this.day];
    }
    get theme() { return THEMES[this.themeId]; }

    applyTheme() {
      const t = this.theme, c = t.colors, st = this.root.style;
      for (const k in c) st.setProperty('--' + k, c[k]);
      st.setProperty('--font', t.font);
      st.setProperty('--h1Size', t.h1Size + 'px');
      this.el.eyebrow.textContent = `${DAY_LONG[this.day]} · ${t.name}`;
      this.el.h1.textContent = t.headline;
      this.el.soundH.textContent = 'Soundtrack · ' + t.soundtrackLabel;
      this.el.extrasH.textContent = t.extrasLabel;
      this.el.show.innerHTML = THEME_ORDER.map((id) => `<option value="${id}" ${id === this.themeId ? 'selected' : ''}>Show: ${esc(THEMES[id].name)}</option>`).join('');
      this.el.fab.title = `Who's sharing today? (${t.name})`;
    }

    // ---------- Events ----------
    bind() {
      const e = this.el;
      this.bindFabDrag();
      e.close.addEventListener('click', () => this.close());
      e.find.addEventListener('click', () => { try { chrome.runtime.sendMessage({ type: 'gravy:findMusic' }).catch(() => {}); } catch (err) { /* reloaded */ } });
      e.scrim.addEventListener('click', () => { if (this.state !== 'running') this.close(); });
      e.main.addEventListener('click', () => (this.state === 'result' ? this.close() : this.go()));
      e.again.addEventListener('click', () => this.pickAgain());
      e.mute.addEventListener('click', () => this.toggleMute());
      e.show.addEventListener('change', async () => {
        this.settings.todayOverride = { date: G.todayKey(), theme: e.show.value };
        await G.saveSettings(this.settings);
        this.audio.stop();
        // A finished pick stays recorded; the new show starts fresh.
        if (this.state === 'result') { this.state = 'idle'; this.winner = null; }
        this.particles.clear();
        this.applyTheme(); this.mountScene(); await this.renderAll();
      });
      e.refresh.addEventListener('click', async () => {
        const ok = await G.meet.openPeoplePanel();
        this.readNames();
        await this.renderAll();
        this.toast(ok ? 'Names refreshed from the People panel.' : (this.detected.names.length ? 'Read names from the video tiles. Open People to see everyone.' : "Couldn't find names in Meet. Add them by hand."));
      });
      e.add.addEventListener('click', () => { this.adding = !this.adding; this.editing = false; this.renderLineup(); });
      e.edit.addEventListener('click', () => { this.editing = !this.editing; this.adding = false; this.renderLineup(); });
      this.keyHandler = (ev) => { if (ev.key === 'Escape' && !e.overlay.hidden && this.state !== 'running') { ev.stopPropagation(); this.close(); } };
      window.addEventListener('keydown', this.keyHandler, true);
      window.addEventListener('resize', () => this.fit());
      chrome.storage.onChanged.addListener((changes) => {
        if (changes.settings && !this.savingSelf) {
          G.loadSettings().then((s) => { this.settings = s; this.audio.setMuted(s.muted); this.audio.shareToCall(s.shareToCall !== false); this.renderCallNote(); this.applyTheme(); if (!e.overlay.hidden && this.state === 'idle') { this.mountScene(); this.renderAll(); } });
        }
        if ((changes.history || changes.customTracks) && !e.overlay.hidden && this.state !== 'running') this.renderAll();
      });
      // Keep typing inside the overlay from triggering Meet's keyboard shortcuts.
      for (const ev of ['keydown', 'keyup', 'keypress']) this.root.addEventListener(ev, (x) => { if (x.key !== 'Escape') x.stopPropagation(); });
    }

    bindFabDrag() {
      const fab = this.el.fab;
      let start = null, moved = false;
      fab.addEventListener('pointerdown', (ev) => {
        start = { x: ev.clientX, y: ev.clientY, r: parseFloat(fab.style.right), b: parseFloat(fab.style.bottom) };
        moved = false; fab.setPointerCapture(ev.pointerId);
      });
      fab.addEventListener('pointermove', (ev) => {
        if (!start) return;
        const dx = ev.clientX - start.x, dy = ev.clientY - start.y;
        if (!moved && Math.hypot(dx, dy) < 5) return;
        moved = true;
        fab.style.right = G.clamp(start.r - dx, 4, innerWidth - 52) + 'px';
        fab.style.bottom = G.clamp(start.b - dy, 4, innerHeight - 52) + 'px';
      });
      fab.addEventListener('pointerup', async () => {
        if (!start) return;
        start = null;
        if (moved) {
          this.settings.buttonPos = { right: parseFloat(fab.style.right), bottom: parseFloat(fab.style.bottom) };
          await this.save();
        } else this.open();
      });
      fab.addEventListener('click', (ev) => { if (ev.detail === 0) this.open(); });
    }
    placeFab() {
      const p = this.settings.buttonPos || { right: 24, bottom: 96 };
      this.el.fab.style.right = G.clamp(p.right, 4, Math.max(4, innerWidth - 52)) + 'px';
      this.el.fab.style.bottom = G.clamp(p.bottom, 4, Math.max(4, innerHeight - 52)) + 'px';
    }
    setFabVisible(v) { this.el.fab.hidden = !v; }

    async save() { this.savingSelf = true; await G.saveSettings(this.settings); setTimeout(() => (this.savingSelf = false), 50); }

    fit() {
      const s = Math.min(1, (innerWidth - 32) / 980, (innerHeight - 32) / 640);
      this.el.wrap.style.setProperty('--scale', s);
      this.el.wrap.style.transform = `scale(${s})`;
    }

    // ---------- Open / close ----------
    async open() {
      if (!this.el.overlay.hidden) return;
      this.settings = await G.loadSettings();
      this.applyTheme();
      this.fit();
      this.particles.resize(980, 640);
      this.el.overlay.hidden = false;
      this.state = 'idle'; this.winner = null;
      this.readNames();
      // If only tiles are visible, try the People panel quietly for the full list.
      if (this.detected.source !== 'panel' && (await G.loadRoster()).mode === 'auto') {
        G.meet.openPeoplePanel().then((ok) => { if (ok && this.state === 'idle') { this.readNames(); this.renderAll(); } });
      }
      this.mountScene();
      await this.renderAll();
      this.el.main.focus();
      this.refreshTimer = setInterval(() => {
        if (this.state !== 'idle' || this.editing || this.adding) return;
        const before = JSON.stringify(this.detected.names);
        this.readNames();
        if (JSON.stringify(this.detected.names) !== before) this.renderAll();
      }, 4000);
    }
    close() {
      this.el.overlay.hidden = true;
      clearInterval(this.refreshTimer);
      this.audio.stop(0.6);
      this.audio.stopSpeech();
      if (this.scene) { this.scene.destroy(); this.scene = null; }
      this.particles.release();
      this.state = 'idle';
      this.editing = this.adding = false;
    }

    // Removes everything from the page (used when the extension is reloaded or updated).
    teardown() {
      this.close();
      if (this._callObs) { this._callObs.disconnect(); this._callObs = null; }
      window.removeEventListener('keydown', this.keyHandler, true);
      if (this.host) this.host.remove();
    }

    readNames() { this.detected = G.meet.readParticipants(); }

    mountScene() {
      if (this.scene) this.scene.destroy();
      const Scene = G.SCENES[this.themeId];
      const host = this.el.sceneHost;
      const self = this;
      this.scene = new Scene(host, {
        audio: this.audio,
        particles: this.particles,
        extras: () => self.settings.extras[self.themeId] || {},
        toPanel: (x, y) => {
          let ox = 0, oy = 0, n = host;
          while (n && n !== self.el.panel) { ox += n.offsetLeft; oy += n.offsetTop; n = n.offsetParent; }
          return { x: ox + x, y: oy + y };
        },
      });
      host.appendChild(this.el.empty);
    }

    // ---------- Data ----------
    async load() {
      const [history, skips, roster, custom, lastKey] = await Promise.all([G.loadHistory(), G.loadSkips(), G.loadRoster(), G.loadCustomTracks(), G.lastPickToday()]);
      this.history = history; this.skips = skips; this.roster = roster; this.custom = custom; this.lastKey = lastKey;
      this.names = G.lineupNames(this.detected.names, roster);
      let { pool, here } = G.computePool(this.names, history, skips);
      // Everyone on the call has gone this week: refill the pool.
      if (!pool.length && here.length && this.state === 'idle') {
        for (const n of here) delete history.presented[normName(n)];
        await G.saveHistory(history);
        pool = here.slice();
        this.toast('Everyone has presented this week, so the pool refilled.');
      }
      this.pool = pool;
    }

    async renderAll() {
      await this.load();
      // Every lineup or show change comes through here; files already loaded aren't fetched again.
      this.loadThemeFonts();
      if (this.state === 'idle') this.scene.setPool(this.pool);
      this.renderStage();
      this.renderTracks();
      this.renderExtras();
      this.renderLineup();
    }

    renderStage() {
      const t = this.theme, e = this.el;
      e.chip.textContent = `${this.pool.length} in the draw`;
      e.empty.hidden = this.pool.length > 0 || this.state !== 'idle';
      e.result.classList.toggle('is-win', this.state === 'result');
      if (this.state === 'result') {
        e.rLabel.textContent = t.resultLabel;
        e.rTitle.textContent = `${this.winner} shares their screen`;
        e.rTitle.classList.toggle('is-long', e.rTitle.textContent.length > 30);
        e.rTitle.title = e.rTitle.textContent;
        e.main.textContent = 'Done';
      } else if (this.state === 'running') {
        e.rLabel.textContent = 'Picking…';
        e.rTitle.textContent = 'Fingers crossed';
        e.rTitle.classList.remove('is-long');
        e.main.textContent = t.action;
      } else {
        e.rLabel.textContent = "Today's draw";
        e.rTitle.textContent = this.pool.length ? 'Who shares their screen?' : 'Add names to start';
        e.rTitle.classList.remove('is-long');
        e.main.textContent = t.action;
      }
      e.main.disabled = this.state === 'running' || (this.state === 'idle' && !this.pool.length);
      e.again.disabled = this.state !== 'result';
      e.mute.innerHTML = this.audio.muted ? ICONS.muted : ICONS.sound;
      e.mute.setAttribute('aria-label', this.audio.muted ? 'Unmute' : 'Mute music');
      e.mute.setAttribute('aria-pressed', String(this.audio.muted));
      e.show.disabled = this.state === 'running';
    }

    // ---------- Soundtrack ----------
    get tracks() { return G.trackList(this.settings, this.custom || [], this.trackDay, this.themeId); }
    get selectedKey() {
      const list = this.tracks;
      const k = this.settings.selectedTrack[this.trackDay];
      return list.find((t) => t.key === k) ? k : (list[0] && list[0].key);
    }

    renderTracks() {
      this.renderCallNote();
      if (!this.custom) return;
      const sel = this.selectedKey, playing = this.audio.playingKey;
      this.el.tracks.innerHTML = this.tracks.map((t) => {
        const dur = t.builtin ? G.fmtDuration(G.trackDuration(t.id)) : (t.duration ? G.fmtDuration(t.duration) : '');
        const isPlaying = playing === t.key;
        return `<button class="g-track" type="button" data-key="${esc(t.key)}" aria-pressed="${t.key === sel}">
          <span class="g-play" data-play="1" aria-label="${isPlaying ? 'Pause' : 'Play'} ${esc(t.name)}">${isPlaying ? ICONS.pause : ICONS.play}</span>
          <span class="g-track-text"><span class="g-track-name">${esc(t.name)}</span><span class="g-track-desc">${esc(t.desc)}</span></span>
          <span class="g-track-dur">${isPlaying ? '<span class="g-eq"><i></i><i></i><i></i></span>' : dur}</span></button>`;
      }).join('') || `<p class="g-note">No tracks for today. Add some in the options page.</p>`;
      this.el.tracks.querySelectorAll('.g-track').forEach((b) => b.addEventListener('click', (ev) => {
        const key = b.dataset.key;
        const onPlay = !!ev.target.closest('[data-play]');
        this.selectTrack(key, onPlay);
      }));
    }

    // Tells you whether the call can hear the picker.
    renderCallNote() {
      if (!this.el || !this.el.callNote) return;
      const state = document.documentElement.dataset.gr4vyCallAudio;
      let msg = '';
      // Only speak up when something needs doing.
      if (this.settings.shareToCall !== false) {
        if (state === 'waiting') msg = 'Click the Meet page once so the call can hear the music.';
        else if (state === 'error') msg = 'The call can\'t hear the music. Turn your mic off and on.';
        else if (!state) msg = 'Refresh this Meet tab so the call can hear the music.';
      }
      if (!this._callObs) {
        this._callObs = new MutationObserver(() => this.renderCallNote());
        this._callObs.observe(document.documentElement, { attributes: true, attributeFilter: ['data-gr4vy-call-audio'] });
      }
      this.el.callNote.textContent = msg;
    }

    async selectTrack(key, toggle) {
      const wasPlaying = this.audio.playingKey;
      this.settings.selectedTrack[this.trackDay] = key;
      await this.save();
      if (toggle && wasPlaying === key) this.audio.stop();
      else if (toggle || wasPlaying) await this.playTrack(key);
      this.renderTracks();
    }

    async playTrack(key) {
      key = key || this.selectedKey;
      if (!key) return;
      if (key.startsWith('custom:')) {
        const id = key.slice(7);
        let buf = this.buffers.get(id);
        if (!buf) {
          const data = await G.loadTrackData(id);
          if (!data) { this.toast("That track's audio is missing. Upload it again in options."); return; }
          try { buf = await this.audio.decodeDataUrl(data); } catch (e) { this.toast("Couldn't play that file."); return; }
          // A decoded upload can take tens of MB, so keep only the latest one.
          this.buffers.clear();
          this.buffers.set(id, buf);
        }
        this.audio.play(key, { buffer: buf });
      } else {
        this.audio.play(key, G.TRACKS[key]);
      }
    }

    // ---------- Extras ----------
    renderExtras() {
      const on = this.settings.extras[this.themeId];
      this.el.extras.innerHTML = this.theme.extras.map((x) =>
        `<button class="g-extra" type="button" data-id="${x.id}" aria-pressed="${!!on[x.id]}"><span class="g-dot"></span>${esc(x.label)}</button>`).join('');
      this.el.extras.querySelectorAll('.g-extra').forEach((b) => b.addEventListener('click', async () => {
        on[b.dataset.id] = !on[b.dataset.id];
        b.setAttribute('aria-pressed', String(on[b.dataset.id]));
        if (on[b.dataset.id]) this.previewExtra(b.dataset.id);
        await this.save();
      }));
    }

    // Plays a short sample of an extra's sound. Visual-only extras stay silent.
    previewExtra(id) {
      if (this.state === 'running') return;
      const a = this.audio;
      const seq = (name, n, gap, opts) => { for (let i = 0; i < n; i++) setTimeout(() => a.sfx(name, opts), i * gap); };
      a.ensure();
      switch (id) {
        case 'voice': a.speak('3, 2, 1, liftoff!', { rate: 1.1, pitch: 0.9 }); break;
        case 'bell': a.sfx('bell'); break;
        case 'commentator': a.speak("And they're off!", { rate: 1.15 }); break;
        case 'hooves': seq('hoof', 6, 110, { v: 0.7 }); break;
        case 'photo': a.sfx('flash'); break;
        case 'wobble': a.sfx('slip'); break;
        case 'chime': a.sfx('chime'); setTimeout(() => a.sfx('chipfanfare'), 350); break;
        case 'tickets': seq('ticket', 6, 70); break;
        case 'joystick': a.sfx('motor', { dur: 0.6 }); seq('blip', 3, 180, { f: 600 }); break;
        case 'coins': seq('coin', 4, 120); break;
        case 'lever': a.sfx('clunk'); break;
        case 'clicks': seq('tick', 10, 40); break;
        case 'airhorn': a.sfx('airhorn'); break;
        case 'smoke': a.sfx('rumble', { dur: 1.2 }); break;
        case 'confetti': a.sfx('pop'); break;
        default: break; // stars, patch, lights, spotlight, tiles are visual
      }
    }

    // ---------- Lineup ----------
    renderLineup() {
      const body = this.el.lineupBody;
      const skipped = new Set(this.skips.names);
      const todayKey = G.todayKey();
      if (this.editing) {
        body.innerHTML = `<textarea class="g-textarea" aria-label="Names, one per line">${esc(this.names.join('\n'))}</textarea>
          <div class="g-editrow"><button class="g-small is-primary g-save" type="button">Save list</button>
          <button class="g-small g-auto" type="button">Use names from the call</button>
          <button class="g-small g-cancel" type="button">Cancel</button></div>`;
        const ta = body.querySelector('textarea');
        ta.focus();
        body.querySelector('.g-save').addEventListener('click', async () => {
          const list = ta.value.split('\n').map((s) => s.trim()).filter(Boolean);
          this.roster.mode = 'manual'; this.roster.manual = list; this.roster.removed = [];
          await G.saveRoster(this.roster);
          this.editing = false; await this.renderAll();
        });
        body.querySelector('.g-auto').addEventListener('click', async () => {
          this.roster = { mode: 'auto', manual: [], added: [], removed: [] };
          await G.saveRoster(this.roster);
          this.editing = false; this.readNames(); await this.renderAll();
        });
        body.querySelector('.g-cancel').addEventListener('click', () => { this.editing = false; this.renderLineup(); });
        this.el.source.textContent = 'One name per line. Saving switches to your own list until you pick "Use names from the call".';
        return;
      }
      const items = this.names.map((name) => {
        const k = normName(name);
        const went = this.history.presented[k];
        const color = personColor(name);
        const dot = `<span class="g-dot" style="background:${color}"></span>`;
        if (went && went.date === todayKey) {
          return `<li class="g-person is-up">${dot}<span class="g-name">${esc(name)}</span><span class="g-tag">Up today</span>${this.state === 'idle' ? `<button class="g-undo" type="button" data-undo-pick="${esc(name)}" aria-label="Undo pick for ${esc(name)}">Undo</button>` : ''}</li>`;
        }
        if (went) return `<li class="g-person is-went">${dot}<span class="g-name">${esc(name)}</span><span class="g-tag">Went ${DAY_SHORT[went.day] || ''}</span></li>`;
        if (skipped.has(k)) return `<li class="g-person is-skipped">${dot}<span class="g-name">${esc(name)}</span><button class="g-undo" type="button" data-unskip="${esc(name)}">Undo skip</button></li>`;
        return `<li class="g-person">${dot}<span class="g-name">${esc(name)}</span><button class="g-skip" type="button" data-skip="${esc(name)}" aria-label="Skip ${esc(name)}, not here today">Skip</button></li>`;
      });
      body.innerHTML = (items.length ? `<ul class="g-lineup">${items.join('')}</ul>` : '<p class="g-note">No names yet. Open the People panel in Meet and press Refresh, or add names by hand.</p>') +
        (this.adding ? `<div class="g-addrow"><input class="g-input" type="text" placeholder="Name" aria-label="Name to add" maxlength="60"><button class="g-small is-primary g-addbtn" type="button">Add</button></div>` : '');
      body.querySelectorAll('[data-skip]').forEach((b) => b.addEventListener('click', () => this.setSkip(b.dataset.skip, true)));
      body.querySelectorAll('[data-unskip]').forEach((b) => b.addEventListener('click', () => this.setSkip(b.dataset.unskip, false)));
      body.querySelectorAll('[data-undo-pick]').forEach((b) => b.addEventListener('click', () => this.undoPick(b.dataset.undoPick)));
      if (this.adding) {
        const input = body.querySelector('.g-input');
        const add = async () => {
          const v = input.value.trim();
          if (!v) return;
          if (this.roster.mode === 'manual') this.roster.manual.push(v); else this.roster.added.push(v);
          this.roster.removed = this.roster.removed.filter((r) => r !== normName(v));
          await G.saveRoster(this.roster);
          input.value = '';
          await this.renderAll();
          const again = this.el.lineupBody.querySelector('.g-input'); if (again) again.focus();
        };
        body.querySelector('.g-addbtn').addEventListener('click', add);
        input.addEventListener('keydown', (ev) => { if (ev.key === 'Enter') add(); });
        input.focus();
      }
      const src = this.roster.mode === 'manual' ? 'Using your own list. Edit to change it.'
        : this.detected.source === 'panel' ? 'Names from Meet\'s People panel.'
          : this.detected.source === 'tiles' ? 'Names from the video tiles. Press Refresh to read the full People list.'
            : 'No names found in Meet yet.';
      this.el.source.textContent = src;
    }

    async setSkip(name, skip) {
      const k = normName(name);
      const s = await G.loadSkips();
      s.names = s.names.filter((n) => n !== k);
      if (skip) s.names.push(k);
      await G.saveSkips(s);
      if (skip && this.state === 'result' && name === this.winner) {
        await G.undoLastPick();
        this.state = 'idle'; this.winner = null; this.audio.stop();
        this.scene.reset();
      }
      await this.renderAll();
    }

    async undoPick(name) {
      const k = normName(name);
      const last = await G.lastPickToday();
      if (last === k) await G.undoLastPick();
      else { const h = await G.loadHistory(); delete h.presented[k]; await G.saveHistory(h); }
      if (this.state === 'result') { this.state = 'idle'; this.winner = null; this.scene.reset(); }
      await this.renderAll();
    }

    // ---------- The show ----------
    async go(exclude) {
      if (this.state !== 'idle') return;
      await this.load();
      if (!this.pool.length) { this.renderAll(); this.toast('Add some names to the lineup first.'); return; }
      const others = exclude ? this.pool.filter((n) => normName(n) !== normName(exclude)) : this.pool;
      const winner = G.pick(others.length ? others : this.pool);
      this.state = 'running';
      this.editing = this.adding = false;
      this.renderStage(); this.renderLineup();
      this.audio.ensure();
      if (this.settings.autoplay && !this.audio.playingKey) this.playTrack();
      try {
        await this.scene.run(winner);
      } catch (e) { console.warn('[Gr4vy] scene error', e); }
      if (this.el.overlay.hidden || !this.scene) return;
      await G.recordPick(winner);
      this.winner = winner;
      this.state = 'result';
      await this.renderAll();
      this.el.main.focus();
    }

    async pickAgain() {
      if (this.state !== 'result') return;
      const previous = this.winner;
      await G.undoLastPick();
      this.state = 'idle'; this.winner = null;
      this.particles.clear();
      this.scene.reset();
      await this.renderAll();
      this.go(previous);
    }

    async toggleMute() {
      this.settings.muted = !this.audio.muted;
      this.audio.setMuted(this.settings.muted);
      await this.save();
      this.renderStage();
    }

    toast(msg) {
      const t = this.el.toast;
      t.textContent = msg; t.hidden = false;
      clearTimeout(this.toastTimer);
      this.toastTimer = setTimeout(() => (t.hidden = true), 3800);
    }
  }

  G.Picker = Picker;
})();
