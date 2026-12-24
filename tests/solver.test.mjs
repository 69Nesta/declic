import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/lib/cube.js';
import * as S from '../src/lib/solver.js';

const alg = l => l.map(x => x[0]);
const changed = (a, slots) => { const s = C.apply(C.solved(), a), h = C.solved(); return slots.filter(x => x.some(i => s[i] !== h[i])).map(x => x.map(i => C.FACELETS[i].face).join('')); };

test('le modèle se comporte comme un vrai cube', () => {
  const rep = (a, n) => { let s = C.solved(); for (let i = 0; i < n; i++) s = C.apply(s, a); return s; };
  assert.ok(C.isSolved(rep("R U R' U'", 6)));
  assert.ok(!C.isSolved(rep("R U R' U'", 3)));
  assert.ok(C.isSolved(rep('R U', 105)));
  assert.ok(!C.isSolved(rep('R U', 35)));
  const u = C.apply(C.solved(), 'U');
  assert.equal(u[4 * 9], 'F'); // U envoie l'avant à gauche
  const r = C.apply(C.solved(), 'R');
  assert.equal(r[8], 'F'); // R envoie l'avant en haut
});

test('5000 mélanges résolus, les étapes finies restent finies', () => {
  let total = 0, max = 0;
  for (let i = 0; i < 5000; i++) {
    let s = C.apply(C.solved(), C.scramble());
    assert.ok(C.validate(s).ok);
    let n = 0;
    for (const g of S.solve(s, 6, false)) {
      assert.deepEqual(g.start, s);
      assert.ok(g.title && g.see && g.idea && g.moves.length);
      // À l'étape 7, le bas est volontairement dérangé entre deux coins
      if (g.stage && g.stage < 6) assert.ok(S.stageDone(s, g.stage - 1));
      for (const m of g.moves) { assert.ok(m.why && C.SAY[m.m], m.m); s = C.move(s, m.m); if (m.m[0] !== 'y') n++; }
      if (g.stage < 3) assert.ok(C.pieceSolved(s, g.piece));
    }
    assert.ok(C.isSolved(s));
    total += n; max = Math.max(max, n);
  }
  console.log(`moyenne ${(total / 5000).toFixed(1)} mouvements, max ${max}`);
});

test('la fusion garde la même résolution, sans deux gestes de suite sur une face', () => {
  let before = 0, after = 0; const N = 3000, count = gs => gs.flatMap(g => g.moves).filter(x => x.m[0] !== 'y').length;
  for (let i = 0; i < N; i++) {
    const s0 = C.apply(C.solved(), C.scramble()), raw = S.solve(s0, 6, false), gs = S.solve(s0);
    let s = s0, last = '';
    for (const g of gs) {
      assert.deepEqual(g.start, s); assert.ok(g.moves.length); assert.ok(S.stageDone(g.result, g.stage));
      for (const { m, why } of g.moves) { assert.ok(why && C.SAY[m], m); assert.notEqual(m[0], last); last = m[0]; s = C.move(s, m); }
    }
    assert.ok(C.isSolved(s));
    before += count(raw); after += count(gs);
  }
  console.log(`fusion : ${(before / N).toFixed(1)} → ${(after / N).toFixed(1)} gestes`);
});

test('ce que disent les explications est vrai', () => {
  // Couche du milieu : après R', le coin de la case et l'arête sont côte à côte
  let s = C.apply(C.solved(), alg(S.INSERT_R).map(C.inverse).reverse());
  const mid = C.apply(s, alg(S.INSERT_R).slice(0, 4));
  assert.deepEqual(new Set(C.locate(mid, ['D', 'F', 'R'])), new Set(['U', 'F', 'R']));
  assert.deepEqual(new Set(C.locate(mid, ['F', 'R'])), new Set(['U', 'F']));
  // Croix jaune : exactement deux arêtes retournées
  const f = C.apply(C.solved(), alg(S.FLIP));
  assert.equal(S.PIECES.topEdges.filter(p => C.locate(f, p)[p.indexOf('U')] !== 'U').length, 2);
  // Arêtes du haut : seules avant et gauche s'échangent
  assert.deepEqual(changed(alg(S.SUNE), C.EDGES).sort(), ['UF', 'UL']);
  // Cycle : trois coins, jamais l'avant-droit, aucune arête
  const cyc = changed(alg(S.CYCLE), C.CORNERS);
  assert.equal(cyc.length, 3);
  assert.ok(!cyc.some(c => /F/.test(c) && /R/.test(c)));
  assert.equal(changed(alg(S.CYCLE), C.EDGES).length, 0);
  // R' D' R D deux fois : le coin avant-droit revient, tourné ; le reste du haut ne bouge pas
  const tw = changed("R' D' R D R' D' R D".split(' '), C.SLOTS).filter(c => c.includes('U'));
  assert.equal(tw.length, 1);
});

test('la vérification repère les cubes impossibles', () => {
  const base = () => C.apply(C.solved(), C.scramble());
  const swap = (s, a, b) => { [s[a], s[b]] = [s[b], s[a]]; return s; };
  for (let i = 0; i < 200; i++) {
    const e = C.EDGES[0], c = C.CORNERS[0], s = base();
    assert.match(C.validate(swap(base(), ...e)).msg, /retournée/);
    const t = [...s]; [t[c[0]], t[c[1]], t[c[2]]] = [s[c[1]], s[c[2]], s[c[0]]];
    assert.match(C.validate(t).msg, /tourné sur/);
    assert.equal(C.validate(swap(base(), c[0], c[1])).ok, false);
    const p = base(); C.EDGES[0].forEach((x, k) => swap(p, x, C.EDGES[1][k]));
    assert.match(C.validate(p).msg, /échangées/);
  }
  const few = C.solved(); few[0] = 'D';
  assert.match(C.validate(few).msg, /9/);
});
