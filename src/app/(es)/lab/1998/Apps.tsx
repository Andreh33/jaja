'use client';

import { useEffect, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { retroCommand, type Program } from '@/lib/lab-retro';
import { Circuit, Tape } from './Games';
import styles from './retro.module.css';

export type ProjectCard = { name:string; id:string; image:string; sector:string };
type Sound = (frequency:number,length?:number)=>void;
type Programs = {
  id:Program; active:boolean; archive:ProjectCard[];
  launch:(id:Program)=>void; setTheme:(theme:'noche'|'mar')=>void;
  sound:Sound;
};

function Terminal({launch,setTheme,sound}:Pick<Programs,'launch'|'setTheme'|'sound'>) {
  const [value,setValue]=useState('');
  const [lines,setLines]=useState(['LATECH 98  /  Terminal interactivo','Escribe AYUDA para ver las órdenes.']);
  const log = useRef<HTMLDivElement>(null);
  const router = useRouter();
  function run(){
    if(!value.trim())return;
    const command=retroCommand(value);
    setLines(old=>command.clear?[]:[...old.slice(-46),'A:> '+value,command.output]);
    setValue('');sound(330,.05);
    if(command.theme)setTheme(command.theme);
    if(command.app)launch(command.app);
    if(command.link)router.push(command.link);
  }
  useEffect(()=>{if(log.current)log.current.scrollTop=log.current.scrollHeight;},[lines]);
  return <div className={styles.terminal}>
    <div ref={log} role="log">{lines.join('\n')}</div>
    <form onSubmit={event=>{event.preventDefault();run();}}>
      <label>A:&gt;<input aria-label="Escribir orden" autoCapitalize="off" autoComplete="off" spellCheck={false} value={value}
        maxLength={54} onChange={event=>setValue(event.target.value)} /></label>
      <button type="submit">Intro</button>
    </form>
  </div>;
}

function Projects({archive,sound}:Pick<Programs,'archive'|'sound'>){
  const [index,setIndex]=useState(Math.max(0,archive.length-1));
  const [street,setStreet]=useState(false);
  const current=archive[index];
  function step(n:number){setIndex((index+n+archive.length)%archive.length);sound(n<0?302:392);}
  return <div className={styles.gallery}>
    <div className={styles.toolstrip}>
      <button type="button" aria-label="Proyecto anterior" onClick={()=>step(-1)}>◀</button>
      <select aria-label="Elegir proyecto" value={index} onChange={event=>setIndex(Number(event.target.value))}>
        {archive.map((project,i)=><option key={project.id} value={i}>{String(i+1).padStart(2,'0')} · {project.name}</option>)}
      </select>
      <button type="button" aria-label="Proyecto siguiente" onClick={()=>step(1)}>▶</button>
    </div>
    <button className={styles.monitor} data-street={street} type="button" onClick={()=>{setStreet(!street);sound(street?392:494);}} aria-label={street?'Volver a la página web':'Ver la fachada del Distrito'}>
      <Image key={String(street)+current.id} fill sizes="(max-width: 500px) 90vw, 430px" src={street?`/district/${current.id}.webp`:current.image} alt={current.name}/>
      <span>{street?'◀ Página web':'Ver fachada ▶'}</span>
    </button>
    <div className={styles.projectLabel}><b>{current.name}</b> · {current.sector}</div>
    <div className={styles.toolstrip}>
      <Link prefetch={false} href={`/proyectos/${current.id}`}>Ver el proyecto ↗</Link>
      <Link prefetch={false} href={`/distrito#${current.id}`}>Entrar al local ↗</Link>
    </div>
  </div>;
}

const cases = [
  { title:'Menú diminuto', reason:'En el prototipo todos los destinos competían en una sola línea. Al reunirlos en un menú, hay espacio para pulsar con el pulgar.' },
  { title:'El primer segundo', reason:'La pantalla de carga ocultaba el contacto. La entrada integrada deja el botón disponible desde el inicio.' },
  { title:'Doble titular', reason:'La televisión repetía la promesa de la portada. Aquí muestra una acción que un cliente puede probar.' },
];

function Outtakes({sound}:Pick<Programs,'sound'>) {
  const [index,setIndex]=useState(0);
  const [draft,setDraft]=useState(true);
  return <div className={styles.outtakes}>
    <p>Pruebas recreadas para explicar decisiones del estudio.</p>
    <div className={styles.takes}>{cases.map((take,i)=><button type="button" key={i} aria-pressed={i===index} onClick={()=>{setIndex(i);setDraft(true);sound(364);}}>{take.title}</button>)}</div>
    <div className={styles.screening} key={String(draft)+index}>
      <small>TOMA 0{index+1} &nbsp; / &nbsp; {draft?'DESCARTADA':'REVISADA'}</small>
      {index===0 && (draft ? <div className={styles.tiny}>LATECH　Proyectos　Servicios　Estudio　Lab　Tu proyecto　ES　☰</div> : <strong>LA　 ·　 Tu proyecto　 ☰</strong>)}
      {index===1 && (draft ? <strong>Preparando…<i /></strong> : <strong>Diseño web.<b>WhatsApp ↗</b></strong>)}
      {index===2 && (draft ? <strong>Diseño web.<br/>Diseño que se siente.</strong> : <strong>Compara dos coches.<b>Probar el comparador ↗</b></strong>)}
    </div>
    <p>{cases[index].reason}</p>
    <button className={styles.button} type="button" onClick={()=>{setDraft(!draft);sound(draft?476:285);}}>{draft?'▶ Ver revisión':'◀◀ Rebobinar'}</button>
  </div>;
}

function RetroTV({sound,archive}:Pick<Programs,'sound'|'archive'>){
  const scenes=[
    {label:'Estudio', channel:'00', path:'/', text:'ROMPE EL MOLDE.'},
    {label:'Distrito', channel:'AV', path:'/distrito', text:archive.length+' ESCAPARATES'},
    {label:'Arcade', channel:'99', path:'/#arcade', text:'INSERTA UN CARTUCHO'},
    {label:'Teletexto', channel:'404', path:'/lab/senal', text:'¿HAY ALGUIEN AHÍ?'},
  ];
  const [tuned,setTuned]=useState(0);
  const [power,setPower]=useState(true);
  const scene=scenes[tuned];
  return <div className={styles.television}>
    <div className={styles.tube} data-on={power}>
      {power && <div key={tuned}>
        <small>CH {scene.channel}</small>
        <strong>{scene.text}</strong>
        <Link href={scene.path}>Abrir {scene.label} ↗</Link>
      </div>}
    </div>
    <div className={styles.toolstrip}>
      <button type="button" disabled={!power} onClick={()=>{setTuned((tuned+3)%4);sound(360);}}>CH −</button>
      <button type="button" disabled={!power} onClick={()=>{setTuned((tuned+1)%4);sound(462);}}>CH +</button>
      <button type="button" onClick={()=>{setPower(!power);sound(power?180:620);}}>{power?'Apagar':'Encender'}</button>
    </div>
  </div>;
}

export default function App({id,archive,sound,launch,setTheme,active}:Programs) {
  const [level,setLevel]=useState(0);
  if(id==='proyectos') return <Projects archive={archive} sound={sound}/>;
  if(id==='consola')return <Terminal launch={launch} setTheme={setTheme} sound={sound}/>;
  if(id==='pistas')return <Circuit level={level} key={level} sound={sound} advance={setLevel}/>;
  if(id==='ritmo')return <Tape sound={sound} active={active}/>;
  if(id==='tomas')return <Outtakes sound={sound}/>;
  if(id==='tele')return <RetroTV sound={sound} archive={archive}/>;
  return <div className={styles.readme}>
    <h2>Un disquete de otra época</h2>
    <p>Imaginamos cómo sería Latech en 1998. Todos los iconos funcionan con un toque.</p>
    <ul>
      <li><b>Circuitos</b> y <b>Rebobina</b> esconden dos pistas.</li>
      <li>En <b>Papelera</b> puedes revisar las tomas falsas.</li>
      <li>En el <b>Terminal</b> prueba DIR o cambia el paisaje con MAR y NOCHE.</li>
      <li>Arrastra las barras de título. Con teclado, usa las flechas en el título y Escape para cerrar.</li>
    </ul>
    <div className={styles.toolstrip}><button type="button" onClick={()=>launch('pistas')}>Abrir Circuitos</button><button type="button" onClick={()=>launch('tomas')}>Ver tomas falsas</button></div>
  </div>;
}
