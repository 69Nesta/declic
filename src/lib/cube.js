// Modèle du cube : 54 autocollants, ordre des faces U R F D L B (lecture ligne par ligne).
// Un état est un tableau de 54 lettres ; la lettre est la couleur, nommée d'après sa face d'origine.
export const FACES = 'URFDLB';
export const COLOR = {
  U: { name: 'jaune', hex: '#ffd60a' }, R: { name: 'orange', hex: '#ff8a00' },
  F: { name: 'vert', hex: '#12a150' }, D: { name: 'blanc', hex: '#ffffff' },
  L: { name: 'rouge', hex: '#cf0a2c' }, B: { name: 'bleu', hex: '#1257d6' },
};
export const NORMAL = { U: [0, 1, 0], R: [1, 0, 0], F: [0, 0, 1], D: [0, -1, 0], L: [-1, 0, 0], B: [0, 0, -1] };

const at = {
  U: (r, c) => [c - 1, 1, r - 1], D: (r, c) => [c - 1, -1, 1 - r],
  F: (r, c) => [c - 1, 1 - r, 1], B: (r, c) => [1 - c, 1 - r, -1],
  R: (r, c) => [1, 1 - r, 1 - c], L: (r, c) => [-1, 1 - r, c - 1],
};
export const FACELETS = [...FACES].flatMap(f =>
  Array.from({ length: 9 }, (_, i) => ({ face: f, pos: at[f](i / 3 | 0, i % 3), n: NORMAL[f] })));

export const dot = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
// Quart de tour horaire vu depuis l'extérieur de la face n
const quarter = (v, n) => { const k = dot(v, n), c = cross(v, n); return [0, 1, 2].map(i => c[i] + n[i] * k); };
const key = (p, n) => p.map(x => x + 0).join() + '|' + n.map(x => x + 0).join();
const INDEX = new Map(FACELETS.map((f, i) => [key(f.pos, f.n), i]));

const PERM = {};
for (const base of [...FACES, 'y']) {
  const n = base === 'y' ? NORMAL.U : NORMAL[base];
  const p = FACELETS.map((f, i) =>
    base === 'y' || dot(f.pos, n) === 1 ? INDEX.get(key(quarter(f.pos, n), quarter(f.n, n))) : i);
  const twice = p.map(i => p[i]);
  PERM[base] = p; PERM[base + '2'] = twice; PERM[base + "'"] = twice.map(i => p[i]);
}

export const solved = () => [...FACES].flatMap(f => Array(9).fill(f));
export function move(state, m) {
  const p = PERM[m], out = Array(54);
  for (let i = 0; i < 54; i++) out[p[i]] = state[i];
  return out;
}
export const parse = alg => alg.split(/\s+/).filter(Boolean);
export const apply = (state, alg) => (Array.isArray(alg) ? alg : parse(alg)).reduce(move, state);
export const inverse = m => m.endsWith('2') ? m : m.endsWith("'") ? m[0] : m + "'";
export const centerOf = (state, face) => state[FACES.indexOf(face) * 9 + 4];
export const faceOfCenter = (state, color) => [...FACES].find(f => centerOf(state, f) === color);
export const isSolved = s => s.every((c, i) => c === s[(i / 9 | 0) * 9 + 4]);

// Emplacements : groupes d'autocollants partageant la même position. Coins rangés dans un sens de rotation constant.
const groups = new Map();
FACELETS.forEach((f, i) => { const k = f.pos.join(); groups.set(k, [...(groups.get(k) || []), i]); });
const rank = i => 'UDFBRL'.indexOf(FACELETS[i].face);
export const SLOTS = [...groups.values()].map(g => {
  g = [...g].sort((a, b) => rank(a) - rank(b));
  if (g.length === 3 && dot(cross(FACELETS[g[0]].n, FACELETS[g[1]].n), FACELETS[g[2]].n) < 0) g = [g[0], g[2], g[1]];
  return g;
});
export const EDGES = SLOTS.filter(s => s.length === 2);
export const CORNERS = SLOTS.filter(s => s.length === 3);
export const SLOT_OF = Array(54);
SLOTS.forEach(s => s.forEach(i => { SLOT_OF[i] = s; }));

const same = (slot, state, colors) => slot.length === colors.length && colors.every(c => slot.some(i => state[i] === c));
// Faces où se trouvent les autocollants d'une pièce, dans l'ordre des couleurs demandées
export function locate(state, colors) {
  const slot = SLOTS.find(s => same(s, state, colors));
  return colors.map(c => FACELETS[slot.find(i => state[i] === c)].face);
}
// Autocollants de l'emplacement où la pièce devra finir
export function goalOf(state, colors) {
  const faces = colors.map(c => faceOfCenter(state, c));
  return SLOTS.find(s => s.length === faces.length && faces.every(f => s.some(i => FACELETS[i].face === f)));
}
export const pieceSolved = (state, colors) => locate(state, colors).every((f, i) => centerOf(state, f) === colors[i]);

export function scramble(n = 25) {
  const out = []; let last = '', prev = '';
  const axis = f => 'URF'.indexOf(f) < 0 ? 'DLB'.indexOf(f) : 'URF'.indexOf(f);
  while (out.length < n) {
    const f = FACES[Math.random() * 6 | 0];
    if (f === last || (prev && axis(f) === axis(last) && axis(last) === axis(prev))) continue;
    out.push(f + ['', "'", '2'][Math.random() * 3 | 0]); prev = last; last = f;
  }
  return out;
}

const CASES = { U: 'jaunes', R: 'orange', F: 'vertes', D: 'blanches', L: 'rouges', B: 'bleues' };
const parity = p => { let n = 0; for (let i = 0; i < p.length; i++) for (let j = 0; j < i; j++) if (p[j] > p[i]) n++; return n % 2; };
const names = cs => cs.map(c => COLOR[c].name).join('-');
// Renvoie { ok } ou { ok:false, msg, bad:[autocollants suspects] }
export function validate(state) {
  if (state.some(c => !c)) return { ok: false, msg: 'Il reste des cases à colorier.', bad: [] };
  for (const f of FACES) {
    const n = state.filter(c => c === f).length;
    if (n !== 9) return { ok: false, msg: `Cases ${CASES[f]} : ${n} au lieu de 9.`, bad: [] };
  }
  const home = solved(), perm = { 2: [], 3: [] }; let twist = 0, flip = 0;
  for (const slots of [EDGES, CORNERS]) for (const s of slots) {
    const cols = s.map(i => state[i]), size = s.length;
    const label = size === 2 ? 'arête' : 'coin';
    let id = -1, turn = 0;
    slots.forEach((h, k) => {
      for (let t = 0; t < size; t++) if (h.every((x, j) => home[x] === cols[(j + t) % size])) { id = k; turn = t; }
    });
    if (id < 0) return { ok: false, bad: s, msg: `Aucun cube n'a de pièce ${names(cols)} disposée ainsi. Vérifie l'${label === 'coin' ? 'angle' : 'arête'} entouré${label === 'coin' ? '' : 'e'}.` };
    if (perm[size].includes(id)) {
      const twin = slots[perm[size].indexOf(id)];
      return { ok: false, bad: [...s, ...twin], msg: `La pièce ${names(cols)} apparaît deux fois. L'une des deux est mal recopiée.` };
    }
    perm[size].push(id);
    if (size === 2) flip += turn; else twist += turn;
  }
  const why = ' Si les couleurs sont bien recopiées, le cube a été remonté de travers : aucun mouvement ne peut le réparer, il faut ';
  if (twist % 3) return { ok: false, bad: [], msg: 'Un coin est tourné sur lui-même.' + why + 'pivoter un coin à la main.' };
  if (flip % 2) return { ok: false, bad: [], msg: 'Une arête est retournée.' + why + 'démonter une arête et la remettre à l\'endroit.' };
  if (parity(perm[2]) !== parity(perm[3])) return { ok: false, bad: [], msg: 'Deux pièces sont échangées.' + why + 'démonter deux arêtes et les échanger.' };
  return { ok: true };
}

export const SAY = {
  U: 'Tourne le haut vers la gauche', "U'": 'Tourne le haut vers la droite', U2: 'Tourne le haut de deux crans',
  D: 'Tourne le bas vers la droite', "D'": 'Tourne le bas vers la gauche', D2: 'Tourne le bas de deux crans',
  R: 'Tourne la droite vers le haut', "R'": 'Tourne la droite vers le bas', R2: 'Tourne la droite de deux crans',
  L: 'Tourne la gauche vers le bas', "L'": 'Tourne la gauche vers le haut', L2: 'Tourne la gauche de deux crans',
  F: "Tourne l'avant dans le sens d'une montre", "F'": "Tourne l'avant à l'envers d'une montre", F2: "Tourne l'avant de deux crans",
  B: "Tourne l'arrière : son haut part à gauche", "B'": "Tourne l'arrière : son haut part à droite", B2: "Tourne l'arrière de deux crans",
  y: 'Tourne tout le cube vers la gauche', "y'": 'Tourne tout le cube vers la droite', y2: 'Fais faire un demi-tour à tout le cube',
};
// Sens du geste, vu de face
export const SIGN = { U: '←', "U'": '→', D: '→', "D'": '←', R: '↑', "R'": '↓', L: '↓', "L'": '↑', F: '↻', "F'": '↺', B: '↺', "B'": '↻', y: '←', "y'": '→' };
export const signOf = m => m.endsWith('2') ? '×2' : SIGN[m];
