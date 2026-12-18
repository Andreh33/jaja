import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import Link from 'next/link';
import { ArrowUpRight } from 'lucide-react';
import Logo from '@/components/layout/Logo';
import SessionSync from './_components/SessionSync';
import css from './classroom.module.css';

export const metadata: Metadata = {
  title: 'Formación comercial',
  description:
    'Seis clases para descubrir necesidades, preparar demostraciones y cerrar una propuesta con el equipo de Latech.',
  robots: { index: false, follow: false },
};
export const dynamic = 'force-dynamic';

export default function CursosLayout({ children }: { children: ReactNode }) {
  return (
    <main id="main-content" tabIndex={-1} className={css.academy}>
      <SessionSync />
      <header className={css.masthead}>
        <Link href="/cursos" aria-label="Latech · Formación">
          <Logo size="sm" />
        </Link>
        <Link href="/cursos" className={css.brand}>
          Formación comercial
        </Link>
        <Link href="/">
          Volver a la web <ArrowUpRight size={16} />
        </Link>
      </header>
      <div className={css.container}>{children}</div>
    </main>
  );
}
