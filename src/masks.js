// Grise les pièces qui ne servent pas encore à l'étape en cours
import { PIECES } from './lib/solver.js';
import { slotColors } from './lib/view.js';

const only = list => (i, s) => i % 9 === 4 || list.some(p => { const c = slotColors(i, s); return c.length === p.length && p.every(x => c.includes(x)); });
const low = [...PIECES.cross, ...PIECES.corners, ...PIECES.middle], lowMask = only(low);
export const MASKS = [
  only(PIECES.cross), only([...PIECES.cross, ...PIECES.corners]), lowMask,
  (i, s) => lowMask(i, s) || (s[i] === 'U' && slotColors(i, s).length === 2),
  only([...low, ...PIECES.topEdges]), null, null,
];
