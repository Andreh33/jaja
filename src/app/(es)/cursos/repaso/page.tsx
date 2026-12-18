import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { ArrowLeft, ArrowUpRight, BookmarkCheck, Bookmark } from 'lucide-react';
import { getCommercialId } from '@/lib/curso-auth';
import { getCourseState, getReview } from '@/lib/curso';
import { customRound } from '@/lib/curso-focus';
import { LESSONS } from '@/lib/curso-content';
import { FILMS } from '@/lib/curso-films';
import { RECALL, arrangeRound, type RehearsalCard, type Bookmark as Saved } from '@/lib/curso-recall';
import { mediaMetadata, rehearsalReady, waveformData } from '@/lib/curso-media';
import { speechRows, timecode } from '@/lib/curso-timing';
import { projects } from '@/lib/projects';
import Rehearsal from './Rehearsal';
import styles from './deck.module.css';
import css from '../classroom.module.css';

export const dynamic = 'force-dynamic';
export default async function Repaso({
  searchParams,
}: {
  searchParams: Promise<{ clase?: string; intento?: string }>;
}) {
  const user = await getCommercialId();
  if (!user) redirect('/cursos');
  const [{ modules }, waves, { clase, intento }] = await Promise.all([
    getCourseState(user),
    waveformData(),
    searchParams,
  ]);
  const all = modules.filter((module) => module.unlocked && LESSONS[module.order]);
  if (!all.length) redirect('/cursos');
  const topics = all.map((m) => ({ order: m.order, label: LESSONS[m.order].skill }));
  const start = topics.find((topic) => String(topic.order + 1) === clase)?.order ?? -1;
  const classes = await Promise.all(
    all.map(async (entry) => {
      const { id, order, draft } = entry;
      const [media, audio] = await Promise.all([mediaMetadata(order), rehearsalReady(order)]);
      const lines = media ? speechRows(FILMS[order], media) : [];
      const href = (index: number) =>
        '/cursos/' + id + (index === -1 ? '#guia' : '?frase=' + (index + 1) + '#clase');
      const cards: RehearsalCard[] = RECALL[order].map((row, chapter) => {
        const name = 'modulo-' + order + '-repaso-';
        const scene = FILMS[order][chapter];
        const reference =
          projects.find((project) => project.id === scene.project)?.name ?? 'Proyecto del estudio';
        return {
          ...row,
          audio,
          id: order + '-' + chapter,
          order,
          chapter,
          title: LESSONS[order].skill,
          reference,
          photo: '/district/backdrops/' + scene.project + '.webp',
          href: href(lines.findIndex((line) => line.chapter === chapter && line.phrase === row.line)),
          waves: [waves[name + chapter * 2] ?? [], waves[name + (chapter * 2 + 1)] ?? []],
        };
      });
      const saved: Saved[] = lines
        .filter((row) => draft.bookmarks?.includes(row.index))
        .map((row) => ({
          className: String(order + 1).padStart(2, '0'),
          chapter: row.title,
          line: row.text,
          time: timecode(row.second),
          href: href(row.index),
        }));
      return { cards, saved };
    }),
  );
  const record = typeof intento === 'string' && intento.length < 90 ? await getReview(user, intento) : null;
  if (intento && !record) notFound();
  const cards = arrangeRound(
    classes.flatMap((c) => c.cards),
    -1,
  );
  const training = record ? customRound(record).filter((id) => cards.some((row) => row.id === id)) : [];
  const saved = classes.flatMap((c) => c.saved);
  return (
    <>
      <div className={css.bar}>
        <Link href="/cursos" className={css.textLink}>
          <ArrowLeft size={16} /> Curso
        </Link>
        <a href="#frases" className={css.textLink}>
          <Bookmark size={15} /> Mis frases · {saved.length}
        </a>
      </div>
      <div className={styles.lead}>
        <h1>Repaso en voz alta</h1>
        {training.length ? (
          <p>
            Tu corrección reúne{' '}
            {training.length === 1 ? 'una idea para trabajar' : training.length + ' ideas para trabajar'}.
            Escucha la pregunta y responde como si estuvieras en la reunión.
          </p>
        ) : (
          <p>
            Escucha la pregunta y responde como si estuvieras en la reunión.{' '}
            <strong>Elige qué quieres repetir</strong> al terminar cada ronda.
          </p>
        )}
      </div>
      <Rehearsal
        key={intento ?? start}
        cards={cards}
        topics={topics}
        start={training.length ? -2 : start}
        training={training}
      />
      {record && (
        <Link className={css.textLink} href={'/cursos/historial/' + intento}>
          <ArrowLeft size={15} /> Volver a mi corrección
        </Link>
      )}
      <section className={styles.bookmarks} id="frases">
        <h2>
          <BookmarkCheck size={23} /> Mis frases
        </h2>
        {!saved.length ? (
          <p>
            En una clase en vídeo, pulsa «Guardar frase» para volver a ese momento desde aquí. Caben seis
            frases por clase.
          </p>
        ) : (
          <>
            <p>
              Abre una frase para volver a escucharla en su contexto. Puedes quitarla con el mismo botón con
              el que la guardaste.
            </p>
            <ul>
              {saved.map((line) => (
                <li key={line.href}>
                  <Link prefetch={false} href={line.href}>
                    <small>
                      {line.className} · {line.chapter}
                    </small>
                    <time>{line.time}</time>
                    <span>{line.line}</span>
                    <ArrowUpRight size={17} />
                  </Link>
                </li>
              ))}
            </ul>
          </>
        )}
      </section>
    </>
  );
}
