import { QUOTE_CATALOG } from '@/lib/quotes/catalog';
import { PRACTICE_AFTER_VIDEO } from './curso-guidance';

export const LABS = [
  {
    title: 'Dirige la entrevista',
    task: 'Una directora quiere renovar la web del colegio. Tienes tres turnos para descubrir qué necesitan las familias y quién dará el visto bueno.',
    label: 'Llamada de diagnóstico',
  },
  {
    title: 'La llamada dura un minuto',
    task: 'Marcos pidió que le llamáramos por la web del taller. Tras el protocolo de inicio de la llamada le interrumpe un cliente. Cuando vuelva al teléfono, recuérdale el motivo y comprueba si puede hablar.',
    label: 'Primer contacto',
  },
  {
    title: PRACTICE_AFTER_VIDEO['modulo-2'],
    task: 'Prueba los cuatro encargos de una tienda. Separa la creación de la web de las cuotas y activa solo lo que el negocio ha pedido.',
    label: 'Presupuesto de práctica',
  },
  {
    title: PRACTICE_AFTER_VIDEO['modulo-3'],
    task: 'Una familia quiere comparar dos viviendas con tres dormitorios y hacer la visita por la tarde. Elige la pareja y prepara la demostración para el agente.',
    label: 'Comparador de vivienda',
  },
  {
    title: PRACTICE_AFTER_VIDEO['modulo-4'],
    task: 'Una autoescuela ha aceptado la versión 2 del presupuesto. Al pedir una entrega para el viernes aparecen cambios. Clasifica cada detalle antes de avisar al equipo.',
    label: 'Mesa de negociación',
  },
  {
    title: PRACTICE_AFTER_VIDEO['modulo-5'],
    task: 'Marta gestiona 600 viviendas desde dos oficinas. Solo pide una prueba para comparar dos pisos y enviar sus referencias al agente. Completa la oportunidad ya abierta.',
    label: 'CRM de entrenamiento',
  },
];

type Branch = { text: string; answer: string; advice: string; next?: number };
export type Moment = { client: string; replies: Branch[] };
export const CONTACT: Moment[] = [
  {
    client: 'Estoy con un cliente y tengo que entregarle el coche. ¿Quién eres?',
    replies: [
      {
        text: 'Soy de Latech y llamo por tu consulta para el taller. ¿Te viene bien un minuto o lo dejamos para otra hora?',
        answer: 'Un minuto sí. Ya tengo web, pero recibo muchas preguntas por teléfono.',
        advice: 'Pediste permiso y explicaste el motivo. Ya puedes preguntar por el problema.',
        next: 1,
      },
      {
        text: 'Conozco una forma de conseguir más clientes. Te cuento los servicios que tenemos.',
        answer: 'Ahora mismo no puedo escuchar una presentación.',
        advice: 'Identifícate, explica por qué llamas y deja que decida si puede hablar.',
      },
    ],
  },
  {
    client: 'Un minuto sí. Ya tengo web, pero recibo muchas preguntas por teléfono.',
    replies: [
      {
        text: '¿Te interesa una web nueva con un agente que conteste las llamadas automáticamente?',
        answer: 'No quiero cambiarlo todo. ¿Podrías mandarme algo que pueda mirar esta noche?',
        advice:
          'Has propuesto una solución demasiado pronto. Aclara la necesidad antes de enviar el resumen.',
        next: 2,
      },
      {
        text: '¿Qué os preguntan y qué necesitaría saber el taller antes de contestar?',
        answer: 'Preguntan por presupuestos. No dejan modelo ni avería y tenemos que volver a llamar.',
        advice: 'Ya puedes explicar cómo cambia la primera consulta.',
        next: 3,
      },
    ],
  },
  {
    client: 'No quiero cambiarlo todo. ¿Podrías mandarme algo que pueda mirar esta noche?',
    replies: [
      {
        text: 'Claro. ¿Qué pregunta se repite y qué os falta para poder responderla?',
        answer: 'Los presupuestos. Me faltan el modelo y la avería.',
        advice: 'Habéis vuelto al problema concreto. Ahora pide permiso para el siguiente paso.',
        next: 3,
      },
      {
        text: 'Te apunto para una demo del asistente mañana por la mañana.',
        answer: 'No quiero una cita. Por favor, no me llaméis más.',
        advice:
          'Despídete y termina la llamada. Registra la oposición de Marcos, cancela los avisos del equipo y evita insistir por otro canal.',
      },
    ],
  },
  {
    client: 'Con el modelo y la avería me basta para empezar. Te dejo, viene el cliente.',
    replies: [
      {
        text: '¿Te puedo enviar por correo un ejemplo de solicitud con esos dos datos y dejarte decidir si seguimos?',
        answer: 'Sí, al correo del taller. Si me encaja, os escribo yo.',
        advice:
          'Anota cuándo lo pidió y el canal. Envía al correo del taller un único ejemplo ficticio con modelo y avería. Cierra la tarea y deja que Marcos vuelva a escribir.',
      },
      {
        text: 'Mañana te llamo para poner precio a la web nueva.',
        answer: 'Prefiero decidir más adelante. Ahora solo quería ver un ejemplo.',
        advice:
          'Has avanzado sin acordarlo. Pregunta por el canal y registra que el seguimiento lo decide el taller.',
      },
    ],
  },
];
export const DIAGNOSIS = [
  {
    question: '¿Qué pasó en la última llamada de una familia?',
    answer: 'Buscaban los requisitos de admisión de infantil. Terminaron llamando a secretaría.',
    fact: 'Admisión de infantil',
  },
  {
    question: '¿Qué páginas te gustan visualmente?',
    answer: 'Me gustan las fotografías grandes y los fondos claros.',
    fact: '',
  },
  {
    question: '¿Qué tendría que poder hacer una familia en el móvil?',
    answer: 'Elegir la etapa, ver los requisitos y consultar dudas sin perder el contexto.',
    fact: 'Etapa, requisitos y consulta',
  },
  {
    question: '¿Qué color usamos para el nuevo menú?',
    answer: 'Probablemente azul. Podemos verlo con el equipo de diseño.',
    fact: '',
  },
  {
    question: '¿Quién revisa los textos y quién decide?',
    answer: 'Secretaría revisa las fechas y la dirección da la aprobación final.',
    fact: 'Revisa secretaría y decide dirección',
  },
];

export const EXTRAS = ['shop', 'social', 'aiWeb', 'aiPhone'] as const;
export type Extra = (typeof EXTRAS)[number];
export const OFFERS: { title: string; brief: string; requested: Extra[]; pending: string }[] = [
  {
    title: 'Consultas',
    brief:
      'Queremos enseñar productos y responder dudas por teléfono. Nuestro equipo seguirá llevando las redes y las llamadas.',
    requested: [],
    pending: 'Confirma el número de productos y quién actualizará las fichas antes de cerrar el alcance.',
  },
  {
    title: 'Venta online',
    brief:
      'Queremos que el cliente pueda pagar online y que llevéis nuestras redes. El equipo de tienda seguirá respondiendo dudas.',
    requested: ['shop', 'social'],
    pending: 'Queda por validar el catálogo, la pasarela de pago, los envíos y el calendario editorial.',
  },
  {
    title: 'Atención web',
    brief:
      'El equipo gestiona la tienda física y las redes. En la web solo queremos enseñar el catálogo y probar un asistente para dudas frecuentes fuera de horario.',
    requested: ['aiWeb'],
    pending:
      'Define respuestas autorizadas, fuentes de precio, horario y alternativa para dudas que necesiten una persona.',
  },
  {
    title: 'Llamadas',
    brief:
      'Queremos enseñar los productos y recibir ayuda para atender el teléfono. También queremos que organicéis las redes. De las consultas en la web nos encargamos nosotros.',
    requested: ['aiPhone', 'social'],
    pending:
      'Revisa horarios, número, pruebas de voz, derivación de incidencias y qué materiales hay para las redes.',
  },
];
export function chooseExtra(selected: Extra[], key: Extra): Extra[] {
  if (selected.includes(key)) return selected.filter((item) => item !== key);
  const channel = key === 'aiWeb' || key === 'aiPhone';
  return [...selected.filter((item) => !channel || (item !== 'aiWeb' && item !== 'aiPhone')), key];
}
export function estimate(extras: Extra[], scenario: number) {
  const unique = Array.from(new Set(extras)).reduce<Extra[]>((list, key) => chooseExtra(list, key), []);
  const monthly =
    QUOTE_CATALOG.maintenance.amount + unique.reduce((sum, key) => sum + QUOTE_CATALOG[key].amount, 0);
  const once = QUOTE_CATALOG.creation.amount;
  const offer = OFFERS[scenario];
  const missing = offer.requested.filter((k) => !unique.includes(k));
  const surplus = unique.filter((k) => !offer.requested.includes(k));
  return { once, monthly, missing, surplus };
}

export const PHASES = ['Aprobado', 'Por validar', 'Fuera del acuerdo'] as const;
export const CHANGES = [
  {
    fact: 'La versión 2 firmada incluye describir las clases y solicitar una primera cita.',
    phase: 0,
    help: 'La ficha de clases y la solicitud de cita sí están incluidas en la versión aceptada.',
  },
  {
    fact: 'La directora pide ahora un área privada para que cada alumno consulte sus clases.',
    phase: 2,
    help: 'El área privada es nueva. Requiere estimar el acceso, las funciones y el mantenimiento antes de ampliar el presupuesto.',
  },
  {
    fact: 'Se ha solicitado publicar el viernes. Faltan las fotografías y el equipo aún debe revisar el plazo.',
    phase: 1,
    help: 'El viernes es el objetivo del cliente. El equipo debe comprobar las dependencias y proponer un calendario viable.',
  },
  {
    fact: 'El contrato recoge que el cliente facilitará las fotos antes de la revisión.',
    phase: 0,
    help: 'La responsabilidad ya está asignada. La recepción de las fotografías sigue pendiente.',
  },
  {
    fact: 'El equipo propone enseñar una vista previa el viernes. Aún no se ha consultado con la directora.',
    phase: 1,
    help: 'Para fijar la revisión de la vista previa faltan la confirmación del equipo y de la directora.',
  },
];
export const CRM_FIELDS = [
  {
    name: 'Estado de la oportunidad',
    choices: ['Propuesta aceptada', 'Necesidad en evaluación', 'En desarrollo'],
    correct: 1,
    help: 'Todavía se está valorando una prueba. No hay presupuesto aceptado.',
  },
  {
    name: 'Alcance de la prueba',
    choices: [
      'Comparar dos viviendas y pasar sus referencias al agente',
      'Sincronizar las 600 viviendas en producción',
      'Cambiar el CRM de las dos oficinas',
    ],
    correct: 0,
    help: 'El inventario completo aporta contexto. El alcance del ensayo es la comparación y las dos referencias.',
  },
  {
    name: 'Primera acción del martes',
    choices: [
      'Pedir una exportación completa de las fichas del mes',
      'Dar de alta las dos oficinas para recibir solicitudes',
      'Marta envía por correo dos fichas ficticias y el nombre del CRM',
    ],
    correct: 2,
    help: 'Antes de integrar, hacen falta datos de ensayo y conocer qué admite el sistema actual.',
  },
  {
    name: 'Próximo contacto',
    choices: [
      'Llamar otra vez hoy sin confirmar',
      'Llamar a Marta con gerencia el jueves a las diez',
      'Enviar confirmación de publicación el viernes',
    ],
    correct: 1,
    help: 'La llamada se ha acordado para el jueves a las diez. Se revisa el reparto por oficina y sigue pendiente la fecha de entrega.',
  },
  {
    name: 'Pendiente técnico',
    choices: [
      'Determinar cómo conectar el CRM y repartir por oficina',
      'Elegir qué imágenes acompañan a la ficha del agente',
      'Fijar otra reunión con las dos oficinas para confirmar horarios',
    ],
    correct: 0,
    help: 'El equipo debe revisar la conexión y las reglas de asignación. Identifica ambas como pendientes.',
  },
];
