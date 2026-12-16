// Wednesday: claw machine. The claw grabs a plush name, may fake-drop once for suspense.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el, text, fit } = G.fx;
  const GL = 40, GR = 380, GT = 46, GB = 302; // glass box
  const RAIL_Y = 55, CLAW_TOP = 132;

  class ClawScene extends G.Scene {
    constructor(host, ctx) {
      super(host, ctx);
      this.cx = 110; this.cy = CLAW_TOP; this.open = 1; this.tilt = 0;
      this.build();
      this.addLoop((now) => this.idle(now));
    }

    build() {
      const s = this.svg;
      s.style.background = '#2a1446';
      el('rect', { x: 20, y: 10, width: 464, height: 310, rx: 18, fill: '#3d1d63', stroke: '#ff4fa3', 'stroke-width': 4 }, s);
      el('rect', { x: GL, y: GT, width: GR - GL, height: GB - GT, rx: 6, fill: '#1a0b2e', stroke: '#7d5bb5' }, s);
      this.lights = [];
      for (let i = 0; i < 9; i++) this.lights.push(el('circle', { cx: 54 + i * 40, cy: 28, r: 5, fill: i % 2 ? '#ffd23f' : '#ff4fa3' }, s));
      el('rect', { x: GL, y: 52, width: GR - GL, height: 6, fill: '#7d5bb5' }, s);
      // Side panel: credit + time/tickets.
      el('rect', { x: 395, y: 46, width: 72, height: 118, rx: 6, fill: '#1a0b2e', stroke: '#7d5bb5' }, s);
      text(s, 431, 66, 'CREDIT', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 7, fill: '#ffd23f' });
      this.credit = text(s, 431, 92, '01', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 16, fill: '#ff4fa3' });
      this.timeLabel = text(s, 431, 124, 'TIME', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 7, fill: '#ffd23f' });
      this.timeText = text(s, 431, 144, '0:10', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 11, fill: '#81c995' });
      // Prize chute.
      el('rect', { x: 395, y: 176, width: 72, height: 126, rx: 6, fill: '#1a0b2e', stroke: '#ff4fa3', 'stroke-dasharray': '4 4' }, s);
      this.prizeLabel = text(s, 431, 243, 'PRIZE', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 7, fill: '#ff4fa3' });
      this.prizeG = el('g', {}, s);
      // Plush pile (clipped to the glass).
      const clip = el('clipPath', { id: 'g-claw-clip' }, el('defs', {}, s));
      el('rect', { x: GL + 1, y: GT + 1, width: GR - GL - 2, height: GB - GT - 2, rx: 5 }, clip);
      this.inside = el('g', { 'clip-path': 'url(#g-claw-clip)' }, s);
      this.plushG = el('g', {}, this.inside);
      // Claw
      this.carriage = el('rect', { x: -22, y: 48, width: 44, height: 14, rx: 3, fill: '#ffd23f' }, this.inside);
      this.cable = el('line', { stroke: '#c9c2d9', 'stroke-width': 3 }, this.inside);
      this.clawG = el('g', {}, this.inside);
      el('rect', { x: -12, y: -2, width: 24, height: 12, rx: 3, fill: '#c9c2d9' }, this.clawG);
      this.armL = el('path', { stroke: '#c9c2d9', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, this.clawG);
      this.armR = el('path', { stroke: '#c9c2d9', 'stroke-width': 4, fill: 'none', 'stroke-linecap': 'round' }, this.clawG);
      el('path', { d: 'M0 10 L0 28', stroke: '#c9c2d9', 'stroke-width': 4, 'stroke-linecap': 'round' }, this.clawG);
      this.carryTag = el('g', { opacity: 0 }, this.inside);
      this.carryRect = el('rect', { x: -28, y: 0, width: 56, height: 18, rx: 9, fill: '#ffd23f' }, this.carryTag);
      this.carryText = text(this.carryTag, 0, 13, '', { 'text-anchor': 'middle', 'font-family': "'Press Start 2P', monospace", 'font-size': 8, fill: '#1a0b2e' });
      this.drawClaw();
    }

    drawClaw() {
      const o = this.open;
      const spread = 8 + o * 14;
      this.armL.setAttribute('d', `M-10 10 Q${-spread - 12} 28 ${-spread + 2} ${50 - o * 6}`);
      this.armR.setAttribute('d', `M10 10 Q${spread + 12} 28 ${spread - 2} ${50 - o * 6}`);
      this.clawG.setAttribute('transform', `translate(${this.cx.toFixed(1)} ${this.cy.toFixed(1)}) rotate(${this.tilt.toFixed(1)})`);
      this.carriage.setAttribute('x', (this.cx - 22).toFixed(1));
      this.cable.setAttribute('x1', this.cx.toFixed(1)); this.cable.setAttribute('x2', this.cx.toFixed(1));
      this.cable.setAttribute('y1', 62); this.cable.setAttribute('y2', (this.cy).toFixed(1));
      if (this.held) {
        const p = this.held;
        const rad = (this.tilt * Math.PI) / 180;
        p.x = this.cx - Math.sin(rad) * 56; p.y = this.cy + 56 + p.r * 0.2 + (this.slip || 0);
        this.placePlush(p);
        this.carryTag.setAttribute('transform', `translate(${p.x.toFixed(1)} ${(p.y + p.r + 4).toFixed(1)})`);
      }
    }

    render() {
      this.plushG.innerHTML = ''; this.prizeG.innerHTML = '';
      this.prizeLabel.setAttribute('opacity', 1);
      const n = this.pool.length;
      const r = n > 10 ? 19 : n > 6 ? 22 : 26;
      const perRow = Math.max(1, Math.floor((GR - GL - 20) / (r * 2 + 6)));
      this.plushes = this.pool.map((name, i) => {
        const row = Math.floor(i / perRow), col = i % perRow;
        const inRow = Math.min(perRow, n - row * perRow);
        const span = (GR - GL - 20) / inRow;
        const x = GL + 10 + span * (col + 0.5) + (row % 2 ? span / 4 : 0) + (Math.random() - 0.5) * 8;
        const y = GB - r - 4 - row * (r * 1.5) + (col % 2 ? -6 : 0);
        const g = el('g', {});
        const p = { name, g, x, y, r, hx: x, hy: y, ph: Math.random() * 6 };
        this.drawPlush(p);
        return p;
      });
      // Back rows first.
      [...this.plushes].sort((a, b) => a.y - b.y).forEach((p) => this.plushG.appendChild(p.g));
    }

    drawPlush(p, parent) {
      const g = p.g, r = p.r, c = G.personColor(p.name);
      el('circle', { cx: 0, cy: 0, r, fill: c }, g);
      el('circle', { cx: -r * 0.3, cy: -r * 0.23, r: 2.5, fill: '#1a0b2e' }, g);
      el('circle', { cx: r * 0.3, cy: -r * 0.23, r: 2.5, fill: '#1a0b2e' }, g);
      text(g, 0, r * 0.45, fit(p.name, r > 22 ? 7 : 5), { 'text-anchor': 'middle', 'font-family': 'Inter, sans-serif', 'font-weight': 700, 'font-size': r > 22 ? 10 : 8.5, fill: '#1a0b2e' });
      this.placePlush(p);
      if (parent) parent.appendChild(g);
    }
    placePlush(p) { p.g.setAttribute('transform', `translate(${p.x.toFixed(1)} ${p.y.toFixed(1)}) rotate(${(p.rot || 0).toFixed(1)})`); }

    idle(now) {
      const chase = Math.floor(now / (this.running ? 120 : 400));
      this.lights.forEach((l, i) => l.setAttribute('opacity', (i + chase) % 3 === 0 ? 0.35 : 1));
      if (!this.plushes) return;
      for (const p of this.plushes) {
        if (p === this.held || p.falling) continue;
        p.rot = Math.sin(now / 600 + p.ph) * 3;
        this.placePlush(p);
      }
    }

    async moveTo(x, ms) {
      const x0 = this.cx;
      if (this.extras.joystick) this.sfx('motor', { dur: ms / 1000 });
      let lastBlip = 0;
      await this.tween(ms, (t) => {
        // A little joystick jitter on the way.
        const e = G.ease.inOutCubic(t);
        this.cx = G.lerp(x0, x, e) + Math.sin(t * 18) * 3 * (1 - t);
        if (this.extras.joystick && t - lastBlip > 0.18) { lastBlip = t; this.sfx('blip', { f: 520 + Math.random() * 300 }); }
        this.drawClaw();
      });
    }
    async lower(toY, ms) { const y0 = this.cy; await this.tween(ms, (t) => { this.cy = G.lerp(y0, toY, G.ease.inOutCubic(t)); this.drawClaw(); }); }
    async setOpen(v, ms) { const o0 = this.open; await this.tween(ms, (t) => { this.open = G.lerp(o0, v, t); this.drawClaw(); }); }
    async wobble(times, amp) {
      await this.tween(260 * times, (t) => { this.tilt = Math.sin(t * Math.PI * 2 * times) * amp * (1 - t * 0.5); this.drawClaw(); });
      this.tilt = 0; this.drawClaw();
    }

    async grab(p) {
      await this.moveTo(p.x, 900 + Math.abs(p.x - this.cx) * 4);
      const grabY = p.y - 56 - p.r * 0.2;
      await this.lower(grabY, 700);
      this.sfx('grab');
      await this.setOpen(0.15, 250);
      this.held = p;
      this.plushG.appendChild(p.g); // to front
    }

    async run(winner) {
      const ex = this.extras;
      this.running = true;
      this.credit.textContent = '00';
      this.sfx('coin');
      this.timeLabel.textContent = ex.tickets ? 'TICKETS' : 'TIME';
      this.timeText.textContent = ex.tickets ? '000' : '0:10';
      let secs = 10;
      const timer = setInterval(() => { if (!ex.tickets && secs > 0) { secs--; this.timeText.textContent = '0:' + String(secs).padStart(2, '0'); } }, 1000);
      try {
        const target = this.plushes.find((p) => p.name === winner);
        // Near miss: grab someone else first and let them slip.
        if (ex.wobble && this.plushes.length > 1) {
          const decoy = G.pick(this.plushes.filter((p) => p !== target));
          await this.grab(decoy);
          await this.lower(CLAW_TOP + 20, 700);
          if (!this.alive()) return;
          await this.wobble(3, 9);
          this.sfx('slip');
          const p = this.held; this.held = null;
          p.falling = true;
          const y0 = p.y, x0 = p.x;
          await this.setOpen(1, 160);
          await this.tween(700, (t) => { p.y = G.lerp(y0, p.hy, G.ease.outBounce(t)); p.x = G.lerp(x0, p.hx, t); this.placePlush(p); });
          p.falling = false;
          this.sfx('thud');
          await this.lower(CLAW_TOP, 400);
        }
        if (!this.alive()) return;
        await this.grab(target);
        this.carryText.textContent = fit(winner, 8).toUpperCase();
        const w = Math.max(56, this.carryText.textContent.length * 8 + 14);
        this.carryRect.setAttribute('x', -w / 2); this.carryRect.setAttribute('width', w);
        this.carryTag.setAttribute('opacity', 1);
        await this.lower(CLAW_TOP, 900);
        if (ex.wobble) { this.sfx('slip'); this.slip = 6; await this.wobble(1, 7); this.slip = 0; }
        await this.moveTo(GR - 30, 1100);
        if (!this.alive()) return;
        // Drop into the chute.
        const p = this.held; this.held = null; this.carryTag.setAttribute('opacity', 0);
        await this.setOpen(1, 160);
        const y0 = p.y;
        await this.tween(450, (t) => { p.y = G.lerp(y0, GB + 60, G.ease.inCubic(t)); this.placePlush(p); });
        p.g.remove();
        // Prize appears in the chute.
        this.prizeLabel.setAttribute('opacity', 0);
        const prize = { name: winner, g: el('g', {}), x: 431, y: 140, r: 28 };
        this.drawPlush(prize, this.prizeG);
        await this.tween(700, (t) => { prize.y = G.lerp(186, 258, G.ease.outBounce(t)); this.placePlush(prize); });
        this.sfx(ex.chime ? 'chime' : 'thud');
        if (ex.chime) this.sfx('chipfanfare');
        if (ex.tickets) await this.tickets();
      } finally {
        clearInterval(timer);
        this.running = false;
      }
    }

    async tickets() {
      const total = 100 + Math.floor(Math.random() * 9) * 50;
      const from = this.ctx.toPanel(431, 140);
      this.ctx.particles.burst('ticket', from.x, from.y, 18, { colors: ['#ffd23f', '#ff4fa3'], speed: 7, size: 7, max: 2 });
      let shown = 0;
      await this.tween(1200, (t) => {
        const v = Math.floor(total * t);
        if (v - shown >= 25) { shown = v; this.sfx('ticket'); }
        this.timeText.textContent = String(v).padStart(3, '0');
      });
    }

    reset() {
      this.held = null; this.slip = 0; this.tilt = 0; this.open = 1; this.cx = 110; this.cy = CLAW_TOP;
      this.carryTag.setAttribute('opacity', 0);
      this.credit.textContent = '01'; this.timeLabel.textContent = 'TIME'; this.timeText.textContent = '0:10';
      this.drawClaw();
      this.render();
    }
  }

  G.SCENES.claw = ClawScene;
})();
