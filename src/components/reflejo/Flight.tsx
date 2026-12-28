import Title from './Title';
import PulseTitle from './PulseTitle';
import { memo, useRef, useState } from 'react';
import css from './Flight.module.css';

const stages = [
  'Cartografiando el distrito',
  'Cargando materiales',
  'Preparando luces',
  'Montando la escena',
  'Preparando calles y tráfico',
  'Cargando las voces del barrio',
  'Preparando actividades',
  'Vista previa del distrito',
];

const Valley = memo(function Valley() {
  return (
    <div className={css.art} aria-hidden="true">
      <div className={css.sun} />
      <div className={css.mist} />
      <div className={css.distant} />
      <div className={css.river} />
      <div className={css.reflection} />
      <div className={css.horizon} />
      <div className={css.rail}>
        <svg width="490" height="24" viewBox="0 0 490 24" fill="#141d28">
          <defs>
            <g id="flight-car">
              <rect x="1" y="2" width="93" height="19" rx="3" />
              <path d="M7 3V0H21V3M70 3V0H82V3M10 19v4h12v-4m50 0v4h12v-4M0 9h95v7H0" />
              <path stroke="#ffcd84" strokeWidth="4" strokeDasharray="5 3" d="M6 9h82" />
              <path stroke="#bb6a47" d="M3 16H91" />
            </g>
          </defs>
          {[0, 1, 2, 3].map((i) => (
            <use key={i} href="#flight-car" x={i * 95} />
          ))}
          <path d="M376 8h7V2h70q6 0 12 4l21 12v4H382V16h-6Z" />
          <path className={css.headlamp} fill="#ffe2a5" d="M452 6h9l12 6h-13Zm29 10h3l5 3h-5" />
          <path stroke="#ffe2a5" strokeWidth="4" strokeDasharray="5 3" d="M389 9h58" />
          <path stroke="#bc6b42" d="M384 16h92" />
        </svg>
      </div>
      <div className={css.birds}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className={css.reeds} />
    </div>
  );
});

// A single path per bay keeps the reflection cheap on phones while the
// renderer is allocating the textures for the first street.
const WindowLight = memo(function WindowLight(){
  return <div aria-hidden="true" className={css.window}>
    <svg viewBox="0 0 960 285" preserveAspectRatio="xMidYMax slice" className={css.arcade}>
      <defs><g id="reflejo-bay">
        <path fill="currentColor" d="M0 10h160v228h-16V119a64 64 0 0 0-128 0v119H0Z"/>
        <path d="M0 15h160M0 36h160M0 125h22m116 0h22M0 231h23m114 0h23" fill="none" stroke="#fff9cd" strokeWidth="5"/>
        <path d="M0 1h160M0 243h160" stroke="#fcc37a" strokeWidth="8"/>
      </g></defs>
      {[0,1,2,3,4,5].map(i=><use key={i} href="#reflejo-bay" x={i*160}/>)}
    </svg>
    <div className={css.pole}/><div className={css.flare}/>
  </div>
});

export default function Flight({ stage, fraction, destination, light, hidden }: { light?:boolean; hidden?:boolean; stage: number; fraction: number; destination?: string }) {
  const video=useRef<HTMLVideoElement>(null);
  const [cut,setCut]=useState(0);
  const [done,setDone]=useState(false);
  const [started,setStarted]=useState(false);
  const [audible,setAudible]=useState(false);
  const [broken,setBroken]=useState(false);
  const [repaired,setRepaired]=useState(false);
  const [landed,arrive]=useState(false);
  const [origin,aim]=useState<[number,number]>();
  const stop=()=>{setDone(true);arrive(true)};
  const film=!done&&!hidden&&!light;
  const showing=film&&started;
  const value = Math.max(0, Math.min(1, fraction));
  return (
    <section className={css.flight} aria-label="Abriendo el distrito">
      {landed?<div aria-hidden="true" className={css.plaza}/>:<><Valley /><WindowLight/></>}
      {film&&<video ref={video} className={css.film} data-live={showing} playsInline muted={!audible} autoPlay
        onPlaying={()=>setStarted(true)} onEnded={stop} onError={()=>setDone(true)}
        onTimeUpdate={e=>{
          if(!e.currentTarget.paused&&e.currentTarget.currentTime>0)setStarted(true);
          const t=e.currentTarget.currentTime;
          setCut(t<5.29?0:t<6.87?1:t<8.33?2:t<8.78?0:t<10.68?3:t<12?0:t<16?4:5);
        }}>
        <source media="(max-width: 1000px), (pointer:coarse)" src="/district/reflejo/el-ultimo-tren-m-d7cc9673b89e.mp4" type="video/mp4"/>
        <source src="/district/reflejo/el-ultimo-tren-ceb863a9a238.mp4" type="video/mp4"/>
      </video>}
      {showing&&<div className={css.subtitles}>{[
        '',
        'Oye, qué chulo el coche nuevo.',
        '¿Cuántos caballos dices que tiene?',
        'Caballos no, camellos.',
        'Plaza de España  /  Montijo',
        'Plaza de España  /  Puebla de la Calzada',
      ][cut]}</div>}
      {film&&<div className={css.actions}>
        <button type="button" aria-pressed={audible} onClick={()=>{
          const el=video.current;
          if(!el)return;
          el.muted=audible;
          setAudible(!audible);
          void el.play().catch(()=>{el.muted=true;setAudible(false)});
        }}>{audible?'Silenciar':'Activar sonido'}</button>
        <button type="button" aria-label="Saltar intro" onClick={stop}>Saltar intro <span aria-hidden="true">↗</span></button>
      </div>}
      <div className={css.identity} data-film={showing} data-plaza={landed}>
        <div className={css.label}>
          <svg viewBox="0 0 82 66" width="36" height="29" aria-hidden="true" fill="currentColor">
            <path d="M12,30a29,29,0,1,1,58,0Z" />
            <rect y="34" width="82" height="5" />
            <path d="M11 43H71L67 48H15Z M20 52H62L55 56H27Z M30 60H52L44 63H38Z" />
          </svg>
          Distrito Latech
        </div>
        <button type="button" className={css.word} data-hit={broken} aria-label={broken?'Reparar Reflejo':'Pulso sobre Reflejo'} onClick={e=>{
          setDone(true);
          if(broken)setRepaired(true);
          else {
            const box=e.currentTarget.getBoundingClientRect();
            const x=(e.clientX-box.left)/box.width,y=(e.clientY-box.top)/box.height;
            aim(e.detail&&box.width>box.height?[495*Math.max(0,Math.min(1,x)),112*Math.max(0,Math.min(1,y))]:[248,56]);
          }
          setBroken(!broken);
        }} onAnimationEnd={e=>{if(!broken&&e.target instanceof SVGGElement)aim(undefined)}}>
          {origin?<PulseTitle at={origin} broken={broken}/>:<Title />}
        </button>
        {!showing&&<span className={css.practice}>{broken?'Toca de nuevo para reparar':repaired?'Reparado · Repite el pulso':'Toca el título para usar el pulso'}</span>}
        {destination&&destination!=='Distrito Latech'&&<span className={css.destination}>{destination}</span>}
      </div>
      <div className={css.status}>
        <span role="status">{stages[stage] ?? stages[0]}</span>
        <strong>
          {Math.round(value * 100)}
          <i>%</i>
        </strong>
        <progress value={value} max={1} aria-label="Progreso de carga" />
      </div>
    </section>
  );
}
