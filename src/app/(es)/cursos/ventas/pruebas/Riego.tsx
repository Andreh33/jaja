import { useId, useState } from 'react';
import { ArrowLeft, Shovel, Wrench } from 'lucide-react';
import { filtro, pueblos, type Visita } from '@/lib/ventas/pruebas';
import { type Comprobacion, Aviso, Banco, Opciones, Palanca, Paso } from './Banco';
import s from './riego.module.css';

const rutas = [
  { x: 157, y: 114, traza: 'M68 162L88 130L157 114' },
  { x: 318, y: 69, traza: 'M68 162L88 130L157 114L223 103L255 75L318 69' },
  { x: 335, y: 203, traza: 'M68 162L88 130L157 114L187 146L219 136L265 185L299 177L335 203' },
];

function Mapa({ visita }: { visita: Visita | null }) {
  const id = useId();
  const pintura = (nombre: string) => 'url(#' + id + nombre + ')';
  const indice = visita?.zona ? pueblos.indexOf(visita.zona) : -1;
  const elegida = rutas[indice];
  const salida = filtro(visita);
  return (
    <div className={s.plan}>
      <div className={s.layout}>
        <svg viewBox="0 0 472 248" aria-hidden="true" focusable="false" className={s.map}>
          <defs>
            <pattern
              id={id + 'cultivo'}
              patternUnits="userSpaceOnUse"
              width="13"
              height="14"
              patternTransform="rotate(18)"
            >
              <circle cx="6" cy="7" r="4.3" fill="#435435" />
              <circle cx="5" cy="5.6" r="3.5" fill="#91aa51" />
              <circle cx="3.9" cy="4.2" r="1.5" fill="#c5c068" />
            </pattern>
            <pattern
              id={id + 'surcos'}
              patternUnits="userSpaceOnUse"
              width="6"
              height="12"
              patternTransform="rotate(-15)"
            >
              <rect width="1" height="12" fill="#f3f5aa" opacity=".23" />
              <rect x="1" width="2" height="12" fill="#061a0c" opacity=".33" />
            </pattern>
            <pattern
              id={id + 'cosecha'}
              patternUnits="userSpaceOnUse"
              width="5"
              height="12"
              patternTransform="rotate(76)"
            >
              <rect width="1" height="12" fill="#e1cca0" opacity=".45" />
              <rect x="1" width="2" height="12" fill="#2f2512" opacity=".35" />
            </pattern>
            <radialGradient id={id + 'luz'}>
              <stop stopColor="#ebc180" stopOpacity=".09" />
              <stop offset="1" stopColor="#0d231f" stopOpacity=".42" />
            </radialGradient>
            <linearGradient id={id + 'canal'} x2="0.5" y2="1">
              <stop stopColor="#bddfea" />
              <stop offset=".23" stopColor="#4896aa" />
              <stop offset="1" stopColor="#398096" />
            </linearGradient>
          </defs>
          <rect width="472" height="248" fill="#a89653" />
          <path
            d="M-5 0H120L144 113L6 145Z M145 113L224 96L206 -10L126 -6Z M210 -10H395L410 51L248 75L221 95Z"
            fill="#6c8c42"
          />
          <path d="M-5 0H120L144 113L6 145Z" fill={pintura('cultivo')} />
          <path
            d="M48 -5L103 -5L133 115L68 130Z M142 -5L200 -5L224 96L168 108Z M202 -5L357 -5L374 53L250 75L224 95Z"
            fill={pintura('surcos')}
          />
          <path
            d="M0 99L132 67M0 96L130 64M142 112L168 108M48 0L82 129M99 0L135 116M245 0L261 72M320 0L335 64M397 0L409 53"
            stroke="#e8ce93"
            opacity=".65"
            strokeWidth="2"
          />
          <path d="M241 96L487 52L507 155L264 186L218 136L187 146L157 114L225 101Z" fill="#506238" />
          <path
            d="M241 96L487 52L507 155L264 186L218 136L187 146L157 114L225 101Z"
            fill={pintura('cosecha')}
          />
          <path d="M245 91L312 77L336 171L260 177Z M350 69L410 58L432 156L380 164Z" fill="#b99448" />
          <path
            d="M245 91L312 77L336 171L260 177Z M350 69L410 58L432 156L380 164Z"
            fill={pintura('surcos')}
          />
          <path
            d="M0 145L156 114L184 151L218 141L259 186L287 258L0 259Z M298 176L450 155L477 251H355Z"
            fill="#687f3e"
          />
          <path d="M-17 153L145 119L216 262H0Z M297 176L450 154L483 264H355Z" fill={pintura('cosecha')} />
          <path
            d="M20 200L187 170L200 193L56 235Z M298 175L374 164L425 249H350Z"
            fill={pintura('cultivo')}
          />
          <path
            d="M145 116L211 254M175 149L216 137L274 189M265 185L479 152M360 167L407 258M238 93L265 183M290 81L313 178M0 180L176 152"
            stroke="#dfc589"
            strokeWidth="2"
            fill="none"
          />
          <path d="M-10 153L147 119L226 107L259 80L478 49" stroke="#6a5a35" strokeWidth="11" fill="none" />
          <path d="M-10 146L157 114L223 103L255 75L478 46" stroke="#decba0" strokeWidth="7" fill="none" />
          <path d="M-10 146L157 114L223 103L255 75L478 46" stroke="#898268" strokeWidth="4" fill="none" />
          <path
            d="M-14 228Q128 189 185 223T393 224T510 194"
            stroke="#31502d"
            strokeWidth="31"
            fill="none"
          />
          <path
            d="M-14 222Q128 184 185 216T393 219T510 190"
            stroke="#86a744"
            strokeWidth="27"
            strokeDasharray="4 2"
            fill="none"
          />
          <path
            d="M-14 222Q128 184 185 216T393 219T510 190"
            stroke="#2d635c"
            strokeWidth="19"
            fill="none"
          />
          <path
            d="M-14 222Q128 184 185 216T393 219T510 190"
            stroke={pintura('canal')}
            strokeWidth="15"
            fill="none"
          />
          <g transform="translate(63 164) rotate(-13)">
            <rect x="-21" y="-19" width="38" height="38" fill="#bdad8f" />
            <path d="M-15 -17H-3V13H-15ZM5 -9H15V4H5Z" fill="#77442b" stroke="#61381f" />
            <path d="M-15 -17H-9V13H-15ZM5 -9H10V4H5Z" fill="#c6844a" />
          </g>
          <rect width="472" height="248" fill={pintura('luz')} />
          <path
            d="M68 162L88 130L157 114L223 103L255 75L318 69M157 114L187 146L219 136L265 185L299 177L335 203"
            stroke="#fefee7"
            strokeWidth="2.5"
            strokeDasharray="5 6"
            fill="none"
            opacity=".7"
          />
          {elegida && (
            <path
              key={indice}
              d={elegida.traza}
              fill="none"
              stroke="#9affff"
              pathLength="1"
              className={s.route}
              strokeLinecap="round"
              strokeLinejoin="round"
              strokeWidth="5"
            />
          )}
          <circle cx="68" cy="162" r="6.5" stroke="#a9ffff" fill="#123545" strokeWidth="3" />
          {rutas.map(({ x, y }, i) => (
            <g transform={'translate(' + x + ' ' + y + ')'} key={pueblos[i]}>
              {indice === i && (
                <circle className={s.beacon} r="18" fill="none" stroke="#bfffff" strokeWidth="3" />
              )}
              <circle r="8" fill={indice === i ? '#86f9ff' : '#ebe6cd'} stroke="#213c3f" strokeWidth="3" />
            </g>
          ))}
        </svg>
        {pueblos.slice(0, 3).map((p, i) => (
          <span
            key={p}
            data-active={i === indice}
            className={s.place}
            style={{ left: rutas[i].x / 4.72 + '%', top: rutas[i].y / 2.48 + '%' }}
          >
            {i === 0 ? 'Puebla' : p}
          </span>
        ))}
      </div>
      <div className={s.order}>
        <strong>Para Rosa</strong>
        <span>
          {!visita
            ? 'Sin solicitud'
            : salida.paso === 'fuera' || salida.paso === 'revisar'
              ? 'Sin aviso'
              : salida.paso === 'cobertura'
                ? 'Zona por verificar'
                : salida.paso === 'listo'
                  ? 'Borrador listo'
                  : 'En preparación'}
        </span>
      </div>
      <div className={s.payload} key={salida.paso}>
        {visita?.tipo ?? 'Motivo'}
        <b> / </b>
        {visita?.tipo === 'Avería' && visita.montaje && (
          <>
            {visita.montaje === 'Propio'
              ? 'Montaje propio'
              : visita.montaje === 'Ajeno'
                ? 'Montaje ajeno'
                : 'Por comprobar'}
            <b> / </b>
          </>
        )}
        {visita?.zona ?? 'Zona'}
        <b> / </b>
        {(visita?.tipo === 'Obra nueva' ? visita.sistema : visita?.problema) ?? 'Detalle'}
      </div>
    </div>
  );
}

export default function Riego({ visto }: Comprobacion) {
  const [historia, setHistoria] = useState<Visita[]>([]);
  const visita = historia.at(-1) ?? null;
  const { paso, texto } = filtro(visita);
  function elegir(v: Visita) {
    const estado = filtro(v).paso;
    if (estado === 'listo' && v.tipo === 'Obra nueva' && v.zona === 'Valdelacalzada') visto?.(0);
    if (estado === 'fuera') visto?.(1);
    if (estado === 'cobertura') visto?.(2);
    setHistoria([...historia, v]);
  }
  const reiniciar = () => setHistoria([]);
  const fin = paso === 'listo' || paso === 'cobertura' || paso === 'fuera' || paso === 'revisar';
  const titulo = {
    motivo: '¿Qué necesitas?',
    autor: '¿Quién instaló el riego?',
    zona: '¿Dónde está la finca?',
    sistema: '¿Qué quieres instalar?',
    problema: '¿Qué ocurre?',
    listo: 'Mensaje de ejemplo',
    cobertura: 'Zona sin verificar',
    fuera: 'Otro instalador',
    revisar: 'Antes de seguir',
  }[paso];
  return (
    <Banco imagen={<Mapa visita={visita} />}>
      <Paso accion={reiniciar} titulo={titulo} revisar={paso}>
        {!fin && <p>{texto}</p>}
        <Opciones grupo={titulo}>
          {paso === 'motivo' && (
            <>
              <Palanca accion={() => elegir({ tipo: 'Obra nueva' })}>
                <Shovel size={18} aria-hidden />
                Instalar
              </Palanca>
              <Palanca accion={() => elegir({ tipo: 'Avería' })}>
                <Wrench size={18} aria-hidden />
                Reparar
              </Palanca>
            </>
          )}
          {paso === 'autor' && (
            <>
              <Palanca accion={() => elegir({ tipo: 'Avería', montaje: 'Propio' })}>Vosotros</Palanca>
              <Palanca accion={() => elegir({ tipo: 'Avería', montaje: 'Ajeno' })}>Otra empresa</Palanca>
              <Palanca accion={() => elegir({ tipo: 'Avería', montaje: 'Por comprobar' })}>
                No lo sé
              </Palanca>
            </>
          )}
          {paso === 'zona' &&
            visita &&
            pueblos.map((zona) => (
              <Palanca key={zona} accion={() => elegir({ ...visita, zona })}>
                {zona}
              </Palanca>
            ))}
          {paso === 'sistema' &&
            visita?.tipo === 'Obra nueva' &&
            (['Goteo', 'Aspersión'] as const).map((sistema) => (
              <Palanca key={sistema} accion={() => elegir({ ...visita, sistema })}>
                {sistema}
              </Palanca>
            ))}
          {paso === 'problema' &&
            visita?.tipo === 'Avería' &&
            (['No sale agua', 'Hay una fuga'] as const).map((problema) => (
              <Palanca key={problema} accion={() => elegir({ ...visita, problema })}>
                {problema}
              </Palanca>
            ))}
          {fin && <div className={s.message}>{texto}</div>}
        </Opciones>
        {visita && (
          <Opciones>
            <Palanca accion={() => setHistoria(historia.slice(0, -1))}>
              <ArrowLeft size={17} aria-hidden />
              Atrás
            </Palanca>
            {fin && (
              <Palanca
                principal
                accion={() =>
                  setHistoria([{ tipo: visita.tipo === 'Obra nueva' ? 'Avería' : 'Obra nueva' }])
                }
              >
                {visita.tipo === 'Avería' ? 'Probar obra nueva' : 'Probar avería'}
              </Palanca>
            )}
          </Opciones>
        )}
        <Aviso tipo={paso === 'listo' ? 'ok' : fin ? 'alerta' : 'info'}>
          {paso === 'listo'
            ? 'Rosa puede revisar el caso. No se envía el mensaje ni se confirma una salida.'
            : fin
              ? 'Aquí termina la consulta sin recoger datos ni prometer atención.'
              : 'Haz dos pruebas. Pide obra nueva en Valdelacalzada y luego una reparación de otro instalador.'}
        </Aviso>
      </Paso>
    </Banco>
  );
}
