import { useState } from 'react';
import { COLOR, FACELETS, validate } from '../lib/cube.js';
import { newRun } from '../lib/solver.js';
import { go, toTop, useApp, useLook, useScene } from '../hooks.js';
import { HOLD, ORDER, FaceTabs, base } from '../faces.jsx';
import { blank } from '../App.jsx';

export default function Entry() {
  const { mem, patch, report, setReport } = useApp(), e = mem.entry;
  const [face, setFace] = useState(report?.bad?.length ? FACELETS[report.bad[0]].face : 'F');
  const [brush, setBrush] = useState('U'), [problem, setProblem] = useState(report);
  const bad = problem?.bad || [], left = c => 9 - e.filter(x => x === c).length, empty = e.filter(x => !x).length;
  useLook(HOLD[face][1] + 0.3, HOLD[face][2]);
  useScene({ hints: false, state: e, bad }, null, [e, problem]);
  const clean = () => { setProblem(null); setReport(null); };
  const paint = i => { patch(m => ({ entry: m.entry.map((c, k) => k === i ? (c === brush ? null : brush) : c) })); clean(); };
  const check = () => {
    const r = validate(e);
    if (r.ok) { setReport(null); patch({ run: newRun(e) }); go('suivre'); return; }
    setProblem(r); if (r.bad.length) setFace(FACELETS[r.bad[0]].face); toTop();
  };
  return <>
    <FaceTabs face={face} pick={setFace} full={f => e.slice(base(f), base(f) + 9).every(Boolean)} />
    <p>{HOLD[face][0]}</p>
    {problem && <div className="msg" role="alert">{problem.msg}</div>}
    <div className="paint">
      <div className="grid">{Array.from({ length: 9 }, (_, i) => { const k = base(face) + i, c = e[k];
        return <button key={k} disabled={i === 4} className={bad.includes(k) ? 'bad' : ''} style={c ? { background: COLOR[c].hex } : undefined} onClick={() => paint(k)}
          aria-label={`Ligne ${(i / 3 | 0) + 1}, colonne ${i % 3 + 1} : ${c ? COLOR[c].name : 'vide'}`} />; })}</div>
      <div className="colors">{[...'UDFBRL'].map(c => <button key={c} aria-pressed={c === brush} className={'BLF'.includes(c) ? 'lite' : ''} style={{ background: COLOR[c].hex }}
        aria-label={`${COLOR[c].name}, reste ${left(c)}`} onClick={() => setBrush(c)}>{left(c)}</button>)}</div>
    </div>
    <p className="soft small">Choisis une couleur, puis touche les cases. Le chiffre indique combien il en reste à placer.</p>
    <div className="bar">
      <button onClick={() => { if (empty === 48 || confirm('Effacer toutes les couleurs ?')) { patch({ entry: blank() }); clean(); setFace('F'); } }}>Effacer</button>
      <a className="btn" href="#scanner">Scanner</a>
      {empty ? <button className="main" onClick={() => setFace(ORDER[(ORDER.indexOf(face) + 1) % 6])}>Face suivante</button> : <button className="main" onClick={check}>Résoudre</button>}
    </div>
  </>;
}
