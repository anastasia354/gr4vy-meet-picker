// Gr4vy: particle effects on a canvas (confetti, coins, smoke, sparks) and small SVG helpers.
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const NS = 'http://www.w3.org/2000/svg';

  function el(tag, attrs = {}, parent) {
    const e = document.createElementNS(NS, tag);
    for (const k in attrs) if (attrs[k] != null) e.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(e);
    return e;
  }
  function text(parent, x, y, str, attrs = {}) {
    const t = el('text', { x, y, ...attrs }, parent);
    t.textContent = str;
    return t;
  }
  // Shorten a name so it fits a pill.
  function fit(name, max) { name = String(name); return name.length > max ? name.slice(0, max - 1) + '…' : name; }

  class Particles {
    constructor(canvas) {
      this.canvas = canvas;
      this.ctx = canvas.getContext('2d');
      this.items = [];
      this.running = false;
      this.emitters = [];
    }
    resize(w, h) {
      const dpr = window.devicePixelRatio || 1;
      this.w = w; this.h = h;
      this.canvas.width = w * dpr; this.canvas.height = h * dpr;
      this.canvas.style.width = w + 'px'; this.canvas.style.height = h + 'px';
      this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    }
    clear() { this.items = []; this.emitters = []; this.ctx.clearRect(0, 0, this.w || 0, this.h || 0); }
    // Frees the canvas's pixel buffer (about 10 MB on a high-DPI screen) while nothing is shown.
    // The on-screen size comes from CSS, so the layout doesn't change.
    release() { this.clear(); this.canvas.width = 0; this.canvas.height = 0; this.w = this.h = 0; }

    spawn(kind, x, y, o = {}) {
      const p = { kind, x, y, vx: o.vx || 0, vy: o.vy || 0, life: 0, max: o.max || 3, rot: Math.random() * 6.28, vr: (Math.random() - 0.5) * 0.3, size: o.size || 8, color: o.color || '#fff', g: o.g == null ? 0.18 : o.g, drag: o.drag || 0.995 };
      this.items.push(p);
      this._start();
      return p;
    }
    burst(kind, x, y, n, o = {}) {
      const colors = o.colors || ['#ff3cac', '#ffd700', '#2bd2ff', '#fff'];
      for (let i = 0; i < n; i++) {
        const a = (o.angle == null ? -Math.PI / 2 : o.angle) + (Math.random() - 0.5) * (o.spread || Math.PI * 1.2);
        const sp = (o.speed || 9) * (0.4 + Math.random() * 0.8);
        this.spawn(kind, x, y, { vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, color: colors[i % colors.length], size: (o.size || 8) * (0.6 + Math.random() * 0.8), max: o.max || 3.5, g: o.g, drag: o.drag });
      }
    }
    // Continuous emitter: fn() is called every frame for ms.
    emit(ms, fn) { this.emitters.push({ until: performance.now() + ms, fn }); this._start(); }

    _start() {
      if (this.running) return;
      this.running = true;
      let last = performance.now();
      const frame = (now) => {
        const dt = Math.min(0.05, (now - last) / 1000); last = now;
        this.emitters = this.emitters.filter((e) => { if (now < e.until) { e.fn(); return true; } return false; });
        this._step(dt);
        if (this.items.length || this.emitters.length) requestAnimationFrame(frame);
        else { this.running = false; this.ctx.clearRect(0, 0, this.w, this.h); }
      };
      requestAnimationFrame(frame);
    }
    _step(dt) {
      const c = this.ctx;
      c.clearRect(0, 0, this.w, this.h);
      const k = dt * 60;
      this.items = this.items.filter((p) => {
        p.life += dt;
        p.vy += p.g * k; p.vx *= Math.pow(p.drag, k); p.vy *= Math.pow(p.drag, k);
        p.x += p.vx * k; p.y += p.vy * k; p.rot += p.vr * k;
        const fade = Math.max(0, 1 - p.life / p.max);
        if (fade <= 0 || p.y > this.h + 40) return false;
        c.save();
        c.translate(p.x, p.y);
        if (p.kind === 'confetti') {
          c.rotate(p.rot); c.scale(1, Math.cos(p.life * 8 + p.rot));
          c.globalAlpha = Math.min(1, fade * 2); c.fillStyle = p.color;
          c.fillRect(-p.size / 2, -p.size / 4, p.size, p.size / 2);
        } else if (p.kind === 'coin') {
          const sx = Math.abs(Math.cos(p.life * 7 + p.rot));
          c.globalAlpha = Math.min(1, fade * 2);
          c.scale(Math.max(0.15, sx), 1);
          c.fillStyle = '#b8862b'; c.beginPath(); c.ellipse(0, 1.5, p.size, p.size, 0, 0, 6.29); c.fill();
          c.fillStyle = '#e6b450'; c.beginPath(); c.ellipse(0, 0, p.size, p.size, 0, 0, 6.29); c.fill();
          c.fillStyle = '#ffe7a3'; c.beginPath(); c.ellipse(-p.size * 0.25, -p.size * 0.25, p.size * 0.45, p.size * 0.45, 0, 0, 6.29); c.fill();
        } else if (p.kind === 'smoke') {
          const r = p.size * (1 + p.life * 2.2);
          c.globalAlpha = 0.55 * fade; c.fillStyle = p.color;
          c.beginPath(); c.arc(0, 0, r, 0, 6.29); c.fill();
        } else if (p.kind === 'spark' || p.kind === 'star') {
          c.globalAlpha = fade; c.fillStyle = p.color;
          c.rotate(p.rot);
          const s = p.size;
          c.beginPath();
          for (let i = 0; i < 8; i++) { const r = i % 2 ? s * 0.35 : s; const a = (i / 8) * 6.283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
          c.fill();
        } else if (p.kind === 'ticket') {
          c.rotate(p.rot * 0.3); c.globalAlpha = fade; c.fillStyle = p.color;
          c.fillRect(-p.size, -p.size / 2, p.size * 2, p.size); c.fillStyle = '#1a0b2e';
          c.fillRect(-p.size * 0.6, -1, p.size * 1.2, 2);
        }
        c.restore();
        return true;
      });
    }
  }

  G.fx = { el, text, fit, Particles, NS };
})();
