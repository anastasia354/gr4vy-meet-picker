// Friday: disco wheel. A name wheel beside a mirror ball, with lights and confetti.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el, text, fit } = G.fx;
  const WX = 290, WY = 172, R = 140;
  const SEG_COLORS = ['#ff3cac', '#2bd2ff', '#ffd700'];

  class DiscoScene extends G.Scene {
    constructor(host, ctx) {
      super(host, ctx);
      this.rot = 0;
      this.build();
      let last = performance.now();
      this.addLoop((now) => { const dt = Math.min(0.05, (now - last) / 1000); last = now; this.idle(now, dt); });
    }

    build() {
      const s = this.svg;
      s.style.background = '#12001f';
      this.tilesG = el('g', { opacity: 0 }, s);
      this.tiles = [];
      for (let r = 0; r < 5; r++) for (let c = 0; c < 8; c++) {
        this.tiles.push(el('rect', { x: c * 63 + 1, y: r * 66 + 1, width: 61, height: 64, rx: 4, fill: SEG_COLORS[(r + c) % 3], opacity: 0.08 }, this.tilesG));
      }
      const bits = [[30, 40, '#ff3cac', 20], [90, 300, '#ffd700', -30], [470, 60, '#2bd2ff', 45], [440, 290, '#ff3cac', 10], [20, 200, '#2bd2ff', 60], [480, 180, '#ffd700', -15], [110, 30, '#2bd2ff', 30], [400, 20, '#ffd700', 70], [60, 120, '#ffd700', 15], [455, 240, '#2bd2ff', -45]];
      for (const [x, y, c, r] of bits) el('rect', { x, y, width: 10, height: 5, rx: 1, fill: c, transform: `rotate(${r} ${x} ${y})` }, s);
      // Spotlights.
      const defs = el('defs', {}, s);
      for (const [id, c] of [['g-spot-a', '#ff3cac'], ['g-spot-b', '#2bd2ff']]) {
        const lg = el('linearGradient', { id, x1: 0, y1: 0, x2: 0, y2: 1 }, defs);
        el('stop', { offset: 0, 'stop-color': c, 'stop-opacity': 0.55 }, lg);
        el('stop', { offset: 1, 'stop-color': c, 'stop-opacity': 0 }, lg);
      }
      this.spots = el('g', { opacity: 0, style: 'mix-blend-mode: screen' }, s);
      this.spotA = el('path', { d: 'M0 0 L-60 380 L60 380 Z', fill: 'url(#g-spot-a)' }, this.spots);
      this.spotB = el('path', { d: 'M0 0 L-60 380 L60 380 Z', fill: 'url(#g-spot-b)' }, this.spots);
      // Mirror ball.
      el('line', { x1: 70, y1: 0, x2: 70, y2: 34, stroke: '#bbb' }, s);
      const ballClip = el('clipPath', { id: 'g-ball-clip' }, defs);
      el('circle', { cx: 70, cy: 70, r: 36 }, ballClip);
      el('circle', { cx: 70, cy: 70, r: 36, fill: '#cfd3e0' }, s);
      this.ballG = el('g', { 'clip-path': 'url(#g-ball-clip)' }, s);
      this.ballFacets = [];
      for (let i = 0; i < 7; i++) for (let j = 0; j < 7; j++) {
        this.ballFacets.push({ i, j, node: el('rect', { width: 11, height: 11, fill: '#fff', opacity: 0 }, this.ballG) });
      }
      for (let k = 0; k < 6; k++) {
        el('line', { x1: 34, x2: 106, y1: 40 + k * 12, y2: 40 + k * 12, stroke: '#8a90a6', 'stroke-width': 1 }, this.ballG);
      }
      this.ballLines = [];
      for (let k = 0; k < 7; k++) this.ballLines.push(el('line', { y1: 30, y2: 110, stroke: '#8a90a6', 'stroke-width': 1 }, this.ballG));
      // Wheel.
      this.wheelG = el('g', {}, s);
      this.bulbs = [];
      el('circle', { cx: WX, cy: WY, r: R + 4, fill: 'none', stroke: '#ffd700', 'stroke-width': 4 }, s);
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 2;
        this.bulbs.push(el('circle', { cx: WX + Math.cos(a) * (R + 4), cy: WY + Math.sin(a) * (R + 4), r: 3.2, fill: '#fff' }, s));
      }
      el('circle', { cx: WX, cy: WY, r: 22, fill: '#12001f', stroke: '#ffd700', 'stroke-width': 3 }, s);
      text(s, WX, WY + 6, 'G', { 'text-anchor': 'middle', 'font-family': 'Monoton, sans-serif', 'font-size': 17, fill: '#ffd700' });
      this.pointer = el('path', { d: `M${WX - 11} 14 L${WX + 11} 14 L${WX} 40 Z`, fill: '#fff', stroke: '#12001f', 'stroke-width': 2 }, s);
      this.glow = el('path', { fill: '#fff', opacity: 0 }, s);
    }

    render() {
      this.wheelG.innerHTML = '';
      const names = this.pool.length ? this.pool : ['?'];
      const reps = Math.ceil(6 / names.length);
      const segs = [];
      for (let r = 0; r < reps; r++) segs.push(...names);
      this.segs = segs;
      const n = segs.length, step = 360 / n;
      this.step = step;
      const colors = segs.map((_, i) => SEG_COLORS[i % 3]);
      if (n > 1 && colors[n - 1] === colors[0]) colors[n - 1] = SEG_COLORS[(n - 2) % 3 === 1 ? 2 : 1];
      segs.forEach((name, i) => {
        const a0 = (-90 + i * step) * Math.PI / 180, a1 = (-90 + (i + 1) * step) * Math.PI / 180;
        const x0 = WX + Math.cos(a0) * R, y0 = WY + Math.sin(a0) * R, x1 = WX + Math.cos(a1) * R, y1 = WY + Math.sin(a1) * R;
        el('path', { d: `M${WX} ${WY} L${x0.toFixed(1)} ${y0.toFixed(1)} A${R} ${R} 0 ${step > 180 ? 1 : 0} 1 ${x1.toFixed(1)} ${y1.toFixed(1)} Z`, fill: colors[i], stroke: '#12001f', 'stroke-width': 3 }, this.wheelG);
        const mid = -90 + (i + 0.5) * step;
        const size = n > 12 ? 11 : n > 8 ? 13 : 15;
        // Text runs along the radius, reading from the rim toward the hub.
        text(this.wheelG, WX, WY - R * 0.62, fit(name, n > 12 ? 8 : 10), {
          'text-anchor': 'middle', 'dominant-baseline': 'middle', 'font-family': "'Space Grotesk', sans-serif", 'font-weight': 700, 'font-size': size, fill: '#12001f',
          transform: `rotate(${mid + 90} ${WX} ${WY})`,
        });
      });
      this.setRot(this.rot);
    }

    setRot(r) { this.rot = r; this.wheelG.setAttribute('transform', `rotate(${r.toFixed(2)} ${WX} ${WY})`); }

    idle(now, dt) {
      if (!this.spinning && !this.done) this.setRot(this.rot + dt * 6);
      // Mirror ball: facets slide sideways and sparkle.
      const shift = (now / 60) % 12;
      this.ballLines.forEach((l, k) => { const x = 34 + ((k * 12 + shift) % 84); l.setAttribute('x1', x); l.setAttribute('x2', x); });
      for (const f of this.ballFacets) {
        const x = 34 + ((f.i * 12 + shift) % 84), y = 34 + f.j * 12;
        f.node.setAttribute('x', x.toFixed(1)); f.node.setAttribute('y', y);
        const tw = Math.sin(now / 180 + f.i * 1.7 + f.j * 2.3);
        f.node.setAttribute('opacity', tw > 0.93 ? 0.95 : tw > 0.8 ? 0.35 : 0);
        f.node.setAttribute('fill', (f.i + f.j) % 5 === 0 ? '#ffd700' : '#fff');
      }
      const fast = this.spinning;
      const step = Math.floor(now / (fast ? 80 : 300));
      this.bulbs.forEach((b, i) => b.setAttribute('fill', (i + step) % 2 ? '#fff' : fast ? '#ffd700' : '#ffe9fb'));
      const ex = this.extras;
      this.tilesG.setAttribute('opacity', ex.tiles ? 1 : 0);
      if (ex.tiles) {
        const beat = Math.floor(now / 500);
        this.tiles.forEach((t, i) => t.setAttribute('opacity', ((i * 7 + beat * 3) % 5 === 0) ? 0.45 : 0.08));
      }
      const spotsOn = ex.spotlight && (this.spinning || this.done);
      this.spots.setAttribute('opacity', spotsOn ? 1 : 0);
      if (spotsOn) {
        const a = Math.sin(now / 700) * 35, b = Math.sin(now / 820 + 2) * 35;
        this.spotA.setAttribute('transform', `translate(40 -10) rotate(${(a - 20).toFixed(1)})`);
        this.spotB.setAttribute('transform', `translate(464 -10) rotate(${(b + 20).toFixed(1)})`);
      }
    }

    async run(winner) {
      const ex = this.extras;
      this.done = false; this.spinning = true;
      this.glow.setAttribute('opacity', 0);
      const idxs = this.segs.map((n, i) => (n === winner ? i : -1)).filter((i) => i >= 0);
      const i = G.pick(idxs);
      const jitter = (Math.random() - 0.5) * 0.6 * this.step;
      // Segment i is centered under the pointer when rot ≡ -(i+0.5)*step.
      const want = -((i + 0.5) * this.step) + jitter;
      const r0 = this.rot;
      let D = (((want - r0) % 360) + 360) % 360 + 360 * (5 + Math.floor(Math.random() * 2));
      const T = 5600;
      let lastSeg = Math.floor(r0 / this.step);
      this.sfx('whoosh', { dur: 0.8 });
      await this.tween(T, (t) => {
        const r = r0 + D * G.ease.outQuart(t);
        this.setRot(r);
        const seg = Math.floor(r / this.step);
        if (seg !== lastSeg) {
          lastSeg = seg; this.sfx('wheeltick');
          this.pointer.setAttribute('transform', `rotate(-14 ${WX} 14)`);
          setTimeout(() => this.pointer.removeAttribute('transform'), 60);
        }
      });
      if (!this.alive()) return;
      this.spinning = false; this.done = true;
      // Glow on the winning slice.
      const a0 = (-90 - this.step / 2) * Math.PI / 180, a1 = (-90 + this.step / 2) * Math.PI / 180;
      this.glow.setAttribute('d', `M${WX} ${WY} L${(WX + Math.cos(a0) * R).toFixed(1)} ${(WY + Math.sin(a0) * R).toFixed(1)} A${R} ${R} 0 0 1 ${(WX + Math.cos(a1) * R).toFixed(1)} ${(WY + Math.sin(a1) * R).toFixed(1)} Z`);
      this.tween(1600, (t) => this.glow.setAttribute('opacity', (0.35 * Math.abs(Math.sin(t * Math.PI * 4))).toFixed(2)));
      if (ex.airhorn) this.sfx('airhorn');
      this.sfx('fanfare', { notes: ['A4', 'C#5', 'E5', 'A5'] });
      if (ex.confetti) this.confetti();
    }

    confetti() {
      const P = this.ctx.particles;
      const c = this.ctx.toPanel(WX, WY);
      P.burst('confetti', c.x, c.y, 90, { spread: Math.PI * 2, speed: 11, size: 10, max: 3.5, g: 0.2, drag: 0.97 });
      P.emit(1500, () => { if (Math.random() < 0.8) P.spawn('confetti', Math.random() * P.w, -10, { vx: (Math.random() - 0.5) * 2, vy: 2, color: G.pick(['#ff3cac', '#ffd700', '#2bd2ff', '#fff']), size: 9, g: 0.08, max: 5 }); });
      this.sfx('pop');
    }

    reset() { this.spinning = false; this.done = false; this.glow.setAttribute('opacity', 0); this.render(); }
  }

  G.SCENES.disco = DiscoScene;
})();
