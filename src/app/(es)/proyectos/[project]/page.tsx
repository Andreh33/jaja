import type { Metadata } from 'next';
import type { CSSProperties } from 'react';
import { notFound } from 'next/navigation';
import Image from 'next/image';
import Link from 'next/link';
import { ArrowLeft, ArrowRight, ArrowUpRight, MapPin, MessageCircle, PlayCircle } from 'lucide-react';
import { projects } from '@/lib/projects';
import { casePath, stories, projectMessage } from '@/lib/project-stories';
import { whatsappLink } from '@/lib/stripe-links';
import { breadcrumbJsonLd } from '@/lib/seo';
import JsonLd from '@/components/seo/JsonLd';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import StreetView from './StreetView';
import { shops } from '@/components/district/street';
import { notes } from '@/lib/storefront-notes';
import CaseFilm from './CaseFilm';
import s from './case.module.css';

type Props={params:Promise<{project:string}>};
export const dynamicParams=false;
export function generateStaticParams(){return projects.map(p=>({project:p.id}))}
async function find(params:Props['params']){
  const {project}=await params;
  const item=projects.find(p=>p.id===project);
  if(!item)notFound();
  return item;
}
export async function generateMetadata({params}:Props):Promise<Metadata>{
  const p=await find(params);
  const title='Diseño web para '+p.name;
  const description=stories[p.id].lead+' '+stories[p.id].question+' Descubre el proyecto de Latech en '+p.location+'.';
  return {title,description,alternates:{canonical:casePath(p)},openGraph:{title,description,type:'article',url:casePath(p),images:[{url:p.image,alt:'Proyecto de '+p.name}]},twitter:{card:'summary_large_image',title,description,images:[p.image]}};
}
export default async function ProjectCase({params}:Props){
  const p=await find(params);
  const story=stories[p.id];
  const [title,copy,source,caption]=notes[p.id];
  const number=String(shops.findIndex(shop=>shop.id===p.id)+1).padStart(2,'0');
  const next=projects[(projects.indexOf(p)-1+projects.length)%projects.length];
  const href=whatsappLink(projectMessage(p));
  return <>
    <JsonLd data={breadcrumbJsonLd([{name:'Inicio',path:'/'},{name:'Proyectos',path:'/proyectos'},{name:p.name,path:casePath(p)}])}/>
    <JsonLd data={{'@context':'https://schema.org','@type':'CreativeWork',name:p.name,description:story.choice,creator:{'@type':'Organization',name:'Latech',url:'https://serviciosonlineweb.com/'},url:'https://serviciosonlineweb.com'+casePath(p),image:'https://serviciosonlineweb.com'+p.image,about:{'@type':'WebSite',url:p.url,name:p.name}}}/>
    <Navbar/>
    <main id="main-content" className={s.main} style={{'--case-color':story.hue} as CSSProperties}>
      <div className={s.rail}>
        <Link href="/proyectos#indice"><ArrowLeft size={16}/> Proyectos</Link>
        <span><MapPin size={15}/>{p.location}</span>
      </div>
      <h1>{p.name}</h1>
      <div className={s.meta}><p>{p.sector}</p><a href={p.url} target="_blank" rel="noreferrer">Visitar {p.domain} <ArrowUpRight size={17}/></a></div>
      {story.film ? <CaseFilm name={p.name} film={story.film}/> : <div className={s.picture}><Image src={p.image} alt={'Portada de '+p.name} fill sizes="92vw" priority/></div>}
      <section className={s.case}>
        <div><h2>{story.lead}</h2><ul>{story.focus.map(f=><li key={f}>{f}</li>)}</ul></div>
        <div><h3>{story.question}</h3><p>{story.choice}</p><h3>Una prueba en su web</h3><p>{story.tryIt}</p>
          <a href={p.url} target="_blank" rel="noreferrer">Explorar el sitio <ArrowUpRight size={17}/></a>
        </div>
      </section>
      {story.film&&<div className={s.picture}><Image src={p.image} alt={'Vista de la web de '+p.name} fill sizes="92vw"/></div>}
      <StreetView id={p.id} name={p.name} number={number} title={title} copy={copy} source={source??'/district/backdrops/'+p.id+'.webp'} caption={caption}/>
      <div className={s.try}>
        <div><h2>¿Te encaja algo así?</h2><p>Cuéntanos qué parte te interesa y cómo trabajas ahora.</p></div>
        <div className={s.nextSteps}>
          <a className={s.ask} href={href} target="_blank" rel="noreferrer"><MessageCircle size={19}/> Hablar con Latech</a>
          {story.demo&&<Link href={'/demo/'+story.demo+'-0-1-compare-0'}><PlayCircle size={18}/> Probar una adaptación con datos ficticios</Link>}
          <Link href="/propuesta">Calcular una primera estimación <ArrowUpRight size={15}/></Link>
        </div>
      </div>
      <Link href={casePath(next)} className={s.next}><Image alt="" width={100} height={72} src={next.image}/><div><span>Siguiente caso</span><strong>{next.name}</strong></div><ArrowRight size={32}/></Link>
    </main>
    <Footer/>
  </>;
}
