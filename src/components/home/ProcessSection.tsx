'use client';
import {useEffect,useRef,useState} from 'react';
import Link from 'next/link';
import {ArrowDown,ArrowUpRight,RotateCcw} from 'lucide-react';
import type {createTelevision} from './television-model';
import css from './ProcessSection.module.css';

const steps=[
  ['El encargo.', '¿Qué pasa cuando alguien pregunta por un coche? Si el vendedor tiene que pedir una captura para saber de cuál hablan, ya tenemos por dónde empezar.'],
  ['La prueba.', 'Ponemos dos coches en pantalla. Antes de programar el catálogo entero, probamos contigo si desde el móvil se distinguen bien y es fácil cambiar uno por otro.'],
  ['La conexión.', 'La ficha que ves y el aviso que llega al equipo comparten una referencia. Conectamos los datos del catálogo con la herramienta donde atiendes cada consulta.'],
  ['La entrega.', 'Hacemos el recorrido completo en un teléfono. Cambiamos un coche, elegimos hora y comprobamos qué llega al otro lado. Después de publicar, medimos dónde se detiene la gente.'],
];
type Model=ReturnType<typeof createTelevision>;

export default function ProcessSection() {
  const section=useRef<HTMLElement>(null);
  const dock=useRef<HTMLDivElement>(null);
  const canvas=useRef<HTMLCanvasElement>(null);
  const stage=useRef<Model|null>(null);
  const [chapter,setChapter]=useState(0);
  const [shown,setShown]=useState(false);
  const [error,setError]=useState(false);
  useEffect(()=>{
    const target=section.current, surface=canvas.current,plane=dock.current;
    if(!target||!surface||!plane)return;
    let disposed=false,near=false,visible=false,raf=0,requested=false;
    const sync=()=>stage.current?.animate(visible&&!document.hidden);
    const measure=()=>{
      raf=0;
      const rect=target.getBoundingClientRect();
      const p=Math.min(1,Math.max(0,-rect.top/Math.max(1,rect.height-plane.offsetHeight)));
      stage.current?.progress(p);
      target.style.setProperty('--pos',String(p));
      setChapter(Math.min(3,Math.floor(p*4)));
    };
    const scroll=()=>{if(!raf && near)raf=requestAnimationFrame(measure)};
    const load=()=>{
      if(requested)return;
      requested=true;
      void import('./television-model').then(({createTelevision})=>{
        if(disposed)return;
        stage.current=createTelevision({canvas:surface,onReady:()=>setShown(true),onError:()=>setError(true)});
        measure();sync();
      }).catch(()=>{if(!disposed)setError(true)});
    };
    const upcoming=new IntersectionObserver(([entry])=>{
      near=entry.isIntersecting;if(near){load();scroll()}
    },{rootMargin:'520px 0px'});
    const watch=new IntersectionObserver(([entry])=>{
      visible=entry.isIntersecting;sync();scroll();
    });
    upcoming.observe(target);watch.observe(plane);
    window.addEventListener('scroll',scroll,{passive:true});
    window.addEventListener('resize',scroll);
    document.addEventListener('visibilitychange',sync);
    return ()=>{
      disposed=true;cancelAnimationFrame(raf);
      upcoming.disconnect();watch.disconnect();
      window.removeEventListener('scroll',scroll);
      window.removeEventListener('resize',scroll);
      document.removeEventListener('visibilitychange',sync);
      stage.current?.dispose();stage.current=null;
    };
  },[]);
  const seek=(i:number)=>{
    const target=section.current,plane=dock.current;
    if(!target||!plane)return;
    const r=target.getBoundingClientRect();
    const p=[.015,.35,.615,.98][i];
    window.scrollBy({top:r.top+(r.height-plane.offsetHeight)*p,behavior:'smooth'});
  };
  return <section id="proceso" ref={section} className={css.track} aria-labelledby="process-heading" data-chapter={chapter} data-error={error}>
    <div className={css.dock} ref={dock}>
      <div className={css.content}>
        <div className={css.heading}>
          <div className={css.label}>Cómo lo hacemos</div>
          <h2 id="process-heading">Por dentro.</h2>
        </div>
        <div className={css.model} data-on={shown&&!error} onPointerMove={event=>{
          if(event.pointerType!=='mouse')return;
          const rect=event.currentTarget.getBoundingClientRect();
          stage.current?.view((event.clientX-rect.x)/rect.width*2-1,(event.clientY-rect.y)/rect.height*2-1);
        }} onPointerLeave={()=>stage.current?.view(0,0)} aria-hidden="true">
          <div className={css.drawing}>
            {[0,1,2,3].map(n=><div key={n} className={css.layer} style={{'--n':n-1.5} as React.CSSProperties}><span/></div>)}
          </div>
          <canvas ref={canvas} data-studio-set=""/>
        </div>
        <div className={css.copy}>
          <ol>{steps.map(([title,text],i)=><li key={title} aria-hidden={i!==chapter} data-active={i===chapter}>
            <h3>{title}</h3>
            <p>{text}</p>
          </li>)}</ol>
          <div className={css.controls} role="group" aria-label="Pasos del proyecto">
            {steps.map(([name],i)=><button type="button" aria-pressed={i===chapter} key={name} onClick={()=>seek(i)} aria-label={'Paso '+(i+1)+'. '+name}>0{i+1}</button>)}
            <button type="button" className={css.next} onClick={()=>seek(chapter<3?chapter+1:0)} aria-label={chapter<3?'Paso siguiente':'Volver al primer paso'}>{chapter<3?<ArrowDown size={18}/>:<RotateCcw size={18}/>}</button>
          </div>
        </div>
        <div className={css.foot}>
          <Link href="/demo/motor-0-1-compare-0">Probar el ejemplo <ArrowUpRight size={17}/></Link>
          <a href="#tu-proyecto">Tu proyecto <ArrowDown size={16}/></a>
        </div>
      </div>
    </div>
  </section>;
}
