import { useState } from 'react';
import { apply, inverse, isSolved, move, scramble, solved } from '../lib/cube.js';
import { newRun } from '../lib/solver.js';
import { go, newTurn, useApp, useKeys, useLook, useScene } from '../hooks.js';
import Pad from '../Pad.jsx';

let kept = { state: solved(), hist: [] }; // survit au changement d'onglet
export default function Free() {
  const { patch } = useApp(), [S, setS] = useState({ ...kept, turn: null });
  kept = { state: S.state, hist: S.hist };
  useLook(); useScene({ state: S.state }, S.turn, [S]);
  const turn = m => setS(s => ({ state: move(s.state, m), hist: [...s.hist, m], turn: newTurn(m, 260) }));
  const undo = () => setS(s => { const m = inverse(s.hist.at(-1)); return { state: move(s.state, m), hist: s.hist.slice(0, -1), turn: newTurn(m, 260) }; });
  useKeys({ turn });
  return <>
    <h2>Cube libre</h2>
    <p className="soft small">{S.hist.length ? S.hist.slice(-24).join(' ') : 'Tourne-le comme tu veux, sans risque.'}</p>
    <Pad turn={turn} />
    <div className="row"><button disabled={!S.hist.length} onClick={undo}>Annuler</button><button onClick={() => setS({ state: apply(S.state, scramble()), hist: [], turn: null })}>Mélanger</button><button onClick={() => setS({ state: solved(), hist: [], turn: null })}>Remettre à neuf</button></div>
    <div className="col"><button className="main" disabled={isSolved(S.state)} onClick={() => { patch({ run: newRun(S.state) }); go('suivre'); }}>Explique-moi la suite</button></div>
  </>;
}
