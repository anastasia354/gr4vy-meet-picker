// Monday: rocket launch. 3-2-1 countdown, the chosen name boards and blasts off, the rest keep orbiting.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el, text, fit } = G.fx;
  const CX = 252, CY = 200, RX = 210, RY = 70;

  class RocketScene extends G.Scene {
    constructor(host, ctx) {
      super(host, ctx);
      this.angle = 0;
      this.speed = 0.25; // rad/s
      this.stars = [];
      this.build();
      let last = performance.now();
      this.addLoop((now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        this.angle += this.speed * dt;
        this.layoutPills();
        this.animateStars(dt, now);
        this.flicker(now);
      });
    }

    build() {
      const s = this.svg;
      s.style.background = '#0b1026';
      this.starG = el('g', {}, s);
      const fixed = [[30, 40, 2.4], [80, 90, 1.6], [140, 30, 1.6], [200, 70, 2.4], [260, 24, 1.6], [330, 52, 1.6], [400, 30, 2.4], [470, 80, 1.6], [60, 160, 1.6], [110, 220, 2.4], [450, 170, 1.6], [420, 240, 1.6], [20, 280, 2.4], [300, 120, 1.6], [180, 150, 1.6]];
      for (const [x, y, r] of fixed) this.stars.push({ x, y, r, node: el('circle', { cx: x, cy: y, r, fill: '#cfe9ff' }, this.starG), tw: Math.random() * 6 });
      for (let i = 0; i < 45; i++) {
        const x = Math.random() * 504, y = Math.random() * 330, r = 0.6 + Math.random() * 1.2;
        this.stars.push({ x, y, r, extra: true, node: el('circle', { cx: x, cy: y, r, fill: '#cfe9ff', opacity: 0 }, this.starG), tw: Math.random() * 6 });
      }
      el('circle', { cx: 470, cy: 360, r: 120, fill: '#1b2a5c' }, s);
      el('circle', { cx: 430, cy: 270, r: 10, fill: '#23356f' }, s);
      this.tText = text(s, 24, 58, 'T-10', { 'font-family': 'Orbitron, sans-serif', 'font-weight': 800, 'font-size': 44, fill: '#7cf3ff' });
      this.tSub = text(s, 26, 80, 'COUNTDOWN', { 'font-family': 'Inter, sans-serif', 'font-size': 11, fill: '#9fb3d9', 'letter-spacing': 2 });
      el('ellipse', { cx: CX, cy: CY, rx: RX, ry: RY, fill: 'none', stroke: '#7cf3ff', 'stroke-opacity': 0.35, 'stroke-dasharray': '4 6' }, s);
      this.backG = el('g', {}, s);
      this.pad = el('rect', { x: 200, y: 316, width: 104, height: 8, rx: 4, fill: '#3a4a85' }, s);
      // Rocket
      this.rocket = el('g', { transform: `translate(${CX} 150)` }, s);
      this.flameOuter = el('path', { d: 'M-14 70 Q-6 105 0 120 Q6 105 14 70 Z', fill: '#ff7a59' }, this.rocket);
      this.flameInner = el('path', { d: 'M-7 70 Q-2 92 0 104 Q2 92 7 70 Z', fill: '#ffd166' }, this.rocket);
      el('path', { d: 'M0 -95 C22 -70 26 -20 22 70 L-22 70 C-26 -20 -22 -70 0 -95 Z', fill: '#eef3ff' }, this.rocket);
      el('path', { d: 'M-22 30 L-42 74 L-22 66 Z M22 30 L42 74 L22 66 Z', fill: '#ff7a59' }, this.rocket);
      el('circle', { cx: 0, cy: -30, r: 15, fill: '#0b1026', stroke: '#7cf3ff', 'stroke-width': 3 }, this.rocket);
      this.windowText = text(this.rocket, 0, -25, '?', { 'text-anchor': 'middle', 'font-family': 'Orbitron, sans-serif', 'font-weight': 800, 'font-size': 14, fill: '#7cf3ff' });
      this.tag = el('g', { opacity: 0 }, this.rocket);
      this.tagRect = el('rect', { x: -30, y: -6, width: 60, height: 18, rx: 9, fill: '#7cf3ff' }, this.tag);
      this.tagText = text(this.tag, 0, 7, '', { 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif', 'font-weight': 700, 'font-size': 11, fill: '#0b1026' });
      this.frontG = el('g', {}, s);
      this.landG = el('g', {}, s);
      this.pills = [];
    }

    render() {
      this.backG.innerHTML = ''; this.frontG.innerHTML = '';
      this.pills = this.pool.map((name, i) => {
        const label = fit(name, 12);
        const w = Math.max(56, label.length * 7 + 22);
        const g = el('g', {});
        el('rect', { x: -w / 2, y: -13, width: w, height: 26, rx: 13, fill: '#141c40', stroke: '#3a4a85' }, g);
        text(g, 0, 4, label, { 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif', 'font-size': 12, fill: '#cfe0ff' });
        return { name, g, i, free: false, x: 0, y: 0 };
      });
      this.layoutPills();
    }

    layoutPills() {
      const orbiting = this.pills.filter((p) => !p.free);
      const n = Math.max(1, this.pills.length);
      for (const p of orbiting) {
        const a = this.angle + (p.i * Math.PI * 2) / n;
        p.x = CX + RX * Math.cos(a); p.y = CY + RY * Math.sin(a);
        p.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)})`);
        const behind = Math.sin(a) < -0.05;
        const parent = behind ? this.backG : this.frontG;
        if (p.g.parentNode !== parent) parent.appendChild(p.g);
      }
    }

    animateStars(dt, now) {
      const on = this.extras.stars;
      const warp = this.warp || 0;
      for (const st of this.stars) {
        if (st.extra) st.node.setAttribute('opacity', on ? (0.4 + 0.6 * Math.abs(Math.sin(now / 700 + st.tw))).toFixed(2) : 0);
        else if (on) st.node.setAttribute('opacity', (0.6 + 0.4 * Math.sin(now / 900 + st.tw)).toFixed(2));
        if (warp && (on || !st.extra)) {
          st.y += warp * dt * (40 + st.r * 60);
          if (st.y > 335) { st.y = -5; st.x = Math.random() * 504; }
          st.node.setAttribute('cy', st.y.toFixed(1)); st.node.setAttribute('cx', st.x.toFixed(1));
        }
      }
    }

    flicker(now) {
      const base = this.flame || 1;
      const f = base * (0.9 + 0.12 * Math.sin(now / 40) + 0.05 * Math.random());
      const t = `translate(0 70) scale(${(0.9 + 0.1 * base).toFixed(2)} ${f.toFixed(2)}) translate(0 -70)`;
      this.flameOuter.setAttribute('transform', t);
      this.flameInner.setAttribute('transform', t);
    }

    setRocket(y, shake = 0) {
      const dx = shake ? (Math.random() - 0.5) * shake : 0;
      this.rocket.setAttribute('transform', `translate(${(CX + dx).toFixed(1)} ${y.toFixed(1)})`);
    }

    async run(winner) {
      const ex = this.extras;
      this.landG.innerHTML = '';
      // Spin up the orbit.
      const s0 = this.speed;
      await this.tween(600, (t) => { this.speed = G.lerp(s0, 2.6, t); });
      for (const n of [3, 2, 1]) {
        if (!this.alive()) return;
        this.tText.textContent = 'T-' + n;
        this.tSub.textContent = 'COUNTDOWN';
        this.sfx('beep', { f: 660 });
        if (ex.voice) this.speak(String(n), { rate: 1.1, pitch: 0.9 });
        if (n === 1) this.board(winner);
        await this.wait(950);
      }
      if (!this.alive()) return;
      this.tText.textContent = 'T-0';
      this.tSub.textContent = 'LIFTOFF';
      this.sfx('go');
      if (ex.voice) this.speak('Liftoff!', { rate: 1.05, pitch: 0.9 });
      this.sfx('rumble', { dur: 2.6 });
      this.speed = 0.6;
      // Ignition: shake and smoke.
      const base = this.ctx.toPanel(CX, 225);
      if (ex.smoke) {
        this.ctx.particles.emit(1700, () => {
          for (let i = 0; i < 2; i++) this.ctx.particles.spawn('smoke', base.x + (Math.random() - 0.5) * 30, base.y + 10, { vx: (Math.random() - 0.5) * 3.2, vy: -0.4 - Math.random(), g: 0.01, size: 7 + Math.random() * 6, color: Math.random() < 0.5 ? '#c9d3ea' : '#8d99bb', max: 1.6, drag: 0.97 });
        });
      }
      await this.tween(700, (t) => { this.flame = 1 + t * 0.8; this.setRocket(150, 4 * t); });
      this.sfx('whoosh', { dur: 1.4 });
      this.warp = 1;
      await this.tween(1500, (t) => {
        const e = G.ease.inCubic(t);
        this.flame = 1.8 + t;
        this.setRocket(150 - e * 420, 2 * (1 - t));
        this.warp = 1 + 6 * t;
      });
      this.warp = 0.6;
      if (!this.alive()) return;
      await this.land(winner, ex.patch);
      this.warp = 0;
    }

    // The winner's pill leaves orbit and docks on the rocket.
    board(winner) {
      const p = this.pills.find((q) => q.name === winner);
      const label = fit(winner, 10).toUpperCase();
      const w = Math.max(60, label.length * 8 + 16);
      this.tagRect.setAttribute('x', -w / 2); this.tagRect.setAttribute('width', w);
      this.tagText.textContent = label;
      this.windowText.textContent = G.initial(winner);
      if (!p) { this.tag.setAttribute('opacity', 1); return; }
      p.free = true;
      this.frontG.appendChild(p.g);
      const x0 = p.x, y0 = p.y;
      this.tween(800, (t) => {
        const e = G.ease.inOutCubic(t);
        const x = G.lerp(x0, CX, e), y = G.lerp(y0, 153, e) - Math.sin(t * Math.PI) * 30;
        p.g.setAttribute('transform', `translate(${x.toFixed(1)} ${y.toFixed(1)}) scale(${(1 - 0.2 * e).toFixed(2)})`);
        p.g.setAttribute('opacity', (1 - Math.max(0, (t - 0.7) / 0.3)).toFixed(2));
        this.tag.setAttribute('opacity', Math.max(0, (t - 0.6) / 0.4).toFixed(2));
      }).then(() => { p.g.remove(); this.pills = this.pills.filter((q) => q !== p); });
    }

    async land(winner, patch) {
      const g = el('g', { transform: 'translate(252 -60)' }, this.landG);
      if (patch) {
        const pg = el('g', {}, g);
        el('circle', { r: 62, fill: '#141c40', stroke: '#7cf3ff', 'stroke-width': 4 }, pg);
        el('circle', { r: 52, fill: 'none', stroke: '#ff7a59', 'stroke-width': 2, 'stroke-dasharray': '3 5' }, pg);
        text(pg, 0, -30, 'MISSION', { 'text-anchor': 'middle', 'font-family': 'Orbitron, sans-serif', 'font-size': 10, 'font-weight': 800, fill: '#9fb3d9', 'letter-spacing': 3 });
        const d = G.DAY_LONG[G.dayKey()].toUpperCase();
        text(pg, 0, 42, d, { 'text-anchor': 'middle', 'font-family': 'Orbitron, sans-serif', 'font-size': 9, 'font-weight': 800, fill: '#9fb3d9', 'letter-spacing': 2 });
        for (const [x, y] of [[-34, 22], [34, 22], [0, 52]]) el('circle', { cx: x, cy: y, r: 2, fill: '#ffd166' }, pg);
      }
      const label = String(winner);
      const size = patch ? Math.min(22, 220 / Math.max(4, label.length)) : Math.min(40, 420 / Math.max(4, label.length));
      if (!patch) {
        const w = Math.min(470, label.length * size * 0.78 + 48), h = size + 30;
        el('rect', { x: -w / 2, y: -h / 2 - 2, width: w, height: h, rx: h / 2, fill: '#141c40', stroke: '#7cf3ff', 'stroke-width': 2 }, g);
      }
      this.backG.setAttribute('opacity', 0.35); this.frontG.setAttribute('opacity', 0.35);
      text(g, 0, size / 3, label, { 'text-anchor': 'middle', 'font-family': 'Orbitron, sans-serif', 'font-weight': 800, 'font-size': size, fill: '#7cf3ff' });
      this.setRocket(500);
      await this.tween(900, (t) => {
        const y = G.lerp(-70, 150, G.ease.outBounce(t));
        g.setAttribute('transform', `translate(252 ${y.toFixed(1)})`);
      });
      this.sfx('land');
      this.sfx('fanfare', { notes: ['G4', 'C5', 'E5', 'G5'] });
    }

    reset() {
      this.landG.innerHTML = '';
      this.backG.setAttribute('opacity', 1); this.frontG.setAttribute('opacity', 1);
      this.flame = 1; this.warp = 0; this.speed = 0.25;
      this.tag.setAttribute('opacity', 0);
      this.windowText.textContent = '?';
      this.tText.textContent = 'T-10'; this.tSub.textContent = 'COUNTDOWN';
      this.setRocket(150);
      this.render();
    }
  }

  G.SCENES.rocket = RocketScene;
})();
