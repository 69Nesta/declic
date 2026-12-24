import { useState } from 'react';
import { isSolved } from '../lib/cube.js';
import { solveRun } from '../lib/solver.js';
import { useApp, useScene } from '../hooks.js';
import Player from './Player.jsx';

const Already = ({ state }) => { useScene({ state }, null, []); return <><h1>Il est déjà résolu</h1><p>Mélange-le un peu et reviens.</p><a className="btn" href="#resoudre">Retour</a></>; };
export default function Solve() {
  const { mem, patch } = useApp(), [run] = useState(mem.run);
  if (isSolved(run.start)) return <Already state={run.start} />;
  return <Player groups={() => solveRun(run)} origin={run.start} at={run} real onMove={r => patch({ run: r && { ...r, v: r.start === run.start ? run.v : 2 } })}>
    <h1>Cube résolu</h1>
    <p>Pour que ça rentre, remélange et essaie de faire la première étape sans regarder. Puis les deux premières, et ainsi de suite.</p>
    <div className="col"><a className="btn main" href="#apprendre">Revoir une étape</a><a className="btn" href="#resoudre">Résoudre un autre cube</a></div>
  </Player>;
}
