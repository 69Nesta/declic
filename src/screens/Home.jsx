import { useEffect, useState } from 'react';
import { apply, solved, scramble } from '../lib/cube.js';
import { newRun, solveRun } from '../lib/solver.js';
import { go, useApp, useLook, useScene } from '../hooks.js';

let install = null; const listeners = new Set();
const setInstall = e => { install = e; listeners.forEach(f => f(e)); };
addEventListener('beforeinstallprompt', e => { e.preventDefault(); setInstall(e); });
addEventListener('appinstalled', () => setInstall(null));
const standalone = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
const isIOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1);

function runState(run) {
  const { start, g, i } = run;
  return solveRun(run).reduce((s, x, k) => k > g ? s : apply(s, x.moves.slice(0, k < g ? undefined : i).map(m => m.m)), start);
}
export default function Home() {
  const { mem, patch } = useApp(), [prompt, setPrompt] = useState(install);
  useEffect(() => { listeners.add(setPrompt); return () => { listeners.delete(setPrompt); }; }, []);
  useLook();
  useScene({ state: mem.run ? runState(mem.run) : apply(solved(), "R U F' L2 D B R' U2 F") }, null, []);
  const random = () => { patch({ run: newRun(apply(solved(), scramble())) }); go('suivre'); };
  return <>
    <h1>Ton cube, pas à pas</h1>
    <p>Montre-le à la caméra. Pour chaque geste, tu sauras quelle pièce bouge et pourquoi.</p>
    <div className="col">
      {mem.run && <a className="btn main" href="#suivre">Reprendre ma résolution</a>}
      <a className={`btn ${mem.run ? '' : 'main'}`} href="#scanner">Scanner mon cube</a>
      <a className="btn" href="#entrer">Entrer les couleurs à la main</a>
      <button onClick={random}>Essayer avec un cube au hasard</button>
      {!standalone && (prompt ? <button onClick={async () => { setInstall(null); await prompt.prompt(); }}>Ajouter à l'écran d'accueil</button>
        : isIOS && <p className="soft small">Pour l'installer : ouvre cette page dans Safari, touche Partager, puis « Sur l'écran d'accueil ».</p>)}
    </div>
  </>;
}
