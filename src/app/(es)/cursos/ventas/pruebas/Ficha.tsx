import type { CaseKey } from '@/lib/ventas/routing';
import s from './ficha.module.css';

export const fichas = {
  web: {
    tipo: 'Web corporativa',
    alcance: 'Clasificar las consultas de riego antes de proponer una visita.',
    enMesa: 'Lista ficticia de localidades, servicios y condiciones de reparación.',
    ensayos: [
      ['Nueva instalación en Valdelacalzada', 'El borrador recoge el pueblo y el tipo de riego.'],
      ['Avería en un montaje ajeno', 'Se indica a quién acudir sin pedir contacto.'],
      ['Petición fuera de zona', 'Se pide validar la cobertura antes de concertar una visita.'],
    ],
    anotar: 'Qué consultas puede resolver el equipo sin una segunda llamada y cuáles necesitan revisión.',
    decide: 'Quién revisa solicitudes y quién confirma cobertura',
    bloqueo: 'Zona sin verificar o instalador desconocido',
    limite: 'Zonas, horarios y datos mínimos para atender cada caso',
  },
  shop: {
    tipo: 'Tienda online',
    alcance: 'Compartir tarros entre ventas sueltas y cestas de regalo.',
    enMesa: '3 tarros de encina, 10 de flores y 20 cajas. Cada cesta usa 1 de encina y 2 de flores.',
    ensayos: [
      ['Venta de un tarro de encina', 'La disponibilidad baja de tres cestas a dos.'],
      ['Recogida y envío', 'Se ve el importe final y el plazo antes de reservar.'],
      ['Dos avisos del mismo rechazo', 'La reserva se libera una sola vez.'],
    ],
    anotar: 'Qué vio cada canal, qué tarifa se aplicó y cómo quedó el inventario después de la prueba.',
    decide: 'Quién repone, prepara y confirma la entrega',
    bloqueo: 'Venta en mostrador sin conexión o pago pendiente',
    limite: 'Programa de caja, portes, pasarela y devoluciones',
  },
  tpv: {
    tipo: 'TPV y cobros',
    alcance: 'Gestionar una misma talla en caja y web sin vender dos veces la última unidad.',
    enMesa:
      'Una parka Duna de la talla M. Inventario ficticio con fichero diario y actualización en directo.',
    ensayos: [
      ['Caja vende con fichero al cierre', 'La web mantiene la consulta previa hasta recibir el cierre.'],
      ['Reserva con inventario compartido', 'La segunda compra se bloquea mientras dure la primera.'],
      ['Pérdida de la respuesta al cobro', 'Se retiene la unidad hasta verificar la operación.'],
    ],
    anotar: 'Qué información recibió la web, cuándo llegó y en qué momento se autorizó liberar la talla.',
    decide: 'Quién puede consultar y resolver el pago pendiente',
    bloqueo: 'Cobro de resultado desconocido o datos atrasados',
    limite: 'Versión de caja, pasarela, terminal y facturación',
  },
  ops: {
    tipo: 'Gestión a medida',
    alcance: 'Comunicar un cambio de medida desde la oficina al puesto de trabajo.',
    enMesa: 'Orden T-17 con 2 piezas de 1.200 mm. La versión B cambia la segunda a 1.150 mm.',
    ensayos: [
      [
        'Encargado autoriza la versión B',
        'La primera pieza conserva su medida. La segunda sigue en espera.',
      ],
      ['Retirada de A y recepción de B', 'El puesto confirma 1.150 mm antes de liberar la segunda pieza.'],
      ['Trabajo empezado antes del cambio', 'Se mantienen ambas versiones y se abre una incidencia.'],
    ],
    anotar:
      'Qué versión tenía cada persona, quién retiró la copia anterior y cuándo se dio la orden nueva.',
    decide: 'Quién autoriza, retira y acusa recibo',
    bloqueo: 'Pieza empezada o taller sin conexión',
    limite: 'Programa actual, permisos y circulación de copias',
  },
};

function Campo({ titulo, apoyo }: { titulo: string; apoyo: string }) {
  return (
    <div>
      <h3>{titulo}</h3>
      <p>{apoyo}</p>
      <div className={s.lineas} />
    </div>
  );
}

export default function Ficha({ caso }: { caso: CaseKey }) {
  const { tipo, alcance, enMesa, ensayos, anotar, decide, bloqueo, limite } = fichas[caso];
  return (
    <section data-copia="" className={s.ficha} aria-label="Ficha imprimible">
      <header>
        <strong>LATECH</strong>
        <span>Ficha de prueba · {tipo}</span>
        <b>Fecha ____ / ____ / ______</b>
      </header>
      <h2>{alcance}</h2>
      <p>{enMesa}</p>
      <table>
        <caption>Marca cada prueba como observada o pendiente</caption>
        <thead>
          <tr>
            <th>Qué probar</th>
            <th>Criterio de aceptación</th>
            <th>Se vio</th>
            <th>Pendiente</th>
          </tr>
        </thead>
        <tbody>
          {ensayos.map(([prueba, criterio]) => (
            <tr key={prueba}>
              <th scope="row">{prueba}</th>
              <td>{criterio}</td>
              <td>
                <i />
              </td>
              <td>
                <i />
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <Campo titulo="Resultado observado" apoyo={anotar} />
      <div className={s.pareja}>
        <Campo titulo="Responsabilidades" apoyo={decide} />
        <Campo titulo="Cómo resolver la excepción" apoyo={bloqueo} />
        <Campo titulo="Qué entra en la propuesta" apoyo={limite} />
        <Campo
          titulo="Qué falta por validar"
          apoyo="Dependencias, documentación o tercero que debe confirmar"
        />
      </div>
      <Campo
        titulo="Siguiente comprobación"
        apoyo="Qué se probará, quién lo preparará y cuándo se revisará en conjunto."
      />
      <footer>
        Simulación con datos ficticios. Usa solo ejemplos y funciones del equipo. No anotes datos
        personales, claves ni información de pagos. La ficha no constituye presupuesto ni aceptación de un
        encargo.
      </footer>
    </section>
  );
}
