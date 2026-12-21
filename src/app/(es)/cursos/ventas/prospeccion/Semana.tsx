'use client';

import Image from 'next/image';
import Link from 'next/link';
import { salesUrl } from '@/lib/ventas/routing';
import { ArrowDown, ArrowLeft, ArrowRight, ArrowUpRight, MapPin, Printer } from 'lucide-react';
import { useRef, useState } from 'react';
import { week, sources } from './field-guide';
import Rehearse from '../Rehearse';
import s from './prospeccion.module.css';

const skills = {
  web: 'web corporativa',
  shop: 'tienda online',
  tpv: 'TPV y cobros',
  ops: 'gestión a medida',
};

function Reply({ item }: { item: (typeof week)[number] }) {
  return (
    <div className={s.reply}>
      <h4>¿Y si te responde así?</h4>
      <p>
        Contesta primero en voz alta. Abre cada frase para comparar tu respuesta con una propuesta del
        equipo. Las dos situaciones son ficticias.
      </p>
      {item.replies.map(({ cue, reply, reason }) => (
        <details className={s.detail} name="respuesta-de-visita" key={cue}>
          <summary>{cue}</summary>
          <div>
            <blockquote>{reply}</blockquote>
            <p>{reason}</p>
            <Link href={salesUrl('ensayo', item.practice)} prefetch={false}>
              Ensayar una venta de {skills[item.practice]}
            </Link>
          </div>
        </details>
      ))}
    </div>
  );
}

function OneMinute({ item }: { item: (typeof week)[number] }) {
  const [expanded, setExpanded] = useState(false);
  const [review, check] = useState(false);
  return (
    <details className={s.detail} onToggle={(e) => setExpanded(e.currentTarget.open)}>
      <summary>Prueba de un minuto · {item.subject}</summary>
      <div>
        <p>{item.task}</p>
        {expanded && <Rehearse seconds={60} onDone={() => check(true)} />}
        <details className={s.assess} open={review} onToggle={(e) => check(e.currentTarget.open)}>
          <summary>Revisar mi intervención</summary>
          {item.review.map((task) => (
            <label key={task}>
              <input type="checkbox" />
              {task}
            </label>
          ))}
        </details>
      </div>
    </details>
  );
}

export default function Semana() {
  const [index, choose] = useState(0);
  const timeline = useRef<HTMLDivElement>(null);
  const stop = week[index];
  function moveTo(i: number, scroll: boolean) {
    if (i < 0 || i >= week.length) return;
    choose(i);
    const group = timeline.current;
    group?.querySelectorAll('button')[i]?.focus({ preventScroll: true });
    if (scroll && group)
      window.scrollBy({ top: group.getBoundingClientRect().top - 18, behavior: 'smooth' });
  }
  return (
    <section id="semana" aria-labelledby="semana-title" className={s.week}>
      <header className={s.start}>
        <h2 id="semana-title">Tu primera semana en la calle</h2>
        <button type="button" className={s.print} onClick={() => window.print()}>
          <Printer size={17} aria-hidden />
          Imprimir guía de campo
        </button>
      </header>
      <nav aria-label="Ir a la práctica de prospección" className={s.links}>
        <a href="#comprobaciones">
          <span className={s.jumpDesktop}>Antes de contactar</span>
          <span className={s.jumpMobile}>Contacto</span> <ArrowDown size={16} aria-hidden />
        </a>
        <a href="#decisiones">
          12 decisiones <ArrowDown size={16} aria-hidden />
        </a>
        <a href="#costes">
          <span className={s.jumpDesktop}>Comparar costes</span>
          <span className={s.jumpMobile}>Costes</span> <ArrowDown size={16} aria-hidden />
        </a>
      </nav>

      <div
        ref={timeline}
        className={s.timeline}
        role="group"
        aria-label="Elige un día de práctica"
        onKeyDown={(e) => {
          const current = Array.from(e.currentTarget.querySelectorAll('button')).findIndex(
            (b) => b === e.target,
          );
          if (current < 0) return;
          const keys: Record<string, number> = {
            ArrowRight: current + 1,
            ArrowLeft: current - 1,
            Home: 0,
            End: week.length - 1,
          };
          const destination = keys[e.key];
          if (typeof destination === 'number') {
            e.preventDefault();
            moveTo(destination, false);
          }
        }}
      >
        <i aria-hidden className={s.marker} style={{ transform: 'translateX(' + 100 * index + '%)' }} />
        {week.map(({ day, subject }, i) => (
          <button
            type="button"
            key={day}
            aria-label={day + ' · ' + subject}
            aria-pressed={i === index}
            onClick={() => choose(i)}
          >
            <span>
              {day.slice(0, 3)}
              <span className={s.suffix}>{day.slice(3)}</span>
            </span>
            <small>{subject}</small>
          </button>
        ))}
      </div>
      <article className={s.day} aria-live="polite" aria-atomic="true">
        <div className={s.visual}>
          <a
            key={stop.image}
            href={stop.link}
            target="_blank"
            rel="noreferrer"
            aria-label={'Abrir ' + stop.caption + ' en otra pestaña'}
          >
            <Image
              src={stop.image}
              fill
              alt=""
              sizes="(max-width: 760px) 91vw, (max-width: 1230px) 40vw, 495px"
              loading="eager"
            />
            <span>
              {stop.caption} <ArrowUpRight size={20} aria-hidden />
            </span>
          </a>
          <p>{stop.result}</p>
        </div>
        <div className={s.scene} key={stop.day}>
          <span className={s.place}>
            <MapPin size={16} aria-hidden />
            {stop.day} · {stop.place}
          </span>
          <h3>{stop.title}</h3>
          <p>{stop.action}</p>
          <blockquote>{stop.say}</blockquote>
          <p className={s.limit}>{stop.stop}</p>
        </div>
      </article>
      <Reply key={stop.day} item={stop} />
      <OneMinute key={'minute-' + stop.day} item={stop} />
      <div className={s.pager} role="group" aria-label="Seguir con la semana">
        {index > 0 && (
          <button type="button" onClick={() => moveTo(index - 1, true)}>
            <ArrowLeft aria-hidden size={16} /> Volver al {week[index - 1].day.toLowerCase()}
          </button>
        )}
        {index + 1 < week.length ? (
          <button type="button" onClick={() => moveTo(index + 1, true)}>
            Pasar al {week[index + 1].day.toLowerCase()} <ArrowRight aria-hidden size={16} />
          </button>
        ) : (
          <a href="#comprobaciones">
            Elegir canal <ArrowDown aria-hidden size={16} />
          </a>
        )}
      </div>
      <details className={s.detail}>
        <summary>¿Dónde buscar una primera reunión en las Vegas Bajas?</summary>
        <div>
          <p>
            En Puebla, consulta la actividad del{' '}
            <a href={sources[14]} target="_blank" rel="noreferrer">
              vivero de empresas
            </a>
            . En Montijo mira qué encuentros hay previstos.{' '}
            <a href={sources[12]} target="_blank" rel="noreferrer">
              Un Café con AEM
            </a>{' '}
            ya se celebró. En Badajoz comprueba el acceso a las actividades del{' '}
            <a href={sources[13]} target="_blank" rel="noreferrer">
              Club Cámara
            </a>{' '}
            antes de ir.
          </p>
          <p>
            Propón al organizador una prueba de diez minutos. Una ferretería te enseña una broca. Tú
            intentas averiguar desde el móvil si sirve para azulejo. Pregunta cómo lo explican en el
            mostrador y ofrece una cita a quien quiera repetir el ejercicio con su producto. Deja el enlace
            para{' '}
            <a href="/contacto#visita" target="_blank" rel="noreferrer">
              visitar el estudio
            </a>
            .
          </p>
          <p>
            En tu zona, compara dos situaciones. ¿Cómo enseña su trabajo un negocio pequeño? ¿Dónde repite
            datos uno con web y catálogo? Según la{' '}
            <a href={sources[11]} target="_blank" rel="noreferrer">
              encuesta TIC del INE del primer trimestre de 2026
            </a>
            , entre las empresas españolas conectadas tenía web el 36,2 % de las de menos de diez empleados
            y el 82,9 % de las demás. En Extremadura, para las conectadas de diez o más, el dato era del 79
            %. Cada empresa tendrá que decirte si hay algo que resolver.
          </p>
        </div>
      </details>
    </section>
  );
}
