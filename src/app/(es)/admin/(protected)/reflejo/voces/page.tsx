import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, LockKeyhole } from 'lucide-react';
import { auth } from '@/lib/auth';
import Inbox from './Inbox';

export const dynamic = 'force-dynamic';

export default async function VoiceAdminPage() {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') redirect('/admin/login');

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 px-4 py-8 sm:px-7 lg:px-10 lg:py-12">
      <Link href="/admin/reflejo" className="inline-flex items-center gap-1.5 text-sm text-sky-300 hover:text-sky-100">
        <ArrowLeft size={15} aria-hidden="true" /> Jugadores y visitas
      </Link>
      <header>
        <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[.16em] text-sky-300">
          <LockKeyhole size={14} aria-hidden="true" /> Reflejo · Bandeja privada
        </p>
        <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">Tomas de voz</h1>
        <p className="mt-2 text-sm leading-6 text-slate-300">
          Escucha las grabaciones de la <Link href="/distrito/reflejo/voces" className="text-sky-300 underline underline-offset-4">cabina</Link> y elige cuáles descargar. Ninguna se publica automáticamente en el juego.
        </p>
      </header>
      <Inbox />
    </div>
  );
}
