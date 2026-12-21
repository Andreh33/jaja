/** Training data only. No names, contact details, real outreach or changes to the exam. */
export type RouteChoice = { action: string; why: string };
export const focusAreas = {
  permission: {
    title: 'Permiso y oposición',
    drill:
      'Antes de marcar o escribir, explica quién solicitó el contacto, qué quería y por qué medio. Si ha dicho que no, cuenta qué tareas debes cancelar.',
  },
  introduction: {
    title: 'Presentaciones y encuentros',
    drill:
      'Ensaya cómo ofrecer una prueba sin pedir un teléfono. Haz que sea el negocio interesado quien decida si quiere continuar.',
  },
  timing: {
    title: 'Momento y canal',
    drill:
      'Practica una entrada de veinte segundos y una despedida por si llega un cliente. Vuelve a probarla con una cita solicitada.',
  },
  purpose: {
    title: 'Motivo de la cita',
    drill:
      'Antes de elegir visita, llamada o vídeo, concreta qué vas a necesitar ver y quién puede enseñártelo sin abrir expedientes reales.',
  },
} as const;
export type Focus = keyof typeof focusAreas;
export type ContactCase = {
  skill: Focus;
  title: string;
  cue: string;
  answer: number;
  choices: [RouteChoice, RouteChoice, RouteChoice];
  line: string;
  reflection: string;
};

function option(action: string, why: string): RouteChoice {
  return { action, why };
}

export const exercises: ContactCase[] = [
  {
    title: 'El taller lleno',
    skill: 'timing',
    cue: 'Pasas por un taller de Montijo. La encargada está atendiendo a tres personas. Es tu única visita a la zona esta semana y no has quedado con ella.',
    answer: 1,
    choices: [
      option(
        'Esperar junto al mostrador y abrir la demo cuando acabe el primer turno.',
        'Quedan dos personas esperando. El final de un turno no significa que la encargada tenga un hueco.',
      ),
      option(
        'Dejar que atienda la cola y valorar otra ocasión si admite visitas.',
        'Tu ruta no tiene prioridad sobre los clientes. Si volvéis a coincidir en un momento tranquilo, preséntate y pregunta si puede atenderte.',
      ),
      option(
        'Pedir al mecánico que le pase tu móvil para hablar antes del cierre.',
        'Involucras a alguien que está trabajando y conviertes tu prisa en una tarea para el taller.',
      ),
    ],
    line: 'Si coincidimos otro día sin cola, me presentaré y pediré veinte segundos. Hoy sigo mi ruta.',
    reflection: '¿Qué cambiaría en tu decisión si tuvieras otra cita en la zona la semana que viene?',
  },
  {
    title: 'La óptica de un amigo',
    skill: 'introduction',
    cue: 'Un proveedor te ofrece el móvil personal de quien lleva una óptica de Montijo. Cree que le vendría bien recibir peticiones de cita. Nadie de la óptica ha hablado contigo.',
    answer: 2,
    choices: [
      option(
        'Mandar un solo WhatsApp mencionando al proveedor que os conoce.',
        'Una amistad no acredita que la óptica haya pedido publicidad ni autoriza a compartir un móvil personal.',
      ),
      option(
        'Pedir que cree un grupo con los tres para presentarte y salir después.',
        'Un grupo expone los números de sus miembros antes de saber si quieren participar.',
      ),
      option(
        'Darle una prueba para que la óptica pueda pedirnos una presentación.',
        'Dejas la decisión en manos de la óptica. El proveedor puede ofrecer el ejemplo cuando le consulten sobre citas, sin ceder contactos.',
      ),
    ],
    line: '«Gracias. Quédate con el número. Si os preguntan por las citas, podéis enseñarles esta prueba y que nos escriban si les sirve».',
    reflection: '¿Cómo sabrás si la necesidad es de la óptica o solo una impresión del proveedor?',
  },
  {
    title: 'Una reparación por WhatsApp',
    skill: 'permission',
    cue: 'Una instaladora te escribe por WhatsApp. «¿Me mandáis por aquí un ejemplo de una web para reparaciones? Me meto ahora en una obra».',
    answer: 0,
    choices: [
      option(
        'Enviar por WhatsApp el caso de Toldos Noa y señalar qué probar.',
        'Has respetado el encargo y el canal. Una pregunta breve en ese mismo mensaje deja que responda cuando pueda.',
      ),
      option(
        'Llamar antes de que entre para saber qué tipo de trabajos hace.',
        'Ha pedido un ejemplo escrito. Para llamar necesitarías validar la llamada por separado y acordar un momento adecuado.',
      ),
      option(
        'Pasar el enlace ahora y dejar programada una oferta para mañana.',
        'La solicitud se limita a ese ejemplo. No conviertas una respuesta concreta en publicidad periódica.',
      ),
    ],
    line: '«Soy Eva, de Latech. Aquí tienes el caso que pedías. Mira cómo se elige entre reparación y encargo. ¿Os pasa que tenéis que preguntar qué necesitan?»',
    reflection: 'Si no vuelve a escribir, ¿qué seguimiento habéis acordado realmente?',
  },
  {
    title: 'Miércoles a las once',
    skill: 'timing',
    cue: 'El gerente solicitó una llamada comercial el miércoles a las once sobre su web de presupuestos. Ya se han validado el origen, la línea, los avisos y la grabación. Es la hora acordada.',
    answer: 1,
    choices: [
      option(
        'Enviar una presentación por correo antes de llamar para ahorrar tiempo.',
        'Un correo adicional cambia el canal elegido. Prepara el ejemplo y pregunta en la llamada si quiere recibirlo y cómo.',
      ),
      option(
        'Llamar por la línea validada y comprobar si sigue siendo buen momento.',
        'La solicitud identifica hora, canal y motivo. Activa los avisos previstos, explica el propósito comercial y recuerda que puede oponerse.',
      ),
      option(
        'Sustituir la llamada por una visita breve porque hoy estás en su calle.',
        'La proximidad es una ventaja para tu agenda. Confirma la llamada que pidió el gerente antes de plantear una visita.',
      ),
    ],
    line: '«Soy Eva, de Latech. Esta es la llamada comercial que pediste por los presupuestos. Puedes pedirnos que no volvamos a llamarte. ¿Te viene bien ahora?»',
    reflection: 'Si solo te concede un minuto, ¿qué dato falta más a menudo en esos presupuestos?',
  },
  {
    title: 'El cierre de caja',
    skill: 'purpose',
    cue: 'Una tienda cercana pide ayuda para entender por qué una devolución queda sin descontar en una de sus dos cajas. La dependienta y quien hace el cierre se ofrecen a enseñar los pasos.',
    answer: 2,
    choices: [
      option(
        'Pedir por correo el último cierre y el ticket de la devolución real.',
        'El problema es el orden de las operaciones. Un ticket real expone información innecesaria y quizá ni siquiera indique quién puede corregirlo.',
      ),
      option(
        'Hacer una llamada solo con gerencia para decidir qué programa vender.',
        'Falta escuchar a quienes realizan la devolución. Antes de cambiar el programa, reproduce cuándo aparece la diferencia.',
      ),
      option(
        'Concertar una visita con ambas personas y ensayar una devolución ficticia.',
        'En la misma mesa puedes comparar qué registra cada puesto. Usa datos inventados, sin claves, tarjetas ni operaciones en la caja real.',
      ),
    ],
    line: '«¿Podemos quedar veinte minutos antes del cierre con las dos personas? Llevo una venta de ejemplo y seguimos juntos la devolución paso a paso».',
    reflection: '¿Qué tendrías que comprobar antes de prometer una conexión entre las dos cajas?',
  },
  {
    title: 'Dos oficinas',
    skill: 'purpose',
    cue: 'Dos socias en ciudades distintas te piden ver juntas cómo recibirían una consulta inmobiliaria. Quieren probar el recorrido antes de reunirse con su equipo.',
    answer: 0,
    choices: [
      option(
        'Acordar una videollamada con una demostración compartida entre ambas.',
        'La decisión depende de ver las dos pantallas. Usa una sala nueva con ejemplos ficticios y ciérrala al terminar.',
      ),
      option(
        'Pedir capturas del último expediente para reproducir una consulta real.',
        'Puedes enseñar la referencia y el horario sin recibir un expediente con datos de terceros.',
      ),
      option(
        'Enviar un vídeo de la portada y ofrecer dos visitas consecutivas.',
        'Las dos quieren probar juntas el traspaso de información. Separarlas dificulta comparar lo que ve cada una.',
      ),
    ],
    line: '«¿Os va bien el jueves a las diez? Una elige dos viviendas y la otra nos dice qué tendría que aparecer en su pantalla».',
    reflection: '¿Cómo mostrarías lo mismo si una de las socias solo tiene el móvil?',
  },
  {
    title: '«Ya os aviso yo»',
    skill: 'permission',
    cue: 'Después de una buena conversación, el cliente te dice «Me interesa, pero no volváis a contactarme. Si quiero, ya os aviso yo». Había autorizado el seguimiento.',
    answer: 2,
    choices: [
      option(
        'Dejar una última tarea para informarle cuando cambie la tarifa.',
        'Mantener una promoción pendiente contradice lo que acaba de pedir. Cancela cualquier aviso comercial programado.',
      ),
      option(
        'Quitar la llamada y dejar un correo con una forma sencilla de darse de baja.',
        'Ya se ha opuesto. La baja ha de atenderse inmediatamente, sin obligarle a repetir la petición por otro canal.',
      ),
      option(
        'Parar, registrar su oposición y cancelar el seguimiento comercial.',
        'El interés no invalida una negativa. Aplica la exclusión interna, facilita la información sobre exclusión publicitaria y comprueba que el equipo respeta la petición.',
      ),
    ],
    line: '«De acuerdo. Lo dejo anotado para que no recibas más contactos comerciales».',
    reflection: '¿Quién más podría tener una tarea de contacto abierta con ese negocio?',
  },
  {
    title: 'El buzón de consultas',
    skill: 'permission',
    cue: 'Una empresa publica un correo genérico para consultas. Has visto que la carta en su web se lee mal en móvil. Nunca os ha escrito ni habéis tenido relación contractual.',
    answer: 1,
    choices: [
      option(
        'Enviar al buzón una auditoría gratuita y ofrecer una reunión al final.',
        'Ofrecer una auditoría para promocionar el servicio sigue teniendo finalidad comercial. Publicar un buzón no supone aceptar esa oferta.',
      ),
      option(
        'Preparar un ejemplo anónimo y ofrecerlo en una sesión abierta.',
        'Puedes enseñar cómo leer una carta desde el móvil sin identificar ni avergonzar al negocio. Que se apunte quien tenga ese problema.',
      ),
      option(
        'Usar el formulario de soporte para pedir permiso para una propuesta.',
        'Soporte es un canal de incidencias. No lo utilices para iniciar una promoción que nadie ha solicitado.',
      ),
    ],
    line: '«En el taller podéis traer una carta y comprobar si se ve el precio de cada plato sin ampliar la pantalla».',
    reflection: '¿Cómo plantearías la dificultad como una pregunta sin dar por hecho que pierden pedidos?',
  },
  {
    title: 'Un cartel en la feria',
    skill: 'introduction',
    cue: 'Tienes permiso para enseñar una prueba en una jornada de comercios. Una empresaria fotografía el cartel mientras se acerca. El programa incluye los nombres de los asistentes.',
    answer: 0,
    choices: [
      option(
        'Invitarla a probar en el puesto y ofrecer una cita si le interesa.',
        'El puesto permite empezar una conversación voluntaria. Si quiere continuar, concreta qué pide, cómo y cuándo.',
      ),
      option(
        'Anotar su nombre para que otro comercial la visite después de la feria.',
        'Mirar un cartel no implica haber pedido una visita. Si se acerca, puedes ofrecerle elegir cómo continuar.',
      ),
      option(
        'Pedir a la organización su correo para mandarle un resumen del producto.',
        'Asistir a una actividad no equivale a solicitar comunicaciones comerciales de quienes exponen.',
      ),
    ],
    line: '«¿Te apetece hacer de clienta un momento? Tú eliges una prenda y yo te enseño qué leería el dependiente».',
    reflection: 'Si solo quiere guardar el enlace, ¿qué le darías para que pueda abrirlo dentro de un mes?',
  },
  {
    title: 'Muchas visitas, pocos trabajos',
    skill: 'purpose',
    cue: 'Una empresa ha pedido una llamada para decidir si necesita otra web. El equipo ya validó las condiciones para llamar. Hay muchas visitas y apenas cierran presupuestos.',
    answer: 1,
    choices: [
      option(
        'Pedir acceso a las cuentas de analítica para revisarlo antes de contestar.',
        'Primero aclara en qué paso pierden oportunidades. Si después hacen falta métricas, solicita permiso y acuerda cómo revisarlas sin compartir claves.',
      ),
      option(
        'Preguntar en la llamada qué ocurrió con tres solicitudes recientes.',
        'Distingue visitas, consultas, ofertas y cobros. Pide ejemplos sin nombres y comprueba si el atasco está en la web o en el tiempo de respuesta.',
      ),
      option(
        'Concertar directamente una visita con diseño para renovar la portada.',
        'Si nadie responde a los presupuestos, renovar la portada no resolverá ese problema. Identifica el problema antes de desplazar al equipo.',
      ),
    ],
    line: '«En las últimas tres solicitudes que no siguieron adelante, ¿faltaban datos para contestar o se quedaron sin respuesta?»',
    reflection: 'Si la mayoría espera una semana para recibir el presupuesto, ¿qué revisarías primero?',
  },
  {
    title: 'El mostrador tranquilo',
    skill: 'timing',
    cue: 'Una tienda abierta al público admite visitas comerciales. No hay cola. La responsable te saluda junto a una libreta de encargos.',
    answer: 0,
    choices: [
      option(
        'Explicar la visita y pedir veinte segundos para enseñar un ejemplo.',
        'Primero pide permiso. Si te dice que ahora no o vuelve a atender, termina. Deja una tarjeta solo si quiere recibirla.',
      ),
      option(
        'Fijarte en las dos últimas anotaciones para elegir una demo parecida.',
        'La libreta puede contener datos privados. Pregunta por un caso inventado sin leer ni fotografiar las anotaciones.',
      ),
      option(
        'Preguntar por su móvil para pasarle al salir un vídeo de los encargos.',
        'El saludo todavía no ha establecido interés ni canal. Preséntate y permite que decida antes de proponer un envío.',
      ),
    ],
    line: '«Buenos días. Soy David, de Latech, de Puebla. Vengo a presentaros una forma de recoger encargos. ¿Te viene bien que te la enseñe en veinte segundos?»',
    reflection: 'Si vuelve a entrar alguien, ¿cómo dejarías el mostrador libre sin forzar otra cita?',
  },
  {
    title: 'El listado de socios',
    skill: 'introduction',
    cue: 'Una asociación propone llamar a sus comercios. Tienes un listado de socios, un móvil de trabajo y ninguna comprobación del equipo. No has recibido solicitudes.',
    answer: 2,
    choices: [
      option(
        'Llamar desde el móvil de trabajo solo a las centralitas de las tiendas.',
        'El móvil de empresa sigue usando numeración móvil. Tampoco has validado el origen, la base para llamar ni las exclusiones aplicables.',
      ),
      option(
        'Usar una línea fija de la oficina y citar a la asociación al presentarte.',
        'Cambiar de línea no resuelve si puedes usar el listado. La finalidad profesional y las condiciones de cada acción deben comprobarse antes.',
      ),
      option(
        'Descartar la ronda y ofrecer a la asociación una demostración voluntaria.',
        'La asociación puede proponer un encuentro por sus vías habilitadas. Cada negocio decide si solicita una conversación, sin transferir agendas.',
      ),
    ],
    line: '«Mejor hagamos una prueba en el próximo encuentro. Cada empresa puede elegir si quiere una demostración individual».',
    reflection: 'Si alguien pide que le llames, ¿qué comprobaciones quedan antes de marcar?',
  },
];

export type Decision = { exercise: number; choice: number };
export type Round = { order: number[]; decisions: Decision[]; cursor: number; pass: number };

export function beginRound(previous?: Round): Round {
  const order = previous ? misses(previous) : exercises.map((_, i) => i);
  return { order, decisions: [], cursor: 0, pass: previous ? previous.pass + 1 : 0 };
}

export function misses(round: Round) {
  return round.decisions
    .filter(({ exercise, choice }) => exercises[exercise].answer !== choice)
    .map(({ exercise }) => exercise);
}

export function choiceOrder(pass: number) {
  return [0, 1, 2].map((position) => (position + pass) % 3);
}

export function areasToReview(round: Round) {
  const failed = misses(round);
  return (Object.keys(focusAreas) as Focus[])
    .map((skill) => ({ ...focusAreas[skill], cases: failed.filter((n) => exercises[n].skill === skill) }))
    .filter((group) => group.cases.length > 0)
    .sort((a, b) => b.cases.length - a.cases.length);
}

export type RoundAction =
  | { type: 'answer'; exercise: number; choice: number }
  | { type: 'next'; exercise: number }
  | { type: 'retry' }
  | { type: 'start' };

export function advanceRound(round: Round, action: RoundAction): Round {
  if (action.type === 'start') return beginRound();
  if (action.type === 'retry') {
    return round.cursor === round.order.length && misses(round).length ? beginRound(round) : round;
  }
  const i = round.order[round.cursor];
  if (i === undefined || i !== action.exercise) return round;
  if (action.type === 'next') {
    return round.decisions[round.cursor] ? { ...round, cursor: round.cursor + 1 } : round;
  }
  if (round.decisions[round.cursor] || !exercises[i].choices[action.choice]) return round;
  return { ...round, decisions: [...round.decisions, { exercise: i, choice: action.choice }] };
}

export const formats = ['call', 'visit'] as const;
export type Format = (typeof formats)[number];
export const channels: Record<Format, string> = { call: 'Llamadas', visit: 'Visitas' };
export const stages = ['planned', 'held', 'qualified', 'offered', 'signed', 'paid'] as const;
export const fields = [...stages, 'minutes', 'extra', 'margin'] as const;
export type Field = (typeof fields)[number];
export const labels: Record<Field, string> = {
  planned: 'Citas previstas',
  held: 'Celebradas',
  qualified: 'Cualificadas',
  offered: 'Propuestas',
  signed: 'Firmas',
  paid: 'Contratos cobrados',
  minutes: 'Minutos en total',
  extra: 'Gastos extra (€)',
  margin: 'Margen por cobro (€)',
};
export type Entries = Record<Field, string>;
export const example: Record<Format, Entries> = {
  call: {
    planned: '10',
    held: '6',
    qualified: '4',
    offered: '2',
    signed: '1',
    paid: '1',
    minutes: '150',
    extra: '0',
    margin: '250',
  },
  visit: {
    planned: '10',
    held: '8',
    qualified: '6',
    offered: '4',
    signed: '2',
    paid: '2',
    minutes: '450',
    extra: '30',
    margin: '250',
  },
};

/** Parse decimal money, including Spanish commas. Never turn a blank or partial entry into zero. */
function amount(value: string, losses = false) {
  const valid = losses ? /^-?\d{1,6}([,.]\d{1,2})?$/ : /^\d{1,6}([,.]\d{1,2})?$/;
  return valid.test(value.trim()) ? Math.round(Number(value.trim().replace(',', '.')) * 100) : null;
}

function count(value: string) {
  return /^\d{1,6}$/.test(value.trim()) ? Number(value) : null;
}

export type PilotResults = {
  cost: number;
  meetingCost: number | null;
  qualifiedCost: number | null;
  signedCost: number | null;
  requiredMargin: number | null;
  net: number;
  planned: number;
  held: number;
  signed: number;
  paid: number;
};
export type Validation = { ok: false; field: Field | 'rate'; error: string };
export function evaluatePilot(
  data: Entries,
  hourly: string,
): Validation | { ok: true; results: PilotResults } {
  const rate = amount(hourly);
  if (rate === null || rate === 0)
    return {
      ok: false,
      field: 'rate',
      error: 'Indica un coste por hora positivo, con hasta dos decimales.',
    };
  const counts = {} as Record<(typeof stages)[number], number>;
  for (const [index, field] of stages.entries()) {
    const n = count(data[field]);
    if (n === null) return { ok: false, field, error: 'Usa un recuento entero de 0 a 999 999.' };
    const before = stages[index - 1];
    if (before && n > counts[before])
      return { ok: false, field, error: 'No puede superar la etapa anterior (' + counts[before] + ').' };
    counts[field] = n;
  }
  const { planned, held, qualified, signed, paid } = counts;
  const minutes = count(data.minutes);
  if (minutes === null || (held > 0 && minutes === 0))
    return {
      ok: false,
      field: 'minutes',
      error: 'Suma los minutos de trabajo, sin decimales. Si hubo reuniones, tiene que haber tiempo.',
    };
  const extra = amount(data.extra);
  if (extra === null)
    return { ok: false, field: 'extra', error: 'Indica gastos desde 0 €, con hasta dos decimales.' };
  const margin = amount(data.margin, true);
  if (margin === null)
    return {
      ok: false,
      field: 'margin',
      error: 'Indica el margen medio, con hasta dos decimales. Usa el signo menos para pérdidas.',
    };
  // Every monetary result is an integer number of cents. Round once per cohort.
  const cost = Math.round((minutes * rate) / 60) + extra;
  const per = (number: number) => (number ? Math.round(cost / number) : null);
  return {
    ok: true,
    results: {
      cost,
      meetingCost: per(held),
      qualifiedCost: per(qualified),
      signedCost: per(signed),
      // A theoretical average rounded down could leave a cent of cost uncovered.
      requiredMargin: paid ? Math.ceil(cost / paid) : null,
      net: paid * margin - cost,
      planned,
      held,
      signed,
      paid,
    },
  };
}

export function comparePilot(call: PilotResults, visit: PilotResults) {
  const sameSize = call.planned === visit.planned && call.planned > 0;
  const additionalCost = visit.cost - call.cost;
  const additionalSales = visit.signed - call.signed;
  const additionalPayments = visit.paid - call.paid;
  return {
    sameSize,
    additionalCost,
    additionalSales,
    net: visit.net - call.net,
    sharedMargin:
      sameSize && additionalCost > 0 && additionalPayments > 0
        ? Math.ceil(additionalCost / additionalPayments)
        : null,
    incremental:
      sameSize && additionalSales > 0 && additionalCost > 0
        ? Math.round(additionalCost / additionalSales)
        : null,
    pending: call.signed - call.paid + visit.signed - visit.paid,
  };
}

/** A separate exercise with fixed inputs so the learner can change a variable
 * without losing their two-week comparison. Costs and margins are in cents. */
export function practiceMargin(margin: number, secondPending: boolean) {
  const call = evaluatePilot(example.call, '24');
  const visit = evaluatePilot(example.visit, '24');
  if (!call.ok || !visit.ok) throw new Error('Las cifras del ejercicio no son válidas.');
  const net = (result: PilotResults, count: number) => count * margin - result.cost;
  const callNet = net(call.results, call.results.paid);
  const visitNet = net(visit.results, visit.results.paid - (secondPending ? 1 : 0));
  return { callNet, visitNet, difference: visitNet - callNet };
}

export const contactOrigins = [
  ['open', 'Está hablando conmigo'],
  ['call', 'Pidió una llamada'],
  ['written', 'Pidió solo un ejemplo escrito'],
  ['referral', 'Me pasaron su teléfono'],
  ['decline', 'Pidió que no le contactemos'],
] as const;

export const contactPurposes = [
  ['question', 'Aclarar un dato'],
  ['screens', 'Enseñar dos pantallas'],
  ['premises', 'Observar un trabajo en el local'],
  ['none', 'No hay una tarea concreta'],
] as const;

export type ContactOrigin = (typeof contactOrigins)[number][0];
export type ContactPurpose = (typeof contactPurposes)[number][0];
type RoutePlan = {
  title: string;
  step: string;
  sample?: string;
  mode: 'call' | 'written' | 'visit' | 'video' | 'question' | 'stop';
};

/** Classroom guidance only. A suggested format never grants permission to reach out. */
export function planContact(origin: ContactOrigin, goal: ContactPurpose): RoutePlan {
  if (origin === 'decline')
    return {
      mode: 'stop',
      title: 'Detén el contacto comercial',
      step: 'Registra la oposición de inmediato y cancela el seguimiento, aunque hubiera una cita en preparación. Informa de los sistemas de exclusión publicitaria.',
    };
  if (origin === 'referral')
    return {
      mode: 'stop',
      title: 'Deja que el negocio solicite el contacto',
      step: 'No uses el número para vender. Revisa con el responsable cómo se ha recibido. El proveedor puede guardar un enlace público y enseñarlo si le piden una referencia.',
    };
  if (origin === 'written')
    return {
      mode: 'written',
      title: 'Responde solo por el medio solicitado',
      step: 'Comprueba el destino y el contenido pedido. Si todo encaja, limita la respuesta al ejemplo. No añadas una cita ni cambies de canal.',
      sample:
        '«Te paso el ejemplo que me has pedido. Si más adelante quieres verlo con tu equipo, me avisas».',
    };
  if (goal === 'none')
    return {
      mode: 'stop',
      title: 'Evita una reunión sin objetivo',
      step: 'Si ya hay una conversación o llamada acordada, atiende la petición en sus términos. Termina cuando esté resuelta. No abras otra tarea de seguimiento.',
    };
  const initial = origin === 'call' ? 'Respeta la llamada acordada tras las comprobaciones. ' : '';
  if (goal === 'screens')
    return {
      mode: 'video',
      title: 'Propón compartir pantalla',
      step:
        initial +
        'Pregunta si quieren una videollamada con una simulación. Usa datos inventados y comparte solo la ventana de la prueba.',
      sample:
        '«¿Os viene bien el miércoles a las once? Yo hago de cliente en el móvil y tú me dices qué ves en la oficina».',
    };
  if (goal === 'premises')
    return {
      mode: 'visit',
      title: 'Propón una visita con cita',
      step:
        initial +
        'Acuerda con quien hace el trabajo qué se puede ver y cuándo hay menos actividad. Espera confirmación antes de ir.',
      sample:
        '«¿Podemos ver el jueves, antes de abrir, cómo pasa una devolución del mostrador a la otra caja? Llevo un ejemplo sin datos reales».',
    };
  if (origin === 'call')
    return {
      mode: 'call',
      title: 'Prepara una llamada breve',
      step: 'Valida el contacto antes de marcar. Respeta la hora y el asunto. Tras los avisos, comprueba si sigue siendo buen momento y pregunta por el último caso.',
      sample: '«En el último presupuesto que no pudisteis cerrar, ¿qué dato os faltaba?»',
    };
  return {
    mode: 'question',
    title: 'Pregunta ahora, si puede atenderte',
    step: 'Aprovecha la conversación que ya existe. Si ha entrado un cliente o hay prisa, despídete. Solo prepara otra cita si la pide.',
    sample: '«¿Qué os toca preguntar casi siempre antes de dar precio?»',
  };
}
