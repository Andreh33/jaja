import { QUOTE_CATALOG, QUOTE_TAX_LABEL, formatEUR } from '@/lib/quotes/catalog';
import { CALL_CONTEXT, FASHION_CONTEXT } from './curso-guidance';

export const COURSE_VERSION = '2026-12-r4';
export type Practice = { prompt: string; options: string[]; correctIndex: number; explanation: string };
export type Checkpoint = Practice & { feedback: string[]; guide: number };
export type Lesson = {
  title: string;
  skill: string;
  description: string;
  objective: string;
  cues: string[];
  points: string[];
  takeaway: string;
  practice: Checkpoint[];
};
type Response = [label: string, reason: string];
/** Feedback and responses travel together, including after inserting the best option. */
function q(
  guide: number,
  prompt: string,
  correctIndex: number,
  answer: Response,
  others: [Response, Response, Response],
): Checkpoint {
  const options = [...others];
  options.splice(correctIndex, 0, answer);
  return {
    guide,
    prompt,
    options: options.map(([label]) => label),
    feedback: options.map(([, reason]) => reason),
    correctIndex,
    explanation: answer[1],
  };
}
const price = (key: keyof typeof QUOTE_CATALOG) => formatEUR(QUOTE_CATALOG[key].amount);
const monthlyShop = QUOTE_CATALOG.maintenance.amount + QUOTE_CATALOG.shop.amount;
export const LESSONS: Lesson[] = [
  {
    title: 'Somos Latech',
    skill: 'Diagnóstico',
    description: 'Del «quiero renovar mi web» a una tarea que puedas comprobar.',
    objective: '¿Qué necesita hacer quien entra en la web?',
    cues: ['Presenta el estudio', 'Pide un ejemplo', 'Traza el recorrido', 'Sal con un acuerdo'],
    points: [
      'Andrés Rubio y Luis Grondona fundaron Latech. El estudio está en Puebla de la Calzada, Badajoz. El equipo diseña webs, tiendas y herramientas a medida. Al presentarte, elige un proyecto que resuelva una tarea parecida a la del cliente.',
      'Si oyes «queremos una imagen más moderna», pregunta qué pasó la última vez que alguien necesitó ayuda. Apunta quién era, desde dónde entró y en qué momento pidió ayuda.',
      'Una familia busca infantil, abre admisión y consulta los requisitos. Un futuro propietario busca reformas, abre una obra similar y pide una cita. Prueba el recorrido en un móvil y observa si la consulta conserva la referencia.',
      'Resume la tarea en voz alta. Confirma quién mantiene los datos, quién aprueba la inversión y qué restricciones hay de plazo y presupuesto. Acordad qué vais a comprobar juntos y en qué fecha.',
    ],
    takeaway:
      'Una familia podrá encontrar los requisitos de infantil desde el móvil. El jueves, secretaría comprobará el recorrido y revisará las fechas con dirección.',
    practice: [
      q(
        1,
        'La directora dice que la web del colegio «ha envejecido». Solo te quedan cinco minutos. ¿Qué pregunta haces primero?',
        2,
        [
          '¿Qué buscaba la última familia que tuvo que llamar al centro?',
          'Un caso reciente descubre a quién ayudar y dónde investigar. Puedes hablar de estilo cuando sepas qué tarea debe facilitar.',
        ],
        [
          [
            '¿Qué centros de la zona tienen una página que os gusta?',
            'Las referencias visuales ayudan a elegir un estilo. Falta averiguar si la familia encuentra la información que vino a buscar.',
          ],
          [
            '¿Cuánto podéis gastar en la nueva página de admisión?',
            'El presupuesto acota alternativas, pero aún desconoces si el problema está en admisión.',
          ],
          [
            '¿Quién os entrega las fotografías de cada nuevo curso?',
            'Estás preparando materiales para una solución antes de comprobar qué le ocurre a la familia.',
          ],
        ],
      ),
      q(
        2,
        'Las familias eligen infantil, pero al abrir «Admisión» llegan al calendario de secundaria. ¿Qué prueba propones?',
        0,
        [
          'Entrar en infantil desde el móvil y localizar el plazo de esa etapa.',
          'La prueba conserva la etapa elegida y comprueba el dato que la familia necesita. Repítela desde el menú y desde una búsqueda.',
        ],
        [
          [
            'Pedir a dirección que compruebe el calendario general en el ordenador.',
            'El calendario general podría ser correcto aunque el enlace de infantil conduzca a otro documento.',
          ],
          [
            'Medir cuántas personas pulsan el botón principal de admisión.',
            'El clic ocurre antes de ver el calendario equivocado. Aún ignoras si se ha encontrado el dato.',
          ],
          [
            'Comparar las llamadas de todo el curso con las del año anterior.',
            'Una diferencia anual puede tener muchas causas. Reproduce el fallo concreto para poder corregirlo.',
          ],
        ],
      ),
      q(
        3,
        'Secretaría valida las fechas y la dirección aprueba el gasto. La directora aún no ha visto la propuesta. ¿Qué anotas?',
        3,
        [
          'Secretaría revisa plazos el martes. Falta acordar la revisión con dirección.',
          'Separas la validación del contenido y la decisión económica. La reunión con dirección sigue sin fecha hasta que confirme.',
        ],
        [
          [
            'Pendiente de firma. Secretaría revisará plazos el martes.',
            'Esa fase presupone que dirección ya ha valorado la propuesta. Solo está confirmada la tarea de secretaría.',
          ],
          [
            'Secretaría dará el visto bueno al presupuesto tras comprobar las fechas.',
            'El equipo que mantiene la información puede validar fechas. La inversión depende de dirección.',
          ],
          [
            'Reunión conjunta el martes para revisar contenidos e inversión.',
            'El martes solo consta el trabajo de secretaría. Consulta la disponibilidad de dirección antes de convocarla.',
          ],
        ],
      ),
      q(
        0,
        'Un arquitecto quiere que los contactos lleguen con una obra de referencia. ¿Qué le enseñas al presentar Latech?',
        1,
        [
          'Cómo elegir una reforma del archivo de F5 y qué referencia pedirías al visitante.',
          'Partes de un proyecto del estudio y explicas la adaptación como una propuesta. El arquitecto puede valorar si la referencia le ayuda a preparar una cita.',
        ],
        [
          [
            'La lista de servicios del estudio, empezando por desarrollo e integraciones.',
            'Una lista describe capacidades, pero obliga al arquitecto a imaginar qué cambia en su próxima llamada.',
          ],
          [
            'Un catálogo de ropa para comparar cómo encajan sus filtros de talla.',
            'Los filtros sí son transferibles. Una obra de arquitectura permite explicar directamente el contexto de la consulta.',
          ],
          [
            'La portada más reciente del estudio y su transición de entrada en móvil.',
            'El movimiento comunica una intención visual. Aún falta enseñar cómo el proyecto elegido acompaña al contacto.',
          ],
        ],
      ),
    ],
  },
  {
    title: 'Detectar oportunidades',
    skill: 'Escucha',
    description: 'Responde a una consulta y acuerda cómo continuar sin perder el contexto.',
    objective: '¿Qué falta para poder responder a la primera?',
    cues: ['Recupera el motivo', 'Sigue una solicitud', 'Averigua el impacto', 'Confirma el canal'],
    points: [
      CALL_CONTEXT + ' Pregunta «¿Te viene bien un minuto para ver lo de los presupuestos?» y espera su respuesta.',
      'Pide que te cuenten la última consulta de principio a fin. En un negocio de toldos, la zona puede decidir si se desplazan. Pregunta qué datos faltaron y cuáles puede aportar la persona sin ayuda.',
      'Cuenta cuántas solicitudes necesitan una segunda llamada y averigua quién las gestiona. Pregunta qué harían con el tiempo recuperado. Antes de plantear un cambio, identifica qué funciona bien hoy.',
      'Acuerda qué enviar, a quién, cuándo y por qué canal. Si prefiere volver por su cuenta, espera. Ante un «no me llaméis más», termina la llamada, registra la oposición y cancela el seguimiento. Evita insistir por otro canal.',
    ],
    takeaway:
      'Marcos, hoy te enviaré al correo del taller el ejemplo que me has pedido, con el modelo del coche y la avería. Lo revisas esta noche y, si te encaja, nos escribes tú.',
    practice: [
      q(
        0,
        'Un instalador pidió una llamada y ejemplos por WhatsApp. Tras la presentación te dice «estoy en una obra». ¿Cómo sigues?',
        1,
        [
          'Soy de Latech, por tu consulta. ¿Prefieres que deje los ejemplos en el chat?',
          'Identificas el motivo, recuperas el canal solicitado y respetas que está trabajando. Espera su respuesta para concretar otro paso.',
        ],
        [
          [
            'Solo tardo un minuto. ¿Qué tipo de instalación hacéis con más frecuencia?',
            'La pregunta aporta contexto, pero el instalador acaba de decir que está ocupado. Primero atiende a su disponibilidad.',
          ],
          [
            'Te devuelvo la llamada a última hora y vemos juntos ambos ejemplos.',
            'Has decidido el siguiente contacto y la hora sin consultarle. Ya había pedido recibir ejemplos por escrito.',
          ],
          [
            '¿Con quién de la oficina puedo revisar el presupuesto mientras terminas?',
            'Le pidió ejemplos al estudio. Cambiar de interlocutor y hablar de presupuesto amplía el encargo sin confirmarlo.',
          ],
        ],
      ),
      q(
        1,
        '«Ya tengo web. Los presupuestos se me acumulan los lunes». ¿Qué respuesta te permite localizar el atasco?',
        3,
        [
          '¿Qué tuviste que averiguar antes de responder al último presupuesto?',
          'La pregunta reconstruye el trabajo que falta y permite distinguir una solicitud incompleta de un problema de reparto interno.',
        ],
        [
          [
            '¿Cuándo fue la última actualización de la web que usáis para captar?',
            'La fecha puede servir para revisar mantenimiento. Todavía no explica el retraso en tramitar cada solicitud.',
          ],
          [
            '¿Hay presupuesto para sustituir el formulario actual por un asistente?',
            'Presupones que la solución requiere automatizar. La respuesta podría depender de un único dato o de quién la reciba.',
          ],
          [
            '¿Os conviene ampliar el horario de atención del primer día de la semana?',
            'Ampliar horario es una posible medida operativa. Conviene entender primero el trabajo pendiente.',
          ],
        ],
      ),
      q(
        2,
        'De 30 solicitudes de toldos, 12 llegaron sin localidad y exigieron llamar. ¿Qué puedes afirmar al revisar la semana?',
        0,
        [
          'Cuatro de cada diez necesitaron aclarar la zona. Probaría el campo y volvería a medir.',
          'Doce entre treinta es el 40 %. La cifra describe esa semana y permite comprobar el cambio con solicitudes comparables.',
        ],
        [
          [
            'Seis de cada diez solicitudes acabaron en presupuesto porque incluían localidad.',
            'Conoces cuántas traían la localidad. Falta saber cuántas terminaron en presupuesto.',
          ],
          [
            'Se perdió el 40 % de los posibles clientes por no pedir la zona en la web.',
            'Una llamada adicional no equivale a perder la venta. Habría que seguir cada solicitud hasta su resultado.',
          ],
          [
            'Añadir la localidad ahorrará doce llamadas por semana a partir del cambio.',
            'La siguiente semana puede cambiar el volumen o aparecer otra causa de llamada. Mide de nuevo después de la prueba.',
          ],
        ],
      ),
      q(
        3,
        'Te dicen «mándame el ejemplo por correo y, si encaja, te escribo». ¿Cómo preparas el seguimiento?',
        2,
        [
          'Enviar el ejemplo y dejar constancia de que la iniciativa queda en sus manos.',
          'La persona ha elegido el canal y el siguiente paso. Un compañero podrá consultar el acuerdo y evitar una llamada duplicada.',
        ],
        [
          [
            'Enviar el ejemplo y crear una llamada de cortesía para el lunes.',
            'Una comprobación por teléfono sigue siendo un contacto adicional. La persona se ha reservado la iniciativa.',
          ],
          [
            'Enviar una invitación de calendario junto al ejemplo del correo.',
            'La petición se limita al ejemplo. Antes de reservar tiempo necesita confirmar que quiere una reunión.',
          ],
          [
            'Marcar que no acepta ningún contacto y dejar el ejemplo sin enviar.',
            'Ha solicitado un envío concreto. Cumple ese encargo y conserva la condición para después.',
          ],
        ],
      ),
    ],
  },
  {
    title: 'Qué servicio ofrecer',
    skill: 'Propuesta',
    description: 'Separa una consulta de una venta y explica cuánto cuesta cada servicio.',
    objective: '¿Qué debería incluir esta propuesta?',
    cues: [
      'Elige el recorrido',
      'Lee las señales',
      'Separa los importes',
      'Acota cada opción',
      'Valida la integración',
    ],
    points: [
      'Con un catálogo se puede consultar disponibilidad de una referencia. Para comprar hacen falta productos, variantes, pago y gestión del pedido. Pregunta quién mantendrá ese inventario, cómo se actualiza y qué ocurre si se agota.',
      'Una impresión es una aparición en búsquedas. El clic lleva a una página. La consulta requiere que alguien dé el siguiente paso. Para orientar el SEO, revisa qué busca esa persona y qué encuentra al llegar.',
      `En una oferta nueva, la creación de la web cuesta ${price('creation')} una sola vez. Alojamiento y mantenimiento suman ${price('maintenance')} al mes. La tienda añade ${price('shop')} al mes, en total ${formatEUR(monthlyShop)} mensuales. ${QUOTE_TAX_LABEL}. Si ya existe un contrato, revisa sus condiciones.`,
      `En este simulador, la gestión de redes añade ${price('social')} al mes. Puedes elegir un agente web por ${price('aiWeb')} al mes o uno telefónico por ${price('aiPhone')} al mes. ${QUOTE_TAX_LABEL}. Valida con el equipo qué hará el agente y cuándo derivará la consulta a una persona.`,
      'Un TPV, una herramienta de gestión o una conexión a medida requieren valoración propia. Antes de dar precio, revisa de dónde salen los datos, qué permisos hacen falta, volumen, frecuencia y excepciones. Acordad quién comprobará el resultado.',
    ],
    takeaway:
      'El catálogo responderá dudas sobre cada referencia. Si queréis cobrar en la web, revisaremos primero inventario, pasarela y envíos. La oferta actual cubre las consultas.',
    practice: [
      q(
        0,
        'Un distribuidor necesita que un jardinero consulte si queda una pieza para su máquina. Cada tarifa se calcula después. ¿Cuál es la primera propuesta?',
        3,
        [
          'Fichas por referencia y consulta con la pieza elegida. Validar cómo se actualiza la disponibilidad.',
          'La referencia permite identificar el producto al responder. Antes de enseñar existencias en tiempo real hay que comprobar de dónde saldrían.',
        ],
        [
          [
            'Carrito con una tarifa estándar para pedir y corregir el importe después.',
            'Un precio provisional puede inducir a error. La tarifa se calcula tras consultar la pieza.',
          ],
          [
            'Página con el catálogo descargable y un teléfono común para cualquier pedido.',
            'El catálogo ofrece información, pero al llamar se vuelve a identificar la pieza desde cero.',
          ],
          [
            'Presupuesto automático con la última tarifa conocida para cada referencia.',
            'El cálculo posterior puede depender del cliente, del volumen o del proveedor. Hace falta definir esas reglas.',
          ],
        ],
      ),
      q(
        2,
        'Una oferta nueva incluye web y tienda. Piden el desglose con la modalidad mensual del simulador. ¿Cuál envías?',
        1,
        [
          `${price('creation')} de creación y ${formatEUR(monthlyShop)} al mes por mantenimiento y tienda. ${QUOTE_TAX_LABEL}.`,
          'Suma las dos cuotas antes de comunicar el total mensual. La creación se paga una vez y el presupuesto indica aparte el tratamiento del IVA.',
        ],
        [
          [
            `${formatEUR(QUOTE_CATALOG.creation.amount + QUOTE_CATALOG.shop.amount)} al crearla y ${price('maintenance')} al mes por mantenimiento. ${QUOTE_TAX_LABEL}.`,
            'El suplemento de tienda se repite mensualmente. Sumado solo a la creación se perdería a partir del segundo mes.',
          ],
          [
            `${price('creation')} de creación y ${price('shop')} al mes con el mantenimiento dentro de la tienda. ${QUOTE_TAX_LABEL}.`,
            'El suplemento de tienda se suma al mantenimiento. Por sí solo no cubre la cuota base.',
          ],
          [
            `${price('creation')} de creación y ${formatEUR(monthlyShop)} al mes con el IVA ya incluido en ambas partidas.`,
            'Las dos cifras son correctas, pero la propuesta del catálogo indica IVA no incluido.',
          ],
        ],
      ),
      q(
        1,
        'Un estudio de cocinas tuvo 800 impresiones, 40 clics y dos consultas desde la página de reformas. ¿Qué revisas con él?',
        2,
        [
          'Qué búsquedas trajeron los clics y si la página facilita consultar por una reforma.',
          'El 5 % de las impresiones generó clics. Sigue el recorrido y comprueba la atribución de las consultas antes de comparar resultados.',
        ],
        [
          [
            'Qué términos garantizarían llegar a 80 clics al mantener las mismas impresiones.',
            'Se puede trabajar la relevancia de la página y comparar el resultado. El volumen de clics futuro sigue abierto.',
          ],
          [
            'Qué canal produjo las otras 38 ventas que faltan al comparar con los clics.',
            'Una visita puede servir para informarse. Las ventas requieren seguimiento y datos propios.',
          ],
          [
            'Qué volumen de artículos contratar para mantener esa proporción de consultas.',
            'Las cifras aún no explican el motivo de la búsqueda ni qué página funcionó mejor. Revisa antes el recorrido.',
          ],
        ],
      ),
      q(
        4,
        'Un comercio quiere que el agente web prometa una fecha de envío según su inventario. ¿Qué debería contener la prueba?',
        0,
        [
          'Un pedido de ejemplo, una falta de existencias y una derivación cuando falle el dato.',
          'Ensaya un caso normal, una excepción y una salida segura. El equipo aún debe revisar acceso, exactitud y plazos reales de envío.',
        ],
        [
          [
            'Un pedido habitual y la fecha que suele comunicar por teléfono el encargado.',
            'Un ejemplo favorable no cubre el producto agotado ni la caída de la conexión.',
          ],
          [
            'Un listado de plazos orientativos para que el agente confirme siempre el más cercano.',
            'Un plazo aproximado se puede comunicar como estimación. La confirmación depende del pedido y de la logística.',
          ],
          [
            'Una consulta a la última hoja exportada y un envío directo al transportista.',
            'La hoja puede estar desactualizada. Dar una orden real amplía el alcance de una prueba de lectura.',
          ],
        ],
      ),
    ],
  },
  {
    title: 'Una demo que se entiende',
    skill: 'Demostración',
    description: 'Adapta un comparador de coches a una visita de dos viviendas.',
    objective: '¿Qué ve el cliente y qué recibe el equipo?',
    cues: ['Define una decisión', 'Haz dos elecciones', 'Cambia de punto de vista', 'Comprueba el encaje'],
    points: [
      'Antes de compartir pantalla, pregunta qué deben decidir tras la demo. Prepara dos referencias ficticias, un criterio que las distinga y el tiempo disponible. Ensaya desde el móvil.',
      'Compara dos coches por uso o cambio. Para dos viviendas, fíjate en superficie, dormitorios y exterior. ' + FASHION_CONTEXT,
      'En la tele de Latech, gira la pantalla y enseña qué recibe el agente. Comprueba las dos referencias y la franja. Explica qué parte es una simulación y qué habría que adaptar al sistema del cliente.',
      'Entrega el control y observa cómo completa la tarea. Pregunta qué falta para atender esa consulta, quién lo puede confirmar y qué llevarías al siguiente encuentro. Usa imágenes y textos propios o autorizados.',
    ],
    takeaway:
      'Has elegido el ático y el dúplex para una visita de tarde. Aquí puedes ver las dos referencias que recibiría el agente. ¿Qué otro dato necesita para preparar la visita?',
    practice: [
      q(
        1,
        'Un concesionario compara kilometraje y cambio. En la inmobiliaria, las familias dudan entre dos pisos con tres dormitorios. ¿Cómo adaptas la escena?',
        1,
        [
          'Mantengo las dos referencias y comparo superficie y exterior antes de elegir una visita.',
          'La comparación conserva su función. Cambias los atributos para que una familia pueda justificar su elección.',
        ],
        [
          [
            'Ordeno el catálogo completo por superficie y termino en la ficha del piso mayor.',
            'El tamaño puede orientar, pero al abrir solo una ficha se pierde la segunda opción que la familia quería ver.',
          ],
          [
            'Enseño dos inmuebles de presupuestos distintos y me centro en el motor de búsqueda.',
            'La diferencia de precio puede ser relevante. Comprueba primero que ambos cumplen el requisito de dormitorios.',
          ],
          [
            'Recorro el mapa de promociones y enseño un formulario general de contacto.',
            'El mapa ayuda a situar las viviendas. El formulario debería mantener las dos que interesan.',
          ],
        ],
      ),
      q(
        2,
        'El visitante eligió A-04 y D-03 por la tarde. En el lado del agente solo aparece D-03. ¿Qué concluyes?',
        3,
        [
          'Falta conservar A-04. Repetiré la selección y comprobaré las dos vistas con la franja.',
          'Has localizado una pérdida entre selección y recepción. Repite desde el inicio para distinguir un fallo de envío de uno de presentación.',
        ],
        [
          [
            'La consulta está completa porque una referencia basta para devolver la llamada.',
            'El agente tendría que preguntar cuál era el otro piso. Precisamente queríamos evitar esa repetición.',
          ],
          [
            'La consulta llegó con un retraso. El segundo código aparecerá al abrir el CRM.',
            'Sin comprobar dónde se perdió el dato, el retraso es solo una hipótesis.',
          ],
          [
            'Hay que pedir a la familia que haga una solicitud separada por vivienda.',
            'Duplicar la solicitud añade trabajo al visitante y rompe el objetivo de preparar una visita conjunta.',
          ],
        ],
      ),
      q(
        0,
        'Una boutique te da tres minutos para enseñar la reserva de dos prendas en tienda. ¿Cómo usas el tiempo?',
        0,
        [
          'Elijo dos prendas, compruebo sus tallas y enseño qué referencias recibiría la boutique.',
          'En esta demo, la talla viene fijada en cada prenda. Aún hay que comprobar las existencias y confirmar la cita antes de reservar el probador.',
        ],
        [
          [
            'Enseño las categorías, recorro varias colecciones y termino en las novedades.',
            'Es una visita al escaparate. La boutique pidió ver cómo se prepara una reserva.',
          ],
          [
            'Abro el panel de productos y explico cómo gestiona cada talla el equipo de almacén.',
            'El inventario es importante, pero en esta reunión interesa el recorrido desde la selección hasta la visita.',
          ],
          [
            'Muestro la transición de la portada y pregunto qué otras marcas le inspiran.',
            'Reserva las referencias de estilo para una conversación visual. Los tres minutos tienen una tarea concreta.',
          ],
        ],
      ),
      q(
        3,
        '«Eso de los avisos ya conecta con mi programa, ¿verdad?» Estás enseñando una simulación. ¿Qué respondes?',
        2,
        [
          'Aquí simulamos la recepción. ¿Qué programa usáis y quién nos puede enseñar cómo entra hoy una solicitud?',
          'Aclaras lo que acaba de ver y obtienes una vía para comprobar el funcionamiento del sistema real.',
        ],
        [
          [
            'En cuanto pasemos la información a la plantilla del programa se podrá activar.',
            'Todavía faltan la forma de conexión, las autorizaciones y las pruebas. Exportar una plantilla podría resultar insuficiente.',
          ],
          [
            'En otro sector lo resolvimos con correo. Presupuestaré esa misma conexión.',
            'El correo podría ser una opción. Antes de presupuestarlo, averigua qué permite el programa del cliente.',
          ],
          [
            'Con la ficha del agente ya se demuestra la integración. Falta elegir el estilo.',
            'Una ficha visual puede funcionar enteramente con datos de ejemplo. La conexión requiere una prueba independiente.',
          ],
        ],
      ),
    ],
  },
  {
    title: 'Negociación y cierre',
    skill: 'Negociación',
    description: 'Compara propuestas, atiende una urgencia y deja el acuerdo por escrito.',
    objective: '¿Qué se ha aprobado y qué queda pendiente?',
    cues: ['Compara el alcance', 'Separa lo urgente', 'Deja una versión clara', 'Coordina el arranque'],
    points: [
      'Cuando escuches «es caro», averigua qué se está comparando. Revisa las dos ofertas con la misma unidad de trabajo. En una tienda, pregunta por variantes, carga inicial, pagos, mantenimiento y quién actualiza las fichas.',
      'Aclara qué necesita ver el viernes. Una reunión con una vista previa, la publicación de una página y la activación del área privada exigen trabajo distinto. Pregunta por materiales y consulta capacidad antes de confirmar una fecha.',
      'Anota la versión aprobada. Si el cliente pide algo nuevo, revisa alcance, precio, plazos y aceptación. La oferta web se presenta sin permanencia. Revisa las condiciones firmadas y explica por escrito la baja, la titularidad y renovación del dominio y qué pasará con el correo y los archivos.',
      'Distingue interés, aceptación, pago y puesta en marcha. Entrega al equipo objetivo, versión, responsables, dependencias y fecha de revisión. Para activar un servicio hay que completar y validar su configuración.',
    ],
    takeaway:
      'La versión dos cubre fichas y petición de cita. Falta recibir las fotografías. Valoraremos el área privada aparte y mañana confirmaremos qué se puede revisar el viernes.',
    practice: [
      q(
        0,
        'Una tienda compara tu propuesta para 40 modelos y 160 variantes con una oferta más barata para «40 productos». ¿Qué aclaras?',
        2,
        [
          'Si ambas cubren las 160 variantes y quién prepara imágenes, precios y existencias.',
          'Antes de comparar importes hay que acordar la unidad de carga y el trabajo que hace cada parte.',
        ],
        [
          [
            'Si la otra agencia puede aplicar una cuota mensual para repartir el coste.',
            'Financiar la propuesta cambia cómo se paga. Aún falta comprobar qué se entrega.',
          ],
          [
            'Si el cliente estaría dispuesto a eliminar el mantenimiento del primer año.',
            'Sigues comparando trabajos distintos y has introducido un cambio de condiciones sin validar.',
          ],
          [
            'Si el plazo del otro proveedor coincide con nuestra fecha estimada.',
            'Las fechas son útiles al comparar ofertas. Primero confirma la cantidad y el tipo de fichas de cada una.',
          ],
        ],
      ),
      q(
        1,
        'La directora dice «el viernes lo ve el consejo y aún faltan fotos». El calendario sigue abierto. ¿Qué propones?',
        0,
        [
          'Preguntar qué necesita ver el consejo y consultar si cabe una vista previa con material autorizado.',
          'Has separado la reunión de la publicación. El compromiso inmediato es validar con el equipo una alternativa útil.',
        ],
        [
          [
            'Reservar la mañana del viernes para publicar y dejar las fotos para una segunda fase.',
            'La necesidad del consejo puede cubrirse con una presentación. El equipo aún debe confirmar la viabilidad del viernes.',
          ],
          [
            'Mover la presentación a la próxima semana y esperar a que lleguen las fotos finales.',
            'La fecha del consejo podría ser fija. Antes de moverla, pregunta qué necesita valorar cada asistente.',
          ],
          [
            'Ofrecer la versión completa con fotografías de otra autoescuela para sustituirlas después.',
            'Los recursos de un tercero pueden requerir permisos y llevar a confusión. Una vista previa necesita materiales autorizados.',
          ],
        ],
      ),
      q(
        2,
        'Tras aceptar la v2, piden un espacio privado para los alumnos. Solo figuran las clases y una solicitud de cita. ¿Qué envías?',
        1,
        [
          'Un resumen de la v2 y una petición de datos para valorar el espacio en otra versión.',
          'Así se distingue el trabajo aprobado del cambio. Identifica usuarios, permisos y funciones antes de revisar la propuesta.',
        ],
        [
          [
            'La v2 revisada con el área privada añadida y la aceptación que ya teníamos.',
            'La aceptación pertenece a la versión que vio la directora. Hay que revisar el cambio antes de atribuirle su conformidad.',
          ],
          [
            'Una nueva fecha para sustituir el formulario por el área privada en la entrega inicial.',
            'Aún no se ha acordado eliminar el formulario. Tampoco se sabe qué funciones tendría la zona privada.',
          ],
          [
            'Una petición de usuarios al equipo para dar de alta cuanto antes las primeras cuentas.',
            'Abrir cuentas presupone una solución elegida. Primero se debe definir qué puede ver y hacer cada persona.',
          ],
        ],
      ),
      q(
        3,
        'El cliente ha aceptado el presupuesto del agente telefónico. Pregunta si ya puede desviar las llamadas. ¿Qué respondes?',
        3,
        [
          'Coordinemos configuración, pruebas y fecha de desvío con el equipo que atenderá las excepciones.',
          'Separa el acuerdo económico de la activación técnica. Un ensayo debe comprobar también cuándo y cómo interviene una persona.',
        ],
        [
          [
            'Cuando se refleje el pago, podéis comenzar la prueba con las llamadas de la tienda.',
            'El pago no demuestra que estén configurados los horarios, respuestas y traspasos.',
          ],
          [
            'Desviad un pequeño porcentaje de llamadas y preguntaremos mañana qué ha ocurrido.',
            'Una prueba con clientes necesita preparación. Comprueba primero el recorrido con ejemplos internos.',
          ],
          [
            'Basta con que nos confirméis el horario comercial para activar la recepción.',
            'Los horarios son un dato de configuración. También faltan las preguntas, límites y reglas de derivación.',
          ],
        ],
      ),
    ],
  },
  {
    title: 'CRM y relevo del equipo',
    skill: 'Seguimiento',
    description: 'Prepara una oportunidad que otro compañero pueda retomar mañana.',
    objective: '¿Podría continuar la conversación otra persona?',
    cues: ['Busca la ficha', 'Separa hechos y dudas', 'Asigna el siguiente paso', 'Comprueba el traspaso'],
    points: [
      'Para abrir el CRM interno, entra en Área cliente y elige Trabajadores. La academia tiene su propio acceso. Antes de crear una oportunidad, comprueba el negocio, la sede y el contacto para evitar duplicados.',
      'Registra lo que pide el cliente, quién decide y qué se ha aceptado. Distingue los hechos de tus hipótesis. Guarda lo imprescindible. Para las pruebas usa datos ficticios y mantén claves, documentos personales y credenciales fuera de las notas.',
      'Anota quién hará qué, cuándo, por qué canal y qué autorizó el contacto. Si cambia la cita, mueve el recordatorio y conserva el motivo. Si pide que cesen los contactos, registra la oposición y cancela las tareas de seguimiento del equipo.',
      'Antes de entregar, revisa qué acordó el cliente, qué fuente de datos hay que validar y cómo comprobaréis la recepción. Pide a un compañero que te diga qué haría mañana usando solo la ficha.',
    ],
    takeaway:
      'Marta enviará el martes por correo dos fichas ficticias y el nombre del CRM. Hemos quedado en llamarla el jueves a las diez con gerencia para revisar la comparación y el reparto por oficina. La conexión sigue por validar.',
    practice: [
      q(
        0,
        'Encuentras dos fichas de una inmobiliaria con el mismo teléfono central y oficinas distintas. ¿Cómo procedes?',
        0,
        [
          'Confirmo qué sede gestiona el encargo y quién lleva cada oportunidad antes de actualizar la ficha.',
          'Un teléfono compartido puede identificar varias sedes. Diferencia la cuenta, la oportunidad y la persona responsable para conservar el historial útil.',
        ],
        [
          [
            'Unifico ambas por teléfono y mantengo la nota con la fecha más reciente.',
            'La centralita puede dar servicio a dos operaciones. La fecha más reciente no permite distinguirlas.',
          ],
          [
            'Abro una tercera ficha del grupo para evitar modificar el trabajo del equipo.',
            'Una ficha nueva sin revisar las existentes puede crear más seguimientos paralelos.',
          ],
          [
            'Actualizo la primera que aparezca con una nota dirigida a las dos oficinas.',
            'Estarías asignando la tarea sin comprobar quién recibe las solicitudes de esa zona.',
          ],
        ],
      ),
      q(
        1,
        'Marta quiere ver cómo funcionaría el reparto por zonas. El proveedor aún no ha respondido. ¿Qué estado corresponde?',
        2,
        [
          'Necesidad en evaluación. Pendientes las reglas por zona y el acceso de prueba al sistema.',
          'Conoces el objetivo y las dos preguntas abiertas. El siguiente compañero sabe exactamente qué debe comprobar.',
        ],
        [
          [
            'Integración aprobada. Pendiente coordinar el calendario del proveedor.',
            'Solicitar una demostración no confirma la compra ni la viabilidad de la integración.',
          ],
          [
            'Prueba realizada. Pendiente activar las dos oficinas cuando llegue la información.',
            'Marta ha pedido ver la prueba. No consta que el equipo ya la haya hecho.',
          ],
          [
            'Oportunidad cerrada. La retomaremos al recibir la respuesta del proveedor.',
            'La dependencia sigue abierta. Conviene asignar una acción para revisar si el proveedor responde.',
          ],
        ],
      ),
      q(
        2,
        'La reunión con gerencia pasa del martes al jueves a las diez. El martes Marta enviará una muestra. ¿Cómo actualizas la agenda?',
        3,
        [
          'Mantengo la recepción de la muestra el martes y muevo la reunión al jueves a las diez.',
          'Se han separado dos compromisos. Conserva la nota del cambio y avisa a quien iba a conectarse el martes.',
        ],
        [
          [
            'Traslado todo al jueves para que la entrega de datos coincida con la reunión.',
            'Solo se ha reprogramado la reunión. El martes sigue siendo la fecha prevista para la muestra.',
          ],
          [
            'Dejo la reunión original y añado otra el jueves para mantener el historial.',
            'El historial se conserva en una nota. Dos recordatorios activos pueden provocar una llamada innecesaria.',
          ],
          [
            'Anoto el cambio en el resumen y dejo que quien organiza el jueves ajuste el aviso.',
            'Sin actualizar el recordatorio del martes el equipo podría actuar con la fecha anterior.',
          ],
        ],
      ),
      q(
        3,
        'Mañana se comprueba por primera vez el paso de una consulta de prueba al agente. ¿Qué registro será útil para el relevo?',
        1,
        [
          'Referencias y hora de prueba, oficina prevista, receptor real y responsable de comprobar diferencias.',
          'El compañero puede contrastar el resultado con lo esperado y repetir la prueba con datos ficticios.',
        ],
        [
          [
            'Captura de la pantalla de confirmación, fecha y versión del navegador utilizado.',
            'Eso prueba que el visitante vio la confirmación. Falta verificar la recepción de los datos.',
          ],
          [
            'Listado de oficinas, teléfono de cada agente y número de formularios enviados ese día.',
            'El volumen diario no permite seguir la consulta de ejemplo hasta la oficina correcta.',
          ],
          [
            'Nombre de la plantilla del formulario y fecha prevista para activar la integración.',
            'La versión y la fecha ayudan a situar la tarea. Falta saber qué se envió y quién lo recibió.',
          ],
        ],
      ),
    ],
  },
];
