import type { Metadata } from 'next';
import Link from 'next/link';
import Abyss from './Abyss';
import styles from './eco.module.css';

export const metadata: Metadata = {
  title:'El fantasma de ayer · Juego cooperativo',
  description:'Sigue la huella de otra persona en un océano de luz. Completa seis pasos y deja tu propio recorrido para alguien que llegará después.',
  alternates:{ canonical:'/lab/eco' },
};

export default function EchoPage() {
  return <main className={styles.main} id="main-content">
    <article>
      <Link href="/lab">← Laboratorio</Link>
      <h1>El fantasma <br/>de ayer<span>.</span></h1>
      <p>Dos personas. Dos momentos distintos. Una coreografía bajo el agua.</p>
    </article>
    <Abyss />
  </main>;
}
