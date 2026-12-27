import type {Club,ClubEvent} from '../network/club';
import {localChronicle} from '../pueblo/memoria';
export type Entry={at:number;title:string;detail:string;image?:string};
const cache='latech:reflejo:hemeroteca:1';
export function monday(ms:number){
 const d=new Date(ms);
 d.setHours(0,0,0,0);d.setDate(d.getDate()-(d.getDay()+6)%7);
 return +d;
}
export function archive(ms=Date.now()):Entry[]{
 try{
  const a=JSON.parse(localStorage.getItem(cache)??'[]');
  if(!Array.isArray(a))return [];
  return a.filter(e=>e&&typeof e.title==='string'&&e.title.length<=128&&typeof e.detail==='string'&&e.detail.length<=170&&
    Number.isSafeInteger(e.at)&&ms-e.at<35*86400000&&e.at<=ms&&(!e.image||typeof e.image==='string'&&
    e.image.startsWith('data:image/jpeg;base64,')&&e.image.length<80000)).slice(0,60);
 }catch{return []}
}
// Only the in-game frame rendered on the local screen is ever archived.
export function printStory(title:string,detail:string,photo?:HTMLCanvasElement){
 const at=Date.now();
 const save=(image?:string)=>{
  const a=archive();
  if(a.some(r=>at-r.at<20000&&r.title===title&&r.detail===detail))return;
  a.unshift({at,title:title.slice(0,128),detail:detail.slice(0,170),image});
  const perWeek=new Map<number,number>();let size=0;
  for(const entry of a){
   if(!entry.image)continue;
   const week=monday(entry.at),n=perWeek.get(week)??0;
   if(n>=4||size+entry.image.length>360000)delete entry.image;
   else {size+=entry.image.length;perWeek.set(week,n+1)}
  }
  try{localStorage.setItem(cache,JSON.stringify(a.slice(0,60)))}catch{
   try{localStorage.setItem(cache,JSON.stringify(a.slice(0,12).map(({at,title,detail})=>({at,title,detail}))))}catch{/* optional album */}
  }
 };
 if(!photo||typeof photo.toBlob!=='function'){save();return}
 try{
  photo.toBlob(blob=>{
   if(!blob||blob.size>59000){save();return}
   const r=new FileReader();
   r.onload=()=>save(String(r.result));r.onerror=()=>save();r.readAsDataURL(blob);
  },'image/jpeg',.71);
 }catch{save()}
}
const news:Partial<Record<ClubEvent['kind'],string>>={
 viaje:'Un viaje para el recuerdo',destrozos:'La plaza vuelve a necesitar obras',pesca:'El Guadiana da una alegría',negocio:'Se mueve el comercio local',
 boda:'Suenan campanas de boda',concurso:'Concurso de peñas',fundacion:'Nace la cuadrilla',local:'La peña estrena local',garaje:'Novedades en el garaje',
 fiesta:'Noche de verbena',cultivo:'La cosecha llega a la mesa',feria:'Un día de feria',despedida:'Despedida en la Vega',subasta:'Adjudicado al mejor postor',
 bar:'La terraza se llena',tenis:'Duelo en la pista',futbol:'Tarde de fútbol',taxi:'Un taxi para la fiesta',carrera:'Pique en el asfalto',
 foto:'La foto del día',rescate:'El equipo acude al rescate',reto:'Reto conseguido',entrada:'Entradas de la peña',teatro:'La función sigue adelante',
 mantel:'Un mantel salva la función',maleta:'Aparece la maleta desaparecida'
};
export function issues(club?:Club){
 const all=archive().concat(localChronicle().map(e=>({at:e.at,title:e.title,detail:e.detail})),
   club?.history.map(e=>({at:e.at,title:news[e.kind]??'Noticias de la cuadrilla',detail:club.name+' · '+e.by}))??[]);
 const groups=new Map<number,Entry[]>([[monday(Date.now()),[]]]);
 for(const e of all.sort((a,b)=>b.at-a.at)){
   const k=monday(e.at);
   if(!groups.has(k))groups.set(k,[]);
   groups.get(k)!.push(e);
 }
 return [...groups].slice(0,5);
}
