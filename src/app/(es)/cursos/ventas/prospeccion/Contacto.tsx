'use client';

import { useState } from 'react';
import Link from 'next/link';
import { ArrowRight, ArrowUpRight, Check, RotateCcw } from 'lucide-react';
import { laws, lawNotes, protections, sources } from './field-guide';
import {
  contactOrigins,
  contactPurposes,
  planContact,
  type ContactOrigin,
  type ContactPurpose,
} from '@/lib/ventas/prospeccion';
import s from './prospeccion.module.css';

function References({ items }: { items: readonly number[] }) {
  return (
    <div className={s.refs}>
      {items.map((n) => (
        <a target="_blank" rel="noreferrer" key={n} href={sources[n]}>
          {laws[n]} <ArrowUpRight aria-hidden size={14} />
        </a>
      ))}
    </div>
  );
}

function Checklist({ channel }: { channel: number }) {
  const current = protections[channel];
  const [marks, setMarks] = useState<number[]>([]);
  return (
    <div className={s.checklist}>
      <fieldset>
        <legend>{current.title}</legend>
        {current.rules.map((rule, i) => (
          <label key={i}>
            <input
              type="checkbox"
              checked={marks.includes(i)}
              onChange={() => setMarks((m) => (m.includes(i) ? m.filter((v) => v !== i) : [...m, i]))}
            />
            <span aria-hidden>
              <Check size={17} strokeWidth={3} />
            </span>
            {rule}
          </label>
        ))}
      </fieldset>
      <div className={s.voice}>
        <span>Ensáyalo en voz alta</span>
        <blockquote>{current.line}</blockquote>
        <p>{current.note}</p>
        <Link
          className={s.listen}
          prefetch={false}
          href={
            channel === 1
              ? '/cursos/ventas?via=dudas&buscar=WhatsApp'
              : '/cursos/ventas?via=guia#presentacion'
          }
        >
          {channel === 1 ? 'Ensayar un «Pásamelo por WhatsApp»' : 'Oír cuatro formas de presentarte'}{' '}
          <ArrowRight size={16} aria-hidden />
        </Link>
        <References items={current.refs} />
      </div>
      <div className={s.reset}>
        <p role="status">
          {marks.length} de 3 revisiones.{' '}
          {marks.length === 3
            ? 'Si tienes dudas, para y consulta al responsable.'
            : 'Si falta una, espera antes de contactar.'}
        </p>
        <button type="button" onClick={() => setMarks([])}>
          <RotateCcw aria-hidden size={15} /> Desmarcar
        </button>
      </div>
    </div>
  );
}

const ends = [
  [
    '«Me llaman para pedir una reparación y mandamos a alguien sin saber si podemos atenderla».',
    '«¿El martes a las nueve lo revisamos con quien recoge los avisos? Llevo dos ejemplos inventados. En quince minutos comprobamos qué necesita saber antes de mandar al técnico».',
    'Si acepta, confirma la hora y quién participa. Anota el objetivo y el canal que ha autorizado.',
  ],
  [
    '«Ahora no puedo, tengo la tienda llena. Llámame el jueves por la tarde».',
    '«Claro. ¿A las cinco en este mismo número, para revisar solo la tienda? Si te va mal, lo dejamos aquí».',
    'Espera a que confirme. Si no acuerda otra hora, no presupongas una cita ni cambies a WhatsApp.',
  ],
  [
    '«Solo quería ver el ejemplo. No quiero que me llaméis más».',
    '«Entendido. Dejamos aquí la llamada. Tomo nota para que no volvamos a llamarte. Gracias por tu tiempo».',
    'Tramita la oposición y cancela las tareas pendientes según el procedimiento del equipo. No intentes obtener una cita ni cambies de canal.',
  ],
];
function CallEnd() {
  const [choice, select] = useState(0);
  return (
    <details className={s.detail}>
      <summary>Cómo terminar una llamada solicitada</summary>
      <div>
        <p>
          Tras el saludo y los avisos, has preguntado qué pasó con la última consulta. Escucha su respuesta
          antes de proponer nada.
        </p>
        <div role="group" aria-label="Respuesta del cliente" className={s.methods}>
          {['Quiere verlo', 'Ahora no puede', 'Pide que pares'].map((name, i) => (
            <button type="button" key={name} onClick={() => select(i)} aria-pressed={i === choice}>
              {name}
            </button>
          ))}
        </div>
        <div className={s.voice} aria-live="polite">
          <p>{ends[choice][0]}</p>
          <blockquote>{ends[choice][1]}</blockquote>
          <p>{ends[choice][2]}</p>
        </div>
      </div>
    </details>
  );
}
function ChannelPractice() {
  const [origin, chooseOrigin] = useState<ContactOrigin>('open');
  const [purpose, choosePurpose] = useState<ContactPurpose>('question');
  const advice = planContact(origin, purpose);
  const canAsk = origin === 'open' || origin === 'call';
  return (
    <details className={s.detail}>
      <summary>¿Qué vía elegirías para este caso?</summary>
      <div className={s.guide}>
        <div>
          <label>
            ¿Cómo empezó el contacto?
            <select value={origin} onChange={(e) => chooseOrigin(e.target.value as ContactOrigin)}>
              {contactOrigins.map(([id, text]) => (
                <option key={id} value={id}>
                  {text}
                </option>
              ))}
            </select>
          </label>
          {canAsk && (
            <label>
              ¿Qué te falta por comprobar?
              <select value={purpose} onChange={(e) => choosePurpose(e.target.value as ContactPurpose)}>
                {contactPurposes.map(([id, text]) => (
                  <option key={id} value={id}>
                    {text}
                  </option>
                ))}
              </select>
            </label>
          )}
        </div>
        <div role="status" aria-atomic="true" className={s.advice}>
          <h3>{advice.title}</h3>
          <p>{advice.step}</p>
          {advice.sample && <blockquote>{advice.sample}</blockquote>}
        </div>
      </div>
    </details>
  );
}

export default function Contacto() {
  const [channel, setChannel] = useState(0);
  return (
    <section id="comprobaciones" className={s.part} aria-labelledby="contact-title">
      <h2 id="contact-title">Antes de contactar</h2>
      <p>
        Elige una vía. Marca lo que hayas comprobado para un caso ficticio. Cambiar de vía reinicia la
        lista. Esta práctica no autoriza contactos reales.
      </p>
      <div className={s.manual}>
        <div role="group" aria-label="Vía de contacto" className={s.methods}>
          {protections.map(({ method }, i) => (
            <button type="button" key={method} aria-pressed={i === channel} onClick={() => setChannel(i)}>
              {method}
            </button>
          ))}
        </div>
        <Checklist key={channel} channel={channel} />
      </div>
      <p className={s.note}>
        España · Revisado el 21 de diciembre de 2026. Contrasta cada campaña con la normativa vigente y con
        el responsable de protección de datos.
      </p>
      <ChannelPractice />
      <CallEnd />
      {lawNotes.map((item) => (
        <details key={item.question} className={s.detail}>
          <summary>{item.question}</summary>
          <div>
            <p>{item.copy}</p>
            <References items={item.refs} />
          </div>
        </details>
      ))}
    </section>
  );
}
