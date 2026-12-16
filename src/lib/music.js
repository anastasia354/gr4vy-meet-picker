// Gr4vy: 15 original loops, three per show, composed as code for the Web Audio engine.
// Each track is { bpm, bars, swing, bar(m, b) }. bar() schedules one 16-step bar.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const M = (n) => G.midi(n);
  const C = (...ns) => ns.map(M); // chord
  const rng = (seed) => () => ((seed = (seed * 16807) % 2147483647) / 2147483647);

  // Play a list of [step, note, len] pairs.
  function line(m, preset, notes, vel = 1) {
    for (const [s, n, l] of notes) if (n != null) m.n(preset, s, n, l || 1, vel);
  }
  // Turn 'A4 . C5 . E5 - . .' style 16-step strings into notes (each token = 1 step, '-' holds).
  function seq(str) {
    const tok = str.trim().split(/\s+/);
    const out = [];
    for (let i = 0; i < tok.length; i++) {
      const t = tok[i];
      if (t === '.' || t === '-') continue;
      let len = 1;
      while (tok[i + len] === '-') len++;
      out.push([i, t, len]);
    }
    return out;
  }

  const TRACKS = {
    // ---------------- Monday: space synth ----------------
    orbit88: {
      bpm: 112, bars: 8,
      bar(m, b) {
        const prog = [C('A2', 'C4', 'E4', 'A4'), C('F2', 'C4', 'F4', 'A4'), C('C3', 'E4', 'G4', 'C5'), C('G2', 'D4', 'G4', 'B4')];
        const ch = prog[b % 4];
        const root = ch[0];
        m.pattern('kick', 'x---x---x---x---');
        m.pattern('clap', '----x-------x---', 0.8);
        m.pattern('hat', '--x---x---x---x-', 0.9);
        m.pattern('hat', 'o-o-o-o-o-o-o-o-', 0.6);
        for (let s = 0; s < 16; s += 2) m.n('bass', s, s % 4 === 0 ? root : root + 12, 1.6, s % 4 === 0 ? 1 : 0.7);
        const arp = [ch[1], ch[2], ch[3], ch[2] + 12, ch[3], ch[2], ch[1] + 12, ch[3]];
        for (let s = 0; s < 16; s++) m.n('arp', s, arp[s % 8] + (b >= 4 ? 12 : 0), 0.9, s % 4 === 0 ? 1 : 0.7);
        m.chord('pad', 0, ch.slice(1), 16, 0.9);
        if (b >= 4) {
          const mel = [seq('E5 - - . A5 - G5 - E5 - - . D5 - C5 -'), seq('C5 - - . F5 - E5 - C5 - - . A4 - C5 -'),
            seq('E5 - - . G5 - C6 - B5 - G5 - E5 - D5 -'), seq('D5 - - - - - B4 - D5 - G5 - - - - -')][b % 4];
          line(m, 'lead', mel, 0.9);
        }
      },
    },
    ignition: {
      bpm: 100, bars: 8,
      bar(m, b) {
        const prog = [C('D3', 'F4', 'A4', 'D5'), C('Bb2', 'F4', 'Bb4', 'D5'), C('F2', 'F4', 'A4', 'C5'), C('C3', 'E4', 'G4', 'C5')];
        const ch = prog[b % 4];
        m.chord('pad', 0, ch.slice(1), 16, 0.6 + (b < 4 ? b * 0.15 : 0.6));
        if (b < 4) {
          // The build: arp gets busier and brighter, then a snare roll.
          const step = b < 2 ? 4 : 2;
          for (let s = 0; s < 16; s += step) m.n('arp', s, ch[1 + (s / step) % 3] + 12, step * 0.8, 0.4 + b * 0.18);
          m.n('sub', 0, ch[0], 16, 0.5 + b * 0.1);
          if (b === 3) for (let s = 0; s < 16; s += s < 8 ? 2 : 1) m.d('snare', s, 0.25 + s / 22);
          m.pattern('kick', b >= 2 ? 'x-------x-------' : 'x---------------', 0.7);
        } else {
          // The drop.
          m.pattern('kick', 'x---x---x---x---');
          m.pattern('snare', '----x-------x---');
          m.pattern('hat', 'x-x-x-x-x-x-x-x-', 0.7);
          m.pattern('hat', '--O---O---O---O-', 0.5);
          for (let s = 0; s < 16; s++) m.n('bass', s, ch[0] + (s % 8 === 6 ? 12 : 0), 0.9, s % 4 === 0 ? 1 : 0.65);
          const mel = [seq('D5 - - F5 - - A5 - G5 - F5 - E5 - D5 -'), seq('D5 - - F5 - - Bb5 - A5 - F5 - D5 - - -'),
            seq('C5 - - F5 - - A5 - C6 - A5 - G5 - F5 -'), seq('E5 - - - G5 - - - C6 - - - - - - -')][b % 4];
          line(m, 'lead', mel, 1);
        }
      },
    },
    zerog: {
      bpm: 72, bars: 4,
      bar(m, b) {
        const prog = [C('D3', 'F#4', 'A4', 'C#5', 'E5'), C('B2', 'D4', 'F#4', 'A4', 'C#5'), C('G2', 'B3', 'D4', 'F#4', 'A4'), C('A2', 'D4', 'E4', 'A4', 'B4')];
        const ch = prog[b];
        m.chord('pad', 0, ch.slice(1), 16, 1.1);
        m.n('sub', 0, ch[0], 14, 0.6);
        const r = rng(7 + b);
        for (let s = 0; s < 16; s += 2) if (r() < 0.45) m.bell(s, ch[1 + Math.floor(r() * 4)] + 12, 2.2, 0.6, 3.01, 0.06);
        m.pattern('shaker', '--o---o---o---o-', 0.5);
      },
    },

    // ---------------- Tuesday: banjo / country ----------------
    banjo: {
      bpm: 132, bars: 8,
      bar(m, b) {
        const roots = ['G2', 'G2', 'C3', 'C3', 'G2', 'G2', 'D3', 'G2'];
        const chords = { G2: C('G3', 'B3', 'D4'), C3: C('G3', 'C4', 'E4'), D3: C('F#3', 'A3', 'D4') };
        const root = M(roots[b]);
        const [x, y, z] = chords[roots[b]];
        // Forward roll: 16ths across the chord with the high drone.
        const roll = [z + 12, y + 12, M('D5'), x + 12, y + 12, M('D5'), z + 12, y + 12];
        for (let s = 0; s < 16; s++) m.n('banjo', s, roll[s % 8], 1.4, s % 2 ? 0.7 : 1);
        // Boom-chuck bass.
        m.n('upright', 0, root, 3); m.n('upright', 8, root + 7, 3);
        m.n('upright', 4, root + 12, 2, 0.5); m.n('upright', 12, root + 7 + 12, 2, 0.5);
        m.pattern('brush', '----x-------x---');
        m.pattern('shaker', 'x-x-x-x-x-x-x-x-', 0.5);
      },
    },
    fiddle: {
      bpm: 126, bars: 8,
      bar(m, b) {
        const roots = ['D3', 'D3', 'G2', 'D3', 'D3', 'A2', 'D3', 'D3'];
        const chordOf = { D3: C('D4', 'F#4', 'A4'), G2: C('D4', 'G4', 'B4'), A2: C('C#4', 'E4', 'A4') };
        const root = M(roots[b]);
        // Hoofbeat gallop.
        m.pattern('tom', 'x-xxx-xxx-xxx-xx', 0.55);
        m.pattern('brush', '----x-------x---', 0.8);
        m.n('upright', 0, root, 3); m.n('upright', 8, root + 7, 3);
        for (const s of [2, 6, 10, 14]) m.chord('banjo', s, chordOf[roots[b]], 1, 0.8);
        const mel = [
          seq('A4 - D5 - F#5 - A5 - F#5 - E5 - D5 - E5 -'), seq('F#5 - E5 - D5 - B4 - A4 - - - F#4 - A4 -'),
          seq('B4 - D5 - G5 - B5 - A5 - G5 - F#5 - E5 -'), seq('F#5 - A5 - F#5 - D5 - E5 - - - - - - -'),
          seq('A5 - - - F#5 - A5 - B5 - A5 - F#5 - D5 -'), seq('E5 - C#5 - A4 - C#5 - E5 - - - G5 - E5 -'),
          seq('F#5 - E5 - D5 - E5 - F#5 - A5 - F#5 - E5 -'), seq('D5 - - - - - A4 - D5 - - - - - - -'),
        ][b];
        line(m, 'fiddle', mel, 1);
      },
    },
    porch: {
      bpm: 100, bars: 8,
      bar(m, b) {
        const roots = ['E2', 'A2', 'E2', 'B2', 'E2', 'A2', 'B2', 'E2'];
        const chordOf = { E2: C('E3', 'G#3', 'B3', 'E4'), A2: C('E3', 'A3', 'C#4', 'E4'), B2: C('D#3', 'F#3', 'A3', 'B3') };
        const root = M(roots[b]);
        const ch = chordOf[roots[b]];
        const big = b >= 4;
        m.pattern('kick', big ? 'x---x---x---x---' : 'x-------x-------', 0.9);
        m.pattern('clap', '----x-------x---', big ? 1 : 0.6);
        if (big) m.pattern('shaker', 'xoxoxoxoxoxoxoxo', 0.7);
        // Strum: a quick arpeggiated chord.
        const strums = big ? [0, 3, 4, 6, 8, 11, 12, 14] : [0, 4, 8, 12];
        for (const s of strums) ch.forEach((n, i) => m.n('banjo', s + i * 0.06, n + 12, 1.2, 0.6));
        m.n('upright', 0, root, 4); m.n('upright', 8, root + 7, 4);
        if (big) {
          const mel = [seq('B4 - E5 - G#5 - B5 - - - G#5 - E5 - - -'), seq('C#5 - E5 - A5 - - - E5 - C#5 - A4 - - -'),
            seq('B4 - D#5 - F#5 - A5 - B5 - - - A5 - F#5 -'), seq('E5 - - - B4 - - - E5 - - - - - - -')][b - 4];
          line(m, 'fiddle', mel, 1);
        }
      },
    },

    // ---------------- Wednesday: 8-bit arcade ----------------
    coinop: {
      bpm: 140, bars: 4,
      bar(m, b) {
        const roots = ['C3', 'A2', 'F2', 'G2'];
        const root = M(roots[b]);
        for (let s = 0; s < 16; s += 2) m.n('tri', s, root + (s % 4 ? 12 : 0), 1.6);
        m.pattern('chipKick', 'x-------x-x-----');
        m.pattern('chipSnare', '----x-------x---');
        m.pattern('chipHat', '--x---x---x---x-');
        const mel = [seq('E5 . G5 . C6 - G5 . E5 . G5 . A5 - G5 .'), seq('E5 . C5 . E5 - A5 . G5 . E5 . C5 - D5 .'),
          seq('F5 . A5 . C6 - A5 . F5 . A5 . C6 - D6 .'), seq('B5 . A5 . G5 - F5 . D5 . F5 . G5 - - -')][b];
        line(m, 'pulse', mel, 1);
        // Harmony blips.
        for (const s of [4, 12]) m.n('pulse12', s, root + 24 + 7, 1, 0.6);
      },
    },
    pixel: {
      bpm: 168, bars: 4,
      bar(m, b) {
        const chords = [C('E4', 'G4', 'B4'), C('C4', 'E4', 'G4'), C('G4', 'B4', 'D5'), C('D4', 'F#4', 'A4')];
        const ch = chords[b];
        for (let s = 0; s < 16; s++) m.n('pulse12', s, ch[s % 3] + 12, 0.8, 0.7);
        for (let s = 0; s < 16; s += 2) m.n('tri', s, ch[0] - 12 + (s % 4 ? 12 : 0), 1.5);
        m.pattern('chipKick', 'x---x---x---x---');
        m.pattern('chipSnare', '----x-------x--x');
        m.pattern('chipHat', 'x-x-x-x-x-x-x-x-');
        const mel = [seq('B5 . G5 . E5 . G5 . B5 . E6 - D6 . B5 .'), seq('C6 . G5 . E5 . G5 . C6 . E6 - D6 . C6 .'),
          seq('D6 . B5 . G5 . B5 . D6 . G6 - F#6 . D6 .'), seq('F#6 - E6 . D6 - C#6 . D6 . A5 . F#5 - - -')][b];
        line(m, 'pulse', mel, 1);
      },
    },
    credit: {
      bpm: 84, bars: 4, swing: 0.32,
      bar(m, b) {
        const chords = [C('F3', 'A3', 'C4', 'E4'), C('E3', 'G3', 'B3', 'D4'), C('D3', 'F3', 'A3', 'C4'), C('C3', 'E3', 'G3', 'B3')];
        const ch = chords[b];
        m.chord('rhodes', 0, ch, 6, 0.9);
        m.chord('rhodes', 10, ch.map((n) => n + 12), 4, 0.5);
        m.n('tri', 0, ch[0] - 12, 6, 0.8); m.n('tri', 7, ch[0] - 12, 2, 0.6); m.n('tri', 10, ch[0] - 5, 4, 0.7);
        m.pattern('kick', 'x------x--x-----', 0.6);
        m.pattern('snare', '----x-------x---', 0.35);
        m.pattern('hat', 'o-o-o-o-o-o-o-o-', 0.7);
        const mel = [seq('. . C5 . A4 . . . G4 . . . . . . .'), seq('. . B4 . G4 . D5 . . . . . . . . .'),
          seq('. . A4 . C5 . F5 . E5 . . . . . . .'), seq('. . G4 . E4 . . . D4 . E4 . . . . .')][b];
        line(m, 'pulse12', mel, 0.8);
      },
    },

    // ---------------- Thursday: casino jazz ----------------
    lucky7: {
      bpm: 168, bars: 4, swing: 0.33,
      bar(m, b) {
        const chords = [C('C3', 'Eb4', 'G4', 'Bb4'), C('F2', 'Eb4', 'A4', 'C5'), C('Bb2', 'D4', 'F4', 'A4'), C('G2', 'F4', 'B4', 'D5')];
        const walks = [['C3', 'D3', 'Eb3', 'E3'], ['F2', 'A2', 'C3', 'B2'], ['Bb2', 'D3', 'F3', 'Ab3'], ['G2', 'B2', 'D3', 'Db3']];
        walks[b].forEach((n, i) => m.n('upright', i * 4, n, 3.5, i === 0 ? 1 : 0.8));
        m.pattern('ride', 'x---x-x-x---x-x-', 0.9);
        m.pattern('hat', '----x-------x---', 0.5);
        m.pattern('snare', b === 3 ? '------o-----o-oo' : '--------------o-', 0.4);
        const ch = chords[b].slice(1);
        m.chord('brass', 6, ch, 1.5, 1);
        m.chord('brass', 14, ch, 1.5, b % 2 ? 1 : 0.8);
        if (b === 1 || b === 3) for (let i = 0; i < 3; i++) m.d('clink', 2 + i * 4 + Math.random(), 0.7);
      },
    },
    bossa: {
      bpm: 138, bars: 4,
      bar(m, b) {
        const chords = [C('D3', 'F3', 'A3', 'C4', 'E4'), C('G2', 'F3', 'B3', 'D4', 'A4'), C('C3', 'E3', 'G3', 'B3', 'D4'), C('A2', 'G3', 'C#4', 'E4', 'Bb4')];
        const ch = chords[b];
        const root = ch[0];
        m.n('upright', 0, root, 5); m.n('upright', 6, root + 7, 2); m.n('upright', 8, root + 7, 5); m.n('upright', 14, root, 2);
        const comp = b % 2 ? [0, 3, 6, 10, 13] : [0, 3, 6, 8, 12];
        for (const s of comp) m.chord('nylon', s, ch.slice(1), 2, 0.9);
        m.pattern('rim', 'x--x--x---x-x---', 0.7);
        m.pattern('shaker', 'xoxoxoxoxoxoxoxo', 0.6);
        m.pattern('kick', 'x--x----x--x----', 0.35);
        const mel = [seq('A4 - - - - - E5 - D5 - - - C5 - - -'), seq('B4 - - - - - - - A4 - G4 - - - - -'),
          seq('G4 - - - E5 - - - D5 - - - B4 - - -'), seq('C#5 - - - Bb4 - - - A4 - - - - - - -')][b];
        line(m, 'rhodes', mel, 0.8);
      },
    },
    velvet: {
      bpm: 88, bars: 4, swing: 0.33,
      bar(m, b) {
        const chords = [C('Eb3', 'G3', 'Bb3', 'D4'), C('C3', 'Eb3', 'G3', 'Bb3'), C('F3', 'Ab3', 'C4', 'Eb4'), C('Bb2', 'Ab3', 'D4', 'F4')];
        const walks = [['Eb2', 'G2', 'Bb2', 'B2'], ['C2', 'Eb2', 'G2', 'E2'], ['F2', 'Ab2', 'C3', 'A2'], ['Bb2', 'D3', 'F2', 'D2']];
        walks[b].forEach((n, i) => m.n('upright', i * 4, n, 3.6, 0.9));
        m.chord('piano', 0, chords[b].slice(0), 5, 0.9);
        m.chord('piano', 6, chords[b].slice(1).map((n) => n + 12), 3, 0.6);
        m.pattern('brush', 'x-x-x-x-x-x-x-x-', 0.7);
        m.pattern('ride', 'x---x-x-x---x-x-', 0.35);
        const mel = [seq('. . . . G5 - F5 - Eb5 - D5 - Bb4 - - -'), seq('. . . . Eb5 - G5 - Bb5 - - - G5 - - -'),
          seq('. . . . C5 - Eb5 - Ab5 - G5 - F5 - Eb5 -'), seq('D5 - - - F5 - - - Ab4 - - - - - - -')][b];
        line(m, 'piano', mel, 1.1);
      },
    },

    // ---------------- Friday: disco ----------------
    mirrorball: {
      bpm: 120, bars: 4,
      bar(m, b) {
        const chords = [C('A2', 'C4', 'E4', 'G4'), C('D3', 'D4', 'F4', 'A4'), C('G2', 'D4', 'G4', 'B4'), C('C3', 'E4', 'G4', 'B4')];
        const ch = chords[b];
        m.pattern('kick', 'x---x---x---x---');
        m.pattern('clap', '----x-------x---', 0.8);
        m.pattern('hat', '--O---O---O---O-', 0.7);
        m.pattern('hat', 'o-o-o-o-o-o-o-o-', 0.5);
        for (let s = 0; s < 16; s += 2) m.n('bass', s, ch[0] + (s % 4 ? 12 : 0), 1.5);
        m.chord('strings', 0, ch.slice(1), 14, 0.9);
        const mel = [seq('E5 - - - A5 - - - G5 - E5 - D5 - C5 -'), seq('D5 - - - F5 - - - A5 - - - G5 - F5 -'),
          seq('G5 - - - B5 - - - D6 - - - B5 - A5 -'), seq('G5 - - - E5 - - - C5 - - - - - - -')][b];
        line(m, 'strings', mel.map(([s, n, l]) => [s, M(n) + 12, l]), 1.2);
      },
    },
    strut: {
      bpm: 108, bars: 4,
      bar(m, b) {
        const roots = ['E2', 'E2', 'A2', 'E2'];
        const root = M(roots[b]);
        m.pattern('kick', 'x-----x---x-----');
        m.pattern('snare', '----x-------x---');
        m.pattern('hat', 'xoxoxoxoxoxoxoxo', 0.6);
        m.pattern('cowbell', b % 2 ? '--x---x---x---x-' : '', 0.5);
        const bl = [[0, 0, 2], [3, 12, 1], [5, 10, 1], [6, 0, 2], [9, 7, 1], [10, 10, 1], [12, 12, 1], [14, 10, 1], [15, 7, 1]];
        for (const [s, iv, l] of bl) m.n('bass', s, root + iv, l, s === 0 ? 1.1 : 0.8);
        const ch = [root + 16, root + 22, root + 26, root + 31]; // 9th voicing
        m.chord('brass', 3, ch.slice(0, 3), 1, 1.1);
        m.chord('brass', 6, ch.slice(0, 3), 2, 1.1);
        if (b === 3) for (const s of [10, 12, 14]) m.chord('brass', s, ch.slice(1), 1, 1);
        for (const s of [2, 7, 11]) m.chord('clav', s, ch.slice(0, 2), 1, 0.7);
      },
    },
    rink: {
      bpm: 116, bars: 4,
      bar(m, b) {
        const chords = [C('D3', 'F4', 'A4', 'C5'), C('G2', 'F4', 'B4', 'D5'), C('D3', 'F4', 'A4', 'C5'), C('G2', 'F4', 'A4', 'B4')];
        const ch = chords[b];
        m.pattern('kick', 'x---x---x---x---');
        m.pattern('snare', '----x-------x---', 0.8);
        m.pattern('hat', '--x---x---x---x-', 0.6);
        m.pattern('shaker', 'xoxoxoxoxoxoxoxo', 0.5);
        const chicks = [0, 2, 3, 6, 8, 10, 11, 14];
        for (const s of chicks) m.chord('guitar', s, ch.slice(1), 0.5, s % 4 === 0 ? 1 : 0.7);
        const bl = [[0, 0, 2], [3, 0, 1], [6, 12, 1], [7, 10, 1], [8, 7, 2], [11, 5, 1], [13, 3, 1], [14, 2, 1]];
        for (const [s, iv, l] of bl) m.n('bass', s, ch[0] + iv, l);
        m.chord('pad', 0, ch.slice(1), 16, 0.4);
      },
    },
  };

  function trackDuration(id) {
    const t = TRACKS[id];
    return t ? (t.bars * 4 * 60) / t.bpm : 0;
  }

  G.TRACKS = TRACKS;
  G.trackDuration = trackDuration;
})();
