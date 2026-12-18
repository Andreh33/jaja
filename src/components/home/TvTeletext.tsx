'use client';
import Link from 'next/link';
import Image from 'next/image';
import {useRef,useState}from'react';
import {equipo}from'@/app/(es)/sobre-nosotros/_data/equipo';
import styles from './TvTeletext.module.css';
export default function TvTeletext({onClose}:{onClose:()=>void}){
  const reading=useRef<HTMLDivElement>(null);
  const [code,setCode]=useState('');const [error,setError]=useState(false);
  const[page,setPage]=useState(0);const founders=equipo[0];
  function jump(index:number) {
    setError(false);setCode('');setPage(index);
    reading.current?.scrollTo({top:0,behavior:'smooth'});
  }
  return <section className={styles.teletext} aria-label="Teletexto de Latech: sobre nosotros"><header><form className={styles.dial} onSubmit={event => {
      event.preventDefault();
      const entry = Number(code);
      if (code === '404') window.dispatchEvent(new Event('latech:open-signal'));
      else if (entry >= 100 && entry <= 102) jump(entry-100);
      else { setError(true); reading.current?.scrollTo({top:0,behavior:'smooth'}); return; }
      setError(false); setCode('');
    }}>
      <label>P<input value={code} autoComplete="off" placeholder={String(100+page)} inputMode="numeric" pattern="[0-9]{3}" maxLength={3} minLength={3} aria-label="Página del teletexto" onChange={event=>{setCode(event.target.value.replace(/\D/g,'').slice(0,3));setError(false)}} /></label>
      <button type="submit">Ir</button>
    </form><span>LATECH TEXT</span><span>0{page+1} / 03</span></header><div ref={reading} className={styles.scroll} data-studio-scroll tabIndex={0} aria-label="Contenido del teletexto">{error&&<p role="status">Sin señal. Prueba 100, 101, 102 o la página perdida 404.</p>}<h3>SOBRE<br/><em>NOSOTROS.</em></h3><p className={styles.strip}>TU IMAGINACIÓN ES NUESTRO LÍMITE.</p>
    {page===0?<div className={styles.founders}><div className={styles.photo}><Image src={founders.foto.src} alt={founders.foto.alt} width={152} height={216} sizes="(max-width: 700px) 25vw, 220px"/><span>ANDRÉS + LUIS</span></div><div><h4>DOS AMIGOS.<br/>UNA MISMA IDEA.</h4><p>Somos Andrés Rubio y Luis Grondona, fundadores de Latech.</p><p>Empezamos ayudando a familiares y amigos. Hoy diseñamos experiencias digitales para que otros negocios crezcan.</p></div></div>:page===1?<><h4>NO HACEMOS WEBS<br/>PARA PASAR DESAPERCIBIDOS.</h4><p>Diseño, estrategia e interacción. Combinamos cuidado visual y visión de negocio para dar a cada proyecto una voz propia.</p><p>Detrás de cada empresa hay una persona, una historia y un esfuerzo que merece ser visto.</p><p className={styles.highlight}>TU PROYECTO NO ES UN NÚMERO.</p></>:<><h4>CRECER JUNTOS.</h4><p>Escuchamos a quienes conocen el negocio para diseñar cada paso con ellos.</p><p>Webs, tiendas y experiencias que se sienten. Con cercanía, transparencia y atención al detalle.</p><Link href="/sobre-nosotros">CONOCE A TODO EL EQUIPO →</Link></>}
    <button className={styles.secret} type="button" onClick={()=>window.dispatchEvent(new Event('latech:open-signal'))}>P404 · ¿Y si hubiera algo entre los canales?</button><p className={styles.footer}>100 · FUNDADORES / 101 · VISIÓN / 102 · EQUIPO</p></div><nav aria-label="Páginas del teletexto">{['FUNDADORES','VISIÓN','EQUIPO'].map((label,i)=><button key={label} aria-pressed={page===i} onClick={()=>jump(i)}><i/>{label}</button>)}<button onClick={onClose}><i/>VOLVER</button></nav></section>;
}
