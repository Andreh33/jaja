'use client';

import { createContext, useCallback, useContext, useEffect, useMemo, useState, useSyncExternalStore, useTransition, type ReactNode } from 'react';
import { useRouter } from 'next/navigation';
import { RefreshCw } from 'lucide-react';
import { visitVisibility } from './visibility';

export function RefreshVisits() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const refresh = useCallback(() => start(() => router.refresh()), [router]);

  useEffect(() => {
    if (pending) return;
    const whenVisible = () => {
      if (document.visibilityState === 'visible') refresh();
    };
    const restored = (event: PageTransitionEvent) => {
      if (event.persisted) whenVisible();
    };
    const timer = window.setInterval(whenVisible, 30_000);
    document.addEventListener('visibilitychange', whenVisible);
    window.addEventListener('pageshow', restored);
    return () => {
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', whenVisible);
      window.removeEventListener('pageshow', restored);
    };
  }, [pending, refresh]);

  return (
    <button type="button" disabled={pending} onClick={refresh} aria-busy={pending}
      className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-sky-300/30 bg-sky-300/10 px-4 text-sm font-medium text-sky-100 hover:bg-sky-300/20 focus-visible:outline-2 focus-visible:outline-sky-300 disabled:opacity-60">
      <RefreshCw size={16} aria-hidden="true" className={pending ? 'animate-spin' : ''} />
      {pending ? 'Actualizando…' : 'Actualizar'}
    </button>
  );
}

const SnapshotTime = createContext(Infinity);
const concealed = () => Infinity;

export function VisitDetail({ until, value, fallback }: { until: number; value: string; fallback: string }) {
  return useContext(SnapshotTime) < until ? value : fallback;
}

export function VisitList({ children, count, live, issued, expirations }: {
  children: ReactNode; count: number; live: number; issued: number; expirations: number[];
}) {
  const [onlyActive, setOnlyActive] = useState(false);
  const clock = useMemo(() => visitVisibility(issued,expirations),[issued,expirations]);
  const now = useSyncExternalStore(clock.subscribe,clock.snapshot,concealed);
  return (
    <section className="overflow-hidden rounded-2xl border border-white/10 bg-slate-950/45">
      <div className="flex flex-wrap items-center justify-between gap-4 p-5">
        <h2 className="font-display text-lg font-bold text-white">Sesiones recientes</h2>
        <div className="inline-flex rounded-xl border border-white/10 bg-black/20 p-1" role="group" aria-label="Filtrar las sesiones mostradas">
          {[false, true].map((active) => (
            <button type="button" key={String(active)} aria-pressed={onlyActive === active}
              onClick={() => setOnlyActive(active)}
              className="min-h-9 rounded-lg px-3 text-xs font-medium text-white/65 hover:text-white focus-visible:outline-2 focus-visible:outline-sky-300 aria-pressed:bg-sky-400/20 aria-pressed:text-sky-100">
              {active ? 'En línea' : 'Todas'} · {active ? live : count}
            </button>
          ))}
        </div>
      </div>
      {onlyActive && !live ? (
        <p role="status" className="border-t border-white/10 p-6 text-sm text-white/65">No hay sesiones en línea ahora mismo.</p>
      ) : <SnapshotTime.Provider value={now}>
        <div className={onlyActive ? '[&_[data-away]]:hidden' : ''}>{children}</div>
      </SnapshotTime.Provider>}
    </section>
  );
}
