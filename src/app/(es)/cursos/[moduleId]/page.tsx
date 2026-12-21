import { SalesInvite } from '../ventas/SalesInvite';
import Link from 'next/link';
import { redirect } from 'next/navigation';
import { DEMO_PROFILE, isLocalCourse } from '@/lib/curso-local';
import { SERIES } from '@/lib/curso-series';
import { BOARDS } from '@/lib/curso-charts';
import LessonNav from '../_components/LessonNav';
import { ArrowLeft, ArrowRight } from 'lucide-react';
import { getCommercialId, lessonStamp } from '@/lib/curso-auth';
import { getModuleState } from '@/lib/curso';
import { WORKSHOPS } from '@/lib/curso-workshop';
import { projects } from '@/lib/projects';
import { LESSONS } from '@/lib/curso-content';
import { mediaMetadata, sheetReady, workshopReady } from '@/lib/curso-media';
import { FILMS } from '@/lib/curso-films';
import { bookmarkIndex } from '@/lib/curso-timing';
import LessonActivity from '../LessonActivity';
import ModulePlayer from '../ModulePlayer';
import css from '../classroom.module.css';
import styles from '../lesson.module.css';

export const dynamic = 'force-dynamic';

export default async function ModulePage({
  params,
  searchParams,
}: {
  params: Promise<{ moduleId: string }>;
  searchParams: Promise<{ frase?: string }>;
}) {
  const commercialId = await getCommercialId();
  if (!commercialId) redirect('/cursos');
  const { moduleId } = await params;
  const { state, current, index } = await getModuleState(commercialId, moduleId);
  if (!current?.unlocked || !LESSONS[current.order]) redirect('/cursos');
  const order = current.order;
  const stamp = lessonStamp(commercialId, moduleId);
  const [m, hasSheet, audio] = await Promise.all([
    mediaMetadata(order),
    sheetReady(order),
    workshopReady(order, WORKSHOPS[order].dialogue.length),
  ]);
  const requested = bookmarkIndex((await searchParams).frase, m);
  const next = state.modules[index + 1];
  const nextPath = next
    ? next.unlocked || !current.completed
      ? '/cursos/' + next.id
      : '/cursos'
    : state.examUnlocked || !current.completed
      ? '/cursos/examen'
      : '/cursos';
  const workshop = WORKSHOPS[order];
  const refs = projects
    .filter((p) => workshop.projectIds.includes(p.id))
    .map((p) => ({ id: p.id, name: p.name, image: p.image }));
  return (
    <article className={styles.wrapper}>
      <div className={css.bar}>
        <Link href="/cursos" className={css.textLink}>
          <ArrowLeft size={16} /> Todas las clases
        </Link>
        <span>Clase {String(index + 1).padStart(2, '0')} de 06</span>
      </div>
      <h1 className={styles.title}>{current.title}</h1>
      <p className={css.lead}>{current.description}</p>
      <LessonNav video={!!m} sheet={hasSheet ? '/api/cursos/material/' + moduleId + '.pdf' : null} />
      {m && (
        <ModulePlayer
          key={'video-' + moduleId + '-' + requested}
          moduleId={moduleId}
          stamp={stamp}
          requested={requested}
          initialBookmarks={current.draft.bookmarks ?? []}
          film={FILMS[order]}
          media={m}
          initialWatched={current.watchedSeconds}
        />
      )}
      <SalesInvite lesson={order} />
      <LessonActivity
        key={'guia-' + moduleId}
        order={order}
        lesson={LESSONS[order]}
        board={BOARDS[order]}
        chapter={SERIES[order]}
        workshop={workshop}
        references={refs}
        moduleId={moduleId}
        stamp={stamp}
        audio={audio}
        solved={current.solved}
        previous={current.completed}
        localDemo={isLocalCourse() && commercialId === DEMO_PROFILE.id}
        initial={current.draft}
        nextPath={nextPath}
      />
      <div className={styles.exit}>
        <Link href="/cursos" className={css.textLink}>
          <ArrowLeft size={17} /> Curso
        </Link>
        {current.completed && nextPath !== '/cursos' && (
          <Link href={nextPath} prefetch={false} className={css.textLink}>
            {next ? 'Siguiente clase' : 'Ir al examen'} <ArrowRight size={17} />
          </Link>
        )}
      </div>
    </article>
  );
}
