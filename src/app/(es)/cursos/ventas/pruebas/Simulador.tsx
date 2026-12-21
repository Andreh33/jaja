'use client';

import { useRef, useState, useSyncExternalStore } from 'react';
import Link from 'next/link';
import Logo from '@/components/layout/Logo';
import {
  ArrowRight,
  ArrowUpRight,
  ChevronDown,
  Presentation,
  Printer,
  X,
  CircleCheck,
  CircleDashed,
} from 'lucide-react';
import { salesUrl, type CaseKey } from '@/lib/ventas/routing';
import Ficha, { fichas } from './Ficha';
import Riego from './Riego';
import Miel from './Miel';
import Mostrador from './Mostrador';
import Taller from './Taller';
import s from './simulador.module.css';

const muestras = {
  web: {
    titulo: '¿A qué fincas merece la pena salir?',
    lugar: 'Instaladora de riego · Puebla de la Calzada',
    entrada:
      'Rosa quiere distinguir un montaje nuevo de una avería antes de mandar una furgoneta. Solo reparan sus propias instalaciones.',
    Demo: Riego,
    ejemplo: 'Toldos Noa',
    url: '/proyectos/toldos-noa',
    pista:
      'Abre el sitio desde la ficha y busca cómo se distinguen los tipos de encargo. El recorrido de riego es una propuesta para este ejercicio.',
    pregunta:
      'Si hoy os llaman tres fincas, ¿qué tiene que saber Rosa para decidir a cuál mandar la furgoneta?',
    prueba:
      'Cuenta con Rosa durante dos semanas cuántos avisos traen los datos que necesita y cuántos requieren otra llamada. Compara después un periodo parecido, teniendo en cuenta la temporada.',
    limite:
      'Revisa los pueblos que cubren, a quién atienden y en qué horario. No prometas respuesta urgente ni una posición en Google.',
  },
  shop: {
    titulo: '¿Cuántas cestas se pueden vender?',
    lugar: 'Obrador de miel · Montijo',
    entrada:
      'Una cesta lleva un tarro de encina y dos de flores. Toni también vende tarros sueltos. Prueba qué ocurre cuando alguien compra en el mostrador.',
    Demo: Miel,
    ejemplo: 'González del Viejo',
    url: '/proyectos/gonzalez-del-viejo',
    pista:
      'Entra desde la ficha y busca la referencia 168936. Localiza las opciones de entrega sin hacer un pedido. La conexión con la caja de Toni queda por estudiar.',
    pregunta:
      'Si te pido una cesta para recoger y otra para enviar, ¿qué tienes que comprobar antes de darme el sí?',
    prueba:
      'Pide a Toni una venta suelta y un pedido simultáneo de ejemplo. Rechaza el pago y repite el aviso. La cesta debe volver al inventario una sola vez.',
    limite:
      'Comprueba caja, proveedor de pago, portes, recogida y devoluciones. Si no se puede actualizar el inventario a tiempo, valora separar físicamente los tarros de cada canal. Los importes y plazos de la prueba son ficticios.',
  },
  tpv: {
    titulo: 'Dos ventas y una sola talla.',
    lugar: 'Tienda de ropa · Badajoz',
    entrada:
      'La última M de la parka Duna se vendió en caja y cinco minutos después la pagaron por internet. Prueba dos formas de evitarlo.',
    Demo: Mostrador,
    ejemplo: 'Tienda de demostración',
    url: '/tienda/online',
    pista:
      'En la ficha de Duna, elige la talla M y revisa cómo recibirla. Así puedes enseñar la elección de talla. La compatibilidad con la caja se comprueba por separado.',
    pregunta: 'Cuando vendéis la última M en caja, ¿cuándo se entera la web?',
    prueba:
      'Pide el nombre y la versión del programa, sin claves. Simula con las dos socias una venta y una pérdida de conexión. Acordad quién puede consultar un pago pendiente.',
    limite:
      'Separa el datáfono del banco, el programa de caja, la pasarela web y la emisión de facturas. Comprueba con proveedor y asesoría qué se puede mantener y qué habría que adaptar.',
  },
  ops: {
    titulo: '¿Qué hoja llega al taller?',
    lugar: 'Taller de fabricación · Vegas Bajas',
    entrada:
      'El cliente cambia una medida. Oficina actualiza el programa, pero el taller aún trabaja con papel. Sigue la orden hasta que ambos vean la misma versión.',
    Demo: Taller,
    ejemplo: 'Panelex',
    url: '/proyectos/panelex',
    pista:
      'Busca en su catálogo una medida de producto. Una ficha técnica sirve para presentar especificaciones. El control de versiones de T-17 es una simulación independiente.',
    pregunta:
      'Cuando cambia una medida, ¿quién la aprueba y quién se asegura de retirar la copia anterior?',
    prueba:
      'Sienta a oficina y taller con dos hojas de ejemplo. Cambia la segunda pieza y repite el ejercicio con el trabajo ya empezado. Deja que cada persona confirme su parte.',
    limite:
      'Conserva el programa actual como primera opción. Revisa permisos, intercambio de datos y el procedimiento sin conexión. Para la cita bastan el nombre del programa, su versión y documentos inventados.',
  },
};

// Never present an interactive counter before its React event handlers are ready.
const subscribe = () => () => {};
const hydrated = () => true;
const prerender = () => false;

export default function Simulador({ caso }: { caso: CaseKey }) {
  const { Demo, titulo, lugar, entrada, pregunta, prueba, limite, ejemplo, url, pista } = muestras[caso];
  const ready = useSyncExternalStore(subscribe, hydrated, prerender);
  const [vistos, anotar] = useState<number[]>([]);
  const { ensayos } = fichas[caso];
  function visto(indice: 0 | 1 | 2) {
    anotar((prev) => (prev.includes(indice) ? prev : [...prev, indice]));
  }
  const dialog = useRef<HTMLDialogElement>(null);
  const [abierto, presentar] = useState(false);
  function mostrar() {
    const el = dialog.current;
    if (!el) return;
    presentar(true);
    el.showModal();
    el.scrollTop = 0;
  }
  return (
    <section
      className={s.sim}
      aria-labelledby="ventas-prueba"
      aria-busy={!ready}
      data-prueba={ready ? caso : undefined}
    >
      <header className={s.head}>
        <div className={s.intro}>
          <span>{lugar}</span>
          <button
            type="button"
            className={s.open}
            disabled={!ready}
            aria-haspopup="dialog"
            onClick={mostrar}
          >
            <Presentation size={17} aria-hidden />
            Presentar
          </button>
        </div>
        <h2 id="ventas-prueba">{titulo}</h2>
        <p>{entrada}</p>
      </header>
      {ready ? (
        <Demo visto={visto} />
      ) : (
        <div className={s.waiting} role="status">
          Preparando la demostración…
        </div>
      )}
      <dialog
        className={s.presentation}
        ref={dialog}
        onClose={() => presentar(false)}
        aria-labelledby="ventas-presentacion"
      >
        <div className={s.wrap}>
          <div className={s.mast}>
            <Logo size="sm" />
            <button type="button" className={s.close} onClick={() => dialog.current?.close()}>
              <X size={18} aria-hidden />
              Cerrar
            </button>
          </div>
          <small>Prueba sin envíos ni cobros reales</small>
          <h2 id="ventas-presentacion">{titulo}</h2>
          {abierto && <Demo />}
        </div>
      </dialog>
      <div className={s.tail}>
        <small>Simulación local · Sin envíos ni cobros reales</small>
        <Link href={salesUrl('ensayo', caso)} prefetch={false}>
          Ensayar la conversación <ArrowRight size={17} aria-hidden />
        </Link>
      </div>
      <details className={s.tips}>
        <summary>
          Comprobaciones{' '}
          <span className={s.count} aria-live="polite">
            {vistos.length} de {ensayos.length}
          </span>
          <ChevronDown size={20} aria-hidden />
        </summary>
        <ul className={s.checks}>
          {ensayos.map(([nombre, objetivo], i) => {
            const hecho = vistos.includes(i);
            const Icono = hecho ? CircleCheck : CircleDashed;
            return (
              <li key={nombre} data-hecho={hecho}>
                <Icono aria-hidden size={19} />
                <div>
                  <b>
                    <span className="sr-only">{hecho ? 'Visto. ' : 'Pendiente. '}</span>
                    {nombre}
                  </b>
                  <p>{objetivo}</p>
                </div>
              </li>
            );
          })}
        </ul>
        <p className={s.info}>
          Se marcan al probarlas en esta página. Puedes reiniciar la escena y seguir comprobando. Se borran
          al salir. «Presentar» abre una copia independiente.
        </p>
      </details>
      <details className={s.tips}>
        <summary>
          Cómo enseñárselo al cliente <ChevronDown size={20} aria-hidden />
        </summary>
        <blockquote>«{pregunta}»</blockquote>
        <div className={s.columns}>
          <div>
            <h3>Deja que lo pruebe</h3>
            <p>{prueba}</p>
            <p>{limite}</p>
          </div>
          <div>
            <h3>Qué puedes enseñar hoy</h3>
            <p>{pista}</p>
            <a href={url} target="_blank" rel="noreferrer">
              {ejemplo}
              <ArrowUpRight size={16} aria-hidden />
              <span className="sr-only">Se abre en otra pestaña</span>
            </a>
          </div>
        </div>
        <div className={s.print}>
          <p>
            Lleva una hoja a la reunión para anotar lo que funcionó, las excepciones y quién tiene que
            validarlo.
          </p>
          <button type="button" onClick={() => window.print()}>
            <Printer aria-hidden size={17} />
            Imprimir ficha de prueba
          </button>
        </div>
      </details>
      <Ficha caso={caso} />
    </section>
  );
}
