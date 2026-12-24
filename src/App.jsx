import { useEffect, useRef, useState } from 'react';
import { View } from './lib/view.js';
import { solved } from './lib/cube.js';
import { Cube, useHash, useMemory, toTop } from './hooks.js';
import Home from './screens/Home.jsx';
import Entry from './screens/Entry.jsx';
import Scan from './screens/Scan.jsx';
import Solve from './screens/Solve.jsx';
import { Learn, Lesson } from './screens/Learn.jsx';
import Free from './screens/Free.jsx';

export const blank = () => solved().map((c, i) => i % 9 === 4 ? c : null);
const TABS = [['resoudre', 'Résoudre'], ['apprendre', 'Apprendre'], ['libre', 'Cube libre']];

function screen(hash, mem) {
  if (hash === 'entrer') return [Entry, 'entry'];
  if (hash === 'scanner') return [Scan, 'entry'];
  if (hash === 'suivre' && mem.run) return [Solve, ''];
  if (hash === 'apprendre') return [Learn, 'list'];
  if (hash.startsWith('lecon-')) return [Lesson, ''];
  if (hash === 'libre') return [Free, ''];
  return [Home, ''];
}

export default function App() {
  const canvas = useRef(), [view, setView] = useState(null);
  const [mem, patch] = useMemory({ entry: blank(), run: null, done: {}, auto: { sec: 2, stop: 'fin' } });
  const [report, setReport] = useState(null); // résultat du dernier scan, montré à l'écran de saisie
  const hash = useHash();
  useEffect(() => { const v = new View(canvas.current); setView(v); return () => v.destroy(); }, []);
  useEffect(toTop, [hash]);

  // L'écran est figé à l'arrivée : une résolution terminée efface `run` sans quitter la page
  const shown = useRef({});
  if (shown.current.hash !== hash) { const [Screen, mode] = screen(hash, mem); shown.current = { hash, Screen, mode }; }
  const { Screen, mode } = shown.current;
  const tab = /^(apprendre|lecon-)/.test(hash) ? 'apprendre' : hash === 'libre' ? 'libre' : 'resoudre';

  return <Cube.Provider value={{ view, mem, patch, report, setReport }}>
    <div className={`app ${mode}`}>
      <div id="stage"><canvas id="cube" ref={canvas} role="img" aria-label="Cube en 3D. Glisse pour le tourner." /></div>
      <main id="panel">{view && <Screen key={hash} hash={hash} />}</main>
      <nav id="tabs" aria-label="Navigation">{TABS.map(([id, name]) => <a key={id} href={'#' + id} aria-current={id === tab ? 'page' : undefined}>{name}</a>)}</nav>
    </div>
  </Cube.Provider>;
}
