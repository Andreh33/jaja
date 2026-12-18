import { QUOTE_CATALOG, QUOTE_TAX_LABEL, formatEUR } from './quotes/catalog';

/** One spoken exercise per chapter. The reply is an example, never used to grade a learner. */
type Cue = {
  lead: string;
  ask: string;
  reply: string;
  skill: string;
  line: number;
};
const base = formatEUR(QUOTE_CATALOG.creation.amount);
const monthly = formatEUR(QUOTE_CATALOG.maintenance.amount + QUOTE_CATALOG.shop.amount);
export const RECALL: Cue[][] = [
  [
    {
      lead: 'La directora de un colegio te da diez minutos.',
      ask: '¿Cómo te presentarías sin consumir la reunión?',
      reply:
        'Soy del equipo de Latech. Estamos en Puebla de la Calzada. Diseñamos webs y herramientas a medida. ¿Qué pregunta se repite en secretaría desde que se abrió la admisión?',
      skill: 'Presentarte y dejar espacio para escuchar',
      line: 2,
    },
    {
      lead: '«Nuestra página se ha quedado antigua».',
      ask: '¿Qué preguntarías para reconstruir un caso concreto?',
      reply:
        '¿Recuerdas la última llamada? Cuéntame qué buscaba la familia, desde qué dispositivo entró y en qué punto tuvo que pedir ayuda.',
      skill: 'Reconstruir la última consulta',
      line: 1,
    },
    {
      lead: 'Una madre ha abierto las fechas del curso pasado.',
      ask: '¿Cómo comprobarías que la solución funciona desde el móvil?',
      reply:
        'Pediría a otra familia que busque el plazo de infantil sin pistas. Comprobaría qué curso aparece, dónde lo ha encontrado y qué haría si aún tiene dudas.',
      skill: 'Definir una prueba observable',
      line: 4,
    },
    {
      lead: 'Una pareja quiere «una reforma como esa».',
      ask: '¿Qué dato salvarías al pasar de la obra al formulario?',
      reply:
        'Haría que el nombre de la obra acompañara la petición de cita. Al llamar, el estudio podría abrir el mismo proyecto y preguntar qué detalles quiere conservar la pareja.',
      skill: 'Conservar el contexto',
      line: 2,
    },
    {
      lead: 'Recepción atiende las citas del estudio.',
      ask: '¿Qué dejarías claro antes de preparar una propuesta?',
      reply:
        'Confirmaría quién revisa y aprueba el presupuesto, qué fecha condiciona el trabajo y qué inversión manejan. Después acordaría qué ejemplo veremos en la siguiente reunión.',
      skill: 'Separar el uso de la aprobación',
      line: 1,
    },
  ],
  [
    {
      lead: 'Una empresa de toldos pide más solicitudes.',
      ask: 'Si ya recibe treinta por semana, ¿qué mirarías primero?',
      reply:
        'Le pediría que me enseñe, sin datos personales, una petición que tuvo que aclarar por teléfono. Buscaría qué faltaba para organizar la visita.',
      skill: 'Empezar por una muestra',
      line: 3,
    },
    {
      lead: 'El instalador te coge el teléfono en una obra.',
      ask: '¿Cómo te darías a conocer y respetarías su tiempo?',
      reply:
        'Soy del equipo de Latech. Nos escribiste ayer sobre las solicitudes de presupuesto. ¿Te viene bien hablar un minuto o prefieres que lo retomemos a otra hora?',
      skill: 'Pedir permiso y dar contexto',
      line: 0,
    },
    {
      lead: 'Faltaba la localidad en doce de treinta mensajes.',
      ask: 'Si cada aclaración dura siete minutos, ¿qué sabemos de verdad?',
      reply:
        'Cuatro de cada diez consultas requirieron otra llamada. Fueron ochenta y cuatro minutos de aclaraciones. Para hablar de ventas perdidas tendríamos que conocer el desenlace de cada solicitud.',
      skill: 'Distinguir trabajo extra y ventas',
      line: 2,
    },
    {
      lead: 'Un comprador pregunta por un panel industrial.',
      ask: '¿Cómo identificarías a las personas que intervienen?',
      reply:
        'Preguntaría quién contesta al comprador, quién valida las medidas y quién aprueba el cambio en la web. Anotaría también qué parte del envío al almacén debe seguir igual.',
      skill: 'Repartir las responsabilidades',
      line: 2,
    },
    {
      lead: '«Envíame dos ejemplos el martes y ya te escribo yo».',
      ask: '¿Qué tarea crearías y cuándo termina?',
      reply:
        'Dejaría programado el envío del martes por el canal acordado. Al enviarlo, cerraría la tarea y anotaría que el cliente retomará la conversación cuando los haya visto.',
      skill: 'Respetar el seguimiento acordado',
      line: 2,
    },
  ],
  [
    {
      lead: 'Alguien llega con la referencia de una máquina.',
      ask: '¿Qué pregunta distingue un catálogo de una tienda?',
      reply:
        'Al encontrar el recambio, ¿puede pagarlo en ese momento o tiene que comprobarlo el taller? Si hay que revisarlo, enseñaría primero una consulta con la referencia incluida.',
      skill: 'Entender el siguiente paso de compra',
      line: 2,
    },
    {
      lead: 'Solo queda una unidad y hay venta en mostrador.',
      ask: '¿Qué validarías antes de ofrecer el cobro en línea?',
      reply:
        'Comprobaría dónde está el inventario, cómo se actualiza al vender en tienda y quién lo mantiene. Revisaría el transporte y valoraría aparte cualquier conexión pendiente.',
      skill: 'Confirmar las condiciones de la venta',
      line: 2,
    },
    {
      lead: 'Hay 800 apariciones, 40 clics y 2 consultas.',
      ask: '¿Por qué hay dos porcentajes iguales?',
      reply:
        'El cinco por ciento de las apariciones acaba en clic. En el ejemplo, el cinco por ciento de las visitas acaba en consulta. Cambia la base. Revisaría la búsqueda y luego la página.',
      skill: 'Interpretar la búsqueda y la consulta',
      line: 3,
    },
    {
      lead: 'Una familia pide plaza para el sábado.',
      ask: '¿Cómo respondería un asistente sin acceso a las reservas?',
      reply:
        'Puede explicar qué llevar usando la lista revisada del centro. Para la plaza debe pasar la petición a la persona que controla la agenda y dejar claro que aún falta confirmación.',
      skill: 'Reconocer el límite de la automatización',
      line: 2,
    },
    {
      lead: 'Una propuesta incluye creación, mantenimiento y tienda.',
      ask: '¿Cómo explicarías el coste para que se entienda a la primera?',
      reply: `El pago inicial por la creación es de ${base}. El mantenimiento, el alojamiento y la tienda suman ${monthly} al mes. ${QUOTE_TAX_LABEL}. Cualquier conexión a medida se valora aparte.`,
      skill: 'Separar pago inicial y mensualidad',
      line: 2,
    },
  ],
  [
    {
      lead: 'Enseñas dos coches a un posible comprador.',
      ask: '¿Cómo harías que el cliente dirigiera la demostración?',
      reply:
        'Antes de compartir pantalla preguntaría qué quiere comprobar. Le dejaría elegir dos vehículos y explicarme qué dato inclina su decisión. Después le enseñaría dónde queda guardada la selección.',
      skill: 'Dar el control al cliente',
      line: 3,
    },
    {
      lead: 'La siguiente reunión es con una inmobiliaria.',
      ask: '¿Cómo trasladarías la comparación de coches a dos viviendas?',
      reply:
        'Conservaría la comparación y cambiaría los criterios. Para una familia que pide tres dormitorios y espacio exterior, abriría los planos del ático con terraza y del dúplex con jardín.',
      skill: 'Adaptar la demostración al sector',
      line: 2,
    },
    {
      lead: 'La familia ha seleccionado «por la tarde».',
      ask: '¿Qué recibe el agente y qué queda pendiente?',
      reply:
        'Recibe las dos referencias y una franja preferida. Para cerrar la visita todavía tiene que comprobar la agenda, proponer un día y confirmar la hora con la familia.',
      skill: 'Distinguir preferencia y reserva',
      line: 2,
    },
    {
      lead: 'Una boutique quiere preparar un probador.',
      ask: '¿Qué enseñarías a la persona que atiende la tienda?',
      reply:
        'Le mostraría qué prendas y tallas se han elegido y cuándo quieren venir. Antes de apartar unidades preguntaría cómo comprueba el equipo las existencias de cada modelo.',
      skill: 'Demostrar el trabajo de la tienda',
      line: 2,
    },
    {
      lead: 'El cliente deja de avanzar en la demo.',
      ask: '¿Qué le dirías antes de señalar el botón correcto?',
      reply:
        '¿Qué esperabas encontrar en este punto? Si quería elegir el jueves y solo hay una franja, apuntaría que falta el día. Acordaría con quién revisar la agenda.',
      skill: 'Aprender del punto de bloqueo',
      line: 1,
    },
  ],
  [
    {
      lead: '«Otro estudio nos cobra bastante menos».',
      ask: '¿Cómo compararías las dos propuestas?',
      reply:
        '¿Qué trabajo os queda por hacer con cada oferta? Pondría lado a lado la preparación de fotos, las variantes, la carga de productos y el soporte. Después revisaríamos el precio sobre el mismo encargo.',
      skill: 'Comparar el mismo trabajo',
      line: 1,
    },
    {
      lead: 'Cuarenta modelos tienen cuatro variantes cada uno.',
      ask: '¿Qué cifra usarías para estimar la carga del equipo?',
      reply:
        'Hay ciento sesenta combinaciones. Preguntaría cuáles tienen referencia, imagen, precio e inventario propios. Si quieren empezar por menos, acordaría una primera familia de productos.',
      skill: 'Medir el volumen de catálogo',
      line: 0,
    },
    {
      lead: '«La web tiene que estar el viernes».',
      ask: '¿Qué puedes confirmar hoy sin comprometer al equipo?',
      reply:
        '¿Qué necesitáis poder hacer el viernes? Si es para una reunión, revisaré los textos y la disponibilidad del equipo. Podemos acordar a qué hora te responderé sobre la viabilidad.',
      skill: 'Acordar una respuesta viable',
      line: 4,
    },
    {
      lead: 'A la vista previa se suma la matrícula en línea.',
      ask: '¿Cómo dejarías el cambio por escrito?',
      reply:
        'Separaría la vista previa acordada de la matrícula solicitada. Pediría revisar precio y plazo y enviaría una nueva versión para que el cliente identifique qué acepta.',
      skill: 'Gestionar una ampliación',
      line: 2,
    },
    {
      lead: '«La idea nos gusta mucho».',
      ask: '¿Qué falta antes de arrancar el proyecto?',
      reply:
        'Confirmaría si aceptan la versión concreta y qué condiciones de pago y arranque se han cumplido. Dejaría claro quién entrega el primer lote de materiales y cuándo lo revisaremos.',
      skill: 'Comprobar las condiciones de inicio',
      line: 2,
    },
  ],
  [
    {
      lead: 'Una inmobiliaria tiene dos oficinas.',
      ask: '¿Qué comprobarías antes de crear otra oportunidad?',
      reply:
        'Buscaría primero el negocio. Contrastaría la sede, la persona de contacto y el asunto. Si corresponde a una oportunidad abierta, continuaría en esa misma ficha.',
      skill: 'Evitar duplicados',
      line: 3,
    },
    {
      lead: 'Tu compañera devolverá la llamada mañana.',
      ask: '¿Cómo registrarías una visita que todavía no está confirmada?',
      reply:
        'Solicitan pasar la visita al viernes por la tarde. Dejaría las referencias de los dos pisos, qué sede la atiende y a quién le toca comprobar la agenda antes de confirmar.',
      skill: 'Escribir hechos y pendientes',
      line: 2,
    },
    {
      lead: 'La nota dice «hablar la semana que viene».',
      ask: '¿Cómo la convertirías en una tarea que pueda seguir el equipo?',
      reply:
        'Marta enviará el martes por correo dos ejemplos de vivienda al responsable del estudio. Le pedirá que indique cuál quiere revisar en la reunión. Si cambia la fecha, moverá la tarea anterior.',
      skill: 'Asignar persona, tarea y resultado',
      line: 1,
    },
    {
      lead: 'Una granja escuela pide un recorrido con códigos.',
      ask: '¿Qué prueba de entrega sería fácil de repetir?',
      reply:
        'Con un teléfono de visitante, escanearía el código de la primera parada y comprobaría que se abre la ficha aprobada. Anotaría quién valida el contenido y qué paradas incluye la versión.',
      skill: 'Validar una entrega concreta',
      line: 2,
    },
    {
      lead: 'Acabas de entregar el examen.',
      ask: '¿Cómo aprovecharías la corrección antes de la próxima reunión?',
      reply:
        'Elegiría una decisión que quiero mejorar. Volvería a leer el mensaje del cliente y practicaría una respuesta en voz alta. Comprobaría qué puedo confirmar y qué queda por validar.',
      skill: 'Convertir la corrección en práctica',
      line: 4,
    },
  ],
];

export type RehearsalCard = Cue & {
  order: number;
  chapter: number;
  title: string;
  reference: string;
  photo: string;
  id: string;
  href: string;
  audio: boolean;
  waves: [number[], number[]];
};
export type Bookmark = {
  className: string;
  chapter: string;
  line: string;
  time: string;
  href: string;
};
export function arrangeRound(cards: RehearsalCard[], selected: number) {
  return cards
    .filter((card) => selected < 0 || card.order === selected)
    .sort((a, b) => a.chapter - b.chapter || a.order - b.order);
}
