'use client';

import { useEffect, useReducer, useState } from 'react';
import { defaultStudio, parseStudioHash, type StudioPage } from './studio-model';
import { activationReducer, initialActivation } from './activation-model';

export function useStudioExperience() {
  const [page, setPage] = useState<StudioPage>('home');
  const [history, setHistory] = useState<StudioPage[]>([]);
  const [settings, setSettings] = useState(defaultStudio);
  const [project, setProject] = useState(0);
  const [browsing, setBrowsing] = useState(false);
  const [teletext, setTeletext] = useState(false);
  const [photo,setPhoto]=useState<{src:string;until:number}|null>(null);
  const [expanded, setExpanded] = useState(false);
  const [activation, dispatchActivation] = useReducer(activationReducer, initialActivation);

  useEffect(() => {
    function restore() {
      const saved = parseStudioHash(window.location.hash);
      if (saved) { setSettings(saved); setPage('create'); setPhoto(null); setTeletext(false); setBrowsing(false); setExpanded(true); }
    }
    restore();
    window.addEventListener('hashchange', restore);
    return () => window.removeEventListener('hashchange', restore);
  }, []);

  function navigate(next: StudioPage) {
    if (next === page) return;
    setHistory(previous => [...previous.slice(-19), page]);
    setPage(next);
  }
  function back() {
    const previous = history.at(-1);
    if (!previous) return;
    setHistory(history.slice(0, -1)); setPage(previous);
  }
  function resetView(){
    setPage('home');setHistory([]);setPhoto(null);setTeletext(false);setBrowsing(false);setExpanded(false);
  }
  return { page, resetView,navigate, back, history, settings, setSettings, project, setProject, browsing, setBrowsing, teletext, setTeletext, photo,setPhoto, expanded, setExpanded, activation, dispatchActivation };
}
export type StudioExperience = ReturnType<typeof useStudioExperience>;
