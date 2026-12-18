import type { Metadata } from 'next';
import District from '@/components/district/District';
import { shops } from '@/components/district/street';
import css from '@/components/district/District.module.css';

export const metadata: Metadata = {
  title: 'Distrito Latech · Proyectos en una calle 3D',
  description:
    'Entra en una calle virtual, visita los escaparates de nuestros proyectos web y descubre cómo funcionan las tiendas, catálogos y servicios de Latech.',
  alternates: { canonical: '/distrito' },
  openGraph: {
    title: 'Distrito Latech · Una calle para descubrir nuestros proyectos',
    description: 'Explora los escaparates de esta maqueta 3D, cambia la luz y descubre cada web.',
    url: '/distrito',
    images: ['/district/autos-rs-montijo.webp'],
  },
};

export default function DistrictPage() {
  return (
    <main id="main-content" tabIndex={-1}>
      <District />
      <noscript>
        <nav className={css.archive} aria-label="Proyectos de la calle">
          <h2>Proyectos del Distrito Latech</h2>
          <p>La calle en 3D necesita JavaScript. Puedes visitar los {shops.length} proyectos desde aquí.</p>
          <ul>
            {shops.map((p) => (
              <li key={p.id}>
                <a href={'/proyectos/' + p.id}>
                  <strong>{p.name} ↗</strong>
                  {p.pitch}
                </a>
              </li>
            ))}
          </ul>
        </nav>
      </noscript>
    </main>
  );
}
