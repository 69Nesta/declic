import { COLOR, FACES } from './lib/cube.js';
export const ORDER = [...'FRBLUD'];
// Consigne, puis angle de vue du cube 3D
export const HOLD = {
  F: ['Face verte devant toi, jaune en haut.', 0, 0.25],
  R: ["Tourne le cube d'un quart : face orange devant, jaune toujours en haut.", Math.PI / 2, 0.25],
  B: ['Encore un quart : face bleue devant, jaune en haut.', Math.PI, 0.25],
  L: ['Encore un quart : face rouge devant, jaune en haut.', -Math.PI / 2, 0.25],
  U: ['Reviens au vert devant, puis bascule le cube vers toi : jaune devant, bleu en haut.', 0, 1.3],
  D: ["Reviens au vert devant, puis bascule vers l'arrière : blanc devant, vert en haut.", 0, -1.3],
};
export const base = f => FACES.indexOf(f) * 9;
export function FaceTabs({ face, full, pick }) {
  return <div className="faces">{ORDER.map(f =>
    <button key={f} aria-current={f === face ? 'true' : undefined} aria-label={`Face ${COLOR[f].name}${full(f) ? ', complète' : ''}`} onClick={() => pick(f)}>
      <span className={`dot ${full(f) ? '' : 'half'}`} style={{ background: COLOR[f].hex }} />
    </button>)}</div>;
}
