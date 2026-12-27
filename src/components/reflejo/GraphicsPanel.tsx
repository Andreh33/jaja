import {useEffect,useRef,type KeyboardEvent} from 'react';
import {Aperture,Check,Gauge,Layers3,MonitorCog,MonitorUp,ScanLine,SlidersHorizontal,Sparkles,X} from 'lucide-react';
import {graphicsLevels,type GraphicsSettings,type GraphicsValues} from './graphics';
import {minFov,maxFov} from './lens';
import css from './GraphicsPanel.module.css';

const profiles=[
 {id:'auto',name:'Automático',icon:MonitorCog},
 {id:'performance',name:'Rendimiento',icon:Gauge},
 {id:'balanced',name:'Equilibrado',icon:Layers3},
 {id:'ultra',name:'Ultra',icon:Sparkles},
 {id:'qhd',name:'Ultra 2K',icon:MonitorUp},
 {id:'uhd',name:'Ultra 4K',icon:ScanLine},
 {id:'8k',name:'Ultra 8K',icon:Aperture},
] as const;
const rows=[
 {key:'shadows',label:'Sombras',options:['Bajas','Medias','Altas']},
 {key:'reflections',label:'Reflejos',options:['Bajos','Medios','Altos']},
 {key:'effects',label:'Efectos de luz',options:['Bajos','Medios','Altos']},
 {key:'world',label:'Detalle del entorno',options:['Bajo','Medio','Alto']},
] as const;
type Props={
 resolution?:string;
 fov:number;
 changeFov:(value:number)=>void;
 settings:GraphicsSettings;
 values:GraphicsValues;
 change:(next:GraphicsSettings)=>void;
 close:()=>void;
};

export default function GraphicsPanel({settings,values,change,close,resolution,fov,changeFov}:Props){
 const sheet=useRef<HTMLElement>(null);
 useEffect(()=>{
  const panel=sheet.current!;
  const selected=panel.querySelector<HTMLElement>('[data-profile][aria-pressed=true]');
  (selected??panel.querySelector('input'))?.focus({preventScroll:true});
 },[]);
 function key(event:KeyboardEvent<HTMLElement>){
  event.stopPropagation();
  if(event.key==='Escape'){event.preventDefault();close();return}
  if(event.key!=='Tab')return;
  const items=event.currentTarget.querySelectorAll<HTMLElement>('button,input');
  const start=items[0],end=items[items.length-1];
  if(event.shiftKey?event.target===start:event.target===end){
   event.preventDefault();
   (event.shiftKey?end:start).focus();
  }
 }
 function edit(partial:Partial<GraphicsValues>){
  change({profile:'custom',values:{...values,...partial}});
 }
 const descriptions={
  auto:'Se adapta mientras juegas. Ahora usa el modo '+profiles.find(p=>p.id===values.world)?.name+'.',
  performance:'Prioriza la fluidez y reduce el consumo gráfico.',
  balanced:'Combina una imagen nítida con efectos moderados.',
  ultra:'Resolución nativa y contornos definidos en pantallas de alta densidad.',
  qhd:'Hasta 2560 × 1440 · Texturas y sombras de alta precisión.',
  uhd:'Hasta 3840 × 2160 · Requiere una GPU potente.',
  '8k':'Más detalle en fachadas, sombras y reflejos. Requiere una GPU de gama alta.',
  custom:'Personalizado · Mantiene tus ajustes mientras juegas.',
 };
 const cinema=values.target===4320;
 const limited=resolution?.includes('Límite del equipo');
 return <div className={css.backdrop}>
  <section className={css.sheet} data-graphics="" ref={sheet} role="dialog" aria-modal="true" aria-labelledby="graphics-title" onKeyDown={key}>
   <header>
    <h2 id="graphics-title">Gráficos</h2>
    <button className={css.close} aria-label="Cerrar gráficos" onClick={close}><X/></button>
   </header>
   <div className={css.content}>
    <div className={css.choices}>
     <div className={css.profiles} role="group" aria-label="Modo gráfico">
      {profiles.map(({id,name,icon:Icon})=><button key={id} data-profile={id} data-ceiling={id==='8k'&&cinema} aria-pressed={settings.profile===id} onClick={()=>change({profile:id})}>
       <Icon aria-hidden="true"/>{name}{id==='8k'&&<small>7680 × 4320</small>}
      </button>)}
     </div>
     <p role="status">{limited?(cinema?'El dispositivo ha limitado la resolución a 4K o menos para mantener el juego estable.':'Se ha ajustado la resolución 3D para mantener el juego estable.'):descriptions[settings.profile]}{resolution&&<strong className={css.resolution}>Renderizado · {resolution}</strong>}</p>
    </div>
    <div className={css.controls}>
     <label className={css.scale}>
      <span>{values.target?'Escala '+(cinema?'8K':values.target===2160?'4K':'2K'):'Resolución 3D'}</span>
      <input type="range" min="50" max="100" step="5" aria-label="Resolución 3D" aria-valuetext={values.scale+' %'} value={values.scale} onChange={event=>edit({scale:event.target.valueAsNumber})}/>
      <output>{values.scale} %</output>
     </label>
     <label className={css.scale}>
      <span>Campo de visión</span>
      <input type="range" min={minFov} max={maxFov} step={1} aria-label="Campo de visión" aria-valuetext={fov+' grados verticales'} value={fov} onChange={event=>changeFov(event.target.valueAsNumber)}/>
      <output>{fov}°</output>
     </label>
     {cinema&&!limited&&<label className={css.adaptive}>
      <span>Resolución dinámica <small>Ajusta los píxeles al jugar para intentar mantener 30 FPS.</small></span>
      <input type="checkbox" role="switch" aria-label="Resolución dinámica" checked={!!values.dynamic} onChange={event=>edit({dynamic:event.target.checked})}/>
     </label>}
     {rows.map(({key,label,options})=><div className={css.row} key={key} role="group" aria-label={label}>
      <span>{label}</span>
      <div>
       {graphicsLevels.map((level,i)=><button key={level} aria-pressed={values[key]===level} onClick={()=>edit({[key]:level})}>{options[i]}</button>)}
      </div>
     </div>)}
    </div>
   </div>
   <footer>
    <span role="status"><SlidersHorizontal size={16} aria-hidden="true"/>Al abrir el juego · Equilibrado</span>
    <button className={css.done} onClick={close}>Listo <Check aria-hidden="true"/></button>
   </footer>
  </section>
 </div>;
}
