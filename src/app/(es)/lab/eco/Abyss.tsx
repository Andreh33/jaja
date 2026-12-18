'use client';

import { liveSharing } from '@/lib/shared-experiences';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowRight, Check, Copy, RotateCcw, Send, Volume2, VolumeX } from 'lucide-react';
import Link from 'next/link';
import { gates, studioTrack, echoLink, echoLength, readTrack, reflectGate, type Gate, type EchoTrack } from '@/lib/lab-echo';
import { animateSea, type Dive } from './sea';
import styles from './eco.module.css';

type Stage = 'ready' | 'duet' | 'win' | 'record';
const sources = {
  studio:'Secuencia del estudio',
  visitor:'Huella anónima de hoy',
  archive:'Huella del archivo',
  shared:'Eco de un enlace compartido',
  offline:'Secuencia local',
  local:'Tu secuencia',
};
type Source = keyof typeof sources;
const arrows=['←','↓','→'];

export default function Abyss() {
  const [track,setTrack]=useState<EchoTrack>(studioTrack);
  const [source,setSource]=useState<Source>('offline');
  const [stage,setStage]=useState<Stage>('ready');
  const [ready,setReady]=useState(false);
  const [user,setUser]=useState<EchoTrack>([]);
  const [error,setError]=useState<Gate|null>(null);
  const [note,setNote]=useState('');
  const [busy,setBusy]=useState(false);
  const [saved,setSaved]=useState(false);
  const [sound,setSound]=useState(false);
  const [share,setShare]=useState('');
  const [mistakes,setMistakes]=useState(0);
  const [cued,setCued]=useState(true);
  const touch=useRef<{id:number;x:number;y:number}|null>(null);
  const surface=useRef<HTMLCanvasElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const visual = useRef<Dive>({lead:1,you:1,together:false,beat:0,miss:false,recording:false});
  const blue=track[Math.min(user.length,echoLength-1)];
  const orange=error ?? user.at(-1) ?? 1;
  const capture=stage==='record';
  const recorded=capture && user.length===echoLength;
  const playable=stage==='duet'||(capture&&!recorded);
  const revision=useRef(0);

  useEffect(()=>{
    const canvas=surface.current;
    if (canvas) return animateSea(canvas,()=>visual.current);
  },[]);

  useEffect(()=>{
    visual.current={lead:stage==='ready'?0:stage==='record' ? reflectGate(orange) : blue, you:stage==='ready'?2:orange,
      together:stage==='win',beat:user.length,miss:error!==null,recording:capture,cue:stage==='duet'&&cued?reflectGate(blue):undefined};
  },[stage,orange,blue,user,error,capture,cued]);

  useEffect(()=>{
    const abort = new AbortController();
    const load=async()=>{
      const linked=readTrack(location.hash.slice(1));
      if(linked) {setTrack(linked);setSource('shared');setReady(true);return;}
      try{
        const data = await fetch('/api/lab/eco',{cache:'no-store',signal:AbortSignal.any([abort.signal,AbortSignal.timeout(4200)])}).then(response=>response.json());
        const valid = readTrack(data.pattern);
        if (!valid || abort.signal.aborted) return;
        setTrack(valid);
        setSource(data.origin==='visitor'||data.origin==='archive' ? data.origin : 'studio');
      } catch { /* Offline play uses the studio pattern. */ }
      finally {if(!abort.signal.aborted)setReady(true);}
    };
    void load();
    return ()=>{abort.abort();void audio.current?.close();};
  },[]);

  const play=useCallback((gate:Gate, ending=false, failed=false)=>{
    if(!sound)return;
    try{
      const ctx=audio.current ??=new AudioContext();void ctx.resume();
      const f=failed?117:[261.63,329.63,392][gate];
      for(const [index,n] of (ending?[1,1.25,1.5,2]:[1,2.01]).entries()) {
        const node=ctx.createOscillator(), envelope=ctx.createGain();
        const start=ctx.currentTime+index*(ending?.14:.05);
        node.type='sine';node.frequency.value=f*n;
        envelope.gain.setValueAtTime(.0001,start);
        envelope.gain.exponentialRampToValueAtTime(.053/(1+index),start+.04);
        envelope.gain.exponentialRampToValueAtTime(.0001,start+.72);
        node.connect(envelope);envelope.connect(ctx.destination);
        node.start(start);node.stop(start+.8);
      }
    } catch {setSound(false);}
  },[sound]);

  function begin(next:'record'|'duet') {
    revision.current++;
    setUser([]);setStage(next);setNote('');setError(null);setBusy(false);setSaved(false);setShare('');setMistakes(0);
    play(1);
    requestAnimationFrame(()=>surface.current?.parentElement?.scrollIntoView({block:'nearest',behavior:'smooth'}));
  }

  const move=useCallback((next:Gate)=>{
    if(!playable) return;
    if(!capture && reflectGate(blue)!==next){
      setError(next);setMistakes(value=>value+1);play(next,false,true);
      setNote(cued?`Prueba el botón «${gates[reflectGate(blue)]}». Sigue la posición invertida.`:'Vuelve a mirar la posición de la medusa azul. Tienes otra oportunidad.');
      return;
    }
    const nextUser=[...user,next];
    setError(null);setNote('');setUser(nextUser);
    play(next,nextUser.length===echoLength);
    if(nextUser.length===echoLength&&!capture)setStage('win');
  },[playable,blue,capture,play,user,cued]);

  useEffect(()=>{
    function key(event:KeyboardEvent){
      if(event.metaKey||event.ctrlKey||event.altKey||event.repeat||!playable)return;
      const i=['ArrowLeft','ArrowDown','ArrowRight'].indexOf(event.key);
      if (i>=0 && !(event.target instanceof HTMLInputElement)) {event.preventDefault();move(i as Gate);}
    }
    window.addEventListener('keydown',key);
    return ()=>window.removeEventListener('keydown',key);
  },[playable,move]);

  async function send(){
    if(!recorded||busy||saved)return;
    const seq=revision.current;
    setBusy(true);setNote('');
    try {
      const response=await fetch('/api/lab/eco',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({pattern:user.join('')}),signal:AbortSignal.timeout(5500)});
      const data=await response.json();
      if(seq!==revision.current)return;
      if(response.ok && data.saved) {setSaved(true);setNote('Tu eco queda disponible durante un máximo de 48 horas.');}
      else setNote(data.error || 'Inténtalo más tarde.');
    }catch{if(seq===revision.current)setNote('Sin conexión. Puedes compartir el enlace directamente.');}
    finally{if(seq===revision.current)setBusy(false);}
  }

  async function copy(){
    const seq=revision.current;
    const url=echoLink(location.origin,user);
    try{await navigator.clipboard.writeText(url);if(seq===revision.current)setNote('Enlace copiado. Quien lo abra verá tu recorrido.');}
    catch {if(seq===revision.current){setShare(url);setNote('Copia este enlace para compartirlo.');}}
  }

  const varied=new Set(user).size>1;

  return <div className={styles.device}>
    <div className={styles.ocean}>
      <canvas ref={surface} aria-hidden data-play={playable}
        onPointerDown={event=>{
          if(playable&&!event.button&&event.isPrimary) touch.current={id:event.pointerId,x:event.clientX,y:event.clientY};
        }}
        onPointerCancel={()=>{touch.current=null;}}
        onPointerUp={event=>{
          const tap=touch.current;
          touch.current=null;
          if(!tap||tap.id!==event.pointerId||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>18)return;
          const rect=event.currentTarget.getBoundingClientRect();
          move(Math.min(2,Math.max(0,Math.floor((tap.x-rect.left)*3/rect.width))) as Gate);
        }}/>
      <div className={styles.overlay}>
        <span>{capture?'Grabación':ready?sources[source]:'Buscando una señal…'}</span>
        <button type="button" aria-label="Sonido" aria-pressed={sound} onClick={()=>setSound(!sound)}>{sound?<Volume2 size={18}/>:<VolumeX size={18}/>}</button>
      </div>
      {(stage==='duet'||(capture&&!recorded))&&<div className={styles.sequence}>
        {Array.from({length:echoLength},(_,i)=><span data-current={i===user.length} key={i}>{i<user.length ? arrows[user[i]] : '·'}</span>)}
      </div>}
      {stage==='win'&&<div className={styles.unlocked}>Recorrido completo <span>✦</span></div>}
    </div>
    <div className={styles.deck}>
      {stage==='ready'&&<>
        <p>La medusa azul se mueve primero. Toca la columna opuesta para mover la naranja. Si la azul va al centro, ve al centro. Tienes seis pasos.</p>
        <button type="button" className={styles.next} disabled={!ready} onClick={()=>begin('duet')}>Seguir la huella <ArrowRight size={17}/></button>
      </>}
      {playable&&<>
        <p role="status">{note || (capture ? `Paso ${user.length+1} de 6. Elige la posición que verá la siguiente persona.` : `Paso ${user.length+1} de 6. La medusa azul está ${blue===1?'en el centro':'a la '+gates[blue].toLowerCase()}.`)}</p>
        <div className={styles.gates}>{[ArrowLeft,ArrowDown,ArrowRight].map((Icon,i)=>
          <button type="button" key={i} data-hint={!capture&&cued&&i===reflectGate(blue)} onClick={()=>move(i as Gate)}><Icon size={20} aria-hidden/>{gates[i]}</button>
        )}</div>
        <div className={styles.actions}>
          {capture?<button type="button" disabled={!user.length} onClick={()=>setUser(user.slice(0,-1))}>Deshacer</button>:
            <button type="button" aria-pressed={cued} onClick={()=>setCued(!cued)}>{cued?'Ocultar pista':'Ver pista'}</button>}
          <button type="button" onClick={()=>begin(capture?'record':'duet')}><RotateCcw size={14}/> Reiniciar</button>
        </div>
      </>}
      {stage==='win'&&<>
        <p role="status">{mistakes===0?'Seis aciertos a la primera.':'Seis posiciones recuperadas.'} Has abierto una puerta al estudio de 1998.</p>
        <div className={styles.actions}>
          <button type="button" className={styles.next} onClick={()=>begin('record')}>Crear otro recorrido <ArrowRight size={17}/></button>
          <Link href="/lab/1998">Entrar en 1998 ↗</Link>
          <button type="button" onClick={()=>begin('duet')}>Otra vez</button>
        </div>
      </>}
      {recorded&&<>
        <p className={styles.signature}>{user.map(n=>arrows[n]).join(' ')}</p>
        <p>{varied ? !liveSharing ? 'Copia el enlace para retar a otra persona con estas seis posiciones.' : 'Solo se comparten estas seis posiciones. Puedes dejarlas para otros visitantes durante un máximo de 48 horas o enviarlas con un enlace.' : 'Usa al menos dos posiciones diferentes para compartir el recorrido.'}</p>
        {varied&&<div className={styles.actions}>
          {liveSharing && <button type="button" disabled={saved||busy} className={styles.next} onClick={()=>void send()}>{saved?<Check size={17}/>:<Send size={17}/>} {busy?'Enviando…':saved?'Eco guardado':'Dejar mi eco'}</button>}
          <button type="button" onClick={()=>void copy()}><Copy size={17}/> Copiar enlace</button>
        </div>}
        {note&&<p role="status">{note}</p>}
        {share&&<input aria-label="Enlace del recorrido" readOnly value={share} onFocus={event=>event.target.select()}/>}
        <div className={styles.actions}>
          {varied&&<button type="button" onClick={()=>{setTrack(user);setSource('local');begin('duet');}}>Jugar mi recorrido</button>}
          <button type="button" onClick={()=>begin('record')}>Volver a grabar</button>
        </div>
      </>}
    </div>
  </div>;
}
