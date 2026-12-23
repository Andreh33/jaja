import {gamePrice} from './vehicles/account';
import {useEffect,useRef,useState} from 'react';
import {ArrowRightLeft,Backpack,BadgeCheck,CircleDot,Crosshair,Fish,FishingRod,KeyRound,Plus,Rabbit,Radio,Spool,X} from 'lucide-react';
import type {Inventory} from './inventory';
import {methods,rods,lines,reels,lures,type FishingGear} from './pesca-reglas';
import {models} from './vehicles/custom/catalog';
import css from './Inventory.module.css';

const gearTypes={method:'Modalidad',lure:'Cebo',rod:'Caña',line:'Sedal',reel:'Carrete'};
const catalog={method:methods,lure:lures,rod:rods,line:lines,reel:reels};
const euros=(n:number)=>n.toLocaleString('es-ES')+' €';
const stats=(p:{cm:number;kg:number})=>p.cm+' cm · '+p.kg.toLocaleString('es-ES')+' kg';

export default function InventoryPanel({inventory,close}:{inventory:Inventory;close():void}){
 const ref=useRef<HTMLElement>(null);
 const [data,setData]=useState(inventory.read);
 const [note,setNote]=useState('');
 const [tab,setTab]=useState<'bag'|'gear'>('bag');
 const [slot,select]=useState(-1);
 const [choice,choose]=useState<number>();
 const [type,category]=useState<keyof FishingGear>('method');
 const [confirm,ask]=useState<boolean|'game'>(false);
 const {gear,levels,balance,slots,fish,wornFish,free,store,bag,pending}=data;
 const catchOfDay=fish.find(f=>f.id===choice);
 const total=fish.reduce((n,f)=>n+f.price,0);
 function refresh(text=''){
  setData(inventory.read());setNote(text);ask(false);
 }
 useEffect(()=>{
  ref.current?.focus();
  const id=setInterval(()=>setData(inventory.read()),800);
  return ()=>clearInterval(id);
 },[inventory]);
 function clear(){choose(undefined);select(-1);ask(false);setNote('')}
 function wear(key:string|null){
  if(inventory.wear(slot,key)){clear();refresh(key?'Objeto equipado':'Hueco libre')}
  else refresh('No hay espacio. Libera un hueco o intercambia objetos.');
 }
 function sell(id?:number){
  const value=inventory.sell(id);
  clear();refresh(value?'Venta · +'+euros(value):'No se ha podido vender');
 }
 function sellMeat(all=false){
  const amount=inventory.sellGame(all);
  clear();refresh(amount?'Venta de carne · +'+euros(amount):'No se ha podido vender');
 }
 const kit=[
  {id:'gun',label:'Escopeta',Icon:Crosshair},{id:'rod',label:rods[gear.rod].name,Icon:FishingRod},
  {id:'lure',label:lures[gear.lure].name,Icon:Fish},{id:'line',label:'Sedal',Icon:Spool},
  {id:'reel',label:'Carrete',Icon:CircleDot},{id:'radio',label:'Radio',Icon:Radio},
  ...(data.licensed?[{id:'license',label:'Carnet',Icon:BadgeCheck}]:[]),
  ...(data.keys.length?[{id:'keys',label:'Llaves',Icon:KeyRound}]:[]),
  ...(bag||slots.includes('game')?[{id:'game',label:'Pieza de caza',Icon:Rabbit}]:[]),
  ...[...fish,...wornFish].map(f=>({id:'fish-'+f.id,label:f.name+' '+f.cm+' cm',Icon:Fish})),
 ];
 function tackle(i:number){
  const bought=i>levels[type];
  const ok=inventory.tackle(type,i);
  refresh(ok?(bought?'Compra completada · ':'Equipado · ')+catalog[type][i].name:
   type==='method'?'Primero compra un cebo compatible.':'No se ha podido equipar.');
 }
 return <div className={css.shade} data-inventory="">
  <section className={css.pack} ref={ref} tabIndex={-1} role="dialog" aria-modal="true" aria-label="Mochila del personaje"
   onKeyDown={e=>{
    if(e.key==='Escape'){e.preventDefault();e.stopPropagation();close()}
    if(e.key==='Tab'){
     const list=ref.current?.querySelectorAll<HTMLButtonElement>('button:not(:disabled)');
     if(!list?.length)return;
     const last=list[list.length-1];
     if(e.shiftKey&&(document.activeElement===ref.current||document.activeElement===list[0])){e.preventDefault();last.focus()}
     else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();list[0].focus()}
    }
   }}>
   <header><h2>{tab==='bag'?'Mochila':'Pesca'}</h2><strong>{euros(balance)}</strong><button aria-label="Cerrar mochila" onClick={close}><X/></button></header>
   <nav>
    <button aria-pressed={tab==='bag'} onClick={()=>{clear();setTab('bag')}}><Backpack/>Inventario · {12-free}/12</button>
    <button aria-pressed={tab==='gear'} onClick={()=>{clear();setTab('gear')}}><FishingRod/>Equipo de pesca</button>
   </nav>
   {tab==='bag'?<div className={css.columns}>
    <div><h3>Personaje · 4 huecos</h3>
     <div className={css.slots}>{slots.map((key,i)=>{
      const item=kit.find(a=>a.id===key),Icon=item?.Icon??Plus;
      return <button key={i} aria-pressed={slot===i} onClick={()=>{clear();select(slot===i?-1:i)}}><Icon/><span>{item?.label??'Hueco '+(i+1)}</span></button>;
     })}</div>
     <h3>Carga · {free} libres</h3>
     <div className={css.slots}>{Array.from({length:12},(_,i)=>{
      const p=fish[i],game=!p&&i<fish.length+bag;
      if(!p&&!game)return <i key={i}>{String(i+1).padStart(2,'0')}</i>;
      return <button key={i} data-rare={p?.legendary} aria-pressed={choice===(p?.id??0)} onClick={()=>{
       if(slot!==-1)wear(p?'fish-'+p.id:'game');
       else {clear();choose(p?.id??0)}
      }}>{p?<Fish/>:<Rabbit/>}<span>{p?p.name+' '+p.cm+' cm':'Caza'}</span></button>;
     })}</div>
    </div>
    <aside>
     {slot!==-1?<><h3>Asignar al hueco {slot+1}</h3>
      <div className={css.options}>{kit.map(k=><button key={k.id} aria-pressed={slots[slot]===k.id} onClick={()=>wear(k.id)}><k.Icon/>{k.label}</button>)}</div>
      {slots[slot]&&<button onClick={()=>wear(null)}>Quitar del personaje</button>}
      <button onClick={clear}>Volver</button></>:<>
      {catchOfDay||choice===0?<><h3>{catchOfDay?.legendary?'Legendario · ×100':'Seleccionado'}</h3>
       <strong>{catchOfDay?catchOfDay.name+' · '+euros(catchOfDay.price):bag+' piezas de caza'}</strong>
       <p>{catchOfDay?stats(catchOfDay):'Para llevarlas al maletero, detén el coche y pulsa Guardar.'}</p>
       {store&&catchOfDay&&<button className={css.main} onClick={()=>sell(catchOfDay.id)}>Vender · {euros(catchOfDay.price)}</button>}
       {store&&choice===0&&bag>0&&<button className={css.main} onClick={()=>sellMeat()}>Vender una pieza · {euros(gamePrice)}</button>}
       <button onClick={()=>{if(!confirm){ask(true);return}inventory.release(choice!);clear();refresh('Has soltado una pieza')}}>{confirm?'Confirmar':'Soltar una pieza'}</button>
       <button onClick={clear}>Volver</button>
      </>:<>
       <h3>{store?'Pescado y carne de caza':'Inventario'}</h3>
       <strong>{fish.length} peces · {bag} piezas de caza</strong>
       <p>Elige un hueco del personaje y después el objeto que quieras llevar. Puedes intercambiarlos.</p>
       {total>0&&<p>{store?'Selecciona un pez para venderlo por separado.':'Vende en las tiendas del Distrito desde el botón de mochila.'}</p>}
       {store&&total>0&&<button className={css.main} onClick={()=>confirm===true?sell():ask(true)}>{confirm===true?'Confirmar venta':'Vender pescado'} · {euros(total)}</button>}
       {store&&bag>0&&<button className={css.main} onClick={()=>confirm==='game'?sellMeat(true):ask('game')}>{confirm==='game'?'Confirmar venta':'Vender carne'} · {euros(bag*gamePrice)}</button>}
       {!store&&bag>0&&<p>Vende la caza en el mercado. Puedes localizarlo en Pausa → Trabajos.</p>}
       {pending>0&&<button disabled={!free} onClick={()=>refresh('Recogidas · '+inventory.claim())}>Recoger premio · {pending} pendientes</button>}
       {!!data.keys.length&&<p>Llaves · {data.keys.map(i=>models[i]).join(', ')}</p>}
       <button onClick={()=>setTab('gear')}><ArrowRightLeft/>Cambiar aparejo</button>
      </>}
     </>}
    </aside>
   </div>:<div className={css.columns}>
    <div className={css.types}>
     <h3>Para el próximo lance</h3>
     {(Object.keys(gearTypes) as (keyof FishingGear)[]).map(t=>
      <button key={t} aria-pressed={type===t} onClick={()=>{category(t);setNote('')}}>{gearTypes[t]} <span>{catalog[t][gear[t]].name}</span></button>)}
     <p>El siluro exige una caña potente, sedal resistente y buen carrete. Afloja cuando suba la tensión.</p>
    </div>
    <aside><h3>{gearTypes[type]}</h3>
     {catalog[type].map((item,i)=>{
      const price=levels[type]<i?item.price:0;
      return <button className={css.option} key={i} disabled={i>levels[type]+1||price>balance} aria-pressed={gear[type]===i} onClick={()=>tackle(i)}>
       <span>{item.name}<small>{item.description}</small></span><b>{gear[type]===i?'En uso':price?euros(price):'Usar'}</b>
      </button>;
     })}
    </aside>
   </div>}
   <footer role="status">{note||(tab==='gear'?'Desbloquea las mejoras de cada categoría en orden.':'Las piezas equipadas se guardan aparte de la mochila.')}</footer>
  </section>
 </div>;
}
