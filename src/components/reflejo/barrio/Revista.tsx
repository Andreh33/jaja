'use client';
import {useEffect,useRef,useState} from 'react';
import {ArrowUpRight,ArrowLeft,ChevronRight,MapPin,Share2,ArrowRight,Plus,Minus,X} from 'lucide-react';
import type {Engine,View} from '../controls';
import type {RoomClient} from '../network/types';
import type {Place} from '../city';
import {issues} from './hemeroteca';
import {share,cover,ilustracion} from './compartir';
import {sites} from './sitios';
import {basket,foods,cost,usedPrice,type Order} from './vida';
import {models} from '../vehicles/custom/catalog';
import css from './Revista.module.css';

type Props={api:Engine;room:RoomClient|null;night:boolean;light:()=>void;go:()=>void;mark:(point:Place)=>void;panel:(view:View)=>void;back:()=>void;notify:(msg:string)=>void};
const columns=['Portada','En la calle','Oficios','Fiestas','Vivienda'];
const topics=[
 ['super','cafe','night','hospital','rescue','mayor','dispute'],
 ['stall','load','cars','itv','wash'],
 ['show','roman','fair','expo','municipal','caravan'],
 ['visit0','visit1','visit2','visit3','visit4'],
];
const quote=(n:number)=>n.toLocaleString('es-ES')+' €';
function dateStr(at:number){return new Date(at).toLocaleDateString('es-ES',{day:'numeric',month:'long',year:'numeric'})}
const seed={title:'¿Tú de quién eres?',detail:'Puebla de la Calzada · Saluda a los vecinos y vuelve a por la primera noticia.'};

function Contest({roman,score}:{roman:boolean;score:(value:number)=>void}){
 const ref=useRef<HTMLSpanElement>(null),v=useRef(0);
 const [laps,lap]=useState(0),[sum,total]=useState(0);
 useEffect(()=>{
   let raf=0;const start=performance.now();
   const step=(t:number)=>{
     v.current=(1-Math.cos((t-start)*(.0038+.00057*laps)))/2;
     if(ref.current)ref.current.style.left=(v.current*100)+'%';
     raf=requestAnimationFrame(step);
   };
   raf=requestAnimationFrame(step);
   return ()=>cancelAnimationFrame(raf);
 },[laps]);
 return <div className={css.contest}>
  <p>{roman?'Carrera de cuadrigas · Marca el paso al cruzar el centro.':'Lanzamiento de alpargata · Suelta en el centro.'} {laps}/3 · {sum} pt</p>
  <div><span ref={ref}/></div>
  <button onClick={()=>{
   const n=sum+Math.round(333*(1-2*Math.abs(v.current-.5)));
   if(laps===2){score(n);lap(0);total(0)}
   else{lap(laps+1);total(n)}
  }}>{roman?'Arrear':'Lanzar'}</button>
 </div>;
}
export default function Revista({api,room,night,light,back,go,mark,panel,notify}:Props){
 const w=api.barrio;
 const [info,refresh]=useState(()=>w.state());
 const [club,update]=useState(()=>room?.club?.());
 const [edition,setEdition]=useState(0),[story,setStory]=useState(0);
 const [msg,message]=useState(''),[busy,wait]=useState(false),[game,setGame]=useState(false);
 const [key,select]=useState(()=>{
   if(info.street&&info.mail)return '';
   return info.nearby.find(k=>topics.some(t=>t.includes(k)))??'';
 });
 const [tab,open]=useState(()=>info.street||info.car?Math.max(0,topics.findIndex(t=>t.includes(key))+1):0);
 const [page,prepared]=useState<{lead:object;date:string;name?:string;file:File}>();
 const [answer,setAnswer]=useState(false);
 const [archive,reload]=useState(()=>issues(club));
 const now=archive[edition]??archive[0],date=dateStr(now[0]);
 const entries=now[1],lead=entries[story]??entries[0]??seed;
 const file=page?.lead===lead&&page.date===date&&page.name===club?.name?page.file:undefined;
 const current=topics[tab-1]?.includes(key)?key:topics[tab-1]?.[0];
 const place=sites[current],near=info.nearby.includes(current);
 const {shop:s,cart,car,stop,model}=info;
 useEffect(()=>room?.onClub?.(c=>{update(c);reload(issues(c))}),[room]);
 useEffect(()=>{
  let alive=true;
  cover(lead,date,club?.name).then(f=>{if(alive)prepared({lead,date,name:club?.name,file:f})}).catch(()=>{});
  return ()=>{alive=false};
 },[lead,date,club?.name]);
 const take=(i:number)=>{setStory(i)};
 function next(k:string){select(k);message('');setGame(false);setAnswer(false)}
 function buy(cmd:Order,leave=false){
  const r=w.transact(cmd);
  if(typeof r==='string'){message(r);return}
  refresh(w.state());message(r.label);reload(issues(club));
  if(leave){go();notify(r.label)}
 }
 const jump=async()=>{
  wait(true);const issue=await w.visit(current);wait(false);
  if(issue){message(issue);return}
  go();
  const tips:Record<string,string>={
   municipal:'Baja por los escalones y nada entre las marcas azules',
   caravan:'Pasa bajo el toldo y sube los dos peldaños',
   hospital:'Acércate a la mesa para ayudar con las pulseras',
   expo:'Desde el borde, elige «Jugar a Pulso» y pulsa cuando encajen los aros',
   show:'Busca la maleta junto al banco del andén',
  };
  notify(tips[current]??place.name+' · Pausa → El Reflejo para interactuar');
 };
 const item=(label:string,on:()=>void,disabled=false)=><button disabled={disabled||busy} onClick={on}>{label}<ArrowUpRight size={16}/></button>;
 const order=(label:string,cmd:Order,disabled=false,leave=false)=>item(label,()=>buy(cmd,leave),disabled);
 const choose=(id:number)=>{w.basket(id);refresh(w.state());message('')};
 const canRace=current==='roman'||current==='fair';
 return <section className={css.veil} aria-label="El Reflejo">
 <article className={css.paper}>
 <header>
  <button aria-label="Volver a pausa" onClick={back}><ArrowLeft/></button>
  <span>LA VEGA <b>✳</b> {date}</span>
  <span>{quote(info.balance)}</span>
  <button aria-label="Volver al juego" onClick={go}><X/></button>
 </header>
 <nav>{columns.map((name,i)=><button key={i} aria-pressed={i===tab} onClick={()=>{
  open(i);next(topics[i-1]?.find(k=>info.nearby.includes(k))??topics[i-1]?.[0]??'');
 }}>{name}</button>)}</nav>
 {!tab?<div className={css.issue}>
   <div className={css.head}><h1>El Reflejo</h1><div>Edición semanal <i>✳</i> {club?.name??'Crónica local'}</div></div>
   <div className={css.feature}>
    <div role="img" aria-label="Portada de la Vega" className={css.photo} style={{backgroundImage:'url("'+ilustracion(lead)+'")'}}/>
    <h2>{lead.title}</h2><p>{lead.detail}</p>
   </div>
   <aside>
    <div className={css.dates}><button disabled={edition>=archive.length-1} aria-label="Semana anterior" onClick={()=>{setEdition(edition+1);take(0)}}><ArrowLeft/></button>Hemeroteca<button disabled={!edition} aria-label="Semana siguiente" onClick={()=>{setEdition(edition-1);take(0)}}><ArrowRight/></button></div>
    {!!entries.length&&entries.map((e,i)=><button className={css.link} key={i} aria-pressed={i===story} onClick={()=>take(i)}><b>{String(i+1).padStart(2,'0')}</b>{e.title}<ChevronRight/></button>)}
    {!entries.length&&<p>Tu semana empieza en la plaza. Pasa por el mercado, haz un reparto o busca la maleta de la compañía en El Molino.</p>}
    <button className={css.share} disabled={!file} onClick={()=>file&&void share(file).catch(()=>message('No se pudo compartir'))}><Share2/>Compartir portada</button>
    <p>Las fotos se guardan en este navegador. Solo se comparte la portada que elijas.</p>
    {item(room?'Ver mi cuadrilla':'Jugar con amigos',()=>panel('social'))}
   </aside>
 </div>:<div className={css.plans}>
  <div className={css.index}>
   <h1>El Reflejo</h1>
   {topics[tab-1].map((k,i)=><button key={k} className={css.link} aria-pressed={k===current} onClick={()=>next(k)}><b>{info.nearby.includes(k)?'●':String(i+1).padStart(2,'0')}</b>{sites[k].name}<ChevronRight/></button>)}
   {tab===4&&item('Mi casa y garaje',()=>panel('house'))}
   {tab===4&&item('Finca y camping',()=>panel('farm'))}
   {tab===3&&item('Eventos de la cuadrilla',()=>panel('social'))}
  </div>
  <div className={css.detail} key={current}>
   <small>{near?'● Aquí mismo  /  ':''}{place.zone}</small>
   <h2>{place.name}</h2><p>{place.hint}</p>
   <div className={css.choices}>
   {!near&&item('Ir ahora',()=>void jump(),!!car||info.busy)}
   <button onClick={()=>mark(place)}><MapPin size={16}/>Marcar ruta</button>
   {near&&item('Volver a la calle',go)}
   </div>
   {current==='load'&&<p>Trae un coche autorizado. Carga aquí y entrega sin bajarte. Si dejas el coche, vuelve por el pedido.</p>}
   {current==='load'&&stop&&<><p>{stop.name} · {info.rolling?info.metres+' m al volante':'Vuelve a cargar en origen si has dejado el coche'}</p>
    {item('Ruta de entrega',()=>mark(stop))}{info.close&&order('Entregar · +320 €',{kind:'delivery'})}</>}
   {(current==='show'||current==='fair')&&!night&&item('Anochecer',light)}
   {current==='show'&&<p>De noche, busca la maleta junto al banco del andén. Vuelve con ella a Puebla antes de que comience la obra.</p>}
   {tab===4&&<p>{info.online?'En sala la parcela de cada casa corresponde a la plaza de su propietario.':'Visita la vivienda piloto sin coste. Para construir desde cero, abre Construir y elige «Quitar muros de esta planta».'}</p>}
   {current==='cars'&&<p>{models[model]} · {quote(usedPrice(model))} · Ligero desgaste. Una oferta distinta cada día.</p>}
   {current==='itv'&&car&&<p>Daños {Math.round(car.damage*100)} % · Desgaste {Math.round(car.tyres*100)} % · {car.stalled?'Motor calado':'Motor encendido'}</p>}
   {near&&<div className={css.counter}>
    {current==='super'&&(!cart?item('Coger un carro',()=>choose(8)):<>
     {foods.map((name,i)=><button key={i} onClick={()=>choose(i)} disabled={cart.length>=8}><Plus size={16}/>{name} · {cost[i]} € <b>×{cart.filter(k=>k===i).length}</b></button>)}
     <button onClick={()=>choose(-1)} disabled={!cart.length}><Minus size={16}/>Quitar el último</button>
     {order('Caja · '+cart.length+'/8 · '+quote(basket(cart)),{kind:'cash',goods:cart},!cart.length)}
     {item('Devolver el carro',()=>choose(-2))}
    </>)}
    {current==='stall'&&(!s.negocio?order('Abrir el puesto · 1.250 €',{kind:'open'}):<>
     <p>{s.unidades}/30 raciones · {s.bolsas} bolsas · {s.plantilla}/3 empleados. Cada empleado vende una ración cada dos minutos. Caja pendiente de cobro · {quote(s.caja)}.</p>
     {order('Despachar · +16 €',{kind:'market'},!s.unidades)}
     {order('Preparar 6 con una bolsa',{kind:'supply'},!s.bolsas||s.unidades>24)}
     {order('Recoger caja',{kind:'collect'})}
     {order('Contratar · 340 €',{kind:'hire'},s.plantilla>=3)}
    </>)}
    {current==='cafe'&&['Migas con huevo · 9 €','Caldereta · 14 €','Secreto · 18 €'].map((l,dish)=><div key={dish}>{order(l,{kind:'meal',dish},false,true)}</div>)}
    {current==='night'&&<>
     {order('Portero · Pulsera de una hora · 10 €',{kind:'pass'},info.hasPass)}
     {order(s.consigna?'Recoger la chaqueta · Ficha 27':'Guardar chaqueta · 1 €',{kind:'cloak'})}
     {info.hasPass&&item('Pasar a la pista',()=>{if(!night)light();go()})}
    </>}
    {current==='load'&&order(stop?'Cargar de nuevo':'Recoger el pedido',{kind:'load'})}
    {current==='itv'&&<>
     {order('Pasar la ITV · 25 €',{kind:'inspection'})}
     {item('Reparar en el taller',()=>{const r=w.repair();if(r)message(r);else go()})}
     {!!s.sello&&<p>Favorable · {dateStr(s.sello)}</p>}
    </>}
    {current==='rescue'&&order('Pedir asistencia',{kind:'care'},false,true)}
    {current==='cars'&&item(info.online?'Venta en solitario':info.owned?'En tu garaje':'Comprar y conducir',()=>{
     const r=w.used(model);if(r)message(r);else{go();notify('En propiedad · Localízalo en Mis coches')}
    },info.online||info.owned)}
    {current==='mayor'&&order(s.hitos&1?'Banco inaugurado':'Cortar la cinta',{kind:'vote'},!!(s.hitos&1),true)}
    {current==='dispute'&&<>
      <p>{s.hitos&2?'La acequia vuelve a ser de los dos.':answer?'Manolo dice que plantó la higuera antes de que existiera la tapia.':'Pepa dice que la sombra de la higuera ocupa medio patio. Exige la linde entera.'}</p>
      {!(s.hitos&2)&&(answer?order('Compartir el agua y los higos',{kind:'dispute'}):item('Escuchar a Manolo',()=>setAnswer(true)))}
    </>}
    {canRace&&<>
     <p>Mejor marca · {s.record} puntos. Supera tu récord para ganar dinero.</p>
     {current==='roman'&&!(s.hitos&4)?order('Inscribirme · 3 €',{kind:'race'}):!game?item('Entrar en concurso',()=>setGame(true)):<Contest roman={current==='roman'} score={points=>{setGame(false);buy({kind:'game',points})}}/>}
    </>}
    {tab===4&&item('Diseñar la casa',()=>panel('house'))}
   </div>}
   {msg&&<output>{msg}</output>}
  </div>
 </div>}
 </article>
 </section>;
}
