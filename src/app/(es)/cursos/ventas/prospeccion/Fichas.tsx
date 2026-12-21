import { channels, fields, formats, labels } from '@/lib/ventas/prospeccion';
import { laws, protections, sources, week } from './field-guide';
import s from './fichas.module.css';

function Header({ n, title }: { n: number; title: string }) {
  return (
    <header>
      <div>
        <b>Latech</b>
        <span>Formación comercial · Guía de campo · {n} / 2</span>
      </div>
      <h2>{title}</h2>
    </header>
  );
}

export default function Fichas() {
  return (
    <div className={s.sheets}>
      <article>
        <Header n={1} title="Tu primera semana en la calle" />
        <p>
          En un minuto, localiza una ventaja, un hecho visible y una pregunta. Valida el canal solicitado
          antes de actuar. Las conversaciones son simuladas. Los casos del estudio sirven de ejemplo.
        </p>
        {week.map((stop) => (
          <div key={stop.day} className={s.entry}>
            <h3>
              {stop.day} · {stop.place} · {stop.subject}
            </h3>
            <p>
              {stop.action} <a href={stop.link}>{stop.caption} ↗</a>
            </p>
            <blockquote>{stop.say}</blockquote>
            <p>{stop.stop}</p>
          </div>
        ))}
        <footer>
          <strong>Al llamar a la hora acordada</strong> · Tras los avisos validados, {protections[0].line}
          <br />
          <strong>Para una segunda cita</strong> · Concreta la prueba, la persona, el día, la hora y el
          canal. Si no hay interés, despídete.
        </footer>
      </article>
      <article>
        <Header n={2} title="Antes de contactar" />
        <p>
          España · 21 de diciembre de 2026. Ejercicio formativo. Valida la campaña con el responsable. Si
          hay oposición, detén el contacto, registra la baja, cancela tareas e informa de los sistemas de
          exclusión publicitaria.
        </p>
        {protections.map((item) => (
          <div key={item.method} className={s.entry}>
            <h3>{item.method}</h3>
            <ul>
              {item.rules.map((rule) => (
                <li key={rule}>{rule}</li>
              ))}
            </ul>
          </div>
        ))}
        <p className={s.refs}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 10].map((i) => (
            <a href={sources[i]} key={i}>
              {laws[i]}
            </a>
          ))}
        </p>
        <div className={s.entry}>
          <h3>Dos semanas de práctica</h3>
          <p>
            Compara negocios de sector, origen, interés y plazos similares. Usa una cita por empresa, sin
            nombres ni teléfonos. Cualifica si entiendes la necesidad y su coste, sabes quién decide y
            acordáis otra prueba.
          </p>
          <table>
            <thead>
              <tr>
                <th>Formato</th>
                {fields.map((field) => (
                  <th key={field}>{labels[field]}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {formats.map((ch) => (
                <tr key={ch}>
                  <th>{channels[ch]}</th>
                  {fields.map((field) => (
                    <td key={field} />
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
          <p>
            Coste por hora __________ € · Incluye preparación, ruta, espera, reunión y seguimiento.
            Multiplica el tiempo en horas por el coste por hora y suma los gastos. Si hay firmas, divide el
            total por ellas para obtener el coste por firma.
          </p>
          <p>
            Resta el coste comercial al margen de los contratos cobrados tras la entrega. Con 60 € en
            llamadas y 210 € en visitas a igual número de citas, una firma adicional supone 150 € extra de
            captación. ¿Qué margen la cubre?
          </p>
        </div>
        <footer>
          Consulta la guía digital para validar numeración, bajas, exclusiones y excepciones. Si dudas,
          para.
        </footer>
      </article>
    </div>
  );
}
