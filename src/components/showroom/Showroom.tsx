'use client';
import { liveSharing } from '@/lib/shared-experiences';
import Image from 'next/image';
import Link from 'next/link';
import { useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, ChevronRight, Copy, FlipHorizontal2, MessageCircle, RotateCcw, Send, Users } from 'lucide-react';
import { collections, defaultScreen, encodeScreen, nextItem, scenes, showroomBrief, slots, type ScreenState, type Scene } from '@/lib/showroom';
import { whatsappLink } from '@/lib/stripe-links';
import Plan from './Plan';
import s from './Showroom.module.css';

export type ScreenProps = {state: ScreenState; change: (v:ScreenState)=>void; active?:boolean; paused?:boolean;};

function Projector({scene, active}: {scene:Scene;active:boolean}) {
  const film = collections[scene].film;
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const video=ref.current;
    if(!video || !film) return;
    let visible=false;
    const sync=()=>{
      if(active && visible && !document.hidden) {
        if(!video.getAttribute('src')) video.src='/estudio/'+film+'.mp4';
        void video.play().catch(()=>{});
      } else video.pause();
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    observer.observe(video);
    document.addEventListener('visibilitychange',sync);
    return ()=>{observer.disconnect();video.pause();document.removeEventListener('visibilitychange',sync)};
  },[active,film]);
  return film?<video ref={ref} className={s.film} muted playsInline loop preload="none" poster={'/estudio/'+film+'.webp'} aria-hidden="true"/>:<div className={s.draft}><Plan /></div>;
}

export function Screen({state,change,active=true,paused=false}:ScreenProps) {
  const c=collections[state.scene];
  const comparing=state.side!=='cover';
  return <div className={s.screen} data-scene={state.scene} data-live-preview="" aria-label="Demostración interactiva" role="region">
    <div key={state.scene} className={s.frame}>
      {!comparing?<><Projector scene={state.scene} active={active && !paused}/>
        <div className={s.caption}><span>{c.credit}</span><b>Demo</b></div>
        <button type="button" className={s.start} onClick={()=>change({...state,side:'compare'})}>{c.compare}<ArrowRight size={19}/></button>
      </>:<div className={s.compare}>
        <div className={s.top}><button type="button" aria-label="Volver a la emisión" onClick={()=>change({...state,side:'cover'})}><ArrowLeft size={17}/></button><span>Datos de ejemplo</span></div>
        <div className={s.pair}>{(['left','right'] as const).map(col=>{
          const i=state[col], item=c.items[i];
          return <button type="button" key={col} className={s.item} onClick={()=>change(nextItem(state,col))} aria-label={'Cambiar '+item[0]}>
            <div className={s.photo} key={item[2]}>{item[1]?<Image src={'/estudio/'+item[1]+'.webp'} alt={item[0]} fill unoptimized/>:<Plan index={i}/>}</div>
            <strong>{item[0]} <ChevronRight size={16}/></strong>
            <span>{item.slice(3).join(' · ')}</span>
          </button>;
        })}</div>
        <div className={s.test}><select aria-label="Horario de visita" value={state.slot} onChange={e=>change({...state,slot:Number(e.target.value) as ScreenState['slot']})}>{slots.map((t,i)=><option value={i} key={t}>{i===0?'Horario':t.replace('Por la ','')}</option>)}</select>
        <button type="button" onClick={()=>change({...state,side:'back'})}>Ver qué recibe el negocio <FlipHorizontal2 size={16}/></button></div>
      </div>}
      <svg className={s.plot} viewBox="0 0 640 400" fill="none" aria-hidden="true"><path d="M-20 240H43L67 198H206L226 223H318V70H510V232H565L621 280H666M110 176L150 118H339L433 175H490M100 229v94H439V130H360v60H210V40H31M375 318v-57H232v72H44" stroke="currentColor" strokeWidth="1.8" pathLength={1}/></svg>
    </div>
    <div className={s.dial} aria-label="Cambiar de sector">{scenes.map(scene=><button type="button" key={scene} aria-pressed={scene===state.scene} onClick={()=>change({...state,scene})}>{collections[scene].title}</button>)}</div>
  </div>;
}

export function Receiver({state,change}:ScreenProps){
  const c=collections[state.scene];
  return <div className={s.receiver} data-receiver="">
    <svg viewBox="0 0 540 380" fill="none" preserveAspectRatio="none" className={s.board} aria-hidden="true">
      {Array.from({length:13},(_,i)=><g key={i} strokeWidth="1" stroke="currentColor" transform={'translate('+i*5+' '+i*7+')'}>
        <path d="M-80 27H30L78 78V199L98 219V325M560 205H382L358 181V35H80L55 10V-60M414 177V50L480 -16" opacity=".55"/>
        <circle cx="98" cy="324" r="3"/><circle cx="414" cy="180" r="3"/>
        <path d="M-80 27H30L78 78V199L98 219V325M560 205H382L358 181V35H80L55 10V-60" stroke="#92ffdd" strokeDasharray="9 170" style={{animationDelay:-i*.4+'s'}}/>
      </g>)}
    </svg>
    <i className={s.chip}/><i className={s.chip}/>
    <div data-paper="" className={s.paper} key={encodeScreen(state)}>
      <div className={s.receipt}><span>Vista del negocio</span><b>Simulación</b></div>
      <strong>{c.action}</strong>
      {[state.left,state.right].map(i=><div key={i} className={s.row}><span>{c.items[i][0]}</span><b>{c.items[i][2]}</b></div>)}
      <p>{slots[state.slot]} · Pendiente de confirmar</p>
      <div className={s.tag}>Siguiente paso · {state.scene==='moda'?'Comprobar tallas':'Acordar visita'}</div>
    </div>
    <button className={s.return} type="button" onClick={()=>change({...state,side:'compare'})}><RotateCcw size={15}/> Volver al catálogo</button>
  </div>;
}

export function Sharing({state, expanded=false}: {state:ScreenState;expanded?:boolean}){
  const [copied,setCopied]=useState(false);
  const [manual,setManual]=useState('');
  const key=encodeScreen(state);
  async function copy(){
    const url=location.origin+'/demo/'+key;
    try{await navigator.clipboard.writeText(url);setCopied(true);setTimeout(()=>setCopied(false),2400)}
    catch{setManual(url)}
  }
  return <div className={s.share}>
    <button type="button" onClick={copy} aria-label="Copiar demostración">{copied?<Check size={16}/>:<Copy size={16}/>}{copied?'Copiado':expanded?'Copiar demostración':'Compartir'}</button>
    {liveSharing && <Link href={'/sala#'+key}><Users size={16}/>{expanded?'Abrir sala compartida':'Sala en directo'}</Link>}
    {manual && <input readOnly aria-label="Enlace a la demostración" value={manual} onFocus={e=>e.target.select()}/>}
  </div>;
}

export function Demonstration({initial=defaultScreen}:{initial?:ScreenState}){
  const [state,set]=useState(initial);
  const [detail,setDetail]=useState('');
  return <section className={s.standalone}>
    <div className={s.machine}><div className={s.spin} data-reverse={state.side==='back'}>
      <div className={s.face} inert={state.side==='back'}><Screen state={state} change={set}/></div>
      <div className={s.back} inert={state.side!=='back'}><Receiver state={state} change={set}/></div>
    </div></div>
    <div className={s.info}>
      <Link href={'/proyectos/'+collections[state.scene].project}>Ver el proyecto de referencia <ArrowUpRight size={16}/></Link>
      <h1>¿Y en tu negocio?</h1>
      <p>Prueba dos opciones. Cambia las fotos con un toque y gira la tele para ver la consulta que llegaría a tu equipo.</p>
      <p className={s.note}>Esta prueba usa datos ficticios. No se hace ninguna reserva ni se contacta con los comercios.</p>
      <Sharing key={encodeScreen(state)} state={state} expanded/>
      <label>¿Qué te gustaría conectar?<textarea placeholder="Por ejemplo, el catálogo que ya uso en la tienda" value={detail} onChange={e=>setDetail(e.target.value)} maxLength={520}/></label>
      <a className={s.contact} href={whatsappLink(showroomBrief(state.scene,detail))} target="_blank" rel="noreferrer"><MessageCircle size={18}/> Contárselo a Latech <Send size={16}/></a>
      <Link href={'/propuesta#'+state.scene}>Preparar un presupuesto <ArrowRight size={16}/></Link>
    </div>
  </section>;
}
