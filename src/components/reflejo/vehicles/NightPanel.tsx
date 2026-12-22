'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowRight,CarFront,Flag,Moon,RotateCcw,X} from 'lucide-react';
import type {NightStart,RoadStatus} from './driving';
import {nightRoutes,driftZones,type NightRoute} from './night-routes';
import {driftPrize,racePrize,stakes} from './account';
import css from './NightPanel.module.css';

type Props={
 road:RoadStatus;
 car?:string;
 launch:(event:NightStart)=>Promise<string|undefined>;
 close:()=>void;
 dealer:()=>void;
};
const euros=(n:number)=>n.toLocaleString('es-ES')+' €';
function Trace({route}:{route?:NightRoute}){
 const path=route?.path??[];
 const xs=path.map(p=>p.x),zs=path.map(p=>p.z);
 const cx=(Math.min(...xs)+Math.max(...xs))/2,cz=(Math.min(...zs)+Math.max(...zs))/2;
 const scale=Math.min(244/Math.max(1,Math.max(...xs)-Math.min(...xs)),134/Math.max(1,Math.max(...zs)-Math.min(...zs)));
 const xy=path.map(({x,z})=>[(x-cx)*scale+150,(z-cz)*scale+86]);
 return <svg className={css.trace} viewBox="0 0 300 172" aria-hidden="true">
  {route?<><polyline points={xy.join(' ')}/>
   {[0,...route.gates].map((p,i)=><circle key={i} cx={xy[p][0]} cy={xy[p][1]} r={i===0||p===path.length-1?6:4}/>)}
  </>:<>
   <circle cx="150" cy="86" r="72" strokeDasharray="2 7"/>
   <path d="M56 86 C56 21 117 44 150 86 S244 151 244 86 S182 43 150 86 S56 151 56 86" />
  </>}
 </svg>;
}
export default function NightPanel({road,car,launch,close,dealer}:Props){
 const [selected,select]=useState(0),[stake,setStake]=useState(0);
 const [busy,wait]=useState(false),[error,fail]=useState('');
 const root=useRef<HTMLElement>(null),pending=useRef(false);
 useEffect(()=>{root.current?.querySelector<HTMLButtonElement>('button[aria-pressed=true]')?.focus()},[]);
 const route=nightRoutes[selected],drift=driftZones[selected-nightRoutes.length];
 const event=route??drift;
 const active=!!(road.race||road.drift),wanted=!!(road.pursuit||road.arrest);
 const locked=active||wanted;
 const cash=route?racePrize:driftPrize;
 async function enter(){
  if(locked||pending.current)return;
  if(!car){dealer();return}
  pending.current=true;wait(true);fail('');
  try{
   const reason=await launch({kind:route?'route':'drift',index:route?selected:selected-nightRoutes.length,stake});
   if(reason)fail(reason);
  }catch{fail('No se pudo preparar la salida. Vuelve a intentarlo.')}
  finally{pending.current=false;wait(false)}
 }
 return <div className={css.shade}>
  <section className={css.panel} ref={root} role="dialog" aria-modal="true" aria-labelledby="night-title" data-night-race="" onKeyDown={e=>{
    e.stopPropagation();
    if(e.key==='Escape'&&!busy)close();
    if(e.key!=='Tab')return;
    const items=e.currentTarget.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
    const first=items[0],last=items[items.length-1];
    if(e.shiftKey?e.target===first:e.target===last){e.preventDefault();(e.shiftKey?last:first)?.focus()}
  }}>
   <header><span><Moon/> Vegas Bajas</span><strong>{euros(road.balance)}</strong>
    <button aria-label="Volver a pausa" onClick={close} disabled={busy}><X/></button></header>
   <h2 id="night-title">Noches de carreras</h2>
   <div className={css.grid}>
    <div>
     <nav aria-label="Pruebas nocturnas">{[...nightRoutes,...driftZones].map((item,i)=>
      <button key={item.start.id} disabled={busy} aria-pressed={i===selected} onClick={()=>{select(i);fail('')}}>
       {i<nightRoutes.length?<Flag/>:<RotateCcw/>}<span>{item.name}<small>{i<nightRoutes.length?'Ruta libre':'Derrape'}</small></span><ArrowRight/>
      </button>)}</nav>
     <p>Para un duelo sin apuesta, acércate a un coche que vaya en tu sentido y toca Ráfagas o pulsa F dos veces.</p>
    </div>
    <div className={css.preview}>
     <Trace key={selected} route={route}/>
     <strong>{event.start.hint}</strong>
     <p>{route?'Pasa los '+route.gates.length+' controles en orden. Elige tus calles y gana a los dos rivales.':'Suma 2500 puntos en 60 s. Encadena derrapes dentro de un radio de '+drift.radius+' m.'}</p>
    </div>
   </div>
   <footer>
    <div className={css.stakes} role="group" aria-label="Apuesta opcional">
     {stakes.map(n=><button key={n} aria-pressed={stake===n} disabled={busy||locked||road.balance<n} onClick={()=>{setStake(n);fail('')}}>{n?euros(n):'Sin apuesta'}</button>)}
    </div>
    <p>{stake?'Si ganas, sumas '+euros(cash+stake)+'. Si pierdes o abandonas, pierdes '+euros(stake)+'.':'Premio de '+euros(cash)+' sin arriesgar saldo.'} Solo dinero del juego.</p>
    <div className={css.actions}>
     <span role="status">{error||(wanted?'Espera a que termine la persecución.':active?'Prueba en curso. Pulsa J al volante para abandonarla.':car||'Necesitas estar al volante de un coche.')}</span>
     <button className={css.start} disabled={busy||locked} onClick={enter}>
      {busy?'Preparando…':car?'Ir a la salida':'Ir a Autos RS'}{car?<ArrowRight/>:<CarFront/>}
     </button>
    </div>
   </footer>
  </section>
 </div>;
}
