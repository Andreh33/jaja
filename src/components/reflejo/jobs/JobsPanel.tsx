import {useEffect,useRef,useState} from 'react';
import {ArrowRight, Bike, BriefcaseBusiness, Check, Fish, Shield, Siren, X} from 'lucide-react';
import type {JobPanel,Site} from './shift';
import {sites} from './shift';
import css from './JobsPanel.module.css';

const roles=[
 {title:'Correos',Icon:Bike,short:'500 € por envío',start:'Reparto en moto',text:'Recoge la moto en la oficina. Sigue la ruta del minimapa, aparca cerca del destino y entrega el paquete a pie.',offices:['correosMontijo','correosPuebla']},
 {title:'Policía Local',Icon:Siren,short:'Patrulla urbana',start:'Control de velocidad',text:'Aparca en los dos puntos del mapa y monta el radar a pie. Quédate junto al trípode hasta terminar la lectura. Cobras 400 € por control y hasta 150 € más según el tráfico.',offices:['policiaMontijo','policiaPuebla']},
 {title:'Guardia Civil',Icon:Shield,short:'1.250 € por captura',start:'Persecución en Montijo',text:'Sal del cuartel en el vehículo de servicio. Separa el coche entre impactos. Al quinto, sigue al enmascarado a pie y usa el pulso a corta distancia.',offices:['guardiaCivil']},
 {title:'Mercados',Icon:Fish,short:'Pescado y carne',start:'Venta en la plaza',text:'Abre la mochila junto al mostrador. Recibirás 120 € por pieza de caza. El precio del pescado depende de la especie, el tamaño y la rareza.',offices:['mercadoMontijo','mercadoPuebla']},
] as const;
type Props={active?:JobPanel;close():void;choose(site:Site|'finish',short?:boolean):Promise<string|undefined>};
export function JobsPanel({active,close,choose}:Props){
 const [index,select]=useState(Math.max(0,roles.findIndex(role=>role.offices.some(id=>id===active?.site))));
 const [short,setShort]=useState(false);
 const [waiting,busy]=useState(false),[error,set]=useState('');
 const ref=useRef<HTMLElement>(null);
 useEffect(()=>{ref.current?.focus()},[]);
 const item=roles[index];
 async function go(site:Site|'finish'){
   if(waiting)return;
   busy(true);set('');
   try{set(await choose(site,index===0&&short)??'')}catch{set('No se pudo abrir esta zona. Inténtalo otra vez.')}
   finally{busy(false)}
 }
 return <div className={css.shade} data-jobs="">
  <section ref={ref} role="dialog" aria-modal="true" aria-label="Trabajos" tabIndex={-1} className={css.panel}
    onKeyDown={e=>{
      if(e.key==='Escape'){e.preventDefault();e.stopPropagation();if(!waiting)close()}
      if(e.key!=='Tab')return;
      const keys=ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
      if(!keys?.length)return;
      if(e.shiftKey&&(e.target===ref.current||e.target===keys[0])){e.preventDefault();keys[keys.length-1].focus()}
      else if(!e.shiftKey&&e.target===keys[keys.length-1]){e.preventDefault();keys[0].focus()}
    }}>
   <header><h2>Trabajos</h2><button aria-label="Cerrar trabajos" disabled={waiting} onClick={close}><X size={20}/></button></header>
   <div className={css.grid}>
    <nav aria-label="Elige un trabajo">{roles.map(({title,short,Icon},i)=><button key={title} aria-pressed={i===index} disabled={waiting}
      onClick={()=>{select(i);set('')}}><Icon/><span>{title}<small>{short}</small></span>{i===index&&<Check size={17}/>}</button>)}</nav>
    <aside><h3>{item.start}</h3><p>{item.text}</p>
     {!active?.site&&index===0&&<label style={{display:'flex',gap:9,alignItems:'center',paddingBlock:8,cursor:'pointer'}}>
      <input type="checkbox" checked={short} onChange={event=>setShort(event.target.checked)} disabled={waiting}/>
      {short?'Ruta corta · 1 envío':'Ruta corta · reducir de 3 a 1 envío'}
     </label>}
     {active?.site?<><b>{active.title}</b><p>{active.hint}</p><button disabled={waiting} onClick={close}>Volver al turno</button>
       <button className={css.stop} disabled={waiting} onClick={()=>void go('finish')}>Finalizar turno</button></>:
       item.offices.map(key=><button key={key} disabled={waiting} onClick={()=>void go(key)}><span>Ir a {sites[key].zone}<small>{sites[key].hint}</small></span><ArrowRight size={18}/></button>)}
     {waiting&&<p role="status">Preparando la zona…</p>}{error&&<p role="alert">{error}</p>}
    </aside>
   </div>
  </section>
 </div>;
}
export function JobHint({job,touch,act,press}:{job:JobPanel;touch:boolean;act(keyboard:boolean):void;press?(action:string|null):void}){
 return <div className={css.hint}>
   <BriefcaseBusiness size={19}/><span><b>{job.title} {job.count}</b><small>{job.hint}</small></span>
   {job.button&&<button onPointerDown={()=>press?.(job.button??null)} onPointerCancel={()=>press?.(null)} onClick={e=>act(e.detail===0)}>{!touch&&'E · '}{job.button}</button>}
 </div>;
}
