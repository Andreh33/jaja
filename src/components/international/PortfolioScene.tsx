'use client';

import {useEffect, useId, useRef, useState, type PointerEvent} from 'react';
import Image from 'next/image';
import {ArrowUpRight, MessageCircle, Pause, Play} from 'lucide-react';
import {whatsappLink} from '@/lib/stripe-links';
import type {Locale} from '@/lib/international-routes';
import {portfolioLanguage} from './portfolio-language';
import css from './film.module.css';

type SceneProject = { id: string; name: string; image: string; url: string; domain: string; sector:string; film?:string };

function Clip({film, still, paused}:{film?:string;still:string;paused:boolean}) {
  const video=useRef<HTMLVideoElement>(null);
  useEffect(()=>{
    const v=video.current;
    if(!v || !film) return;
    let visible=false;
    const sync=()=>{
      if(!visible || document.hidden || paused) v.pause();
      else {
        if(!v.getAttribute('src')) v.src='/estudio/'+film+'.mp4';
        void v.play().catch(()=>{});
      }
    };
    const observer=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;sync()});
    observer.observe(v);
    document.addEventListener('visibilitychange',sync);
    return ()=>{observer.disconnect();v.pause();document.removeEventListener('visibilitychange',sync)};
  },[film,paused]);
  return film?<video ref={video} poster={'/estudio/'+film+'.webp'} muted playsInline loop preload="none" aria-hidden="true"/>:<Image src={still} alt="" width={1000} height={700} sizes="(max-width: 800px) 90vw, 48vw" />;
}

export default function PortfolioScene({projects,label,locale}:{projects:SceneProject[]; label:string; locale:Locale}) {
  const [active,setActive]=useState(0);
  const [paused,setPaused]=useState(false);
  const id=useId();
  const project=projects[active];
  const copy=portfolioLanguage(locale);
  const swipe=useRef<{x:number;y:number}|null>(null);
  if(!project) return null;
  const move=(event:PointerEvent<HTMLDivElement>)=>{
    if(event.pointerType!=='mouse')return;
    const rect=event.currentTarget.getBoundingClientRect();
    event.currentTarget.style.setProperty('--tilt',((event.clientX-rect.x)/rect.width-.5)*8+'deg');
    event.currentTarget.style.setProperty('--slope',((event.clientY-rect.y)/rect.height-.5)*-5+'deg');
  };
  return <div className={css.player}>
    <div className={css.well} onPointerMove={move}
      onPointerLeave={e=>{e.currentTarget.style.removeProperty('--tilt');e.currentTarget.style.removeProperty('--slope')}}
      onPointerDown={e=>{if(e.pointerType==='touch')swipe.current={x:e.clientX,y:e.clientY}}}
      onPointerCancel={()=>{swipe.current=null}}
      onPointerUp={e=>{
        if(!swipe.current)return;
        const dx=e.clientX-swipe.current.x,dy=e.clientY-swipe.current.y;
        if(Math.abs(dx)>50 && Math.abs(dx)>Math.abs(dy)*1.6)setActive(i=>(i+(dx<0?1:-1)+projects.length)%projects.length);
        swipe.current=null;
      }}>
      <div id={id} className={css.strip}>
        <div className={css.picture} key={project.id}>
          <Clip film={project.film} still={project.image} paused={paused}/>
          <div className={css.title} aria-live="polite">
            <span>{project.sector}</span>
            <a href={project.url} target="_blank" rel="noreferrer">{project.name}<ArrowUpRight size={26}/></a>
          </div>
          <div className={css.hair} aria-hidden="true"/>
        </div>
        {project.film && <button className={css.pause} aria-label={paused?copy.play:copy.pause} type="button" onClick={()=>setPaused(v=>!v)}>{paused?<Play size={16}/>:<Pause size={16}/>}</button>}
      </div>
    </div>
    <div className={css.filmstrip} role="group" aria-label={label}>{projects.map((p,i)=>
      <button key={p.id} type="button" aria-controls={id} aria-pressed={i===active} onClick={()=>setActive(i)}>
        <Image src={p.image} width={90} height={64} alt="" sizes="56px"/><span>{p.name}</span>
      </button>)}</div>
    <a className={css.talk} href={whatsappLink(copy.reference.replace('{name}',project.name))} target="_blank" rel="noreferrer"><MessageCircle size={16}/>{copy.discuss}<ArrowUpRight size={16}/></a>
  </div>;
}
