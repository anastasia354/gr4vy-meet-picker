// Gr4vy: sends the picker's music and sound effects to the call.
//
// This runs in Meet's own page (not the extension's sandbox) at page start. The picker hands its
// audio over through a hidden <audio id="gr4vy-call-audio"> element, and this script mixes it into
// the microphone audio that Meet sends to the call, so everyone hears the show whatever you are
// sharing (a tab, a window or the whole screen).
//
// How: Meet sends your mic through an RTCRtpSender. Once audio is allowed to run (Chrome waits for
// your first click on the page), the track on that sender is swapped for "that track + picker audio".
// The swap happens after Meet's own processing, so it works however Meet opened or processed the
// mic, and Meet still sees its own track when it looks at the sender. Screen-share audio is left
// alone, so nobody hears the music twice.
//
// Safety first: if anything is off (no audio context, an error), Meet keeps sending the plain mic.
(function () {
  if (window.__gr4vyCallAudio) return;
  window.__gr4vyCallAudio = true;
  if (!window.AudioContext || !window.RTCRtpSender || !RTCRtpSender.prototype.replaceTrack || !window.RTCPeerConnection) return;

  const SP = RTCRtpSender.prototype;
  const PC = RTCPeerConnection.prototype;
  const origReplaceTrack = SP.replaceTrack;
  const trackDesc = Object.getOwnPropertyDescriptor(SP, 'track');
  const realTrack = (s) => trackDesc.get.call(s);

  let ctx = null;
  let pickerBus = null;   // everything from the picker flows through here
  let pickerSource = null;
  let pickerStream = null;

  const senders = new Set();       // audio senders on Meet's call connections
  const mixes = new Map();         // original track -> { out, cleanup }
  const origOf = new WeakMap();    // mixed track -> original track
  const display = new WeakSet();   // screen-share audio tracks (never mixed)
  const swapping = new WeakSet();  // senders being swapped right now

  function setState(s) { try { if (document.documentElement.dataset.gr4vyCallAudio !== s) document.documentElement.dataset.gr4vyCallAudio = s; } catch (e) { /* ignore */ } }
  function log(...a) { try { console.debug('[gr4vy-call]', ...a); } catch (e) { /* ignore */ } }

  function makeCtx() {
    if (ctx) return;
    ctx = new AudioContext({ latencyHint: 'interactive' });
    pickerBus = ctx.createGain();
    pickerBus.gain.value = 0.45; // sit under voices instead of drowning them out
    ctx.addEventListener('statechange', tick);
  }

  // Connects the picker's stream once the picker has created it (it appears on first use).
  function attachPicker() {
    if (!ctx) return;
    const el = document.getElementById('gr4vy-call-audio');
    const s = el && el.srcObject;
    if (!s || s === pickerStream || !s.getAudioTracks().length) return;
    try {
      if (pickerSource) pickerSource.disconnect();
      pickerSource = ctx.createMediaStreamSource(s);
      pickerSource.connect(pickerBus);
      pickerStream = s;
      log('picker audio attached');
    } catch (e) { /* try again on the next tick */ }
  }

  // Chrome keeps a new audio context paused until a click or key press on the page.
  // No audio context until Meet is actually sending audio: a click in the lobby or on Meet's home
  // page shouldn't start an audio thread. A context made after any earlier click starts running.
  const wake = () => {
    if (!ctx && !senders.size) return;
    makeCtx();
    if (ctx.state !== 'running') ctx.resume().then(tick, () => {});
  };
  document.addEventListener('pointerdown', wake, true);
  document.addEventListener('keydown', wake, true);

  // Builds "track + picker audio". Muting the mixed track mutes only the voice part.
  function mixFor(track) {
    const have = mixes.get(track);
    if (have && have.out.readyState === 'live') return have.out;
    if (!ctx || ctx.state !== 'running') return null;
    const src = ctx.createMediaStreamSource(new MediaStream([track]));
    const dest = ctx.createMediaStreamDestination();
    src.connect(dest);
    pickerBus.connect(dest);
    const out = dest.stream.getAudioTracks()[0];
    const cleanup = () => { try { src.disconnect(); pickerBus.disconnect(dest); } catch (e) { /* ignore */ } mixes.delete(track); };
    try {
      Object.defineProperty(out, 'enabled', { configurable: true, get: () => track.enabled, set: (v) => { track.enabled = v; } });
    } catch (e) { /* ignore */ }
    track.addEventListener('ended', () => { cleanup(); try { out.stop(); } catch (e) { /* ignore */ } });
    mixes.set(track, { out, cleanup });
    origOf.set(out, track);
    return out;
  }

  function mixable(t) { return t && t.kind === 'audio' && t.readyState === 'live' && !display.has(t) && !origOf.has(t); }

  // Puts the mix on every audio sender that is still sending a plain track.
  function upgrade() {
    if (!ctx || ctx.state !== 'running') return;
    for (const s of senders) {
      const t = realTrack(s);
      if (!mixable(t)) continue;
      let out;
      try { out = mixFor(t); } catch (e) { setState('error'); continue; }
      if (!out || swapping.has(s)) continue;
      swapping.add(s);
      origReplaceTrack.call(s, out).then(() => log('picker audio now goes to the call'), (e) => log('swap failed', e)).finally(() => swapping.delete(s));
    }
  }

  function refreshState() {
    let on = false, plain = false;
    for (const s of senders) {
      let t; try { t = realTrack(s); } catch (e) { continue; }
      if (!t || t.readyState !== 'live') continue;
      if (origOf.has(t)) on = true; else if (mixable(t)) plain = true;
    }
    if (on) setState('on');
    else if (plain) setState('waiting');
    else setState('ready');
  }

  function tick() {
    if (!senders.size && !ctx) return; // not in a call yet: nothing to do
    if (senders.size) makeCtx();
    attachPicker(); upgrade(); refreshState();
  }
  setInterval(tick, 1000);

  // Meet must keep seeing its own track on the sender, not the mixed one.
  Object.defineProperty(SP, 'track', {
    configurable: true, enumerable: trackDesc.enumerable,
    get() { const t = realTrack(this); return (t && origOf.get(t)) || t; },
  });

  SP.replaceTrack = function (track) {
    if (track && track.kind === 'audio') senders.add(this);
    let send = track;
    if (mixable(track)) { try { send = mixFor(track) || track; } catch (e) { send = track; } }
    return origReplaceTrack.call(this, send).then((r) => { refreshState(); return r; });
  };

  const addTrack = PC.addTrack;
  PC.addTrack = function (track, ...rest) {
    const s = addTrack.call(this, track, ...rest);
    if (track && track.kind === 'audio') { senders.add(s); setTimeout(tick, 0); }
    return s;
  };
  const addTransceiver = PC.addTransceiver;
  PC.addTransceiver = function (trackOrKind, init) {
    const tr = addTransceiver.call(this, trackOrKind, init);
    if (trackOrKind === 'audio' || (trackOrKind && trackOrKind.kind === 'audio')) { senders.add(tr.sender); setTimeout(tick, 0); }
    return tr;
  };
  const getSenders = PC.getSenders;
  PC.getSenders = function () {
    const list = getSenders.call(this);
    notePc(this);
    for (const s of list) { const t = realTrack(s); if (t && t.kind === 'audio') senders.add(s); }
    return list;
  };

  // If this script arrived after Meet had already joined (the extension was installed or updated
  // while the tab was open), catch Meet's existing connections the next time it touches them.
  // Meet checks its connection stats every few seconds, so this happens almost right away.
  const seenPcs = new WeakSet();
  const notePc = (pc) => {
    if (!pc || seenPcs.has(pc)) return;
    seenPcs.add(pc);
    try { for (const s of getSenders.call(pc)) { const t = realTrack(s); if (!t || t.kind === 'audio') senders.add(s); } } catch (e) { /* ignore */ }
    try { pc.addEventListener('negotiationneeded', () => { try { for (const s of getSenders.call(pc)) { const t = realTrack(s); if (t && t.kind === 'audio') senders.add(s); } } catch (e) { /* ignore */ } }); } catch (e) { /* ignore */ }
    setTimeout(tick, 0);
  };
  ['getStats', 'getTransceivers', 'setLocalDescription', 'setRemoteDescription', 'createOffer', 'createAnswer', 'addIceCandidate'].forEach((name) => {
    const orig = PC[name];
    if (typeof orig !== 'function') return;
    PC[name] = function (...args) { notePc(this); return orig.apply(this, args); };
  });
  const senderStats = SP.getStats;
  if (senderStats) SP.getStats = function (...args) { const t = realTrack(this); if (t && t.kind === 'audio') senders.add(this); return senderStats.apply(this, args); };

  // Screen-share audio already carries the tab's sound: never add the picker to it.
  if (window.MediaDevices && MediaDevices.prototype.getDisplayMedia) {
    const gdm = MediaDevices.prototype.getDisplayMedia;
    MediaDevices.prototype.getDisplayMedia = async function (...args) {
      const stream = await gdm.apply(this, args);
      stream.getAudioTracks().forEach((t) => display.add(t));
      return stream;
    };
  }

  // Forget senders of closed connections.
  setInterval(() => {
    for (const s of senders) {
      try { if (s.transport && s.transport.state === 'closed') senders.delete(s); } catch (e) { /* ignore */ }
    }
  }, 15000);

  setState('ready');
})();
