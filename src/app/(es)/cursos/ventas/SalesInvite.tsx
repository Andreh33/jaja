import Link from 'next/link';
import { ArrowUpRight, AudioLines, Headphones } from 'lucide-react';
import { byLesson } from '@/lib/ventas/routing';
import s from './invite.module.css';

export function SalesInvite({ lesson }: { lesson?: number }) {
  if (lesson !== undefined) {
    const { href, title } = byLesson(lesson);
    return (
      <Link className={s.lesson} href={href} prefetch={false}>
        <AudioLines size={20} />
        <span>
          <small>Del aula a la calle</small>
          {title}
        </span>
        <ArrowUpRight size={19} />
      </Link>
    );
  }
  return (
    <aside className={s.promo}>
      <div>
        <p>
          <Headphones size={17} /> Taller de ventas
        </p>
        <h2>«Me lo hacen por la mitad».</h2>
        <p>
          Escucha al cliente y ensaya tu respuesta. Practica una visita o prueba una venta en el mostrador
          sin tocar la caja real.
        </p>
      </div>
      <div>
        <Link href="/cursos/ventas" prefetch={false}>
          Entrar al taller <ArrowUpRight size={18} />
        </Link>
        <Link href="/cursos/ventas?via=dudas&buscar=mitad" prefetch={false}>
          Resolver esta objeción
        </Link>
      </div>
    </aside>
  );
}
