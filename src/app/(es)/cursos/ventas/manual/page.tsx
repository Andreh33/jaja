import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { getCommercialId } from '@/lib/curso-auth';
import { QUOTE_CATALOG, formatEUR, QUOTE_TAX_LABEL } from '@/lib/quotes/catalog';
import { fieldGuide, cases, caseIds } from '@/lib/ventas/escenarios';
import Controls from './Controls';
import s from './manual.module.css';

export const dynamic = 'force-dynamic';
export const metadata: Metadata = {
  title: 'Guía de visitas · Escuela Latech',
  robots: { index: false, follow: false },
  referrer: 'no-referrer',
};
const sections = [
  { title: 'Guía completa · 13 hojas', start: 0 },
  { title: 'Primera visita y precio', start: 1 },
  { title: 'Web corporativa', start: 3 },
  { title: 'Tienda online', start: 4 },
  { title: 'TPV y cobros', start: 5 },
  { title: 'Gestión a medida', start: 6 },
  { title: 'Objeciones', start: 7 },
  { title: 'Preguntas frecuentes', start: 11 },
];
function Leaf({
  i,
  title,
  kicker,
  children,
  note,
}: {
  i: number;
  title: string;
  kicker: string;
  children: ReactNode;
  note: string;
}) {
  return (
    <article id={'hoja-' + i} data-leaf={i} className={s.leaf}>
      <header>
        <span>Latech</span>
        <span>Escuela comercial &nbsp; / &nbsp; Guía de visitas</span>
        <span>{String(i).padStart(2, '0')} · 13</span>
      </header>
      <div className={s.intro}>
        <span>{kicker}</span>
        <h2>{title}</h2>
      </div>
      <div className={s.lines}>{children}</div>
      <footer>{note}</footer>
    </article>
  );
}
const choices = ['Una primera visita', 'Ya tiene una agencia', 'Te pide algo muy concreto', 'Tiene prisa'];
const questions = [
  '¿Qué te cuesta averiguar cuando te piden precio?',
  '¿Qué parte te interesa conservar exactamente?',
  '¿Podríamos verlo con un ejemplo inventado?',
  '¿A quién le llega y qué hace en cuanto lo recibe?',
];
const price = QUOTE_CATALOG;
const objectionGroups = [
  'Tiempo, confianza y precio',
  'Garantías, proveedor y estilo',
  'Riesgo y toma de decisiones',
  'Ventas, urgencia y datos',
];
const faqGroups = ['Baja, dominio y correo', 'Alcance, entrega y coste', 'Pagos, gestión y SEO'];

export default async function Manual() {
  if (!(await getCommercialId())) redirect('/cursos');
  return (
    <section className={s.manual}>
      <Controls sections={sections} />
      <Leaf
        i={1}
        kicker="Llegar con un ejemplo"
        title="El primer medio minuto"
        note="Antes del contacto, comprueba el motivo, el canal permitido y cualquier oposición. Si no corresponde, detente."
      >
        <p>
          Preséntate con tu nombre y el de Latech, explica el motivo de la conversación y comprueba si es
          buen momento. Elige una entrada y adáptala a lo que acabas de oír.
        </p>
        {fieldGuide.openers.map(({ sample }, i) => (
          <div key={i}>
            <h3>{choices[i]}</h3>
            <blockquote>«{sample}»</blockquote>
            <p>
              <strong>Si quiere seguir</strong> {questions[i]}
            </p>
          </div>
        ))}
        <div>
          <h3>Proponer una prueba</h3>
          <p>
            «¿Lo miramos el jueves a las diez durante un cuarto de hora? Yo llevo el ejemplo y tú me dices
            quién se encargaría de ese paso.» Deja claro qué se ha acordado y cómo se puede confirmar. Si no
            le interesa, da las gracias y termina.
          </p>
        </div>
      </Leaf>
      <Leaf
        i={2}
        kicker="Una oferta que pueda comparar"
        title="Creación, cuota y alcance"
        note="Referencias del catálogo de propuestas de Latech. Comprueba los importes vigentes y el alcance antes de ofrecer una cifra."
      >
        <p>
          Pregunta dónde está la duda. ¿Le preocupa el desembolso al empezar, la cuota mensual o pagar
          después por algo que creía incluido?
        </p>
        <div>
          <h3>Dos casos orientativos</h3>
          <table>
            <thead>
              <tr>
                <th>Concepto</th>
                <th>Web</th>
                <th>Web con tienda</th>
              </tr>
            </thead>
            <tbody>
              {[
                ['Creación', price.creation.amount, price.creation.amount],
                ['Cuota mensual', price.maintenance.amount, price.maintenance.amount + price.shop.amount],
                ...[1, 12].map((m) => [
                  'Creación y ' + (m === 1 ? 'una cuota' : 'doce cuotas'),
                  price.creation.amount + price.maintenance.amount * m,
                  price.creation.amount + (price.maintenance.amount + price.shop.amount) * m,
                ]),
              ].map(([label, a, b]) => (
                <tr key={label}>
                  <th>{label}</th>
                  <td>{formatEUR(Number(a))}</td>
                  <td>{formatEUR(Number(b))}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            {QUOTE_TAX_LABEL}. El horizonte de doce meses sirve para comparar. No implica permanencia. La
            cuota base incluye alojamiento y mantenimiento.
          </p>
        </div>
        <div>
          <h3>Lo que debe quedar por escrito</h3>
          <p>
            Qué pantallas y contenidos se entregan, quién prepara el material, cuántas revisiones incluye,
            cuándo arranca la cuota, tiempos de respuesta, dominio, licencias, gastos de terceros e
            impuestos. Aclara las condiciones si el cliente se marcha.
          </p>
        </div>
        <div>
          <h3>Cuando piden TPV o gestión a medida</h3>
          <blockquote>
            «Vamos a seguir una operación de principio a fin. Si puedo ver los pasos, el equipo y las
            excepciones, podremos pedir al equipo técnico una valoración realista.»
          </blockquote>
          <p>
            Identifica el programa, versión, equipos, proveedor, integraciones y permisos. Una prueba de
            concepto no confirma compatibilidad ni sustituye una revisión de facturación y cobros.
          </p>
        </div>
        <div>
          <h3>Si otra oferta cuesta menos</h3>
          <p>
            Compara el mismo encargo y lo que se entrega. Propón dos fases si hay una parte que pueda
            esperar. No improvises descuentos.
          </p>
        </div>
      </Leaf>
      {caseIds.map((id, i) => {
        const data = cases[id];
        return (
          <Leaf
            key={id}
            i={3 + i}
            kicker={data.title + ' · ' + data.client}
            title={data.lead}
            note={'Para la siguiente reunión · ' + data.next}
          >
            <p>{data.context} Situación de práctica con datos ficticios.</p>
            {data.turns.map((t, j) => (
              <div key={j}>
                <h3>
                  {j + 1}. {t.line}
                </h3>
                <blockquote>«{t.options[0].said}»</blockquote>
                <p>
                  <strong>Escucha</strong> {t.options[0].answer}
                </p>
              </div>
            ))}
          </Leaf>
        );
      })}
      {objectionGroups.map((title, i) => (
        <Leaf
          key={title}
          i={7 + i}
          title={title}
          kicker={'Objeciones · ' + (i + 1) + ' de 4'}
          note="Deja que conteste a la primera pregunta. El ejemplo de respuesta solo sirve si encaja con su motivo real."
        >
          {fieldGuide.objections.slice(i * 4, i * 4 + 4).map((o) => (
            <div key={o.tag}>
              <h3>{o.client}</h3>
              <blockquote>«{o.ask}»</blockquote>
              <p>{o.sample}</p>
              <p>
                <strong>Comprueba</strong> {o.evidence}
              </p>
              <p className={s.limit}>{o.stop}</p>
            </div>
          ))}
        </Leaf>
      ))}
      {faqGroups.map((title, i) => (
        <Leaf
          key={title}
          i={11 + i}
          title={title}
          kicker={'Preguntas frecuentes · ' + (i + 1) + ' de 3'}
          note="En el taller puedes escuchar cada respuesta y consultar su referencia. Verifica los acuerdos específicos de cada propuesta."
        >
          {fieldGuide.faq.slice(i * 6, i * 6 + 6).map((o) => (
            <div key={o.q}>
              <h3>{o.q}</h3>
              <blockquote>{o.a}</blockquote>
              <p>
                <strong>Antes de confirmarlo</strong> {o.proof}
              </p>
            </div>
          ))}
        </Leaf>
      ))}
    </section>
  );
}
