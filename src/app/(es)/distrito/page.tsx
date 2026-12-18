import type { Metadata } from 'next';
import District from '@/components/district/District';
import { shops } from '@/components/district/street';

export const metadata: Metadata = {
  title: 'Distrito Latech · Proyectos en una calle 3D',
  description: 'Entra en una calle virtual, visita los escaparates de nuestros proyectos web y descubre cómo funcionan las tiendas, catálogos y servicios de Latech.',
  alternates: { canonical: '/distrito' },
  openGraph: {
    title: 'Distrito Latech · Una calle para descubrir nuestros proyectos',
    description: 'Explora los escaparates de esta maqueta 3D, cambia la luz y descubre cada web.',
    url: '/distrito',
    images: ['/district/autos-rs-montijo.webp'],
  },
};

export default function DistrictPage() {
  return <main id="main-content" tabIndex={-1}>
    <District/>
    <noscript>
      <nav aria-label="Proyectos de la calle">
        <h2>Proyectos del Distrito Latech</h2>
        <ul>{shops.map(p=><li key={p.id}><a href={'/proyectos/'+p.id}>{p.name}</a> · {p.pitch}</li>)}</ul>
      </nav>
    </noscript>
  </main>;
}
