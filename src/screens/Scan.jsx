import { useEffect, useRef, useState } from 'react';
import { COLOR, validate } from '../lib/cube.js';
import { gap, guess, readCube, readFace } from '../lib/scan.js';
import { go, useApp, useLook, useScene } from '../hooks.js';
import { HOLD, ORDER, FaceTabs, base } from '../faces.jsx';
import { blank } from '../App.jsx';

const SIZE = 240, HOLD_STILL = 7; // images stables avant la prise automatique (environ 0,7 s)
const ERRORS = {
  NotAllowedError: "L'accès à la caméra est refusé. Autorise-la pour ce site dans les réglages du navigateur, puis réessaie.",
  NotFoundError: "Je ne trouve pas de caméra sur cet appareil.",
  NotReadableError: 'La caméra est déjà utilisée par une autre application.',
};

export default function Scan() {
  const { patch, setReport } = useApp();
  const video = useRef(), lock = useRef({ n: 0, cells: null });
  const [faces, setFaces] = useState({}), [face, setFace] = useState('F');
  const [live, setLive] = useState(null), [error, setError] = useState(null), [mirror, setMirror] = useState(false), [retry, setRetry] = useState(0);
  const seen = Object.fromEntries(Object.entries(faces).map(([f, c]) => [f, c[4]]));

  useLook(HOLD[face][1] + 0.3, HOLD[face][2]);
  const state = blank(); for (const f in faces) faces[f].forEach((lab, i) => { if (i !== 4) state[base(f) + i] = guess(lab, seen); });
  useScene({ hints: false, state }, null, [faces]);

  useEffect(() => {
    let stream, gone = false; setError(null);
    (async () => {
      if (!navigator.mediaDevices) { setError("La caméra n'est disponible que sur une adresse sécurisée (https)."); return; }
      try {
        const s = await navigator.mediaDevices.getUserMedia({ audio: false, video: { facingMode: { ideal: 'environment' }, width: { ideal: 1280 }, height: { ideal: 960 } } });
        if (gone) { s.getTracks().forEach(t => t.stop()); return; }
        stream = s; const [track] = s.getVideoTracks(), facing = track.getSettings().facingMode;
        // Une webcam d'ordinateur se comporte comme un miroir : plus naturel pour viser
        setMirror(facing ? facing === 'user' : !matchMedia('(pointer: coarse)').matches);
        track.addEventListener('ended', () => setError("La caméra s'est arrêtée."));
        video.current.srcObject = s; await video.current.play();
      } catch (e) { if (!gone && e.name !== 'AbortError') setError(ERRORS[e.name] || "La caméra n'a pas pu démarrer."); }
    })();
    return () => { gone = true; stream?.getTracks().forEach(t => t.stop()); };
  }, [retry]);

  const take = cells => {
    lock.current = { n: 0, cells: null };
    const all = { ...faces, [face]: cells }, next = ORDER.find(f => !all[f]);
    navigator.vibrate?.(40); setFaces(all); setLive(null);
    if (next) { setFace(next); return; }
    const r = readCube(all), turned = r.turned.map(f => COLOR[f].name).join(', ');
    patch({ entry: r.state });
    setReport(r.ok
      ? { bad: [], msg: `Cube lu.${turned ? ` J'ai remis droit ce qui était présenté de travers (face ${turned}).` : ''} Compare avec le tien, puis touche Résoudre.` }
      : { bad: r.doubt.length ? r.doubt : validate(r.state).bad, msg: "Les couleurs lues ne forment pas un cube possible. Corrige les cases entourées, ou rescanne avec une lumière plus douce et sans reflet." });
    go('entrer');
  };

  const tick = useRef(); tick.current = () => {
    const v = video.current; if (!v?.videoWidth || v.paused) return;
    const c = (lock.current.canvas ||= Object.assign(document.createElement('canvas'), { width: SIZE, height: SIZE })), x = (lock.current.ctx ||= c.getContext('2d', { willReadFrequently: true }));
    const s = Math.min(v.videoWidth, v.videoHeight); // même carré central que celui affiché
    x.drawImage(v, (v.videoWidth - s) / 2, (v.videoHeight - s) / 2, s, s, 0, 0, SIZE, SIZE);
    const { cells, sharp } = readFace(x.getImageData(0, 0, SIZE, SIZE)), L = lock.current;
    const names = cells.map(l => guess(l, seen)), right = names[4] === face;
    const still = L.cells && cells.every((l, i) => gap(l, L.cells[i]) < 9);
    const n = sharp && right && still ? L.n + 1 : 0;
    lock.current = { ...L, n, cells };
    if (n >= HOLD_STILL) take(cells); else setLive({ cells, names, sharp, right, n });
  };
  useEffect(() => { const t = setInterval(() => tick.current(), 100); return () => clearInterval(t); }, []);

  const pick = f => { lock.current = { ...lock.current, n: 0, cells: null }; setFace(f); };
  const tip = !live ? 'La caméra démarre.' : live.n > 0 ? 'Ne bouge plus.' : live.sharp && !live.right ? `Je vois un centre ${COLOR[live.names[4]].name}, j'attends ${face === 'R' ? "l'" : 'le '}${COLOR[face].name}.` : 'Remplis le cadre avec la face. La photo se prend toute seule.';
  if (error) return <><h1>Pas de caméra</h1><p>{error}</p><div className="col"><button className="main" onClick={() => setRetry(retry + 1)}>Réessayer</button><a className="btn" href="#entrer">Entrer les couleurs à la main</a></div></>;
  return <>
    <FaceTabs face={face} pick={pick} full={f => !!faces[f]} />
    <div className="scan"><p><b>{HOLD[face][0]}</b><br /><span className="soft">{tip}</span></p></div>
    <div className={`finder ${mirror ? 'mirror' : ''}`}>
      <video ref={video} playsInline muted />
      <div className={`target ${live?.n > 0 ? 'locking' : ''}`} aria-hidden="true">{Array.from({ length: 9 }, (_, i) => <span key={i}>{live && <i style={{ background: COLOR[live.names[i]].hex }} />}</span>)}</div>
    </div>
    <div className="bar"><a className="btn" href="#entrer">À la main</a><button className="main" disabled={!live} onClick={() => take(live.cells)}>Prendre la face</button></div>
  </>;
}
