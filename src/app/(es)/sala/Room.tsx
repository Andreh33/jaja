'use client';
import { useState,useRef,useEffect } from 'react';
import { ArrowUpRight, Copy, Check, X } from 'lucide-react';
import Link from 'next/link';
import { Screen,Receiver } from '@/components/showroom/Showroom';
import { decodeScreen,defaultScreen,encodeScreen,type ScreenState } from '@/lib/showroom';
import s from './room.module.css';

type Snapshot={revision:number;screen:string;expires:number;seen:number;token?:string};
async function request(action:string,token='',screen='',revision=0):Promise<Snapshot>{
  const response=await fetch('/api/sala',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({action,token,screen,revision}),signal:AbortSignal.timeout(7000)});
  const body=await response.json();
  if(!response.ok&&response.status!==409)throw new Error(body.error||'Conexión interrumpida');
  return body;
}
export default function Room(){
  const [state,setState]=useState<ScreenState>(defaultScreen);
  const [room,setRoom]=useState('');
  const [expires,setExpires]=useState(0);
  const [paired,setPaired]=useState(false);
  const [error,setError]=useState('');
  const [copy,setCopy]=useState(false);
  const [busy,setBusy]=useState(false);
  const revision=useRef(-1), active=useRef(''), writing=useRef(false);
  const [role,setRole]=useState<'customer'|'owner'>('customer');
  function accept(snapshot:Snapshot){
    const value=decodeScreen(snapshot.screen);
    if(!value||snapshot.revision<revision.current)return;
    revision.current=snapshot.revision;
    setPaired(!!snapshot.seen);
    setState(value);setExpires(snapshot.expires);
  }
  useEffect(()=>{
    let running=true;
    const init=async()=>{
      const fragment=window.location.hash.slice(1);
      const initial=decodeScreen(fragment);
      if(initial){setState(initial);return;}
      if(!fragment.startsWith('s='))return;
      const token=fragment.slice(2);
      setBusy(true);
      try{
        const snap=await request('join',token);
        if(running){active.current=token;accept(snap);setRoom(token);setRole('owner')}
      }catch{if(running)setError('El enlace ha caducado o no es válido. Puedes crear otra sala.')}
      finally{if(running)setBusy(false)}
    };
    void Promise.resolve().then(()=>{if(running)return init()});
    return ()=>{running=false;active.current=''};
  },[]);
  useEffect(()=>{
    if(!room)return;
    let alive=true;
    let timer:number;
    async function sync(){
      if(!alive || active.current!==room)return;
      if(Date.now()>expires){active.current='';setRoom('');setError('Sala caducada. Puedes crear otra.');return;}
      if(!document.hidden&&!writing.current){
        try{
          const snap=await request('sync',room);
          if(alive&&!writing.current&&active.current===room){accept(snap);setError('')}
        }catch(e){if(alive && active.current===room){
          const msg=e instanceof Error?e.message:'Reconectando…';
          if(msg.startsWith('La sala ha terminado')){active.current='';setRoom('');history.replaceState(null,'','/sala')}
          setError(msg);
        }}
      }
      if(alive)timer=window.setTimeout(sync,document.hidden?2500:850);
    }
    timer=window.setTimeout(sync,500);
    return ()=>{alive=false;clearTimeout(timer)};
  },[room,expires]);
  async function create(){
    setBusy(true);setError('');
    try{
      const data=await request('create','',encodeScreen(state));
      active.current=data.token!;revision.current=-1;accept(data);
      setRoom(data.token!);setRole('customer');
      history.replaceState(null,'','#s='+data.token);
    }catch{setError('No se pudo abrir la sala. Prueba de nuevo en un momento.')}
    finally{setBusy(false)}
  }
  async function change(value:ScreenState){
    if(writing.current)return;
    setState(value);
    if(!room)return;
    writing.current=true;setBusy(true);
    try{
      const updated=await request('update',room,encodeScreen(value),revision.current);
      if(active.current===room){accept(updated);setError('')}
    }catch{setError('La selección no llegó. Recuperando el último estado compartido…')}
    finally{writing.current=false;setBusy(false)}
  }
  async function end(){
    setBusy(true);
    try{await request('end',room);active.current='';revision.current=-1;setRoom('');setError('');setPaired(false);history.replaceState(null,'','/sala')}
    catch{setError('No se pudo cerrar. Inténtalo otra vez.')}
    finally{setBusy(false)}
  }
  const link=room?location.origin+'/sala#s='+room:'';
  const display=role==='owner'?{...state,side:'back' as const}:state;
  return <section className={s.wrap}>
    <div className={s.copy}>
      <h1>Dos pantallas.<br/>Una visita.</h1>
      <p>Elige desde el catálogo y mira cómo llega la consulta a la otra pantalla. Podéis cambiar de papel en cualquier momento.</p>
      {!room?<button type="button" className={s.action} onClick={create} disabled={busy}>{busy?'Conectando…':'Crear sala de prueba'} <ArrowUpRight size={18}/></button>:<>
       <div className={s.status} role="status">{paired?'Invitación abierta':'Esperando a la otra pantalla'} · Hasta las {new Date(expires).toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit'})}</div>
       <div className={s.actions}><a href={link} target="_blank" rel="noreferrer" className={s.action}>Abrir segunda pantalla <ArrowUpRight size={16}/></a>
       <button type="button" onClick={async()=>{try{await navigator.clipboard.writeText(link);setCopy(true);setTimeout(()=>setCopy(false),2500)}catch{setError('Selecciona el enlace para copiarlo manualmente.')}}}>{copy?<Check size={16}/>:<Copy size={16}/>} {copy?'Copiado':'Copiar enlace'}</button></div>
       <input className={s.invite} value={link} readOnly aria-label="Enlace de invitación" onFocus={e=>e.target.select()}/>
       <button type="button" className={s.close} disabled={busy} onClick={end}><X size={15}/> Cerrar para todos</button>
      </>}
      {error && <p role="alert">{error}</p>}
      <p className={s.fine}>La invitación dura 20 minutos. Quien tenga el enlace puede participar y cerrar la sala. Solo se comparte la selección de ejemplo.{process.env.NEXT_PUBLIC_LATECH_PREVIEW==='1'?' En local, usa dos pestañas del mismo ordenador.':''}</p>
      <Link href={'/demo/'+encodeScreen(state)}>Continuar por mi cuenta <ArrowUpRight size={15}/></Link>
    </div>
    <div className={s.set}>
      <div className={s.role}><button type="button" aria-pressed={role==='customer'} onClick={()=>setRole('customer')}>Soy cliente</button><button type="button" aria-pressed={role==='owner'} onClick={()=>setRole('owner')}>Soy el negocio</button></div>
      <div className={s.screen}>
        {display.side==='back'?<Receiver state={display} change={v=>{setRole('customer');void change(v)}}/>:<Screen state={state} change={change}/>}
      </div>
    </div>
  </section>;
}
