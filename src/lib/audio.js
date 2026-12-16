// Gr4vy: Web Audio engine. Every sound is synthesized here at runtime, so there are no
// third-party audio files to license. Users can add their own files in the options page.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});

  const NOTE_INDEX = { C: 0, 'C#': 1, Db: 1, D: 2, 'D#': 3, Eb: 3, E: 4, F: 5, 'F#': 6, Gb: 6, G: 7, 'G#': 8, Ab: 8, A: 9, 'A#': 10, Bb: 10, B: 11 };
  // 'A4' -> 69, numbers pass through.
  function midi(n) {
    if (typeof n === 'number') return n;
    const m = /^([A-G][#b]?)(-?\d)$/.exec(n);
    if (!m) throw new Error('Bad note ' + n);
    return NOTE_INDEX[m[1]] + (parseInt(m[2], 10) + 1) * 12;
  }
  function freq(n) { return 440 * Math.pow(2, (midi(n) - 69) / 12); }

  // Instrument presets for the generic subtractive voice.
  const PRESETS = {
    lead: { osc: [{ type: 'sawtooth', detune: -8 }, { type: 'sawtooth', detune: 8 }], filter: { type: 'lowpass', f: 1800, q: 5, env: 2600, decay: 0.2 }, amp: { a: 0.005, d: 0.2, s: 0.55, r: 0.15 }, gain: 0.16 },
    arp: { osc: [{ type: 'square' }, { type: 'sawtooth', detune: 7, gain: 0.5 }], filter: { type: 'lowpass', f: 1200, q: 6, env: 3800, decay: 0.09 }, amp: { a: 0.002, d: 0.12, s: 0.15, r: 0.08 }, gain: 0.12 },
    pad: { osc: [{ type: 'sawtooth', detune: -14 }, { type: 'sawtooth', detune: 14 }, { type: 'triangle', mult: 0.5 }], filter: { type: 'lowpass', f: 1100, q: 1 }, amp: { a: 0.7, d: 0.6, s: 0.75, r: 1.2 }, gain: 0.07, send: 0.5 },
    bass: { osc: [{ type: 'sawtooth' }, { type: 'sine', mult: 0.5, gain: 0.8 }], filter: { type: 'lowpass', f: 420, q: 6, env: 1100, decay: 0.12 }, amp: { a: 0.004, d: 0.18, s: 0.6, r: 0.07 }, gain: 0.22 },
    sub: { osc: [{ type: 'sine' }], amp: { a: 0.005, d: 0.2, s: 0.8, r: 0.1 }, gain: 0.3 },
    banjo: { osc: [{ type: 'sawtooth' }, { type: 'square', detune: 4, gain: 0.4 }], filter: { type: 'lowpass', f: 1400, q: 3, env: 5200, decay: 0.05 }, hp: 280, amp: { a: 0.001, d: 0.22, s: 0, r: 0.05 }, gain: 0.16 },
    fiddle: { osc: [{ type: 'sawtooth' }, { type: 'sawtooth', detune: 5, gain: 0.5 }], filter: { type: 'lowpass', f: 2600, q: 2 }, hp: 250, vibrato: { rate: 5.6, depth: 14, delay: 0.12 }, amp: { a: 0.07, d: 0.1, s: 0.85, r: 0.12 }, gain: 0.09, send: 0.2 },
    upright: { osc: [{ type: 'triangle' }, { type: 'sine', gain: 0.8 }], filter: { type: 'lowpass', f: 700, q: 2, env: 500, decay: 0.08 }, amp: { a: 0.004, d: 0.4, s: 0.15, r: 0.1 }, gain: 0.34 },
    pulse: { osc: [{ type: 'pulse25' }], amp: { a: 0.001, d: 0.06, s: 0.7, r: 0.03 }, gain: 0.07 },
    pulse12: { osc: [{ type: 'pulse12' }], amp: { a: 0.001, d: 0.05, s: 0.6, r: 0.03 }, gain: 0.06 },
    tri: { osc: [{ type: 'triangle' }], amp: { a: 0.001, d: 0.02, s: 1, r: 0.02 }, gain: 0.26 },
    piano: { osc: [{ type: 'triangle' }, { type: 'sine', mult: 2, gain: 0.35 }, { type: 'sine', mult: 3, gain: 0.12 }], filter: { type: 'lowpass', f: 2400, q: 0.7 }, amp: { a: 0.002, d: 1.4, s: 0, r: 0.3 }, gain: 0.14, send: 0.25 },
    rhodes: { osc: [{ type: 'sine' }, { type: 'sine', mult: 2, gain: 0.25 }, { type: 'triangle', mult: 1, gain: 0.2 }], tremolo: { rate: 4.5, depth: 0.25 }, amp: { a: 0.004, d: 1.6, s: 0.2, r: 0.5 }, gain: 0.14, send: 0.3 },
    brass: { osc: [{ type: 'sawtooth', detune: -6 }, { type: 'sawtooth', detune: 6 }], filter: { type: 'lowpass', f: 700, q: 2, env: 2600, decay: 0.25, attack: 0.04 }, amp: { a: 0.025, d: 0.2, s: 0.7, r: 0.1 }, gain: 0.1, send: 0.15 },
    strings: { osc: [{ type: 'sawtooth', detune: -10 }, { type: 'sawtooth', detune: 10 }, { type: 'sawtooth', detune: 0, mult: 2, gain: 0.3 }], filter: { type: 'lowpass', f: 3200, q: 0.8 }, vibrato: { rate: 5, depth: 6, delay: 0.1 }, amp: { a: 0.12, d: 0.2, s: 0.8, r: 0.35 }, gain: 0.06, send: 0.35 },
    nylon: { osc: [{ type: 'triangle' }, { type: 'sawtooth', gain: 0.15 }], filter: { type: 'lowpass', f: 1800, q: 1, env: 1200, decay: 0.1 }, amp: { a: 0.002, d: 0.6, s: 0, r: 0.15 }, gain: 0.15, send: 0.2 },
    guitar: { osc: [{ type: 'square' }, { type: 'sawtooth', gain: 0.6 }], filter: { type: 'bandpass', f: 1300, q: 2.2 }, amp: { a: 0.001, d: 0.08, s: 0, r: 0.03 }, gain: 0.22 },
    clav: { osc: [{ type: 'pulse25' }], filter: { type: 'lowpass', f: 900, q: 6, env: 3000, decay: 0.07 }, hp: 300, amp: { a: 0.001, d: 0.16, s: 0, r: 0.04 }, gain: 0.12 },
    bellsine: { osc: [{ type: 'sine' }, { type: 'sine', mult: 4, gain: 0.2 }], amp: { a: 0.002, d: 1.2, s: 0, r: 0.4 }, gain: 0.1, send: 0.6 },
  };

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.volume = 0.8;
      this.current = null; // { gain, timer, key }
      this.listeners = new Set();
    }

    ensure() {
      if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return this.ctx; }
      const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)());
      this.master = ctx.createGain();
      this.master.gain.value = this.muted ? 0 : this.volume;
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -14; comp.ratio.value = 4;
      this.master.connect(comp); comp.connect(ctx.destination);
      this.comp = comp;
      this.musicBus = ctx.createGain(); this.musicBus.connect(this.master);
      this.sfxBus = ctx.createGain(); this.sfxBus.gain.value = 0.9; this.sfxBus.connect(this.master);
      // Shared reverb.
      this.reverb = ctx.createConvolver();
      this.reverb.buffer = this._impulse(2.2);
      this.reverbOut = ctx.createGain(); this.reverbOut.gain.value = 0.6;
      this.reverb.connect(this.reverbOut); this.reverbOut.connect(this.master);
      this.noise = this._noiseBuffer();
      this.waves = {
        pulse25: this._pulseWave(0.25),
        pulse12: this._pulseWave(0.125),
      };
      if (this._wantShare) this.shareToCall(true);
      return ctx;
    }

    // Hands the picker's audio (music and sound effects) to Meet's page, where call-audio.js mixes
    // it into the microphone so everyone on the call hears it. Spoken voices can't be included.
    shareToCall(on) {
      this._wantShare = on;
      if (!this.ctx || typeof document === 'undefined') return;
      let el = document.getElementById('gr4vy-call-audio');
      if (on) {
        if (!this.callDest) { this.callDest = this.ctx.createMediaStreamDestination(); this.comp.connect(this.callDest); }
        if (!el) {
          el = document.createElement('audio');
          el.id = 'gr4vy-call-audio'; el.muted = true; el.hidden = true;
          (document.body || document.documentElement).appendChild(el);
        }
        if (el.srcObject !== this.callDest.stream) el.srcObject = this.callDest.stream;
      } else {
        if (el) el.remove();
        if (this.callDest) { try { this.comp.disconnect(this.callDest); } catch (e) { /* ignore */ } this.callDest = null; }
      }
    }

    _impulse(sec) {
      const ctx = this.ctx, len = Math.floor(ctx.sampleRate * sec);
      const buf = ctx.createBuffer(2, len, ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const d = buf.getChannelData(c);
        for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
      }
      return buf;
    }
    _noiseBuffer() {
      const ctx = this.ctx, len = ctx.sampleRate * 2;
      const buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
      return buf;
    }
    _pulseWave(duty) {
      const n = 32, real = new Float32Array(n), imag = new Float32Array(n);
      for (let k = 1; k < n; k++) imag[k] = (2 / (k * Math.PI)) * Math.sin(k * Math.PI * duty);
      return this.ctx.createPeriodicWave(real, imag);
    }

    setMuted(m) {
      this.muted = m;
      if (this.ctx) this.master.gain.setTargetAtTime(m ? 0 : this.volume, this.ctx.currentTime, 0.03);
      if (m) this.stopSpeech();
    }
    setVolume(v) {
      this.volume = v;
      if (this.ctx && !this.muted) this.master.gain.setTargetAtTime(v, this.ctx.currentTime, 0.03);
    }
    get now() { return this.ensure().currentTime; }

    // ---------- Instruments ----------
    voice(dest, preset, time, note, dur, vel = 1) {
      const ctx = this.ctx;
      const p = typeof preset === 'string' ? PRESETS[preset] : preset;
      const f0 = freq(note);
      const amp = ctx.createGain();
      const a = p.amp;
      const peak = p.gain * vel;
      const end = time + dur;
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(peak, time + a.a);
      amp.gain.setTargetAtTime(Math.max(0.0001, peak * a.s), time + a.a, a.d / 3);
      amp.gain.setValueAtTime(Math.max(0.0001, peak * a.s), Math.max(end, time + a.a + 0.001));
      // When sustain is 0 the note dies on its own.
      const stopAt = (a.s === 0 ? time + a.a + a.d * 2.5 : end) + a.r * 4 + 0.05;
      if (a.s !== 0) amp.gain.setTargetAtTime(0.0001, end, a.r / 3);
      let node = amp;
      let chainIn = amp;
      if (p.filter) {
        const flt = ctx.createBiquadFilter();
        flt.type = p.filter.type; flt.Q.value = p.filter.q || 1;
        flt.frequency.setValueAtTime(p.filter.f, time);
        if (p.filter.env) {
          const at = p.filter.attack || 0.002;
          flt.frequency.linearRampToValueAtTime(p.filter.f + p.filter.env * vel, time + at);
          flt.frequency.setTargetAtTime(p.filter.f, time + at, p.filter.decay / 3);
        }
        flt.connect(amp); chainIn = flt;
      }
      if (p.hp) {
        const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = p.hp;
        hp.connect(chainIn); chainIn = hp;
      }
      let vib = null;
      if (p.vibrato) {
        vib = ctx.createOscillator(); vib.frequency.value = p.vibrato.rate;
        const vg = ctx.createGain();
        vg.gain.setValueAtTime(0, time);
        vg.gain.linearRampToValueAtTime(p.vibrato.depth, time + p.vibrato.delay + 0.1);
        vib.connect(vg); vib.vg = vg; vib.start(time); vib.stop(stopAt);
      }
      if (p.tremolo) {
        const trem = ctx.createGain(); trem.gain.value = 1 - p.tremolo.depth;
        const lfo = ctx.createOscillator(); lfo.frequency.value = p.tremolo.rate;
        const lg = ctx.createGain(); lg.gain.value = p.tremolo.depth;
        lfo.connect(lg); lg.connect(trem.gain); lfo.start(time); lfo.stop(stopAt);
        trem.connect(chainIn); chainIn = trem;
      }
      for (const o of p.osc) {
        const osc = ctx.createOscillator();
        if (o.type.startsWith('pulse')) osc.setPeriodicWave(this.waves[o.type]); else osc.type = o.type;
        osc.frequency.value = f0 * (o.mult || 1);
        osc.detune.value = o.detune || 0;
        if (vib) vib.vg.connect(osc.detune);
        const og = ctx.createGain(); og.gain.value = o.gain == null ? 1 : o.gain;
        osc.connect(og); og.connect(chainIn);
        osc.start(time); osc.stop(stopAt);
      }
      amp.connect(dest);
      if (p.send) {
        const s = ctx.createGain(); s.gain.value = p.send; amp.connect(s); s.connect(this.reverb);
      }
      return node;
    }

    // FM bell, for chimes and vibes.
    bell(dest, time, note, dur = 1.2, vel = 1, ratio = 3.5, gain = 0.12) {
      const ctx = this.ctx, f0 = freq(note);
      const car = ctx.createOscillator(); car.frequency.value = f0;
      const mod = ctx.createOscillator(); mod.frequency.value = f0 * ratio;
      const mg = ctx.createGain();
      mg.gain.setValueAtTime(f0 * 2.5, time); mg.gain.exponentialRampToValueAtTime(f0 * 0.2, time + dur);
      mod.connect(mg); mg.connect(car.frequency);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(gain * vel, time + 0.003);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      car.connect(amp); amp.connect(dest);
      const s = ctx.createGain(); s.gain.value = 0.3; amp.connect(s); s.connect(this.reverb);
      car.start(time); mod.start(time); car.stop(time + dur + 0.05); mod.stop(time + dur + 0.05);
    }

    _noise(dest, time, dur, { type = 'highpass', f = 6000, q = 0.7, gain = 0.3, attack = 0.001, sweepTo = null } = {}) {
      const ctx = this.ctx;
      const src = ctx.createBufferSource(); src.buffer = this.noise;
      src.loopStart = 0; src.loop = dur > 1.8;
      const flt = ctx.createBiquadFilter(); flt.type = type; flt.frequency.setValueAtTime(f, time); flt.Q.value = q;
      if (sweepTo) flt.frequency.exponentialRampToValueAtTime(sweepTo, time + dur);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(gain, time + attack);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      src.connect(flt); flt.connect(amp); amp.connect(dest);
      src.start(time, Math.random() * 1.5); src.stop(time + dur + 0.05);
      return amp;
    }
    _tone(dest, time, { type = 'sine', f = 440, fEnd = null, dur = 0.2, gain = 0.3, attack = 0.001, wave = null }) {
      const ctx = this.ctx;
      const osc = ctx.createOscillator();
      if (wave) osc.setPeriodicWave(this.waves[wave]); else osc.type = type;
      osc.frequency.setValueAtTime(f, time);
      if (fEnd) osc.frequency.exponentialRampToValueAtTime(fEnd, time + dur);
      const amp = ctx.createGain();
      amp.gain.setValueAtTime(0.0001, time);
      amp.gain.linearRampToValueAtTime(gain, time + attack);
      amp.gain.exponentialRampToValueAtTime(0.0001, time + dur);
      osc.connect(amp); amp.connect(dest);
      osc.start(time); osc.stop(time + dur + 0.05);
    }

    // Drums
    kick(dest, t, v = 1) { this._tone(dest, t, { f: 150, fEnd: 42, dur: 0.38, gain: 0.85 * v }); }
    snare(dest, t, v = 1) {
      this._noise(dest, t, 0.2, { type: 'bandpass', f: 1900, q: 0.8, gain: 0.45 * v });
      this._tone(dest, t, { type: 'triangle', f: 200, fEnd: 140, dur: 0.1, gain: 0.3 * v });
    }
    clap(dest, t, v = 1) {
      for (let i = 0; i < 3; i++) this._noise(dest, t + i * 0.011, 0.03, { type: 'bandpass', f: 1300, q: 1.2, gain: 0.35 * v });
      this._noise(dest, t + 0.033, 0.18, { type: 'bandpass', f: 1200, q: 1, gain: 0.35 * v });
    }
    hat(dest, t, v = 1, open = false) { this._noise(dest, t, open ? 0.28 : 0.045, { type: 'highpass', f: 7500, gain: 0.18 * v }); }
    ride(dest, t, v = 1) {
      this._noise(dest, t, 0.55, { type: 'bandpass', f: 6500, q: 1.5, gain: 0.12 * v });
      this._tone(dest, t, { type: 'square', f: 4200, dur: 0.3, gain: 0.012 * v });
    }
    brush(dest, t, v = 1) { this._noise(dest, t, 0.16, { type: 'bandpass', f: 3200, q: 0.6, gain: 0.12 * v, attack: 0.02 }); }
    shaker(dest, t, v = 1) { this._noise(dest, t, 0.06, { type: 'highpass', f: 5200, gain: 0.1 * v, attack: 0.01 }); }
    rim(dest, t, v = 1) {
      this._tone(dest, t, { type: 'triangle', f: 1700, dur: 0.04, gain: 0.25 * v });
      this._noise(dest, t, 0.02, { type: 'highpass', f: 3000, gain: 0.15 * v });
    }
    tom(dest, t, v = 1, f = 120) { this._tone(dest, t, { f, fEnd: f * 0.6, dur: 0.22, gain: 0.45 * v }); }
    cowbell(dest, t, v = 1) {
      this._tone(dest, t, { type: 'square', f: 545, dur: 0.25, gain: 0.05 * v });
      this._tone(dest, t, { type: 'square', f: 815, dur: 0.25, gain: 0.05 * v });
    }
    chipKick(dest, t, v = 1) { this._tone(dest, t, { type: 'square', f: 180, fEnd: 40, dur: 0.09, gain: 0.25 * v }); }
    chipSnare(dest, t, v = 1) { this._noise(dest, t, 0.09, { type: 'highpass', f: 1500, gain: 0.25 * v }); }
    chipHat(dest, t, v = 1) { this._noise(dest, t, 0.025, { type: 'highpass', f: 8000, gain: 0.12 * v }); }
    coin(dest, t, v = 1) {
      this._tone(dest, t, { wave: 'pulse25', f: 988, dur: 0.07, gain: 0.12 * v });
      this._tone(dest, t + 0.07, { wave: 'pulse25', f: 1319, dur: 0.3, gain: 0.12 * v });
    }
    clink(dest, t, v = 1) { this.bell(dest, t, 96 + Math.floor(Math.random() * 5), 0.25, v, 5.1, 0.05); }

    // ---------- Sound effects ----------
    sfx(name, opts = {}) {
      this.ensure();
      const d = this.sfxBus, t = this.ctx.currentTime + 0.01;
      switch (name) {
        case 'beep': this._tone(d, t, { type: 'square', f: opts.f || 880, dur: 0.18, gain: 0.12 }); break;
        case 'go': this._tone(d, t, { type: 'square', f: 1320, dur: 0.5, gain: 0.12 }); break;
        case 'rumble': this._noise(d, t, opts.dur || 2.5, { type: 'lowpass', f: 180, q: 1, gain: 0.7, attack: 0.3, sweepTo: 900 }); break;
        case 'whoosh': this._noise(d, t, opts.dur || 1.4, { type: 'bandpass', f: 300, q: 1.2, gain: 0.5, attack: 0.15, sweepTo: 4000 }); break;
        case 'land': this.kick(d, t, 0.8); this._noise(d, t, 0.25, { type: 'lowpass', f: 500, gain: 0.4 }); break;
        case 'bell':
          for (let i = 0; i < 6; i++) this.bell(d, t + i * 0.09, 'E6', 0.5, 1, 2.76, 0.12);
          break;
        case 'hoof': this.tom(d, t, opts.v || 0.6, 90 + Math.random() * 25); this._noise(d, t, 0.06, { type: 'lowpass', f: 600, gain: 0.2 }); break;
        case 'gunshot': this._noise(d, t, 0.3, { type: 'lowpass', f: 2500, gain: 0.6 }); break;
        case 'flash': this._noise(d, t, 0.12, { type: 'highpass', f: 3000, gain: 0.3 }); this._tone(d, t + 0.02, { f: 3000, fEnd: 800, dur: 0.25, gain: 0.05 }); break;
        case 'blip': this._tone(d, t, { wave: 'pulse25', f: opts.f || 660, dur: 0.05, gain: 0.09 }); break;
        case 'motor': this._tone(d, t, { wave: 'pulse12', f: 110, fEnd: 130, dur: opts.dur || 0.6, gain: 0.05 }); break;
        case 'grab': this._tone(d, t, { wave: 'pulse25', f: 220, fEnd: 880, dur: 0.18, gain: 0.1 }); break;
        case 'slip': this._tone(d, t, { wave: 'pulse25', f: 700, fEnd: 120, dur: 0.5, gain: 0.1 }); break;
        case 'thud': this.kick(d, t, 0.5); break;
        case 'chime': ['C6', 'E6', 'G6', 'C7'].forEach((n, i) => this._tone(d, t + i * 0.09, { wave: 'pulse25', f: freq(n), dur: 0.22, gain: 0.09 })); break;
        case 'ticket': this._tone(d, t, { type: 'square', f: 1760, dur: 0.03, gain: 0.04 }); break;
        case 'clunk': this.kick(d, t, 0.4); this._noise(d, t, 0.1, { type: 'bandpass', f: 800, gain: 0.4 }); this.rim(d, t + 0.25, 0.8); break;
        case 'tick': this._tone(d, t, { type: 'square', f: 2200, dur: 0.012, gain: 0.05 }); break;
        case 'reelstop': this.kick(d, t, 0.35); this.rim(d, t, 0.7); break;
        case 'coin': this.coin(d, t, opts.v || 1); break;
        case 'jackpot':
          ['C5', 'E5', 'G5', 'C6', 'E6', 'G6', 'C7'].forEach((n, i) => this.bell(d, t + i * 0.07, n, 0.6, 1, 3, 0.09));
          break;
        case 'wheeltick': this._tone(d, t, { type: 'triangle', f: 1800, dur: 0.02, gain: 0.08 }); break;
        case 'airhorn':
          for (const off of [0, 0.42, 0.62]) {
            for (const dt of [-12, 0, 9]) {
              const ctx = this.ctx, o = ctx.createOscillator(); o.type = 'sawtooth';
              o.frequency.setValueAtTime(466, t + off); o.detune.value = dt;
              const g = ctx.createGain(); const len = off === 0.62 ? 0.9 : 0.18;
              g.gain.setValueAtTime(0.0001, t + off); g.gain.linearRampToValueAtTime(0.05, t + off + 0.02);
              g.gain.setValueAtTime(0.05, t + off + len); g.gain.exponentialRampToValueAtTime(0.0001, t + off + len + 0.08);
              const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 2600;
              o.connect(f); f.connect(g); g.connect(d); o.start(t + off); o.stop(t + off + len + 0.1);
            }
          }
          break;
        case 'cheer':
          this._noise(d, t, 2.2, { type: 'bandpass', f: 1400, q: 0.5, gain: 0.25, attack: 0.25 });
          this._noise(d, t + 0.1, 2.0, { type: 'bandpass', f: 2600, q: 0.7, gain: 0.12, attack: 0.3 });
          break;
        case 'fanfare': {
          const notes = opts.notes || ['C5', 'E5', 'G5', 'C6'];
          notes.forEach((n, i) => this.voice(d, 'brass', t + i * 0.12, n, i === notes.length - 1 ? 0.6 : 0.1, 1.3));
          break;
        }
        case 'chipfanfare': ['C5', 'E5', 'G5', 'C6', 'G5', 'C6'].forEach((n, i) => this._tone(d, t + i * 0.08, { wave: 'pulse25', f: freq(n), dur: i === 5 ? 0.4 : 0.08, gain: 0.1 })); break;
        case 'pop': this._tone(d, t, { f: 600, fEnd: 1400, dur: 0.08, gain: 0.15 }); break;
      }
    }

    // Voices (countdown, commentator). Spoken by Chrome's own text-to-speech in the extension's
    // background, so Meet's page can't block or swallow them. Falls back to the page's Web Speech.
    speak(text, { rate = 1.05, pitch = 1 } = {}) {
      if (this.muted) return;
      const volume = Math.min(1, this.volume + 0.1);
      const fallback = () => this._speakWeb(text, rate, pitch, volume);
      try {
        chrome.runtime.sendMessage({ type: 'gravy:speak', text, rate, pitch, volume })
          .then((res) => { if (!res || !res.ok) fallback(); })
          .catch(fallback);
      } catch (e) { fallback(); }
    }
    _speakWeb(text, rate, pitch, volume) {
      if (!('speechSynthesis' in window)) return;
      try {
        const u = new SpeechSynthesisUtterance(text);
        u.rate = rate; u.pitch = pitch; u.volume = volume;
        // Chrome drops utterances that get garbage-collected mid-sentence, so keep a reference.
        (this._utterances = this._utterances || new Set()).add(u);
        u.onend = () => this._utterances.delete(u);
        u.onerror = (e) => {
          this._utterances.delete(u);
          if (e.error !== 'interrupted' && e.error !== 'canceled' && this.onSpeechIssue) this.onSpeechIssue(e.error);
        };
        speechSynthesis.resume();
        speechSynthesis.speak(u);
      } catch (e) { /* ignore */ }
    }
    stopSpeech() {
      try { chrome.runtime.sendMessage({ type: 'gravy:stopSpeech' }).catch(() => {}); } catch (e) { /* ignore */ }
      if ('speechSynthesis' in window) speechSynthesis.cancel();
    }

    // ---------- Music playback ----------
    // track: { bpm, bars, swing, bar(m, barIndex) } from music.js, or { buffer } for uploads.
    play(key, track) {
      this.ensure();
      this.stop(0.15);
      const ctx = this.ctx;
      const gain = ctx.createGain();
      gain.gain.value = 0.0001;
      gain.gain.setTargetAtTime(1, ctx.currentTime, 0.05);
      gain.connect(this.musicBus);
      const cur = { key, gain, timer: null, src: null };
      if (track.buffer) {
        const src = ctx.createBufferSource(); src.buffer = track.buffer; src.loop = true;
        src.connect(gain); src.start(); cur.src = src;
      } else {
        const stepDur = 60 / track.bpm / 4;
        let barIdx = 0;
        let next = ctx.currentTime + 0.08;
        const m = this._makeSequencerApi(gain, track, stepDur);
        const tick = () => {
          while (next < ctx.currentTime + 0.35) {
            m._barStart = next;
            m._bar = barIdx;
            try { track.bar(m, barIdx % track.bars, barIdx); } catch (e) { console.warn('[Gr4vy] music', e); }
            next += stepDur * 16;
            barIdx++;
          }
        };
        tick();
        cur.timer = setInterval(tick, 60);
      }
      this.current = cur;
      this._emit();
    }
    stop(fade = 0.4) {
      const cur = this.current;
      if (!cur) return;
      this.current = null;
      if (cur.timer) clearInterval(cur.timer);
      const ctx = this.ctx;
      cur.gain.gain.cancelScheduledValues(ctx.currentTime);
      cur.gain.gain.setTargetAtTime(0.0001, ctx.currentTime, fade / 4);
      setTimeout(() => { try { cur.src && cur.src.stop(); cur.gain.disconnect(); } catch (e) { /* ignore */ } }, fade * 1000 + 600);
      this._emit();
    }
    get playingKey() { return this.current ? this.current.key : null; }
    onChange(fn) { this.listeners.add(fn); return () => this.listeners.delete(fn); }
    _emit() { for (const fn of this.listeners) fn(this.playingKey); }

    _makeSequencerApi(dest, track, stepDur) {
      const eng = this;
      const swing = track.swing || 0;
      return {
        stepDur,
        // Time of a 16th step within the bar, with swing on the off 8ths.
        t(step) {
          const s = Math.floor(step), frac = step - s;
          let off = s * stepDur + frac * stepDur;
          if (swing && s % 4 === 2) off += swing * stepDur;
          if (swing && s % 2 === 1) off += swing * stepDur * 0.5;
          return this._barStart + off;
        },
        n(preset, step, note, len = 1, vel = 1) { eng.voice(dest, preset, this.t(step), note, len * stepDur, vel); },
        chord(preset, step, notes, len = 1, vel = 1) { for (const no of notes) eng.voice(dest, preset, this.t(step), no, len * stepDur, vel / Math.sqrt(notes.length) * 1.3); },
        bell(step, note, dur = 1, vel = 1, ratio = 3.5, gain = 0.1) { eng.bell(dest, this.t(step), note, dur, vel, ratio, gain); },
        d(kind, step, vel = 1, extra) { eng[kind](dest, this.t(step), vel, extra); },
        pattern(kind, str, vel = 1) {
          // 'x' = hit, 'o' = soft hit, '-' or '.' = rest. 16 characters per bar.
          for (let i = 0; i < str.length; i++) {
            const c = str[i];
            if (c === 'x') this.d(kind, i, vel);
            else if (c === 'o') this.d(kind, i, vel * 0.5);
            else if (c === 'O') this.d(kind, i, vel, true);
          }
        },
      };
    }

    async decodeDataUrl(dataUrl) {
      this.ensure();
      // Decode base64 by hand so the page's content security policy can't block a data: fetch.
      const b64 = dataUrl.slice(dataUrl.indexOf(',') + 1);
      const bin = atob(b64);
      const bytes = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
      return this.ctx.decodeAudioData(bytes.buffer);
    }
  }

  G.midi = midi;
  G.freq = freq;
  G.AudioEngine = AudioEngine;
})();
