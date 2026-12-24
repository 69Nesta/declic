import { useState } from 'react';
import * as C from '../lib/cube.js';
import { solve, stageDone } from '../lib/solver.js';
import { LESSONS } from '../lessons.jsx';
import { newTurn, toTop, useApp, useKeys, useLook, useScene } from '../hooks.js';
import Pad from '../Pad.jsx';
import Player from './Player.jsx';

export function Learn() {
  const { mem } = useApp();
  return <>
    <h1>Comprendre le cube</h1>
    <p>Trois idées, puis les sept étapes. Dans l'ordre, chacune s'appuie sur la précédente.</p>
    <ol className="lessons">{LESSONS.map(l => <li key={l.id}><a href={'#lecon-' + l.id}><span><b>{l.title}</b><small>{l.sub}</small></span>{mem.done[l.id] && <em>Vu</em>}</a></li>)}</ol>
  </>;
}
function makeCase(stage) {
  for (;;) {
    let s = C.apply(C.solved(), C.scramble());
    if (stage) for (const g of solve(s, stage - 1)) s = C.apply(g.start, g.moves.map(x => x.m));
    if (!stageDone(s, stage)) return s;
  }
}
const Next = ({ id, main }) => {
  const after = LESSONS[LESSONS.findIndex(l => l.id === id) + 1];
  return after ? <a className={`btn ${main ? 'main' : ''}`} href={'#lecon-' + after.id}>Leçon suivante</a> : <a className="btn main" href="#resoudre">Résoudre mon cube</a>;
};

export function Lesson({ hash }) {
  const { patch } = useApp(), L = LESSONS.find(l => 'lecon-' + l.id === hash);
  const [play, setPlay] = useState(null);
  if (!L) return <><h1>Leçon introuvable</h1><a className="btn main" href="#apprendre">Toutes les leçons</a></>;
  const learnt = () => patch(m => ({ done: { ...m.done, [L.id]: true } }));
  const launch = trying => { setPlay({ trying, n: Math.random() }); toTop(); }, staged = L.stage !== undefined;
  if (!play) return <Text L={L} launch={launch} learnt={learnt} />;
  return <Player key={play.n} groups={() => L.groups || solve(makeCase(L.stage), L.stage)} until={L.stage} trying={play.trying} onFinish={learnt}>
    <h1>Leçon terminée</h1>
    <p>{staged ? "Refais-la sur un autre cas : c'est en variant qu'on arrête de réciter." : "Tu as vu l'idée. La suite s'appuie dessus."}</p>
    <div className="col">
      {staged && <button className="main" onClick={() => launch(true)}>M'entraîner sur un autre cas</button>}
      <Next id={L.id} main={!staged} /><button onClick={() => setPlay(null)}>Relire la leçon</button>
    </div>
  </Player>;
}

function Text({ L, launch, learnt }) {
  const staged = L.stage !== undefined;
  const [S, setS] = useState(() => ({ state: staged ? makeCase(L.stage) : C.solved(), turn: null })), [kind, setKind] = useState(null);
  useLook();
  const mask = kind ? i => kind === 1 ? i % 9 === 4 : C.SLOT_OF[i].length === kind : null;
  useScene({ state: S.state, mask }, S.turn, [S, kind]);
  const turn = m => { learnt(); setS(s => ({ state: C.move(s.state, m), turn: newTurn(m, 450) })); };
  useKeys({ turn: L.pad && turn });
  return <>
    <p className="small"><a className="soft" href="#apprendre">Toutes les leçons</a></p>
    <h1>{L.title}</h1>
    {L.pad && <><div className="msg" role="status">{S.turn ? <><b>{S.turn.m}</b> : {C.SAY[S.turn.m]}</> : 'Touche une lettre.'}</div><Pad turn={turn} /></>}
    {L.text}
    {L.show && <div className="row">{L.show.map(([t, k]) => <button key={k} className={kind === k ? 'main' : ''} style={{ flex: 'none' }} aria-pressed={kind === k} onClick={() => { learnt(); setKind(k); }}>{t}</button>)}</div>}
    <div className="col">{L.show || L.pad ? <Next id={L.id} main /> : <>
      <button className="main" onClick={() => launch(false)}>Voir {staged ? 'un exemple expliqué' : 'la démonstration'}</button>
      {staged && <button onClick={() => launch(true)}>M'entraîner</button>}
    </>}</div>
  </>;
}
