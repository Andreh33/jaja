import type { ReactNode } from 'react';
import {
  ArrowDown,
  ArrowRight,
  BookOpenCheck,
  CalendarDays,
  Check,
  CopyCheck,
  FileText,
  GraduationCap,
  Link as Chain,
  MessagesSquare,
  PhoneCall,
  UsersRound,
} from 'lucide-react';
import { collections, slots } from '@/lib/showroom';
import { CHANGES, CONTACT, CRM_FIELDS, DIAGNOSIS, PHASES, type Extra } from '@/lib/curso-lab';
import { formatEUR, QUOTE_CATALOG } from '@/lib/quotes/catalog';
import viz from './visuals.module.css';

function Mast({
  picture,
  topline,
  title,
  detail,
  children,
}: {
  picture: string;
  topline: string;
  title: string;
  detail: string;
  children: ReactNode;
}) {
  return (
    <aside className={viz.stage}>
      <div className={viz.photo} style={{ backgroundImage: 'url(/district/backdrops/' + picture + '.webp)' }}>
        <small>{topline}</small>
        <strong>{title}</strong>
        <span>{detail}</span>
      </div>
      <div className={viz.lower}>{children}</div>
    </aside>
  );
}

export function Needs({ picked }: { picked: number[] }) {
  const progress = DIAGNOSIS.filter((o) => o.fact).map((row) => picked.includes(DIAGNOSIS.indexOf(row)));
  const prompts = ['Incidencia reciente', 'Acción en el móvil', 'Responsables'];
  const icons = [MessagesSquare, GraduationCap, UsersRound];
  return (
    <Mast
      picture="colegio-santo-tomas"
      topline="Admisión · Ejercicio"
      title="La ficha del centro"
      detail="Directora y secretaría"
    >
      <ol className={viz.steps}>
        {DIAGNOSIS.filter((row) => row.fact).map((row, i) => {
          const Icon = icons[i];
          return (
            <li key={row.fact} data-active={progress[i]}>
              <span>
                <Icon size={19} />
              </span>
              <div>
                <small>{prompts[i]}</small>
                <strong key={String(progress[i])}>{progress[i] ? row.fact : 'Pendiente de preguntar'}</strong>
              </div>
              {progress[i] && <Check size={17} />}
            </li>
          );
        })}
      </ol>
    </Mast>
  );
}

export function Soundcheck({ log, ended }: { log: { step: number; reply: number }[]; ended: boolean }) {
  const last = log.at(-1);
  const known = log.some((row) => CONTACT[row.step].replies[row.reply].next === 3);
  const permission = last?.step === 3 && last.reply === 0;
  const stop = last?.step === 2 && last.reply === 1;
  return (
    <Mast
      picture="autos-rs-montijo"
      topline="Conversación de práctica"
      title="Marcos"
      detail="Recepción del taller"
    >
      <div className={viz.lineStatus}>
        <PhoneCall size={17} />
        {ended ? 'Conversación cerrada' : 'Turno ' + (log.length + 1)}
      </div>
      <div className={viz.sound} data-ended={ended} aria-hidden="true">
        {Array.from({ length: 43 }, (_, i) => (
          <i
            key={i}
            style={{
              height: 12 + Math.round(32 * (1 + Math.sin(i * 0.4)) * (0.5 + 0.49 * Math.sin(i * 17))) + '%',
              animationDelay: -i * 0.16 + 's',
            }}
          />
        ))}
      </div>
      <div className={viz.duo}>
        <div>
          <small>Información</small>
          <strong>{known ? 'Modelo y avería' : 'Por descubrir'}</strong>
        </div>
        <div>
          <small>Seguimiento</small>
          <strong>
            {permission ? 'Correo autorizado' : stop ? 'Sin llamadas' : ended ? 'Sin acuerdo' : 'Por acordar'}
          </strong>
        </div>
      </div>
    </Mast>
  );
}

export function Budget({
  once,
  monthly,
  selected,
  months,
  choose,
}: {
  once: number;
  monthly: number;
  selected: Extra[];
  months: number;
  choose: (n: number) => void;
}) {
  const total = once + monthly * months;
  const expenses = [
    { label: 'Creación', cost: once, color: '#71e3fa' },
    { label: 'Mantenimiento', cost: QUOTE_CATALOG.maintenance.amount * months, color: '#5575ef' },
    ...selected.map((key, i) => ({
      label: QUOTE_CATALOG[key].name,
      cost: QUOTE_CATALOG[key].amount * months,
      color: ['#ffc28b', '#8fe4bf', '#bb95e9'][i],
    })),
  ];
  const points = expenses.map((row, i) => expenses.slice(0, i).reduce((sum, r) => sum + r.cost, 0) / total);
  return (
    <aside className={viz.spend}>
      <div className={viz.range} role="group" aria-label="Periodo del presupuesto">
        {[1, 3, 6, 12].map((n) => (
          <button type="button" key={n} aria-pressed={months === n} onClick={() => choose(n)}>
            {n} {n === 1 ? 'mes' : 'meses'}
          </button>
        ))}
      </div>
      <div className={viz.wheel}>
        <svg viewBox="0 0 220 220" aria-hidden="true">
          <circle
            cx="110"
            cy="110"
            r="105"
            fill="none"
            stroke="#90cce4"
            strokeWidth="3"
            strokeDasharray="1 9"
            opacity=".4"
          />
          <circle cx="110" cy="110" r="91" fill="none" stroke="#112c3e" strokeWidth="20" />
          {expenses.map((item, i) => (
            <circle
              cx="110"
              cy="110"
              r="91"
              key={item.label}
              pathLength="100"
              fill="none"
              stroke={item.color}
              strokeWidth="16"
              strokeDasharray={Math.max(0.35, (item.cost / total) * 100 - 0.6) + ' 100'}
              transform={'rotate(' + (points[i] * 360 - 90) + ' 110 110)'}
            />
          ))}
        </svg>
        <small>Creación + {months === 1 ? '1 cuota' : months + ' cuotas'}</small>
        <strong key={total}>{formatEUR(total)}</strong>
        <small>IVA no incluido</small>
      </div>
      <dl>
        {expenses.map((row) => (
          <div key={row.label}>
            <dt>
              <i style={{ background: row.color }} />
              {row.label}
            </dt>
            <dd>{formatEUR(row.cost)}</dd>
          </div>
        ))}
      </dl>
      <small>Previsión del periodo elegido. El calendario de cobros se acuerda con el cliente.</small>
    </aside>
  );
}

export function Plan({ index }: { index: number }) {
  const count = Number(collections.vivienda.items[index][4]);
  const width = 66 + count * 24;
  const balcony = index === 3 ? 10 : 4;
  return (
    <svg className={viz.plan} viewBox="0 0 168 106" aria-hidden="true" fill="none">
      <g transform={'translate(' + (168 - width) / 2 + ',3)'}>
        <path
          d={'M0 0H' + width + 'V87H0Z'}
          stroke="currentColor"
          strokeWidth="2.6"
          fill="currentColor"
          fillOpacity=".06"
        />
        <path
          d={'M0 0V' + -balcony + 'H' + width + 'V0Z'}
          transform="translate(0,98)"
          stroke="currentColor"
          strokeWidth="1.25"
          fill="currentColor"
          fillOpacity=".12"
        />
        <path
          d={'M' + (width - 44) + ' 88v-45h44M' + (width - 48) + ' 70h10m-5-7V42'}
          stroke="currentColor"
          strokeWidth="2"
        />
        <rect x={width - 34} y={51} width={22} height={23} rx="3" stroke="currentColor" />
        {Array.from({ length: count }, (_, i) => (
          <g key={i} transform={'translate(' + (i * width) / count + ' 0)'}>
            <path d={'M0 0v37h' + (width / count - 11) + 'm9 0h2'} stroke="currentColor" strokeWidth="1.75" />
            <rect
              x={width / count / 2 - 9}
              y="4"
              width="18"
              height="25"
              rx="1.7"
              fill="currentColor"
              fillOpacity=".19"
              stroke="currentColor"
            />
            <path d={'M' + (width / count / 2 - 9) + ' 10h18'} stroke="currentColor" />
            <path
              d={'M' + (width / count - 2) + ' 37v-8a8 8 0 0 0 -8 8'}
              stroke="currentColor"
              strokeOpacity=".67"
            />
          </g>
        ))}
        <rect
          x="7"
          y="52"
          width="12"
          height="25"
          rx="2"
          fill="currentColor"
          fillOpacity=".21"
          stroke="currentColor"
        />
        <path d="M7 64.5H19M10 52V77" stroke="currentColor" />
        <rect x="27" y="59" width="9" height="12" rx="4" stroke="currentColor" />
        {index === 3 && (
          <path
            d="M57 56h24v13H57ZM60 56v13m3-13v13m3-13v13m3-13v13m3-13v13m3-13v13m3-13v13"
            stroke="currentColor"
          />
        )}
      </g>
    </svg>
  );
}

export function Visit({ pair, slot }: { pair: number[]; slot: number }) {
  const homes = collections.vivienda.items;
  return (
    <Mast
      picture="quality-homes"
      topline="Agencia · Ejercicio"
      title="La vista del agente"
      detail="Datos de ejemplo"
    >
      <div className={viz.visit} key={pair.join('-')}>
        {Array.from({ length: 2 }, (_, i) => {
          const row = homes[pair[i]];
          return (
            <div key={i} data-empty={!row}>
              <small>{row ? row[0] : 'Vivienda ' + (i + 1)}</small>
              <strong>{row ? row[2] : 'Sin elegir'}</strong>
              {row && (
                <span>
                  {row[4]} dorm. · {row[3]}
                </span>
              )}
            </div>
          );
        })}
      </div>
      <div className={viz.delivery}>
        <CalendarDays size={18} />
        <span>{slots[slot]}</span>
      </div>
      <small>
        La selección se guarda en el enlace de la demo. Las visitas siguen pendientes de confirmación.
      </small>
    </Mast>
  );
}

export function Version({ decisions, active }: { decisions: Record<number, number>; active: number }) {
  return (
    <Mast
      picture="autoescuela-agora"
      topline="Autoescuela · Ejercicio"
      title="Presupuesto v2"
      detail="Cambios solicitados"
    >
      <div className={viz.classified}>
        {PHASES.map((label, i) => (
          <div key={i}>
            <span>{label}</span>
            <div>
              {CHANGES.map((_, j) =>
                decisions[j] === i ? (
                  <b key={j} data-current={active === j}>
                    {j + 1}
                  </b>
                ) : null,
              )}
            </div>
            <small>{Object.values(decisions).filter((n) => n === i).length}</small>
          </div>
        ))}
      </div>
      <small>Los números muestran tu clasificación de los cinco puntos.</small>
    </Mast>
  );
}

export function Opportunity({ values, graded }: { values: Record<number, number>; graded: boolean }) {
  const fields = [0, 1, 2, 3, 4];
  return (
    <aside className={viz.crm}>
      <div className={viz.flowHeader}>
        <FileText size={17} />
        Ficha de oportunidad
      </div>
      <div className={viz.lanes} aria-label="Etapa según tu selección">
        {['Evaluación', 'Aceptada', 'En desarrollo'].map((state, i) => (
          <div key={i} data-active={values[0] === [1, 0, 2][i]}>
            <span>{state}</span>
            {i < 2 && <ArrowRight size={13} />}
          </div>
        ))}
      </div>
      <ol className={viz.steps}>
        {fields.slice(1).map((k, i) => {
          const field = CRM_FIELDS[k];
          const assigned = field.choices[values[k]];
          const Icon = [BookOpenCheck, CopyCheck, CalendarDays, Chain][i];
          return (
            <li key={k} data-active={!!assigned} data-error={graded && values[k] !== field.correct}>
              <span>
                <Icon size={18} />
              </span>
              <div>
                <small>{field.name}</small>
                <strong key={assigned}>{assigned ?? 'Por completar'}</strong>
              </div>
              {i !== 3 && <ArrowDown size={16} />}
            </li>
          );
        })}
      </ol>
    </aside>
  );
}
