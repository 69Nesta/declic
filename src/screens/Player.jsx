import { useEffect, useRef, useState } from 'react';
import * as C from '../lib/cube.js';
import { STAGES, PIECES, solve, stageDone, currentStage } from '../lib/solver.js';
import { newTurn, toTop, useApp, useKeys, useLook, useScene } from '../hooks.js';
import Pad from '../Pad.jsx';
import Intro from './Intro.jsx';

const stateAt = (G, i = G.moves.length) => C.apply(G.start, G.moves.slice(0, i).map(x => x.m));
function marks(G, s) {
  if (!G.piece) return {};
  return { focus: C.SLOTS.find(x => x.length === G.piece.length && G.piece.every(c => x.some(i => s[i] === c))), goal: G.stage < 3 ? C.goalOf(s, G.piece) : [] };
}

/* ---------- Essai libre ---------- */
const lowUpTo = n => [PIECES.cross, PIECES.corners, PIECES.middle].slice(0, n + 1).flat();
function reached(G, s) {
  if (G.stage >= 3) return stageDone(s, G.stage);
  return C.pieceSolved(s, G.piece) && lowUpTo(G.stage).every(p => !C.pieceSolved(G.start, p) || C.pieceSolved(s, p));
}
function learnPath(path, groups) {
  for (const g of groups) { let s = g.start; for (const { m, why } of g.moves)
    // Un demi-tour se fait en deux quarts de tour
    for (const q of m.endsWith('2') ? [m[0], m[0]] : [m]) { path.set(s.join(''), { m: q, why, idea: g.idea }); s = C.move(s, q); } }
}
// Retrouve l'élève sur un chemin connu, même au milieu d'un geste ; sinon recalcule depuis sa position
function nextHint(G, T) {
  const id = T.state.join('');
  if (!T.path.has(id) && currentStage(T.state) >= G.stage) learnPath(T.path, solve(T.state, G.stage));
  return T.path.get(id);
}
function newTry({ groups, g }) {
  const G = groups[g], path = new Map();
  for (const x of G.stage < 3 ? [G] : groups.slice(g).filter(x => x.stage === G.stage)) learnPath(path, x.raw || [x]);
  return { state: G.start, hist: [], hint: 0, path };
}

export default function Player({ groups: make, origin, at, real, until = 6, trying, onMove, onFinish, children }) {
  const [S, setS] = useState(() => {
    const groups = make(), ok = at && at.g < groups.length && at.i < groups[at.g].moves.length;
    const s = { groups, origin, g: ok ? at.g : 0, i: ok ? at.i : 0, T: null, turn: null, end: null };
    // L'étape déjà présentée ; les autres commencent par leur animation d'introduction
    s.seen = s.g || s.i ? groups[s.g].stage : null;
    return trying ? { ...s, T: newTry(s) } : s;
  });
  const { mem, patch } = useApp(), auto = mem.auto, setAuto = x => patch(m => ({ auto: { ...m.auto, ...x } }));
  const [playing, setPlaying] = useState(false), first = useRef(false);
  const { groups, g, i, T, turn } = S, over = g >= groups.length, G = groups[Math.min(g, groups.length - 1)];
  const won = T && reached(G, T.state), state = T ? T.state : over ? S.end || stateAt(G) : stateAt(G, i);

  const intro = real && !playing && !over && !T && i === 0 && S.seen !== G.stage && groups.findIndex(x => x.stage === G.stage) === g;
  const m = T || over || intro ? null : G.moves[i].m;

  // Un geste derrière se voit mieux d'en haut
  useLook(0.62, m?.[0] === 'B' ? 0.95 : 0.5);
  useScene(intro ? null : {
    state, arrow: m, demo: playing ? null : m, ...(over || won ? {} : marks(G, state)),
  }, turn, [groups, g, i, T?.state, turn?.id, intro, playing]);
  useEffect(() => { onMove?.(over ? null : { start: S.origin, g, i }); }, [groups, g, i]);
  useEffect(() => { if (over) onFinish?.(); }, [over]);
  useEffect(toTop, [g, !T]);

  // `keepOn` : la lecture continue, donc sans s'arrêter sur la présentation de l'étape suivante
  const next = (keepOn, ms) => setS(s => {
    const X = s.groups[s.g]; if (!X || s.T) return s;
    const t = newTurn(X.moves[s.i].m, ms), last = s.i + 1 >= X.moves.length, to = last ? s.groups[s.g + 1] : X;
    return { ...s, turn: t, seen: keepOn && to ? to.stage : s.seen, g: last ? s.g + 1 : s.g, i: last ? 0 : s.i + 1 };
  });
  const prev = () => setS(s => {
    if (s.T || !(s.g + s.i)) return s;
    const [a, b] = s.i ? [s.g, s.i - 1] : [s.g - 1, s.groups[s.g - 1].moves.length - 1];
    return { ...s, g: a, i: b, seen: s.groups[a].stage, turn: newTurn(C.inverse(s.groups[a].moves[b].m)) };
  });
  const jump = (a, b) => { setPlaying(false); setS(s => ({ ...s, g: a, i: b, turn: null })); };
  const begin = () => setS(s => ({ ...s, seen: G.stage, turn: null }));
  const user = m => setS(s => ({ ...s, turn: newTurn(m), T: { ...s.T, state: C.move(s.T.state, m), hist: [...s.T.hist, m], hint: 0 } }));
  const undo = () => setS(s => { const m = C.inverse(s.T.hist.at(-1)); return { ...s, turn: newTurn(m), T: { ...s.T, state: C.move(s.T.state, m), hist: s.T.hist.slice(0, -1), hint: 0 } }; });
  const accept = () => setS(s => {
    const x = s.T.state, more = currentStage(x) <= until ? solve(x, until) : [];
    const base = { ...s, T: null, turn: null, i: 0, origin: x };
    return more.length ? { ...base, groups: more, g: 0 } : { ...base, g: s.groups.length, end: x };
  });

  // Lecture automatique : un geste toutes les `sec` secondes, jusqu'à la fin de l'action, de l'étape ou de tout
  useEffect(() => {
    if (!playing || over) return;
    const t = setTimeout(() => {
      first.current = false;
      const following = groups[g + 1], ends = i + 1 >= G.moves.length;
      const halt = ends && (!following || auto.stop === 'action' || (auto.stop === 'etape' && following.stage !== G.stage));
      if (halt) setPlaying(false);
      next(!halt, Math.min(380, auto.sec * 550));
    }, first.current ? Math.min(700, auto.sec * 1000) : auto.sec * 1000);
    return () => clearTimeout(t);
  }, [playing, g, i, auto.sec, auto.stop]);
  // L'écran ne doit pas s'éteindre pendant qu'on suit avec le cube dans les mains
  useEffect(() => {
    if (!playing) return;
    let lock, gone = false;
    navigator.wakeLock?.request('screen').then(l => { if (gone) l.release(); else lock = l; }).catch(() => {});
    return () => { gone = true; lock?.release(); };
  }, [playing]);
  const play = () => { first.current = true; setPlaying(true); };

  useKeys(T ? { turn: won ? null : user } : over ? {} : intro ? { next: begin } : { next: () => { setPlaying(false); next(); }, prev: () => { setPlaying(false); prev(); } });

  if (over) return children;
  if (T) {
    const n = !won && T.hint ? nextHint(G, T) : null;
    return <>
      <p className="soft small">Étape {G.stage + 1} sur 7 : {STAGES[G.stage].short}</p>
      <h2>À toi : {G.title[0].toLowerCase() + G.title.slice(1)}</h2>
      {won ? <>
        <div className="msg good" role="status"><b>Réussi en {T.hist.filter(m => m[0] !== 'y').length} gestes.</b> {real ? 'Si tu as fait les mêmes gestes sur ton vrai cube, on repart de là.' : 'Tu as trouvé le chemin toi-même.'}</div>
        <p className="soft">{T.hist.join(' ')}</p>
        <div className="col"><button className="main" onClick={accept}>Continuer</button></div>
      </> : <>
        <p>{G.stage < 3 ? `Range la pièce entourée sans abîmer ce qui est déjà fait.${G.stage < 2 ? '' : ' Pense à la paire.'}` : STAGES[G.stage].goal}</p>
        {T.hint > 0 && <div className="msg" role="status">{n ? <>{n.idea}{T.hint > 1 && <> <b>Fais {n.m}</b> : {n.why}</>}</>
          : "Une étape déjà finie est dérangée, et ce n'est plus le chemin que je connais. Annule quelques gestes, ou referme ce que tu as ouvert."}</div>}
        <Pad turn={user} />
        <div className="row"><button onClick={() => user('y')}>Cube à gauche</button><button onClick={() => user("y'")}>Cube à droite</button></div>
        <p className="soft small" style={{ marginTop: 12 }}>{T.hist.length ? T.hist.join(' ') : 'Aucun geste pour le moment.'}</p>
      </>}
      <div className="bar">
        <button disabled={!T.hist.length} onClick={undo}>Annuler</button>
        {!won && <button onClick={() => setS(s => ({ ...s, T: { ...s.T, hint: Math.min(2, s.T.hint + 1) } }))}>{T.hint ? 'Un geste' : 'Indice'}</button>}
        <button onClick={() => setS(s => ({ ...s, T: null, i: 0, turn: null }))}>Voir la solution</button>
      </div>
    </>;
  }

  if (intro) return <Intro key={G.stage} stage={G.stage} groups={groups.filter(x => x.stage === G.stage)} turn={turn} begin={begin} play={() => { begin(); play(); }} />;

  const step = G.moves[i];
  return <>
    {real && <div className="stages">{STAGES.map((s, n) => {
      const of = groups.map((x, k) => [x, k]).filter(([x]) => x.stage === n), done = of.filter(([, k]) => k < g).length;
      return <button key={n} disabled={!of.length} aria-label={`Étape ${n + 1} : ${s.short}`} onClick={() => { jump(of[0][1], 0); setS(s => ({ ...s, seen: null })); }}><i><b style={{ width: `${of.length ? done / of.length * 100 : 100}%` }} /></i></button>;
    })}</div>}
    <p className="soft small">{real ? `Étape ${G.stage + 1} sur 7 : ${STAGES[G.stage].short}` : `Exemple ${g + 1} sur ${groups.length}`}</p>
    <h2 className="piece">{G.piece && <span className="swatch" aria-hidden="true">{G.piece.map(c => <i key={c} style={{ background: C.COLOR[c].hex }} />)}</span>}{G.title}</h2>
    <div className="now" aria-live="polite">
      <span className="soft small">Geste {i + 1} sur {G.moves.length}</span>
      <strong><kbd>{step.m}</kbd>{C.SAY[step.m]}</strong><p>{step.why}</p>
    </div>
    {playing && <div className="auto">
      <label htmlFor="sec">Un geste toutes les <b>{auto.sec.toLocaleString('fr')} s</b></label>
      <input id="sec" type="range" min="0.4" max="6" step="0.2" value={auto.sec} onChange={e => setAuto({ sec: +e.target.value })} />
      <div className="row" role="group" aria-label="Quand s'arrêter"><span className="small">Pause après</span>
        {[['action', "l'action"], ...(real ? [['etape', "l'étape"]] : []), ['fin', 'la fin']].map(([k, t]) => <button key={k} aria-pressed={auto.stop === k} onClick={() => setAuto({ stop: k })}>{t}</button>)}</div>
    </div>}
    <div className="moves">{G.moves.map((x, k) => <button key={k} className={k < i ? 'done' : ''} aria-current={k === i ? 'step' : undefined} aria-label={`${x.m} : ${C.SAY[x.m]}`} onClick={() => jump(g, k)}>{x.m}<small>{C.signOf(x.m)}</small></button>)}</div>
    <p className="idea"><b>L'idée.</b> {G.see} {G.idea}</p>
    {G.stage !== undefined && <div className="row"><button className="text" onClick={() => { setPlaying(false); setS(s => ({ ...s, i: 0, turn: null, T: newTry(s) })); }}>Essayer sans l'aide</button></div>}
    <div className="bar">
      <button disabled={!(g + i)} onClick={() => { setPlaying(false); prev(); }}>Retour</button>
      <button onClick={() => playing ? setPlaying(false) : play()}>{playing ? 'Pause' : 'Lecture'}</button>
      <button className="main" onClick={() => { setPlaying(false); next(); }}>C'est fait</button>
    </div>
  </>;
}
