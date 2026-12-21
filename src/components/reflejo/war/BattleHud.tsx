import {ArrowUp,Bomb,ChevronRight,Crosshair,HeartPulse,Rocket,RotateCcw} from 'lucide-react';
import {kit,type BattleFrame} from './rules';
import type {Posture} from '../posture';
import css from '../Experience.module.css';
const pad=(n:number)=>String(n).padStart(2,'0');
export function BattleHud({war:w,replay,leave,lobby,touch,busy,posture='standing'}:{lobby:()=>void;war:BattleFrame;replay:()=>void;leave:()=>void;touch:boolean;busy:boolean;posture?:Posture}){
 const item=kit[w.gun];
 if(w.dead)return <section className={css.after} aria-label="Fin de la partida">
  <small>Distrito Latech · Guerra</small>
  <h2>Ronda {pad(w.round)}</h2>
  <div><span>{w.kills} bajas</span><span>Récord {w.personalBest}</span></div>
  {w.host?<div><button disabled={busy} onClick={replay} className={css.gold}><RotateCcw/>Otra partida</button><button disabled={busy} onClick={leave} className={css.light}>Modo libre<ChevronRight/></button></div>:<div><span>Esperando al anfitrión</span><button className={css.gold} onClick={lobby}>Mi sala</button></div>}
 </section>;
 return <div className={css.battle} data-gun={w.gun} data-ads={w.aim>.86} data-live={w.health>28}>
 <div className={css.danger} style={{opacity:Math.max(w.hurt*.72,w.health<26?.27:0)}}/>
 <div className={css.threat} style={{transform:'translate(-50%, -50%) rotate('+w.from+'rad)',opacity:w.hurt}}/>
 <div className={css.sight} aria-hidden>
  <svg viewBox="-54 -54 108 108" data-mark={w.mark} data-ready={w.load===0}>
   <path className={css.tick} d="M-23 0H-11M11 0H23M0 -23V-11M0 11V23"/>
   <path className={css.confirmHit} d="M-7 -7L-14 -14 M7 7L14 14 M7 -7L14 -14 M-7 7L-14 14"/>
   <circle className={css.pinpoint} r="2.7"/>
   {w.load>0&&<circle r="26" fill="none" stroke="#fdce69" strokeWidth="2" pathLength={100} strokeDasharray={100*w.load+' 100'} transform="rotate(-90)"/>}
  </svg>
 </div>
 <div className={css.round}>
  <small>Oleada <b>{pad(w.round)}</b></small>
  <strong>{w.left} <span>{w.left===1?'enemigo':'enemigos'}</span></strong>
  <small>{pad(w.kills)} {w.kills===1?'baja':'bajas'}</small>
 </div>
 {w.time>0&&!w.waiting&&<div className={css.countdown}>Oleada {pad(w.round)} en {Math.ceil(w.time)} s</div>}
 {w.waiting&&<div className={css.countdown}>Sincronizando con la sala…</div>}
 {w.pickup&&w.time<=0&&!w.waiting&&!w.bonus&&w.aim<.45&&<div className={css.loot}>{w.pickup}</div>}
 {w.bonus&&<div className={css.earned}>{w.bonus}</div>}
 {w.danger?<div className={css.fuse} data-close={w.danger.seconds<=1}>
  <ArrowUp strokeWidth={3} style={{transform:'rotate('+w.danger.angle+'rad)'}}/>
  <Bomb aria-label="Granada"/><strong>{(Math.ceil(Math.max(0,w.danger.seconds)*10)/10).toFixed(1).replace('.',',')} s</strong>
  <small>{Math.round(w.danger.distance)} m</small>
 </div>:w.feed&&<span className={css.scoreline}><Crosshair size={13}/> {w.feed} · ×{w.chain}</span>}
 <div className={css.gauge}>
  <section><HeartPulse/>{w.shared&&<small>Equipo</small>}<strong>{w.health}</strong><i><em style={{width:w.health+'%'}}/></i></section>
  <section><small>{item.name} · {item.optic}</small><strong>{w.side>0?'∞':pad(w.bullets)}</strong><small> / {pad(item.mag)}</small></section>
  {!touch&&<section><Bomb/><b>{w.stock}</b><kbd>G</kbd><Rocket/><b>{w.missiles}</b><kbd>Q</kbd></section>}
  {!touch&&posture!=='standing'&&<section className={css.low}><small>{posture==='prone'?'Tumbado':'Agachado'}</small><kbd>Espacio ↑</kbd></section>}
 </div>
 {!touch&&w.last<14&&<div className={css.combatHelp}>
  <span>Clic para disparar · Derecho para apuntar · M tiendas · 1–4 armas · R recarga · G granada · Q misil · T repara</span>
  <span>Ctrl izquierdo para agacharte · Doble toque para tumbarte · Espacio para incorporarte o saltar</span>
 </div>}
 </div>;
}
