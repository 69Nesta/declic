// Rendu 3D du cube sur canvas, sans bibliothèque. Les faces cachées sont montrées en miroir, détachées du cube.
import { FACELETS, NORMAL, COLOR, SLOT_OF, dot, cross } from './cube.js';

const DIRS = Object.values(NORMAL), DIST = 11, GAP = 1.55;
const HOME = [0.62, 0.5];
const LIFT = 0.16, REST = 550, HOLD = 750; // aperçu en boucle : la tranche se détache, tourne, attend, puis revient au départ
const ease = t => t < .5 ? 2 * t * t : 1 - 2 * (1 - t) ** 2;
const axisOf = m => m[0] === 'y' ? NORMAL.U : NORMAL[m[0]];
const angleOf = m => m.endsWith('2') ? -Math.PI : m.endsWith("'") ? Math.PI / 2 : -Math.PI / 2;
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const add = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
function spin(v, n, t) { // rotation de t radians autour de n (Rodrigues)
  const c = Math.cos(t), s = Math.sin(t), x = cross(n, v), d = dot(n, v) * (1 - c);
  return [0, 1, 2].map(i => v[i] * c + x[i] * s + n[i] * d);
}
const basis = n => { const u = n[1] ? [1, 0, 0] : [0, 1, 0]; return [u, cross(n, u)]; };
const mix = (hex, to, k) => {
  const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), a = p(hex), b = p(to);
  return `rgb(${a.map((v, i) => Math.round(v + (b[i] - v) * k))})`;
};
const CUBIES = [];
for (const x of [-1, 0, 1]) for (const y of [-1, 0, 1]) for (const z of [-1, 0, 1]) CUBIES.push([x, y, z]);
const STICKER = new Map(FACELETS.map((f, i) => [f.pos.join() + '|' + f.n.join(), i]));

export class View {
  constructor(canvas) {
    this.c = canvas; this.x = canvas.getContext('2d');
    this.state = Array(54).fill(null); this.cam = [...HOME]; this.target = null;
    this.focus = []; this.goal = []; this.bad = []; this.arrow = null; this.demo = null; this.mask = null; this.hints = true; this.anim = null;
    this.ro = new ResizeObserver(() => this.draw()); this.ro.observe(canvas);
    this.theme = matchMedia('(prefers-color-scheme: dark)'); this.onTheme = () => this.draw(); this.theme.addEventListener('change', this.onTheme);
    let last = null;
    this.off = new AbortController(); const on = { signal: this.off.signal };
    canvas.addEventListener('pointerdown', e => { last = [e.clientX, e.clientY]; this.target = null; canvas.setPointerCapture(e.pointerId); }, on);
    canvas.addEventListener('pointermove', e => {
      if (!last) return;
      this.cam[0] -= (e.clientX - last[0]) * 0.01;
      this.cam[1] = Math.max(-1.4, Math.min(1.4, this.cam[1] + (e.clientY - last[1]) * 0.01));
      last = [e.clientX, e.clientY]; this.draw();
    }, on);
    for (const t of ['pointerup', 'pointercancel']) canvas.addEventListener(t, () => { last = null; }, on);
    canvas.addEventListener('dblclick', () => this.look(), on);
  }
  destroy() { this.off.abort(); this.ro.disconnect(); this.theme.removeEventListener('change', this.onTheme); cancelAnimationFrame(this.raf); this.raf = 0; this.anim = null; }
  set(props) { this.finish(); if (props.demo && props.demo !== this.demo) this.demo0 = performance.now(); Object.assign(this, props); this.draw(); }
  look(a = HOME[0], p = HOME[1]) {
    // Chemin le plus court autour du cube
    this.cam[0] = a + Math.atan2(Math.sin(this.cam[0] - a), Math.cos(this.cam[0] - a));
    this.target = [a, p]; this.draw();
  }
  finish() { if (this.anim) { const d = this.anim.done; this.anim = null; d(); } }
  // Anime le mouvement m, puis affiche l'état `next`
  turn(m, next, ms = 380) {
    this.finish();
    if (calm()) ms = Math.min(ms, 120);
    return new Promise(res => {
      this.anim = { n: axisOf(m), a: angleOf(m), all: m[0] === 'y', t0: performance.now(), ms: m.endsWith('2') ? ms * 1.4 : ms, done: () => { this.state = next; res(); } };
      this.draw();
    });
  }
  draw() { if (!this.raf) this.raf = requestAnimationFrame(t => { this.raf = 0; this.paint(t); }); }

  paint(now) {
    const { c, x } = this, w = c.clientWidth, h = c.clientHeight;
    if (!w || !h) { this.finish(); return; }
    const dpr = Math.min(devicePixelRatio || 1, 3);
    if (c.width !== Math.round(w * dpr) || c.height !== Math.round(h * dpr)) { c.width = Math.round(w * dpr); c.height = Math.round(h * dpr); }
    let angle = 0;
    if (this.anim) {
      const t = Math.min(1, Math.max(0, (now - this.anim.t0) / this.anim.ms));
      if (t >= 1) this.finish(); else angle = this.anim.a * ease(t);
    }
    const demo = !this.anim && this.demo && !calm() ? this.demo : null; let lift = 0;
    if (demo) {
      const twice = demo.endsWith('2'), turn = twice ? 1500 : 850, t = Math.max(0, now - this.demo0) % (REST + turn + HOLD);
      const k = Math.min(1, Math.max(0, (t - REST) / turn));
      // Un demi-tour se montre en deux crans distincts
      angle = angleOf(demo) * (twice ? (ease(Math.min(1, k * 2.2)) + ease(Math.max(0, k * 2.2 - 1.2))) / 2 : ease(k));
      lift = demo[0] === 'y' ? 0 : LIFT * ease(Math.min(1, t / 300));
    }
    if (this.target) {
      const d = this.target.map((v, i) => v - this.cam[i]);
      if (Math.hypot(...d) < 0.004) { this.cam = this.target; this.target = null; }
      else this.cam = this.cam.map((v, i) => v + d[i] * 0.18);
    }
    const css = getComputedStyle(c);
    this.ink = css.getPropertyValue('--mark').trim(); this.halo = css.getPropertyValue('--halo').trim();
    this.dim = css.getPropertyValue('--dim').trim();

    const [a, p] = this.cam, ca = Math.cos(a), sa = Math.sin(a), cp = Math.cos(p), sp = Math.sin(p);
    const dir = [sa * cp, sp, ca * cp], right = [ca, 0, -sa], up = [-sa * sp, cp, -ca * sp];
    const cam = dir.map(v => v * DIST);
    const zoom = (this.hints ? Math.min(w / 7.4, h / 7.3) : Math.min(w, h) / 5.6) * DIST;
    const cx = w / 2, cy = h * (this.hints ? .46 : .5);
    const P = v => { const k = zoom / (DIST - dot(v, dir)); return [cx + dot(v, right) * k, cy - dot(v, up) * k]; };
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, w, h); x.lineJoin = x.lineCap = 'round';

    const n = this.anim?.n || (demo ? axisOf(demo) : NORMAL.U), all = this.anim ? this.anim.all : demo?.[0] === 'y';
    const slabAngle = s => all || s === 1 ? angle : 0, slabLift = s => s === 1 ? lift : 0;
    const quad = (o, u, v, r) => [[-1, -1], [1, -1], [1, 1], [-1, 1]].map(([i, j]) => P(add(add(o, u, i * r), v, j * r)));
    const path = pts => { x.beginPath(); pts.forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.closePath(); };
    const round = pts => {
      const L = (q, r, t) => [q[0] + (r[0] - q[0]) * t, q[1] + (r[1] - q[1]) * t];
      x.beginPath();
      pts.forEach((q, i) => {
        const before = L(q, pts[(i + 3) % 4], .2), after = L(q, pts[(i + 1) % 4], .2);
        x[i ? 'lineTo' : 'moveTo'](...before); x.quadraticCurveTo(...q, ...after);
      });
      x.closePath();
    };
    const sticker = (i, o, f, t, size, soft) => {
      const nn = t ? spin(f, n, t) : f, [u0, v0] = basis(f);
      const u = t ? spin(u0, n, t) : u0, v = t ? spin(v0, n, t) : v0;
      const pts = quad(o, u, v, size), col = this.state[i];
      round(pts);
      const shade = 0.05 * (1 - Math.max(0, dot(nn, [0.25, 0.9, 0.35])));
      const base = col ? COLOR[col].hex : this.dim;
      const off = col && this.mask && !this.mask(i, this.state);
      x.fillStyle = off ? '#4b4560' : mix(base, '#1b1230', soft ? .06 : shade);
      x.fill();
      if (soft) { x.strokeStyle = '#1b1230'; x.lineWidth = 1; x.stroke(); }
      const ring = (colr, lw, dash) => { x.setLineDash(dash || []); x.strokeStyle = colr; x.lineWidth = lw; x.stroke(); x.setLineDash([]); };
      const unit = zoom / DIST;
      if (!t && this.goal.includes(i) && !this.focus.includes(i)) { round(quad(o, u, v, size * .86)); ring(this.halo, unit * .13); ring(this.ink, unit * .07, [unit * .12, unit * .13]); }
      if (this.focus.includes(i) || this.bad.includes(i)) { round(quad(o, u, v, size * .9)); ring(this.halo, unit * .17); ring(this.ink, unit * .1); }
    };

    // Faces cachées, vues en miroir
    if (this.hints) FACELETS.forEach((f, i) => {
      const t = slabAngle(dot(f.pos, n)), nn = t ? spin(f.n, n, t) : f.n;
      const pos = add(t ? spin(f.pos, n, t) : f.pos, n, slabLift(dot(f.pos, n)));
      if (dot(nn, add(cam, add(pos, nn, .5), -1)) < 0) sticker(i, add(pos, nn, .5 + GAP), f.n, t, .4, true);
    });

    // Trois tranches le long de l'axe du mouvement, de la plus lointaine à la plus proche
    const side = dot(cam, n), order = side > .5 ? [-1, 0, 1] : side < -.5 ? [1, 0, -1] : [-1, 1, 0];
    for (const s of order) {
      const t = slabAngle(s);
      for (const q of CUBIES) {
        if (dot(q, n) !== s) continue;
        for (const f of DIRS) {
          const outer = dot(q, f) === 1;
          if (!outer && dot(f, n) === 0) continue; // collé à un voisin de la même tranche
          const o = add(q, f, .5), oo = add(t ? spin(o, n, t) : o, n, slabLift(s)), ff = t ? spin(f, n, t) : f;
          if (dot(ff, add(cam, oo, -1)) <= 0) continue;
          const [u, v] = basis(f).map(b => t ? spin(b, n, t) : b);
          path(quad(oo, u, v, .5)); x.fillStyle = x.strokeStyle = '#1b1230'; x.lineWidth = 1; x.fill(); x.stroke();
          if (outer) sticker(STICKER.get(q.join() + '|' + f.join()), oo, f, t, .43, false);
        }
      }
    }
    if (this.arrow && !this.anim) this.drawArrow(P, cam, zoom / DIST);
    if (this.anim || this.target || demo) this.draw();
  }

  drawArrow(P, cam, unit) {
    const m = this.arrow, whole = m[0] === 'y', n = whole ? NORMAL.U : NORMAL[m[0]], x = this.x;
    const seen = dot(n, add(cam, n, -1.5)) > 0;
    const o = n.map(v => v * (seen ? 1.52 + LIFT : 1.5 + GAP + LIFT)), r = whole ? 1.75 : 1.0;
    const sweep = m.endsWith('2') ? 4.4 : 2.3, sign = m.endsWith("'") ? 1 : -1;
    // Départ choisi pour que l'arc soit centré face au regard
    const flat = add(cam, n, -dot(cam, n)), len = Math.hypot(...flat) || 1;
    const mid = len < .5 ? basis(n)[0] : flat.map(v => v / len * r);
    const pt = t => P(add(o, spin(mid, n, sign * sweep * (t - .5))));
    const pts = Array.from({ length: 33 }, (_, i) => pt(i / 32));
    const [ex, ey] = pts[32], [bx, by] = pts[28], a = Math.atan2(ey - by, ex - bx), s = unit * .42;
    const draw = (col, lw, g) => {
      x.strokeStyle = x.fillStyle = col; x.lineWidth = lw;
      x.beginPath(); pts.slice(0, 31).forEach((q, i) => x[i ? 'lineTo' : 'moveTo'](...q)); x.stroke();
      x.beginPath(); x.moveTo(ex + Math.cos(a) * s * .5, ey + Math.sin(a) * s * .5);
      x.lineTo(ex + Math.cos(a + 2.4) * s, ey + Math.sin(a + 2.4) * s); x.lineTo(ex + Math.cos(a - 2.4) * s, ey + Math.sin(a - 2.4) * s);
      x.closePath(); x.fill(); x.lineWidth = g; x.stroke();
    };
    draw(this.halo, unit * .3, unit * .18); draw(this.ink, unit * .16, unit * .03);
  }
}
export const slotColors = (i, state) => SLOT_OF[i].map(k => state[k]);
