import {useRef,type PointerEvent as ReactPointerEvent,type RefObject} from 'react';
import {useHudMenu} from './useHudMenu';
import {Ellipsis,Wrench,CirclePause,ChevronUp,ChevronDown,Lightbulb,Volume2,Crosshair,Scan,RefreshCw,Repeat2,Bomb,Rocket,Magnet,X, ArrowUp,Hand,Radio,Send,ScanEye,Undo2,HandMetal, Watch } from 'lucide-react';
import type {CranePanel} from './gantries';
import type { Action,Engine } from './controls';
import type {Posture} from './posture';
import {readStick} from './locomotion';
import {pointerSpace} from './landscape';
import css from './Experience.module.css';

type Finger={id:number;x:number;y:number};
const finger=(e:ReactPointerEvent<HTMLElement>):Finger=>({id:e.pointerId,...pointerSpace(e.currentTarget,e.clientX,e.clientY)});
export default function Touch({activity,riding,hunt,tennis,api,holding,tip,flight,crane,war,driving,posture='standing'}:{activity?:string;riding?:string;hunt?:import('./hunt/game').HuntStatus;tennis?:boolean;driving?:import('./vehicles/cruise').Dashboard;war?:import('./war/rules').BattleFrame;posture?:Posture;crane?:CranePanel;flight:boolean;api:RefObject<Engine|null>;holding:boolean;tip:boolean}){
 const {panel,expanded,toggle,close}=useHudMenu();
 const shooting=war??hunt;
 const setScope=(down:boolean)=>api.current?.action('grab',down);
 const lift=war&&posture!=='standing'?'Subir':'Saltar';
 const move=useRef<Finger|null>(null);
 const fire=useRef<Finger|null>(null);
 const footBrake=useRef<(Finger&{locked:boolean})|null>(null);
 function releaseBrake(e:ReactPointerEvent<HTMLButtonElement>){
  const current=footBrake.current;
  if(!current||current.id!==e.pointerId)return;
  footBrake.current=null;
  e.currentTarget.setAttribute('aria-pressed','false');
  api.current?.action(current.locked?'leap':'serviceBrake',false);
 }
 function engageBrake(e:ReactPointerEvent<HTMLButtonElement>){
  if(footBrake.current)return;
  e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
  footBrake.current={...finger(e),locked:false};
  api.current?.action('serviceBrake');
 }
 function lockBrake(e:ReactPointerEvent<HTMLButtonElement>){
  const start=footBrake.current;
  if(!start||start.id!==e.pointerId||start.locked)return;
  const point=finger(e);
  if(Math.abs(point.x-start.x)<27||Math.abs(point.x-start.x)<Math.abs(point.y-start.y))return;
  start.locked=true;
  api.current?.action('serviceBrake',false);
  api.current?.action('leap');
  e.currentTarget.setAttribute('aria-pressed','true');
 }
 const sight=useRef<(Finger&{at:number;was:boolean})|null>(null);
 const grip=useRef<HTMLSpanElement>(null);
 function axis(e:ReactPointerEvent<HTMLButtonElement>){
  const origin=move.current;if(!origin||origin.id!==e.pointerId)return;
  const at=finger(e);const dx=at.x-origin.x,dy=at.y-origin.y;
  const axis=readStick(dx,dy);
  if(grip.current){
   grip.current.style.transform='translate3d('+axis.offsetX+'px,'+axis.offsetY+'px,0)';
   e.currentTarget.style.setProperty('--effort',String(axis.strain));
  }
  api.current?.steer(axis.forward,axis.strafe,e.timeStamp);
 }
 function end(e:ReactPointerEvent){
  if(e.pointerId!==move.current?.id)return;
  move.current=null;
  e.currentTarget.removeAttribute('data-gripped');
  e.currentTarget.removeAttribute('style');
  api.current?.steer(0,0,e.timeStamp);
  if(grip.current)grip.current.style.transform='';
 }
 function fireEnd(e:ReactPointerEvent){
  if(e.pointerId!==fire.current?.id)return;
  fire.current=null;
  if(shooting||e.type==='pointerup')api.current?.action('pulse',false);
  else api.current?.cancel();
 }
 function sightEnd(e:ReactPointerEvent){
  const hold=sight.current;
  if(!hold||hold.id!==e.pointerId)return;
  sight.current=null;
  // A tap latches ADS. Holding the sight and fire together is momentary.
  if(e.type!=='pointerup'||hold.was||e.timeStamp-hold.at>240)setScope(false);
 }
 const combat=(name:import('./war/rules').WarAction)=>()=>api.current?.combat(name);
 const tap=(name:Action)=>(e:ReactPointerEvent)=>{
  e.preventDefault();api.current?.action(name);
 };
 const pedal=(name:Action)=>{
  const up=()=>api.current?.action(name,false);
  return {onPointerDown:(e:ReactPointerEvent<HTMLButtonElement>)=>{
   e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);api.current?.action(name);
  },onPointerCancel:up,onLostPointerCapture:up,onPointerUp:up};
 };
 return <div className={css.pad}>
 {tip&&!riding&&!tennis&&!driving&&!shooting&&!crane&&!activity&&<span className={css.teach}>Arrastra para mirar · Mantén para cargar</span>}
 <button type="button" aria-label="Joystick" className={css.stick}
 onPointerDown={e=>{
  if(move.current)return;
  const pad=e.currentTarget;
  const rect=pad.getBoundingClientRect(),tap=finger(e);
  const mid=pointerSpace(pad,rect.x+rect.width/2,rect.y+rect.height/2);
  const limit=Math.max(1,Math.hypot(tap.x-mid.x,tap.y-mid.y)/22);
  pad.style.setProperty('--dx',(tap.x-mid.x)/limit+'px');
  pad.style.setProperty('--dy',(tap.y-mid.y)/limit+'px');
  pad.setAttribute('data-gripped','true');
  move.current=tap;
  e.currentTarget.setPointerCapture(e.pointerId);axis(e);
 }} onPointerMove={axis} onLostPointerCapture={end} onPointerCancel={end} onPointerUp={end}>
 <span aria-hidden className={css.compass}><span ref={grip}/></span></button>
 <div className={css.actions}>
 {driving?<><button aria-label="Acelerar" className={css.break} {...pedal('gas')}><ChevronUp/><span>Gas</span></button>
  <button aria-label="Marcha atrás" className={css.repair} {...pedal('reverse')}><ChevronDown/><span>Atrás</span></button>
  <button aria-label="Frenar" title="Desliza a un lado para el freno de mano" className={css.grip} onPointerDown={engageBrake} onPointerMove={lockBrake} onPointerUp={releaseBrake} onLostPointerCapture={releaseBrake} onPointerCancel={releaseBrake}><CirclePause/><span>↔ Freno</span></button>
  <button aria-label="Claxon" className={css.jump} onPointerDown={tap('hello')}><Volume2/><span>Claxon</span></button>
 </>:riding?<><button aria-label={'Cambiar de aire · '+riding} className={css.break} onPointerDown={tap('pulse')}><Repeat2/><span>{riding}</span></button>
  <button aria-label="Frenar" className={css.grip} {...pedal('leap')}><CirclePause/><span>Freno</span></button>
  <button aria-label="Desmontar" className={css.jump} onClick={()=>api.current?.action('lever')}><ChevronDown/><span>Bajar</span></button>
  <button aria-label="Cambiar cámara" className={css.repair} onClick={()=>api.current?.action('focus')}><ScanEye/><span>Vista</span></button>
 </>:activity?<><button aria-label={activity} className={css.break} onPointerDown={e=>{
    if(fire.current)return;
    fire.current=finger(e);e.currentTarget.setPointerCapture(e.pointerId);api.current?.action('pulse');
  }} onPointerCancel={fireEnd} onPointerUp={fireEnd} onLostPointerCapture={fireEnd} onClick={e=>{if(!e.detail){api.current?.action('pulse');api.current?.action('pulse',false)}}}>
   <Radio/><span>{activity}</span></button>
  {activity==='Tirar'&&<button className={css.jump} aria-label="Saltar" onPointerDown={tap('leap')}><ArrowUp/><span>Saltar</span></button>}
  <button className={css.grip} aria-label="Salir" onClick={()=>api.current?.action('lever')}><X/><span>Salir</span></button>
 </>:tennis?<><button aria-label="Golpear" className={css.break} onPointerDown={tap('pulse')} onClick={e=>{if(!e.detail)api.current?.action('pulse')}}><Radio/><span>Golpear</span></button>
 <button className={css.grip} aria-label="Dejar pista" onClick={()=>api.current?.action('lever')}><X/><span>Salir</span></button>
 </>:crane?<>
  <button className={css.break} onClick={()=>api.current?.action('grab')}><Magnet/><span>{crane.hold?'Soltar':'Imán'}</span></button>
  <button className={css.grip} onClick={()=>api.current?.action('pulse',false)} disabled={!crane.hold}><Send/><span>Lanzar</span></button>
  <button className={css.jump} onClick={()=>api.current?.action('lever')}><X/><span>Salir</span></button>
 </>:<>
 <button className={css.break} aria-label={shooting?'Disparar':holding?'Lanzar':'Pulso'} onPointerDown={e=>{
   if(fire.current)return;
   fire.current=finger(e);e.currentTarget.setPointerCapture(e.pointerId);api.current?.action('pulse');
  }} onPointerMove={e=>{
   const f=fire.current;
   if(e.pointerId!==f?.id)return;
   const at=finger(e);api.current?.look(at.x-f.x,at.y-f.y,e.timeStamp);fire.current=at;
  }} onPointerCancel={fireEnd} onPointerUp={fireEnd} onLostPointerCapture={fireEnd} onClick={e=>{if(e.detail===0){api.current?.action('pulse');api.current?.action('pulse',false)}}}>
 {shooting?<><Crosshair/><span>Fuego</span></>:<><Radio/><span>{holding?'Lanzar':'Pulso'}</span></>}
 </button>
 {shooting?<button className={css.repair} aria-label="Recargar" onClick={war?combat('magazine'):()=>api.current?.action('repair')}><RefreshCw/><span>Recargar</span></button>:<button className={css.repair} aria-label="Reparar" onPointerDown={tap('repair')} onClick={e=>{if(!e.detail)api.current?.action('repair')}}><Undo2/><span>Reparar</span></button>}
 {hunt?<button className={css.jump} aria-label="Salir de caza" onClick={()=>api.current?.action('lever')}><X/><span>Salir</span></button>:
 <button className={css.jump} aria-label={lift==='Saltar'?lift:posture==='prone'?'Incorporarse':'Ponerse de pie'} onPointerDown={tap('leap')} onClick={e=>{if(!e.detail)api.current?.action('leap')}}><ArrowUp/><span>{lift}</span></button>}
 {war&&<button className={css.lower} disabled={posture==='prone'} aria-label={posture==='standing'?'Agacharse':'Tumbarse'} onPointerDown={tap('lower')} onClick={e=>{if(!e.detail)api.current?.action('lower')}}>
  <svg width="23" height="23" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" aria-hidden="true">
   {posture==='standing'?<><circle cx="14" cy="5" r="2"/><path d="M7 20h5l4-6-9 1 4-6 3 3h6"/></>:<><circle cx="17" cy="10" r="2"/><path d="m2 16 6-2 5-2 3 4h6M2 20h20"/></>}
  </svg>
  <span>{posture==='standing'?'Agachar':posture==='prone'?'Tumbado':'Tumbar'}</span>
 </button>}
 {shooting?<button className={css.grip} aria-label="Apuntar" aria-pressed={shooting.scope} onPointerDown={e=>{
    if(sight.current)return;
    const at=finger(e);sight.current={...at,was:shooting.scope,at:e.timeStamp};
    e.currentTarget.setPointerCapture(e.pointerId);setScope(true);
  }} onPointerMove={e=>{
    const hold=sight.current;
    if(!hold||hold.id!==e.pointerId)return;
    const at=finger(e);api.current?.look(at.x-hold.x,at.y-hold.y,e.timeStamp);hold.x=at.x;hold.y=at.y;
  }} onPointerUp={sightEnd} onPointerCancel={sightEnd} onLostPointerCapture={sightEnd} onClick={e=>{if(e.detail===0)setScope(!shooting.scope)}}><Scan/><span>Mira</span></button>:<button className={css.grip} aria-label={holding?'Soltar':'Coger'} aria-pressed={holding} onClick={()=>api.current?.action('grab')}><Hand/><span>{holding?'Soltar':'Coger'}</span></button>}
 </>}
 </div>
 {driving?<div className={css.ordnance}>
  {(driving.damage>0||driving.tyres>0)&&<button aria-label="Reparar vehículo" disabled={driving.repair>0} onClick={()=>api.current?.action('repair')}><Wrench/></button>}
  <button aria-label="Luces" aria-pressed={driving.lights} onClick={()=>api.current?.action('grab')}><Lightbulb/></button>
  <button aria-label="Cambiar cámara" aria-pressed={driving.exterior} onClick={()=>api.current?.action('focus')}><ScanEye/></button>
 </div>:war?<div className={css.ordnance}>
  <button aria-label="Cambiar arma" onClick={combat('next')}><Repeat2/></button>
  <button disabled={!war.stock||war.grenadeTime>0} aria-label="Lanzar granada" onClick={combat('grenade')}><Bomb/><span>{war.stock}</span></button>
  <button disabled={!war.missiles} aria-label="Lanzar misil" onClick={combat('missile')}><Rocket/><span>{war.missiles}</span></button>
  <button aria-label="Reconstruir" onClick={combat('restore')}><Undo2/></button>
 </div>:!riding&&!crane&&!tennis&&!hunt&&!activity&&<div className={css.secondary} ref={panel}>
 <button onClick={toggle} aria-label="Más acciones" aria-expanded={expanded}>{expanded?<X/>:<Ellipsis/>}</button>
 {expanded&&<div className={css.extraActions} onClick={close}>
 <button aria-label="Cambiar cámara" onClick={()=>api.current?.action('focus')}><ScanEye/></button>
 <button aria-label={flight?'Plegar el ala':'Desplegar el ala'} aria-pressed={flight} onClick={()=>api.current?.action('flight')}><Send/></button>
 <button aria-label="Mirar el reloj" onClick={()=>api.current?.action('inspect')}><Watch/></button>
 <button aria-label="Saludar" onClick={()=>api.current?.action('hello')}><HandMetal/></button>
 </div>}
 </div>}
 </div>
}
