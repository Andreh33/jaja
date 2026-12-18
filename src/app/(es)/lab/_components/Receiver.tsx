'use client';
import { useEffect, useRef, useState } from 'react';
import { animateSea } from '../eco/sea';
import { desktopWallpaper } from '../1998/wallpaper';
import { ArrowDown, ArrowUpRight } from 'lucide-react';
import Link from 'next/link';
import styles from './Receiver.module.css';

const channels=[
  {id:'eco', label:'El fantasma de ayer', name:'Eco', number:'01', summary:'Sigue el rastro de una medusa y responde con su reflejo. Después, deja una pista para la siguiente persona.', action:'Seguir el eco'},
  {id:'senal', label:'Canal fantasma', name:'Señal', number:'404', summary:'Encaja las tres ondas con los diales del receptor. Al 92 % podrás capturar cada señal.',action:'Sintonizar el canal'},
  {id:'1998', label:'Latech 1998', name:'Disquete', number:'98', summary:'Abre un escritorio de otra época. Explora la papelera, repara un circuito y recupera una cinta con dos juegos originales.', action:'Abrir el disquete'},
];
function Dial({channel}:{channel:string}){
  const scene=useRef<HTMLCanvasElement>(null);
  useEffect(()=>{
    const canvas=scene.current;
    if(!canvas)return;
    let cancelled=false;
    let dispose:(()=>void)|undefined;
    if(channel==='eco') {
      dispose=animateSea(canvas,()=>({lead:0,you:2,beat:0,miss:false,together:true,recording:false}));
    } else if (channel==='1998'){
      dispose=desktopWallpaper(canvas,'noche');
    } else {
      const ctx=canvas.getContext('2d',{alpha:false});
      if(!ctx)return;
      let id=0,previous=0;
      const resize=()=>{
        canvas.width=Math.round(canvas.clientWidth*1.6);canvas.height=Math.round(canvas.clientHeight*1.6);
      };
      const observer=new ResizeObserver(resize);observer.observe(canvas);resize();
      function trace(now:number){
        if(!canvas||!ctx||cancelled)return;
        id=requestAnimationFrame(trace);
        if(now-previous<31)return;previous=now;
        const w=canvas.width,h=canvas.height,t=now/1400;
        ctx.fillStyle='#061d24';ctx.fillRect(0,0,w,h);
        ctx.strokeStyle='#71e6cf25';ctx.lineWidth=1;
        for(let i=0;i<20;i++) {
          ctx.beginPath();ctx.moveTo(i*w/20,0);ctx.lineTo(i*w/20,h);
          ctx.moveTo(0,h*i/14);ctx.lineTo(w,h*i/14);ctx.stroke();
        }
        ctx.globalCompositeOperation='lighter';
        for(let n=0;n<16;n++){
          ctx.beginPath();ctx.strokeStyle=`rgba(106,236,222,${.86-n*.052})`;ctx.lineWidth=n===0?3:1.6;
          for(let x=0;x<w;x+=3){
            const u=x/w*Math.PI, y=Math.sin(u*(4+Math.sin(t)*2)+t+n*.104)*Math.cos(2*u+n*.12+t*.6);
            const amp=Math.sin(u)*.37*(.88+.12*Math.cos(t+u));
            ctx.lineTo(x,h*.5+y*amp*h);
          }
          ctx.stroke();
        }
        ctx.globalCompositeOperation='source-over';
      }
      const visible=new IntersectionObserver(([entry])=>{
        cancelAnimationFrame(id);
        if(entry.isIntersecting)id=requestAnimationFrame(trace);
      });
      visible.observe(canvas);
      dispose=()=>{visible.disconnect();observer.disconnect();cancelAnimationFrame(id);};
    }
    return ()=>{cancelled=true;dispose?.();};
  },[channel]);
  return <canvas aria-hidden ref={scene} className={styles.preview} data-id={channel}/>;
}

export default function Receiver(){
  const [tab,setTab]=useState(0);
  const channel=channels[tab];
  return <section className={styles.hero} aria-label="Novedades de Latech Lab">
    <div className={styles.intro}>
      <h1>Latech<br/> Lab<span>.</span></h1>
      <p>Tres señales nuevas. Elige una frecuencia y descubre qué hay al otro lado.</p>
      <a href="#experimentos">Todos los experimentos <ArrowDown size={17} aria-hidden/></a>
    </div>
    <div className={styles.well}>
      <Link href={`/lab/${channel.id}`} aria-label={channel.action} className={styles.screen}>
        <Dial key={channel.id} channel={channel.id}/>
        <span className={styles.station}>LT / {channel.number}</span>
        <span className={styles.arrow}><ArrowUpRight size={25} aria-hidden /></span>
        {channel.id==='1998'&&<span className={styles.disk}>Latech<i>98</i></span>}
      </Link>
      <div className={styles.radio}>
        <div className={styles.buttons} role="group" aria-label="Elige una frecuencia">
          {channels.map((item,i)=><button type="button" aria-label={item.label} aria-pressed={tab===i} key={item.id} onClick={()=>setTab(i)}>
            <i/>{item.name}
          </button>)}
        </div>
        <span className={styles.speaker} aria-hidden />
        <button type="button" className={styles.knob} aria-label="Siguiente frecuencia" onClick={()=>setTab((tab+1)%3)}>
          <span style={{transform:`rotate(${(tab-1)*88}deg)`}}/>
        </button>
      </div>
      <div className={styles.info} aria-live="polite">
        <h2><Link href={`/lab/${channel.id}`}>{channel.label} <ArrowUpRight size={21}/></Link></h2>
        <p>{channel.summary}</p>
      </div>
    </div>
  </section>;
}
