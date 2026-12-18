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

/** Draw each channel's own outline while the station tunes in. */
const channelTrace:Record<Scene,string>={
  motor:'M-40 263H44Q50 200 65 192L169 167Q208 121 263 111Q341 99 414 121L517 179L576 190Q594 193 602 215L613 257H537M410 265H224M100 260H44M105 260a55 55 0 1 0 110 0a55 55 0 1 0 -110 0M418 260a55 55 0 1 0 110 0a55 55 0 1 0 -110 0M196 169L262 122L315 120L318 172Z M331 120Q394 119 480 174L337 172ZM260 186H285M580 200L542 199L566 220H600M617 258H690',
  vivienda:'M-10 315H71V66H548V325H274M243 325H71M94 181H185M216 181H341M373 181H497M533 181H548M226 66V181M382 66V181M69 223H145M175 223H183V325M545 60H597V325H550M325 212H466V232H325ZM362 260H496V299H362ZM597 285H660',
  moda:'M-10 188H100L219 103L277 92Q320 157 363 92L421 103L540 188L488 247L420 201L427 342H213L220 201L152 247L100 188M231 112L216 182M409 112L423 182M282 101Q320 184 358 101M291 78C283 35 360 29 346 65Q342 75 321 79V126M235 322H408M541 186H660',
};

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
  return <div className={s.screen} data-scene={state.scene} data-live-preview="" data-comparing={comparing} aria-label="Demostración interactiva" role="region">
    <div key={state.scene} className={s.frame}>
      {!comparing?<><Projector scene={state.scene} active={active && !paused}/>
        <div className={s.caption}><span>{c.credit}</span><b>Demo</b></div>
        <button type="button" className={s.start} onClick={()=>change({...state,side:'compare'})}>{c.compare}<ArrowRight size={19}/></button>
      </>:<div className={s.compare}>
        <div className={s.top}><button type="button" aria-label="Volver a la emisión" onClick={()=>change({...state,side:'cover'})}><ArrowLeft size={17}/></button><span>Datos de ejemplo</span></div>
        <div className={s.pair}>{(['left','right'] as const).map(col=>{
          const i=state[col], item=c.items[i];
          return <button type="button" key={col} className={s.item} data-choice={i} onClick={()=>change(nextItem(state,col))} aria-label={'Cambiar '+item[0]} aria-description={c.labels.map((label,j)=>label+' '+item[j+3]).join(', ')}>
            <div className={s.photo} key={item[2]}>{item[1]?<Image src={'/estudio/'+item[1]+'.webp'} alt={item[0]} fill unoptimized/>:<Plan index={i}/>}</div>
            <strong>{item[0]} <ChevronRight size={16}/></strong>
            <span>{state.scene==='vivienda'? item[3]+' · '+item[4]+' dorm. · '+item[5] :state.scene==='moda'?item[3]+' · Talla '+item[4]+' · '+item[5]:item.slice(3).join(' · ')+' km'}</span>
          </button>;
        })}</div>
        <div className={s.test}><select aria-label="Horario de visita" value={state.slot} onChange={e=>change({...state,slot:Number(e.target.value) as ScreenState['slot']})}>{slots.map((t,i)=><option value={i} key={t}>{i===0?'Horario':t.replace('Por la ','')}</option>)}</select>
        <button type="button" onClick={()=>change({...state,side:'back'})}>Ver qué recibe el negocio <FlipHorizontal2 size={16}/></button></div>
      </div>}
      <svg className={s.plot} viewBox="0 0 640 400" fill="none" aria-hidden="true"><path d={channelTrace[state.scene]} stroke="currentColor" strokeWidth="1.8" pathLength={1}/></svg>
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
