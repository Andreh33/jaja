import Link from 'next/link';
import { SalesInvite } from './ventas/SalesInvite';
import { redirect } from 'next/navigation';
import { cookies } from 'next/headers';
import { SAMPLE_COOKIE, DEMO_ATTEMPT, isSampleNumber } from '@/lib/curso-fixture';
import {
  ArrowRight,
  Check,
  ChevronRight,
  Lock,
  Play,
  Clock3,
  Trophy,
  BookMarked,
  AudioLines,
  FileCheck2,
  FlaskConical,
  Gauge,
} from 'lucide-react';
import { getCommercialId, priorCourseSession } from '@/lib/curso-auth';
import { getCourseState, getCommercialName, getCourseHistory } from '@/lib/curso';
import { getDraft } from '@/lib/curso-exam';
import { COURSE_VERSION } from '@/lib/curso-content';

import { SERIES, timecode } from '@/lib/curso-series';
import Projection from './_components/Projection';
import Insights from './_components/Insights';
import { isLocalCourse, DEMO_PROFILE } from '@/lib/curso-local';
import { mediaMetadata } from '@/lib/curso-media';

import CursoLogin from './CursoLogin';
import LogoutButton from './_components/LogoutButton';
import css from './classroom.module.css';

export const dynamic = 'force-dynamic';

const dates = new Intl.DateTimeFormat('es-ES', {
  dateStyle: 'medium',
  timeStyle: 'short',
  timeZone: 'Europe/Madrid',
});

export default async function CursosPage({ searchParams }: { searchParams: Promise<{ clase?: string }> }) {
  const { clase } = await searchParams;
  const selected = typeof clase === 'string' && /^[1-6]$/.test(clase) ? Number(clase) : null;
  const commercialId = await getCommercialId();
  const local = isLocalCourse();
  const sample = local ? (await cookies()).get(SAMPLE_COOKIE)?.value : undefined;
  const lastProfile = isSampleNumber(sample) ? sample : undefined;
  if (!commercialId)
    return (
      <CursoLogin
        legacy={!!(await priorCourseSession())}
        local={local}
        lastProfile={lastProfile}
        chapters={SERIES}
        selected={selected}
      />
    );
  const [name, { modules, examUnlocked, completedCount }, { sessions, marks }, draft, media] =
    await Promise.all([
      getCommercialName(commercialId),
      getCourseState(commercialId),
      getCourseHistory(commercialId),
      getDraft(commercialId),
      Promise.all(SERIES.map((_, order) => mediaMetadata(order))),
    ]);
  if (!name)
    return <CursoLogin local={local} lastProfile={lastProfile} chapters={SERIES} selected={selected} />;
  if (selected && modules[selected - 1]?.unlocked) redirect('/cursos/' + modules[selected - 1].id);
  const demo = local && commercialId === DEMO_PROFILE.id;
  const next = modules.find((m) => !m.completed);
  const solved = modules.filter((m) => m.solved).length;
  const update = examUnlocked && solved < modules.length;
  const last = sessions.find((a) => a.id !== DEMO_ATTEMPT);
  const example = demo && sessions.find((a) => a.id === DEMO_ATTEMPT);
  const newExams = sessions.filter((a) => a.version === COURSE_VERSION && a.id !== DEMO_ATTEMPT);
  const diploma = newExams.find((row) => row.passed && row.practicePassed);
  const best = newExams.length ? Math.max(...newExams.map((a) => a.score ?? 0)) : null;
  const cta = draft ? 'Reanudar examen' : last ? 'Nuevo examen' : 'Hacer el examen';
  const step =
    examUnlocked && (!update || draft)
      ? '/cursos/examen'
      : '/cursos/' + (next ?? modules.find((m) => !m.solved))?.id;
  const chapters = modules.map((m) => ({
    ...SERIES[m.order],
    id: m.id,
    unlocked: m.unlocked,
    completed: m.completed,
    solved: m.solved,
    answers: Object.keys(m.draft.choices).length,
    duration: Math.round(media[m.order]?.duration ?? 0),
    watched: m.watchedSeconds,
  }));
  const upcoming = chapters.find((c) => !c.completed) ?? chapters.find((c) => !c.solved);
  const spot = upcoming ?? chapters[3];
  const totalTime = chapters.reduce((n, c) => n + c.duration, 0);
  const answerCount = chapters.reduce((n, c) => n + (c.solved ? 4 : c.answers), 0);
  return (
    <div>
      <div className={css.bar}>
        <span>{demo ? 'Perfil de demostración' : 'Hola, ' + name.split(' ')[0]}</span>
        <LogoutButton />
      </div>
      <section className={css.front}>
        <div>
          <p className={css.indexLine}>Escuela del estudio · Edición 2026</p>
          <h1 className={css.title}>
            {demo
              ? 'Tu formación'
              : solved === 6
                ? 'Examen final'
                : completedCount
                  ? 'Sigue tu curso'
                  : 'Empezamos'}
          </h1>
          <p className={css.lead}>
            {demo
              ? 'Elige cualquier clase, ensaya una situación de venta o haz el examen. Tienes acceso a todo el curso.'
              : update
                ? 'Conservas tus clases anteriores. Puedes repasar las nuevas guías y guardar nuevos resultados.'
                : next
                  ? 'Cada clase termina con cuatro casos. Resuélvelos para avanzar. Puedes salir y retomar el curso en este perfil.'
                  : 'Ya tienes las seis clases completas. Demuestra cómo aplicarías lo aprendido en una reunión.'}
          </p>
          <div className={css.actions}>
            <Link className={css.cta} prefetch={false} href={step}>
              {step === '/cursos/examen'
                ? cta
                : demo
                  ? solved
                    ? 'Continuar la guía'
                    : 'Ver la primera clase'
                  : update
                    ? 'Repasar las novedades'
                    : completedCount
                      ? 'Continuar'
                      : 'Empezar'}{' '}
              <ArrowRight size={17} />
            </Link>
            <Link href="/cursos/ventas" prefetch={false} className={css.textLink}><AudioLines size={17}/> Practicar ventas</Link>
            {examUnlocked && step !== '/cursos/examen' && (
              <Link className={css.textLink} prefetch={false} href="/cursos/examen">
                {cta}
                <ChevronRight size={16} />
              </Link>
            )}
            {example && (
              <Link href={'/cursos/historial/' + example.id} className={css.textLink}>
                <FileCheck2 size={16} /> Corrección de ejemplo
              </Link>
            )}
            {sessions.length > 0 && (
              <a href="#historial" className={css.textLink}>
                <Gauge size={16} /> Mis resultados
              </a>
            )}
          </div>
          <div className={css.rail}>
            <div>
              <span>Guías completadas</span>
              <strong>{solved} / 6</strong>
            </div>
            <div className={css.track}>
              {chapters.map((c) => (
                <span key={c.number} data-complete={c.solved}>
                  <i style={{ width: (c.solved ? 100 : c.answers * 25) + '%' }} />
                </span>
              ))}
            </div>
            <small>
              {answerCount} de 24 casos respondidos
              {totalTime > 0 && media.every(Boolean) ? ' · ' + timecode(totalTime) + ' de vídeo' : ''}
            </small>
          </div>
        </div>
        <Projection frames={chapters} start={spot.order} />
      </section>
      <SalesInvite />
      <section className={css.oral}>
        <div>
          <h2>
            <AudioLines size={21} /> Repaso en voz alta
          </h2>
          <p>
            Ensaya {chapters.filter((c) => c.unlocked).length * 5} situaciones y escucha una respuesta de
            ejemplo. Puedes repetir las que más te cuesten.
          </p>
        </div>
        <div>
          {modules.some((m) => m.draft.bookmarks?.length) && (
            <Link className={css.textLink} href="/cursos/repaso#frases" prefetch={false}>
              Mis frases <BookMarked size={16} />
            </Link>
          )}
          <Link className={css.textLink} href="/cursos/repaso" prefetch={false}>
            Abrir repaso <ArrowRight size={16} />
          </Link>
        </div>
      </section>
      <div className={css.sectionHead} id="clases">
        <h2>Las seis clases</h2>
        <span>
          <BookMarked size={16} /> Cada guía incluye un ensayo y cuatro casos
        </span>
      </div>
      <ol className={css.lessons}>
        {chapters.map((m) => {
          const inner = (
            <>
              <span className={css.number}>{m.number}</span>
              <span className={css.preview} style={{ backgroundImage: 'url(' + m.backdrop + ')' }}>
                {m.unlocked ? <Play fill="currentColor" size={16} /> : <Lock size={16} />}
              </span>
              <div className={css.lessonIntro}>
                <h3>{m.title}</h3>
                <p>{m.summary}</p>
              </div>
              <div className={css.lessonProgress}>
                {m.duration > 0 && (
                  <span>
                    <Clock3 size={13} /> {timecode(m.duration)}
                  </span>
                )}
                <span>
                  {m.solved ? (
                    <>
                      <Check size={14} /> Completada
                    </>
                  ) : !m.unlocked ? (
                    'Bloqueada'
                  ) : m.answers ? (
                    m.answers + '/4 respuestas'
                  ) : m.watched ? (
                    'En curso'
                  ) : demo ? (
                    'Disponible'
                  ) : m.completed ? (
                    'Repasar'
                  ) : (
                    'Empezar'
                  )}
                </span>
              </div>
              {m.unlocked ? <ArrowRight size={19} /> : <Lock size={17} />}
            </>
          );
          return (
            <li key={m.id}>
              {m.unlocked ? (
                <Link href={'/cursos/' + m.id} prefetch={false} className={css.lessonRow}>
                  {inner}
                </Link>
              ) : (
                <div aria-disabled="true" className={css.lessonRow}>
                  {inner}
                </div>
              )}
              {m.unlocked && (
                <Link className={css.shortcut} prefetch={false} href={'/cursos/' + m.id + '#ensayo'}>
                  <FlaskConical size={14} /> {m.lab}
                  <ChevronRight size={14} />
                </Link>
              )}
            </li>
          );
        })}
      </ol>
      <section className={css.challenge}>
        <div>
          <h2>Examen final</h2>
          <p>
            24 preguntas de un banco de 120 y una de seis simulaciones con cinco decisiones. Necesitas 17
            aciertos y 8 de 10 en la práctica, sin errores críticos de privacidad, compromisos o resultados.
          </p>
          {draft && (
            <p role="status">
              Borrador guardado con {Object.keys(draft.data.answers).length} respuestas y{' '}
              {Object.keys(draft.data.decisions).length} decisiones. Disponible hasta dos horas desde el
              inicio.
            </p>
          )}
        </div>
        {examUnlocked ? (
          <Link className={css.cta} prefetch={false} href="/cursos/examen">
            {cta} <ArrowRight size={17} />
          </Link>
        ) : (
          <span className={css.lock}>
            <Lock size={16} /> Completa las seis clases
          </span>
        )}
      </section>
      <section id="historial" className={css.history}>
        <div className={css.sectionHead}>
          <h2>Mis resultados</h2>
          {best !== null && (
            <span>
              <Trophy size={17} /> Mejor test actual · {best}/24
            </span>
          )}
        </div>
        {!sessions.length ? (
          <p>Al entregar, verás tus aciertos por módulo y podrás repasar cada decisión.</p>
        ) : (
          <>
            {diploma && (
              <Link
                prefetch={false}
                className={css.textLink}
                href={'/cursos/historial/' + diploma.id + '/certificado'}
              >
                <FileCheck2 size={16} /> Mi certificado <ArrowRight size={16} />
              </Link>
            )}
            {!!marks.length && (
              <Insights
                modules={chapters.map((m) => ({ id: m.id, title: m.title, skill: m.skill }))}
                tests={newExams.map((a) => ({
                  id: a.id,
                  score: a.score ?? 0,
                  practice: a.practice ?? 0,
                  passed: a.passed,
                }))}
                marks={marks}
              />
            )}
            <p>Últimos intentos · hasta 50 registros</p>
            {sessions.map((a) => (
              <Link className={css.attempt} key={a.id} href={'/cursos/historial/' + a.id}>
                <strong>{a.passed ? 'Aprobado' : 'Para repasar'}</strong>
                <span>{dates.format(a.finished!)}</span>
                <span>
                  {a.id === DEMO_ATTEMPT
                    ? 'Ejemplo ficticio'
                    : a.version === COURSE_VERSION
                      ? 'Edición actual'
                      : 'Edición anterior'}
                </span>
                <span>
                  Test {a.score}/{a.total}
                  {a.practice !== null ? ' · Caso ' + a.practice + '/10' : ''}
                </span>
                <ChevronRight size={18} />
              </Link>
            ))}
          </>
        )}
      </section>
    </div>
  );
}
