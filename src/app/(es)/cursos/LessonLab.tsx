'use client';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { useVoice } from './_components/CoachVoice';
import { Needs, Opportunity, Visit, Budget, Plan, Soundcheck, Version } from './_components/LabVisuals';
import {
  ArrowRight,
  ArrowUpRight,
  Check,
  ChevronRight,
  Clock3,
  CircleCheck,
  RotateCcw,
  Send,
  User,
  Volume2,
  VolumeX,
  CirclePause,
} from 'lucide-react';
import { collections, encodeScreen, slots } from '@/lib/showroom';
import { formatEUR, QUOTE_CATALOG, QUOTE_TAX_LABEL } from '@/lib/quotes/catalog';
import {
  CHANGES,
  CONTACT,
  DIAGNOSIS,
  CRM_FIELDS,
  LABS,
  OFFERS,
  EXTRAS,
  PHASES,
  estimate,
  chooseExtra,
  type Extra,
} from '@/lib/curso-lab';
import css from './classroom.module.css';
import styles from './lab.module.css';

function Diagnosis({ restart }: Props) {
  const [picked, setPicked] = useState<number[]>([]);
  const done = picked.length === 3;
  const facts = picked.map((i) => DIAGNOSIS[i].fact).filter(Boolean);
  return (
    <Station order={0} restart={restart} visual={<Needs picked={picked} />}>
      <p className={styles.quote}>«Me gustaría que la web del colegio pareciera más moderna».</p>
      <div className={styles.record} aria-live="polite">
        {picked.map((i) => (
          <div key={i}>
            <strong>{DIAGNOSIS[i].question}</strong>
            <p>{DIAGNOSIS[i].answer}</p>
          </div>
        ))}
      </div>
      {!done ? (
        <div className={styles.options}>
          <strong>Pregunta {picked.length + 1} de 3</strong>
          {DIAGNOSIS.map(({ question }, i) =>
            picked.includes(i) ? null : (
              <button type="button" key={i} onClick={() => setPicked([...picked, i])}>
                {question}
                <ChevronRight size={17} />
              </button>
            ),
          )}
        </div>
      ) : (
        <div role="status" className={styles.evaluation}>
          <strong className={facts.length === 3 ? css.success : css.warning}>
            Has identificado {facts.length} de las 3 claves
          </strong>
          {DIAGNOSIS.map(({ fact, question }) =>
            !fact ? null : (
              <p key={fact}>{facts.includes(fact) ? '✓ ' + fact : 'Falta preguntar «' + question + '»'}</p>
            ),
          )}
          <p>
            {facts.length === 3
              ? 'Propón revisar el recorrido de admisión con secretaría antes de presentar a dirección.'
              : 'Los colores y las referencias ayudan en la fase de diseño. Repite el ensayo y prioriza el problema, la tarea y la decisión.'}
          </p>
        </div>
      )}
    </Station>
  );
}

function Call({ restart, audio }: Props) {
  const voice = useVoice('modulo-1-voz-');
  const [speakNext, setSpeakNext] = useState(false);
  const [log, setLog] = useState<{ step: number; reply: number }[]>([]);
  const last = log.at(-1);
  const recent = last ? CONTACT[last.step].replies[last.reply] : undefined;
  const step = last ? recent?.next : 0;
  const latestClip = last ? 1 + last.step * 2 + last.reply : 0;
  return (
    <Station order={1} restart={restart} visual={<Soundcheck log={log} ended={step === undefined} />}>
      {audio && (
        <>
          {voice.audio}
          <div className={styles.listen}>
            <button type="button" className={css.textLink} onClick={() => voice.toggle(latestClip)}>
              {voice.active !== null ? (
                <>
                  <CirclePause size={16} /> Detener audio
                </>
              ) : (
                <>
                  <Volume2 size={16} /> Escuchar a Marcos
                </>
              )}
            </button>
            <button
              type="button"
              aria-pressed={speakNext}
              onClick={() => {
                if (!speakNext) voice.speak(latestClip);
                else voice.stop();
                setSpeakNext(!speakNext);
              }}
            >
              {speakNext ? <Volume2 size={14} /> : <VolumeX size={14} />} Voz en la llamada
            </button>
          </div>
        </>
      )}
      <div className={styles.record} aria-live="polite">
        <p className={styles.quote}>{CONTACT[0].client}</p>
        {log.map((row) => {
          const reply = CONTACT[row.step].replies[row.reply];
          return (
            <div key={row.step}>
              <strong>{reply.text}</strong>
              <p>Marcos · {reply.answer}</p>
            </div>
          );
        })}
      </div>
      {recent && (
        <div className={styles.evaluation} role="status">
          <strong>{step === undefined ? 'Fin de la llamada' : 'Pista del equipo'}</strong>
          <p>{recent.advice}</p>
        </div>
      )}
      {step !== undefined && (
        <div className={styles.options}>
          <strong>Tu respuesta</strong>
          {CONTACT[step].replies.map((reply, i) => (
            <button
              type="button"
              key={reply.text}
              onClick={() => {
                if (audio && speakNext) voice.speak(1 + step * 2 + i);
                else voice.stop();
                setLog([...log, { step, reply: i }]);
              }}
            >
              {reply.text}
              <Send size={16} />
            </button>
          ))}
        </div>
      )}
    </Station>
  );
}

function Quote({ restart }: Props) {
  const [example, setExample] = useState(0);
  const [selected, setSelected] = useState<Extra[]>([]);
  const [months, setMonths] = useState(3);
  const [checked, setChecked] = useState(false);
  const { monthly, once, missing, surplus } = estimate(selected, example);
  const valid = !missing.length && !surplus.length;
  return (
    <Station
      order={2}
      restart={restart}
      visual={<Budget once={once} monthly={monthly} selected={selected} months={months} choose={setMonths} />}
    >
      <div className={styles.tabs}>
        {OFFERS.map((offer, i) => (
          <button
            key={i}
            aria-pressed={i === example}
            type="button"
            onClick={() => {
              setExample(i);
              setChecked(false);
            }}
          >
            {offer.title}
          </button>
        ))}
      </div>
      <p className={styles.quote}>«{OFFERS[example].brief}»</p>
      <div className={styles.bill}>
        <div>
          <span>Creación de la web</span>
          <strong>{formatEUR(once)}</strong>
        </div>
        <div>
          <span>{QUOTE_CATALOG.maintenance.name}</span>
          <strong>{formatEUR(QUOTE_CATALOG.maintenance.amount)}/mes</strong>
        </div>
        {EXTRAS.map((key) => (
          <button
            type="button"
            key={key}
            aria-pressed={selected.includes(key)}
            onClick={() => {
              setSelected(chooseExtra(selected, key));
              setChecked(false);
            }}
          >
            <span>
              <i>{selected.includes(key) && <Check size={14} />}</i>
              {QUOTE_CATALOG[key].name}
            </span>
            <strong>+{formatEUR(QUOTE_CATALOG[key].amount)}/mes</strong>
          </button>
        ))}
      </div>
      <small className={styles.hint}>
        Elige un único canal si te han pedido un agente de IA. Al cambiar de canal se sustituye el anterior.
      </small>
      <div className={styles.totals} aria-live="polite">
        <div>
          <small>Pago inicial</small>
          <strong>{formatEUR(once)}</strong>
        </div>
        <div>
          <small>Cuota al mes</small>
          <strong key={monthly}>{formatEUR(monthly)}</strong>
        </div>
      </div>
      <small>
        {QUOTE_TAX_LABEL}. Calculado con el catálogo de presupuestos del estudio. Solo para practicar.
      </small>
      <div className={css.actions}>
        <button type="button" className={css.cta} onClick={() => setChecked(true)}>
          Revisar propuesta <ArrowRight size={15} />
        </button>
      </div>
      {checked && (
        <div role="status" className={styles.evaluation}>
          <strong className={valid ? css.success : css.warning}>
            {valid ? 'Las partidas encajan con la petición' : 'Ajusta el alcance'}
          </strong>
          {missing.map((k) => (
            <p key={k}>Falta incluir «{QUOTE_CATALOG[k].name}».</p>
          ))}
          {surplus.map((k) => (
            <p key={k}>Separa «{QUOTE_CATALOG[k].name}» como opción. El negocio no lo ha pedido.</p>
          ))}
          <p>{OFFERS[example].pending}</p>
          <p>
            En {months === 1 ? 'el primer mes' : months + ' meses'}, el total sería de{' '}
            {formatEUR(once + monthly * months)} antes de IVA.
          </p>
        </div>
      )}
    </Station>
  );
}

function Homes({ restart }: Props) {
  const [pair, setPair] = useState<number[]>([0, 1]);
  const [slot, setSlot] = useState<0 | 1 | 2>(0);
  const [show, setShow] = useState(false);
  const homes = collections.vivienda.items;
  const valid = pair.length === 2 && pair.every((i) => homes[i][4] === '3');
  const ids = pair.map((i) => homes[i][2]).join(' + ');
  return (
    <Station order={3} restart={restart} visual={<Visit pair={pair} slot={slot} />}>
      <strong>Viviendas seleccionadas · {pair.length}/2</strong>
      <p className={styles.instruction}>
        Elige otro piso para cambiar la segunda referencia. También puedes quitar cualquiera de los dos.
      </p>
      <div className={styles.properties}>
        {homes.map(([name, , ref, surface, rooms, outdoor], i) => {
          const chosen = pair.includes(i);
          return (
            <button
              key={ref}
              type="button"
              aria-pressed={chosen}
              onClick={() => {
                setPair(chosen ? pair.filter((p) => p !== i) : [...pair.slice(0, 1), i]);
                setShow(false);
              }}
            >
              <span>
                {name}
                {chosen ? <Check size={16} /> : <span>+</span>}
              </span>
              <Plan index={i} />
              <strong>
                {ref} · {surface}
              </strong>
              <small>
                {rooms} {rooms === '1' ? 'dormitorio' : 'dormitorios'} · {outdoor}
              </small>
            </button>
          );
        })}
      </div>
      <small className={styles.hint}>Planos ilustrativos de ejemplo, sin escala.</small>
      <strong className={styles.slot}>
        <Clock3 size={15} /> Preferencia de visita
      </strong>
      <div className={styles.tabs + ' ' + styles.schedule}>
        {slots.map((s, i) => (
          <button
            type="button"
            aria-pressed={i === slot}
            key={s}
            onClick={() => {
              setSlot(i as 0 | 1 | 2);
              setShow(false);
            }}
          >
            {s}
          </button>
        ))}
      </div>
      <button type="button" className={css.cta} disabled={pair.length !== 2} onClick={() => setShow(true)}>
        Preparar visita <ArrowRight size={15} />
      </button>
      {show && pair.length === 2 && (
        <div className={styles.evaluation} role="status">
          <strong className={valid && slot === 2 ? css.success : css.warning}>
            {valid && slot === 2 ? 'Listo para la demo' : 'Revisa la selección'}
          </strong>
          <p>
            El agente recibiría las referencias {ids}. Preferencia de visita · {slots[slot].toLowerCase()}. La
            disponibilidad está por confirmar.
          </p>
          {!valid && <p>Comprueba que ambos pisos tengan tres dormitorios.</p>}
          {slot !== 2 && <p>La familia ha pedido ir por la tarde.</p>}
          <Link
            href={
              '/demo/' +
              encodeScreen({ scene: 'vivienda', left: pair[0], right: pair[1], side: 'compare', slot })
            }
            target="_blank"
            rel="noreferrer"
            className={css.textLink}
          >
            Ver esta pareja en la tele <ArrowUpRight size={16} />
          </Link>
        </div>
      )}
    </Station>
  );
}

function Terms({ restart }: Props) {
  const [decisions, setDecisions] = useState<Record<number, number>>({});
  const [active, setActive] = useState(0);
  const item = CHANGES[active];
  const correct = CHANGES.filter((change, i) => change.phase === decisions[i]).length;
  const choice = decisions[active];
  const done = Object.keys(decisions).length === CHANGES.length;
  return (
    <Station order={4} restart={restart} visual={<Version decisions={decisions} active={active} />}>
      <div className={styles.numbers}>
        {CHANGES.map((row, i) => (
          <button
            type="button"
            aria-label={'Punto ' + (i + 1)}
            aria-current={active === i ? 'step' : undefined}
            key={i}
            onClick={() => setActive(i)}
          >
            {row.phase === decisions[i] ? <Check size={16} /> : i + 1}
          </button>
        ))}
      </div>
      <p className={styles.quote}>{item.fact}</p>
      <div className={styles.options}>
        {PHASES.map((t, i) => (
          <button
            type="button"
            key={t}
            aria-pressed={choice === i}
            onClick={() => setDecisions({ ...decisions, [active]: i })}
          >
            {t}
            <ChevronRight size={16} />
          </button>
        ))}
      </div>
      {choice !== undefined && (
        <div role="status" className={styles.evaluation}>
          <strong className={choice === item.phase ? css.success : css.warning}>
            {choice === item.phase ? 'Bien clasificado' : 'Revisa el punto'}
          </strong>
          <p>{item.help}</p>
          {done && (
            <p>
              Has clasificado bien {correct} de {CHANGES.length} puntos.
            </p>
          )}
          {correct < CHANGES.length && (
            <button
              type="button"
              className={css.textLink}
              onClick={() =>
                setActive(
                  active < CHANGES.length - 1
                    ? active + 1
                    : CHANGES.findIndex((r, i) => r.phase !== decisions[i]),
                )
              }
            >
              {active === CHANGES.length - 1 ? 'Volver al pendiente' : 'Siguiente punto'}{' '}
              <ArrowRight size={16} />
            </button>
          )}
        </div>
      )}
    </Station>
  );
}

function Handoff({ restart }: Props) {
  const [values, setValues] = useState<Record<number, number>>({});
  const [opened, setOpened] = useState<number | null>(null);
  const [graded, setGraded] = useState(false);
  const correct = CRM_FIELDS.filter((row, i) => row.correct === values[i]).length;
  const valid = correct === CRM_FIELDS.length;
  const left = CRM_FIELDS.length - Object.keys(values).length;
  return (
    <Station order={5} restart={restart} visual={<Opportunity values={values} graded={graded} />}>
      <div className={styles.customer}>
        <User size={23} />
        <div>
          <strong>Horizonte Inmuebles</strong>
          <small>Contacto ficticio · Marta</small>
        </div>
      </div>
      <p className={styles.quote}>
        «El martes os mando por correo dos fichas inventadas y el nombre del CRM. Llamadme el jueves
        a las diez. Estaré con gerencia y queremos ver cómo recibiría cada oficina las referencias
        que le corresponden».
      </p>
      <div className={styles.fields}>
        {CRM_FIELDS.map((row, i) => (
          <div key={row.name}>
            <strong id={'crm-label-' + i}>{row.name}</strong>
            <button
              id={'crm-value-' + i}
              type="button"
              aria-labelledby={'crm-label-' + i + ' crm-value-' + i}
              aria-controls={'crm-choices-' + i}
              aria-expanded={opened === i}
              onClick={() => setOpened(opened === i ? null : i)}
            >
              {row.choices[values[i]] ?? 'Elige una opción'}
              <ChevronRight size={17} />
            </button>
            <div id={'crm-choices-' + i} hidden={opened !== i}>
              {row.choices.map((choice, j) => (
                <button
                  type="button"
                  key={choice}
                  aria-pressed={values[i] === j}
                  onClick={() => {
                    setValues({ ...values, [i]: j });
                    setGraded(false);
                    setOpened(null);
                    document.getElementById('crm-value-' + i)?.focus({ preventScroll: true });
                  }}
                >
                  {choice}
                </button>
              ))}
            </div>
            {graded && row.correct !== values[i] && <span className={css.warning}>{row.help}</span>}
          </div>
        ))}
      </div>
      <button type="button" disabled={left > 0} onClick={() => setGraded(true)} className={css.cta}>
        {left > 0 ? (left === 1 ? 'Falta un campo' : 'Faltan ' + left + ' campos') : 'Comprobar ficha'}{' '}
        <CircleCheck size={15} />
      </button>
      {graded && (
        <div role="status" className={styles.evaluation}>
          <strong className={valid ? css.success : css.warning}>
            {valid ? 'La ficha está lista para el relevo' : correct + ' de 5 campos correctos'}
          </strong>
          <p>
            {valid
              ? 'Has separado la petición, las tareas y lo que queda por confirmar. El siguiente compañero sabe qué hacer el jueves.'
              : 'Revisa las notas junto a los campos que debes corregir.'}
          </p>
        </div>
      )}
    </Station>
  );
}

type Props = { restart: () => void; audio?: boolean };
function Station({
  order,
  restart,
  visual,
  children,
}: Props & { order: number; visual: ReactNode; children: ReactNode }) {
  const info = LABS[order];
  return (
    <div className={styles.workbench}>
      <div className={styles.brief}>
        <p className={css.indexLine}>{order === 2 ? 'Pizarra del vídeo' : 'Ensayo interactivo'}</p>
        <h2>{info.title}</h2>
        <p>{info.task}</p>
        <small>
          Actividad opcional con datos ficticios. El ensayo se reinicia al salir y no afecta a tu nota.
        </small>
        <div className={styles.visual}>{visual}</div>
      </div>
      <div className={styles.console}>
        <div className={styles.head}>
          <span>
            <i />
            {info.label}
          </span>
          <button type="button" className={css.textLink} onClick={restart}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}

const exercises = [Diagnosis, Call, Quote, Homes, Terms, Handoff];
export default function LessonLab({ order, audio }: { order: number; audio: boolean }) {
  const [count, setCount] = useState(0);
  const Exercise = exercises[order];
  return (
    <section id="ensayo" className={styles.lab}>
      <Exercise key={count} audio={audio} restart={() => setCount((c) => c + 1)} />
    </section>
  );
}
