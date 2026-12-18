import { liveSharing } from '@/lib/shared-experiences';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import { Reveal } from '../effects/Reveal';
import styles from './ServicesGrid.module.css';

const services = [
  { title: 'Diseño web.', detail: 'DISEÑO + MOVIMIENTO', description: 'Una identidad que se reconoce. Animaciones que cuentan tu historia. Cada pantalla, cada detalle y cada clic pensados para tu marca.', href: '/tienda/web' },
  { title: 'Tiendas online.', detail: 'ECOMMERCE + CONVERSIÓN', description: 'Un escaparate a la altura de tu producto. Catálogo, carrito y pagos integrados para que comprar sea sencillo.', href: '/tienda/online' },
  { title: 'Asistentes de IA.', detail: 'MÁS ATENCIÓN. MENOS TAREAS.', description: 'Responde a tus clientes, organiza reservas y conecta tu negocio. Recupera tiempo para dedicarlo a lo que solo tú puedes hacer.', href: '/tienda/agente-ia' },
  {title:'Posicionamiento SEO.', detail:'BÚSQUEDAS LOCALES Y CONTENIDOS',description:'Revisamos las páginas que aparecen en buscadores y las consultas que te interesan. Trazamos un plan para medir y mejorar el resultado.',href:'/tienda/seo'},
  {title:'Desarrollo a medida.',detail:'INTEGRACIONES Y EXPERIENCIAS 3D',description:liveSharing?'Desde un comparador conectado al catálogo hasta un recorrido por tu negocio. Puedes probar un ejemplo en dos pantallas.':'Prueba cómo comparar dos vehículos y preparar una cita sin perder la selección de tu cliente.',href:liveSharing?'/sala':'/demo/motor-0-1-compare-0'},
];
export default function ServicesGrid() {
  return <section className="section-space" id="servicios"><div className="site-container">
    <Reveal className="section-heading"><div><p className="eyebrow">Servicios</p><h2>¿Qué necesitas<br /><span className="muted-heading">que haga tu web?</span></h2></div><p className="max-w-xs text-sm leading-relaxed text-white/50">Puedes pedirnos una web completa o ayuda con una parte concreta de la que ya tienes.</p></Reveal>
    <div className="service-list">{services.map((s,i) => <Reveal key={s.href} delay={i * .05}><Link href={s.href} className={`service-row ${styles.row}`}><span className={`service-number ${styles.number}`}>0{i+1}</span><div><h3>{s.title}</h3><small>{s.detail}</small></div><p>{s.description}</p><ArrowUpRight size={28} className={styles.arrow} aria-hidden="true" /></Link></Reveal>)}</div>
  </div></section>;
}
