import type { Metadata } from 'next';
import Navbar from '@/components/layout/Navbar';
import Footer from '@/components/layout/Footer';
import SelectedProjects from '@/components/home/SelectedProjects';
import CTABanner from '@/components/home/CTABanner';
import { projects } from '@/lib/projects';
import { equivalents, internationalMetadata } from '@/lib/international';
import { casePath } from '@/lib/project-stories';
import JsonLd from '@/components/seo/JsonLd';
import { breadcrumbJsonLd } from '@/lib/seo';

export const metadata: Metadata = {
  ...internationalMetadata('es', {key:'projects'}),
  title:'Proyectos de diseño web y tiendas online a medida',
  description:'Explora '+projects.length+' trabajos de Latech. Prueba catálogos y comparadores, recorre los negocios en 3D y descubre cada decisión de diseño.',
  alternates:{canonical:'/proyectos', languages:equivalents('projects')},
};

export default function ProyectosPage(){
  return <>
    <JsonLd data={{'@context':'https://schema.org','@type':'ItemList',name:'Proyectos de Latech', numberOfItems:projects.length,
      itemListElement:[...projects].reverse().map((p,i)=>({'@type':'ListItem',position:i+1,name:p.name,url:'https://serviciosonlineweb.com'+casePath(p)}))}}/>
    <JsonLd data={breadcrumbJsonLd([{name:'Inicio',path:'/'},{name:'Proyectos',path:'/proyectos'}])}/>
    <Navbar/>
    <main id="main-content" tabIndex={-1}><SelectedProjects catalog/><CTABanner/></main>
    <Footer/>
  </>;
}
