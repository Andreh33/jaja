import type { Metadata } from 'next';
import Link from 'next/link';
import GhostSignal from '@/components/home/playground/GhostSignal';
import styles from './page.module.css';

export const metadata: Metadata = {
  title: 'Canal fantasma · P404',
  description: 'Sintoniza tres señales, reconstruye la transmisión y guarda tu huella. Un reto electrónico diferente cada día.',
  alternates: { canonical: '/lab/senal' },
};

export default function SignalPage() {
  return <main id="main-content" className={styles.main}>
    <div className={styles.console}>
      <section>
        <Link href="/lab">← Laboratorio</Link>
        <h1>Canal <br />fantasma<span>.</span></h1>
        <p>Alguien dejó un mensaje para ti. Reúne las tres señales antes de que cambie la emisión.</p>
        <p>Gira cada dial hasta que las dos ondas coincidan al <b>92 %</b>. Captura la señal y sigue la pista.</p>
        <small>Una transmisión nueva cada día a las 00:00 UTC</small>
      </section>
      <GhostSignal />
    </div>
  </main>;
}
