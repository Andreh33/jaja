import { QUOTE_CATALOG, QUOTE_TAX_LABEL, formatEUR } from '@/lib/quotes/catalog';

type Reading = { text: string; series: number[]; note: string };
export type Board = {
  title: string;
  context: string;
  question: string;
  unit: string;
  labels: string[];
  readings: [Reading, Reading];
  conclusion: string;
  challenge: [string, string, string];
  correct: 0 | 1 | 2;
  feedback: [string, string, string];
};
const monthly = QUOTE_CATALOG.maintenance.amount + QUOTE_CATALOG.shop.amount;
const upfront = QUOTE_CATALOG.creation.amount;
const comparison = 15000;
function years(n: number): Reading {
  const count = 12 * n;
  const studio = upfront + monthly * count;
  const other = comparison * count;
  return {
    text: n === 1 ? 'Un año' : 'Dos años',
    series: [studio / 100, other / 100],
    note: `${count} cuotas de ${formatEUR(monthly)} y ${formatEUR(upfront)} de creación suman ${formatEUR(studio)}. La otra oferta acumula ${formatEUR(other)}.`,
  };
}

export const BOARDS: Board[] = [
  {
    title: '¿En qué paso se pierden?',
    context:
      'Diez familias prueban la página de infantil desde el móvil. Otras diez prueban una versión que identifica por etapa cada calendario.',
    question: 'En la primera versión, ¿qué transición pierde más familias?',
    labels: ['Eligen infantil', 'Abren admisión', 'Encuentran el plazo', 'Preparan la consulta'],
    unit: 'familias',
    readings: [
      {
        text: 'Versión A',
        series: [10, 8, 3, 2],
        note: 'De las ocho familias que llegan a admisión, solo tres encuentran el plazo. Ahí se pierden cinco.',
      },
      {
        text: 'Versión B',
        series: [10, 9, 8, 6],
        note: 'Ocho de cada diez encuentran el plazo en la segunda ronda. Ahora conviene observar cómo preparan la consulta.',
      },
    ],
    challenge: ['De infantil a admisión', 'De admisión al plazo', 'Del plazo a la consulta'],
    correct: 1,
    feedback: [
      'Aquí dejan de avanzar dos familias. Hay otra transición con una diferencia mayor.',
      'Exacto. Cinco de las ocho que abrieron admisión se quedaron sin localizar el plazo.',
      'La última transición pierde una familia. Compara los pasos anteriores.',
    ],
    conclusion:
      'Repite la prueba con más familias y comprueba qué ocurrió en el móvil. Las dos rondas orientan el diagnóstico. Aún falta aislar la causa.',
  },
  {
    title: 'Siete minutos por llamada',
    context:
      'En un día entran 24 peticiones de presupuesto. Cada una tiene una sola causa principal de devolución de llamada o se resuelve a la primera. El equipo tarda siete minutos de media en cada devolución.',
    question: 'Si solo resolvieras las llamadas por falta de localidad, ¿qué tiempo representan?',
    labels: ['Falta localidad', 'Falta servicio', 'Faltan medidas', 'Sin segunda llamada'],
    unit: 'solicitudes',
    readings: [
      {
        text: 'Hoy',
        series: [9, 5, 3, 7],
        note: 'Nueve solicitudes necesitan aclarar la localidad. Cinco carecen de servicio y tres, de medidas.',
      },
      {
        text: 'Escenario de prueba',
        series: [0, 5, 3, 16],
        note: 'Si las nueve quedaran resueltas a la primera, dieciséis solicitudes se atenderían sin devolver la llamada.',
      },
    ],
    challenge: ['63 minutos', '119 minutos', '168 minutos'],
    correct: 0,
    feedback: [
      'Nueve por siete son 63 minutos. El cálculo muestra un máximo teórico para este grupo.',
      '119 minutos corresponde a las 17 llamadas de las tres categorías juntas.',
      '168 minutos supondría una segunda llamada en cada una de las 24 solicitudes.',
    ],
    conclusion:
      'Prueba pedir la localidad y mide las llamadas reales. Hay personas que seguirán necesitando hablar con el equipo aunque ese dato ya figure en la solicitud.',
  },
  {
    title: 'Más clics y menos consultas',
    context:
      'Un catálogo de recambios recibe 2.000 impresiones de búsqueda en cada periodo. Las consultas se cuentan al llegar al taller con una pieza identificada.',
    question: '¿Qué comprobarías al ver los resultados del segundo periodo?',
    labels: ['Clics de búsqueda', 'Abren la ficha', 'Buscan una pieza', 'Consulta con código'],
    unit: 'acciones',
    readings: [
      {
        text: 'Periodo 1',
        series: [100, 80, 40, 12],
        note: '100 clics sobre 2.000 impresiones dan un 5 % de clics. De cada cien visitas, doce acaban en consulta con código.',
      },
      {
        text: 'Periodo 2',
        series: [150, 92, 32, 9],
        note: 'El porcentaje de clics sube al 7,5 %. Sin embargo, solo nueve de las 150 visitas llegan con código. La proporción cae al 6 %.',
      },
    ],
    challenge: [
      'Subir más artículos de inmediato',
      'Dar por bueno el aumento de tráfico',
      'Revisar búsquedas, fichas y códigos',
    ],
    correct: 2,
    feedback: [
      'Aún no se ha localizado el paso que falla. Comprueba qué intención tenían esas visitas.',
      'Los clics crecieron, pero las consultas útiles pasaron de doce a nueve. La tienda necesita entender por qué.',
      'Bien visto. Comprueba qué buscaban las personas, dónde llegan y si reconocen la pieza correcta.',
    ],
    conclusion:
      'Revisa páginas de entrada y recepción de consultas con el taller. Compara periodos equivalentes antes de atribuir el cambio a una sola causa.',
  },
  {
    title: 'Lo que llega a la oficina',
    context:
      'Seis personas ensayan una visita doble. Comparamos las fichas que llegarían al agente con la selección que hizo cada visitante. La segunda ronda conserva los códigos al cambiar la hora.',
    question: 'En la primera ronda, ¿cuántas fichas llegaron con un solo código?',
    labels: [
      'Solicitudes recibidas',
      'Con código del primer piso',
      'También el segundo',
      'Además, la franja',
    ],
    unit: 'fichas',
    readings: [
      {
        text: 'Primer ensayo',
        series: [6, 6, 4, 3],
        note: 'Las seis fichas mantienen el primer piso. Dos pierden el segundo y otra conserva ambos sin indicar cuándo visitar.',
      },
      {
        text: 'Segundo ensayo',
        series: [6, 6, 6, 5],
        note: 'Tras el cambio, las seis fichas conservan los dos códigos. Falta averiguar por qué una de ellas llegó sin la preferencia de visita.',
      },
    ],
    challenge: ['Una', 'Dos', 'Tres'],
    correct: 1,
    feedback: [
      'Una ficha conserva los dos códigos pero pierde la franja. Aquí buscamos las que pierden la segunda referencia.',
      'Seis tienen el primero y cuatro incluyen los dos. Por diferencia, dos llegaron con un solo código.',
      'Tres incluyen los dos códigos y la franja. Falta distinguir las otras tres entre referencia perdida y hora pendiente.',
    ],
    conclusion:
      'Al hacer la demo, prueba una modificación tras seleccionar los pisos. Comprueba de nuevo qué se conserva al girar la tele y qué queda pendiente de confirmar.',
  },
  {
    title: 'Dos precios para el mismo plazo',
    context: `Compara la creación de ${formatEUR(upfront)} y una cuota de ${formatEUR(monthly)} con una oferta ficticia de ${formatEUR(comparison)} al mes sin entrada. Ambas incluyen las mismas partidas de este ejercicio. ${QUOTE_TAX_LABEL}.`,
    question: 'En el primer año, ¿cuánto separa a las dos propuestas?',
    labels: ['Creación y cuotas', 'Solo cuotas'],
    unit: 'euros',
    readings: [years(1), years(2)],
    challenge: [
      'La cuota mensual completa',
      formatEUR(Math.abs(upfront + 12 * monthly - 12 * comparison)),
      formatEUR(Math.abs(monthly - comparison)),
    ],
    correct: 1,
    feedback: [
      'La cuota es solo una parte del coste. Incluye la creación y doce pagos en la primera oferta.',
      'Has comparado ambos totales durante los mismos doce meses. Mira qué ocurre al ampliar el plazo.',
      'Esa es la distancia mensual entre las cuotas. Falta incluir la creación y completar el año.',
    ],
    conclusion:
      'Aparte del total, revisa quién carga productos, qué sucede al renovar y qué soporte incluye cada oferta. Confirma los importes de cualquier propuesta real con el equipo.',
  },
  {
    title: 'Quién contesta mañana',
    context:
      'En el relevo de ocho oportunidades hay que asegurar que alguien pueda continuar el trabajo. Solo contamos las que cumplen también los pasos anteriores.',
    question: 'En el primer relevo, ¿cuántas tienen responsable y fecha pero carecen de canal?',
    labels: ['Hay una necesidad', 'Tienen responsable', 'También una fecha', 'También un canal'],
    unit: 'fichas',
    readings: [
      {
        text: 'Primer relevo',
        series: [8, 7, 5, 2],
        note: 'Una ficha no tiene responsable. De las siete asignadas, a dos les falta una fecha. Entre las cinco con fecha, tres siguen sin canal.',
      },
      {
        text: 'Tras la revisión',
        series: [8, 8, 7, 7],
        note: 'Siete oportunidades ya permiten continuar el contacto acordado. La octava necesita que el responsable confirme cuándo seguir.',
      },
    ],
    challenge: ['Dos', 'Cinco', 'Tres'],
    correct: 2,
    feedback: [
      'Dos tienen canal, responsable y fecha. Calcula la diferencia entre las dos últimas filas.',
      'Cinco tienen fecha confirmada. Dos de ellas también indican por qué canal continuar.',
      'Cinco menos dos son tres. Comprueba qué pidió cada contacto antes de añadir un aviso.',
    ],
    conclusion:
      'Distingue una fecha acordada de un recordatorio interno. Si el contacto prefiere volver por su cuenta, deja constancia y evita programar una nueva llamada.',
  },
];

export const chartNumber = (value: number, unit: string) =>
  unit === 'euros' ? formatEUR(Math.round(value * 100)) : String(value);
export const chartMaximum = (board: Board) => Math.max(...board.readings.flatMap((r) => r.series));
