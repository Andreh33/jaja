import type {TownCue} from '../verbena/guion';
import type {Resident} from '../paseantes/portrait-plaza';
import {models} from '../vehicles/custom/catalog';
import {mercados} from '../vega/oficinas';
import {districts,isBarbano,type Area} from '../vega/atlas';
import type {Persona} from './sitios';

const key='reflejo.vidas.1',week=7*86400000;
const names={ivan:'Iván',andres:'Andrés',cristian:'Cristian',luis:'Luis'};
const headlines={
 newsCrash:['Obras sin avisar','Se ha roto una fachada.'],
 newsPolice:['Patrullas en la calle','Ha habido una persecución.'],
 grannyCrash:['Revuelo bajo el balcón','Las vecinas han visto el destrozo.'],
 grannyPolice:['La patrulla, vista desde arriba','En el balcón han visto pasar a la Guardia.'],
 grannyNoise:['¡Que mañana se madruga!','El ruido de la calle ha hecho salir a las vecinas.'],
 family:['Caras conocidas','Te han devuelto el saludo.'],
 bargain:['Trato cerrado','Habéis llegado a un acuerdo en el mercado.'],
 taxiDone:['De puerta a puerta','Has dejado a tu pasajera en destino.'],
 drunkExit:['El último taxi','El noctámbulo ya ha llegado a su destino.'],
 keysFound:['Aparecieron las llaves','Ya puedes volver a coger el coche.'],
 married:['¡Vivan los novios!','Se ha celebrado una boda.'],
 fridgeRecord:['Récord con la nevera','Has superado tu marca de lanzamiento.'],
 egg:['Huevos en la fachada','Hay quien tendrá que limpiar la pared.'],
 bellPrank:['Llaman y salen corriendo','Han vuelto a tocar el timbre.'],
 party:['Fiesta en el patio','Ha habido invitados en casa.'],
 complaint:['Quejas por ruido','El vecindario ha protestado por la fiesta.'],
 karaoke:['Micrófono abierto','Ha sonado el karaoke.'],
 dance:['Todo el mundo a la pista','Ha empezado el baile.'],
} satisfies Partial<Record<TownCue,string[]>>;
type Story=keyof typeof headlines;
type Who=Resident|'fuente'|'pepa'|'manolo';
type Entry={cue:Story;area:Area;at:number;count:number;who?:Who;car?:number};
const owns=(o:object,k:string)=>Object.prototype.hasOwnProperty.call(o,k);
const region=(x:number,z:number):Area=>isBarbano(x,z)?'barbano':x<350?'district':z>0?'puebla':'montijo';
const shop=(n:Persona)=>n.role==='pescadera'?'pepa':'manolo';
const validCar=(v?:number):v is number=>v!==undefined&&Number.isInteger(v)&&v>=0&&v<models.length;
function load(now:number):Entry[]{
 try{
  if(typeof localStorage==='undefined')return [];
  const text=localStorage.getItem(key);
  if(!text||text.length>9000)return [];
  const data=JSON.parse(text);
  if(!Array.isArray(data))return [];
  const records:Entry[]=[];
  for(const item of data.slice(0,40)){
   if(!item||typeof item!=='object')continue;
   const {cue,area,at,count,who,car}=item;
   if(typeof cue!=='string'||!owns(headlines,cue)||typeof area!=='string'||!owns(districts,area)||
      !Number.isSafeInteger(at)||at<now-week||at>now||!Number.isInteger(count)||count<1||count>999)continue;
   if(who!==undefined&&(typeof who!=='string'||(!owns(names,who)&&!['fuente','pepa','manolo'].includes(who))))continue;
   records.push({cue:cue as Story,area:area as Area,at,count,who,car:validCar(car)?car:undefined});
  }
  return records.sort((a,b)=>b.at-a.at);
 }catch{return []}
}
function describe({cue,area,count,at,who,car}:Entry){
 const text=headlines[cue];
 let detail=text[1];
 if(who==='fuente')detail=count>1?'El vecino de la fuente ya te conoce.':'Has hablado con el vecino de la fuente.';
 else if(who==='pepa'||who==='manolo')detail='Trato cerrado con '+(who==='pepa'?'Pepa en la pescadería.':'Manolo en la carnicería.');
 else if(who)detail=names[who]+(count>1?' ya te reconoce al pasar.':' te ha devuelto el saludo.');
 if(validCar(car))detail+=' · '+models[car];
 return {at,count,title:text[0],detail:districts[area]+' · '+detail};
}
export function knownResidents(){
 return new Set(load(Date.now()).flatMap(e=>e.cue==='family'&&e.who&&owns(names,e.who)?[e.who as Resident]:[]));
}
export function localChronicle(){return load(Date.now()).map(describe)}

// Keep only local event codes, district, cast role and vehicle model.
// Never store player names, coordinates, room IDs, recordings or chat.
export function memoria(now=Date.now){
 const entries=load(now());
 let dirty=false;
 function flush(){
  if(!dirty)return;
  dirty=false;
  try{localStorage.setItem(key,JSON.stringify(entries))}catch{ /* Private mode keeps the in-game reactions. */ }
 }
 function remember(cue:TownCue,x:number,z:number,model?:number,friend?:Resident){
  if(!owns(headlines,cue)||!Number.isFinite(x)||!Number.isFinite(z))return;
  const area=region(x,z),at=now();
  const market=cue==='bargain'?mercados.find(m=>m.zone===districts[area]):undefined;
  const who=cue==='family'?friend??'fuente':market?(x<market.x?'pepa':'manolo'):undefined;
  const car=validCar(model)?model:undefined;
  const i=entries.findIndex(e=>e.cue===cue&&e.area===area&&e.who===who&&e.car===car);
  const old=entries[i];
  if(old&&at-old.at<(cue==='newsCrash'||cue==='newsPolice'?30000:2000))return;
  if(old)entries.splice(i,1);
  entries.unshift({cue:cue as Story,area,who,car,at,count:Math.min(999,1+(old&&old.at>at-week?old.count:0))});
  if(entries.length>40)entries.pop();
  if(!dirty){dirty=true;queueMicrotask(flush)}
 }
 function familiarity(n:Persona){
  const area=region(n.x,n.z);
  const who=n.role==='pregunton'?'fuente':n.role==='pescadera'||n.role==='carnicero'?shop(n):undefined;
  const cue=n.role==='pregunton'?'family':n.role==='viajera'?'taxiDone':n.role==='fiestero'?'drunkExit':'bargain';
  return entries.find(e=>e.area===area&&e.cue===cue&&e.who===who)?.count??0;
 }
 function rumor(n:Persona){
  const area=region(n.x,n.z),since=now()-86400000;
  for(const e of entries){
   if(e.area!==area||e.at<since)continue;
   if(e.car!==undefined)return 'En el barrio hablan del '+models[e.car];
   if(e.cue==='newsPolice'||e.cue==='grannyPolice')return 'Se comenta lo de la persecución';
   if(e.cue==='newsCrash'||e.cue==='grannyCrash')return 'Aquí todavía se habla del destrozo';
   if(e.cue==='bargain')return (e.who==='pepa'?'Pepa':'Manolo')+' ha contado lo del trato';
   if(e.cue==='drunkExit'||e.cue==='taxiDone')return 'Han oído que haces de taxista';
   if(e.cue==='married')return 'La boda sigue dando que hablar';
   if(e.cue==='complaint')return 'Se comenta el jaleo de la fiesta';
  }
 }
 return {remember,flush,rumor,familiarity,
  seenCar:(id:number,x:number,z:number)=>entries.some(e=>e.car===id&&e.area===region(x,z)),
  recentCar:(n:Persona)=>entries.some(e=>e.area===region(n.x,n.z)&&e.at>=now()-86400000&&e.car!==undefined),
 };
}
