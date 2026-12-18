'use client';
import { useEffect, useRef, useState } from 'react';
import { Check, Copy, KeyRound, X } from 'lucide-react';

export default function CourseRecovery() {
  const [phone, setPhone] = useState('');
  const [verified, setVerified] = useState(false);
  const [issued, setIssued] = useState<{ code: string; expires: number } | null>(null);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');
  const [copied, setCopied] = useState(false);
  const submission = useRef(0);
  useEffect(() => {
    if (!issued) return;
    const timeout = setTimeout(
      () => {
        setIssued(null);
        setPhone('');
        setVerified(false);
        setCopied(false);
        setError('El código ha caducado. Verifica los datos antes de crear otro.');
      },
      Math.max(0, issued.expires - Date.now()),
    );
    return () => clearTimeout(timeout);
  }, [issued]);
  function close() {
    submission.current++;
    setPending(false);
    setIssued(null);
    setPhone('');
    setVerified(false);
    setCopied(false);
    setError('');
  }
  async function generate() {
    if (pending || !verified) return;
    const id = ++submission.current;
    setPending(true);
    setError('');
    try {
      const result = await fetch('/api/cursos/recuperacion', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ phone, verified }),
      });
      if (result.status === 403) throw Error('Se necesita una sesión de administrador vigente.');
      const data = await result
        .json()
        .catch(() => ({ error: 'No se pudo leer la respuesta. Vuelve a intentarlo.' }));
      if (id !== submission.current) return;
      if (!result.ok) throw Error(data.error || 'Comprueba tu acceso.');
      if (typeof data.code !== 'string' || !Number.isSafeInteger(data.expires))
        throw Error('No se pudo generar el código.');
      setIssued(data);
    } catch (error) {
      if (id === submission.current)
        setError(error instanceof Error ? error.message : 'No se pudo generar el código.');
    } finally {
      if (id === submission.current) setPending(false);
    }
  }
  return (
    <details
      className="mt-6 rounded-xl border border-white/15 bg-white/[0.03] p-5 text-sm text-white/85"
      onToggle={(event) => {
        if (!event.currentTarget.open) close();
      }}
    >
      <summary className="cursor-pointer font-semibold text-white">
        <KeyRound className="mr-2 inline" size={16} /> Recuperar acceso al curso
      </summary>
      {issued ? (
        <div className="mt-4 max-w-xl">
          <p>
            Entrega el código por el canal habitual de la persona verificada. Se usa una vez en «Recuperar
            acceso» y caduca a las{' '}
            {new Intl.DateTimeFormat('es-ES', {
              timeZone: 'Europe/Madrid',
              hour: '2-digit',
              minute: '2-digit',
            }).format(issued.expires)}{' '}
            (hora de Madrid).
          </p>
          <code className="my-4 block select-all break-all rounded-lg border border-white/20 bg-black/40 p-3 text-base text-cyan-100">
            {issued.code}
          </code>
          <div className="flex flex-wrap gap-5">
            <button
              type="button"
              className="inline-flex cursor-pointer items-center gap-2 text-cyan-200"
              onClick={async () => {
                const id = submission.current;
                try {
                  await navigator.clipboard.writeText(issued.code);
                  if (id === submission.current) setCopied(true);
                } catch {
                  if (id === submission.current) setError('Selecciona el código para copiarlo manualmente.');
                }
              }}
            >
              {copied ? <Check size={16} /> : <Copy size={16} />} {copied ? 'Copiado' : 'Copiar código'}
            </button>
            <button type="button" className="inline-flex cursor-pointer items-center gap-2" onClick={close}>
              <X size={15} /> Ocultar código
            </button>
          </div>
        </div>
      ) : (
        <form
          className="mt-4 grid max-w-lg gap-4"
          onSubmit={(event) => {
            event.preventDefault();
            void generate();
          }}
        >
          <p>
            Verifica la identidad por un canal conocido antes de generar un código. Tiene una validez de 15
            minutos. Cada código sustituye al anterior. La contraseña cambia solo cuando se utiliza.
          </p>
          <label className="grid gap-2">
            Teléfono registrado
            <input
              required
              type="tel"
              autoComplete="off"
              disabled={pending}
              minLength={7}
              maxLength={30}
              className="rounded-lg border border-white/20 bg-black/30 px-3 py-2 text-base"
              value={phone}
              onChange={(event) => {
                setPhone(event.target.value);
                setVerified(false);
              }}
            />
          </label>
          <label className="flex items-start gap-3">
            <input
              type="checkbox"
              required
              disabled={pending}
              checked={verified}
              className="mt-1"
              onChange={(event) => setVerified(event.target.checked)}
            />{' '}
            He comprobado la identidad y el teléfono del comercial.
          </label>
          <button
            type="submit"
            className="w-fit cursor-pointer rounded-lg border border-cyan-300/50 px-4 py-2 text-cyan-200 disabled:cursor-default disabled:opacity-50"
            disabled={pending || !verified || phone.replace(/\D/g, '').length < 7}
          >
            {pending ? 'Generando…' : 'Generar código'}
          </button>
        </form>
      )}
      {error && (
        <p role="alert" className="mt-3 text-rose-200">
          {error}
        </p>
      )}
    </details>
  );
}
