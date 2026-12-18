'use client';
import {useState} from 'react';
import {Search, ArrowUpRight} from 'lucide-react';
import Link from 'next/link';
import Image from 'next/image';
import {projects} from '@/lib/projects';
import {casePath} from '@/lib/project-stories';
import css from './seo.module.css';

const searches = [
  { label:'Motor', id:'autos-rs-montijo', q:'coches automáticos en Montijo', image:'/estudio/t-roc.webp', target:'Vehículos de ocasión', idea:'Llegar al listado de automáticos, comprobar el kilometraje y pedir una prueba con el modelo ya elegido.' },
  { label:'Moda', id:'jdc-gallery', q:'tienda de ropa de mujer en Montijo', image:'/estudio/gallery.webp', target:'Visita a la boutique', idea:'Ver qué estilos hay en la tienda, comprobar el horario y abrir la ruta hasta la puerta.' },
  { label:'Vivienda', id:'quality-homes', q:'obra nueva en Ciudad Real con terraza', image:null, target:'Promociones en Ciudad Real', idea:'Ver en el plano cuánto mide la terraza y preguntar por la disponibilidad de esa vivienda concreta.' },
];

export default function Example() {
  const [index, setIndex]=useState(0);
  const example=searches[index];
  const project=projects.find(p=>p.id===example.id)!;
  return <div className={css.viewer}>
    <div className={css.tabs} role="group" aria-label="Cambiar de ejemplo">{searches.map(({label},i)=><button type="button" aria-pressed={i===index} key={label} onClick={()=>setIndex(i)}>{label}</button>)}</div>
    <div aria-live="polite" aria-atomic="true">
      <div className={css.query} key={example.q}><Search size={20}/><span>{example.q}</span></div>
      <div key={example.id} className={css.picture}>
        <Image src={example.image??project.image} alt="" fill sizes="(max-width: 840px) 100vw, 45vw" priority/>
        <strong>{example.target}</strong>
      </div>
      <div className={css.note} key={example.target}>
        <p>{example.idea}</p>
        <Link href={casePath(project)}>Ver el proyecto de {project.name} <ArrowUpRight size={17}/></Link>
      </div>
    </div>
    <small>Ejemplo de intención de búsqueda. Las consultas son ilustrativas.</small>
  </div>;
}
