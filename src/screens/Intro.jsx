import { useEffect, useState } from 'react';
import { inverse, move } from '../lib/cube.js';
import { STAGES } from '../lib/solver.js';
import { PLAIN, useApp } from '../hooks.js';
import { MASKS } from '../masks.js';

const wait = ms => new Promise(r => setTimeout(r, ms));
// Début d'étape : toute l'étape défile en accéléré, puis le cube montre le résultat à obtenir
export default function Intro({ stage, groups, turn, begin, play }) {
  const { view } = useApp(), [round, setRound] = useState(0), [done, setDone] = useState(false);
  const { short, goal, look } = STAGES[stage], moves = groups.flatMap(g => g.moves.map(x => x.m));
  useEffect(() => {
    let live = true, s = groups[0].start; setDone(false);
    (async () => {
      view.look();
      if (turn && !round) { // termine d'abord le dernier geste de l'étape précédente
        view.set({ ...PLAIN, state: move(s, inverse(turn.m)) }); await view.turn(turn.m, s, 380);
      } else view.set({ ...PLAIN, state: s });
      await wait(900);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) for (const m of moves) {
        if (!live) return;
        s = move(s, m); await view.turn(m, s, Math.max(90, Math.min(260, 4500 / moves.length)));
      }
      if (!live) return;
      view.set({ ...PLAIN, state: groups[0].result, mask: MASKS[stage] }); if (look) view.look(...look);
      setDone(true);
    })();
    return () => { live = false; view.look(); };
  }, [round]);
  return <>
    <p className="soft small">{stage ? `Étape ${stage} ${groups[0].joined ? 'presque terminée : son dernier geste se fait avec le premier de la suite' : 'terminée'}. ` : ''}Étape {stage + 1} sur 7</p>
    <h1>{short}</h1>
    <p>{goal}</p>
    <div className="msg" role="status">{done ? `Voilà le but${MASKS[stage] ? ' : ce qui est en gris ne compte pas encore' : ''}.` : "Regarde : voici toute l'étape en accéléré."}</div>
    <p className="soft">Ensuite, on la refait lentement, un geste à la fois : {moves.length} gestes. Garde ton cube tel qu'il est pour l'instant.</p>
    <div className="bar"><button disabled={!done} onClick={() => setRound(round + 1)}>Revoir</button><button onClick={play}>Lecture</button><button className="main" onClick={begin}>Commencer</button></div>
  </>;
}
