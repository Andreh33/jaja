import { useEffect, useRef, useState } from 'react';
import { useInbox, type Take } from './useInbox';

type Session = { recorder?: MediaRecorder; stopTimer?: number; clock?: number };
type Phase = 'ready' | 'request' | 'recording' | 'saving' | 'packing';

const formats = [
  ['audio/webm;codecs=opus', 'webm'],
  ['audio/mp4', 'm4a'],
  ['audio/ogg;codecs=opus', 'ogg'],
  ['audio/webm', 'webm'],
  ['audio/wav', 'wav'],
] as const;

function release(session: Session) {
  window.clearInterval(session.clock);
  window.clearTimeout(session.stopTimer);
  const rec = session.recorder;
  if (rec && rec.state !== 'inactive') rec.stop();
  rec?.stream.getTracks().forEach(track => track.stop());
}

function save(file: Blob, name: string) {
  const url = URL.createObjectURL(file);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  document.body.append(link);
  link.click();
  link.remove();
  // Safari starts reading a download asynchronously.
  window.setTimeout(() => URL.revokeObjectURL(url), 30000);
}

export function useRecorder() {
  const inbox = useInbox();
  const { takes, loading } = inbox;
  const unsaved = takes.some(t => ['saving','queued','deleting'].includes(t.status) || (!!inbox.localError && !t.synced));
  const [phase, setPhase] = useState<Phase>('ready');
  const [elapsed, setElapsed] = useState(0);
  const [error, setError] = useState('');
  const [playing, setPlaying] = useState('');
  const session = useRef<Session | null>(null);
  const preview = useRef<HTMLAudioElement | null>(null);

  function stopPreview() {
    const audio = preview.current;
    preview.current = null;
    if (audio) {
      audio.pause();
      URL.revokeObjectURL(audio.src);
      setPlaying('');
    }
  }

  function stop() {
    const current = session.current;
    if (!current) return;
    if (current.recorder) {
      setPhase('saving');
      release(current);
    } else {
      // Ignore a pending permission request. Release any late stream on arrival.
      session.current = null;
      setPhase('ready');
    }
  }

  useEffect(() => {
    function leave() {
      stop();
      stopPreview();
    }
    function hide() { if (document.hidden) leave(); }
    window.addEventListener('pagehide', leave);
    document.addEventListener('visibilitychange', hide);
    return () => {
      window.removeEventListener('pagehide', leave);
      document.removeEventListener('visibilitychange', hide);
      const current = session.current;
      session.current = null;
      if (current) release(current);
      stopPreview();
    };
  }, []);

  useEffect(() => {
    if (!unsaved && phase === 'ready') return;
    function warn(e: BeforeUnloadEvent) {
      e.preventDefault();
      e.returnValue = true;
    }
    window.addEventListener('beforeunload', warn);
    return () => window.removeEventListener('beforeunload', warn);
  }, [unsaved, phase]);

  function listen(take: Take) {
    stopPreview();
    if (take.name === playing) return;
    setError('');
    const audio = new Audio(URL.createObjectURL(take.audio));
    preview.current = audio;
    setPlaying(take.name);
    audio.onended = () => { if (preview.current === audio) stopPreview(); };
    void audio.play().catch(() => {
      if (preview.current !== audio) return;
      stopPreview();
      setError('No se pudo reproducir la toma. Descárgala para escucharla en tu dispositivo.');
    });
  }

  async function record(line: string, alias: string) {
    if (loading || phase !== 'ready' || session.current) return;
    stopPreview();
    setError('');
    const number = 1 + takes.reduce((n, t) =>
      t.line === line && t.alias === alias ? Math.max(n, t.number) : n, 0);
    const fallback = `También puedes usar la grabadora del móvil y llamar al archivo ${line}-${alias}-${number}, sin cambiar la extensión.`;
    const format = typeof MediaRecorder !== 'undefined' && formats.find(([mime]) => MediaRecorder.isTypeSupported?.(mime));
    if (!navigator.mediaDevices?.getUserMedia || !format) {
      setError('Este navegador no permite grabar aquí. ' + fallback);
      return;
    }
    const current: Session = {};
    session.current = current;
    setPhase('request');
    let stream: MediaStream | undefined;
    function fail(message: string) {
      if (session.current !== current) return;
      session.current = null;
      release(current);
      setPhase('ready');
      setError(message + ' ' + fallback);
    }
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (session.current !== current || document.hidden) {
        stream.getTracks().forEach(track => track.stop());
        if (session.current === current) stop();
        return;
      }
      const rec = new MediaRecorder(stream, { mimeType: format[0], audioBitsPerSecond: 96000 });
      current.recorder = rec;
      const parts: Blob[] = [];
      rec.ondataavailable = e => { if (e.data.size) parts.push(e.data); };
      rec.onerror = () => fail('La grabación se interrumpió.');
      rec.onstop = () => {
        if (session.current !== current) return;
        if (!parts.length) return fail('El micrófono no devolvió audio. Prueba otra vez.');
        session.current = null;
        release(current);
        const audio = new Blob(parts, { type: rec.mimeType || format[0] });
        const name = `${line}-${alias}-${number}.${format[1]}`;
        void inbox.add({ line, alias, number, name, audio });
        setPhase('ready');
      };
      rec.start();
      const start = performance.now();
      current.stopTimer = window.setTimeout(stop, 7000);
      current.clock = window.setInterval(() => setElapsed(Math.min(7, (performance.now() - start) / 1000)), 100);
      setElapsed(0);
      setPhase('recording');
    } catch (reason) {
      stream?.getTracks().forEach(track => track.stop());
      fail(reason instanceof DOMException && reason.name === 'NotAllowedError'
        ? 'No tenemos acceso al micrófono. Puedes permitirlo desde los ajustes del navegador.'
        : 'No se pudo abrir el micrófono.');
    }
  }

  async function download(voice?: string) {
    const selected = voice ? takes.filter(t => t.alias === voice) : takes;
    if (!selected.length || phase !== 'ready') return;
    stopPreview();
    setPhase('packing');
    setError('');
    try {
      const { zipSync } = await import('fflate');
      const files: Record<string, Uint8Array> = {};
      for (const take of selected) files[take.name] = new Uint8Array(await take.audio.arrayBuffer());
      const zip = zipSync(files, { level: 0 });
      const alias = selected.every(t => t.alias === selected[0].alias) ? selected[0].alias : 'grupo';
      save(new Blob([new Uint8Array(zip)], { type: 'application/zip' }), 'reflejo-' + alias + '.zip');
    } catch {
      setError('No se pudo preparar el ZIP. Puedes descargar cada toma por separado.');
    } finally {
      setPhase('ready');
    }
  }

  function remove(take: Take) {
    if (!window.confirm('¿Borrar ' + take.name + ' de este dispositivo y de la bandeja de Reflejo?')) return;
    if (take.name === playing) stopPreview();
    void inbox.remove(take);
  }

  return { ...inbox, playing, phase, elapsed, error, record, stop, listen, remove, download, save, stopPreview, clearError: () => setError('') };
}
