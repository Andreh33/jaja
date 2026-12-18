'use client';

import { useState, useRef, useEffect, useCallback, useMemo, type KeyboardEvent as ReactKeyboardEvent, type PointerEvent as ReactPointerEvent } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, Camera, CarFront, Cat, Check, ChevronDown, ChevronLeft, ChevronRight, CircleHelp, CloudMoon, Expand, List, Map as Bird, MessageCircle, Moon, Pause, Play, Sparkles, Sun, Sunrise, Sunset, Volume2, VolumeX, X, ZoomIn } from 'lucide-react';
import Image from 'next/image';
import Link from 'next/link';
import * as Dialog from '@radix-ui/react-dialog';
import { dailyTrack, gates } from '@/lib/lab-echo';
import { casePath, projectMessage } from '@/lib/project-stories';
import { whatsappLink } from '@/lib/stripe-links';
import { catRoute, count, localTime, newest, nextClue, places, shops, wrap, type Time } from './street';
import type { DistrictView } from './scene';
import css from './District.module.css';

type Panel = 'guide' | 'inside' | 'hours' | 'hunt' | 'help' | 'courier' | null;
const icons = { Noche:Moon, Amanecer:Sunrise, Día:Sun, Atardecer:Sunset };
const entryNumber=(index:number)=>String(index+1).padStart(2,'0');
const storage='district-cats-v1';
const premiere=shops.findIndex(shop=>shop.id===newest);
const initialTime={ day:'', clock:'', phase:'Noche' as Time, season:'invierno' as const, holidays:false };

function currentIndex(){
  return Math.max(0, shops.findIndex(p=>p.id===location.hash.slice(1)));
}
function getCats(day:string) {
  try {
    const saved=JSON.parse(localStorage.getItem(storage)??'null');
    if(saved?.day===day && Array.isArray(saved.found))return catRoute(day).filter(i=>saved.found.includes(i));
  } catch { /* Local storage is optional. */ }
  return [];
}

export default function District({compact=false}:{compact?:boolean}) {
  const [index,setIndex]=useState(0);
  const [panel,setPanel]=useState<Panel>(null);
  const [moment,setMoment]=useState<ReturnType<typeof localTime>>(initialTime);
  const [fixed,setFixed]=useState<Time|null>(null);
  const [sound,setSound]=useState(false);
  const [paused,setPaused]=useState(false);
  const [angle,setAngle]=useState<'street'|'close'>('street');
  const near=angle!=='street';
  const [tour,setTour]=useState(false);
  const [aerial,setAerial]=useState(false);
  const [active,setActive]=useState(false);
  const [status,setStatus]=useState<'poster'|'live'|'flat'>('poster');
  const [memo,setMemo]=useState('');
  const [found,setFound]=useState<number[]>([]);
  const [joining,setJoining]=useState(false);
  const canvas=useRef<HTMLCanvasElement>(null);
  const cats=useRef<HTMLDivElement>(null);
  const courier=useRef<HTMLButtonElement>(null);
  const engine=useRef<DistrictView|null>(null);
  const previous=useRef<HTMLElement|null>(null);
  const front=useRef<HTMLButtonElement>(null);
  const swipe=useRef<{x:number;y:number;id:number}|null>(null);
  const notifyTimer=useRef<ReturnType<typeof setTimeout>|null>(null);
  const current=shops[index];
  const phase=fixed??moment.phase;
  const Icon=icons[phase];
  const trail=useMemo(()=>moment.day ? catRoute(moment.day) : [],[moment.day]);
  const remaining=useMemo(()=>compact?[]:trail.filter(id=>!found.includes(id)),[compact,trail,found]);
  const live=status==='live';
  const fallback=status==='flat';
  const code=useMemo(()=>dailyTrack('distrito-'+moment.day),[moment.day]);
  const details=casePath(current);
  const ask=whatsappLink(projectMessage(current));

  const notify=useCallback((text:string)=>{
    if(notifyTimer.current)clearTimeout(notifyTimer.current);
    setMemo(text);
    notifyTimer.current=setTimeout(()=>setMemo(''),4100);
  },[]);

  const visit=useCallback((value:number)=>{
    const dest=wrap(value);
    setActive(false);
    setAngle('street');
    setIndex(dest);
    setPanel(null);
    if(!compact && location.hash!=='#'+shops[dest].id)window.history.replaceState(null,'','#'+shops[dest].id);
  },[compact]);

  const leave=useCallback((index:number,completed=false)=>{
    setTour(false);
    visit(index);
    if(completed)notify('Fin del paseo. Ya conoces los '+count+' locales del distrito.');
  },[visit,notify]);
  const select=useCallback((index:number)=>leave(index,false),[leave]);
  const startTour=()=>{
    setPanel(null);
    setAerial(false);
    setActive(false);
    setPaused(false);
    setAngle('street');
    setTour(true);
    setMemo('');
  };
  const returnToStreet=useCallback(()=>{
    setAngle('street');
    if(fallback)setActive(false);
  },[fallback]);
  const interact=()=>{
    setAngle(fallback&&active?'street':'close');
    setAerial(false);
    setActive(!active);
    setPanel(null);
    if(paused)setPaused(false);
  };
  const open=useCallback((page:Panel)=>{
    setTour(false);
    if(document.activeElement instanceof HTMLElement) previous.current=document.activeElement;
    setPanel(page);
  },[]);
  const enter=useCallback(()=>open('inside'),[open]);
  const approach=useCallback((value:number)=>{setAerial(false);select(value)},[select]);

  useEffect(()=>{
    let lastDay='';
    function updateClock() {
      const now=localTime(new Date());
      setMoment(now);
      if(lastDay!==now.day) {
        setFound(getCats(now.day));
        lastDay=now.day;
      }
    }
    function syncHash(){
      if(!compact) {
        const hash=location.hash;
        setPanel(hash==='#gatos'?'hunt':null);
        setAerial(hash==='#dron');
        setAngle('street');
        setTour(false);
        setActive(false);
        setIndex(hash==='#dron'?Math.max(0,premiere):currentIndex());
      }
    }
    const interval=setInterval(updateClock,15000);
    const initial=requestAnimationFrame(()=>{updateClock();syncHash()});
    window.addEventListener('hashchange',syncHash);
    return ()=>{
      clearInterval(interval);
      cancelAnimationFrame(initial);
      window.removeEventListener('hashchange',syncHash);
      if(notifyTimer.current)clearTimeout(notifyTimer.current);
    };
  },[compact]);

  useEffect(()=>{
    const target=canvas.current;
    const overlay=cats.current;
    if(!target||!overlay)return;
    let cancelled=false;
    const flat=()=>{
      if(cancelled)return;
      engine.current?.destroy();
      engine.current=null;
      setTour(false);
      setAngle('street');
      setStatus('flat');
      setActive(false);
      setAerial(false);
      setSound(false);
    };
    const observer=new IntersectionObserver(entries=>{
      if(!entries.some(entry=>entry.isIntersecting))return;
      observer.disconnect();
      // A software implementation would keep the main thread busy with several
      // hundred thousand triangles. Use the same artwork as navigable stills instead.
      let context:WebGL2RenderingContext|null;
      try{
        context=target.getContext('webgl2',{alpha:false, antialias:true,powerPreference:'high-performance',failIfMajorPerformanceCaveat:true});
      }catch{context=null;}
      if(!context){flat();return;}
      void import('./scene').then(({createDistrict})=>{
        if(cancelled)return;
        const now=localTime(new Date());
        engine.current=createDistrict({
          canvas:target, cats:overlay, message:courier.current, compact, select, approach, visit, leave, enter,
          init: { index:compact?0:currentIndex(), phase:now.phase,cats:[],near:false,entered:false,paused:false,tour:false,aerial:false,active:false },
          ready:()=>{if(!cancelled)setStatus('live')}, lost:flat,
        });
      }).catch(flat);
    },{rootMargin:'220px'});
    observer.observe(target);
    return ()=>{
      cancelled=true;
      observer.disconnect();
      engine.current?.destroy();
      engine.current=null;
    };
  },[compact,enter,select,approach,leave,visit]);

  useEffect(()=>{
    engine.current?.sync({index, phase, paused, entered:panel==='inside',cats:tour||near?[]:remaining,active,aerial,tour,near});
  },[index,phase,paused,panel,remaining,live,active,aerial,tour,near]);

  const collect=(id:number)=>{
    if(found.includes(id)||!trail.includes(id))return;
    const updated=[...found,id];
    engine.current?.cue('cat',id);
    setFound(updated);
    try{localStorage.setItem(storage,JSON.stringify({day:moment.day,found:updated}))}catch{/* No persistence is required to play. */}
    if(updated.length===trail.length)open('hunt');else notify('¡Encontrado! '+nextClue(trail,updated));
  };
  const onKey=useCallback((e:KeyboardEvent|ReactKeyboardEvent<HTMLElement>)=>{
    if(panel||e.altKey||e.ctrlKey||e.metaKey||e.shiftKey)return;
    const key=e.key;
    if(key==='Escape'&&near){e.preventDefault();returnToStreet();return;}
    if(key==='Escape'&&tour){e.preventDefault();select(index);return;}
    if(key==='ArrowLeft'||key==='ArrowRight'){
      e.preventDefault();
      select(index+(key==='ArrowRight'?1:-1));
    }else if(key==='Home'||key==='End'){
      e.preventDefault();
      select(key==='Home'?0:count-1);
    }
  },[index,panel,select,tour,near,returnToStreet]);
  useEffect(()=>{
    if(compact||panel)return;
    const listen=(e:KeyboardEvent)=>{
      if(e.defaultPrevented||(e.target!==document.body&&e.target!==document.getElementById('main-content')))return;
      if(e.key==='Enter'&&!e.altKey&&!e.ctrlKey&&!e.metaKey&&!e.shiftKey){e.preventDefault();enter();}
      else onKey(e);
    };
    window.addEventListener('keydown',listen);
    return ()=>window.removeEventListener('keydown',listen);
  },[compact,panel,onKey,enter]);

  function beginSwipe(e:ReactPointerEvent<HTMLButtonElement>){
    if(e.isPrimary && e.button===0){
      swipe.current={x:e.clientX,y:e.clientY,id:e.pointerId};
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  }
  function finishSwipe(e:ReactPointerEvent<HTMLButtonElement>){
    const from=swipe.current;
    swipe.current=null;
    if(!from||e.pointerId!==from.id)return;
    const dx=from.x-e.clientX, dy=from.y-e.clientY;
    if(Math.abs(dx)>31 && Math.abs(dx)>Math.abs(dy))select(index+Math.sign(dx));
    else if(Math.abs(dx)<9&&Math.abs(dy)<9)enter();
  }

  async function toggleSound() {
    const district=engine.current;
    if(!district)return;
    const enabled=!sound;
    setSound(enabled);
    try{
      await district.sound(enabled);
      if(enabled&&paused)notify('El sonido comenzará al reanudar la escena.');
    }catch{
      void district.sound(false);
      setSound(false);
      notify('El sonido no está disponible en este navegador.');
    }
  }

  async function picture() {
    if(!engine.current||joining)return;
    setJoining(true);
    try{
      const data=await engine.current.snapshot();
      const url=URL.createObjectURL(data);
      const link=document.createElement('a');
      link.href=url;
      link.download='distrito-latech-'+current.id+'.jpg';
      link.click();
      setTimeout(()=>URL.revokeObjectURL(url),20000);
      notify('Tu postal del distrito está lista.');
    }catch{notify('No se pudo guardar la postal. Vuelve a intentarlo.')}
    finally{setJoining(false)}
  }

  return <section className={css.world} data-compact={compact} data-status={status} data-inside={panel==='inside'} data-near={near} aria-label="Distrito Latech" aria-roledescription="Calle de proyectos" onKeyDown={onKey}>
    {!live && <div className={css.poster} key={current.id}>
      <picture>
        <source media="(max-aspect-ratio:4/5)" srcSet={'/district/portrait/'+current.id+'.webp'}/>
        <Image src={'/district/'+current.id+'.webp'} alt="" fill sizes="100vw" unoptimized loading={compact?'lazy':'eager'}/>
      </picture>
    </div>}
    {fallback&&near&&<div className={css.enlargement} key={current.id+'-action'}>
      <Image src={'/district/actions/'+current.id+'.webp'} alt={current.name+' · '+current.action} width={1472} height={956} sizes="100vw" unoptimized loading="eager"/>
    </div>}
    <canvas className={css.canvas} ref={canvas} aria-hidden="true"/>
    {!compact&&<div className={css.shutter} aria-hidden="true"/>}
    <div className={css.shade}/>
    {fallback&&<button type="button" className={css.flatTap} aria-label={'Abrir el escaparate de '+current.name}
      onPointerDown={beginSwipe} onPointerUp={finishSwipe} onPointerCancel={()=>{swipe.current=null}}
      onClick={e=>{if(e.detail===0)enter()}}/>}
    {!compact&&!fallback&&<button ref={courier} hidden type="button" className={css.courier} onClick={()=>{engine.current?.cue('courier');open('courier')}} aria-label="Abrir el sobre del dron" title="Abrir el sobre del dron"/>}
    {!compact&&fallback&&<button type="button" className={css.flatCourier} onClick={()=>{engine.current?.cue('courier');open('courier')}} aria-label="Abrir el sobre del dron"><Sparkles size={16}/>Correo aéreo</button>}
    <div ref={cats} className={css.kittens}>
      {!fallback&&!tour&&!near&&remaining.map(id=><button type="button" className={css.kitten} key={id} onClick={()=>collect(id)} aria-label={'Encontrar gato de '+shops[id].name} hidden/>)}
    </div>
    {!compact&&fallback&&!near&&remaining.includes(index)&&<button type="button" className={css.flatCat} aria-label={'Encontrar gato de '+current.name} onClick={()=>collect(index)}><Cat size={28}/></button>}
    {!compact&&<header className={css.head}>
      <Link href="/proyectos" className={css.brand} aria-label="Volver a proyectos">
        <ArrowLeft size={18}/><Image src="/brand/latech-logo.webp" width={58} height={30} alt="Latech" unoptimized/><span>Proyectos</span>
      </Link>
      <h1>Distrito Latech</h1>
      <div className={css.cluster}>
        {live&&<button type="button" className={css.icon} aria-pressed={sound} aria-label={sound?'Silenciar el distrito':'Activar el sonido del distrito'} title={sound?'Silenciar':'Activar sonido'} onClick={()=>void toggleSound()}>
          {sound&&!paused?<Volume2 size={18}/>:<VolumeX size={18}/>}
        </button>}
        <button type="button" className={css.icon} onClick={()=>open('help')} aria-label="Cómo explorar" title="Cómo explorar"><CircleHelp size={20}/></button>
        <a href={ask} className={css.contact} target="_blank" rel="noreferrer" aria-label="Hablar con Latech por WhatsApp"><MessageCircle size={17}/><span>WhatsApp</span></a>
      </div>
    </header>}
    <div className={css.hours}>
      {live&&<button type="button" className={css.time} aria-label={'Cambiar la luz. '+phase} onClick={()=>open('hours')}>
        <Icon size={16}/><span>{fixed?phase:moment.clock||phase}</span><ChevronDown size={14}/>
      </button>}
      {compact?<Link href={'/distrito#'+current.id} className={css.icon} aria-label="Ampliar Distrito Latech" title="Ampliar distrito"><Expand size={18}/></Link>
      : <button type="button" className={css.catCount} onClick={()=>open('hunt')} aria-label={'Reto diario. '+found.length+' de 3 gatos encontrados'} title="Gatos del distrito">
        <Cat size={18}/>{found.length}/3
      </button>}
    </div>
    {!compact&&live&&<div className={css.camera}>
      <button type="button" className={css.icon} onClick={()=>{setTour(false);setAngle('street');setAerial(!aerial)}} aria-pressed={aerial} aria-label={aerial?'Volver a pie de calle':'Vista aérea'} title={aerial?'Volver a pie de calle':'Vista aérea'}><Bird size={18}/></button>
      <button type="button" className={css.icon} onClick={()=>setPaused(!paused)} aria-pressed={paused} aria-label={paused?'Reanudar la escena':'Pausar la escena'} title={paused?'Reanudar':'Pausar'}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>
      <button type="button" className={css.icon} disabled={joining} onClick={()=>void picture()} aria-label="Guardar postal" title="Guardar postal"><Camera size={19}/></button>
    </div>}
    <div className={css.dock}>
      <div className={css.meta}>
        <div className={css.guideControls}>
          {near?<button type="button" className={css.address} onClick={returnToStreet}><ArrowLeft size={17}/>Volver</button>:
          <button type="button" onClick={()=>open('guide')} className={css.address} aria-label={'Locales. '+entryNumber(index)+' de '+count}><List size={18}/> <span>Locales</span> <b>{entryNumber(index)} / {count}</b></button>}
          {live&&!tour&&!near&&!aerial&&!compact&&<button type="button" className={css.zoom} onClick={()=>setAngle('close')} aria-label="Ver de cerca" title="Ver de cerca"><ZoomIn size={18}/> <span>Ver de cerca</span></button>}
        </div>
        <span className={css.tip}>{live?near?'Mueve el cursor para mirar alrededor':tour?'Toca la calle para bajar':aerial?'Toca un tejado o abre el sobre del dron':'Arrastra la calle o toca un escaparate':fallback?'Arrastra la calle o toca el escaparate':'Encendiendo escaparates…'}</span>
      </div>
      {tour&&<button type="button" className={css.play} onClick={()=>select(index)}><X size={15}/>Bajar del coche</button>}
      {!compact&&(live||fallback)&&!tour&&<button type="button" className={css.play} aria-pressed={active} onClick={interact}>
        <Sparkles size={16}/>{active?current.undo:current.action}
      </button>}
      <div className={css.row}>
        <div className={css.place} aria-live="polite" aria-atomic="true" key={current.id}>
          <div className={css.name}>{current.name}{current.id===newest&&<small>Estreno</small>}</div>
          <p>{current.pitch}</p>
        </div>
        <div className={css.actions}>
          <button type="button" className={css.round} onClick={()=>select(index-1)} aria-label="Local anterior"><ChevronLeft size={22}/></button>
          <button type="button" ref={front} className={css.go} onClick={enter} aria-label={'Entrar en '+current.name}>Entrar <ArrowRight size={19}/></button>
          <button type="button" className={css.round} onClick={()=>select(index+1)} aria-label="Local siguiente"><ChevronRight size={22}/></button>
        </div>
      </div>
      <div className={css.route} aria-label="Cambiar de local">
        {shops.map((item,k)=><button type="button" title={item.name} aria-label={'Ir a '+item.name} key={item.id} tabIndex={-1} onClick={()=>select(k)} data-on={index===k}/>)}
      </div>
    </div>
    {memo&&<div className={css.toast} role="status" key={memo}>{memo}</div>}
    <Dialog.Root open={panel!==null} onOpenChange={visible=>{if(!visible)setPanel(null)}}>
      <Dialog.Portal>
        <Dialog.Overlay className={css.scrim} data-inside={panel==='inside'}/>
        <Dialog.Content className={css.sheet} data-inside={panel==='inside'} onCloseAutoFocus={e=>{
          e.preventDefault();
          const dest=previous.current;
          if(dest&&dest!==document.body&&dest.isConnected&&!dest.hidden)dest.focus({preventScroll:true});else front.current?.focus({preventScroll:true});
        }}>
          <Dialog.Close className={css.close} aria-label="Volver a la calle"><X size={20}/></Dialog.Close>
          {panel==='inside'&&<>
            <span className={css.intro}>Local {entryNumber(index)} · {current.location}</span>
            <Dialog.Title className={css.title}>{current.name}</Dialog.Title>
            <Dialog.Description className={css.copy}>{current.pitch}</Dialog.Description>
            {(live||fallback)&&!compact&&<button type="button" className={css.toggle} aria-pressed={active} onClick={interact}>
              <Sparkles size={16}/>{active?current.undo:current.action}
            </button>}
            {live&&!compact&&index===0&&<button type="button" className={css.toggle} onClick={startTour}><CarFront size={17}/>Paseo en coche</button>}
            <Link href={details} className={css.preview} aria-label={'Ver el proyecto de '+current.name}>
              <Image src={current.image} alt={'Web de '+current.name} width={760} height={480} sizes="(max-width: 650px) 90vw, 456px" loading="eager"/>
            </Link>
            <Link href={details} className={css.primary}>Ver el proyecto <ArrowRight size={18}/></Link>
            <a href={ask} className={css.alt} target="_blank" rel="noreferrer"><MessageCircle size={17}/>Quiero algo así para mi negocio</a>
            <a href={current.url} className={css.external} target="_blank" rel="noreferrer">{current.domain}<ArrowUpRight size={15}/></a>
          </>}
          {panel==='guide'&&<>
            <Dialog.Title className={css.title}>Los locales</Dialog.Title>
            <Dialog.Description className={css.copy}>Elige una dirección para llegar a su escaparate.</Dialog.Description>
            <div className={css.list}>
              {shops.map((shop,i)=><button type="button" key={shop.id} onClick={()=>select(i)} aria-current={index===i?'location':undefined}>
                <span>{entryNumber(i)}</span>{shop.name}{shop.id===newest?<small className={css.premiere}><Sparkles size={15}/>Estreno</small>:<ArrowUpRight size={16}/>}
              </button>)}
            </div>
          </>}
          {panel==='hours'&&<>
            <Dialog.Title className={css.title}>La luz de la calle</Dialog.Title>
            <Dialog.Description className={css.copy}>En Extremadura son las {moment.clock}. Ahora es {moment.season} y el distrito cambia con la hora.</Dialog.Description>
            <div className={css.list}>
              <button type="button" onClick={()=>{setFixed(null);setPanel(null)}} aria-pressed={fixed===null}><CloudMoon size={18}/> Hora local{fixed===null&&<Check size={18}/>}</button>
              {places.map(label=>{const Glyph=icons[label];return <button type="button" key={label} onClick={()=>{setFixed(label);setPanel(null)}} aria-pressed={fixed===label}>
                <Glyph size={18}/>{label}{fixed===label&&<Check size={18}/>}
              </button>})}
            </div>
          </>}
          {panel==='help'&&<>
            <Dialog.Title className={css.title}>Paseo por el distrito</Dialog.Title>
            <Dialog.Description className={css.copy}>Una calle imaginaria con {count} escaparates inspirados en nuestros proyectos.</Dialog.Description>
            <p className={css.help}>{fallback?'Recorre las postales arrastrando a los lados o usando las flechas del teclado. Pulsa las chispas para ver la acción del escaparate en primer plano o toca la foto para entrar.':'Arrastra a los lados, toca una fachada o usa las flechas del teclado. Cambia la luz con el reloj, sobrevuela los tejados con el mapa o guarda una postal con la cámara. Cada escaparate tiene un botón especial. Toca las chispas para probarlo de cerca y arrastra para cambiar el ángulo.'}</p>
            <p className={css.help}>Entra en un local para conocer el proyecto real. Si ves un gato, tócalo. Hay tres escondidos y cada día eligen un lugar nuevo.</p>
            {!fallback&&<p className={css.help}>En Autos RS y Ágora, el icono del coche te lleva al asiento del conductor. Para recoger tu correo, sube a los tejados y toca el sobre amarillo del dron.</p>}
            <details className={css.credits}><summary>Créditos de los modelos</summary>
              <a href="/district/monkey.txt" target="_blank" rel="noreferrer">Monkey Dancing · jhinuk · CC BY 4.0</a>
              <a href="/district/details/zapatilla.txt" target="_blank" rel="noreferrer">Asics Gel Nimbus 23 · T. Fernández Castillo</a>
            </details>
            {live&&<button type="button" className={css.primary} onClick={startTour}><CarFront size={18}/>Paseo en coche</button>}
            <button type="button" className={live?css.alt:css.primary} onClick={()=>setPanel(null)}>Seguir explorando <ArrowRight size={18}/></button>
          </>}
          {panel==='courier'&&<>
            <span className={css.intro}>Correo aéreo · {moment.day}</span>
            <Dialog.Title className={css.title}>Seis pulsos desde el fondo</Dialog.Title>
            <Dialog.Description className={css.copy}>El dron ha captado una señal bajo el agua. Baja al laboratorio y responde a su reflejo. Cada día llega una secuencia distinta.</Dialog.Description>
            <ol className={css.code}>{code.map((note,i)=><li key={i} aria-label={gates[note]}>{['←','↓','→'][note]}</li>)}</ol>
            <Link href={'/lab/eco#'+code.join('')} className={css.primary}>Seguir la señal <ArrowRight size={17}/></Link>
            {premiere>=0&&<button type="button" className={css.alt} onClick={()=>approach(premiere)}><Sparkles size={15}/>Estreno · {shops[premiere].name}</button>}
            <Link href="/lab/1998#consola" className={css.external}>Abrir el terminal del 98 <ArrowUpRight size={15}/></Link>
          </>}
          {panel==='hunt'&&<>
            <span className={css.intro}>Reto diario · {found.length}/3</span>
            <Dialog.Title className={css.title}>{found.length===3?'¡Están en casa!':'Los gatos del distrito'}</Dialog.Title>
            <Dialog.Description className={css.copy}>{nextClue(trail,found)}</Dialog.Description>
            <div className={css.cats}>{trail.map(id=><Cat key={id} size={49} data-found={found.includes(id)}/>)}</div>
            {found.length===3?<Link href="/lab/senal" className={css.primary}>Descubrir la señal secreta<Sparkles size={18}/></Link>
              :<button type="button" className={css.primary} onClick={()=>setPanel(null)}>Volver a buscar<ArrowRight size={18}/></button>}
            <p className={css.note}>El recorrido cambia a medianoche, hora de España peninsular. El progreso se guarda en este navegador.</p>
          </>}
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  </section>;
}
