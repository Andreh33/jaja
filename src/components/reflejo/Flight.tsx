import Title from './Title';
import { memo } from 'react';
import css from './Flight.module.css';

const stages = [
  'Cartografiando el distrito',
  'Cargando materiales',
  'Preparando luces',
  'Montando la escena',
  'Preparando calles y tráfico',
  'Cargando las voces del barrio',
  'Preparando actividades',
  'Vista previa del distrito',
];

const Valley = memo(function Valley() {
  return (
    <div className={css.art} aria-hidden="true">
      <div className={css.sun} />
      <div className={css.mist} />
      <div className={css.distant} />
      <div className={css.river} />
      <div className={css.reflection} />
      <div className={css.horizon} />
      <div className={css.rail}>
        <svg width="490" height="24" viewBox="0 0 490 24" fill="#141d28">
          <defs>
            <g id="flight-car">
              <rect x="1" y="2" width="93" height="19" rx="3" />
              <path d="M7 3V0H21V3M70 3V0H82V3M10 19v4h12v-4m50 0v4h12v-4M0 9h95v7H0" />
              <path stroke="#ffcd84" strokeWidth="4" strokeDasharray="5 3" d="M6 9h82" />
              <path stroke="#bb6a47" d="M3 16H91" />
            </g>
          </defs>
          {[0, 1, 2, 3].map((i) => (
            <use key={i} href="#flight-car" x={i * 95} />
          ))}
          <path d="M376 8h7V2h70q6 0 12 4l21 12v4H382V16h-6Z" />
          <path fill="#ffe2a5" d="M452 6h9l12 6h-13Zm29 10h3l5 3h-5" />
          <path stroke="#ffe2a5" strokeWidth="4" strokeDasharray="5 3" d="M389 9h58" />
          <path stroke="#bc6b42" d="M384 16h92" />
        </svg>
      </div>
      <div className={css.birds}>
        {Array.from({ length: 6 }, (_, i) => (
          <i key={i} />
        ))}
      </div>
      <div className={css.reeds} />
    </div>
  );
});

export default function Flight({ stage, fraction }: { stage: number; fraction: number }) {
  const value = Math.max(0, Math.min(1, fraction));
  return (
    <section className={css.flight} aria-label="Abriendo el distrito">
      <Valley />
      <div className={css.identity}>
        <div className={css.label}>
          <svg viewBox="0 0 82 66" width="36" height="29" aria-hidden="true" fill="currentColor">
            <path d="M12,30a29,29,0,1,1,58,0Z" />
            <rect y="34" width="82" height="5" />
            <path d="M11 43H71L67 48H15Z M20 52H62L55 56H27Z M30 60H52L44 63H38Z" />
          </svg>
          Distrito Latech
        </div>
        <div className={css.word} aria-label="Reflejo">
          <Title />
        </div>
      </div>
      <div className={css.status}>
        <span role="status">{stages[stage] ?? stages[0]}</span>
        <strong>
          {Math.round(value * 100)}
          <i>%</i>
        </strong>
        <progress value={value} max={1} aria-label="Progreso de carga" />
      </div>
    </section>
  );
}
