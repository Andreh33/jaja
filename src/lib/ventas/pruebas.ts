// Pure state transitions for the four fictitious sales rehearsals. Nothing is persisted.
export const pueblos = ['Puebla de la Calzada', 'Montijo', 'Valdelacalzada', 'Otra localidad'] as const;
export type Pueblo = (typeof pueblos)[number];
export type Riego = 'Goteo' | 'Aspersión';
export type Averia = 'No sale agua' | 'Hay una fuga';
export type Visita =
  | { tipo: 'Obra nueva'; sistema?: Riego; zona?: Pueblo }
  | { tipo: 'Avería'; montaje?: 'Propio' | 'Ajeno' | 'Por comprobar'; problema?: Averia; zona?: Pueblo };
export function filtro(visita: Visita | null) {
  if (!visita)
    return {
      paso: 'motivo',
      texto: 'Elige qué necesitas. Imagina que estás entrando desde una finca.',
    } as const;
  if (visita.tipo === 'Avería') {
    if (!visita.montaje)
      return {
        paso: 'autor',
        texto: 'Antes de pedir el pueblo, comprueba quién hizo el montaje.',
      } as const;
    if (visita.montaje === 'Ajeno')
      return {
        paso: 'fuera',
        texto:
          'Solo reparamos instalaciones propias. Para esta avería, contacta con la empresa que hizo el montaje.',
      } as const;
    if (visita.montaje === 'Por comprobar')
      return {
        paso: 'revisar',
        texto: 'Busca el nombre de la empresa en tu factura de instalación antes de solicitar una visita.',
      } as const;
  }
  if (!visita.zona)
    return { paso: 'zona', texto: 'Probamos con tres pueblos. Otra zona requiere confirmación.' } as const;
  if (visita.zona === 'Otra localidad')
    return {
      paso: 'cobertura',
      texto:
        'Tu localidad queda fuera de la zona habitual. Confirma la cobertura con el equipo antes de organizar una visita.',
    } as const;
  if (visita.tipo === 'Obra nueva' && !visita.sistema)
    return {
      paso: 'sistema',
      texto: 'Rosa necesita saber el tipo de instalación para preparar la consulta.',
    } as const;
  if (visita.tipo === 'Avería' && !visita.problema)
    return { paso: 'problema', texto: 'Averigua qué sucede antes de preparar el aviso.' } as const;
  const detalle =
    visita.tipo === 'Obra nueva'
      ? 'Me gustaría instalar riego por ' + visita.sistema?.toLowerCase() + '.'
      : 'El riego lo instalasteis vosotros. ' + visita.problema + '.';
  return {
    paso: 'listo',
    texto: 'Tengo una finca en ' + visita.zona + '. ' + detalle + ' ¿Podéis revisar mi caso?',
  } as const;
}

// A held basket uses one box, one oak and two wildflower jars immediately.
// Repeated terminal events are matched against the current reservation number.
export type Entrega = 'Recogida' | 'Envío';
export type Tarro = 'encina' | 'flores';
export type Resultado = 'Aceptado' | 'Rechazado';
export type Pedido = { id: number; entrega: Entrega };
export type Obrador = {
  sueltos: Record<Tarro, number>;
  pagados: Pedido[];
  reserva: (Pedido & { pendiente: boolean }) | null;
  siguiente: number;
  ultimo: { id: number; resultado: Resultado } | null;
};
export const obrador: Obrador = {
  sueltos: { encina: 0, flores: 0 },
  pagados: [],
  reserva: null,
  siguiente: 1,
  ultimo: null,
};
export function libres(o: Obrador) {
  const cestas = o.pagados.length + Number(!!o.reserva);
  const encina = 3 - o.sueltos.encina - cestas,
    flores = 10 - o.sueltos.flores - 2 * cestas,
    cajas = 20 - cestas;
  const disponibles = Math.min(encina, Math.floor(flores / 2), cajas);
  return { encina, flores, cajas, disponibles };
}
export type Movimiento =
  | { tipo: 'vender'; tarro: Tarro }
  | { tipo: 'reservar'; entrega: Entrega }
  | { tipo: 'respuesta'; id: number; resultado: Resultado | 'Sin confirmación' }
  | { tipo: 'devolver'; id: number };
export function inventario(o: Obrador, m: Movimiento): Obrador {
  const stock = libres(o);
  switch (m.tipo) {
    case 'vender':
      if (stock[m.tarro] < 1) return o;
      return { ...o, sueltos: { ...o.sueltos, [m.tarro]: o.sueltos[m.tarro] + 1 } };
    case 'reservar':
      if (o.reserva || stock.disponibles < 1) return o;
      return {
        ...o,
        reserva: { id: o.siguiente, entrega: m.entrega, pendiente: false },
        siguiente: o.siguiente + 1,
      };
    case 'respuesta':
      if (!o.reserva || o.reserva.id !== m.id) return o;
      if (m.resultado === 'Sin confirmación') {
        return o.reserva.pendiente ? o : { ...o, reserva: { ...o.reserva, pendiente: true } };
      }
      return {
        ...o,
        reserva: null,
        ultimo: { id: m.id, resultado: m.resultado },
        pagados:
          m.resultado === 'Aceptado' ? [...o.pagados, { id: m.id, entrega: o.reserva.entrega }] : o.pagados,
      };
    case 'devolver':
      if (!o.pagados.some((p) => p.id === m.id)) return o;
      return { ...o, pagados: o.pagados.filter((p) => p.id !== m.id) };
  }
}

// Only the connected mode may reserve online. A missing reply keeps the lock
// until the authorised person verifies that operation with the provider.
export type Canal = 'Caja' | 'Web';
export type Conexion = 'Al cierre' | 'En directo';
export type Caja = {
  conexion: Conexion;
  estado: 'Libre' | 'Reservada' | 'Pendiente' | 'Vendida';
  canal: Canal | null;
  intento: number;
  ficheroAgotado: boolean;
};
export const caja: Caja = {
  conexion: 'Al cierre',
  estado: 'Libre',
  canal: null,
  intento: 0,
  ficheroAgotado: false,
};
export type Operacion =
  | { tipo: 'cambiar'; conexion: Conexion }
  | { tipo: 'reservar'; canal: Canal }
  | { tipo: 'respuesta'; id: number; resultado: Resultado | 'Sin señal' }
  | { tipo: 'cerrar' };
export function terminal(c: Caja, o: Operacion): Caja {
  switch (o.tipo) {
    case 'cambiar':
      return c.estado === 'Libre' ? { ...c, conexion: o.conexion } : c;
    case 'cerrar':
      return c.conexion === 'Al cierre' && c.estado === 'Vendida' ? { ...c, ficheroAgotado: true } : c;
    case 'reservar':
      if (c.estado !== 'Libre' || (o.canal === 'Web' && c.conexion === 'Al cierre')) return c;
      return { ...c, estado: 'Reservada', canal: o.canal, intento: c.intento + 1 };
    case 'respuesta':
      if (o.id !== c.intento || !(c.estado === 'Reservada' || c.estado === 'Pendiente')) return c;
      if (o.resultado === 'Sin señal') return { ...c, estado: 'Pendiente' };
      return o.resultado === 'Aceptado'
        ? { ...c, estado: 'Vendida' }
        : { ...c, estado: 'Libre', canal: null };
  }
}
export function lecturaWeb(c: Caja) {
  if (c.conexion === 'Al cierre') return c.ficheroAgotado ? 'Agotada' : 'Bajo consulta';
  return c.estado === 'Libre' ? 'Disponible' : c.estado === 'Vendida' ? 'Agotada' : 'Retenida';
}

// Physical sheet A remains in circulation until the operator explicitly withdraws it.
// Work already started needs a joint disposition before the new job can be released.
export type Orden = {
  fase: 'Inicial' | 'Revisión' | 'Incidencia' | 'Aprobada' | 'Retirada' | 'Recibida' | 'Liberada';
  empezada: boolean;
};
export type Accion =
  'cambiar' | 'empezar' | 'revisar' | 'aprobar' | 'retirar' | 'recibir' | 'discrepancia' | 'liberar';
export const orden: Orden = { fase: 'Inicial', empezada: false };
export function taller(o: Orden, a: Accion): Orden {
  switch (o.fase) {
    case 'Inicial':
      if (a === 'empezar') return { ...o, empezada: true };
      return a === 'cambiar' ? { ...o, fase: o.empezada ? 'Incidencia' : 'Revisión' } : o;
    case 'Incidencia':
      return a === 'revisar' ? { ...o, fase: 'Revisión' } : o;
    case 'Revisión':
      return a === 'aprobar' ? { ...o, fase: 'Aprobada' } : o;
    case 'Aprobada':
      return a === 'retirar' ? { ...o, fase: 'Retirada' } : o;
    case 'Retirada':
      if (a === 'discrepancia') return { ...o, fase: 'Aprobada' };
      return a === 'recibir' ? { ...o, fase: 'Recibida' } : o;
    case 'Recibida':
      return a === 'liberar' ? { ...o, fase: 'Liberada' } : o;
    case 'Liberada':
      return o;
  }
}
export function medidas(o: Orden) {
  const fase = o.fase;
  const nueva = fase === 'Recibida' || fase === 'Liberada';
  return {
    primera: 1200,
    oficina: fase === 'Inicial' ? 1200 : 1150,
    puesto: nueva ? 1150 : fase === 'Retirada' ? null : 1200,
    autorizada: fase === 'Liberada' ? 1150 : fase === 'Inicial' ? 1200 : null,
  };
}
