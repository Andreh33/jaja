'use client';

import { useEffect, useRef, useState } from 'react';
import { Download, FileArchive, Play, RefreshCw, Trash2, X } from 'lucide-react';
import { voiceLines } from '@/components/reflejo/voice-lines';
import { download, endpoint, nameRecordings, request, type Recording } from './archive';

const lines = new Map(voiceLines.map(line => [line.id, line.text]));
const date = new Intl.DateTimeFormat('es-ES', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Madrid' });
const button = 'inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-xl border border-white/10 px-3 text-sm font-medium hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-sky-300 disabled:opacity-50';
const page = 50;

export default function Inbox() {
  const [rows, setRows] = useState<Recording[]>([]);
  const [version, setVersion] = useState(0);
  const [busy, setBusy] = useState<'list' | 'delete' | 'file' | 'zip' | null>('list');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [limit, setLimit] = useState(page);
  const [selected, setSelected] = useState(new Set<string>());
  const [playing, setPlaying] = useState('');
  const [progress, setProgress] = useState(0);
  const action = useRef<AbortController | null>(null);

  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    request(endpoint, signal).then(r => r.json()).then(data => {
      if (!signal.aborted) setRows(nameRecordings(data.takes));
    }).catch(() => {
      if (!signal.aborted) setError('No se pudo abrir la bandeja. Pulsa Actualizar para reintentar.');
    }).finally(() => {
      if (!signal.aborted) setBusy(null);
    });
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) window.location.reload();
    };
    window.addEventListener('pageshow', restore);
    return () => {
      controller.abort();
      action.current?.abort();
      window.removeEventListener('pageshow', restore);
    };
  }, [version]);

  const search = query.trim().toLowerCase();
  const matches = search ? rows.filter(t => (t.name + ' ' + lines.get(t.line)).toLowerCase().includes(search)) : rows;
  const batch = selected.size ? rows.filter(t => selected.has(t.id)) : matches;
  // STORE headers and data descriptors, including the central directory.
  const bytes = batch.reduce((sum, t) => sum + t.size + 92 + t.name.length * 2, 22);

  async function run(...[task, take]: ['delete' | 'file', Recording] | ['zip']) {
    if (busy || action.current) return;
    if (task === 'delete' && !window.confirm('¿Retirar definitivamente ' + take.name + ' de la bandeja privada? Esta acción es irreversible.')) return;
    const controller = new AbortController();
    action.current = controller;
    const { signal } = controller;
    setError('');
    setBusy(task);
    setProgress(0);
    try {
      if (task === 'zip') await download(batch, signal, setProgress);
      else if (task === 'file') await download([take], signal);
      else {
        const id = take.id;
        if (playing === id) setPlaying('');
        await request(endpoint + '/' + id, signal, 'DELETE');
        setRows(rows.filter(t => t.id !== id));
        setSelected(new Set([...selected].filter(key => key !== id)));
      }
    } catch {
      if (!signal.aborted) {
        setError(task === 'delete' ? 'No se pudo confirmar la retirada. Actualiza la bandeja.' : 'La descarga falló. Actualiza la bandeja y vuelve a intentarlo.');
      }
      controller.abort();
    } finally {
      action.current = null;
      setBusy(null);
    }
  }

  return (
    <section aria-label="Grabaciones recibidas" className="rounded-2xl border border-white/10 bg-slate-950/45 text-sm text-white">
      <div className="flex flex-wrap gap-3 p-4 sm:p-5">
        <input type="search" aria-label="Buscar por apodo, código o frase" placeholder="Buscar por apodo, código o frase" disabled={!!busy}
          value={query} onChange={event => { setQuery(event.target.value); setPlaying(''); setLimit(page); }}
          className="min-h-11 min-w-0 flex-auto rounded-xl border border-white/15 bg-black/20 px-4 placeholder:text-slate-400 focus-visible:outline-sky-300" />
        <button type="button" className={button} disabled={!!busy} onClick={() => {
          setBusy('list'); setError(''); setRows([]); setPlaying(''); setSelected(new Set()); setVersion(v => v + 1);
        }}>
          <RefreshCw size={16} aria-hidden="true" className={busy === 'list' ? 'animate-spin' : ''} /> Actualizar
        </button>
        {busy === 'zip' ? (
          <button type="button" className={button} onClick={() => action.current?.abort()}>
            <X size={16} aria-hidden="true" /> Cancelar ZIP · {progress}/{batch.length}
          </button>
        ) : (
          <button type="button" className={button + ' border-sky-300/30 bg-sky-300/15 text-sky-100 hover:bg-sky-300/25'} disabled={!!busy || !batch.length} onClick={() => run('zip')}>
            <FileArchive size={16} aria-hidden="true" /> Descargar ZIP · {batch.length}
          </button>
        )}
      </div>
      {rows.length > 0 && (
        <div className="flex flex-wrap items-center gap-x-4 px-5 pb-3 text-slate-300">
          <span>{matches.length} de {rows.length} tomas</span>
          {!!matches.length && <button type="button" disabled={!!busy} className="min-h-10 text-sky-300 hover:underline"
            onClick={() => setSelected(new Set([...selected, ...matches.map(t => t.id)]))}>Marcar todos los resultados</button>}
          {!!selected.size && <button type="button" disabled={!!busy} className="min-h-10 text-sky-300 hover:underline"
            onClick={() => setSelected(new Set())}>Quitar selección ({selected.size})</button>}
          <span className="ml-auto text-xs">{selected.size ? 'ZIP de las tomas marcadas' : 'ZIP de todos los resultados'} · {(bytes / 1048576).toFixed(1)} MB</span>
          {(bytes > 20 * 1048576 || batch.length > 400) && <p className="w-full py-2 text-amber-200">
            Puedes descargar este ZIP completo. Para probarlo en el juego, selecciona lotes de hasta 400 tomas y 20 MB.
          </p>}
        </div>
      )}
      {error && <p role="alert" className="border-t border-white/10 p-5 text-rose-200">{error}</p>}
      {!matches.length && !error && <p role="status" className="border-t border-white/10 p-5 text-slate-300">
        {busy === 'list' ? 'Abriendo la bandeja…' : rows.length ? 'Sin resultados para esa búsqueda.' : 'Todavía no han llegado grabaciones.'}
      </p>}
      <ul>
        {matches.slice(0, limit).map(t => (
          <li key={t.id} className="flex flex-wrap items-center gap-x-3 gap-y-2 border-t border-white/10 px-3 py-3 sm:px-5">
            <label className="flex min-h-11 min-w-9 cursor-pointer items-center justify-center">
              <input type="checkbox" className="size-4 accent-sky-300" disabled={!!busy} aria-label={'Marcar ' + t.name} checked={selected.has(t.id)} onChange={event => {
                const next = new Set(selected);
                if (event.target.checked) next.add(t.id);
                else next.delete(t.id);
                setSelected(next);
              }} />
            </label>
            <div className="min-w-0 flex-1 sm:w-48 sm:flex-none">
              <p className="break-all font-semibold">{t.alias}</p>
              <time className="text-xs text-slate-400" dateTime={new Date(t.created).toISOString()}>{date.format(t.created)}</time>
            </div>
            <div className="order-last w-full sm:order-none sm:w-auto sm:min-w-48 sm:flex-1">
              <p><span className="mr-2 font-mono text-sky-300">{t.line}</span>{lines.get(t.line) ?? 'Frase fuera del guion actual'}</p>
              <p className="mt-1 break-all text-xs text-slate-400">{t.name} · {Math.ceil(t.size / 1024)} KB</p>
              {playing === t.id && <audio autoPlay controls src={endpoint + '/' + t.id} aria-label={'Escuchar ' + t.name}
                onError={() => setError('No se pudo reproducir ' + t.name + '. Prueba a descargarlo.')} className="mt-3 h-10 w-full max-w-md" />}
            </div>
            <div className="flex gap-1">
              <button type="button" className={button} disabled={busy === 'delete'} aria-label={(playing === t.id ? 'Cerrar ' : 'Escuchar ') + t.name}
                onClick={() => { setError(''); setPlaying(playing === t.id ? '' : t.id); }}>
                {playing === t.id ? <X size={16} /> : <Play size={16} />}
              </button>
              <button type="button" className={button} disabled={!!busy} aria-label={'Descargar ' + t.name} onClick={() => run('file', t)}><Download size={16} /></button>
              <button type="button" className={button + ' text-rose-300'} disabled={!!busy} aria-label={'Retirar ' + t.name} onClick={() => run('delete', t)}><Trash2 size={16} /></button>
            </div>
          </li>
        ))}
      </ul>
      {matches.length > limit && <div className="border-t border-white/10 p-4 text-center">
        <button type="button" className={button} onClick={() => setLimit(limit + page)}>Ver más tomas · {limit} de {matches.length}</button>
      </div>}
    </section>
  );
}
