import {Guide,Switch} from './vega/Guide';
import {towns} from './vega/data';
import guide from './vega/Guide.module.css';
import {armories,armoryName} from './war/lockers';
import { useState } from 'react';
import { Store, Search, ArrowUpRight, ChevronRight, MapPin, X, Navigation, LocateFixed } from 'lucide-react';
import type { Place,Frame } from './controls';
import { glazes } from './figures/catalog';
import { Logo } from './Boutique';
import { shops } from '../district/street';
import css from './Experience.module.css';

const number=(n:number)=>String(n+1).padStart(2,'0');
const degrees=(n:number)=>n*180/Math.PI;
const gap=(p:Place,f:Frame)=>Math.round(Math.hypot(p.x-f.pose.x,p.z-f.pose.z));
export function coordinate(p:Place){
 if(p.id==='intercambiador')return {x:-22,z:-88};
 if(p.id==='ayuntamiento')return {x:0,z:-112};
 if(p.id==='teleferico-cima')return {x:-204,z:54};
 if(p.id==='oculo-poniente')return {x:-174,z:32};
 if(p.id==='maqueta')return {x:12,z:2};
 if(p.id==='banos')return {x:-96,z:65};
 if(p.id==='espigon')return {x:-87,z:94};
 if(p.id==='imprenta')return {x:-45,z:32};
 if(p.id==='cosecha')return {x:-105,z:20};
 if(p.id==='azahar')return {x:-80,z:-6};
 if(p.id==='motor')return {x:35,z:-6};
 if(p.id==='llave')return {x:55,z:-6};
 if(p.id==='estudio')return {x:-7,z:-3};
 if(p.id==='puente')return {x:0,z:47};
 if(p.id==='faro')return {x:0,z:94};
 return {x:p.x-12*Math.sin(p.yaw),z:p.z-12*Math.cos(p.yaw)};
}
export const roads=[
 'M130 87H240 M-130 -160H130V144 M-130 144V-160 M-174 -76H216 M143 34H216 M143 -76V34 M216 -76V144',
 ...[-65,-25,25,65].map(x=>'M'+x+' -76V118'),
 ...[-31,12,35,62,87].map(z=>'M-130 '+z+'H130'),
 'M0 -3V86','M-92 -55 V26','M95 -55V40','M-118 109H118',

];
export const lake='M-59 39.7H59V54.7H-59Z M-96 164V118H96V164Z';
const atlasX=(x:number)=>(x+242)/4.84+'%';
const atlasZ=(z:number)=>(z+196)/3.8+'%';
const directions=['N','NO','O','SO','S','SE','E','NE'];
const fold=(s:string)=>s.toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim();
const searchTerms=new Map(shops.map(s=>[s.id,fold([s.location,s.hint,s.domain,s.sector,s.action,s.sign].join(' '))]));
export default function Atlas({places,frame,go,back,shop}:{places:Place[];frame:Frame;go(p:Place):void;back():void;shop(id:string):void}){
 const [query,search]=useState('');
 const [chosen,setChosen]=useState(frame.pose.x>222?places[0]:frame.place);
 const [town,choose]=useState(frame.pose.x>222?frame.place.zone===towns[1]?1:0:-1);
 const [region,setRegion]=useState('');
 const [enlarge,setEnlarge]=useState(false);
 const zones=Array.from(new Set(places.map(p=>p.zone)));
 const z=(Math.round(frame.pose.yaw/Math.PI*4)+8)%8;
 const position=coordinate(chosen);
 const depot=(p:Place)=>frame.war?armoryName(p.project):'';
 const available=(p:Place)=>p.project&&depot(p)&&!((frame.war?.owned??1)&(1<<armories[p.project]));
 const matches=(p:Place)=>region==='#'?!!depot(p):!region||(region==='@'?!!p.project:p.zone===region);
 const needle=fold(query);
 const list=places.filter(p=>matches(p)&&(!needle||[fold(p.name+' '+p.zone+' '+p.hint+' '+depot(p)),p.project?searchTerms.get(p.project):''].some(text=>text?.includes(needle))));
 const pick=(p:Place)=>{setChosen(p);if(!matches(p))setRegion('');if(!list.includes(p))search('')};
 const venue=shops.find(o=>o.id===chosen.project);
 const distance=gap(chosen,frame);
 const travel=()=>go(chosen);
 if(town!==-1)return <Guide town={town} choose={choose} back={back} frame={frame} go={go} home={places.find(p=>p.id==='estudio')??places[0]}/>;
 return <section className={css.atlas} aria-label="Plano del distrito">
 <header>
 <h2 className={guide.title}>El distrito</h2><Switch town={town} choose={choose}/>
 <button className={css.close} onClick={back} aria-label="Cerrar mapa"><X/></button>
 </header>
 <div className={css.atlasBody}>
 <div className={css.chart}>
 <div className={css.pan} data-zoom={enlarge}><div className={css.plot}>
 <svg viewBox="-242 -196 484 380" aria-hidden="true" focusable="false">
 <defs>
 <pattern id="grid" width="11.8" height="11.8" patternUnits="userSpaceOnUse"><path d="M11.8 0 H0 V11.8" stroke="#477278" strokeWidth=".35" fill="none"/></pattern>
 <pattern id="tide" width="4" height="2.4" patternUnits="userSpaceOnUse"><path d="M0 1.2Q1 .1 2 1.2T4 1.2" stroke="#3b848b" strokeWidth=".25" fill="none"/></pattern>
 </defs>
 <rect x="-242" y="-196" width="484" height="380" fill="url(#tide)"/>
 <rect x="-222" y="-176" width="444" height="340" fill="#d6be93" stroke="#fdf3cc" strokeWidth=".72"/>
 <rect x="-222" y="-176" width="444" height="340" fill="url(#grid)" opacity=".42"/>
 <path d="M-221 -175H-138V163H-221Z M139 -152H211V27H139Z" fill="#809778"/>
 <path d="M-136 87C-175 85 -143 147 -187 146S-204 116 -182 103S-162 53 -198 47" fill="none" stroke="#fdf2d6" strokeWidth="5"/>
 <path d="M-148 -62L-196 43" stroke="#12353e" strokeWidth="1.85" strokeDasharray="3 2" fill="none"/>
 <path d="M-58 -148H58V-101H-58Z M-116 -144H-70V-95H-116Z M70 -146H121V-95H70Z" fill="#ad7650" stroke="#fdf3cc"/>
 <path d={roads.join(' ')} stroke="#fdf2d6" strokeWidth="4.25" fill="none"/>
 <path d="M-65 -70H-26V-34H-65Z M-115 64 H-68 V84H-115Z M69 65H116 V85H69Z M25 -58H64 V-34H25Z" fill="#567f6a" opacity=".65"/>
 <path d={lake} stroke="#fff3d4" strokeWidth="1.3" fill="#185366"/>
 <path d={lake} fill="url(#tide)"/>
 <path d="M-1 39.5V55M1 39.5V55" stroke={frame.bridge?'#f37547':'#fff6dd'} strokeWidth="1.7" strokeDasharray={frame.bridge?'2 3':undefined}/>
 <circle cx="0" cy="94.4" r="6" fill="#f97344" stroke="#fdf3cc" strokeWidth="2"/>
 <circle cx={position.x} cy={position.z} r="9" fill="#fffde1" opacity=".82"/>
 <g transform="translate(203,-156) scale(1.5)" fill="#112d32"><path d="M0 -7L-3.5 2L0 .6L3.5 2Z"/><text y="7" textAnchor="middle" fontSize="4.5" fontWeight="bold">N</text></g>
 <path d="M-118 142V145H-98V142" stroke="#173234" strokeWidth=".68" fill="none"/>
 <text x="-108" y="140" fontSize="6" fill="#173234" textAnchor="middle">20 m</text>
 </svg>
 {places.map((p,i)=>{
 const c=coordinate(p);
 return <button key={p.id} aria-label={p.name} aria-pressed={p.id===chosen.id} title={p.name}
 style={{left:atlasX(c.x),top:atlasZ(c.z)}} data-muted={!list.includes(p)}
 onClick={()=>pick(p)}>{number(i)}</button>
 })}
 {frame.people.map(p=><span className={css.friend} title={'Figura '+number(p.seat)} key={p.id} style={{left:atlasX(p.pose.x),top:atlasZ(p.pose.z),background:glazes[p.avatar.color].color}}>{p.seat+1}</span>)}
 <span className={css.me} style={{left:atlasX(frame.pose.x),top:atlasZ(frame.pose.z),transform:'translate(-50%, -50%) rotate('+(-degrees(frame.pose.yaw))+'deg)'}}><Navigation size={19} fill="currentColor"/></span>
 </div></div>
 <div className={css.legend}><span><Navigation size={14} fill="currentColor"/> Tú · {directions[z]}</span><button className={css.zoom} onClick={()=>setEnlarge(!enlarge)} aria-pressed={enlarge}>{enlarge?'Ver todo':'Ampliar'}</button><span className={css.state}>{frame.bridge?'Puente arriba':'Puente abajo'}</span>
 <button onClick={()=>{setRegion('');search('');if(frame.pose.x>222)choose(frame.place.zone===towns[1]?1:0);else setChosen(frame.place)}}><LocateFixed/> Mi zona</button></div>
 </div>
 <aside className={css.venues}>
 <div className={css.address}>
 <small><MapPin size={14}/> {chosen.zone} · {distance<2?'Aquí':distance+' m'}</small>
 <div className={css.venueTitle}>
 {chosen.project&&<Logo id={chosen.project}/>}<h3>{chosen.name}</h3>
 </div>
 <p>{depot(chosen)?depot(chosen)+(available(chosen)?' · Avanza hasta el aro dorado de la entrada.':' · En tu equipo'):venue?venue.location+' · '+venue.sector:chosen.id==='imprenta'?'Estampa un plano que muestre las piezas ausentes.':chosen.id==='arcilla'?'Junto al horno, nueve campanas. Acércate a cada una para tocarla.':chosen.id==='cine'?'Rompe algo en la ciudad y proyecta aquí tu última toma.':chosen.hint}</p>
 <div className={css.selection}>
 <button className={css.gold} onClick={travel}>Ir aquí <ChevronRight/></button>
 {chosen.project&&!frame.war&&<button className={css.visitNow} onClick={()=>shop(chosen.project!)}><Store/>Entrar</button>}
 {venue&&<a href={venue.url} title={venue.domain} aria-label={'Visitar '+venue.domain} target="_blank" rel="noopener noreferrer"><ArrowUpRight/></a>}
 </div>
 </div>
 <label className={css.addressSearch}><Search size={17}/><input type="search" value={query} aria-label="Buscar en el distrito" placeholder="Negocio, producto o lugar" onChange={e=>{search(e.target.value);if(e.target.value)setRegion('')}} onKeyDown={e=>{if(e.key==='Enter'&&list[0]){pick(list[0]);e.currentTarget.blur()}}}/></label>
 <nav className={css.zones} aria-label="Filtrar por barrio">
 {['',...(frame.war?['#']:[]),'@',...zones].map(s=><button key={s} onClick={()=>{setRegion(s);search('')}} aria-pressed={region===s}>{s==='#'?'Armas':s==='@'?'Negocios':s||'Todo'}</button>)}
 </nav>
 <div className={css.sites}>
 {!list.length&&<p>No hay resultados para «{query}».</p>}
 {list.map(p=><button key={p.id} className={css.point} onClick={e=>{setChosen(p);e.currentTarget.closest('aside')?.scrollTo({top:0})}} aria-pressed={chosen.id===p.id}>
 <small>{number(places.indexOf(p))}</small><span className={css.venueLine}>{p.project&&<Logo id={p.project}/>}{p.name}{depot(p)?' · '+depot(p)+(available(p)?'':' ✓'):''}</span><small>{gap(p,frame)} m</small>
 </button>)}
 </div>
 </aside>
 </div>
 </section>;
}
