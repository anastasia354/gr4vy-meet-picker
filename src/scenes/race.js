// Tuesday: horse race. Numbered lanes, random speed boosts, checkered finish.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el, text, fit } = G.fx;
  const TOP = 26, H = 330 - TOP, X0 = 96, X1 = 421; // horse x travels X0..X1 (nose hits the finish at 460)

  class RaceScene extends G.Scene {
    constructor(host, ctx) {
      super(host, ctx);
      this.build();
      this.addLoop((now) => this.idle(now));
    }

    build() {
      const s = this.svg;
      s.style.background = '#2f7a3d';
      el('rect', { width: 504, height: 330, fill: '#2f7a3d' }, s);
      this.laneG = el('g', {}, s);
      // Checkered finish line.
      const fin = el('g', {}, s);
      for (let i = 0; i < 20; i++) {
        el('rect', { x: i % 2 ? 470 : 460, y: TOP + i * 15.2, width: 10, height: 15.2, fill: '#fff' }, fin);
      }
      el('rect', { x: 460, y: TOP, width: 20, height: H, fill: '#111', 'fill-opacity': 0.12 }, fin);
      this.horseG = el('g', {}, s);
      el('rect', { width: 504, height: 26, fill: '#f6ecd2' }, s);
      text(s, 14, 18, 'THE TUESDAY STAKES', { 'font-family': 'Rye, serif', 'font-size': 14, fill: '#7a2a1f' });
      this.status = text(s, 490, 18, 'At the gate', { 'text-anchor': 'end', 'font-family': 'Inter, sans-serif', 'font-size': 11, fill: '#7a2a1f' });
      this.flash = el('rect', { width: 504, height: 330, fill: '#fff', opacity: 0, 'pointer-events': 'none' }, s);
      this.photo = el('g', { opacity: 0 }, s);
      el('rect', { x: 162, y: 140, width: 180, height: 34, rx: 6, fill: '#1a1a1a', 'fill-opacity': 0.85 }, this.photo);
      text(this.photo, 252, 163, 'PHOTO FINISH', { 'text-anchor': 'middle', 'font-family': 'Rye, serif', 'font-size': 17, fill: '#ffd166' });
    }

    render() {
      this.laneG.innerHTML = ''; this.horseG.innerHTML = '';
      const n = this.pool.length;
      this.horses = [];
      if (!n) return;
      const lh = H / n;
      const scale = Math.min(1, lh / 40);
      this.pool.forEach((name, i) => {
        const y = TOP + i * lh;
        if (i) el('line', { x1: 0, x2: 460, y1: y, y2: y, stroke: '#fff', 'stroke-opacity': 0.18 }, this.laneG);
        const cy = y + lh / 2;
        const bs = Math.min(1, lh / 30);
        el('rect', { x: 10, y: cy - 10 * bs, width: 22 * bs, height: 20 * bs, rx: 4, fill: '#f6ecd2' }, this.laneG);
        text(this.laneG, 10 + 11 * bs, cy + 4 * bs, String(i + 1), { 'text-anchor': 'middle', 'font-family': 'Rye, serif', 'font-size': 12 * bs, fill: '#7a2a1f' });
        const label = text(this.laneG, 14 + 26 * bs, cy + 4 * bs, fit(name, 9), { 'font-family': 'Inter, sans-serif', 'font-weight': 700, 'font-size': Math.min(12, 11 * bs + 2), fill: '#f6ecd2' });
        const g = el('g', {}, this.horseG);
        const inner = el('g', { transform: `scale(${scale})` }, g);
        const legs = this.drawHorse(inner, G.personColor(name));
        const boost = el('path', { d: 'M46 8 l9 5 l-9 5 z', fill: '#ffd166', opacity: 0 }, inner);
        const h = { name, g, legs, boost, label, y: cy - 16 * scale, x: X0, p: 0, scale, phase: Math.random() * 6 };
        this.horses.push(h);
        this.place(h, 0);
      });
    }

    drawHorse(g, silk) {
      const c = '#2a160b';
      el('path', { d: 'M7 13 Q0 15 2 25', stroke: c, 'stroke-width': 2.5, fill: 'none', 'stroke-linecap': 'round' }, g);
      el('ellipse', { cx: 20, cy: 16, rx: 13, ry: 7, fill: c }, g);
      el('path', { d: 'M28 12 L34 1 L39 4 L33 17 Z', fill: c }, g);
      el('ellipse', { cx: 38, cy: 5, rx: 6, ry: 3.2, fill: c, transform: 'rotate(20 38 5)' }, g);
      const legs = el('g', { stroke: c, 'stroke-width': 2.6, 'stroke-linecap': 'round' }, g);
      const ls = [el('line', {}, legs), el('line', {}, legs), el('line', {}, legs), el('line', {}, legs)];
      // Jockey
      el('path', { d: 'M17 9 L21 -1 L25 0 L23 10 Z', fill: silk }, g);
      el('circle', { cx: 23, cy: -4, r: 3.4, fill: silk }, g);
      return ls;
    }

    place(h, phase) {
      // Gallop: legs swing with the phase.
      const sw = Math.sin(phase), sw2 = Math.sin(phase + Math.PI);
      const L = [[11, 21, 6 + sw * 5, 30], [15, 22, 18 + sw2 * 4, 30], [25, 21, 22 + sw2 * 5, 30], [29, 21, 33 + sw * 5, 29]];
      h.legs.forEach((ln, i) => { ln.setAttribute('x1', L[i][0]); ln.setAttribute('y1', L[i][1]); ln.setAttribute('x2', L[i][2].toFixed(1)); ln.setAttribute('y2', L[i][3]); });
      const bob = phase ? Math.abs(Math.sin(phase)) * -1.5 : 0;
      h.g.setAttribute('transform', `translate(${h.x.toFixed(1)} ${(h.y + bob).toFixed(1)})`);
    }

    idle(now) {
      if (this.running || !this.horses) return;
      for (const h of this.horses) {
        const ph = Math.sin(now / 400 + h.phase) * 0.15;
        this.place(h, ph);
      }
    }

    plan(winner) {
      const SEG = 10;
      const plans = this.horses.map((h) => {
        const speeds = [];
        for (let i = 0; i < SEG; i++) speeds.push(0.7 + Math.random() * 0.6);
        // One or two speed boosts per horse.
        const boosts = new Set();
        const nb = 1 + (Math.random() < 0.5 ? 1 : 0);
        for (let i = 0; i < nb; i++) { const k = 1 + Math.floor(Math.random() * (SEG - 2)); speeds[k] *= 1.9; boosts.add(k); }
        const cum = [0];
        for (const v of speeds) cum.push(cum[cum.length - 1] + v);
        const total = cum[SEG];
        return { cum: cum.map((c) => c / total), boosts };
      });
      // Final positions when the winner crosses: everyone else just behind.
      const others = G.shuffle(this.horses.filter((h) => h.name !== winner));
      const targets = new Map();
      others.forEach((h, i) => targets.set(h, i === 0 ? 0.975 + Math.random() * 0.012 : 0.86 + Math.random() * 0.1));
      this.horses.forEach((h, i) => { h.plan = plans[i]; h.target = h.name === winner ? 1 : targets.get(h); });
    }

    posAt(h, s) {
      const SEG = 10;
      const k = Math.min(SEG - 1, Math.floor(s * SEG));
      const f = s * SEG - k;
      return G.lerp(h.plan.cum[k], h.plan.cum[k + 1], f) * h.target;
    }

    async run(winner) {
      const ex = this.extras;
      this.running = true;
      this.plan(winner);
      const wHorse = this.horses.find((h) => h.name === winner);
      this.status.textContent = 'On your marks';
      await this.wait(500);
      if (ex.bell) this.sfx('bell');
      if (ex.commentator) this.speak("And they're off!", { rate: 1.15 });
      const DUR = 6500;
      let s = 0, last = performance.now(), saidLead = false, saidStretch = false, hoofT = 0, slow = false;
      await new Promise((resolve) => {
        const stop = this.addLoop((now) => {
          const dt = Math.max(0, Math.min(200, now - last)); last = now;
          const nearEnd = ex.photo && this.posAt(wHorse, s) > 0.93;
          if (nearEnd && !slow) { slow = true; this.status.textContent = 'Photo finish…'; }
          s = Math.min(1, s + (dt / DUR) * (nearEnd ? 0.28 : 1));
          let leader = null;
          for (const h of this.horses) {
            const p = this.posAt(h, s);
            const k = Math.min(9, Math.floor(s * 10));
            h.x = X0 + (X1 - X0) * p;
            h.phase = (h.phase || 0) + dt * (nearEnd ? 0.006 : 0.022);
            h.boost.setAttribute('opacity', h.plan.boosts.has(k) ? 1 : 0);
            this.place(h, h.phase);
            if (!leader || p > leader.p) leader = h;
            h.p = p;
          }
          if (s < 0.5) this.status.textContent = 'Lap 1 of 2';
          else if (s < 0.85) this.status.textContent = 'Lap 2 of 2';
          else if (!slow) this.status.textContent = 'Final stretch!';
          if (ex.commentator && !saidLead && s > 0.45) { saidLead = true; this.speak(G.firstName(leader.name) + ' takes the lead!', { rate: 1.15 }); }
          if (ex.commentator && !saidStretch && s > 0.78) { saidStretch = true; this.speak('Down the stretch they come!', { rate: 1.2 }); }
          if (ex.hooves) { hoofT += dt; if (hoofT > 110) { hoofT = 0; this.sfx('hoof', { v: 0.5 + Math.random() * 0.4 }); } }
          if (s >= 1 || !this.alive()) { stop(); resolve(); }
        });
      });
      if (!this.alive()) return;
      for (const h of this.horses) h.boost.setAttribute('opacity', 0);
      wHorse.label.setAttribute('fill', '#ffd166');
      if (ex.photo) {
        this.sfx('flash');
        await this.tween(500, (t) => this.flash.setAttribute('opacity', (1 - t).toFixed(2)));
        this.photo.setAttribute('opacity', 1);
        await this.wait(900);
        this.photo.setAttribute('opacity', 0);
      }
      this.status.textContent = 'Winner: ' + winner;
      this.sfx('cheer');
      this.sfx('fanfare', { notes: ['G4', 'C5', 'E5', 'G5'] });
      if (ex.commentator) this.speak(G.firstName(winner) + ' wins by a nose!', { rate: 1.1 });
      // The rest trot over the line.
      const starts = this.horses.map((h) => h.x);
      await this.tween(900, (t) => {
        this.horses.forEach((h, i) => { if (h !== wHorse) { h.x = G.lerp(starts[i], X1 + 4, G.ease.outCubic(t)); h.phase += 0.3; this.place(h, h.phase); } });
      });
      this.running = false;
    }

    reset() { this.running = false; this.status.textContent = 'At the gate'; this.photo.setAttribute('opacity', 0); this.render(); }
  }

  G.SCENES.race = RaceScene;
})();
