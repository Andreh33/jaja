'use client';
import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import s from './case.module.css';
export default function CaseFilm({name,film}:{name:string;film:string}){
 const ref=useRef<HTMLVideoElement>(null);
 const [paused,set]=useState(false);
 const [playing,setPlaying]=useState(false);
 useEffect(()=>{
   const el=ref.current;if(!el)return;
   let visible=true;
   const update=()=>{if(!visible||paused||document.hidden)el.pause();else void el.play().catch(()=>set(true))};
   const watch=new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;update()});
   watch.observe(el);
   document.addEventListener('visibilitychange',update);
   return ()=>{watch.disconnect();el.pause();document.removeEventListener('visibilitychange',update)};
 },[paused]);
 return <div className={s.film}>
   <video ref={ref} aria-label={'Película de portada de '+name} muted playsInline loop poster={'/estudio/'+film+'.webp'} src={'/estudio/'+film+'.mp4'} onPlaying={()=>setPlaying(true)} onPause={()=>setPlaying(false)}/>
   <button type="button" onClick={()=>set(playing)} aria-label={playing?'Pausar vídeo':'Reproducir vídeo'}>{playing?<Pause size={19}/>:<Play size={19}/>}</button>
 </div>;
}
