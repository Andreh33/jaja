import { useId, useState } from 'react';
import { ArrowDownToLine, RefreshCw, Store, Truck, WifiOff } from 'lucide-react';
import {
  inventario,
  libres,
  obrador,
  type Entrega,
  type Movimiento,
  type Obrador,
  type Resultado,
  type Tarro,
} from '@/lib/ventas/pruebas';
import { type Comprobacion, Aviso, Banco, Opciones, Palanca, Paso } from './Banco';
import s from './miel.module.css';

function Cesta({ stock }: { stock: Obrador }) {
  const id = useId();
  const pintura = (nombre: string) => 'url(#' + id + nombre + ')';
  const { encina, flores, cajas, disponibles } = libres(stock);
  const retenida = !!stock.reserva;
  const faltan = disponibles === 0 && !retenida;
  return (
    <div className={s.shelf}>
      <div className={s.free} key={disponibles}>
        <b>{disponibles}</b> {disponibles === 1 ? 'cesta disponible' : 'cestas disponibles'}
      </div>
      <svg className={s.box} viewBox="0 0 405 206" aria-hidden="true" focusable="false">
        <defs>
          <linearGradient id={id + 'tapa'}>
            <stop stopColor="#452810" />
            <stop offset=".08" stopColor="#e7a036" />
            <stop offset=".23" stopColor="#ffdc82" />
            <stop offset=".3" stopColor="#cf913c" />
            <stop offset=".71" stopColor="#bc701a" />
            <stop offset=".89" stopColor="#ffcf5b" />
            <stop offset="1" stopColor="#683913" />
          </linearGradient>
          <linearGradient id={id + 'encina'}>
            <stop stopColor="#3a1608" />
            <stop offset=".07" stopColor="#9b3c05" />
            <stop offset=".16" stopColor="#6d2905" />
            <stop offset=".53" stopColor="#883709" />
            <stop offset=".85" stopColor="#451602" />
            <stop offset="1" stopColor="#b34f0e" />
          </linearGradient>
          <linearGradient id={id + 'flores'}>
            <stop stopColor="#78360f" />
            <stop offset=".09" stopColor="#d4810f" />
            <stop offset=".35" stopColor="#fdbe30" />
            <stop offset=".8" stopColor="#d26d00" />
            <stop offset=".95" stopColor="#ffd555" />
            <stop offset="1" stopColor="#7b3500" />
          </linearGradient>
          <linearGradient id={id + 'vidrio'}>
            <stop stopColor="#a5d6dc" stopOpacity=".4" />
            <stop offset=".07" stopColor="#fff" stopOpacity=".02" />
            <stop offset=".14" stopColor="#fff" stopOpacity=".45" />
            <stop offset=".17" stopColor="#fff" stopOpacity=".25" />
            <stop offset=".21" stopColor="#fff" stopOpacity=".05" />
            <stop offset=".42" stopColor="#fff" stopOpacity="0" />
            <stop offset=".93" stopColor="#270f0a" stopOpacity=".1" />
            <stop offset=".96" stopColor="#fff" stopOpacity=".42" />
            <stop offset="1" stopColor="#fff" stopOpacity=".1" />
          </linearGradient>
          <linearGradient id={id + 'madera'} x1="0" x2="0" y2="1">
            <stop stopColor="#e5b474" />
            <stop offset="1" stopColor="#ad6837" />
          </linearGradient>
          <pattern id={id + 'rosca'} patternUnits="userSpaceOnUse" width="3" height="10">
            <path d="M.6 0v10" stroke="#432a0d" opacity=".34" strokeWidth="1.2" />
          </pattern>
          <pattern id={id + 'hilo'} patternUnits="userSpaceOnUse" width="42" height="11">
            <path
              d="M0 5C9 3 28 7 42 5M0 2H42M0 8Q20 5 42 8"
              stroke="#683e14"
              strokeWidth=".7"
              fill="none"
              opacity=".23"
            />
          </pattern>
        </defs>
        <ellipse cx="204" cy="188" rx="194" ry="12" fill="#060f14" opacity=".28" />
        <path d="M11 96L44 70H360L393 96L382 180H22Z" fill="#91522b" stroke="#d09250" strokeWidth="3" />
        <g className={s.jars} data-held={retenida}>
          {(['encina', 'flores', 'flores'] as const).map((tipo, i) => {
            const vacio = faltan && (i === 0 ? encina < 1 : flores < i);
            return (
              <g key={i} transform={'translate(' + (37 + i * 111) + ' 25)'} opacity={vacio ? 0.16 : 1}>
                <path
                  d="M13 18H93V26Q106 34 106 47V124Q106 136 94 136H12Q0 136 0 124V47Q0 34 13 26Z"
                  fill="#e1feff"
                  stroke="#acd7da"
                  strokeWidth="1.3"
                  fillOpacity=".42"
                />
                <path
                  d="M13 29H93Q103 36 103 47V123Q103 132 94 132H12Q3 132 3 123V47Q3 36 13 29"
                  fill={pintura(tipo)}
                />
                <ellipse cx="53" cy="29" rx="42" ry="4" fill="#fcb338" opacity=".43" />
                <path d="M7 52Q53 58 99 52V109Q53 115 7 109Z" fill={i ? '#fbf2da' : '#354435'} />
                <g fill={i ? '#65512e' : '#f5d992'}>
                  {Array.from({ length: 6 }, (_, n) => (
                    <ellipse
                      key={n}
                      cx="53"
                      cy="62"
                      rx="1.8"
                      ry="4"
                      transform={'rotate(' + n * 60 + ' 53 67)'}
                    />
                  ))}
                  <circle cx="53" cy="67" r="2" fill="#cb832b" />
                  <text
                    x="53"
                    y="88"
                    textAnchor="middle"
                    fontFamily="Georgia, serif"
                    fontSize="18"
                    fontStyle="italic"
                  >
                    {i ? 'Flores' : 'Encina'}
                  </text>
                  <text x="53" y="100" textAnchor="middle" fontSize="8.5" letterSpacing="2.2">
                    MIEL
                  </text>
                </g>
                <path
                  d="M13 18H93V26Q106 34 106 47V124Q106 136 94 136H12Q0 136 0 124V47Q0 34 13 26Z"
                  fill={pintura('vidrio')}
                />
                <path
                  d="M10 44Q11 38 16 36M22 37L24 36"
                  stroke="#fff4dd"
                  strokeWidth="3.3"
                  strokeLinecap="round"
                  fill="none"
                  opacity=".8"
                />
                <rect x="7" y="6" width="92" height="17" rx="4" fill={pintura('tapa')} />
                <rect x="9" y="8" width="88" height="12" fill={pintura('rosca')} />
                <ellipse cx="53" cy="6" rx="45" ry="5" fill="#edb85c" stroke="#ffda76" strokeWidth="1.2" />
                <ellipse cx="53" cy="6" rx="36" ry="3" fill="#bd822b" stroke="#ffe096" strokeWidth=".6" />
                <rect x="7" y="20" width="92" height="4" rx="2" fill={pintura('tapa')} />
              </g>
            );
          })}
        </g>
        <path d="M11 96L34 142H371L393 96L383 186H21Z" fill="#cc8749" />
        <path d="M16 141H388L383 186H21Z" fill={pintura('madera')} stroke="#fae1ab" strokeWidth="1.2" />
        <path d="M16 141H388L383 186H21Z" fill={pintura('hilo')} />
        <rect x="49" y="143" width="10" height="43" fill="#734025" opacity=".8" />
        <rect x="344" y="143" width="10" height="43" fill="#734025" opacity=".8" />
        <g fill="#724220">
          {[31, 373].map((x) => (
            <g key={x}>
              <circle cx={x} cy="152" r="2.5" />
              <circle cx={x} cy="175" r="2.5" />
            </g>
          ))}
        </g>
        <text
          x="202"
          y="170"
          textAnchor="middle"
          fill="#513117"
          fontSize="15"
          fontWeight="650"
          letterSpacing="3.4"
        >
          {retenida ? 'RESERVADA' : 'MONTIJO'}
        </text>
      </svg>
      <dl className={s.stock} aria-label="Existencias libres">
        {Object.entries({ Encina: encina, Flores: flores, Cajas: cajas }).map(([item, n]) => (
          <div key={item}>
            <dt>{item}</dt>
            <dd key={n}>{n}</dd>
          </div>
        ))}
      </dl>
      <div className={s.held}>
        {stock.pagados.length} {stock.pagados.length === 1 ? 'pagada' : 'pagadas'} · {retenida ? 1 : 0} en
        reserva
      </div>
    </div>
  );
}

function mensaje(o: Obrador, ultimo: Movimiento, anterior: Obrador) {
  const { disponibles, encina, flores } = libres(o);
  const saldo =
    disponibles === 1 ? 'Queda 1 cesta disponible.' : 'Quedan ' + disponibles + ' cestas disponibles.';
  if (anterior === o) return 'Aviso repetido. Ya se procesó la operación. ' + saldo;
  switch (ultimo.tipo) {
    case 'vender':
      if (!disponibles)
        return (
          'Sin cestas libres. ' +
          (!encina ? 'Falta encina.' : 'No quedan dos tarros de flores.') +
          (o.reserva ? ' La reserva se mantiene.' : '')
        );
      return (
        'Un tarro de ' +
        ultimo.tarro +
        ' menos. ' +
        saldo +
        ' ' +
        (Math.floor(flores / 2) < encina ? 'Ahora limitan las flores.' : '')
      );
    case 'reservar':
      return 'Se apartan una caja y tres tarros hasta saber el resultado. ' + saldo;
    case 'respuesta':
      if (ultimo.resultado === 'Sin confirmación')
        return 'La reserva sigue activa. Comprueba el estado del pedido con el proveedor antes de repetir el cobro.';
      return (
        (ultimo.resultado === 'Aceptado'
          ? 'Pago confirmado. La reserva pasa a venta sin descontar nada más. '
          : 'Rechazo confirmado. Los tres tarros y la caja vuelven a estar libres. ') + saldo
      );
    case 'devolver':
      return 'Devolución simulada tras comprobar el estado de los artículos. Se repone una cesta. ' + saldo;
  }
}

export default function Miel({ visto }: Comprobacion) {
  const [datos, actualizar] = useState({ o: obrador, texto: '' });
  const [entrega, seleccionar] = useState<Entrega>('Recogida');
  const { o, texto } = datos;
  const { reserva, ultimo, pagados } = o;
  const stock = libres(o);
  const envio = entrega === 'Envío';
  const costo = envio ? 6 : 0;
  function mover(m: Movimiento) {
    if (m.tipo === 'vender' && m.tarro === 'encina' && stock.disponibles === 3) visto?.(0);
    if (m.tipo === 'respuesta' && m.resultado === 'Rechazado' && m.id === ultimo?.id) visto?.(2);
    actualizar((actual) => {
      const siguiente = inventario(actual.o, m);
      return { o: siguiente, texto: mensaje(siguiente, m, actual.o) };
    });
  }
  function responder(resultado: Resultado | 'Sin confirmación') {
    if (reserva) mover({ tipo: 'respuesta', resultado, id: reserva.id });
  }
  const venta = (tarro: Tarro) => mover({ tipo: 'vender', tarro });
  const devuelto = pagados.at(-1);
  function reset() {
    actualizar({ o: obrador, texto: '' });
    seleccionar('Recogida');
  }
  return (
    <Banco imagen={<Cesta stock={o} />}>
      <Paso
        titulo="Mostrador de Toni"
        accion={reset}
        revisar={String(reserva?.id) + String(reserva?.pendiente)}
      >
        <div>
          <h4>Simula la venta de un tarro suelto</h4>
          <Opciones>
            <Palanca disabled={!stock.encina} accion={() => venta('encina')}>
              Vender 1 de encina
            </Palanca>
            <Palanca disabled={!stock.flores} accion={() => venta('flores')}>
              Vender 1 de flores
            </Palanca>
          </Opciones>
        </div>
        <div>
          <h4>
            {reserva
              ? 'Pedido ' + reserva.id + ' · ' + reserva.entrega
              : 'Tienda online · Una cesta de regalo'}
          </h4>
          {!reserva && (
            <Opciones grupo="Forma de entrega">
              <Palanca accion={() => seleccionar('Recogida')} seleccion={!envio}>
                <Store size={17} aria-hidden />
                Recogida
              </Palanca>
              <Palanca
                accion={() => {
                  seleccionar('Envío');
                  visto?.(1);
                }}
                seleccion={envio}
              >
                <Truck size={17} aria-hidden />
                Envío a Madrid
              </Palanca>
            </Opciones>
          )}
          <div className={s.quote}>
            <span>24 € + {costo} € de portes</span>
            <strong>Total {24 + costo} €</strong>
          </div>
          <div className={s.schedule}>
            {envio ? 'Entrega estimada de 2 a 3 días' : 'Recogida el viernes de 10 a 14 h'} · Ejemplo
          </div>
        </div>
        {reserva?.pendiente && (
          <p>
            <b>Pedido pendiente.</b> ¿Qué resultado ha verificado el proveedor de pago?
          </p>
        )}
        <Opciones>
          {reserva ? (
            <>
              <Palanca principal accion={() => responder('Aceptado')}>
                {reserva.pendiente ? 'Consta pagado' : 'Pago aceptado'}
              </Palanca>
              <Palanca accion={() => responder('Rechazado')}>
                {reserva.pendiente ? 'Consta rechazado' : 'Pago rechazado'}
              </Palanca>
              {!reserva.pendiente && (
                <Palanca accion={() => responder('Sin confirmación')}>
                  <WifiOff size={17} aria-hidden />
                  Sin respuesta del banco
                </Palanca>
              )}
            </>
          ) : (
            <Palanca
              principal
              disabled={!stock.disponibles}
              accion={() => mover({ tipo: 'reservar', entrega })}
            >
              {stock.disponibles ? 'Reservar 1 cesta' : 'Sin cestas disponibles'}
            </Palanca>
          )}
        </Opciones>
        <Aviso tipo={reserva || !stock.disponibles ? 'alerta' : texto ? 'ok' : 'info'}>
          {texto ||
            'Con tres tarros de encina y diez de flores salen tres cestas. Vende un tarro de encina y mira cuántas quedan.'}
        </Aviso>
        {(ultimo || devuelto) && (
          <Opciones>
            {ultimo && (
              <Palanca accion={() => mover({ tipo: 'respuesta', ...ultimo })}>
                <RefreshCw size={17} aria-hidden />
                Repetir aviso del pago {ultimo.id}
              </Palanca>
            )}
            {devuelto && (
              <Palanca accion={() => mover({ tipo: 'devolver', id: devuelto.id })}>
                <ArrowDownToLine size={17} aria-hidden />
                Devolver pedido {devuelto.id}
              </Palanca>
            )}
          </Opciones>
        )}
      </Paso>
    </Banco>
  );
}
