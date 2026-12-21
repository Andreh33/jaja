'use client';
import Projection from './_components/Projection';
import { changedSession } from './_components/SessionSync';
import type { Chapter } from '@/lib/curso-series';
import { useRef, useState } from 'react';
import { useRouter } from 'next/navigation';
import { ArrowRight, Play, Eye, EyeOff } from 'lucide-react';
import { DEMO_PHONE, DEMO_NAME, SAMPLE_NAME } from '@/lib/curso-fixture';
import css from './classroom.module.css';

const modes = {
  login: 'Entrar',
  register: 'Crear perfil',
  upgrade: 'Proteger mi perfil',
  recover: 'Recuperar acceso',
};
type Mode = keyof typeof modes;
export default function CursoLogin({
  local,
  lastProfile,
  chapters,
  selected,
  legacy = false,
}: {
  local: boolean;
  legacy?: boolean;
  lastProfile?: string;
  chapters: Chapter[];
  selected: number | null;
}) {
  const router = useRouter();
  const personalAccess = useRef<HTMLDetailsElement>(null);
  const [entry, setEntry] = useState(selected);
  const [name, setName] = useState('');
  const [phone, setPhone] = useState('');
  const [mode, setMode] = useState<Mode>(legacy ? 'upgrade' : 'login');
  const [password, setPassword] = useState('');
  const [code, setCode] = useState('');
  const [see, setSee] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [fromPreview, setFromPreview] = useState(false);
  const chooseClass = (order: number) => {
    setEntry(order + 1);
    const form = personalAccess.current;
    if (!form) return;
    form.open = true;
    const input = form.querySelector<HTMLInputElement>('input:invalid') ?? form.querySelector('input');
    input?.focus({ preventScroll: true });
    form.scrollIntoView({ block: 'center', behavior: 'smooth' });
  };
  const change = (next: Mode) => {
    setMode(next);
    setPassword('');
    setCode('');
    setSee(false);
    setError('');
  };
  const submit = async (person: string, number: string, fixture = false, preview?: number) => {
    if (loading) return;
    setFromPreview(preview !== undefined);
    setLoading(true);
    setError('');
    try {
      const r = await fetch('/api/cursos/login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(
          fixture
            ? { name: person, phone: number }
            : {
                action: mode,
                phone: number,
                password,
                ...(mode === 'recover' ? { code } : {}),
                ...(mode === 'register' ? { name: person } : {}),
              },
        ),
      });
      const data = await r.json();
      if (!r.ok) {
        setError(data.error || 'No se pudo acceder.');
        return;
      }
      setPassword('');
      setCode('');
      changedSession();
      const target = preview ?? entry;
      if (target && fixture && local && number === DEMO_PHONE) router.push('/cursos/modulo-' + (target - 1));
      // The course landing page checks the signed-in student's actual unlocks.
      else if (target && !fixture) router.replace('/cursos?clase=' + target);
      else if (selected) router.replace('/cursos');
      router.refresh();
    } catch {
      setError('No se pudo conectar. Inténtalo otra vez.');
    } finally {
      setLoading(false);
    }
  };
  return (
    <section className={css.entrance}>
      <div>
        <p className={css.indexLine}>Escuela del estudio · Edición 2026</p>
        <h1 className={css.title}>
          Formación
          <br />
          comercial
        </h1>
        <p className={css.lead}>
          Practica una llamada, prepara un presupuesto y ensaya una demo. En el examen final, un cliente
          ficticio te planteará cinco decisiones.
        </p>
        {local && (
          <div className={css.demo}>
            <button
              type="button"
              className={css.cta}
              disabled={loading}
              onClick={() => submit(DEMO_NAME, DEMO_PHONE, true)}
            >
              <Play size={16} fill="currentColor" />{' '}
              {entry ? 'Abrir clase 0' + entry : 'Explorar el curso completo'}
            </button>
            {entry && (
              <button
                type="button"
                className={css.textLink}
                disabled={loading}
                onClick={() => setEntry(null)}
              >
                Ver todo el curso
              </button>
            )}
            {lastProfile && (
              <button
                type="button"
                className={css.textLink}
                disabled={loading}
                onClick={() => submit(SAMPLE_NAME, lastProfile, true)}
              >
                Continuar mi prueba <ArrowRight size={15} />
              </button>
            )}
            <button
              type="button"
              className={css.textLink}
              disabled={loading}
              onClick={() => submit(SAMPLE_NAME, '000' + Date.now(), true)}
            >
              Empezar desde cero <ArrowRight size={15} />
            </button>
            <small>
              {lastProfile
                ? 'Para recuperar este alumno tras empezar otra prueba, guarda su número ficticio ' +
                  lastProfile +
                  '.'
                : 'La demo da acceso a las seis clases y al examen. Al empezar desde cero se crea un alumno de prueba en este equipo.'}
            </small>
          </div>
        )}
        <details ref={personalAccess} className={css.login} open={!local || legacy}>
          <summary>{legacy ? 'Continúa con tu perfil anterior' : 'Acceso personal'}</summary>
          <div className={css.tabs} role="group" aria-label="Tipo de acceso">
            {(['login', 'register', ...(legacy ? ['upgrade'] : [])] as Mode[]).map((key) => (
              <button
                type="button"
                key={key}
                aria-pressed={mode === key}
                disabled={loading}
                onClick={() => change(key)}
              >
                {modes[key]}
              </button>
            ))}
          </div>
          <form
            onSubmit={(e) => {
              e.preventDefault();
              void submit(name, phone);
            }}
          >
            {entry && (
              <div className={css.submit}>
                <small>
                  Abriremos la clase {chapters[entry - 1].number}, «{chapters[entry - 1].title}», si ya la
                  tienes desbloqueada.
                </small>
                <button type="button" className={css.textLink} disabled={loading} onClick={() => setEntry(null)}>
                  Quitar selección
                </button>
              </div>
            )}
            {mode === 'upgrade' && (
              <small>
                Este navegador conserva una sesión anterior. Confirma el mismo teléfono y elige una contraseña
                para mantener el acceso a tus clases.
              </small>
            )}
            {mode === 'recover' && (
              <small>
                El responsable de formación puede darte un código de un solo uso tras comprobar tu identidad.
                Tienes 15 minutos para utilizarlo.
              </small>
            )}
            {mode === 'register' && (
              <label>
                Nombre y apellidos
                <input
                  type="text"
                  autoComplete="name"
                  required
                  maxLength={80}
                  minLength={2}
                  placeholder="Como aparecerá en el certificado"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                />
              </label>
            )}
            <label>
              Teléfono
              <input
                type="tel"
                autoComplete="username"
                inputMode="tel"
                required
                maxLength={30}
                minLength={7}
                placeholder="Tu número"
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
              />
            </label>
            {mode === 'recover' && (
              <label>
                Código del responsable
                <input
                  type="text"
                  autoComplete="one-time-code"
                  autoCapitalize="off"
                  spellCheck={false}
                  required
                  minLength={32}
                  maxLength={64}
                  value={code}
                  onChange={(e) => setCode(e.target.value)}
                />
              </label>
            )}
            <label>
              {mode === 'login' ? 'Contraseña' : 'Nueva contraseña'}
              <span className={css.secret}>
                <input
                  type={see ? 'text' : 'password'}
                  autoComplete={mode === 'login' ? 'current-password' : 'new-password'}
                  required
                  maxLength={72}
                  minLength={12}
                  placeholder="Al menos 12 caracteres"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                />
                <button
                  type="button"
                  aria-label={see ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  onClick={() => setSee(!see)}
                >
                  {see ? <EyeOff size={17} /> : <Eye size={17} />}
                </button>
              </span>
            </label>
            <div className={css.submit}>
              <button type="submit" className={css.cta} disabled={loading}>
                {loading ? 'Abriendo…' : modes[mode]} <ArrowRight size={17} />
              </button>
              {mode !== 'recover' && (
                <button
                  type="button"
                  className={css.textLink}
                  disabled={loading}
                  onClick={() => change('recover')}
                >
                  Recuperar acceso
                </button>
              )}
            </div>
            <small>
              {local
                ? 'Solo para datos ficticios. El perfil completo usa 00000002612.'
                : mode === 'register'
                  ? 'Tus datos se usan para identificarte en la formación y registrar tus resultados para el equipo responsable.'
                  : mode === 'login'
                    ? 'Si ya tenías perfil y aún no has creado tu contraseña, utiliza el navegador anterior o pide un código al responsable.'
                    : 'Utiliza el teléfono tal como lo registraste, con el mismo prefijo.'}
            </small>
          </form>
        </details>
        {error && !fromPreview && (
          <p role="alert" className={css.warning}>
            {error}
          </p>
        )}
      </div>
      <Projection
        frames={chapters}
        start={selected ? selected - 1 : 3}
        onChooseClass={chooseClass}
        onOpenDemo={local ? (order) => submit(DEMO_NAME, DEMO_PHONE, true, order + 1) : undefined}
        loading={loading}
        error={fromPreview ? error : ''}
      />
    </section>
  );
}
