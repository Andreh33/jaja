'use client';
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { conducting, rotateWire, scrambled, tapePosition, tapeRating, tapeTargets, wireLevels } from '@/lib/lab-retro';
import styles from './retro.module.css';

type Sound = (frequency:number,length?:number)=>void;
export function Circuit({ level, sound, advance }: { level:number; sound:Sound; advance:(level:number)=>void }) {
  const [tiles,setTiles] = useState(()=>scrambled(level));
  const [moves,setMoves] = useState(0);
  const {width}=wireLevels[level];
  const live=conducting(tiles,width);
  const solved=live.has(tiles.length-1);
  function rotate(index:number) {
    if(solved||!tiles[index])return;
    const updated=tiles.slice();
    updated[index]=rotateWire(tiles[index]);
    const next=conducting(updated,width);
    sound(next.has(tiles.length-1) ? 990 : next.size>live.size?660:252,.09);
    setMoves(value=>value+1);setTiles(updated);
  }
  function reset(){
    setMoves(0);setTiles(scrambled(level));sound(294);
  }
  return <div className={styles.logic}>
    <p>Gira las pistas con un toque. Lleva la corriente desde el punto ámbar hasta la salida de la esquina opuesta.</p>
    <div className={styles.board} style={{'--cells':width} as CSSProperties}>
      {tiles.map((value,i)=><button type="button" className={styles.square} data-live={live.has(i)} key={i}
        aria-label={`Pieza ${i+1}, ${live.has(i)?'conectada':'sin corriente'}. ${['arriba','derecha','abajo','izquierda'].filter((_,n)=>value&(1<<n)).join(', ')}`}
        onClick={()=>rotate(i)} disabled={!value || solved}>
        {value ? <svg key={value} viewBox="0 0 42 42" aria-hidden>
          {[0,1,2,3].map(d=>value&(1<<d)?<path key={d} transform={`rotate(${90*d} 21 21)`} d="M21 21V-1" stroke="currentColor" strokeWidth="5" strokeLinecap="round"/>:null)}
          <circle cx="21" cy="21" r="6" fill={i===0?'#fcc341':i===tiles.length-1?'#f27b71':'currentColor'}/>
          <circle cx="21" cy="21" r="2" fill="#17303b"/>
        </svg>:null}
      </button>)}
    </div>
    <div className={styles.toolstrip}>
      <span role="status">{solved?'¡Señal recibida!':`Placa 0${level+1}/03 · ${moves} giros`}</span>
      {solved ? <button type="button" onClick={()=>advance((level+1)%3)}>{level===2?'Volver a la primera':'Siguiente placa'}</button> :
        <button type="button" onClick={reset}>Reiniciar</button>}
    </div>
    {solved && level===2 && <p>Transmisión restaurada. En el terminal escribe <b>ECO</b> para escuchar a alguien del otro lado.</p>}
  </div>;
}

export function Tape({sound,active}:{sound:Sound;active:boolean}) {
  const [round,setRound]=useState(0);
  const [score,setScore]=useState(0);
  const [playing,setPlaying]=useState(false);
  const [misses,setMisses]=useState(0);
  const [message,setMessage]=useState('Pulsa reproducir para empezar.');
  const dot=useRef<HTMLSpanElement>(null);
  const elapsed=useRef(0);
  const finished=round===tapeTargets.length;
  const target=tapeTargets[Math.min(round,tapeTargets.length-1)];
  useEffect(()=>{
    if(!playing||!active||finished)return;
    let last=performance.now(),frame=0;
    function tick(now:number) {
      if(!document.hidden) elapsed.current+=Math.min(66,now-last);
      last=now;
      if(dot.current)dot.current.style.left=tapePosition(elapsed.current,round)+'%';
      frame=requestAnimationFrame(tick);
    }
    frame=requestAnimationFrame(tick);
    return ()=>cancelAnimationFrame(frame);
  },[playing,round,active,finished]);

  function restart(){
    elapsed.current=0;
    if(dot.current)dot.current.style.left='4%';
    setRound(0);setPlaying(false);setMisses(0);setScore(0);setMessage('Pulsa reproducir para empezar.');
  }
  function press(){
    if(finished){restart();return;}
    if(!playing){setPlaying(true);setMessage('Pulsa cuando la aguja entre en la zona amarilla.');sound(392);return;}
    const points=tapeRating(tapePosition(elapsed.current,round),round);
    if(!points){setMisses(value=>value+1);setMessage('Casi. Espera al siguiente paso de la aguja.');sound(143);return;}
    sound(round===5?990:points===2?783:587,.19);
    setScore(value=>value+points);
    if(round===5)setMessage('¡Cinta restaurada! En el terminal, prueba el canal 99.');
    else setMessage(points===2?'En el centro. +2 puntos.':'Buen pulso. +1 punto.');
    setRound(value=>value+1);
    elapsed.current=0;
  }
  return <div className={styles.logic}>
    <p>Recupera seis cortes de audio. Detén la aguja en amarillo. El centro vale el doble.</p>
    <div className={styles.tape} data-playing={active&&playing&&!finished} aria-hidden>
      <b>LATECH &nbsp; / &nbsp; A &nbsp; &nbsp; C-60</b>
      <div><i/><span>◀ ◀</span><i/></div>
      <strong>Sesión del 98</strong>
    </div>
    <div className={styles.meter} aria-hidden><i style={{left:target+'%',width:Math.max(7,13-round)*2+'%'}}/><span ref={dot}/></div>
    <p role="status">{message}</p>
    <div className={styles.toolstrip}>
      <span>{round}/6 · {score} pts · {misses} fallos</span>
      <button type="button" onClick={press} onKeyDown={event=>{if(event.repeat)event.preventDefault()}}>{finished?'Otra partida':playing?'Capturar':'Reproducir'}</button>
      {playing&&!finished&&<button type="button" onClick={()=>setPlaying(false)}>Pausa</button>}
    </div>
  </div>;
}
