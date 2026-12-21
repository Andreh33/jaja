import type { CaseKey } from '@/lib/ventas/routing';
import s from './sketch.module.css';

type SketchProps = { id: CaseKey; step: number; role: 'cliente' | 'latech' | 'reaccion' };
const captions: Record<CaseKey, string[]> = {
  web: [
    'Obra nueva y avería necesitan preguntas distintas.',
    'Saber quién instaló el equipo puede evitar un viaje.',
    'Una avería de otra empresa se detecta antes de pedir datos.',
    'Un aviso sirve si Rosa puede decidir si lo atiende.',
    'El martes, probad los dos recorridos con la lista de pueblos.',
  ],
  shop: [
    'Veinte cajas vacías no equivalen a veinte cestas.',
    'Con tres tarros de encina salen tres cestas. Vende uno y quedan dos.',
    'La recogida necesita una fecha. El envío necesita su coste.',
    'Solo un rechazo confirmado libera los tarros.',
    'Toni enseña el programa y probáis un pedido sin cobro.',
  ],
  tpv: [
    'Separa el datáfono, la caja y el cobro online.',
    'Con el fichero al cierre, la web se entera tarde.',
    'Hasta comprobar la conexión, confirma la talla antes de cobrar.',
    'Un resultado desconocido requiere consulta. Evita cobrar dos veces.',
    'Las dos socias prueban una venta y su cancelación.',
  ],
  ops: [
    'El pedido pasa del programa al papel del taller.',
    'La hoja antigua conserva la medida anterior.',
    'La segunda pieza espera autorización antes de cambiar.',
    'Si ya empezó el corte, hay que revisar la incidencia.',
    'Acordad qué puede ver y aprobar cada persona.',
  ],
};
const labels = {
  web: [
    ['Instalar', 'Reparar'],
    ['Equipo propio', 'Otro instalador'],
    ['Aviso a Rosa', 'Fin del trámite'],
    ['Avisos recibidos', 'Aceptados'],
    ['Dos pruebas', 'Martes · 09 h'],
  ],
  shop: [
    ['Caja', 'Existencias'],
    ['Encina', 'Flores'],
    ['Recogida', 'Envío'],
    ['Pendiente', 'Rechazado'],
    ['Catálogo', 'Caja de Toni'],
  ],
  tpv: [
    ['Datáfono', 'Programa de caja'],
    ['Mostrador', 'Web al cierre'],
    ['Bajo consulta', 'Confirmar talla'],
    ['Sin respuesta', 'Comprobar'],
    ['Venta', 'Cancelación'],
  ],
  ops: [
    ['Oficina', 'Taller'],
    ['Hoja A', 'Hoja B'],
    ['Pieza 1', 'Pieza 2'],
    ['Corte iniciado', 'Revisar juntos'],
    ['Operario', 'Encargado'],
  ],
};
function Notes({ step, id, role }: SketchProps) {
  const [a, b] = labels[id][step];
  const reveal = role !== 'cliente';
  return (
    <div className={s.notes}>
      <div>
        <i />
        {a}
      </div>
      <div className={s.arrow} aria-hidden="true">
        <i />
      </div>
      <div data-active={reveal}>
        <i />
        {b}
      </div>
    </div>
  );
}
function Honey({ step, role }: Pick<SketchProps, 'step' | 'role'>) {
  const sold = step > 1 || (step === 1 && role !== 'cliente');
  const jars = sold ? 2 : 3;
  return (
    <svg viewBox="0 0 310 120" className={s.drawing} aria-hidden>
      {[0, 1, 2].map((n) => (
        <g key={n} transform={'translate(' + (15 + n * 55) + ' 8)'} opacity={n >= jars ? 0.25 : 1}>
          <path d="M8 16h26l6 9v49l-6 7H8l-6-7V25Z" fill="#c37a34" stroke="#f8cc85" strokeWidth="1.5" />
          <rect x="4" y="12" width="34" height="7" rx="1" fill="#ffca78" />
          <rect x="6" y="36" width="30" height="30" rx="3" fill="#f3dcad" />
          <path d="M21 43c-14 17 2 20 5 12q2-4-5-12" fill="#964410" />
          <path d="M8 28v38" stroke="#fff9d8" strokeWidth="2" opacity=".8" />
        </g>
      ))}
      <text x="89" y="109" textAnchor="middle">
        {jars} de encina
      </text>
      <text x="242" y="109" textAnchor="middle">
        10 de flores
      </text>
      {Array.from({ length: 10 }, (_, i) => (
        <g
          key={i}
          transform={'translate(' + (183 + (i % 5) * 25) + ' ' + (21 + 35 * Math.floor(i / 5)) + ')'}
        >
          <rect width="17" height="26" rx="4" fill="#f8be59" stroke="#f4da98" />
          <path d="M1 0h15" stroke="#fff3c9" strokeWidth="3" />
          <rect x="2" y="9" width="13" height="9" rx="1" fill="#fff5c8" />
        </g>
      ))}
      {sold && (
        <path
          className={s.stroke}
          d="M126 89l41-68"
          stroke="#ff9a6a"
          strokeWidth="3"
          strokeLinecap="round"
        />
      )}
    </svg>
  );
}
function WorkOrder({ step, role }: Pick<SketchProps, 'step' | 'role'>) {
  const shift = (step > 1 && role !== 'cliente') || step > 2;
  return (
    <svg viewBox="0 0 310 120" className={s.drawing} aria-hidden>
      {[0, 1].map((n) => (
        <g key={n} transform={'translate(12 ' + (15 + n * 53) + ')'}>
          <text x="0" y="20">
            {'0' + (n + 1)}
          </text>
          <path d="M36 5h164v25H36Z" stroke="#476478" strokeDasharray="3,3" fill="none" />
          <rect
            x="36"
            y="5"
            width={n && shift ? 157 : 164}
            height="25"
            fill={n && shift ? '#ffbf6b' : '#6ed8ef'}
            rx="2"
          />
          {Array.from({ length: 16 }, (_, i) => (
            <path key={i} d={'M' + (39 + i * 10) + ' 5v' + (i % 5 === 0 ? 10 : 4)} stroke="#0f2a35" />
          ))}
          <text x="286" y="21" textAnchor="end">
            {n && shift ? '1.150 mm' : '1.200 mm'}
          </text>
          {n && shift ? (
            <path d="M193 -1v37" className={s.stroke} stroke="#ff965f" strokeWidth="2" />
          ) : null}
        </g>
      ))}
    </svg>
  );
}
function Routes({ id, step, role }: SketchProps) {
  const incoming = role === 'cliente';
  const tpv = id === 'tpv';
  return (
    <svg viewBox="0 0 310 120" className={s.drawing} aria-hidden>
      <g transform="translate(12 18)">
        <rect width="65" height="84" rx="9" stroke="#95b5bd" fill="#0b151e" />
        {tpv ? (
          <>
            <path d="M14 18H51V44H14Z" fill="#f8eaca" />
            <text x="33" y="37" style={{ fill: '#18364a', fontWeight: 600 }} textAnchor="middle">
              M
            </text>
            {Array.from({ length: 6 }, (_, n) => (
              <rect
                key={n}
                x={14 + (n % 3) * 13}
                y={52 + 12 * Math.floor(n / 3)}
                width="10"
                height="8"
                rx="2"
                fill={n === 5 ? '#69e7c2' : '#4a7887'}
              />
            ))}
          </>
        ) : (
          <>
            <path d="M10 15h45M10 25h35" stroke="#95e5fb" strokeWidth="4" />
            <rect x="10" y="39" width="45" height="11" rx="3" fill="#6ecede" />
            <rect x="10" y="55" width="45" height="11" rx="3" fill="#efb368" />
          </>
        )}
      </g>
      <path
        d="M78 60H137Q146 60 146 51V36Q146 26 156 26H200"
        fill="none"
        stroke="#578299"
        strokeWidth="2"
        strokeDasharray="3,5"
      />
      <path
        className={s.stroke}
        d="M78 60H137Q146 60 146 69V84Q146 94 156 94H200"
        fill="none"
        stroke={incoming ? '#426574' : '#ffb561'}
        strokeWidth="2"
      />
      <rect x="201" y="11" width="98" height="31" rx="5" stroke="#4b9baa" fill="#0a3142" />
      <rect x="201" y="78" width="98" height="31" rx="5" stroke="#8c6437" fill="#37291f" />
      <text x="250" y="31" textAnchor="middle">
        {tpv ? (step === 3 ? 'Banco' : 'Caja') : step === 3 ? 'Recibido' : 'Instalar'}
      </text>
      <text x="250" y="98" textAnchor="middle">
        {tpv ? (step === 3 ? 'Pendiente' : 'Web') : step === 3 ? 'Aceptado' : 'Reparar'}
      </text>
      <circle cx="146" cy="60" r="6" fill={incoming ? '#7fe3ec' : '#ffb561'} />
    </svg>
  );
}
export default function Sketch(props: SketchProps) {
  const { id, step, role } = props;
  return (
    <aside className={s.figure} aria-label="Explicación visual">
      <div>
        <b>
          {{ ops: 'Orden T-17', shop: 'Obrador de miel', web: 'Aviso de riego', tpv: 'Parka Duna · M' }[id]}
        </b>
        <span>0{step + 1}</span>
      </div>
      <div className={s.canvas} key={step}>
        {id === 'ops' ? (
          <WorkOrder {...props} />
        ) : id === 'shop' ? (
          <Honey {...props} />
        ) : (
          <Routes {...props} />
        )}
      </div>
      <Notes {...props} />
      <p>
        {role === 'cliente' && step === 1 && id === 'shop'
          ? 'Cada cesta lleva un tarro de encina y dos de flores. ¿Cuántas quedan si vendes uno de encina?'
          : captions[id][step]}
      </p>
    </aside>
  );
}
