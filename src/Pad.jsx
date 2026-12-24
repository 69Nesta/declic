import { SAY, signOf } from './lib/cube.js';
const KEYS = [...'RLUDFB', ...[...'RLUDFB'].map(m => m + "'")];
export default function Pad({ turn }) {
  return <div className="pad">{KEYS.map(m => <button key={m} aria-label={`${m} : ${SAY[m]}`} onClick={() => turn(m)}>{m}<small>{signOf(m)}</small></button>)}</div>;
}
