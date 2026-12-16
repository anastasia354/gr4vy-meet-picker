// Gr4vy: shared base for the five animated scenes (504 x 330 SVG stage).
(function () {
  const G = (globalThis.Gravy = globalThis.Gravy || {});
  const { el } = G.fx;

  class Scene {
    // ctx: { audio, particles, toPanel(x,y), extras() -> {id:bool}, colors, theme, day }
    constructor(host, ctx) {
      this.host = host;
      this.ctx = ctx;
      this.token = { cancelled: false };
      this.svg = el('svg', { width: 504, height: 330, viewBox: '0 0 504 330', role: 'img', 'aria-label': 'Animated picker scene', class: 'g-scene' });
      host.appendChild(this.svg);
      this.pool = [];
      this._loops = new Set();
      this._raf = null;
      this._tick = this._tick.bind(this);
    }
    get extras() { return this.ctx.extras(); }
    get audio() { return this.ctx.audio; }
    sfx(name, opts) { if (!this.token.cancelled) this.audio.sfx(name, opts); }
    speak(text, opts) { if (!this.token.cancelled) this.audio.speak(text, opts); }

    // Per-frame callbacks for idle and running animation.
    addLoop(fn) { this._loops.add(fn); if (!this._raf) this._raf = requestAnimationFrame(this._tick); return () => this._loops.delete(fn); }
    _tick(now) {
      this._raf = null;
      if (this.token.cancelled) return;
      for (const fn of this._loops) { try { fn(now); } catch (e) { console.error('[Gr4vy] frame error', e); this._loops.delete(fn); } }
      if (this._loops.size) this._raf = requestAnimationFrame(this._tick);
    }
    tween(ms, fn) { return G.tween(ms, fn, this.token); }
    wait(ms) { return new Promise((r) => setTimeout(() => r(!this.token.cancelled), ms)); }
    alive() { return !this.token.cancelled; }

    setPool(pool) { this.pool = pool.slice(); this.render(); }
    render() {}
    async run() {}
    destroy() {
      this.token.cancelled = true;
      if (this._raf) cancelAnimationFrame(this._raf);
      this._loops.clear();
      this.svg.remove();
    }
  }

  G.Scene = Scene;
  G.SCENES = G.SCENES || {};
})();
