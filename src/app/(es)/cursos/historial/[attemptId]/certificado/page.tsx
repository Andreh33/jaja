import Link from 'next/link';
import { redirect, notFound } from 'next/navigation';
import { ArrowLeft, BadgeCheck, ScrollText } from 'lucide-react';
import { getCommercialId } from '@/lib/curso-auth';
import { getReview, getCommercialName } from '@/lib/curso';
import { COURSE_VERSION } from '@/lib/curso-content';
import { courseReference } from '@/lib/curso-certificate';
import { isLocalCourse } from '@/lib/curso-local';
import Download from './Download';
import s from './certificate.module.css';
import css from '../../../classroom.module.css';

export const dynamic = 'force-dynamic';
const fmt = new Intl.DateTimeFormat('es-ES', { dateStyle: 'long', timeZone: 'Europe/Madrid' });
function Seal() {
  return (
    <svg viewBox="-320 -320 640 640" className={s.seal} aria-hidden="true">
      {Array.from({ length: 88 }, (_, k) => {
        const factor = k / 88;
        return (
          <path
            key={k}
            d="M-250 0C-240-160-54-253 50-176S219-102 235 1C250 100 149 212-48 180S-260 114-250 0Z"
            stroke={k % 2 ? '#4c94ae' : '#82b7cf'}
            strokeOpacity={0.67 - factor * 0.3}
            transform={'rotate(' + factor * 180 + ') scale(' + (1 - 0.52 * factor) + ')'}
          />
        );
      })}
    </svg>
  );
}
export default async function CertificatePage({ params }: { params: Promise<{ attemptId: string }> }) {
  const id = await getCommercialId();
  if (!id) redirect('/cursos');
  const { attemptId } = await params;
  const [record, name] = await Promise.all([getReview(id, attemptId), getCommercialName(id)]);
  if (
    !record?.passed ||
    record.version !== COURSE_VERSION ||
    !record.finished ||
    !record.practicePassed ||
    !name
  )
    notFound();
  return (
    <>
      <div className={s.navigation}>
        <Link href={'/cursos/historial/' + attemptId} className={css.textLink}>
          <ArrowLeft size={16} /> Volver a la corrección
        </Link>
      </div>
      <article className={s.sheet}>
        <Seal />
        <header className={s.head}>
          <div>
            <strong>
              LATECH
              <span />
            </strong>
            <small>Escuela del estudio</small>
          </div>
          <span>
            <BadgeCheck size={18} />
            {isLocalCourse() ? 'Muestra local' : 'Formación interna'} · 2026
          </span>
        </header>
        <section className={s.content}>
          <p className={s.caption}>Certificado de aprovechamiento</p>
          <h1>Formación comercial</h1>
          <p>
            Latech deja constancia de que <strong>{name}</strong> ha superado la evaluación de formación
            comercial. El recorrido incluye diagnóstico, escucha, propuesta, demostración, negociación y
            seguimiento de clientes.
          </p>
          <dl className={s.data}>
            <div>
              <dt>Clases</dt>
              <dd>6 de 6</dd>
            </div>
            <div>
              <dt>Test</dt>
              <dd>
                {record.score}/{record.total}
              </dd>
            </div>
            <div>
              <dt>Caso práctico</dt>
              <dd>{record.practice}/10</dd>
            </div>
          </dl>
        </section>
        <footer className={s.row}>
          <div>
            <ScrollText size={23} />
            <span>
              <small>Puebla de la Calzada, Badajoz</small>
              {fmt.format(record.finished)}
            </span>
          </div>
          <span>
            <small>Referencia interna</small>
            {courseReference(attemptId)}
          </span>
        </footer>
      </article>
      <div className={s.tools}>
        <p>Guarda el certificado en horizontal. Solo puedes acceder a él con tu perfil.</p>
        <Download />
      </div>
    </>
  );
}
