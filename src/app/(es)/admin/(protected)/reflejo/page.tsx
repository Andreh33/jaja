import Link from 'next/link';
import { redirect } from 'next/navigation';
import { ArrowLeft, AudioLines, CircleAlert, Globe2, LockKeyhole, MapPin, Users, Gamepad2, MousePointer2, Play } from 'lucide-react';
import { auth } from '@/lib/auth';
import type { Report } from '@/lib/reflejo-red/visitas-db';
import { RefreshVisits, VisitDetail, VisitList } from './controls';

export const dynamic = 'force-dynamic';

const number = new Intl.NumberFormat('es-ES');
const countries = new Intl.DisplayNames(['es'], { type: 'region', fallback: 'none' });
const shortDay = new Intl.DateTimeFormat('es-ES', { timeZone: 'UTC', day: 'numeric', month: 'short' });
const stamp = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', day: '2-digit', month: 'short', hour: '2-digit', minute: '2-digit' });
const clock = new Intl.DateTimeFormat('es-ES', { timeZone: 'Europe/Madrid', timeStyle: 'medium' });
const modes = { solo: 'Individual', sala: 'Sala', guerra: 'Guerra' };
const states = {
  portada: ['En portada', 'text-sky-200 bg-sky-400/10'],
  jugando: ['Jugando', 'text-emerald-200 bg-emerald-400/10'],
  pausa: ['En pausa', 'text-amber-200 bg-amber-400/10'],
  fuera: ['Sin conexión', 'text-slate-300 bg-white/5'],
};
function country(code: string | null) {
  return code && /^[A-Z]{2}$/.test(code) ? countries.of(code) : undefined;
}

function Overview({ report }: { report: Report }) {
  const values = [
    { label: 'En línea', value: report.online, icon: Users, tone: 'text-emerald-300', hint: 'Con señal en los últimos 90 s' },
    { label: 'Jugando ahora', value: report.playing, icon: Gamepad2, tone: 'text-sky-300', hint: 'Sin contar portada ni pausa' },
    { label: 'Visitas · 24 h', value: report.visits24, icon: MousePointer2, tone: 'text-sky-300', hint: 'Aperturas de Reflejo' },
    { label: 'Con partida · 24 h', value: report.players24, icon: Play, tone: 'text-violet-300', hint: 'Visitas en las que se jugó' },
  ];
  const peak = Math.max(1, ...report.byDay.map((d) => d.visits));
  const top = Math.max(1, ...report.countries.map((x) => x.visits));
  return (
    <>
      <dl className="grid grid-cols-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.035] xl:grid-cols-4">
        {values.map(({ label, value, icon: Icon, tone, hint }) => (
          <div key={label} className="border-white/10 p-4 even:border-l max-xl:nth-[n+3]:border-t sm:p-5 xl:not-first:border-l">
            <dt className="flex items-center gap-2 text-xs font-medium text-slate-200 sm:text-sm">
              <Icon size={16} aria-hidden="true" className={tone} />{label}
            </dt>
            <dd className="mt-2 font-display text-3xl font-semibold tracking-tight text-white tabular-nums sm:text-4xl">{number.format(value)}</dd>
            <dd className="mt-2 text-xs leading-5 text-slate-400">{hint}</dd>
          </div>
        ))}
      </dl>
      <div className="grid gap-4 xl:grid-cols-[1.65fr_1fr]">
        <section className="min-w-0 rounded-2xl border border-white/10 bg-slate-950/45 p-4 sm:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="font-display text-lg font-bold text-white">Actividad diaria</h2>
            <p className="text-sm text-slate-300"><strong className="text-white">{number.format(report.visits7)}</strong> visitas en 7 días</p>
          </div>
          <div className="mt-3 flex flex-wrap gap-4 text-xs text-slate-300">
            <span className="flex items-center gap-2"><span className="size-2 rounded-sm bg-sky-400" />Visitas</span>
            <span className="flex items-center gap-2"><span className="size-2 rounded-sm bg-violet-400" />Con partida</span>
          </div>
          <ol className="mt-5 grid grid-cols-7 border-white/15 text-center">
            {report.byDay.map(({ day, visits, players }) => (
              <li key={day} className="min-w-0 text-[11px] leading-5 tabular-nums sm:text-xs">
                <span className="block break-words text-sky-200">{number.format(visits)}<span className="sr-only"> visitas</span></span>
                <span className="block break-words text-violet-200">{number.format(players)}<span className="sr-only"> con partida</span></span>
                <div aria-hidden="true" className="mb-2 mt-2 flex h-24 items-end justify-center gap-0.5 border-y border-white/10 bg-[linear-gradient(to_bottom,transparent_49%,rgb(255_255_255/0.055)_50%,transparent_51%)]">
                  <div className="w-[28%] max-w-5 rounded-t-sm bg-sky-400" style={{ height: visits * 100 / peak + '%' }} />
                  <div className="w-[28%] max-w-5 rounded-t-sm bg-violet-400" style={{ height: players * 100 / peak + '%' }} />
                </div>
                <time dateTime={day} className="text-slate-300">{shortDay.format(new Date(day))}</time>
              </li>
            ))}
          </ol>
          <p className="mt-4 text-xs leading-5 text-slate-400">Días naturales en UTC. El último día sigue abierto.</p>
        </section>
        <section className="rounded-2xl border border-white/10 bg-slate-950/45 p-4 sm:p-6">
          <h2 className="flex items-center gap-2 font-display text-lg font-bold text-white">
            <Globe2 size={18} aria-hidden="true" className="text-sky-300" /> Visitas por país
          </h2>
          <p className="mt-1 text-xs text-slate-400">Hasta seis ubicaciones · 7 días naturales en UTC</p>
          <ol className="mt-4 space-y-3">
            {report.countries.map(({ country: code, visits }) => (
              <li key={code} className="grid grid-cols-[minmax(0,1.3fr)_minmax(20px,1fr)_auto] items-center gap-3 text-sm text-slate-200">
                <span>{country(code) ?? 'Sin identificar'}</span>
                <div aria-hidden="true" className="h-1.5 rounded-full bg-white/10">
                  <div className="h-full rounded-full bg-sky-300" style={{ width: visits * 100 / top + '%' }} />
                </div>
                <span className="min-w-7 text-right font-medium text-white tabular-nums">{number.format(visits)}</span>
              </li>
            ))}
          </ol>
          {!report.countries.length && <p className="text-sm text-slate-400">Sin datos de procedencia.</p>}
        </section>
      </div>
    </>
  );
}

function Recent({ rows, now }: Pick<Report, 'rows' | 'now'>) {
  const active = (row: Report['rows'][number]) => row.status !== 'fuera' && now - row.seen < 90_000;
  const expirations = rows.filter(row => active(row) && (row.city || row.name)).map(row => row.seen + 90_000);
  const grid = 'xl:grid xl:grid-cols-[1.15fr_.85fr_1.15fr_.85fr_1fr_1fr] xl:items-center xl:gap-4';
  if (!rows.length) return (
    <p className="rounded-2xl border border-white/10 p-6 text-sm text-slate-300">Todavía no hay sesiones registradas.</p>
  );
  return (
    <VisitList count={rows.length} live={rows.filter(active).length} issued={now} expirations={expirations}>
      <div aria-hidden="true" className={'hidden border-t border-white/10 bg-white/5 px-5 py-3 text-xs text-slate-300 ' + grid}>
        <span>Visitante</span><span>Estado</span><span>Ubicación aprox.</span><span>Modo y dispositivo</span><span>Entrada</span><span>Última señal</span>
      </div>
      <ul>
        {rows.map((row, i) => {
          const live = active(row);
          const [state, style] = states[live ? row.status : 'fuera'];
          const region = country(row.country);
          const location = region || 'Sin ubicación';
          const until = row.seen + 90_000;
          return (
            <li key={row.tag + '-' + row.started + '-' + i} data-away={!live || undefined}
              className={'grid grid-cols-2 gap-3 border-t border-white/10 px-5 py-4 text-sm text-slate-300 hover:bg-white/[0.025] ' + grid}>
              <div className="min-w-0">
                <strong className="block break-words font-semibold text-white"><bdi>{live && row.name
                  ? <VisitDetail until={until} value={row.name} fallback="Anónimo" /> : 'Anónimo'}</bdi></strong>
                <span className="font-mono text-xs text-slate-400">#{row.tag}</span>
              </div>
              <div className="text-right xl:text-left">
                <span className={'inline-block rounded-full px-2.5 py-1 text-xs font-medium ' + style}>{state}</span>
              </div>
              <div className="flex min-w-0 items-center gap-1.5"><MapPin size={14} aria-hidden="true" className="shrink-0 text-slate-400" />
                <bdi className="break-words">{live && row.city
                  ? <VisitDetail until={until} value={[row.city,region].filter(Boolean).join(', ')} fallback={location} />
                  : location}</bdi></div>
              <div>{row.played || row.status === 'jugando' ? modes[row.mode] : 'Sin partida'}
                <span className="block text-xs text-slate-400">{row.device}</span></div>
              {[row.started, row.seen].map((date, index) => (
                <div key={index}><span className="block text-xs text-slate-400 xl:sr-only">{index ? 'Última señal' : 'Entrada'}</span>
                  <time className="tabular-nums" dateTime={new Date(date).toISOString()}>{stamp.format(date)}</time></div>
              ))}
            </li>
          );
        })}
      </ul>
      <p className="border-t border-white/10 p-5 text-xs leading-5 text-slate-400">Hasta 100 sesiones recientes, con las activas primero. Horas de Madrid.</p>
    </VisitList>
  );
}

export default async function ReflejoAdminPage() {
  const session = await auth();
  if (session?.user?.role !== 'ADMIN') redirect('/admin/login');

  let report: Report | null = null;
  try {
    const { getVisits } = await import('@/lib/reflejo-red/visitas-db');
    report = await getVisits();
  } catch {
    // A missing log or a transient error must never look like zero visits.
  }

  return (
    <div className="mx-auto max-w-[1480px] space-y-5 px-4 py-8 sm:px-7 lg:px-10 lg:py-12">
      <Link href="/admin" className="inline-flex items-center gap-1.5 text-sm text-sky-300 hover:text-sky-100">
        <ArrowLeft size={15} aria-hidden="true" /> Volver al CRM
      </Link>
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[.16em] text-sky-300">Reflejo de Distrito</p>
          <h1 className="mt-2 font-display text-3xl font-extrabold tracking-tight text-white lg:text-4xl">Jugadores y visitas</h1>
          <p className="mt-2 text-sm leading-6 text-slate-300">Cada apertura cuenta como una visita. Una persona puede generar varias.</p>
        </div>
        <div className="flex flex-wrap items-center gap-4">
          <Link href="/admin/reflejo/voces" className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/15 px-4 text-sm font-medium text-white hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-300">
            <AudioLines size={17} aria-hidden="true" /> Tomas de voz
          </Link>
          <div className="text-xs leading-5 text-slate-400">
            {report && <p role="status" className="text-slate-200">Actualizado a las {clock.format(report.now)}</p>}
            <span>Se actualiza cada 30 s</span>
          </div>
          <RefreshVisits />
        </div>
      </header>
      {report ? (
        <>
          <Overview report={report} />
          <div className="flex items-start gap-2 text-xs leading-5 text-slate-300">
            <LockKeyhole size={15} className="mt-0.5 shrink-0 text-slate-400" aria-hidden="true" />
            <p>La ubicación es aproximada. El nombre y la ciudad solo aparecen en sesiones activas que hayan autorizado compartirlos.</p>
          </div>
          <Recent rows={report.rows} now={report.now} />
        </>
      ) : (
        <p role="alert" className="flex gap-3 rounded-xl border border-amber-300/25 bg-amber-400/5 p-5 text-sm leading-6 text-amber-100">
          <CircleAlert size={18} className="mt-0.5 shrink-0" aria-hidden="true" />
          El registro de visitas no está disponible. Se volverá a intentar automáticamente en 30 segundos.
        </p>
      )}
    </div>
  );
}
