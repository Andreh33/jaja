import {Bomb,ChevronRight,Crosshair,HeartPulse,Rocket,RotateCcw} from 'lucide-react';
import {kit,type BattleFrame} from './rules';
import css from '../Experience.module.css';
const pad=(n:number)=>String(n).padStart(2,'0');
export function BattleHud({war:w,replay,leave,lobby,touch,busy}:{lobby:()=>void;war:BattleFrame;replay:()=>void;leave:()=>void;touch:boolean;busy:boolean}){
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
 <div className={css.radar}>
  <svg viewBox="-55 -55 110 110" aria-label="Radar de enemigos">
   <path d="M0 0L-35 -35Q0 -62 35 -35Z" fill="#c6ffed24"/>
   <g stroke="#cef5e751" fill="none" strokeWidth=".66">
    <circle r="45"/><circle r="24"/><path d="M-48 0H48 M0 -48V48" strokeDasharray="2 3"/>
   </g>
   {w.radar.map((o,i)=><circle cx={o.x*44} cy={o.z*44} key={i} r={o.flash?4.7:o.heavy?3.9:2.9} fill={o.flash?'#fff':o.heavy?'#ffbf6e':'#ff6957'} stroke="#471620" strokeWidth=".8"/>)}
   <path d="M0 -6L-4 4L0 2L4 4Z" fill="#dcfff2"/>
  </svg>
 </div>
 {w.time>0&&!w.waiting&&<div className={css.countdown}>Oleada {pad(w.round)} en {Math.ceil(w.time)} s</div>}
 {w.waiting&&<div className={css.countdown}>Sincronizando con la sala…</div>}
 {w.pickup&&w.time<=0&&!w.waiting&&!w.bonus&&w.aim<.45&&<div className={css.loot}>{w.pickup}</div>}
 {w.bonus&&<div className={css.earned}>{w.bonus}</div>}
 {w.feed&&<span className={css.scoreline}><Crosshair size={13}/> {w.feed} · ×{w.chain}</span>}
 <div className={css.gauge}>
  <section><HeartPulse/>{w.shared&&<small>Equipo</small>}<strong>{w.health}</strong><i><em style={{width:w.health+'%'}}/></i></section>
  <section><small>{item.name} · {item.optic}</small><strong>{w.side>0?'∞':pad(w.bullets)}</strong><small> / {pad(item.mag)}</small></section>
  {!touch&&<section><Bomb/><b>{w.stock}</b><kbd>G</kbd><Rocket/><b>{w.missiles}</b><kbd>Q</kbd></section>}
 </div>
 {!touch&&w.last<14&&<div className={css.combatHelp}>Clic para disparar · Derecho para apuntar · M tiendas · 1–4 armas · R recarga · G granada · Q misil · T repara</div>}
 </div>;
}