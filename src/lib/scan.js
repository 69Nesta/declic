// Lecture des couleurs. Aucune image n'est conservée ni envoyée : on ne garde que 9 couleurs par face.
import { FACES, validate } from './cube.js';

const lin = v => (v /= 255) <= .04045 ? v / 12.92 : ((v + .055) / 1.055) ** 2.4;
export function toLab([r, g, b]) {
  const [R, G, B] = [r, g, b].map(lin), f = t => t > .008856 ? Math.cbrt(t) : 7.787 * t + 16 / 116;
  const x = f((.4124 * R + .3576 * G + .1805 * B) / .95047), y = f(.2126 * R + .7152 * G + .0722 * B), z = f((.0193 * R + .1192 * G + .9505 * B) / 1.08883);
  return [116 * y - 16, 500 * (x - y), 200 * (y - z)];
}
// La clarté change avec les ombres : elle compte moins que la teinte
export const gap = (a, b) => Math.hypot((a[0] - b[0]) * .5, a[1] - b[1], a[2] - b[2]);
const TYPICAL = Object.fromEntries(Object.entries({ U: [225, 205, 40], R: [240, 115, 30], F: [30, 150, 75], D: [215, 218, 222], L: [180, 25, 35], B: [25, 75, 175] }).map(([k, v]) => [k, toLab(v)]));

// Couleur la plus proche, en se servant des centres déjà scannés sous la lumière de la pièce
export function guess(lab, seen = {}) {
  return [...FACES].map(c => [c, gap(lab, seen[c] || TYPICAL[c])]).sort((a, b) => a[1] - b[1])[0][0];
}

const mid = list => list.sort((a, b) => a - b)[list.length >> 1];
// Lit la grille 3×3 dans une image carrée. `box` : marge de la grille, en fraction du côté.
export function readFace({ data, width: W }, box = .11) {
  const x0 = W * box, size = W * (1 - 2 * box) / 3, L = new Float32Array(W * W);
  for (let i = 0; i < L.length; i++) L[i] = (data[i * 4] * 3 + data[i * 4 + 1] * 6 + data[i * 4 + 2]) / 10;
  const cells = [], light = []; let rough = 0;
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) {
    const ch = [[], [], []], l = [], cx = x0 + (c + .5) * size, cy = x0 + (r + .5) * size, h = size * .24;
    for (let y = Math.round(cy - h); y < cy + h; y += 2) for (let x = Math.round(cx - h); x < cx + h; x += 2) {
      const i = y * W + x; l.push(L[i]); for (let k = 0; k < 3; k++) ch[k].push(data[i * 4 + k]);
    }
    const m = mid(l); light.push(m); cells.push(toLab(ch.map(mid)));
    if (l.filter(v => Math.abs(v - m) > 28).length > l.length * .3) rough++;
  }
  // Un cube a des séparations entre ses cases ; un mur uni n'en a pas
  let borders = 0;
  const line = (at, from, across) => { // point le plus sombre en traversant la frontière
    let best = 255;
    for (let d = -size * .2; d <= size * .2; d++) {
      const v = []; for (let t = size * .3; t < size * .7; t += 2) { const a = Math.round(at + d), b = Math.round(from + t); v.push(across ? L[b * W + a] : L[a * W + b]); }
      best = Math.min(best, mid(v));
    }
    return best;
  };
  for (let r = 0; r < 3; r++) for (let c = 0; c < 3; c++) for (const [dr, dc] of [[0, 1], [1, 0]]) {
    if (r + dr > 2 || c + dc > 2) continue;
    const a = r * 3 + c, b = a + dr * 3 + dc, dark = line(x0 + (dc ? c + 1 : r + 1) * size, x0 + (dc ? r : c) * size, dc);
    if (gap(cells[a], cells[b]) > 25 || Math.min(light[a], light[b]) - dark > 14) borders++;
  }
  return { cells, sharp: borders >= 9 && rough <= 1 };
}

// Affectation de coût minimal (algorithme hongrois) : assign[ligne] = colonne
function assign(cost) {
  const n = cost.length, u = Array(n + 1).fill(0), v = Array(n + 1).fill(0), p = Array(n + 1).fill(0), way = Array(n + 1).fill(0);
  for (let i = 1; i <= n; i++) {
    p[0] = i; let j0 = 0; const min = Array(n + 1).fill(Infinity), used = Array(n + 1).fill(false);
    do {
      used[j0] = true; let d = Infinity, j1 = 0;
      for (let j = 1; j <= n; j++) if (!used[j]) {
        const c = cost[p[j0] - 1][j - 1] - u[p[j0]] - v[j];
        if (c < min[j]) { min[j] = c; way[j] = j0; }
        if (min[j] < d) { d = min[j]; j1 = j; }
      }
      for (let j = 0; j <= n; j++) if (used[j]) { u[p[j]] += d; v[j] -= d; } else min[j] -= d;
      j0 = j1;
    } while (p[j0]);
    do { const j = way[j0]; p[j0] = p[j]; j0 = j; } while (j0);
  }
  const out = Array(n); for (let j = 1; j <= n; j++) out[p[j] - 1] = j - 1;
  return out;
}

const CW = [6, 3, 0, 7, 4, 1, 8, 5, 2];
const TURNS = [0, 1, 2, 3].map(k => { let a = [0, 1, 2, 3, 4, 5, 6, 7, 8]; while (k--) a = CW.map(i => a[i]); return a; });
// Si une face a été présentée de travers, une seule combinaison de rotations redonne un cube possible
function straighten(state) {
  const found = []; let least = 7;
  for (let n = 0; n < 4096; n++) {
    const t = [0, 1, 2, 3, 4, 5].map(f => n >> (2 * f) & 3), count = t.filter(Boolean).length;
    if (count > least) continue;
    const s = t.flatMap((k, f) => TURNS[k].map(i => state[f * 9 + i]));
    if (!validate(s).ok) continue;
    if (count < least) { least = count; found.length = 0; }
    if (!found.some(x => x.state.join() === s.join())) found.push({ state: s, turned: [...FACES].filter((_, f) => t[f]) });
  }
  return found.length === 1 ? found[0] : null;
}

// faces : { U: [9 couleurs Lab], ... } → { state, ok, turned, doubt }
export function readCube(faces) {
  const labs = [...FACES].flatMap(f => faces[f]), cells = labs.map((_, i) => i).filter(i => i % 9 !== 4);
  let refs = [...FACES].map((_, f) => labs[f * 9 + 4]), state;
  // Chaque couleur occupe exactement 9 cases : on répartit toutes les cases ensemble plutôt qu'une par une
  for (let round = 0; round < 4; round++) {
    const got = assign(cells.map(i => Array.from({ length: 48 }, (_, k) => gap(labs[i], refs[k / 8 | 0]) ** 2)));
    state = labs.map((_, i) => FACES[i / 9 | 0]); cells.forEach((i, k) => { state[i] = FACES[got[k] / 8 | 0]; });
    refs = [...FACES].map(c => { const own = labs.filter((_, i) => state[i] === c); return [0, 1, 2].map(k => own.reduce((s, l) => s + l[k], 0) / own.length); });
  }
  const doubt = cells.filter(i => {
    const own = gap(labs[i], refs[FACES.indexOf(state[i])]), other = Math.min(...refs.filter((_, k) => FACES[k] !== state[i]).map(r => gap(labs[i], r)));
    return own > other * .7;
  });
  if (validate(state).ok) return { state, ok: true, turned: [], doubt };
  const fixed = straighten(state);
  return fixed ? { ...fixed, ok: true, doubt: [] } : { state, ok: false, turned: [], doubt };
}
