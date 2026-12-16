// Thursday: slot machine. Three reels land on the same name, then a coin shower.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el, text, fit } = G.fx;
  const REEL_X = [62, 188, 314], REEL_W = 114, REEL_Y = 88, REEL_H = 170, ROW = 56, MID = 180;

  class SlotsScene extends G.Scene {
    constructor(host, ctx) {
      super(host, ctx);
      this.build();
      this.addLoop((now) => this.idle(now));
    }

    build() {
      const s = this.svg;
      s.style.background = '#3b0d14';
      el('rect', { x: 30, y: 8, width: 444, height: 314, rx: 22, fill: '#5a1420', stroke: '#e6b450', 'stroke-width': 4 }, s);
      this.marquee = el('rect', { x: 90, y: 20, width: 324, height: 44, rx: 10, fill: '#1a0508', stroke: '#e6b450' }, s);
      this.jackText = text(s, 252, 51, 'JACKPOT', { 'text-anchor': 'middle', 'font-family': 'Limelight, serif', 'font-size': 26, fill: '#e6b450' });
      this.bulbs = [];
      for (let i = 0; i < 12; i++) this.bulbs.push(el('circle', { cx: 98 + i * 28, cy: 76, r: 4, fill: i % 2 ? '#ffe7a3' : '#e6b450' }, s));
      const defs = el('defs', {}, s);
      const blur = el('filter', { id: 'g-reel-blur', x: '-10%', y: '-50%', width: '120%', height: '200%' }, defs);
      this.blurNode = el('feGaussianBlur', { stdDeviation: '0 0' }, blur);
      this.reels = REEL_X.map((x, i) => {
        el('rect', { x, y: REEL_Y, width: REEL_W, height: REEL_H, rx: 10, fill: '#fbf3e2' }, s);
        const clip = el('clipPath', { id: 'g-reel-clip-' + i }, defs);
        el('rect', { x, y: REEL_Y, width: REEL_W, height: REEL_H, rx: 10 }, clip);
        const g = el('g', { 'clip-path': `url(#g-reel-clip-${i})` }, s);
        const inner = el('g', {}, g);
        const texts = [];
        for (let k = -2; k <= 2; k++) texts.push(text(inner, x + REEL_W / 2, 0, '', { 'text-anchor': 'middle', 'font-family': 'Limelight, serif' }));
        // Shading at the top and bottom of each reel.
        el('rect', { x, y: REEL_Y, width: REEL_W, height: 22, fill: '#5a1420', 'fill-opacity': 0.12 }, g);
        el('rect', { x, y: REEL_Y + REEL_H - 22, width: REEL_W, height: 22, fill: '#5a1420', 'fill-opacity': 0.12 }, g);
        return { x, inner, texts, strip: [], offset: 0, lastIdx: 0, spinning: false };
      });
      el('line', { x1: 52, y1: 174, x2: 452, y2: 174, stroke: '#e6b450', 'stroke-width': 2, 'stroke-opacity': 0.6 }, s);
      el('path', { d: 'M46 166 l10 8 l-10 8 z M458 166 l-10 8 l10 8 z', fill: '#e6b450' }, s);
      // Lever.
      el('rect', { x: 474, y: 222, width: 18, height: 16, rx: 4, fill: '#8a7f70' }, s);
      this.leverStick = el('line', { x1: 483, y1: 230, x2: 483, y2: 128, stroke: '#c9c2b6', 'stroke-width': 10, 'stroke-linecap': 'round' }, s);
      this.leverKnob = el('circle', { cx: 483, cy: 128, r: 14, fill: '#c8382c' }, s);
      this.three = text(s, 252, 280, 'THREE OF A KIND', { 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif', 'font-weight': 700, 'font-size': 12, fill: '#ffe7a3', 'letter-spacing': 4, opacity: 0 });
      const tray = el('g', {}, s);
      for (let i = 0; i < 7; i++) {
        const cx = 100 + i * 46;
        el('ellipse', { cx, cy: 300, rx: 16, ry: 5, fill: '#b8862b' }, tray);
        el('ellipse', { cx, cy: 297, rx: 16, ry: 5, fill: '#e6b450' }, tray);
      }
    }

    render() {
      const names = this.pool.length ? this.pool : ['?'];
      for (const r of this.reels) {
        let strip = [];
        while (strip.length < 12) strip = strip.concat(G.shuffle(names));
        r.strip = strip;
        r.offset = Math.floor(Math.random() * strip.length);
        this.drawReel(r, false);
      }
      this.three.setAttribute('opacity', 0);
    }

    drawReel(r, done) {
      const L = r.strip.length;
      const idx = Math.floor(r.offset), frac = r.offset - idx;
      r.texts.forEach((t, j) => {
        const k = j - 2;
        const name = r.strip[(((idx - k) % L) + L) % L];
        const y = MID + (k + frac) * ROW;
        const center = Math.abs(k + frac) < 0.5;
        t.textContent = fit(name, 9);
        t.setAttribute('y', (y + (center ? 0 : 0)).toFixed(1));
        t.setAttribute('font-size', center && !r.spinning ? 24 : 17);
        t.setAttribute('fill', center && !r.spinning ? (done ? '#c8382c' : '#7a0f1f') : '#b8a68a');
      });
    }

    idle(now) {
      const lights = this.extras.lights;
      const fast = this.running || this.celebrating;
      const step = Math.floor(now / (fast ? 90 : 500));
      this.bulbs.forEach((b, i) => {
        let on;
        if (this.celebrating) on = (i + step) % 2 === 0;
        else on = lights ? (i + step) % 4 !== 0 : (i + Math.floor(now / 900)) % 2 === 0;
        b.setAttribute('opacity', on ? 1 : 0.4);
      });
      if (this.celebrating && lights) this.jackText.setAttribute('fill', step % 2 ? '#ffe7a3' : '#e6b450');
    }

    async pullLever() {
      this.sfx('clunk');
      await this.tween(260, (t) => this.setLever(G.ease.inCubic(t)));
      await this.tween(380, (t) => this.setLever(Math.max(-0.08, 1 - G.ease.outBack(t))));
      this.setLever(0);
    }
    setLever(d) {
      // d: 0 = up, 1 = pulled down (toward the viewer, so the stick looks shorter).
      const x = 483, y = 128 + d * 82;
      this.leverKnob.setAttribute('cx', x.toFixed(1)); this.leverKnob.setAttribute('cy', y.toFixed(1));
      this.leverStick.setAttribute('x2', x.toFixed(1)); this.leverStick.setAttribute('y2', y.toFixed(1));
    }

    async run(winner) {
      const ex = this.extras;
      this.running = true;
      this.three.setAttribute('opacity', 0);
      if (ex.lever) await this.pullLever(); else this.sfx('clunk');
      const stops = [1700, 2500, 3700];
      const start = performance.now();
      const plans = this.reels.map((r, i) => {
        const L = r.strip.length;
        const T = stops[i];
        const minD = (24 * T) / 1000 / 3 * 1.0 + 6;
        const s0 = Math.round(r.offset);
        let D = Math.ceil(minD);
        while (r.strip[(((s0 + D) % L) + L) % L] !== winner) D++;
        r.spinning = true;
        return { r, T, s0, D, done: false };
      });
      let lastTick = 0;
      await new Promise((resolve) => {
        const stop = this.addLoop((now) => {
          const el_ = Math.max(0, now - start);
          let maxSpeed = 0, allDone = true;
          for (const p of plans) {
            if (p.done) continue;
            const t = Math.min(1, el_ / p.T);
            p.r.offset = p.s0 + p.D * G.ease.outCubic(t);
            const speed = (p.D * 3 * Math.pow(1 - t, 2)) / (p.T / 1000);
            maxSpeed = Math.max(maxSpeed, speed);
            const idx = Math.floor(p.r.offset);
            if (idx !== p.r.lastIdx) {
              p.r.lastIdx = idx;
              if (ex.clicks && now - lastTick > 35) { lastTick = now; this.sfx('tick'); }
            }
            if (t >= 1) { p.done = true; p.r.spinning = false; p.r.offset = p.s0 + p.D; this.sfx('reelstop'); }
            else allDone = false;
            this.drawReel(p.r, false);
          }
          this.blurNode.setAttribute('stdDeviation', `0 ${Math.min(4, maxSpeed / 8).toFixed(1)}`);
          this.reels.forEach((r) => r.inner.setAttribute('filter', r.spinning ? 'url(#g-reel-blur)' : ''));
          if (allDone || !this.alive()) { stop(); resolve(); }
        });
      });
      if (!this.alive()) return;
      this.running = false;
      this.reels.forEach((r) => { r.inner.removeAttribute('filter'); this.drawReel(r, true); });
      this.three.setAttribute('opacity', 1);
      this.celebrating = true;
      this.sfx('jackpot');
      if (ex.coins) this.coinShower();
      setTimeout(() => { this.celebrating = false; this.jackText.setAttribute('fill', '#e6b450'); }, 3500);
    }

    coinShower() {
      const P = this.ctx.particles;
      const tray = this.ctx.toPanel(252, 296);
      P.burst('coin', tray.x, tray.y, 26, { angle: -Math.PI / 2, spread: 1.6, speed: 13, size: 8, max: 3.2, g: 0.35 });
      P.emit(1800, () => {
        if (Math.random() < 0.6) P.spawn('coin', Math.random() * P.w, -20, { vx: (Math.random() - 0.5) * 2, vy: 2 + Math.random() * 3, size: 6 + Math.random() * 5, g: 0.22, max: 4 });
      });
      for (let i = 0; i < 14; i++) setTimeout(() => this.sfx('coin', { v: 0.4 + Math.random() * 0.5 }), i * 110 + Math.random() * 60);
    }

    reset() {
      this.running = false; this.celebrating = false;
      this.jackText.setAttribute('fill', '#e6b450');
      this.reels.forEach((r) => { r.spinning = false; r.inner.removeAttribute('filter'); });
      this.render();
    }
  }

  G.SCENES.slots = SlotsScene;
})();
