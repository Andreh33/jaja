'use client';

import { useMemo, useState } from 'react';
import Link from 'next/link';
import { Users, CheckCircle2, Percent, BarChart3, Download, ChevronRight } from 'lucide-react';

import { csvReport, type summary, type AttemptRow, type ModuleAnalysis } from '@/lib/curso-analytics';

type Kpis = ReturnType<typeof summary>;
const percentage = (value: number | null) => (value === null ? '—' : value + '%');
type Tab = 'intentos' | 'analisis';
type SortKey = 'date' | 'name' | 'score';

function fmtDate(ms: number | null): string {
  if (!ms) return '—';
  return new Intl.DateTimeFormat('es-ES', {
    timeZone: 'Europe/Madrid',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(ms));
}

function rateColor(rate: number | null): string {
  if (rate === null) return '#6b7280';
  if (rate >= 70) return '#10B981';
  if (rate >= 40) return '#F59E0B';
  return '#EF4444';
}

export default function NotasClient({
  attempts,
  analysis,
  kpis,
  current,
}: {
  current: boolean;
  attempts: AttemptRow[];
  analysis: ModuleAnalysis[];
  kpis: Kpis;
}) {
  const [tab, setTab] = useState<Tab>('intentos');

  return (
    <div className="mt-8">
      {/* KPIs */}
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        <Kpi icon={<Users size={18} />} value={kpis.total} label="Entregas" color="#9DD2EC" />
        <Kpi icon={<CheckCircle2 size={18} />} value={kpis.passed} label="Aprobados" color="#10B981" />
        <Kpi
          icon={<Percent size={18} />}
          value={percentage(kpis.passRate)}
          label="Tasa de aprobado"
          color="#FEB8A4"
        />
        <Kpi
          icon={<BarChart3 size={18} />}
          value={percentage(kpis.testRate)}
          label="Media del test"
          color="#93DCD2"
        />
      </div>

      {current && <Practice kpis={kpis} />}
      {/* Tabs */}
      <div className="mt-8 flex gap-2 border-b border-white/10">
        <TabButton active={tab === 'intentos'} onClick={() => setTab('intentos')}>
          Intentos
        </TabButton>
        <TabButton active={tab === 'analisis'} onClick={() => setTab('analisis')}>
          Análisis por pregunta
        </TabButton>
      </div>

      <div className="mt-6">
        {tab === 'intentos' ? (
          <Intentos attempts={attempts} current={current} />
        ) : (
          <Analisis analysis={analysis} />
        )}
      </div>
    </div>
  );
}

function Practice({ kpis }: { kpis: Kpis }) {
  return (
    <section className="mt-5 grid gap-6 rounded-2xl border border-white/10 p-5 lg:grid-cols-[minmax(210px,1fr)_2fr]">
      <div>
        <h2 className="font-display text-xl text-white">Caso práctico</h2>
        <p className="mt-1 text-sm leading-6 text-white/70">
          Aprobación con 17 de 24 preguntas, 8 de 10 puntos en la conversación y ningún error crítico.
        </p>
        {kpis.practical > 0 && (
          <div className="mt-4 text-sm">
            <p className="text-cyan-100">
              {kpis.practicalPassed} de {kpis.practical} casos superados
            </p>
            <p className="text-white/75">
              {kpis.critical} {kpis.critical === 1 ? 'caso con error crítico' : 'casos con error crítico'}
            </p>
          </div>
        )}
      </div>
      <div>
        <h3 className="mb-3 text-xs uppercase tracking-wider text-white/60">
          Puntos obtenidos sobre el máximo de cada decisión
        </h3>
        {kpis.skills.map((row) => (
          <div
            key={row.label}
            className="grid grid-cols-[7rem_1fr_2.75rem] items-center gap-2 py-1 text-xs text-white/80"
          >
            <span>{row.label}</span>
            <span className="block h-1.5 overflow-hidden rounded-full bg-white/10">
              <span
                className="block h-full rounded-full bg-cyan-100 transition-all"
                style={{ width: percentage(row.rate ?? 0) }}
              />
            </span>
            <span className="text-right tabular-nums">{percentage(row.rate)}</span>
          </div>
        ))}
        {!kpis.practical && (
          <p className="mt-4 text-sm text-white/60">Los primeros resultados aparecerán aquí.</p>
        )}
      </div>
    </section>
  );
}

function Kpi({
  icon,
  value,
  label,
  color,
}: {
  icon: React.ReactNode;
  value: React.ReactNode;
  label: string;
  color: string;
}) {
  return (
    <div className="rounded-2xl border border-white/10 bg-white/[0.02] p-3 sm:p-5">
      <div
        className="mb-2 inline-flex h-8 w-8 items-center justify-center rounded-lg sm:mb-3 sm:h-10 sm:w-10"
        style={{ background: `${color}1A`, border: `1px solid ${color}40`, color }}
      >
        {icon}
      </div>
      <div className="font-display text-3xl text-white">{value}</div>
      <div className="mt-1 text-xs uppercase tracking-wide text-white/70">{label}</div>
    </div>
  );
}

function TabButton({
  active,
  onClick,
  children,
}: {
  active: boolean;
  onClick: () => void;
  children: React.ReactNode;
}) {
  return (
    <button
      onClick={onClick}
      aria-pressed={active}
      className={[
        'relative px-4 py-2.5 text-sm font-medium transition-colors',
        active ? 'text-white' : 'text-white/50 hover:text-white/80',
      ].join(' ')}
    >
      {children}
      {active && (
        <span
          className="absolute inset-x-0 -bottom-px h-0.5 rounded-full"
          style={{ background: 'var(--grad-signature)' }}
        />
      )}
    </button>
  );
}

function Intentos({ attempts, current }: { attempts: AttemptRow[]; current: boolean }) {
  const [query, setQuery] = useState('');
  const [status, setStatus] = useState('all');
  const [limit, setLimit] = useState(25);
  const [sort, setSort] = useState<SortKey>('date');

  const sorted = useMemo(() => {
    const q = query.trim().toLocaleLowerCase('es-ES');
    const a = attempts.filter((row) => {
      if (status === 'passed' && !row.passed) return false;
      if (status === 'failed' && (row.passed || row.finishedAt === null)) return false;
      if (status === 'critical' && !row.risk) return false;
      if (!q) return true;
      return (
        [row.name, row.phone, row.company, row.certificate].some((value) =>
          value?.toLocaleLowerCase('es-ES').includes(q),
        ) ||
        (/^\+?[\d\s-]+$/.test(q) &&
          q.replace(/\D/g, '').length > 0 &&
          row.phone?.includes(q.replace(/\D/g, '')))
      );
    });
    if (sort === 'date') a.sort((x, y) => (y.finishedAt ?? 0) - (x.finishedAt ?? 0));
    if (sort === 'name') a.sort((x, y) => (x.name ?? '').localeCompare(y.name ?? ''));
    if (sort === 'score') a.sort((x, y) => pct(y) - pct(x));
    return a;
  }, [attempts, sort, query, status]);

  const downloadCsv = () => {
    const csv = csvReport(sorted, current);
    const blob = new Blob(['﻿' + csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = current ? 'examenes-latech-2026-12.csv' : 'examenes-latech-anteriores.csv';
    link.click();
    URL.revokeObjectURL(url);
  };

  if (attempts.length === 0) {
    return <Empty>Aún no hay intentos de examen registrados.</Empty>;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-end gap-3">
        <label className="grid min-w-0 basis-full gap-2 text-sm text-white/75 sm:flex-1">
          {current ? 'Nombre, teléfono, empresa o referencia' : 'Nombre o teléfono'}
          <input
            type="search"
            className="w-full rounded-lg border border-white/20 bg-black/25 px-3 py-2 text-base text-white"
            value={query}
            onChange={(event) => {
              setQuery(event.currentTarget.value);
              setLimit(25);
            }}
            placeholder="Buscar entrega"
          />
        </label>
        <select
          className="max-w-full rounded-lg border border-white/20 bg-slate-950 px-3 py-2 text-base text-white"
          value={status}
          aria-label="Filtrar por resultado"
          onChange={(event) => {
            setStatus(event.currentTarget.value);
            setLimit(25);
          }}
        >
          <option value="all">Todos</option>
          <option value="passed">Aprobados</option>
          <option value="failed">No superados</option>
          {current && <option value="critical">Con error crítico</option>}
        </select>
      </div>
      <p className="mb-4 text-sm text-white/65" role="status">
        {sorted.length} de {attempts.length} intentos. El filtro afecta a la lista y al CSV.
      </p>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-2 text-xs text-white/70">
          Ordenar por
          {(['date', 'score', 'name'] as SortKey[]).map((k) => (
            <button
              key={k}
              onClick={() => setSort(k)}
              className={[
                'rounded-full px-3 py-1 transition-colors',
                sort === k ? 'bg-white/10 text-white' : 'text-white/50 hover:text-white',
              ].join(' ')}
            >
              {k === 'date' ? 'Fecha' : k === 'score' ? 'Nota' : 'Nombre'}
            </button>
          ))}
        </div>
        <button
          onClick={downloadCsv}
          disabled={!sorted.length}
          className="inline-flex items-center gap-2 rounded-full border border-white/15 px-4 py-2 text-xs font-medium text-white/85 transition-colors hover:border-white/35"
        >
          <Download size={14} /> Exportar CSV
        </button>
      </div>

      {/* Tabla (desktop) / tarjetas (móvil) */}
      <div className="overflow-hidden rounded-2xl border border-white/10">
        <div className="hidden grid-cols-[1.4fr_1fr_1.2fr_0.8fr_0.9fr_2.2rem] gap-2 border-b border-white/10 bg-white/[0.03] px-4 py-3 text-[11px] font-semibold uppercase tracking-wider text-white/40 md:grid">
          <span>Comercial</span>
          <span>Teléfono</span>
          <span>Fecha</span>
          <span>{current ? 'Test y caso' : 'Nota'}</span>
          <span>Resultado</span>
          <span />
        </div>
        {sorted.length === 0 && <Empty>Ningún intento coincide con la búsqueda.</Empty>}
        {sorted.slice(0, limit).map((a) => (
          <Link
            key={a.id}
            prefetch={false}
            href={`/admin/notas/${a.id}`}
            className="flex flex-col gap-1 border-b border-white/5 px-4 py-3 transition-colors last:border-0 hover:bg-white/[0.03] md:grid md:grid-cols-[1.4fr_1fr_1.2fr_0.8fr_0.9fr_2.2rem] md:items-center md:gap-2"
          >
            <span className="min-w-0 break-words font-medium text-white">
              {a.name || '—'}
              {a.company && <span className="block text-xs font-normal text-white/65">{a.company}</span>}
            </span>
            <span className="break-all text-sm text-white/70">{a.phone || '—'}</span>
            <span className="text-sm text-white/60">{fmtDate(a.finishedAt)}</span>
            <span className="text-sm font-semibold text-white">
              {a.finishedAt ? a.score + '/' + a.total + ' · ' + pct(a) + '%' : '—'}
              {a.practice !== null && (
                <span
                  className={'block text-xs ' + (a.practicePassed ? 'text-emerald-200' : 'text-orange-200')}
                >
                  Caso {a.practice}/10
                </span>
              )}
            </span>
            <span>
              <span
                className="inline-block rounded-full px-2.5 py-0.5 text-[11px] font-semibold"
                style={
                  a.passed
                    ? {
                        background: 'rgba(16,185,129,0.15)',
                        color: '#10B981',
                        border: '1px solid rgba(16,185,129,0.3)',
                      }
                    : {
                        background: 'rgba(239,68,68,0.12)',
                        color: '#F87171',
                        border: '1px solid rgba(239,68,68,0.3)',
                      }
                }
              >
                {!a.finishedAt ? 'Pendiente' : a.passed ? 'Aprobado' : 'No superado'}
              </span>
              {a.risk && <small className="mt-1 block text-rose-200">Error crítico</small>}
            </span>
            <ChevronRight size={16} className="hidden justify-self-end text-white/30 md:block" />
          </Link>
        ))}
      </div>
      {sorted.length > limit && (
        <button
          type="button"
          onClick={() => setLimit((n) => n + 25)}
          className="mt-4 rounded-full border border-white/25 px-5 py-2 text-sm text-white/85"
        >
          Mostrar {Math.min(25, sorted.length - limit)} más
        </button>
      )}
    </div>
  );
}

function Analisis({ analysis }: { analysis: ModuleAnalysis[] }) {
  const anyData = analysis.some((m) => m.questions.some((q) => q.answered > 0));
  if (!anyData) {
    return (
      <Empty>
        Aún no hay respuestas registradas. El análisis aparecerá cuando los comerciales hagan el examen.
      </Empty>
    );
  }

  return (
    <div className="space-y-8">
      {analysis.map((m) => {
        // Dentro del módulo, las más falladas primero (las que tienen datos).
        const qs = [...m.questions].sort((a, b) => {
          if (a.correctRate === b.correctRate) return a.order - b.order;
          if (a.correctRate === null) return 1;
          if (b.correctRate === null) return -1;
          return a.correctRate - b.correctRate;
        });
        return (
          <div key={m.moduleId}>
            <h3 className="text-sm font-bold uppercase tracking-wider text-white/60">
              Módulo {m.order + 1} · {m.title} · {m.questions.filter((q) => q.answered > 0).length}/
              {m.questions.length} con datos
            </h3>
            <div className="mt-3 space-y-2">
              {qs.map((q) => (
                <div key={q.id} className="rounded-xl border border-white/10 bg-white/[0.02] p-4">
                  <div className="flex items-start justify-between gap-3">
                    <p className="text-sm text-white/85">{q.prompt}</p>
                    <span
                      className="shrink-0 text-sm font-bold tabular-nums"
                      style={{ color: rateColor(q.correctRate) }}
                    >
                      {q.correctRate === null ? '—' : `${q.correctRate}%`}
                    </span>
                  </div>
                  <div className="mt-2 flex items-center gap-3">
                    <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-white/10">
                      <div
                        className="h-full rounded-full transition-all"
                        style={{ width: `${q.correctRate ?? 0}%`, background: rateColor(q.correctRate) }}
                      />
                    </div>
                    <span className="shrink-0 text-[11px] text-white/60">
                      {q.answered === 0 ? 'Sin datos' : `${q.correct}/${q.answered} aciertos`}
                    </span>
                  </div>
                </div>
              ))}
            </div>
          </div>
        );
      })}
    </div>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-dashed border-white/15 bg-white/[0.02] px-6 py-16 text-center text-sm text-white/60">
      {children}
    </div>
  );
}

function pct(a: AttemptRow): number {
  return a.total ? Math.round(((a.score ?? 0) / a.total) * 100) : 0;
}
