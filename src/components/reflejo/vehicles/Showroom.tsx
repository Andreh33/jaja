'use client';
import { useEffect, useRef } from 'react';
import { Check, Film, Moon, Trophy, X } from 'lucide-react';
import type { Pose, RoomClient } from '../network/types';
import { phase, showroom } from '../network/show';
import css from './Showroom.module.css';

type Props = {
  room:RoomClient;
  pose:Pose;
  night:boolean;
  close():void;
  darken():void;
  camera():void;
  drive():void;
};
export default function Showroom({room,pose,night,close,darken,camera,drive}: Props) {
  const panel=useRef<HTMLDialogElement>(null);
  useEffect(()=>{
    const dialog=panel.current!;
    dialog.showModal();
    return ()=>dialog.close();
  },[]);
  const branch=showroom(pose);
  const {round,seconds,voting}=phase(room.serverTime());
  const board=room.showcase?.();
  const cars=night&&board?.round===round ? board.entries.filter(e=>e.branch===branch):[];
  const top=cars[0]?.votes??0;
  const winners=cars.filter(c=>c.votes===top&&top>0);
  const yourCar=cars.some(c=>c.driver===room.playerId);
  const venue=branch===1?'Montijo':'Distrito';
  const notice=!night?'Activa la noche para toda la sala.':branch<0?'Acércate a Autos RS en el Distrito o en Montijo.':
    !voting?!top?'Ronda sin votos.':winners.length>1?'Empate en cabeza':winners[0].driver===room.playerId?'¡Tu coche ha ganado!':'Ganador · Piloto 0'+winners[0].player:
    !cars.length?'Detén tu coche frente al taller y quédate al volante.':
    yourCar?'Tu coche está en pista. Vota a otro piloto.':'Puedes votar a un amigo aunque vengas a pie.';
  return <dialog ref={panel} className={css.panel} onCancel={e=>{e.preventDefault();close()}}
    onKeyDown={e=>e.stopPropagation()} aria-labelledby="showroom-title">
    <header>
      <span>Autos RS {branch>=0?' / '+venue:''}</span>
      <button onClick={close} aria-label="Cerrar encuentro"><X/></button>
    </header>
    <h2 id="showroom-title">Encuentro nocturno</h2>
    {night&&branch>=0&&<div className={css.clock}>
      <strong>{voting?'Votación':'Próxima ronda'}</strong>
      <progress max={voting?150:30} value={seconds}/>
      <time>{Math.floor(seconds/60)}:{String(seconds%60).padStart(2,'0')}</time>
    </div>}
    <p aria-live="polite">{notice}</p>
    <div className={css.list}>
      {cars.map(c=>{
        const mine=c.driver===room.playerId;
        const winner=!voting&&c.votes===top&&top>0;
        return <button key={c.id} aria-pressed={c.selected} disabled={mine||!voting||c.selected}
          onClick={()=>room.vote?.({round,car:c.id,owner:c.driver})}>
          <b>0{c.player}</b>
          <span>{c.plate || 'Coche '+c.id}{mine&&' · Tú'}</span>
          <strong>{c.votes} {c.votes===1?'voto':'votos'}</strong>
          {winner?<Trophy/>:c.selected?<Check/>:<small>{mine||!voting?'':'Votar'}</small>}
        </button>
      })}
    </div>
    {!!cars.length&&voting&&<p>Un voto por jugador. Puedes cambiarlo hasta el cierre. Mantén el coche parado hasta el final.</p>}
    <footer>
      {!night?<button onClick={darken}><Moon/>Activar la noche</button>:<>
        <button onClick={drive}>Volver al juego</button>
        {branch>=0&&<button onClick={camera}><Film/>Foto y vídeo</button>}
      </>}
    </footer>
  </dialog>;
}