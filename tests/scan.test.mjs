import test from 'node:test';
import assert from 'node:assert/strict';
import * as C from '../src/lib/cube.js';
import { readCube, readFace, toLab } from '../src/lib/scan.js';

const PAINT = { U: [235, 205, 30], R: [245, 110, 25], F: [20, 155, 75], D: [230, 232, 235], L: [185, 25, 35], B: [20, 70, 180] };
const rnd = a => (Math.random() * 2 - 1) * a, clip = v => Math.max(0, Math.min(255, v));
// Éclairage propre à chaque face : intensité, dominante chaude ou froide, dégradé, bruit
function shoot(state, { dim = .3, tint = .12, noise = 6 } = {}) {
  const warm = rnd(tint), out = {};
  [...C.FACES].forEach((f, k) => {
    const gain = 1 - Math.random() * dim, slope = rnd(.1);
    out[f] = Array.from({ length: 9 }, (_, i) => toLab(PAINT[state[k * 9 + i]].map((v, c) => clip(v * gain * (1 + slope * (i % 3 - 1)) * (1 + warm * (1 - c)) + rnd(noise)))));
  });
  return out;
}
const CW = [6, 3, 0, 7, 4, 1, 8, 5, 2];

test('lit les cubes malgré ombres, dominante et bruit', () => {
  let ok = 0; const N = 300;
  for (let n = 0; n < N; n++) { const s = C.apply(C.solved(), C.scramble()), r = readCube(shoot(s)); if (r.ok && r.state.join() === s.join()) ok++; }
  console.log(`cubes lus sans faute : ${ok}/${N}`);
  assert.ok(ok >= N * .97);
});
test('redresse les faces présentées de travers', () => {
  let ok = 0, wrong = 0; const N = 40;
  for (let n = 0; n < N; n++) {
    const s = C.apply(C.solved(), C.scramble()), shot = shoot(s, { dim: .15, tint: .05, noise: 3 });
    for (const f of ['U', 'B']) for (let k = 1 + (Math.random() * 3 | 0); k--;) shot[f] = CW.map(i => shot[f][i]);
    const r = readCube(shot); if (r.ok) r.state.join() === s.join() ? ok++ : wrong++;
  }
  console.log(`faces redressées : ${ok}/${N}, erreurs silencieuses : ${wrong}`);
  assert.ok(ok >= N * .9); assert.equal(wrong, 0);
});
test('un mur uni n\'est pas pris pour une face', () => {
  const W = 240, img = fill => { const d = new Uint8ClampedArray(W * W * 4); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) d.set([...fill(x, y), 255], (y * W + x) * 4); return { data: d, width: W }; };
  assert.equal(readFace(img(() => [225, 225, 225].map(v => v + rnd(6)))).sharp, false);
  const cell = (W * .78) / 3, off = v => { const t = ((v - W * .11) / cell) % 1; return t < .06 || t > .94; };
  assert.equal(readFace(img((x, y) => off(x) || off(y) ? [20, 20, 20] : PAINT.D)).sharp, true);
});
