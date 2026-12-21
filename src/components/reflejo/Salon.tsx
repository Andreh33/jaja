import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, DoorOpen, Link2, Share2, UsersRound, X } from 'lucide-react';
import type { Player,RoomClient } from './controls';
import { figurines, glazes } from './figures/catalog';
import css from './Experience.module.css';

export type Choice='create'|'resume'|'join';
export function Salon({host,fighting,start,stop,meet,room,players,invite,recover,busy,message,close,enter,leave,solo,notify}:{
 host:boolean;fighting:boolean;start():void;stop():void;
 meet(id:string):void;
 room:RoomClient|null;
 players:Player[];
 invite:boolean;
 recover:boolean;
 busy:boolean;
 message:string;
 close():void;
 enter(choice:Choice):void;
 leave():void;
 solo():void;
 notify(label:string):void
}){
 const qr=useRef<HTMLCanvasElement>(null);
 const [copied,setCopied]=useState(false);
 const [manual,setManual]=useState(false);
 const [confirm,setConfirm]=useState(false);
 const [share,setShare]=useState(false);
 useEffect(()=>{
  let active=true;
  const canvas=qr.current;
  async function draw(){
   setShare(typeof navigator.share==='function');
   if(!room||!canvas)return;
   try{
    const code=await import('qrcode');
    if(active)await code.toCanvas(canvas,room.inviteUrl,{width:360,margin:4,errorCorrectionLevel:'M',color:{dark:'#10292eff',light:'#fff8eaff'}});
   }catch{if(active)canvas.hidden=true}
  }
  void draw();
  return ()=>{active=false};
 },[room]);
 async function copy(){
  if(!room)return;
  try{await navigator.clipboard.writeText(room.inviteUrl);setCopied(true);notify('Enlace copiado')}
  catch{setManual(true)}
 }
 async function send(){
  if(!room)return;
  try{await navigator.share({title:'Reflejo · Distrito Latech',text:'¿Te vienes al distrito?',url:room.inviteUrl})}
  catch(e){if((e as Error).name!=='AbortError')void copy()}
 }
 const connected=players.filter(p=>p.online).length;
 return <section className={css.sheet} aria-label="Sala de juego"><div className={css.pane}>
 <header>
 <h2>{room?'Tu sala':invite?'Invitación':'Con amigos'}</h2>
 <button disabled={busy} onClick={close} aria-label="Cerrar sala"><X/></button>
 </header>
 {room?<div className={css.party}>
 <small><UsersRound/>{connected} de 5 en línea</small>
 <div className={css.tokens}>{Array.from({length:5},(_,i)=>{
 const p=players.find(player=>player.seat===i);
 const current=p?.id===room.playerId;
 return <div key={i} aria-label={p?(figurines[p.avatar.kind].name+(current?' · tú':'')+(p.online?'':' · fuera de línea')):'Plaza disponible'}>
 <span style={p?{backgroundColor:glazes[p.avatar.color].color,opacity:p.online?1:.5}:{}}>0{i+1}</span><small>{current?'Tú':!p?'Libre':p.online?figurines[p.avatar.kind].name:'Vuelve'}</small>
 </div>;
 })}</div>
 {host?<button className={css.warStart} disabled={busy} onClick={fighting?stop:start}>{busy?'Preparando…':fighting?'Volver al modo libre':'Guerra con amigos'} <ArrowRight/></button>:<p>{fighting?'Guerra en equipo · Compartís la vida y las bajas.':'El anfitrión puede iniciar Guerra para todos desde esta sala.'}</p>}
 {connected>1&&<div className={css.meet}>{players.filter(p=>p.online&&p.id!==room.playerId).map(p=><button key={p.id} onClick={()=>meet(p.id)} className={css.light}>Ir con 0{p.seat+1}<ArrowRight size={16}/></button>)}</div>}
 <canvas ref={qr} width={360} height={360} aria-label="Código QR de invitación a esta sala"/>
 <p>Enseña el QR o comparte el enlace en privado. Quien lo tenga puede entrar mientras haya plazas.</p>
 <div className={css.send}>
 <button onClick={()=>void copy()} className={css.light}>{copied?<Check/>:<Copy/>}{copied?'Copiado':'Copiar enlace'}</button>
 {share&&<button onClick={()=>void send()} className={css.light} aria-label="Compartir invitación"><Share2/></button>}
 </div>
 {manual&&<input className={css.manual} aria-label="Enlace de invitación" readOnly onFocus={e=>e.target.select()} value={room.inviteUrl}/>}
 {message&&<p role="status">{message}</p>}
 <button onClick={close} className={css.gold}>{fighting?'Volver a la partida':'Entrar al distrito'}<ArrowRight/></button>
 <button className={css.reset} onClick={()=>{if(confirm)leave();else setConfirm(true)}} disabled={busy}><DoorOpen/>{confirm?'Confirmar salida de la sala':'Salir de la sala'}</button>
 </div>:<div className={css.join}>
 <div className={css.badge}>{invite?<Link2 size={54}/>:<UsersRound size={54}/>}</div>
 <h3>{invite?'Te han invitado a jugar':'Un distrito para cinco'}</h3>
 <p>{invite?'Entra en la partida compartida con tu avatar. La plaza se reserva cuando confirmes la entrada.':'Crea una sala privada e invita hasta a cuatro personas desde el móvil o el ordenador. Puedes iniciar Guerra en equipo o explorar el mapa en modo libre.'}</p>
 <p className={css.note}>La partida empieza en su propio mapa. Compartís los daños y las reparaciones. En una red local puede haber conexión directa entre dispositivos y tu dirección IP puede ser visible para los demás.</p>
 {message&&<p className={css.issue} role="status">{message}</p>}
 {invite?<button className={css.gold} disabled={busy} onClick={()=>enter('join')}>{busy?'Conectando…':'Unirme a la sala'} <ArrowRight/></button>:
 recover?<button className={css.gold} disabled={busy} onClick={()=>enter('resume')}>{busy?'Conectando…':'Recuperar mi plaza'}<ArrowRight/></button>:null}
 <button className={invite||recover?css.light:css.gold} disabled={busy} onClick={()=>enter('create')}>{busy?'Conectando…':'Crear una sala'} <Link2/></button>
 <button disabled={busy} onClick={solo}>Jugar a solas</button>
 </div>}
 </div></section>
}
