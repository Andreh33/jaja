import { useId, useState } from 'react';
import { ArrowRight, ShieldAlert } from 'lucide-react';
import { medidas, orden, taller, type Accion, type Orden } from '@/lib/ventas/pruebas';
import { type Comprobacion, Aviso, Banco, Marca, Opciones, Palanca, Paso } from './Banco';
import s from './taller.module.css';

function Plano({ pedido }: { pedido: Orden }) {
  const id = useId();
  const { primera, oficina, puesto, autorizada } = medidas(pedido);
  const anterior = puesto === 1200 && puesto !== oficina;
  const aprobado = pedido.fase !== 'Revisión' && pedido.fase !== 'Incidencia';
  return (
    <div className={s.drawings}>
      <div className={s.office}>
        <div>
          <b>Oficina</b>
          <span>Orden T-17 · {oficina === 1200 ? 'A' : 'B'}</span>
        </div>
        <div>
          <span>01 · {primera} mm</span>
          <strong key={oficina}>02 · {oficina} mm</strong>
        </div>
        <span>
          {aprobado
            ? 'Versión autorizada'
            : pedido.fase === 'Revisión'
              ? 'En revisión'
              : 'Incidencia abierta'}
        </span>
      </div>
      <div className={s.clip} />
      <div className={s.paper} key={puesto}>
        <div className={s.head}>
          <div>
            <strong>T-17</strong> <b>{puesto === null ? '—' : puesto === 1200 ? 'A' : 'B'}</b>
          </div>
          <div>
            Taller
            <br />
            <span>{puesto === null ? 'Sin hoja' : 'Copia en papel'}</span>
          </div>
        </div>
        <svg viewBox="0 0 339 126" aria-hidden="true" focusable="false">
          <defs>
            <pattern
              id={id}
              width="8"
              height="5"
              patternUnits="userSpaceOnUse"
              patternTransform="rotate(45)"
            >
              <rect width="1.25" height="5" fill="#466955" />
            </pattern>
          </defs>
          {[primera, puesto].map((n, i) => {
            const x = 45,
              ancho = n === 1150 ? 248 : 259;
            return (
              <g transform={'translate(0 ' + (15 + i * 62) + ')'} key={i}>
                <text x="0" y="12" fontSize="13" fill="#4a544f">
                  0{i + 1}
                </text>
                <rect
                  x={x}
                  y="-5"
                  width={ancho}
                  height="21"
                  fill={i && !autorizada ? 'none' : 'url(#' + id + ')'}
                  stroke="#29423f"
                  strokeWidth="1.4"
                  strokeDasharray={i && !autorizada ? '4 4' : ''}
                />
                <path
                  d={
                    'M45 18v24 m0 -10h' + ancho + 'm0 -14v24M40 36l10 -8 M' + (x + ancho - 5) + ' 36l10 -8'
                  }
                  stroke="#394a48"
                  fill="none"
                />
                <rect x="134" y="21" width="80" height="23" fill="#f3efdf" />
                <text
                  x="174"
                  y="38"
                  textAnchor="middle"
                  fill={i && anterior ? '#942b17' : '#1b3b38'}
                  fontSize="16"
                  fontWeight="600"
                >
                  {n ? n + ' mm' : '—'}
                </text>
                {i > 0 && n === 1150 && <path d="M296 -5h8v21h-8Z" fill="#af542d" />}
                {i > 0 && anterior && (
                  <path
                    d="M130 38Q159 33 218 24M135 41L215 29"
                    fill="none"
                    stroke="#af3b22"
                    strokeWidth="2.2"
                    strokeLinecap="round"
                  />
                )}
              </g>
            );
          })}
        </svg>
        <div className={s.foot}>
          <span>
            01 · Igual
            <br />
            02 · {autorizada ? 'Apta' : 'En espera'}
          </span>
          <Marca actual={!!autorizada}>
            {puesto === null
              ? 'Sin copia'
              : anterior
                ? 'Retirar A'
                : autorizada
                  ? puesto === 1150
                    ? 'B liberada'
                    : 'Vigente'
                  : 'B recibida'}
          </Marca>
        </div>
      </div>
    </div>
  );
}

type Etapa = { titulo: string; guia: string; accion?: Accion; boton?: string; nota: string };
const flujo: Record<Orden['fase'], Etapa> = {
  Inicial: {
    titulo: 'Oficina · Orden T-17',
    guia: 'Son dos piezas de 1.200 mm. El taller tiene la hoja A. El cliente pide cambiar solo la segunda a 1.150 mm.',
    accion: 'cambiar',
    boton: 'Cambiar la segunda pieza',
    nota: 'Prueba también a iniciar la segunda pieza antes de cambiar la medida.',
  },
  Incidencia: {
    titulo: 'Encargado y oficina',
    guia: 'La pieza ya estaba en curso. El encargado registra la incidencia y conserva la medida anterior. Oficina y taller revisan juntos lo realizado.',
    accion: 'revisar',
    boton: 'Acordar una nueva pieza',
    nota: 'Para el ejemplo se aparta la pieza empezada. El destino del trabajo previo requiere una decisión de los responsables.',
  },
  Revisión: {
    titulo: 'Encargado · Revisión B',
    guia: 'Comprueba el cambio. La primera pieza mantiene su medida y la segunda queda en espera hasta que el encargado lo autorice.',
    accion: 'aprobar',
    boton: 'Aprobar la hoja B',
    nota: 'Quien tiene la hoja A sigue viendo 1.200 mm. Hay que avisarle y confirmar que deja de usarla.',
  },
  Aprobada: {
    titulo: 'Taller · Copia antigua',
    guia: 'La oficina ya ve 1.150 mm. En el puesto sigue la hoja anterior. Pide a la persona que la tiene que la retire.',
    accion: 'retirar',
    boton: 'Confirmar retirada de A',
    nota: 'Una pantalla sola no recupera el papel. En este ejercicio la oficina necesita constancia de la retirada.',
  },
  Retirada: {
    titulo: 'Taller · Sin copia',
    guia: 'La hoja antigua se ha retirado. Entrega la B y pide a la persona del puesto que lea la nueva medida en voz alta.',
    accion: 'recibir',
    boton: 'Recibí B con 1.150 mm',
    nota: 'Imprimir y entregar son pasos distintos. Falta que el puesto confirme cuál tiene.',
  },
  Recibida: {
    titulo: 'Encargado · Último control',
    guia: 'El taller ha confirmado la B. Ya puedes dar paso a la segunda pieza con la misma referencia que maneja la oficina.',
    accion: 'liberar',
    boton: 'Liberar la pieza 02',
    nota: 'El cambio está autorizado, la copia anterior retirada y la nueva recibida. Queda liberar la pieza.',
  },
  Liberada: {
    titulo: 'Ambas partes coinciden',
    guia: 'La primera sigue a 1.200 mm. La segunda queda autorizada con la hoja B, a 1.150 mm. Las dos versiones quedan identificadas.',
    nota: '¿Qué persona retiraría la copia en tu taller? ¿Cómo se confirma el cambio si falla la conexión?',
  },
};

export default function Taller({ visto }: Comprobacion) {
  const [pedido, actualizar] = useState(orden);
  const [aviso, marcar] = useState(false);
  const [discrepancia, avisar] = useState(false);
  const { fase, empezada } = pedido;
  const { titulo, guia, accion, boton, nota } = flujo[fase];
  function avanzar(accion: Accion) {
    const siguiente = taller(pedido, accion);
    if (siguiente.fase === 'Aprobada') visto?.(0);
    if (siguiente.fase === 'Liberada') visto?.(1);
    if (siguiente.fase === 'Incidencia') visto?.(2);
    avisar(accion === 'discrepancia');
    actualizar(siguiente);
    marcar(false);
  }
  function restaurar(p: Orden = orden) {
    avisar(false);
    actualizar(p);
    marcar(false);
  }
  return (
    <Banco imagen={<Plano pedido={pedido} />}>
      <Paso titulo={titulo} accion={() => restaurar()} revisar={fase}>
        <p>{guia}</p>
        <Opciones>
          {fase === 'Inicial' && !empezada && (
            <Palanca accion={() => avanzar('empezar')}>Ya empezaron la pieza 02</Palanca>
          )}
          {fase === 'Retirada' && (
            <Palanca accion={() => avanzar('discrepancia')}>Me llegó A con 1.200 mm</Palanca>
          )}
          {fase !== 'Inicial' && fase !== 'Liberada' && fase !== 'Recibida' && fase !== 'Retirada' && (
            <Palanca accion={() => marcar(true)}>
              <ShieldAlert size={18} aria-hidden />
              ¿Puedo liberarla?
            </Palanca>
          )}
          {accion && (
            <Palanca principal accion={() => avanzar(accion)}>
              {boton}
              <ArrowRight size={17} aria-hidden />
            </Palanca>
          )}
          {fase === 'Liberada' && (
            <Palanca accion={() => restaurar({ ...orden, empezada: !empezada })} principal>
              {empezada ? 'Probar con la pieza sin empezar' : 'Probar con la pieza ya empezada'}
            </Palanca>
          )}
        </Opciones>
        <Aviso
          tipo={
            aviso || discrepancia || fase === 'Incidencia' || (fase === 'Inicial' && empezada)
              ? 'alerta'
              : fase === 'Liberada'
                ? 'ok'
                : 'info'
          }
        >
          {aviso && <b>Todavía no. </b>}
          {discrepancia
            ? 'El puesto ha recibido otra copia antigua. La pieza sigue en espera. Retírala y verifica la B antes de liberar.'
            : empezada && fase === 'Inicial'
              ? 'El taller ya empezó con la hoja A. Solicita el cambio y observa quién debe intervenir.'
              : nota}
        </Aviso>
        {fase !== 'Inicial' && (
          <div className={s.history}>
            <b>Historial de la pieza 02</b>
            <ol>
              <li>A · 1.200 mm{empezada ? ' · Iniciada' : ''}</li>
              <li>B · 1.150 mm · {fase}</li>
              {empezada && (
                <li>
                  {fase === 'Incidencia'
                    ? 'Pendiente de decisión conjunta'
                    : 'Incidencia revisada. Pieza anterior apartada.'}
                </li>
              )}
            </ol>
          </div>
        )}
      </Paso>
    </Banco>
  );
}
