'use client';
import { useRef, useState, type CSSProperties } from 'react';
import { motion, useScroll, useTransform } from 'framer-motion';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowDown, ArrowUpRight, ArrowRight, Map, Search, X } from 'lucide-react';
import { projects } from '@/lib/projects';
import { casePath, stories, concerns, type Concern } from '@/lib/project-stories';
import District from '@/components/district/District';
import styles from './SelectedProjects.module.css';

const ordered=[...projects].reverse();
const plain=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').trim().toLowerCase();

export default function SelectedProjects({catalog=false}:{catalog?:boolean}) {
  const view=useRef<HTMLDivElement>(null);
  const {scrollYProgress}=useScroll({target:view,offset:['start end','center center']});
  const inset=useTransform(scrollYProgress,[0,.86,1],catalog?[0,0,0]:[13,1,0]);
  const clipPath=useTransform(inset,p=>'inset(0 '+p+'% round '+Math.round(p*1.6)+'px)');
  const [filter,setFilter]=useState<Concern|'Todos'>('Todos');
  const [query,setQuery]=useState('');
  const list=ordered.filter(p=>(filter==='Todos'||stories[p.id].focus.includes(filter))&&plain([p.name,p.sector,p.location,...stories[p.id].focus,stories[p.id].request].join(' ')).includes(plain(query)));
  const Heading=catalog?'h1':'h2';
  return <section className={styles.work} data-catalog={catalog} id="proyectos" aria-labelledby="project-title">
    <div className={styles.intro}>
      <div>
        <Heading id="project-title">{catalog?'Proyectos.':'Distrito Latech.'}</Heading>
        <p>{catalog?'De Montijo a Ciudad Real. Entra en cada local o busca el proyecto por nombre, ciudad o función.':'Una calle hecha con los negocios que nos han abierto sus puertas. Entra donde quieras.'}</p>
      </div>
      <div className={styles.shortcuts}>
        <Link href="/distrito"><Map size={19}/> Recorrer el distrito <ArrowUpRight size={17}/></Link>
        {catalog ? <a href="#indice">Ver los {projects.length} casos <ArrowDown size={16}/></a>:<Link href="/proyectos#indice">Índice de proyectos <ArrowRight size={16}/></Link>}
      </div>
    </div>
    <div ref={view} className={styles.panorama}>
      <motion.div style={{clipPath}} className={styles.window}><District compact/></motion.div>
    </div>
    <div id="indice" className={styles.index}>
      {catalog ? <>
        <div className={styles.head}>
          <h2>Los trabajos.</h2>
          <label className={styles.search}><Search size={17}/><input aria-label="Buscar proyectos" value={query} onChange={e=>setQuery(e.target.value)} placeholder="Buscar por nombre o ciudad"/>
          {query && <button type="button" aria-label="Borrar búsqueda" onClick={()=>setQuery('')}><X size={15}/></button>}</label>
        </div>
        <div className={styles.filters} aria-label="Filtrar por función">{(['Todos',...concerns] as const).map(f=><button type="button" key={f} onClick={()=>setFilter(f)} aria-pressed={filter===f}>{f}</button>)}
          <span aria-live="polite">{list.length} {list.length===1?'proyecto':'proyectos'}</span>
        </div>
        {list.length===0 && <button className={styles.reset} onClick={()=>{setFilter('Todos');setQuery('')}}>No hay coincidencias. Volver a ver todos los proyectos.</button>}
        <div className={styles.collection}>{list.map(project=>{
          const story=stories[project.id];
          return <article className={styles.project} key={project.id} style={{'--case-color':story.hue} as CSSProperties}>
            <Link href={casePath(project)}>
              <div className={styles.preview}>
                <Image src={project.image} alt={'Portada de '+project.name} fill sizes="(max-width:740px) 94vw, 46vw"/>
                <div className={styles.open}><ArrowUpRight size={26}/></div>
              </div>
              <div className={styles.name}><h3>{project.name}</h3><span>{project.location}</span></div>
              <p>{story.lead}</p>
            </Link>
            <div className={styles.links}>
              <Link href={casePath(project)}>Cómo se hizo <ArrowRight size={15}/></Link>
              <a href={project.url} target="_blank" rel="noreferrer">Visitar web <ArrowUpRight size={14}/></a>
            </div>
          </article>;
        })}</div>
      </> : <details className={styles.roll}>
        <summary>Los {projects.length} proyectos <span>Desplegar índice</span></summary>
        <div>{ordered.map(p=><article key={p.id}>
          <Link href={casePath(p)}><Image src={p.image} alt="" width={86} height={54} sizes="70px"/><h3>{p.name}</h3></Link>
          <a href={p.url} aria-label={'Visitar la web de '+p.name} target="_blank" rel="noreferrer"><ArrowUpRight size={19}/></a>
        </article>)}</div>
      </details>}
    </div>
  </section>;
}
