import {useRef,type PointerEvent as ReactPointerEvent,type RefObject} from 'react';
import { ArrowUp,Hand,Radio,Send,ScanEye,Undo2,HandMetal } from 'lucide-react';
import type { Action,Engine } from './controls';
import {pointerSpace} from './landscape';
import css from './Experience.module.css';

type Finger={id:number;x:number;y:number};
const finger=(e:ReactPointerEvent<HTMLElement>):Finger=>({id:e.pointerId,...pointerSpace(e.currentTarget,e.clientX,e.clientY)});
export default function Touch({api,holding,tip,flight}:{flight:boolean;api:RefObject<Engine|null>;holding:boolean;tip:boolean}){
 const move=useRef<Finger|null>(null);
 const fire=useRef<Finger|null>(null);
 const grip=useRef<HTMLSpanElement>(null);
 function axis(e:ReactPointerEvent<HTMLButtonElement>){
  const origin=move.current;if(!origin||origin.id!==e.pointerId)return;
  const at=finger(e);const dx=at.x-origin.x,dy=at.y-origin.y;
  const ratio=Math.max(1,Math.hypot(dx,dy)/36);
  const x=dx/ratio,y=dy/ratio;
  if(grip.current)grip.current.style.transform='translate('+x+'px,'+y+'px)';
  api.current?.steer(-y/36,x/36);
 }
 function end(e:ReactPointerEvent){
  if(e.pointerId!==move.current?.id)return;
  move.current=null;
  api.current?.steer(0,0);
  if(grip.current)grip.current.style.transform='';
 }
 function fireEnd(e:ReactPointerEvent){
  if(e.pointerId!==fire.current?.id)return;
  fire.current=null;
  if(e.type==='pointerup')api.current?.action('pulse',false);
  else api.current?.cancel();
 }
 const tap=(name:Action)=>(e:ReactPointerEvent)=>{
  e.preventDefault();api.current?.action(name);
 };
 return <div className={css.pad}>
 {tip&&<span className={css.teach}>Arrastra para mirar · Mantén para cargar</span>}
 <button type="button" aria-label="Joystick" className={css.stick}
 onPointerDown={e=>{
  if(move.current)return;
  const rect=e.currentTarget.getBoundingClientRect();move.current={...pointerSpace(e.currentTarget,rect.x+rect.width/2,rect.y+rect.height/2),id:e.pointerId};
  e.currentTarget.setPointerCapture(e.pointerId);axis(e);
 }} onPointerMove={axis} onLostPointerCapture={end} onPointerCancel={end} onPointerUp={end}>
 <span ref={grip}/></button>
 <div className={css.actions}>
 <button className={css.break} aria-label={holding?'Lanzar':'Pulso'} onPointerDown={e=>{
   if(fire.current)return;
   fire.current=finger(e);e.currentTarget.setPointerCapture(e.pointerId);api.current?.action('pulse');
  }} onPointerMove={e=>{
   const f=fire.current;
   if(e.pointerId!==f?.id)return;
   const at=finger(e);api.current?.look(at.x-f.x,at.y-f.y);fire.current=at;
  }} onPointerCancel={fireEnd} onPointerUp={fireEnd} onLostPointerCapture={fireEnd} onClick={e=>{if(e.detail===0){api.current?.action('pulse');api.current?.action('pulse',false)}}}>
 <Radio/><span>{holding?'Lanzar':'Pulso'}</span>
 </button>
 <button className={css.repair} aria-label="Reparar" onPointerDown={tap('repair')} onClick={e=>{if(!e.detail)api.current?.action('repair')}}><Undo2/><span>Reparar</span></button>
 <button className={css.jump} aria-label="Saltar" onPointerDown={tap('leap')} onClick={e=>{if(!e.detail)api.current?.action('leap')}}><ArrowUp/><span>Saltar</span></button>
 <button className={css.grip} aria-label={holding?'Soltar':'Coger'} aria-pressed={holding} onClick={()=>api.current?.action('grab')}><Hand/><span>{holding?'Soltar':'Coger'}</span></button>
 </div>
 <div className={css.secondary}>
 <button aria-label="Cambiar cámara" onClick={()=>api.current?.action('focus')}><ScanEye/></button>
 <button aria-label={flight?'Plegar el ala':'Desplegar el ala'} aria-pressed={flight} onClick={()=>api.current?.action('flight')}><Send/></button>
 <button aria-label="Saludar" onClick={()=>api.current?.action('hello')}><HandMetal/></button>
 </div>
 </div>
}
