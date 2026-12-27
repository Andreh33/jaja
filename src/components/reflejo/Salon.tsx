import { useEffect, useRef, useState } from 'react';
import { ArrowRight, Check, Copy, DoorOpen, MessageCircle, Share2, UsersRound, X } from 'lucide-react';
import type { Player,RoomClient } from './controls';
import { figurines, glazes } from './figures/catalog';
import { Lobby, type Admission } from './Lobby';
import {ClubPanel} from './network/ClubPanel';
import { formatCode } from './network/invitations';
import styles from './Lobby.module.css';
import css from './Experience.module.css';

export type Choice='create'|'resume'|'join';
export function Salon({host,fighting,start,stop,meet,room,players,invite,recover,busy,message,close,enter,leave,solo,notify}:{
 host:boolean;fighting:boolean;start():void;stop():void;
 meet(id:string):void;
 room:RoomClient|null;
 players:Player[];
 invite:string|null;
 recover:boolean;
 busy:boolean;
 message:string;
 close():void;
 enter:Admission;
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
 const name=(p:Player)=>p.nickname||figurines[p.avatar.kind].name;
 return <section className={css.sheet} aria-label="Sala de juego"><div className={css.pane+" "+(room?styles.active:styles.panel)}>
 <header>
 <h2>{room?'Tu sala':invite?'Invitación':'Multijugador'}</h2>
 <button disabled={busy} onClick={close} aria-label="Cerrar sala"><X/></button>
 </header>
 {room?<div className={css.party}>
 <small><UsersRound/>{room.club?.()?'Cuadrilla privada':room.code?'Pública':'Privada'} · {connected} de 5 en línea</small>
 {room.club?.()&&<ClubPanel room={room} notify={notify}/>}
 <div className={css.tokens+' '+styles.members}>{Array.from({length:5},(_,i)=>{
 const p=players.find(player=>player.seat===i);
 const current=p?.id===room.playerId;
 return <div key={i} title={p?name(p):undefined} aria-label={p?(name(p)+(current?' · tú':'')+(p.online?'':' · fuera de línea')):'Plaza disponible'}>
 <span style={p?{backgroundColor:glazes[p.avatar.color].color,opacity:p.online?1:.5}:{}}>0{i+1}</span><small>{!p?'Libre':name(p)}</small>{p&&<em>{current?'Tú':!p.online?'Ausente':p.seat===room.squad().host?'Líder':''}</em>}
 </div>;
 })}</div>
 {host?<button className={css.warStart} disabled={busy} onClick={fighting?stop:start}>{busy?'Preparando…':fighting?'Volver al modo libre':'Guerra con amigos'} <ArrowRight/></button>:<p>{fighting?'Guerra en equipo · Compartís la vida y las bajas.':'El anfitrión puede iniciar Guerra para todos desde esta sala.'}</p>}
 {connected>1&&<div className={css.meet}>{players.filter(p=>p.online&&p.id!==room.playerId).map(p=><button key={p.id} onClick={()=>meet(p.id)} className={css.light}>Ir con {name(p)}<ArrowRight size={16}/></button>)}</div>}
 <div className={styles.invitation}><canvas ref={qr} width={360} height={360} aria-label="Código QR de invitación a esta sala"/>
 <div><h3>Invitar a la sala</h3>{room.code?<p>Código público <b>{formatCode(room.code)}</b></p>:room.club?.()?<p>El enlace sirve para pedir plaza. Tras la aprobación, vuelve a abrirlo en el mismo navegador.</p>:<p>Comparte el enlace o enseña el QR a quienes quieras invitar.</p>}
 <div className={styles.actions}>
 <button onClick={()=>void copy()} className={css.light}>{copied?<Check/>:<Copy/>}{copied?'Copiado':'Copiar enlace'}</button>
 <a href={"https://wa.me/?text="+encodeURIComponent("¿Jugamos a Reflejo? Entra en mi sala " +room.inviteUrl)} target="_blank" rel="noopener noreferrer" aria-label="Invitar por WhatsApp" title="Invitar por WhatsApp"><MessageCircle/>WhatsApp</a>
 {share&&<button onClick={()=>void send()} className={css.light} aria-label="Compartir invitación"><Share2/></button>}
 </div>
 {manual&&<input className={css.manual} aria-label="Enlace de invitación" readOnly onFocus={e=>e.target.select()} value={room.inviteUrl}/>}</div></div>
 {message&&<p role="status">{message}</p>}
 <button onClick={close} className={css.gold}>{fighting?'Volver a la partida':'Entrar al distrito'}<ArrowRight/></button>
 <button className={css.reset} onClick={()=>{if(confirm)leave();else setConfirm(true)}} disabled={busy}><DoorOpen/>{confirm?'Confirmar salida de la sala':'Salir de la sala'}</button>
 </div>:<Lobby invite={invite} recover={recover} busy={busy} message={message} enter={enter} solo={solo}/>}
 </div></section>
}
