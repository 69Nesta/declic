// Solveur « pédagogue » : méthode couche par couche, raisonnée pièce par pièce.
// Il ne cherche pas le chemin le plus court mais celui dont chaque geste a une raison lisible.
import { COLOR, EDGES, CORNERS, FACELETS, solved, move, locate, centerOf, faceOfCenter, pieceSolved, isSolved } from './cube.js';

// `look` : angle de vue qui montre le mieux le résultat de l'étape
export const STAGES = [
  { short: 'Croix blanche', goal: 'Placer les 4 arêtes blanches autour du centre blanc, chacune alignée avec son centre de côté.', look: [0.62, -0.5] },
  { short: 'Coins blancs', goal: 'Placer les 4 coins blancs : la première couche est finie.', look: [0.62, -0.5] },
  { short: 'Couche du milieu', goal: 'Placer les 4 arêtes sans jaune entre les centres de côté.' },
  { short: 'Croix jaune', goal: 'Orienter les 4 arêtes du haut, jaune vers le ciel.' },
  { short: 'Arêtes du haut', goal: 'Aligner les 4 arêtes du haut avec leurs centres.' },
  { short: 'Coins du haut, position', goal: 'Mettre chaque coin du haut dans son angle, même s\'il est mal tourné.' },
  { short: 'Coins du haut, orientation', goal: 'Tourner chaque coin sur lui-même, jaune vers le ciel.' },
];

const SIDES = ['F', 'L', 'B', 'R']; // ordre suivi par une pièce du haut quand on fait U
const TURN = ['', '', '2', "'"];
const nm = c => COLOR[c].name;
const the = n => (n === 'orange' ? "l'" : 'le ') + n, cap = t => t[0].toUpperCase() + t.slice(1);
const home = solved();
const colorsOf = slots => slots.map(s => s.map(i => home[i]));
const E = colorsOf(EDGES), C = colorsOf(CORNERS);
export const PIECES = {
  cross: E.filter(p => p.includes('D')), corners: C.filter(p => p.includes('D')),
  middle: E.filter(p => !p.includes('D') && !p.includes('U')),
  topEdges: E.filter(p => p.includes('U')), topCorners: C.filter(p => p.includes('U')),
};
const allSolved = (s, list) => list.every(p => pieceSolved(s, p));
const cornerPlaced = (s, p) => locate(s, p).every(f => p.includes(centerOf(s, f)));
const yellowUp = (s, p) => locate(s, p)[p.indexOf('U')] === 'U';

export function stageDone(s, n) {
  const checks = [
    () => allSolved(s, PIECES.cross), () => allSolved(s, PIECES.corners), () => allSolved(s, PIECES.middle),
    () => PIECES.topEdges.every(p => yellowUp(s, p)), () => allSolved(s, PIECES.topEdges),
    () => PIECES.topCorners.every(p => cornerPlaced(s, p)), () => isSolved(s),
  ];
  for (let i = 0; i <= n; i++) if (!checks[i]()) return false;
  return true;
}

class Group {
  constructor(state, stage, piece = null) { this.start = this.s = state; this.stage = stage; this.piece = piece; this.moves = []; }
  do(m, why) { this.s = move(this.s, m); this.moves.push({ m, why }); return this; }
  // [[mouvement, raison], ...]
  run(list) { list.forEach(([m, w]) => this.do(m, w)); return this; }
  // Tourne la face du haut (U) ou tout le cube (y) pour amener ce qui est côté `from` vers `to`
  spin(axis, from, to, why) {
    const k = (SIDES.indexOf(to) - SIDES.indexOf(from) + 4) % 4;
    if (k) this.do(axis + TURN[k], why);
    return this;
  }
  hold(color, face, why) { return this.spin('y', faceOfCenter(this.s, color), face, why); }
  at(p = this.piece) { return locate(this.s, p); }
}
const shortest = list => list.reduce((a, b) => b.moves.length < a.moves.length ? b : a);

/* ---------- 1. Croix blanche ---------- */
function crossEdge(state, c) {
  const g = new Group(state, 0, ['D', c]), name = nm(c);
  g.title = `L'arête blanc-${name}`;
  const [w0, o0] = g.at();
  g.see = w0 === 'U' ? 'Elle est en haut, son blanc regarde le ciel : le cas facile.'
    : o0 === 'U' ? 'Elle est en haut, mais son blanc regarde sur le côté. Un demi-tour direct la poserait à l\'envers.'
    : w0 === 'D' ? 'Elle est déjà en bas, blanc dessous, mais au-dessus du mauvais centre.'
    : o0 === 'D' ? 'Elle est en bas, mais retournée : le blanc est sur le côté.'
    : 'Elle est dans l\'étage du milieu, coincée entre deux faces.';
  g.idea = w0 === 'U' ? `On l'aligne avec le centre ${name}, puis un demi-tour la descend sans la retourner.`
    : o0 === 'U' ? 'On la fait passer par l\'étage du milieu : ce détour change la face que regarde le blanc.'
    : w0 === 'D' || o0 === 'D' ? 'On la fait remonter. En haut, on peut la déplacer sans abîmer la croix, puis la redescendre au bon endroit.'
    : 'Il y a deux façons d\'en sortir. On choisit la face qui ne porte pas le blanc : c\'est elle qui envoie le blanc en haut ou en bas.';
  g.hold(c, 'F', `On met le centre ${name} devant. Un centre ne bouge jamais : c'est lui qui dit où va la pièce.`);
  for (let n = 0; !pieceSolved(g.s, g.piece); n++) {
    if (n > 8) throw new Error('croix');
    const [w, o] = g.at();
    if (w === 'U') {
      g.spin('U', o, 'F', `On amène l'arête au-dessus du centre ${name}. Tourner le haut ne touche pas la croix du bas.`);
      g.do('F2', `${cap(the(name))} de l'arête touche le centre ${name}. Un demi-tour la fait descendre, blanc vers le bas.`);
    } else if (o === 'U') {
      if (w === 'F' || w === 'B') g.do(w === 'F' ? "U'" : 'U', 'On la met sur le côté droit, juste à côté de sa destination.');
      const left = g.at()[0] === 'L', a = left ? 'L' : "R'";
      const busy = pieceSolved(g.s, ['D', centerOf(g.s, left ? 'L' : 'R')]);
      g.do(a, 'On la descend dans l\'étage du milieu. Le blanc regarde toujours sur le côté.' + (busy ? ' Une arête déjà rangée bouge : on la remettra juste après.' : ''));
      g.do(left ? "F'" : 'F', 'La face avant l\'emporte en bas, et cette fois le blanc finit dessous.');
      if (busy) g.do(left ? "L'" : 'R', 'On défait le premier geste : l\'arête déjà rangée revient à sa place.');
    } else if (w === 'D') {
      g.do(o + '2', 'Elle est sous le mauvais centre. Un demi-tour la remonte, blanc vers le ciel.');
    } else if (o === 'D') {
      g.do(w, 'Un quart de tour la sort du bas et la met dans l\'étage du milieu.');
    } else if (o === 'F') {
      const m = ['F', "F'"].find(x => locate(move(g.s, x), g.piece)[0] === 'D');
      g.do(m, `Coup de chance : ${the(name)} est déjà sur la face ${name}. Un quart de tour envoie le blanc directement dessous.`);
    } else {
      const m = [o, o + "'"].find(x => locate(move(g.s, x), g.piece)[0] === 'U');
      const busy = pieceSolved(g.s, ['D', centerOf(g.s, o)]);
      g.do(m, 'Cette face ne porte pas le blanc : en tournant, elle amène le blanc vers le ciel.' + (busy ? ' Une arête de la croix monte aussi, on s\'en occupe dans un instant.' : ''));
      g.spin('U', o, 'F', `On met l'arête à l'abri, pile au-dessus du centre ${name}.`);
      if (busy) g.do(m.length > 1 ? o : o + "'", 'On défait le geste d\'avant : la croix est réparée, et notre arête est restée en haut.');
    }
  }
  return g;
}

/* ---------- 2. Coins blancs ---------- */
function whiteCorner(state, p) {
  const g = new Group(state, 1, ['D', ...p]), names = p.map(nm).join('-');
  g.title = `Le coin blanc-${names}`;
  // Rangement droite/avant : l'emplacement tenu devant à droite
  const holdSlot = (faces, why) => {
    const from = SIDES.find((f, i) => faces.includes(f) && faces.includes(SIDES[(i + 3) % 4]));
    g.spin('y', from, 'F', why);
  };
  const low = g.at().includes('D');
  g.see = low ? 'Il est déjà en bas, mais mal placé ou mal tourné.'
    : g.at()[0] === 'U' ? 'Il est en haut, blanc vers le ciel : le cas le plus long.'
    : 'Il est en haut, et son blanc regarde sur le côté.';
  g.idea = low ? 'On le sort d\'abord vers le haut, puis on le range comme un coin normal.'
    : g.at()[0] === 'U' ? 'Impossible de le descendre directement : le blanc doit d\'abord regarder un côté. On le bascule, puis on le range.'
    : 'On écarte la case, on glisse le coin dedans, on referme. Le côté où est le blanc dit quelle face ouvre.';
  if (low) {
    holdSlot(g.at().filter(f => f !== 'D'), 'On met ce coin devant à droite, pour l\'avoir sous la main.');
    g.run([['R', 'La face droite le fait monter.'], ['U', 'On l\'éloigne de la colonne de droite.'], ["R'", 'La face droite redescend sans lui : la croix est intacte.']]);
  }
  holdSlot(p.map(c => faceOfCenter(g.s, c)), `On met l'angle ${names} devant à droite. Le geste sera ainsi toujours le même.`);
  for (let k = 0; k < 4; k++) {
    const m = ['', 'U', 'U2', "U'"][k], f = m ? locate(move(g.s, m), g.piece) : g.at();
    if (f.includes('F') && f.includes('R')) { if (m) g.do(m, 'On amène le coin juste au-dessus de sa case.'); break; }
  }
  if (g.at()[0] === 'U') g.run([
    ['R', 'Le blanc regarde le ciel. La face droite bascule le coin vers l\'arrière.'],
    ['U2', 'On le fait passer à l\'opposé, loin de la case.'],
    ["R'", 'On referme : la croix est réparée. Le blanc regarde maintenant un côté.'],
    ["U'", 'On ramène le coin au-dessus de sa case.'],
  ]);
  if (g.at()[0] === 'R') g.run([
    ['R', 'Le blanc est à droite. La face droite ouvre la case en la faisant monter.'],
    ['U', 'Le haut glisse le coin dans la case ouverte.'],
    ["R'", 'On referme : le coin descend avec sa case, blanc dessous.'],
  ]);
  else g.run([
    ["F'", 'Le blanc est devant. C\'est la face avant qui ouvre la case, le miroir du cas de droite.'],
    ["U'", 'Le haut glisse le coin dans la case ouverte.'],
    ['F', 'On referme : le coin descend avec sa case, blanc dessous.'],
  ]);
  return g;
}

/* ---------- 3. Couche du milieu ---------- */
const INSERT_R = [
  ['U', 'On écarte l\'arête du côté opposé à sa case.'],
  ['R', 'On ouvre la case : son coin blanc monte.'],
  ["U'", 'L\'arête revient devant, et le coin passe derrière.'],
  ["R'", 'On referme. Le coin revient se coller à l\'arête : ils forment une paire.'],
  ["U'", 'On décale la paire, le temps d\'ouvrir la case par l\'autre face.'],
  ["F'", 'On ouvre la case par l\'avant.'],
  ['U', 'La paire glisse dans la case ouverte.'],
  ['F', 'On referme : coin et arête descendent ensemble.'],
];
const mirror = { U: "U'", "U'": 'U', R: "L'", "R'": 'L', F: "F'", "F'": 'F' };
const INSERT_L = INSERT_R.map(([m, w]) => [mirror[m], w]);
function middleEdge(state, p) {
  const g = new Group(state, 2, p);
  g.title = `L'arête ${p.map(nm).join('-')}`;
  const high = g.at().includes('U');
  g.see = high ? 'Elle est en haut et n\'a pas de jaune : elle appartient donc à l\'étage du milieu.' : 'Elle est déjà au milieu, mais dans la mauvaise case ou à l\'envers.';
  g.idea = high ? 'On ne peut pas la descendre seule sans casser la couche blanche. On sort donc le coin voisin, on forme une paire, et on range les deux ensemble.'
    : 'On range n\'importe quelle arête à sa place : cela la fait sortir en haut. Ensuite c\'est le cas normal.';
  if (!high) {
    const f = g.at(), from = SIDES.find((x, i) => f.includes(x) && f.includes(SIDES[(i + 3) % 4]));
    g.spin('y', from, 'F', 'On met l\'arête à sortir devant à droite.');
    INSERT_R.forEach(([m], i) => g.do(m, i === 0 ? 'Même geste que pour ranger une arête, mais ici il sert à chasser celle qui est dans la case.' : i === 7 ? 'La couche blanche est refermée et notre arête est en haut.' : INSERT_R[i][1]));
  }
  const [a, b] = g.at(), side = a === 'U' ? p[1] : p[0], top = a === 'U' ? p[0] : p[1];
  g.hold(side, 'F', `La couleur de côté de l'arête est ${nm(side)} : on met ce centre devant.`);
  g.spin('U', g.at()[p.indexOf(side)], 'F', `On aligne ${the(nm(side))} de l'arête avec son centre.`);
  const right = centerOf(g.s, 'R') === top;
  g.idea += ` Le dessus de l'arête est ${nm(top)} : elle doit aller à ${right ? 'droite' : 'gauche'}.`;
  g.run(right ? INSERT_R : INSERT_L);
  return g;
}

/* ---------- 4. Croix jaune ---------- */
const FLIP = [
  ['F', 'La face avant amène une arête du haut dans la zone de travail. C\'est ce geste qui permet de la retourner.'],
  ['R', 'On ouvre à droite.'], ['U', 'On change la pièce qui est dans l\'ouverture.'],
  ["R'", 'On referme à droite.'], ["U'", 'On ramène le haut.'],
  ["F'", 'On défait le tout premier geste : les deux étages du bas sont réparés.'],
];
function yellowCross(state) {
  const g = new Group(state, 3), up = PIECES.topEdges.filter(p => yellowUp(state, p));
  const sides = up.map(p => locate(state, p).find(f => f !== 'U'));
  const line = sides.length === 2 && SIDES.indexOf(sides[0]) % 2 === SIDES.indexOf(sides[1]) % 2;
  if (!up.length) {
    g.title = 'Aucune arête jaune en haut';
    g.see = 'Seul le centre est jaune : un point.';
    g.idea = 'Ce geste retourne toujours deux arêtes à la fois. Il en faut quatre, donc on devra le refaire.';
  } else if (line) {
    g.title = 'Une barre jaune';
    g.see = 'Deux arêtes jaunes face à face : une barre. Les deux autres sont à retourner.';
    g.idea = 'On met la barre à l\'horizontale : le geste retourne alors les deux arêtes qui manquent.';
    if (sides.includes('F')) g.do('U', 'On met la barre à l\'horizontale, de gauche à droite.');
  } else {
    g.title = 'Un angle jaune';
    g.see = 'Deux arêtes jaunes voisines : un angle.';
    g.idea = 'On met l\'angle au fond à gauche. Le geste le transforme en barre, et on sait finir une barre.';
    // L'angle doit occuper B et L
    const from = SIDES.find((f, i) => sides.includes(f) && sides.includes(SIDES[(i + 1) % 4]));
    g.spin('U', from, 'L', 'On met l\'angle jaune au fond à gauche.');
  }
  return g.run(FLIP);
}

/* ---------- 5. Arêtes du haut ---------- */
const SUNE = [
  ['R', 'On ouvre à droite.'], ['U', 'Le haut avance d\'un cran.'], ["R'", 'On referme : une arête a changé de voisine.'],
  ['U', 'Le haut avance encore.'], ['R', 'On rouvre à droite.'], ['U2', 'Le haut fait un demi-tour. Au total : quatre quarts de tour, un tour complet.'],
  ["R'", 'On referme : les deux étages du bas sont intacts.'], ['U', 'On réaligne le haut avec les centres.'],
];
function topEdges(state) {
  const g = new Group(state, 4);
  const good = s => SIDES.filter(f => PIECES.topEdges.some(p => pieceSolved(s, p) && locate(s, p).includes(f)));
  const options = ['', 'U', "U'", 'U2'].map(m => ({ m, ok: good(m ? move(state, m) : state) }));
  const best = options.reduce((a, b) => b.ok.length > a.ok.length ? b : a);
  if (best.ok.length === 4) {
    g.title = 'Un simple alignement';
    g.see = 'Les quatre arêtes sont dans le bon ordre, juste décalées.';
    g.idea = 'Tourner le haut suffit.';
    return g.do(best.m, 'Les quatre arêtes tombent en face de leurs centres.');
  }
  const near = SIDES.find((f, i) => best.ok.includes(f) && best.ok.includes(SIDES[(i + 1) % 4]));
  if (near) {
    g.title = 'Deux arêtes voisines à échanger';
    g.see = 'En tournant le haut, on peut en aligner deux voisines. Les deux autres sont inversées.';
    g.idea = 'On place les deux bonnes derrière et à droite. Le geste échange alors les deux autres : devant et gauche.';
    if (best.m) g.do(best.m, 'On tourne le haut jusqu\'à voir deux arêtes alignées avec leurs centres.');
    g.spin('y', near, 'B', 'On tient les deux bonnes arêtes derrière et à droite.');
  } else {
    g.title = 'Deux arêtes opposées à échanger';
    g.see = 'Les deux arêtes bien alignées sont face à face.';
    g.idea = 'Le geste n\'échange que des voisines. On le fait une fois, et on retombe sur le cas à deux voisines.';
    if (best.m) g.do(best.m, 'On aligne deux arêtes avec leurs centres.');
  }
  return g.run(SUNE);
}

/* ---------- 6. Position des coins ---------- */
const CYCLE = [
  ['U', 'Première manœuvre : U R U\'. On prépare le haut.'],
  ['R', 'La face droite attrape un coin.'],
  ["U'", 'On ramène le haut. Fin de la première manœuvre.'],
  ["L'", 'Seconde manœuvre : un seul geste à gauche. Elle ne partage que quelques pièces avec la première.'],
  ['U', 'On défait maintenant la première manœuvre, à l\'envers.'],
  ["R'", 'La face droite se referme, mais un coin a changé entre-temps.'],
  ["U'", 'La première manœuvre est défaite.'],
  ['L', 'On défait la seconde. Tout revient, sauf les trois coins touchés par les deux.'],
];
function placeCorners(state) {
  const g = new Group(state, 5), ok = PIECES.topCorners.find(p => cornerPlaced(state, p));
  if (ok) {
    g.piece = ok;
    g.title = 'Un coin est à sa place';
    g.see = `Le coin ${ok.map(nm).join('-')} est dans le bon angle. Peu importe s'il est mal tourné : on regarde ses trois couleurs.`;
    g.idea = 'On le garde devant à droite. Le geste fait tourner les trois autres coins entre eux sans y toucher.';
    const f = locate(state, ok), from = SIDES.find((x, i) => f.includes(x) && f.includes(SIDES[(i + 3) % 4]));
    g.spin('y', from, 'F', 'On met le bon coin devant à droite : c\'est le seul que le geste laisse en place.');
  } else {
    g.title = 'Aucun coin à sa place';
    g.see = 'Aucun des quatre coins n\'est entre les bons centres.';
    g.idea = 'On fait le geste une fois depuis n\'importe où : un coin tombera à sa place, et servira de repère.';
  }
  return g.run(CYCLE);
}

/* ---------- 7. Orientation des coins ---------- */
function twistCorner(state) {
  const g = new Group(state, 6);
  const bad = s => PIECES.topCorners.filter(p => { const f = locate(s, p); return !f.includes('D') && !yellowUp(s, p); });
  const atFR = (s, p) => { const f = locate(s, p); return ['U', 'F', 'R'].every(x => f.includes(x)); };
  let best = null;
  for (const m of ['', 'U', "U'", 'U2']) {
    const s = m ? move(state, m) : state, p = bad(s).find(q => atFR(s, q));
    if (p && !best) best = { m, p };
  }
  if (!best) {
    g.title = 'Le dernier tour';
    g.see = 'Les quatre coins ont leur jaune en haut, et le bas s\'est réparé tout seul.';
    g.idea = 'Il ne reste qu\'à réaligner le haut avec les centres.';
    const m = ['U', "U'", 'U2'].find(x => isSolved(move(state, x)));
    return g.do(m, 'Cube résolu !');
  }
  const { m, p } = best; g.piece = p;
  g.title = `Tourner le coin ${p.map(nm).join('-')}`;
  g.see = 'Son jaune regarde sur le côté.';
  if (m) g.do(m, 'On amène ce coin devant à droite en tournant seulement le haut. Surtout, on ne tourne pas tout le cube.');
  const twice = yellowUp(['R\'', "D'", 'R', 'D', 'R\'', "D'", 'R', 'D'].reduce(move, g.s), p);
  g.idea = `On répète R' D' R D ${twice ? 'deux' : 'quatre'} fois : toutes les deux fois, le coin tourne d'un tiers de tour. Le bas a l'air cassé, c'est normal : il se répare quand tous les coins sont finis.`;
  for (let i = 0; i < (twice ? 2 : 4); i++) g.run([
    ["R'", i % 2 ? 'Le coin redescend dans la zone du bas.' : 'On descend le coin du haut vers le bas.'],
    ["D'", 'Le bas tourne : il change la pièce qui est sous la main.'],
    ['R', 'La droite remonte avec une autre pièce.'],
    ['D', i % 2 ? 'Fin de la seconde répétition : le coin est revenu, tourné d\'un tiers.' : 'Fin de la première répétition : le coin est en bas, il reviendra à la prochaine.'],
  ]);
  return g;
}

const pick = (list, solve) => s => shortest(list.filter(p => !pieceSolved(s, p)).map(p => solve(s, p)));
const NEXT = [
  pick(PIECES.cross, (s, p) => crossEdge(s, p.find(c => c !== 'D'))),
  pick(PIECES.corners, (s, p) => whiteCorner(s, p.filter(c => c !== 'D'))),
  pick(PIECES.middle, middleEdge),
  yellowCross, topEdges, placeCorners, twistCorner,
];
export const currentStage = s => { for (let i = 0; i < 7; i++) if (!stageDone(s, i)) return i; return 7; };

const quarters = m => m.endsWith('2') ? 2 : m.endsWith("'") ? 3 : 1;
const lower = t => t[0].toLowerCase() + t.slice(1);
const SKIP = 'Deux gestes s\'annulaient juste avant : on les saute. ';
// Fusionne les gestes consécutifs d'une même face, y compris d'une action à la suivante (F puis F devient F2)
function fuse(raw) {
  const kept = [], joined = new Map(); let skipped = false;
  raw.forEach((g, k) => g.moves.forEach(({ m, why }) => {
    const last = kept.at(-1);
    if (last?.m[0] !== m[0]) { kept.push({ k, m, why: skipped ? SKIP + why : why }); skipped = false; return; }
    kept.pop();
    const n = (quarters(last.m) + quarters(m)) % 4, across = last.k !== k;
    if (across) joined.set(k, n > 0);
    if (n) kept.push({ k, m: m[0] + ['', '', '2', "'"][n], why: across ? `Deux gestes en un : la fin de l'action précédente et le début de celle-ci. ${why}` : `Deux gestes en un. ${last.why} ${why}` });
    skipped = !n;
  }));
  let s = raw[0]?.start;
  return raw.map((g, k) => {
    const moves = kept.filter(x => x.k === k).map(({ m, why }) => ({ m, why })), start = s;
    s = moves.reduce((x, { m }) => move(x, m), s);
    const see = !joined.has(k) ? g.see : `${joined.get(k) ? 'Le premier geste termine aussi l\'action précédente' : 'La fin de l\'action précédente et le début de celle-ci s\'annulent, on les saute'}. Sans cela, on verrait ceci : ${lower(g.see)}`;
    // `raw` : le chemin complet, non fusionné, qui sert de base aux indices
    return { ...g, start, moves, see, joined: joined.has(k), raw: raw.slice(Math.max(0, k - 1), k + 1) };
  }).filter(g => g.moves.length);
}

// Liste d'actions { stage, title, see, idea, piece, start, result, moves:[{m, why}] } jusqu'à la fin de l'étape `until`.
// `result` est le cube à la fin de l'étape, tel que l'élève doit le voir.
export function solve(state, until = 6, merge = true) {
  const out = []; let s = state;
  for (let stage = currentStage(state); stage <= until; stage++) {
    const first = out.length;
    for (let n = 0; !stageDone(s, stage); n++) {
      if (n > 8) throw new Error('étape ' + stage);
      const g = NEXT[stage](s);
      s = g.s;
      out.push({ stage, title: g.title, see: g.see, idea: g.idea, piece: g.piece, start: g.start, moves: g.moves });
    }
    out.slice(first).forEach(g => { g.result = s; });
  }
  return merge ? fuse(out) : out;
}
// Résolution en cours. Celles d'avant la fusion n'ont pas `v` : leurs positions visent la liste non fusionnée.
export const newRun = start => ({ start, g: 0, i: 0, v: 2 });
export const solveRun = run => solve(run.start, 6, run.v === 2);
export { INSERT_R, FLIP, SUNE, CYCLE };
