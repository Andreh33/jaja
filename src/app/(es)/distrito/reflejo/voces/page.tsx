import type { Metadata, Viewport } from 'next';
import Booth from './Booth';

export const viewport: Viewport = { themeColor: '#0c292e', viewportFit: 'cover' };
export const metadata: Metadata = {
  title: 'Cabina de voces · Reflejo',
  description: 'Elige una frase y pon voz a los vecinos de Montijo y Puebla de la Calzada.',
  robots: { index: false, follow: false },
  openGraph: {
    title: 'Cabina de voces · Reflejo',
    description: 'Graba tus frases para los vecinos del juego.',
    url: '/distrito/reflejo/voces',
  },
};

export default function VoicesPage() {
  return <Booth />;
}
