import ProjectInquiryForm from '@/components/shared/ProjectInquiryForm';
import Link from 'next/link';
import { Reveal } from '../effects/Reveal';

export default function PricingBand() {
  return <section id="tu-proyecto" className="site-container pb-20" aria-labelledby="project-heading"><Reveal className="project-statement">
    <div><p className="eyebrow">TODO EMPIEZA CON UNA IDEA</p><h2 id="project-heading">Tu próximo proyecto.<br /><span>Hablemos de él.</span></h2><p>Cuéntanos qué tendría que poder hacer tu cliente al entrar en tu web. Hablarás con el equipo de Latech.</p><p className="project-contact-note"><Link className="text-button" href="/propuesta">Calcular un presupuesto ↗</Link></p></div>
    <ProjectInquiryForm />
  </Reveal></section>;
}
