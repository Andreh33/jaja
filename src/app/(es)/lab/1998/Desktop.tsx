'use client';
import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { apps, programs, readProgram, type Program } from '@/lib/lab-retro';
import { desktopWallpaper } from './wallpaper';
import App, { type ProjectCard } from './Apps';
import Pixel from './Pixel';
import styles from './retro.module.css';

type Coord = { x:number; y:number };
type Pane = {id:Program; minimised:boolean};
type AppWindowProps = {
  pane:Pane; current:boolean; index:number;
  close:()=>void; minimise:()=>void; bring:()=>void;
  children:React.ReactNode;
};

function AppWindow({pane,current,index,close,minimise,bring,children}:AppWindowProps){
  const root=useRef<HTMLElement>(null);
  const title=useRef<HTMLSpanElement>(null);
  const drag=useRef<{id:number;start:Coord;offset:Coord}|null>(null);
  const pos=useRef<Coord|null>(null);
  const offset = useRef((index%5)*22);
  const [max,setMax]=useState(false);
  const name=programs[pane.id].title;
  function fit(coord:Coord) {
    const node=root.current;
    if(!node || !node.parentElement)return;
    const {clientWidth:w,clientHeight:h}=node.parentElement;
    const x=Math.min(Math.max(4,w-node.offsetWidth-4), Math.max(4,coord.x));
    const y=Math.min(Math.max(4,h-node.offsetHeight-4), Math.max(4,coord.y));
    pos.current={x,y};
    node.style.setProperty('--x',x+'px');
    node.style.setProperty('--y',y+'px');
  }
  useEffect(()=>{
    const node=root.current;
    if(!node || pane.minimised || max)return;
    const observer=new ResizeObserver(()=>{
      if(pos.current)fit(pos.current);
      else if(node.parentElement)fit({x:(node.parentElement.clientWidth-node.offsetWidth)/2+offset.current, y:(node.parentElement.clientHeight-node.offsetHeight)*.42+offset.current});
    });
    observer.observe(node);
    if(node.parentElement)observer.observe(node.parentElement);
    return ()=>observer.disconnect();
  },[pane.minimised,max]);
  useEffect(()=>{
    if(!current||pane.minimised||!root.current)return;
    if(!root.current.contains(document.activeElement))title.current?.focus({preventScroll:true});
  },[current,pane.minimised]);

  return <section ref={root} hidden={pane.minimised} data-active={current} data-max={max} data-app={pane.id}
    className={styles.window} style={{'--stack':index+2} as CSSProperties}
    aria-label={name} onPointerDownCapture={bring} onFocusCapture={bring}>
    <div className={styles.handle}>
      <span tabIndex={0} role="group" ref={title} aria-label={name+'. Mover ventana con las flechas.'}
        onKeyDown={event=>{
          if(!event.key.startsWith('Arrow') || max)return;
          event.preventDefault();
          const x=event.key==='ArrowRight'?15:event.key==='ArrowLeft'?-15:0;
          const y=event.key==='ArrowDown'?15:event.key==='ArrowUp'?-15:0;
          if(pos.current)fit({x:pos.current.x+x,y:pos.current.y+y});
        }}
        onDoubleClick={()=>setMax(!max)}
        onPointerDown={event=>{
          if(max||event.button || !pos.current ||!event.isPrimary)return;
          event.currentTarget.setPointerCapture(event.pointerId);
          drag.current={id:event.pointerId,start:{x:event.clientX,y:event.clientY},offset:pos.current};
        }}
        onPointerMove={event=>{
          const grip=drag.current;
          if(!grip||grip.id!==event.pointerId||max)return;
          fit({x:grip.offset.x+event.clientX-grip.start.x,y:grip.offset.y+event.clientY-grip.start.y});
        }}
        onLostPointerCapture={()=>{drag.current=null;}}>
        <Pixel kind={pane.id}/>{name}
      </span>
      <button type="button" onClick={minimise} aria-label={'Minimizar '+name}>_</button>
      <button type="button" onClick={()=>setMax(!max)} aria-label={(max?'Restaurar ':'Ampliar ')+name}>{max?'▱':'□'}</button>
      <button type="button" onClick={close} aria-label={'Cerrar '+name}>×</button>
    </div>
    <div className={styles.windowBody}>{children}</div>
  </section>;
}

export default function Desktop({ archive }:{archive:ProjectCard[]}) {
  const [theme,setTheme]=useState<'noche'|'mar'>('noche');
  const [panes,setPanes]=useState<Pane[]>([]);
  const [menu,setMenu]=useState(false);
  const [sound,setSound]=useState(false);
  const [time,setTime]=useState('--:--');
  const paint=useRef<HTMLCanvasElement>(null);
  const audio=useRef<AudioContext|null>(null);
  const opener=useRef<HTMLButtonElement>(null);
  const router=useRouter();
  const top=panes.filter(p=>!p.minimised).at(-1)?.id;

  useEffect(()=>{
    if(paint.current)return desktopWallpaper(paint.current,theme);
  },[theme]);
  useEffect(()=>{
    const refresh=()=>setTime(new Date().toLocaleTimeString('es-ES',{hour:'2-digit',minute:'2-digit',hour12:false}));
    const handle=requestAnimationFrame(refresh);
    const timer=setInterval(refresh,15000);
    return ()=>{clearInterval(timer);cancelAnimationFrame(handle);void audio.current?.close();};
  },[]);

  const beep=useCallback((freq:number,length=.105,force=false)=>{
    if(!sound&&!force)return;
    try{
      const ctx=audio.current ??=new AudioContext();void ctx.resume();
      const tone=ctx.createOscillator(),gain=ctx.createGain(),now=ctx.currentTime;
      tone.type='triangle';tone.frequency.value=freq;
      gain.gain.setValueAtTime(.0001,now);gain.gain.exponentialRampToValueAtTime(.064,now+.012);gain.gain.exponentialRampToValueAtTime(.0001,now+length);
      tone.connect(gain);gain.connect(ctx.destination);
      tone.start();tone.stop(now+length+.01);
    }catch{setSound(false);}
  },[sound]);

  const bring=useCallback((id:Program)=>{
    setMenu(false);
    setPanes(old=>old.at(-1)?.id===id&&!old.at(-1)?.minimised?old:[...old.filter(p=>p.id!==id),{id,minimised:false}]);
  },[]);
  const launch=useCallback((id:Program)=>{
    bring(id);
    beep(programs[id].cue);
  },[beep,bring]);
  function close(id:Program){
    setPanes(old=>old.filter(p=>p.id!==id));
    beep(170);
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>(`[data-icon="${id}"]`)?.focus({preventScroll:true}));
  }
  function minimise(id:Program){
    setPanes(old=>old.map(p=>p.id===id?{...p,minimised:true}:p));
    beep(256);
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>(`[data-tab="${id}"]`)?.focus({preventScroll:true}));
  }
  useEffect(()=>{
    const link=()=>{
      const id=readProgram(location.hash.slice(1));
      if(id)bring(id);
    };
    const frame=requestAnimationFrame(link);
    window.addEventListener('hashchange',link);
    return ()=>{cancelAnimationFrame(frame);window.removeEventListener('hashchange',link);};
  },[bring]);

  return <main className={styles.desktop} id="main-content" data-theme={theme} tabIndex={-1}
    onKeyDown={event=>{
      if(event.key==='Escape'){
        if(menu){setMenu(false);opener.current?.focus();}
        else if(top)close(top);
      }
    }}>
    <div className={styles.work} onPointerDown={()=>setMenu(false)}>
      <canvas className={styles.wall} ref={paint} aria-hidden />
      <h1 className={styles.logo}>Latech<span>98</span><small>Edición de estudio</small></h1>
      <nav className={styles.shortcuts} aria-label="Escritorio">
        {apps.map(id=><button type="button" onClick={()=>launch(id)} data-icon={id} key={id}><Pixel kind={id}/><span>{programs[id].name}</span></button>)}
      </nav>
      {panes.map((pane,index)=>
        <AppWindow key={pane.id} index={index} pane={pane} current={pane.id===top}
          bring={()=>bring(pane.id)} minimise={()=>minimise(pane.id)} close={()=>close(pane.id)}>
          <App id={pane.id} active={pane.id===top} archive={archive} launch={launch} sound={beep} setTheme={setTheme}/>
        </AppWindow>)}
      {!panes.length&&<div className={styles.hint}>
        <button type="button" onClick={()=>launch('ayuda')}><Pixel kind="disco"/><span><b>Disquete recuperado.</b>¿Por dónde empiezo?</span></button>
      </div>}
    </div>
    {menu&&<nav aria-label="Inicio de Latech 98" className={styles.menu}>
      <strong>Latech 98</strong>
      <div>
        {apps.map(id=><button type="button" onClick={()=>launch(id)} key={id}><Pixel kind={id}/>{programs[id].name}</button>)}
        <button type="button" onClick={()=>{setTheme(theme==='noche'?'mar':'noche');setMenu(false);}}>Cambiar paisaje</button>
        <Link href="/lab"><Pixel kind="salir"/> Volver al laboratorio</Link>
      </div>
    </nav>}
    <div className={styles.bar}>
      <button ref={opener} type="button" aria-expanded={menu} className={styles.start} onClick={()=>{setMenu(!menu);beep(394);}}><Pixel kind="disco"/> Inicio</button>
      <div className={styles.tasks}>
        {panes.map(({id})=><button type="button" key={id} data-tab={id} aria-label={'Ventana '+programs[id].name} aria-pressed={top===id}
          onClick={()=>top===id?minimise(id):launch(id)}><Pixel kind={id}/><span>{programs[id].name}</span></button>)}
      </div>
      <button aria-pressed={sound} type="button" aria-label="Sonido del escritorio" className={styles.sound} onClick={()=>{if(!sound)beep(560,.16,true);setSound(!sound);}}>
        <svg width="20" height="20" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden>
          <path d="M2 7h3l5-4v14l-5-4H2z" fill="#f3bd56"/>{sound?<path d="M13 6q4 4 0 8M16 3q6 7 0 14"/>:<path stroke="#b12b24" d="m13 7 6 6m0-6-6 6"/>}
        </svg>
      </button>
      <time>{time}</time>
      <button type="button" className={styles.exit} onClick={()=>router.push('/')}><Pixel kind="salir"/> Salir</button>
    </div>
  </main>;
}
