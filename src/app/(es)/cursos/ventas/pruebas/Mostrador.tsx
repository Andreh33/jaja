import Image from 'next/image';
import { useState } from 'react';
import { AppWindow, Store, WifiOff } from 'lucide-react';
import {
  caja,
  lecturaWeb,
  terminal,
  type Caja,
  type Canal,
  type Conexion,
  type Resultado,
} from '@/lib/ventas/pruebas';
import { type Comprobacion, Aviso, Banco, Impreso, Marca, Opciones, Palanca, Paso } from './Banco';
import s from './mostrador.module.css';

function Ticket({ actual }: { actual: Caja }) {
  const { estado, canal, conexion, intento } = actual;
  return (
    <div className={s.show}>
      <div className={s.photo}>
        <Image
          alt="Parka Duna usada en el ejemplo"
          src="/estudio/duna.webp"
          width={320}
          height={320}
          unoptimized
        />
        <div>
          <b>Duna</b>
          <span>Parka / M</span>
        </div>
      </div>
      <div className={s.paper} key={intento}>
        <Impreso marca={'Ref. D-' + String(intento).padStart(2, '0')}>
          <div className={s.terminal}>
            Duna <b>1 × M</b>
          </div>
          <div className={s.operation}>
            <span>{canal ?? 'Sin reserva'}</span>
            <b>{estado}</b>
          </div>
          <div className={s.counter}>
            Cobros confirmados <b key={estado}>{Number(estado === 'Vendida')}</b>
          </div>
          <div aria-hidden className={s.barcode} />
          <Marca actual={estado === 'Vendida' || estado === 'Libre'}>
            {estado === 'Vendida'
              ? 'Pagada'
              : estado === 'Pendiente'
                ? 'Comprobar'
                : estado === 'Reservada'
                  ? 'En espera'
                  : 'Disponible'}
          </Marca>
        </Impreso>
      </div>
      <dl className={s.both}>
        <div>
          <dt>
            <Store aria-hidden size={16} />
            Caja
          </dt>
          <dd>{estado === 'Libre' ? 'Disponible' : estado === 'Vendida' ? 'Agotada' : 'Retenida'}</dd>
        </div>
        <div>
          <dt>
            <AppWindow aria-hidden size={16} />
            Web
          </dt>
          <dd>{lecturaWeb(actual)}</dd>
        </div>
      </dl>
      <div className={s.status}>
        {conexion === 'Al cierre'
          ? actual.ficheroAgotado
            ? 'Fichero del cierre · 0 unidades'
            : 'Último fichero · 1 unidad'
          : 'Inventario compartido de prueba'}
      </div>
    </div>
  );
}

function indicacion(c: Caja) {
  if (c.estado === 'Vendida') {
    if (c.ficheroAgotado)
      return 'Ahora la web ve cero. ¿Qué pasaba entre la venta y la llegada del fichero?';
    if (c.conexion === 'Al cierre')
      return 'La caja ya no tiene la M. La web todavía lee una en el fichero. Simula el cierre para actualizarlo.';
    return 'Ambos canales ven la venta. No se puede confirmar un segundo cobro de la misma unidad.';
  }
  if (c.estado === 'Pendiente')
    return 'Se ha perdido la respuesta. Mantén la reserva y pide a la persona autorizada que consulte esta operación con el proveedor.';
  if (c.estado === 'Reservada')
    return 'Queda una M retenida. ¿Qué sucede si la otra persona trata de comprarla mientras tanto?';
  if (c.intento)
    return 'Rechazo confirmado. Se libera una sola unidad. Prueba otro canal o una pérdida de conexión.';
  return c.conexion === 'Al cierre'
    ? 'La tienda sube un fichero al cerrar. Prueba ambos canales.'
    : 'Aquí simulamos que los dos canales comparten el inventario al instante. Elige quién intenta comprar primero.';
}

export default function Mostrador({ visto }: Comprobacion) {
  const [actual, cambiar] = useState(caja);
  const [aviso, marcar] = useState('');
  const { conexion, estado, canal, intento, ficheroAgotado } = actual;
  const enCaja = conexion === 'Al cierre';
  const activa = estado === 'Reservada' || estado === 'Pendiente';
  const pendiente = estado === 'Pendiente';
  function reservar(canal: Canal) {
    if (estado !== 'Libre') {
      if (!enCaja && activa) visto?.(1);
      marcar(
        estado === 'Vendida'
          ? 'Esa M ya se ha vendido. Ningún otro cobro puede pasar.'
          : 'Esta M ya está retenida. Se bloquea el segundo intento de compra.',
      );
      return;
    }
    if (enCaja && canal === 'Web') {
      marcar(
        'Solo consulta. El fichero puede estar desactualizado. Comprueba en caja cada pedido antes de ofrecer el cobro.',
      );
      return;
    }
    marcar('');
    cambiar((c) => terminal(c, { tipo: 'reservar', canal }));
  }
  function resolver(resultado: Resultado | 'Sin señal') {
    if (pendiente && resultado !== 'Sin señal') visto?.(2);
    marcar('');
    cambiar((c) => terminal(c, { tipo: 'respuesta', resultado, id: intento }));
  }
  function reiniciar(opcion: Conexion) {
    marcar('');
    cambiar({ ...caja, conexion: opcion });
  }
  const nota = aviso || indicacion(actual);
  return (
    <Banco imagen={<Ticket actual={actual} />}>
      <Paso
        titulo={
          estado === 'Libre'
            ? 'Última M en tienda'
            : estado === 'Vendida'
              ? 'Una venta confirmada'
              : pendiente
                ? '¿Qué dice el proveedor?'
                : 'Reserva en ' + (canal === 'Caja' ? 'caja' : 'la web')
        }
        accion={() => reiniciar(conexion)}
        revisar={estado}
      >
        {estado === 'Libre' && (
          <div>
            <h4>¿Cuándo llegan las ventas a la web?</h4>
            <Opciones grupo="Actualización del inventario">
              {(['Al cierre', 'En directo'] as const).map((modo) => (
                <Palanca
                  key={modo}
                  accion={() => {
                    cambiar((c) => terminal(c, { tipo: 'cambiar', conexion: modo }));
                    marcar('');
                  }}
                  seleccion={conexion === modo}
                >
                  {modo}
                </Palanca>
              ))}
            </Opciones>
          </div>
        )}
        <Aviso
          tipo={
            aviso || pendiente
              ? 'alerta'
              : estado === 'Vendida' || (estado === 'Libre' && intento)
                ? 'ok'
                : 'info'
          }
        >
          {nota}
        </Aviso>
        {estado === 'Libre' && (
          <Opciones>
            <Palanca principal accion={() => reservar('Caja')}>
              <Store aria-hidden size={17} />
              Reservar en caja
            </Palanca>
            <Palanca accion={() => reservar('Web')}>
              <AppWindow aria-hidden size={17} />
              Comprar en la web
            </Palanca>
          </Opciones>
        )}
        {activa && (
          <div>
            <h4>{pendiente ? 'Resultado verificado de esta operación' : 'Simula la respuesta al cobro'}</h4>
            <Opciones>
              <Palanca principal accion={() => resolver('Aceptado')}>
                {pendiente ? 'Consta pagado' : 'Pago aceptado'}
              </Palanca>
              <Palanca accion={() => resolver('Rechazado')}>
                {pendiente ? 'Consta rechazado' : 'Pago rechazado'}
              </Palanca>
              {!pendiente && (
                <Palanca accion={() => resolver('Sin señal')}>
                  <WifiOff size={17} aria-hidden />
                  Se pierde la conexión
                </Palanca>
              )}
            </Opciones>
          </div>
        )}
        {estado !== 'Libre' && (
          <Opciones>
            {estado === 'Vendida' && enCaja && !ficheroAgotado && (
              <Palanca
                principal
                accion={() => {
                  cambiar((c) => terminal(c, { tipo: 'cerrar' }));
                  marcar('');
                  visto?.(0);
                }}
              >
                Importar el cierre
              </Palanca>
            )}
            <Palanca accion={() => reservar(canal === 'Caja' ? 'Web' : 'Caja')}>
              Intentar otra compra en {canal === 'Caja' ? 'la web' : 'caja'}
            </Palanca>
            {estado === 'Vendida' && (
              <Palanca accion={() => reiniciar(enCaja ? 'En directo' : 'Al cierre')}>
                Probar {enCaja ? 'en directo' : 'con fichero al cierre'}
              </Palanca>
            )}
          </Opciones>
        )}
        <p>
          {enCaja
            ? 'Con un fichero diario, confirma cada pedido o separa las existencias de cada canal.'
            : 'Para que funcione así en tienda hay que validar el programa, su versión y cómo se reserva cada talla.'}
        </p>
      </Paso>
    </Banco>
  );
}
