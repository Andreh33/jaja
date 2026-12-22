import { useEffect, useRef } from 'react';
import type { View } from './controls';

type Status = 'portada' | 'jugando' | 'pausa' | 'fuera';
type Signal = {status: Status; mode: 'sala' | 'solo' | 'guerra'; share:boolean};
export type VisitSlot = {
  id:string; seq:number; entered:boolean;
  send?: (view:View, connected:boolean, war:boolean, share:boolean)=>void;
};

// One heartbeat per visible document, independent of RAF, physics and peer sync.
// Reuse the visit through BFCache and React's development remount.
export function watchPresence(slot: VisitSlot, failed: boolean) {
  if (failed || process.env.NEXT_PUBLIC_LATECH_PREVIEW === '1' || navigator.doNotTrack === '1'
    || (navigator as Navigator & {globalPrivacyControl?:boolean}).globalPrivacyControl
    || !window.crypto?.getRandomValues) return;
  if (!slot.id) slot.id = Array.from(window.crypto.getRandomValues(new Uint8Array(16)), n => n.toString(16).padStart(2,'0')).join('');
  let state: Signal | undefined;
  let sent = '';
  function report(force=false, hidden=document.hidden) {
    if (!state || (hidden && (!sent || sent==='fuera'))) return;
    const key = hidden ? 'fuera' : state.status + state.mode + state.share;
    if (!force && key===sent) return;
    sent=key;
    const body = JSON.stringify({...state, id:slot.id, seq:++slot.seq, played:slot.entered,
      status:hidden?'fuera':state.status,share:!hidden&&state.share});
    void fetch('/api/distrito/visita', {method:'POST',headers:{'Content-Type':'application/json'},
      body,credentials:state.share&&!hidden?'same-origin':'omit',keepalive:hidden,
      referrerPolicy:'origin',cache:'no-store'}).catch(()=>{});
  }
  function visibility() {report()}
  function end() {report(false,true)}
  slot.send = (view, connected, war, share) => {
    if(view==='play')slot.entered=true;
    const status = view==='play'?'jugando':view==='cover'||!slot.entered?'portada':'pausa';
    state={status,mode:war?'guerra':connected?'sala':'solo',share};
    report();
  };
  const timer=window.setInterval(()=>{if(!document.hidden)report(true)},35_000);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('pagehide',end);
  window.addEventListener('pageshow',visibility);
  return () => {
    window.clearInterval(timer);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('pagehide',end);
    window.removeEventListener('pageshow',visibility);
    slot.send=undefined;
    end();
  };
}

export function usePresence(view: View, connected: boolean, war: boolean, share: boolean, failed=false) {
  const pulse = useRef<VisitSlot>({id:'',seq:0,entered:false});
  // A fatal render error replaces the game and its consent controls. End this
  // visit before showing the error, exactly as if the tab had been closed.
  useEffect(() => watchPresence(pulse.current,failed),[failed]);
  useEffect(() => {
    if (!failed) pulse.current.send?.(view,connected,war,share);
  },[view, connected, war, share, failed]);
}
