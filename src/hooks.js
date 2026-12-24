import { createContext, useContext, useEffect, useRef, useState, useSyncExternalStore } from 'react';

export const Cube = createContext(null);
export const useApp = () => useContext(Cube);
export const go = hash => { location.hash = hash; };

const onHash = f => { addEventListener('hashchange', f); return () => removeEventListener('hashchange', f); };
export const useHash = () => useSyncExternalStore(onHash, () => location.hash.slice(1) || 'resoudre');

const KEY = 'cube-pas-a-pas';
export function useMemory(initial) {
  const [mem, setMem] = useState(() => { try { return { ...initial, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { return initial; } });
  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(mem)); } catch { /* navigation privée */ } }, [mem]);
  return [mem, patch => setMem(m => ({ ...m, ...(typeof patch === 'function' ? patch(m) : patch) }))];
}

export const PLAIN = { focus: [], goal: [], bad: [], arrow: null, demo: null, mask: null, hints: true };
let turns = 0;
export const newTurn = (m, ms) => ({ m, ms, id: ++turns });
// Affiche une scène (rien si `scene` est nul : un autre composant pilote le cube)
// dans le cube 3D ; si `turn` est nouveau, le mouvement est d'abord animé
export function useScene(scene, turn, deps) {
  const { view } = useApp(), last = useRef(0);
  useEffect(() => {
    if (!scene) return;
    let live = true;
    const settle = () => { if (live) view.set({ ...PLAIN, ...scene }); };
    if (turn && turn.id !== last.current) {
      last.current = turn.id;
      view.set({ focus: [], goal: [], arrow: null, demo: null });
      view.turn(turn.m, scene.state, turn.ms ?? (turn.m[0] === 'y' ? 520 : 380)).then(settle);
    } else settle();
    return () => { live = false; };
  }, deps);
}
export function useLook(a, p) { const { view } = useApp(); useEffect(() => { view.look(a, p); }, [view, a, p]); }

export function useKeys({ turn, next, prev }) {
  const ref = useRef(); ref.current = { turn, next, prev };
  useEffect(() => {
    const f = e => {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      const { turn, next, prev } = ref.current, k = e.key.toUpperCase();
      if (turn && k.length === 1 && 'URFDLB'.includes(k)) turn(k + (e.shiftKey ? "'" : ''));
      else if (e.key === 'ArrowRight' && next) { e.preventDefault(); next(); }
      else if (e.key === 'ArrowLeft' && prev) { e.preventDefault(); prev(); }
    };
    addEventListener('keydown', f); return () => removeEventListener('keydown', f);
  }, []);
}
export const toTop = () => { const p = document.getElementById('panel'); if (p) p.scrollTop = 0; };
