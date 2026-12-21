'use client';

import { useState } from 'react';
import { RotateCcw } from 'lucide-react';
import {
  channels,
  comparePilot,
  evaluatePilot,
  example,
  fields,
  formats,
  labels,
  practiceMargin,
  type Entries,
  type Field,
  type Format,
  type PilotResults,
} from '@/lib/ventas/prospeccion';
import s from './prospeccion.module.css';
import c from './costes.module.css';

const stats = [
  ['cost', 'Coste comercial'],
  ['meetingCost', 'Por reunión'],
  ['qualifiedCost', 'Por cualificada'],
  ['signedCost', 'Por firma'],
  ['requiredMargin', 'Por cobro'],
] as const;
const eur = new Intl.NumberFormat('es-ES', {
  style: 'currency',
  currency: 'EUR',
  minimumFractionDigits: 0,
});
const eurWithCents = new Intl.NumberFormat('es-ES', { style: 'currency', currency: 'EUR' });
function money(value: number | null) {
  if (value === null) return '—';
  return value % 100 === 0 ? eur.format(value / 100) : eurWithCents.format(value / 100);
}

function compareText(call: PilotResults, visit: PilotResults, delta: ReturnType<typeof comparePilot>) {
  if (!delta.sameSize)
    return 'Compara el mismo número de citas previstas en ambos grupos, con un mínimo de una por grupo.';
  if (!call.paid && !visit.paid)
    return 'Aún no hay cobros. De momento solo puedes comparar los costes de captación.';
  if (delta.net === 0) return 'Ambos grupos dejan el mismo margen tras el coste comercial.';
  const ahead = delta.net > 0 ? 'Las visitas' : 'Las llamadas';
  const difference = money(Math.abs(delta.net));
  if (call.net < 0 && visit.net < 0)
    return 'Ambos grupos pierden dinero. ' + ahead + ' pierden ' + difference + ' menos.';
  return ahead + ' dejan ' + difference + ' más en este ejercicio.';
}

function Balance({ call, visit }: { call: PilotResults; visit: PilotResults }) {
  const delta = comparePilot(call, visit);
  const max = Math.max(1, Math.abs(call.net), Math.abs(visit.net));
  const loss = call.net < 0 || visit.net < 0;
  const wide = stats.some(([stat]) => [call[stat], visit[stat]].some((n) => money(n).length > 10));
  return (
    <div className={c.results}>
      <h3>Margen tras la captación</h3>
      <div className={c.bars}>
        {formats.map((ch) => {
          const { net } = ch === 'call' ? call : visit;
          return (
            <div key={ch} className={c.bar}>
              <div>
                <span>{channels[ch]}</span>
                <strong>{money(net)}</strong>
              </div>
              <div aria-hidden className={c.track} data-loss={loss}>
                <i
                  style={{
                    width: (Math.abs(net) / max) * (loss ? 50 : 100) + '%',
                    left: (loss ? 50 : 0) + '%',
                    transform: net < 0 ? 'translateX(-100%)' : 'none',
                  }}
                  data-negative={net < 0}
                />
              </div>
            </div>
          );
        })}
      </div>
      <p className={c.summary} aria-live="polite" aria-atomic="true">
        {compareText(call, visit, delta)}
        {delta.incremental !== null &&
          ' El coste adicional por cada firma extra en las visitas es de ' + money(delta.incremental) + '.'}
        {delta.pending > 0 &&
          ' Solo cuentan los cobros completos. ' +
            (delta.pending === 1
              ? 'Queda una firma pendiente de cobro.'
              : 'Hay ' + delta.pending + ' firmas pendientes de cobro.')}
      </p>
      {delta.sharedMargin !== null && (
        <p className={c.threshold}>
          Si cada contrato cobrado dejara el mismo margen en ambas vías, las visitas necesitarían al menos{' '}
          <b>{money(delta.sharedMargin)} por contrato</b> para igualar o superar a las llamadas.
        </p>
      )}
      <table className={c.breakdown} data-wide={wide}>
        <caption className="sr-only">Costes por vía</caption>
        <thead>
          <tr>
            <th scope="col">Coste</th>
            <th scope="col">Llamadas</th>
            <th scope="col">Visitas</th>
          </tr>
        </thead>
        <tbody>
          {stats.map(([stat, label]) => (
            <tr key={stat}>
              <th scope="row">{label}</th>
              <td>
                <span aria-hidden>Llamadas</span>
                {money(call[stat])}
              </td>
              <td>
                <span aria-hidden>Visitas</span>
                {money(visit[stat])}
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className={c.foot}>
        El coste por cobro indica el margen medio necesario para recuperar la captación. Redondeamos ese
        mínimo al céntimo superior si es necesario. El guion indica que no hay casos.
      </p>
    </div>
  );
}

function MarginExercise() {
  const [amount, setAmount] = useState(250);
  const [pending, setPending] = useState(false);
  const result = practiceMargin(amount * 100, pending);
  const from = practiceMargin(0, pending);
  const to = practiceMargin(30000, pending);
  // Fixed axes make the effect of an unpaid contract visible. The example runs from
  // -210 € with no income to 390 € when each of two collected sales contributes 300 €.
  const x = (value: number) => 57 + value * 1.36;
  const y = (cents: number) => 161 - cents / 300;
  const difference = Math.abs(result.difference);
  return (
    <section className={c.challenge} aria-labelledby="profit-challenge">
      <div>
        <h3 id="profit-challenge">¿En qué punto empatan?</h3>
        <p>
          En el ejemplo inicial las llamadas cuestan 60 € y dan una venta. Las visitas cuestan 210 € y dan
          dos. Mueve el margen común hasta que las dos vías dejen lo mismo. Luego retrasa el segundo cobro.
        </p>
        <label className={c.rangeLabel} htmlFor="profit-range">
          Margen por contrato <b aria-hidden>{money(amount * 100)}</b>
        </label>
        <input
          id="profit-range"
          type="range"
          min="0"
          max="300"
          step="5"
          aria-valuetext={money(amount * 100)}
          value={amount}
          onChange={(e) => setAmount(Number(e.target.value))}
        />
        <div className={c.presets} role="group" aria-label="Probar otro margen">
          {[100, 150, 250].map((n) => (
            <button type="button" aria-pressed={amount === n} onClick={() => setAmount(n)} key={n}>
              {money(n * 100)}
            </button>
          ))}
        </div>
        <label className={c.pending}>
          <input type="checkbox" checked={pending} onChange={(e) => setPending(e.target.checked)} />
          Deja pendiente el segundo cobro de las visitas.
        </label>
      </div>
      <figure className={c.plot}>
        <figcaption className={c.key}>
          <div>
            Llamadas <b>{money(result.callNet)}</b>
          </div>
          <div>
            Visitas <b>{money(result.visitNet)}</b>
          </div>
        </figcaption>
        <svg viewBox="0 0 485 274" aria-hidden="true">
          {[-200, 0, 200, 400].map((v) => (
            <g key={v}>
              <line
                x1={x(0)}
                x2={x(300)}
                y1={y(v * 100)}
                y2={y(v * 100)}
                stroke={v === 0 ? '#6a8c9a' : '#263e4d'}
              />
              <text x="47" y={y(v * 100) + 5} textAnchor="end">
                {v}
              </text>
            </g>
          ))}
          {[0, 75, 150, 225, 300].map((v) => (
            <text key={v} x={x(v)} y="260" textAnchor="middle">
              {v} €
            </text>
          ))}
          <path
            d={'M ' + x(0) + ' ' + y(from.callNet) + ' L ' + x(300) + ' ' + y(to.callNet)}
            stroke="var(--sky)"
            strokeWidth="3"
          />
          <path
            d={'M ' + x(0) + ' ' + y(from.visitNet) + ' L ' + x(300) + ' ' + y(to.visitNet)}
            stroke="var(--orange)"
            strokeWidth="3"
            strokeDasharray="9 5"
          />
          <line
            x1={x(amount)}
            x2={x(amount)}
            y1="27"
            y2="236"
            stroke="#c1d9e7"
            strokeWidth="1.5"
            strokeDasharray="3 4"
          />
          <circle
            cx={x(amount)}
            cy={y(result.callNet)}
            r="8"
            fill="var(--sky)"
            stroke="#070d13"
            strokeWidth="2"
          />
          <circle
            cx={x(amount)}
            cy={y(result.visitNet)}
            r={result.difference === 0 ? 4 : 8}
            fill="var(--orange)"
            stroke="#070d13"
            strokeWidth="2"
          />
        </svg>
        <p aria-live="polite">
          {result.callNet < 0 && result.visitNet < 0
            ? 'Ambas vías dan pérdidas. Las llamadas pierden ' + money(difference) + ' menos.'
            : pending
              ? 'Con un cobro por vía, las llamadas dejan 150 € más para cualquier margen.'
              : !difference
                ? 'Empate. El margen de la segunda venta cubre los 150 € extra de la ruta.'
                : (result.difference > 0 ? 'Las visitas' : 'Las llamadas') +
                  ' dejan ' +
                  money(difference) +
                  ' más.'}
        </p>
      </figure>
      <details className={s.detail}>
        <summary>Comprobar el resultado</summary>
        <div>
          <p>
            Con 250 € de margen por contrato, las llamadas dejan 190 € y las visitas 290 €. La firma
            adicional cuesta 150 €. Si cada venta aporta justo 150 € y todas se cobran, los dos grupos
            empatan.
          </p>
          <p>
            Con 100 € por contrato, las llamadas dejan 40 €. Las visitas pierden 10 €. Si retrasas el
            segundo cobro, solo entra el margen de la primera venta en visita. Quedan 110 € de la ruta sin
            recuperar.
          </p>
          <p>
            Este ejercicio es independiente de la tabla. Cambiar aquí el margen o el momento del cobro
            conserva tus cifras anteriores.
          </p>
        </div>
      </details>
    </section>
  );
}

export default function Costes() {
  const [rate, setRate] = useState('24');
  const [data, update] = useState<Record<Format, Entries>>(example);
  const results = { call: evaluatePilot(data.call, rate), visit: evaluatePilot(data.visit, rate) };
  const { call, visit } = results;
  const rateError = !call.ok && call.field === 'rate' ? call.error : '';
  function edit(ch: Format, field: Field, value: string) {
    update((before) => ({ ...before, [ch]: { ...before[ch], [field]: value } }));
  }
  function reset() {
    setRate('24');
    update(example);
  }
  return (
    <section id="costes" className={s.part} aria-labelledby="profit-title">
      <h2 id="profit-title">¿Compensa ir en persona?</h2>
      <p>
        Cada negocio ha solicitado una cita y ha elegido cómo reunirse. Compara los costes de las llamadas
        permitidas y de las visitas con cifras ficticias. El ejemplo parte de diez citas por grupo y no
        refleja resultados de Latech.
      </p>
      <div className={c.sheet}>
        <div>
          <div className={c.rate}>
            <label>
              Coste por hora (€)
              <input
                aria-invalid={!!rateError}
                aria-describedby={rateError ? 'error-rate' : undefined}
                autoComplete="off"
                onFocus={(event) => event.currentTarget.select()}
                type="text"
                inputMode="decimal"
                maxLength={10}
                value={rate}
                onChange={(e) => setRate(e.target.value)}
              />
            </label>
            <button type="button" onClick={reset}>
              <RotateCcw aria-hidden size={15} />
              Ejemplo inicial
            </button>
          </div>
          {rateError && (
            <span className={c.error} id="error-rate" role="alert">
              {rateError}
            </span>
          )}
          <div className={c.entries} role="group" aria-label="Citas, contratos y costes por vía">
            <div aria-hidden className={c.row}>
              <span>Dos semanas</span>
              <strong>Llamadas</strong>
              <strong>Visitas</strong>
            </div>
            {fields.map((field) => {
              const integer = field !== 'margin' && field !== 'extra';
              return (
                <div className={c.row} key={field}>
                  <span aria-hidden>{labels[field]}</span>
                  {formats.map((ch) => {
                    const calc = results[ch];
                    const error = !calc.ok && calc.field === field;
                    return (
                      <input
                        key={ch}
                        aria-label={channels[ch] + ' · ' + labels[field]}
                        aria-invalid={error}
                        aria-describedby={error ? 'error-' + ch : undefined}
                        type="text"
                        autoComplete="off"
                        onFocus={(event) => event.currentTarget.select()}
                        inputMode={integer ? 'numeric' : 'decimal'}
                        maxLength={integer ? 7 : 11}
                        value={data[ch][field]}
                        onChange={(e) => edit(ch, field, e.target.value)}
                      />
                    );
                  })}
                  {formats.map((ch) => {
                    const calc = results[ch];
                    return (
                      !calc.ok &&
                      calc.field === field && (
                        <span key={ch} className={c.error} id={'error-' + ch} role="alert">
                          {channels[ch]} · {calc.error}
                        </span>
                      )
                    );
                  })}
                </div>
              );
            })}
          </div>
        </div>
        <div role="region" aria-label="Resultado de la comparación" className={c.output}>
          {call.ok && visit.ok ? (
            <Balance call={call.results} visit={visit.results} />
          ) : (
            <p>Corrige los campos marcados para comparar los dos grupos.</p>
          )}
        </div>
      </div>
      <MarginExercise />
      <details className={s.detail}>
        <summary>¿Qué entra en cada cifra?</summary>
        <div>
          <p>
            <strong>Citas.</strong> Cuenta a cada empresa una sola vez. Un clic en WhatsApp no confirma que
            se enviase el mensaje. Cuenta una cita al acordarla y una reunión al celebrarla. Para
            cualificarla, confirma un problema reciente, el coste de seguir igual, quién decide y una prueba
            acordada.
          </p>
          <p>
            <strong>Propuestas, firmas y cobros.</strong> Cuenta el avance del mismo grupo de negocios, con
            una propuesta y un contrato como máximo por empresa. Registra como cobro solo una firma
            totalmente cobrada. Usa el mismo plazo para los dos grupos.
          </p>
          <p>
            <strong>Coste comercial.</strong> Suma los minutos de preparación, llamadas, ruta, espera,
            ausencias y seguimiento de todo el equipo. Divide por 60, multiplica por el coste laboral por
            hora y suma los gastos adicionales. Incluye aparcamiento y desplazamiento una sola vez.
          </p>
          <p>
            <strong>Margen por cobro.</strong> Del ingreso medio sin IVA descuenta el coste de ejecutar y
            atender cada contrato. Introduce el margen medio antes de captación. El resultado multiplica ese
            margen por los cobros y resta el coste comercial. Es una comparación parcial, sin anticipos,
            entregas pendientes de cobro ni otros gastos fijos.
          </p>
        </div>
      </details>
      <details className={s.detail}>
        <summary>Cómo organizar una prueba de dos semanas</summary>
        <div>
          <p>
            <strong>Primera semana.</strong> Reserva dos mañanas en Puebla y Montijo. Una de llamadas
            solicitadas y otra de visitas por zona, fuera de hora punta. Prueba hasta tres citas por bloque.
            Si hay que compartir pantalla, apunta las videollamadas aparte.
          </p>
          <p>
            <strong>Segunda semana.</strong> Invierte el orden. Si amplías a Badajoz, compara allí comercios
            o instaladores entre sí. Respeta siempre el canal elegido por el negocio. Una solicitud urgente
            por web y una visita sin cita parten de situaciones distintas.
          </p>
          <p>
            <strong>Al revisar.</strong> Separa cómo llegó cada oportunidad del formato de la reunión. Si
            alguien vio una demo en un evento y luego pidió cita por web, cuenta un negocio. Usa totales
            anónimos por sector, origen, vía, semana, resultado y coste. Espera al mismo plazo de cobro en
            ambos grupos. Con pocas citas investiga las diferencias antes de ampliar la ruta.
          </p>
        </div>
      </details>
    </section>
  );
}
