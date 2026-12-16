// Gr4vy options: shows and tracks per weekday, uploads, sound, history.
(async function () {
  const G = globalThis.Gravy;
  const { THEMES, THEME_ORDER, WEEKDAYS, DAY_LONG, DAY_SHORT, esc } = G;
  const MAX_UPLOAD = 15 * 1024 * 1024;
  const audio = new G.AudioEngine();
  const buffers = new Map();
  let settings = await G.loadSettings();
  let custom = await G.loadCustomTracks();
  const $ = (id) => document.getElementById(id);

  const PLAY = '<svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true"><path d="M3 1.5v9l7.5-4.5z" fill="currentColor"/></svg>';
  const STOP = '<svg width="10" height="10" viewBox="0 0 12 12" aria-hidden="true"><path d="M2.5 2.5h7v7h-7z" fill="currentColor"/></svg>';

  function status(msg) { $('status').textContent = msg; clearTimeout(status.t); status.t = setTimeout(() => ($('status').textContent = ''), 4000); }
  async function save() { await G.saveSettings(settings); }

  function renderDays() {
    const wrap = $('days');
    wrap.innerHTML = WEEKDAYS.map((day) => {
      const themeId = settings.dayTheme[day];
      const t = THEMES[themeId], c = t.colors;
      const hidden = settings.hiddenBuiltins[day] || [];
      const list = G.trackList(settings, custom, day, themeId);
      const sel = list.find((x) => x.key === settings.selectedTrack[day]) ? settings.selectedTrack[day] : (list[0] && list[0].key);
      const builtins = t.tracks.map((tr) => {
        const on = !hidden.includes(tr.id);
        const playing = audio.playingKey === tr.id;
        return `<li class="tr"><input type="checkbox" data-day="${day}" data-hide="${tr.id}" ${on ? 'checked' : ''} aria-label="Show ${esc(tr.name)} in the picker">
          <span class="nm">${esc(tr.name)}<small>${esc(tr.desc)} · ${G.fmtDuration(G.trackDuration(tr.id))} loop</small></span>
          <button type="button" class="ic ${playing ? 'on' : ''}" data-preview="${tr.id}" aria-label="${playing ? 'Stop' : 'Preview'} ${esc(tr.name)}">${playing ? STOP : PLAY}</button></li>`;
      }).join('');
      const uploads = custom.filter((u) => u.day === day).map((u) => {
        const key = 'custom:' + u.id, playing = audio.playingKey === key;
        const by = u.credit ? `${u.credit.creator ? 'by ' + esc(u.credit.creator) + ' · ' : ''}<a href="${esc(u.credit.licenseUrl || u.credit.landing || '#')}" target="_blank" rel="noopener" style="color:inherit">${esc(u.credit.licenseName || 'open license')}</a>` : 'Your upload';
        return `<li class="tr"><span class="nm" title="${esc(u.credit && u.credit.attribution || u.name)}">${esc(u.name)}<small>${by}${u.duration ? ' · ' + G.fmtDuration(u.duration) : ''} · <button type="button" class="del" data-del="${u.id}">Remove</button></small></span>
          <button type="button" class="ic ${playing ? 'on' : ''}" data-preview="${esc(key)}" aria-label="${playing ? 'Stop' : 'Preview'} ${esc(u.name)}">${playing ? STOP : PLAY}</button></li>`;
      }).join('');
      return `<div class="day" style="background:${c.stageBg};color:${c.stageText};border-color:${c.stageBorder};--accent:${c.accent};--on:${c.onAccent}">
        <span class="day-name" style="font-family:${t.font};color:${c.eyebrow}">${DAY_LONG[day]}</span>
        <div><label class="lbl" for="theme-${day}">Show</label>
          <select id="theme-${day}" data-theme-day="${day}" style="border-color:${c.stageBorder}">${THEME_ORDER.map((id) => `<option value="${id}" ${id === themeId ? 'selected' : ''}>${esc(THEMES[id].name)}</option>`).join('')}</select></div>
        <div><span class="lbl">Built-in tracks</span><ul class="tracklist">${builtins}</ul></div>
        <div><span class="lbl">Your tracks</span><ul class="tracklist">${uploads || '<li class="tr"><span class="nm"><small>None yet</small></span></li>'}</ul></div>
        <label class="upload" style="border-color:${c.stageBorder}">Upload audio<input type="file" accept="audio/*" data-upload="${day}"></label>
        <div><label class="lbl" for="def-${day}">Default track</label>
          <select id="def-${day}" data-default="${day}" style="border-color:${c.stageBorder}">${list.map((x) => `<option value="${esc(x.key)}" ${x.key === sel ? 'selected' : ''}>${esc(x.name)}</option>`).join('')}</select></div>
      </div>`;
    }).join('');

    wrap.querySelectorAll('[data-theme-day]').forEach((s) => s.addEventListener('change', async () => {
      settings.dayTheme[s.dataset.themeDay] = s.value;
      if (s.dataset.themeDay === 'fri') { settings.dayTheme.sat = s.value; settings.dayTheme.sun = s.value; }
      delete settings.selectedTrack[s.dataset.themeDay];
      await save(); renderDays(); status(`${DAY_LONG[s.dataset.themeDay]} is now ${THEMES[s.value].name}.`);
    }));
    wrap.querySelectorAll('[data-hide]').forEach((cb) => cb.addEventListener('change', async () => {
      const day = cb.dataset.day, id = cb.dataset.hide;
      const h = new Set(settings.hiddenBuiltins[day] || []);
      if (cb.checked) h.delete(id); else h.add(id);
      settings.hiddenBuiltins[day] = [...h];
      await save(); renderDays();
    }));
    wrap.querySelectorAll('[data-default]').forEach((s) => s.addEventListener('change', async () => {
      settings.selectedTrack[s.dataset.default] = s.value; await save(); status('Default track saved.');
    }));
    wrap.querySelectorAll('[data-preview]').forEach((b) => b.addEventListener('click', () => preview(b.dataset.preview)));
    wrap.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => removeUpload(b.dataset.del)));
    wrap.querySelectorAll('[data-upload]').forEach((inp) => inp.addEventListener('change', () => upload(inp.dataset.upload, inp.files[0], inp)));
  }

  async function preview(key) {
    if (music.playingId) { music.player.pause(); music.playingId = null; renderResults(); }
    if (audio.playingKey === key) { audio.stop(); renderDays(); return; }
    audio.ensure();
    if (key.startsWith('custom:')) {
      const id = key.slice(7);
      let buf = buffers.get(id);
      if (!buf) {
        const data = await G.loadTrackData(id);
        if (!data) return status('That file is missing. Upload it again.');
        buf = await audio.decodeDataUrl(data); buffers.set(id, buf);
      }
      audio.play(key, { buffer: buf });
    } else audio.play(key, G.TRACKS[key]);
    renderDays();
  }

  function readAsDataUrl(file) {
    return new Promise((res, rej) => { const r = new FileReader(); r.onload = () => res(r.result); r.onerror = rej; r.readAsDataURL(file); });
  }

  async function upload(day, file, input) {
    if (!file) return;
    if (file.size > MAX_UPLOAD) { status('That file is over 15 MB. Try a shorter or compressed clip.'); input.value = ''; return; }
    status('Adding ' + file.name + '…');
    try {
      const data = await readAsDataUrl(file);
      const buf = await audio.decodeDataUrl(data); // confirms Chrome can play it
      const id = G.uid();
      await chrome.storage.local.set({ ['trackdata:' + id]: data });
      buffers.set(id, buf);
      custom.push({ id, day, name: file.name.replace(/\.[^.]+$/, '').slice(0, 60), duration: buf.duration, size: file.size });
      await G.saveCustomTracks(custom);
      renderDays();
      status(`Added "${file.name}" to ${DAY_LONG[day]}.`);
    } catch (e) {
      status("Chrome couldn't read that file. Try MP3, M4A, OGG or WAV.");
    }
    input.value = '';
  }

  async function removeUpload(id) {
    if (audio.playingKey === 'custom:' + id) audio.stop();
    custom = custom.filter((u) => u.id !== id);
    await G.saveCustomTracks(custom);
    await chrome.storage.local.remove('trackdata:' + id);
    for (const day of Object.keys(settings.selectedTrack)) if (settings.selectedTrack[day] === 'custom:' + id) delete settings.selectedTrack[day];
    await save(); renderDays(); status('Track removed.');
  }

  async function renderHistory() {
    const h = await G.loadHistory();
    const d = new Date(h.weekStart + 'T00:00:00');
    $('weekLabel').textContent = `Week of ${d.toLocaleDateString(undefined, { month: 'long', day: 'numeric' })}. Anyone listed here is left out of the draw until Monday, or until everyone has had a turn.`;
    const items = Object.values(h.presented).sort((a, b) => a.date.localeCompare(b.date));
    $('history').innerHTML = items.length ? items.map((p) => `<li>${esc(p.name)}<span>${DAY_SHORT[p.day]}</span></li>`).join('') : '<li>No one yet this week</li>';
  }

  // Sound settings
  // ---------- Find music (Openverse) ----------
  const OPENVERSE = 'https://api.openverse.org/v1/audio/';
  const CHIPS = ['christmas', 'jingle bells', 'winter', 'lofi', 'jazz', 'disco', '8-bit', 'country', 'synthwave', 'fanfare'];
  const LICENSE_NAMES = { cc0: 'CC0', pdm: 'Public domain', by: 'CC BY', 'by-sa': 'CC BY-SA', 'by-nd': 'CC BY-ND', 'by-nc': 'CC BY-NC', 'by-nc-sa': 'CC BY-NC-SA', 'by-nc-nd': 'CC BY-NC-ND', sampling: 'Sampling+', 'nc-sampling': 'NC Sampling+' };
  const music = { page: 1, results: [], query: null, player: new Audio(), playingId: null, added: new Set() };
  music.player.preload = 'none';
  music.player.addEventListener('ended', () => { music.playingId = null; renderResults(); });
  const todayDay = () => { const d = G.dayKey(); return d === 'sat' || d === 'sun' ? 'fri' : d; };
  const fmtMs = (ms) => (ms ? G.fmtDuration(ms / 1000) : '');
  const licenseName = (r) => (LICENSE_NAMES[r.license] || (r.license || '').toUpperCase()) + (r.license_version && !['cc0', 'pdm'].includes(r.license) ? ' ' + r.license_version : '');
  function musicStatus(msg) { $('musicStatus').textContent = msg; }

  $('musicChips').innerHTML = CHIPS.map((q) => `<button type="button" data-q="${esc(q)}">${esc(q)}</button>`).join('');
  $('musicChips').querySelectorAll('[data-q]').forEach((b) => b.addEventListener('click', () => { $('musicQuery').value = b.dataset.q; search(1); }));
  $('musicForm').addEventListener('submit', (e) => { e.preventDefault(); search(1); });
  $('musicMore').addEventListener('click', () => search(music.page + 1));

  async function search(page) {
    const q = $('musicQuery').value.trim();
    if (!q) { $('musicQuery').focus(); return; }
    const params = new URLSearchParams({ q, category: 'music', page_size: '20', page: String(page), mature: 'false' });
    if ($('musicLength').value) params.set('length', $('musicLength').value);
    const lic = $('musicLicense').value;
    if (lic === 'commercial') params.set('license_type', 'commercial');
    if (lic === 'pd') params.set('license', 'cc0,pdm');
    musicStatus(page === 1 ? `Searching for "${q}"…` : 'Loading more…');
    $('musicMore').hidden = true;
    try {
      const res = await fetch(OPENVERSE + '?' + params);
      if (res.status === 429) throw new Error('Openverse is busy (too many searches). Wait a minute and try again.');
      if (!res.ok) throw new Error(`Openverse answered ${res.status}. Try again in a moment.`);
      const data = await res.json();
      const items = (data.results || []).filter((r) => r.url);
      music.results = page === 1 ? items : music.results.concat(items);
      music.page = page; music.query = q;
      renderResults();
      musicStatus(music.results.length ? `${data.result_count || music.results.length} tracks for "${q}". Press play to preview.` : `Nothing found for "${q}". Try another word or a different license.`);
      $('musicMore').hidden = !(data.page_count && page < data.page_count);
    } catch (e) {
      musicStatus(e.message && !/fetch/i.test(e.message) ? e.message : "Couldn't reach Openverse. Check your connection and try again.");
    }
  }

  function renderResults() {
    const days = WEEKDAYS;
    $('musicResults').innerHTML = music.results.map((r, i) => {
      const playing = music.playingId === r.id;
      const sub = [r.creator ? 'by ' + esc(r.creator) : '', esc(r.source || r.provider || ''), fmtMs(r.duration)].filter(Boolean).join(' · ');
      return `<li class="result">
        <button type="button" class="ic ${playing ? 'on' : ''}" data-mplay="${i}" aria-label="${playing ? 'Stop' : 'Preview'} ${esc(r.title || 'track')}">${playing ? STOP : PLAY}</button>
        <div class="meta"><div class="title">${esc(r.title || 'Untitled')}</div>
          <div class="sub">${sub} · <a class="lic" href="${esc(r.license_url || '#')}" target="_blank" rel="noopener">${esc(licenseName(r))}</a>${r.foreign_landing_url ? ` · <a href="${esc(r.foreign_landing_url)}" target="_blank" rel="noopener">source</a>` : ''}</div></div>
        <select data-mday="${i}" aria-label="Add to which day">${days.map((d) => `<option value="${d}" ${d === todayDay() ? 'selected' : ''}>${DAY_LONG[d]}</option>`).join('')}</select>
        <button type="button" class="add" data-madd="${i}" ${music.added.has(r.id) ? 'disabled' : ''}>${music.added.has(r.id) ? 'Added' : 'Add'}</button>
      </li>`;
    }).join('');
    $('musicResults').querySelectorAll('[data-mplay]').forEach((b) => b.addEventListener('click', () => togglePreview(music.results[+b.dataset.mplay])));
    $('musicResults').querySelectorAll('[data-madd]').forEach((b) => b.addEventListener('click', () => {
      const i = +b.dataset.madd;
      addTrack(music.results[i], $('musicResults').querySelector(`[data-mday="${i}"]`).value, b);
    }));
  }

  function togglePreview(r) {
    if (audio.playingKey) { audio.stop(); renderDays(); }
    if (music.playingId === r.id) { music.player.pause(); music.playingId = null; renderResults(); return; }
    music.player.src = r.url;
    music.player.volume = settings.volume;
    music.player.play().then(() => { music.playingId = r.id; renderResults(); })
      .catch(() => { music.playingId = null; renderResults(); musicStatus("That track won't play. Try another one."); });
    music.playingId = r.id; renderResults();
  }

  // Downloads the track into Gr4vy's storage, like an upload, so it plays offline and inside Meet.
  async function addTrack(r, day, btn) {
    // Chrome asks once per music site (for example cdn.freesound.org) before Gr4vy can download from it.
    let origin;
    try { origin = new URL(r.url).origin + '/*'; } catch (e) { return musicStatus("That track's link looks broken. Try another one."); }
    const granted = await chrome.permissions.request({ origins: [origin] }).catch(() => false);
    if (!granted) return musicStatus(`Gr4vy needs your OK to download from ${new URL(r.url).hostname}. Press Add again and choose Allow.`);
    btn.disabled = true; btn.textContent = 'Adding…';
    musicStatus(`Downloading "${r.title}"…`);
    try {
      const res = await fetch(r.url);
      if (!res.ok) throw new Error('download');
      const blob = await res.blob();
      if (blob.size > MAX_UPLOAD) throw new Error('size');
      const data = await readAsDataUrl(blob);
      const buf = await audio.decodeDataUrl(data);
      const id = G.uid();
      await chrome.storage.local.set({ ['trackdata:' + id]: data });
      buffers.set(id, buf);
      custom.push({
        id, day, name: (r.title || 'Untitled').slice(0, 60), duration: buf.duration, size: blob.size,
        credit: {
          title: r.title || '', creator: r.creator || '', license: r.license || '', licenseVersion: r.license_version || '',
          licenseName: licenseName(r), licenseUrl: r.license_url || '', landing: r.foreign_landing_url || '', source: r.source || r.provider || '',
          attribution: r.attribution || '',
        },
      });
      await G.saveCustomTracks(custom);
      renderDays();
      music.added.add(r.id); btn.textContent = 'Added';
      musicStatus(`Added "${r.title}" to ${DAY_LONG[day]}. Pick it as the default track there, or choose it in the picker.`);
    } catch (e) {
      btn.disabled = false; btn.textContent = 'Add';
      musicStatus(e.message === 'size' ? 'That track is over 15 MB. Pick a shorter one (try the length filter).'
        : e.message === 'download' ? "That site wouldn't send the file. Try another track."
          : "Couldn't add that track (the site may block downloads). Try another one.");
    }
  }

  if (location.hash === '#find-music') setTimeout(() => { $('find-music').scrollIntoView({ behavior: 'smooth' }); $('musicQuery').focus(); }, 200);

  // Voice test: checks each way the picker can speak and reports what happened.
  $('testVoice').addEventListener('click', async () => {
    const out = $('voiceReport');
    const log = (line) => { out.textContent += line + '\n'; };
    out.textContent = '';
    const wait = (ms) => new Promise((r) => setTimeout(r, ms));
    log(`Gr4vy ${chrome.runtime.getManifest().version} · ${navigator.userAgent.match(/(Mac OS X [\d_]+|Windows NT [\d.]+|Linux|CrOS)/)?.[0] || ''} · Chrome ${navigator.userAgent.match(/Chrome\/([\d.]+)/)?.[1] || '?'}`);
    log(`Muted in Gr4vy: ${settings.muted ? 'YES (turn it off above)' : 'no'} · volume ${Math.round(settings.volume * 100)}%`);

    // 1. Chrome text-to-speech, called directly.
    const voices = await new Promise((r) => { try { chrome.tts.getVoices((v) => r(v || [])); } catch (e) { r([]); } });
    log(`\n1) Chrome text-to-speech: ${voices.length} voice(s)${voices.length ? ' — ' + voices.slice(0, 4).map((v) => v.voiceName).join(', ') : ''}`);
    const events = [];
    await new Promise((resolve) => {
      try {
        chrome.tts.speak('One. Testing the Gr4vy countdown.', {
          volume: 1, enqueue: false,
          onEvent: (e) => { events.push(e.type + (e.errorMessage ? ` (${e.errorMessage})` : '')); if (['end', 'error', 'interrupted', 'cancelled'].includes(e.type)) resolve(); },
        }, () => { if (chrome.runtime.lastError) { events.push('error (' + chrome.runtime.lastError.message + ')'); resolve(); } });
      } catch (e) { events.push('error (' + e.message + ')'); resolve(); }
      setTimeout(resolve, 6000);
    });
    log(`   events: ${events.join(', ') || 'none (nothing happened within 6 s)'}`);

    // 2. The same path the picker uses on Meet: a message to the background.
    await wait(300);
    const res = await chrome.runtime.sendMessage({ type: 'gravy:speak', text: 'Two. Testing the Gr4vy commentator.', rate: 1, pitch: 1, volume: 1 }).catch((e) => ({ ok: false, error: e.message }));
    log(`\n2) Picker path (background): ${res && res.ok ? 'accepted' : 'failed' + (res && res.error ? ' — ' + res.error : '')}`);
    await wait(3500);

    // 3. Web Speech (the fallback).
    const webVoices = 'speechSynthesis' in window ? speechSynthesis.getVoices() : [];
    log(`\n3) Web Speech fallback: ${'speechSynthesis' in window ? webVoices.length + ' voice(s)' : 'not available'}`);
    if ('speechSynthesis' in window) {
      const wev = [];
      await new Promise((resolve) => {
        const u = new SpeechSynthesisUtterance('Three. Testing the fallback voice.');
        u.onstart = () => wev.push('start'); u.onend = () => { wev.push('end'); resolve(); }; u.onerror = (e) => { wev.push('error (' + e.error + ')'); resolve(); };
        speechSynthesis.cancel(); speechSynthesis.speak(u); setTimeout(resolve, 6000);
      });
      log(`   events: ${wev.join(', ') || 'none (nothing happened within 6 s)'}`);
    }
    const { speechError } = await chrome.storage.local.get('speechError');
    if (speechError) log(`\nLast voice error on Meet: ${speechError}`);
    log('\nYou should have heard "One", "Two" and "Three". Copy this report if any were missing.');
  });

  $('autoplay').checked = settings.autoplay;
  $('muted').checked = settings.muted;
  $('shareToCall').checked = settings.shareToCall !== false;
  $('shareToCall').addEventListener('change', async (e) => { settings.shareToCall = e.target.checked; await save(); });
  $('volume').value = settings.volume;
  $('autoplay').addEventListener('change', async (e) => { settings.autoplay = e.target.checked; await save(); });
  $('muted').addEventListener('change', async (e) => { settings.muted = e.target.checked; await save(); });
  $('volume').addEventListener('input', (e) => { settings.volume = parseFloat(e.target.value); audio.setVolume(settings.volume); });
  $('volume').addEventListener('change', save);
  audio.volume = settings.volume;

  $('resetHistory').addEventListener('click', async () => {
    if (!confirm("Reset this week's history? Everyone goes back into the draw.")) return;
    await G.resetHistory(); renderHistory(); status('History reset.');
  });
  $('clearSkips').addEventListener('click', async () => { await G.saveSkips({ date: G.todayKey(), names: [] }); status("Today's skips cleared."); });
  $('resetRoster').addEventListener('click', async () => { await G.saveRoster({ mode: 'auto', manual: [], added: [], removed: [] }); status('The lineup will use names from the call again.'); });

  chrome.storage.onChanged.addListener((ch) => {
    if (ch.history) renderHistory();
    if (ch.settings) G.loadSettings().then((s) => { settings = s; $('muted').checked = s.muted; });
  });

  renderDays();
  renderHistory();
})();
