import type { Selection, DecisionReview } from './curso-tables';
export type Scene = {
  id: string;
  title: string;
  client: string;
  task: string;
  options: { text: string; oi: number }[];
};
type Mark = { text: string; points: number; explanation: string; critical?: boolean };
type Option = Mark & { previous?: Partial<Mark> };
type Decision = Omit<Scene, 'options'> & { options: Option[] };
export const MIN_PRACTICAL = 8;
export const PRACTICAL_RUBRIC = 2;
export type PracticalTicket = { caseId: string; rubric?: number };

/** Scores and coaching stay on the server. Persist the review as a snapshot. */
export const DECISIONS: Decision[] = [
  {
    id: 'listen',
    title: 'Diagnóstico',
    client:
      'Hola, soy Marta, de Horizonte Inmuebles. He visto el comparador de Autos RS y quiero algo así para mis pisos. Esta semana tenemos 18 anuncios nuevos. ¿Lo tenéis para el viernes?',
    task: 'Elige tu primera respuesta por WhatsApp.',
    options: [
      {
        text: 'Hola, Marta. ¿Qué harán al comparar, cuántos pisos hay y de dónde sale la disponibilidad?',
        points: 2,
        explanation:
          'Distingues anuncios nuevos de inventario total y preguntas por el origen de la información y la tarea del comprador.',
      },
      {
        text: 'Hola, Marta. ¿Qué campos quieres comparar y qué fotos tienes preparadas de esos 18 pisos?',
        points: 1,
        explanation:
          'Aclaras parte de la interfaz. Quedan sin comprobar el volumen total, la actualización y el objetivo de la comparación.',
      },
      {
        text: 'Hola, Marta. Con 18 fichas podemos publicar el viernes. Si me pasas fotos y precios, reservamos hoy la fecha.',
        points: 0,
        critical: true,
        explanation:
          'Has confirmado el lanzamiento suponiendo que 18 novedades son todo el catálogo. Primero hay que verificar volumen, datos y capacidad del equipo.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Demostración',
    client:
      'En realidad gestionamos 600 viviendas desde dos oficinas. Todo está en nuestro CRM. Quiero que comparen dos pisos y que al agente le lleguen las referencias.',
    task: 'Prepara una escena de demostración para la reunión.',
    options: [
      {
        text: 'Enseño planos y disponibilidad de Quality Homes. Pido a Marta que describa el paso siguiente para su equipo.',
        points: 1,
        explanation:
          'La referencia es útil. Falta practicar la selección de dos pisos y comprobar qué recibe el agente.',
      },
      {
        text: 'Recorro el comparador de coches completo y dejo para otra reunión la adaptación a los pisos y la ficha del agente.',
        previous: {
          text: 'Uso el comparador de coches como si fuera el producto inmobiliario terminado y dejo la ficha del agente para después.',
          explanation:
            'La comparación sirve como referencia. Es importante diferenciar el trabajo publicado y la adaptación que se propone.',
        },
        points: 0,
        explanation:
          'El ejemplo de coches puede abrir la reunión. Marta necesita probar la comparación de dos pisos y comprobar qué recibe el agente.',
      },
      {
        text: 'Comparo dos pisos ficticios por superficie y exterior. Simulo las dos referencias en la ficha del agente.',
        points: 2,
        explanation:
          'La escena conecta la acción del comprador con la necesidad del negocio sin simular que existe una conexión real.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Alcance e integración',
    client:
      'El sistema debe elegir oficina por zona, retirar pisos reservados y actualizar cada cambio sin que lo repitamos a mano. ¿Eso entra en la web?',
    task: 'Marca el alcance que entregarías al equipo técnico.',
    options: [
      {
        text: 'Revisar fichas ficticias, permisos del CRM, estados, reparto por zona, excepciones y frecuencia de actualización.',
        previous: { text: 'Revisar muestra ficticia con estados, acceso al CRM, reparto por zona, excepciones y frecuencia de actualización.' },
        points: 2,
        explanation:
          'El equipo puede comprobar acceso, consistencia de las referencias y qué ocurre si la oficina o el estado no está disponible.',
      },
      {
        text: 'Incluyo sincronización y reparto por zonas en el arranque. La ficha de agente que mostramos recoge los datos del CRM.',
        points: 0,
        critical: true,
        explanation:
          'Un prototipo no acredita acceso al sistema del cliente. Has comprometido una integración sin revisión.',
      },
      {
        text: 'Pedir el nombre del CRM y un listado de fichas de muestra para preparar el diseño de las dos oficinas.',
        points: 1,
        explanation:
          'Es un punto de partida. Para valorar el trabajo faltan permisos, frecuencia, excepciones y lógica de asignación.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Negociación y fecha',
    client:
      'El viernes tengo reunión con mi socio. El otro proveedor es más barato. Necesito enseñarle algo y saber cuánto se paga cada mes.',
    task: 'Propón el siguiente paso sin comprometer una entrega sin validar.',
    options: [
      {
        text: 'Te mando una cifra para toda la web y el viernes publicamos el catálogo completo si das el visto bueno hoy.',
        points: 0,
        critical: true,
        explanation:
          'La fecha se ha comprometido sin revisar la conexión y una cifra global oculta qué parte es recurrente.',
      },
      {
        text: 'Consulto si cabe una demo el viernes. Separo inicio, cuotas e IVA y dejo la integración por valorar.',
        points: 2,
        explanation:
          'Distingues reunión y lanzamiento. El desglose permite comparar la misma cobertura con la otra propuesta.',
      },
      {
        text: 'Te mando una estimación con el trabajo inicial y las cuotas. Dejo el calendario abierto hasta que revisemos los datos.',
        points: 1,
        explanation:
          'Evitas prometer el lanzamiento. Falta ofrecer un siguiente paso para la reunión del viernes y precisar impuestos y límites.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Relevo en el CRM',
    client:
      'Entendido. El martes os envío una muestra y el nombre del proveedor. El jueves a las diez podéis llamarme para decidir qué ve mi socio. Él aprueba el presupuesto.',
    task: 'Te releva tu compañera Ana. Elige la nota que le permitirá continuar.',
    options: [
      {
        text: 'Marta quiere comparar dos pisos de un catálogo de 600 y repartir consultas entre dos oficinas. Llamarla el jueves a las diez para concretar la demostración.',
        previous: {
          text: 'Marta valora comparar 600 viviendas y repartir las consultas entre dos oficinas. Pendiente del CRM. Llamar el jueves a las diez para concretar demostración.',
          explanation:
            'Recoges objetivo y cita. Añade volumen, socio que decide, responsable, entrega del martes y alcance pendiente de revisión.',
        },
        points: 1,
        explanation:
          'Constan la comparación, el volumen y la cita. Faltan la persona responsable, la muestra del martes, quién aprueba y qué queda por validar.',
      },
      {
        text: 'Aprobado comparador de 600 viviendas y sincronización. Pasar a desarrollo. Publicación prevista para el viernes tras la reunión.',
        points: 0,
        critical: true,
        explanation:
          'No hay aceptación ni calendario validado. Esta nota convertiría una negociación en una orden de ejecución falsa.',
      },
      {
        text: 'Comparar dos pisos de 600. Ana revisa muestra y proveedor el martes. Jueves 10 h, llamar a Marta para definir demo. Decide el socio. CRM y reparto por validar.',
        previous: { text: 'Marta valora comparar pisos. Ana revisa la muestra del martes. Jueves a las 10, definir demo para el socio. Reparto por validar.' },
        points: 2,
        explanation:
          'La nota recoge el objetivo, los límites del acuerdo, el responsable, la dependencia y la próxima llamada confirmada.',
      },
    ],
  },
];
const ATELIER: Decision[] = [
  {
    id: 'listen',
    title: 'Diagnóstico',
    client:
      'Hola, soy Irene, de Estudio Lino. Me ha gustado el catálogo de JDC Gallery. Lanzamos doce prendas en la feria del sábado y quiero que se vean ya. ¿Podemos hacer lo mismo?',
    task: 'Antes de preparar la demo, ¿qué le preguntarías?',
    options: [
      {
        text: '¿Qué fotos y tallas tienes de las doce novedades? ¿Prefieres una página por prenda o una colección?',
        points: 1,
        explanation:
          'Identificas parte del contenido. Falta averiguar si el visitante compra o pide una prueba y qué representa esa primera colección.',
      },
      {
        text: '¿Quieren elegir o pagar en la web? ¿Cuántas prendas hay y cómo actualizas la talla disponible?',
        points: 2,
        explanation:
          'La acción final, el volumen y la actualización de variantes determinan el alcance del catálogo.',
      },
      {
        text: 'Podemos publicar las doce antes de la feria y activar el pago con las fotos que ya tienes. Envíamelas hoy.',
        points: 0,
        critical: true,
        explanation:
          'Has dado por hecha la venta online y confirmado un plazo sin consultar materiales, variantes ni capacidad del equipo.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Demostración',
    client:
      'Por ahora solo quiero que elijan dos prendas y se las prueben aquí. Hay 90 referencias. Las tallas cambian a diario y mi compañera organiza las pruebas por la mañana o la tarde.',
    task: '¿Qué recorrido enseñarías a Irene?',
    options: [
      {
        text: 'Simulo dos prendas con su talla y turno. Muestro qué recibe la tienda antes de confirmar.',
        previous: {
          text: 'Elijo dos prendas, talla y turno. Simulo lo que vería la tienda antes de confirmar la prueba.',
          explanation:
            'La demo enseña al comprador y al equipo de tienda el mismo recorrido. Sigue pendiente confirmar las prendas y la cita.',
        },
        points: 2,
        explanation:
          'El comparador de moda muestra una talla fija por prenda. Para enseñar un cambio de talla usa el ejemplo de tienda online. La boutique confirmaría la disponibilidad y la cita.',
      },
      {
        text: 'Comparo imágenes y filtros de JDC Gallery y enseño cómo encontrar una prenda de una talla concreta.',
        points: 1,
        explanation:
          'La referencia es pertinente, aunque falta enseñar cómo la tienda recibe la selección y la franja.',
      },
      {
        text: 'Organizo la demo alrededor del carrito, el pago de una señal y el envío a domicilio para adelantar la segunda fase.',
        points: 0,
        explanation:
          'La tienda ha priorizado la prueba presencial. El pago y el envío todavía no forman parte del recorrido.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Inventario y excepciones',
    client:
      'Las existencias están en el programa de caja. Si alguien compra la última talla en tienda, quiero que desaparezca de la web. ¿Eso se conecta directamente?',
    task: '¿Qué llevarías a la revisión técnica?',
    options: [
      {
        text: 'Pediría el nombre del programa y una muestra ficticia con las columnas de fotos, tallas y existencias.',
        previous: { text: 'Pediría el nombre del programa y una exportación de las 90 referencias con fotos, tallas y existencias.' },
        points: 1,
        explanation:
          'La muestra sirve para estudiar variantes. Aún hay que comprobar acceso, actualizaciones y qué ocurre entre la petición y la reserva real.',
      },
      {
        text: 'Confirmaría la conexión inmediata porque la caja ya conserva las existencias y la web solo necesita mostrarlas.',
        points: 0,
        critical: true,
        explanation: 'La disponibilidad de un dato en caja no asegura un acceso automático desde la web.',
      },
      {
        text: 'Reviso códigos por talla, permisos, frecuencia de cambios y qué pasa al vender la última unidad.',
        previous: { text: 'Pido códigos por talla, acceso y frecuencia de cambios. Acordaría qué hacer al agotarse una talla.' },
        points: 2,
        explanation:
          'La propuesta cubre la identificación exacta, el ritmo de actualización y una alternativa si se vende la última unidad.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Presupuesto y fecha',
    client:
      'Me han ofrecido una tienda completa por menos de lo que esperaba. Mi socia va a la feria y quiere enseñar el proyecto en el móvil. ¿Qué pagaríamos cada mes?',
    task: 'Elige una propuesta que ayude a comparar ambas ofertas.',
    options: [
      {
        text: 'Cotizo una tienda completa con pago y envío para igualar la otra oferta. Dejo el programa de caja como tema para otra reunión.',
        points: 1,
        explanation:
          'Has separado una dependencia, pero el presupuesto debe partir de la prueba presencial y diferenciar lo inicial, las cuotas y las opciones.',
      },
      {
        text: 'Consulto si cabe una demo móvil de cita. Desgloso creación, cuotas e IVA. La conexión queda por estimar.',
        points: 2,
        explanation:
          'Irene puede comparar partidas equivalentes y sabe que enseñar una prueba en la feria es distinto de lanzar el catálogo.',
      },
      {
        text: 'Si aceptáis hoy, el sábado estará operativo con las 90 referencias y el inventario de caja incluido en la cuota.',
        points: 0,
        critical: true,
        explanation:
          'Has comprometido una integración y una puesta en marcha sin verificar con el equipo técnico.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Relevo en el CRM',
    client:
      'El lunes os envío una muestra y el nombre del programa. La socia que aprueba el gasto puede ver la demo el miércoles a las cinco. La feria sigue siendo el sábado.',
    task: '¿Qué nota dejarías para que Víctor continúe?',
    options: [
      {
        text: '90 referencias. Víctor revisa la muestra el lunes y confirma la demo de cita con la socia el miércoles a las 17. Caja pendiente.',
        points: 2,
        explanation:
          'El relevo conserva la dimensión real, el responsable, la dependencia y la reunión. La feria sigue siendo un objetivo.',
      },
      {
        text: 'Irene quiere una demo para la feria. Son 90 productos y quiere enlazar su caja. El miércoles se verá la prueba de selección de prendas.',
        points: 1,
        explanation:
          'La necesidad aparece, pero faltan la persona responsable, el dato del lunes, la hora y quién aprueba el gasto.',
      },
      {
        text: 'Aceptada la tienda completa de 90 productos. La socia valida el pago el miércoles a las cinco y el sábado sale la integración con la caja.',
        points: 0,
        critical: true,
        explanation:
          'Se ha registrado una aceptación inexistente y se ha dado por segura la integración de inventario.',
      },
    ],
  },
];
const MOTOR: Decision[] = [
  {
    id: 'listen',
    title: 'Diagnóstico',
    client:
      'Soy Daniel, de Motor Río. Vendo coches en dos campas. Me piden más contactos y me gusta la web de Autos RS Montijo. Tenemos ocho coches nuevos para el fin de semana. ¿Me haces algo rápido?',
    task: '¿Cómo concretarías la petición inicial?',
    options: [
      {
        text: 'Si me mandas esas ocho fichas hoy, te confirmo que estarán publicadas el viernes y que llegarán más contactos.',
        points: 0,
        critical: true,
        explanation:
          'Has comprometido una fecha y un resultado sin saber el volumen ni dónde se pierden las consultas.',
      },
      {
        text: '¿Qué falta en las consultas de hoy, cuántos coches tenéis en total y quién actualiza las fichas y la ubicación?',
        points: 2,
        explanation:
          'Separar el número de consultas de su calidad ayuda a saber si el problema está en captar, presentar o gestionar los contactos.',
      },
      {
        text: '¿Qué coches salen este fin de semana y qué datos quieres destacar en portada para cada uno?',
        points: 1,
        explanation:
          'La portada y los destacados son útiles después de conocer la necesidad, el volumen total y cómo se actualiza.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Demostración',
    client:
      'Son 75 coches. Cuando nos escriben dicen «el gris», pero tenemos cinco grises. Quiero saber qué dos modelos probarían, qué día prefieren y en qué campa están los coches.',
    task: '¿Cómo enseñarías que dos referencias ayudan a atender la petición?',
    options: [
      {
        text: 'Enseño a filtrar coches grises por precio y a distinguir los modelos por kilometraje y equipamiento.',
        points: 1,
        explanation:
          'El filtrado ayuda al visitante. Falta comprobar que la consulta conserva la pareja y llega al equipo adecuado.',
      },
      {
        text: 'Abro la portada del concesionario y enseño todo el catálogo antes de comentar por teléfono qué coches interesan.',
        points: 0,
        explanation:
          'La presentación mantiene el mismo problema. El vendedor sigue necesitando averiguar cuáles eran los dos coches.',
      },
      {
        text: 'Simulo dos referencias, día solicitado y campa en la ficha. Falta validar la asignación.',
        previous: { text: 'Simulo dos referencias y preferencia en la ficha del vendedor. Falta adaptar día y campa.' },
        points: 2,
        explanation:
          'Has demostrado la trazabilidad del contacto y reconocido qué detalles necesitan una adaptación para las dos campas.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Disponibilidad y ubicación',
    client:
      'Pasamos vehículos de una campa a otra. El programa de gestión marca traslados y reservas. ¿Puede el contacto llegar siempre a la persona de la campa correcta?',
    task: '¿Qué deberías validar antes de confirmar esta función?',
    options: [
      {
        text: 'Revisar el programa, los códigos y los estados. Probar traslados y dos coches en campas distintas.',
        points: 2,
        explanation:
          'La regla de asignación necesita contemplar cambios y selecciones que afectan a ambas campas.',
      },
      {
        text: 'Pedir una muestra con referencias, modelos y ubicaciones ficticias para preparar las dos secciones del catálogo.',
        previous: { text: 'Pedir un listado de matrículas, modelos y ubicaciones para preparar las dos secciones del catálogo.' },
        points: 1,
        explanation:
          'Una muestra ficticia ayuda a diseñar. Sigue sin definir cada cuánto cambia la ubicación ni cómo se resuelven dos campas distintas.',
      },
      {
        text: 'Sí, la misma conexión que enseña el comparador se encargará de asignar automáticamente cada prueba a una campa.',
        points: 0,
        critical: true,
        explanation:
          'La demo no prueba una conexión con el programa de Motor Río ni una regla de distribución ya validada.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Plan de lanzamiento',
    client:
      'Mi socio compara una cuota con todo incluido y otra propuesta con pago de entrada. Quiere tener clara la diferencia antes de una campaña del viernes.',
    task: 'Elige cómo organizarías la comparación.',
    options: [
      {
        text: 'Comparo el alcance, arranque, cuotas, IVA y pendientes del periodo. Verifico qué demo cabe antes de la campaña.',
        points: 2,
        explanation:
          'La reunión requiere comparar el alcance durante el mismo periodo y diferenciar una muestra de la puesta en marcha.',
      },
      {
        text: 'Reviso las cuotas y el precio inicial de ambas opciones para que pueda decidir cuánto quiere desembolsar.',
        points: 1,
        explanation:
          'El desglose económico es un comienzo. Aún falta contrastar cobertura, impuestos, integración y el objetivo de la campaña.',
      },
      {
        text: 'Propongo llegar el viernes con el inventario sincronizado si firma ahora y cierro después las condiciones del mantenimiento.',
        points: 0,
        critical: true,
        explanation:
          'Has prometido una entrega sin estimar la integración y propuesto cerrar sin precisar las condiciones recurrentes.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Relevo en el CRM',
    client:
      'El martes os pasamos un ejemplo de los traslados. El jueves a las doce, llamada con el socio para revisar las dos opciones. Él tiene la última palabra.',
    task: '¿Qué dejas apuntado para tu compañera Paula?',
    options: [
      {
        text: 'El socio aprueba el catálogo de 75 modelos en dos campas. La publicación y el reparto automático quedan fijados para el viernes de la campaña.',
        points: 0,
        critical: true,
        explanation:
          'El socio todavía tiene que revisar las propuestas. Tampoco se ha confirmado la campaña como fecha técnica de lanzamiento.',
      },
      {
        text: 'Pruebas en dos campas. Paula revisa traslados el martes. Jueves 12 h, comparar con el socio. Reparto y fechas pendientes.',
        points: 2,
        explanation:
          'Has identificado la tarea comercial y el relevo. La decisión y la fecha técnica continúan abiertas.',
      },
      {
        text: 'Interés en un catálogo similar a Autos RS. Hablar con el socio el jueves a las doce sobre mantenimiento y la campaña de sus campas.',
        points: 1,
        explanation:
          'La llamada está clara. Falta lo que debe revisar Paula el martes y la condición técnica que separa ambas propuestas.',
      },
    ],
  },
];
const GARDEN: Decision[] = [
  {
    id: 'listen',
    title: 'Primera consulta',
    client:
      'Soy Lucía. La gente pide recambios por foto y a veces se lleva una pieza que no le vale. He visto el buscador de 05 Maquinaria. ¿Podemos abrir algo parecido esta semana?',
    task: '¿Qué ejemplo pides a Lucía para entender el problema de los recambios?',
    options: [
      {
        text: '¿Tienes las fotos de las piezas que más se venden y los títulos que usarías en tienda?',
        points: 1,
        explanation:
          'Las imágenes y títulos ayudan a presentar el catálogo. Falta entender de dónde sale la confusión al elegir una pieza.',
      },
      {
        text: 'Con un buscador por foto podemos eliminar las devoluciones. ¿Cuándo me pasas las imágenes?',
        points: 0,
        explanation:
          'La foto puede servir de apoyo. Prometer la desaparición de las devoluciones ignora el estado de los datos y la variedad de modelos.',
        critical: true,
      },
      {
        text: '¿En el último cambio, qué datos faltaron para distinguir la pieza y quién los verificó?',
        points: 2,
        explanation:
          'Un cambio reciente permite localizar el dato que resuelve la duda y quién puede validarlo.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Referencia y modelo',
    client:
      'Hay dos versiones de la misma máquina y las tapas parecen iguales. En el taller comprobamos el modelo y el código de pieza. De momento solo quiero recibir consultas.',
    task: '¿Qué parte de la experiencia de una tienda de maquinaria enseñas?',
    options: [
      {
        text: 'Busco un modelo, abro sus especificaciones y enseño dónde aparece la opción de comprar la pieza.',
        points: 1,
        explanation:
          'Enseñas una referencia pertinente. El equipo quiere ver cómo llegarían el modelo y el código antes de vender.',
      },
      {
        text: 'Con un modelo ficticio simulo la consulta con su código y qué comprobaría el taller al recibirla.',
        points: 2,
        explanation:
          'La demostración termina en la comprobación humana, que es el paso solicitado. La compatibilidad real sigue pendiente de validar.',
      },
      {
        text: 'Busco la fotografía más parecida, añado la pieza al carrito y completo una compra con recogida.',
        points: 0,
        explanation:
          'Ese recorrido conserva precisamente la causa de la confusión y añade un cierre de compra fuera del encargo.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Comprobación de piezas',
    client:
      'El proveedor nos pasa 1.800 referencias. En la hoja hay códigos repetidos y algunas máquinas llevan una serie distinta a partir de 2024. ¿Qué hacemos con eso?',
    task: '¿Qué preparas antes de estimar el trabajo con el archivo del proveedor?',
    options: [
      {
        text: 'Muestra ficticia con duplicados y años, reglas de compatibilidad y responsable de excepciones.',
        previous: { text: 'Una muestra con duplicados y años, reglas de compatibilidad y responsable de revisar excepciones.' },
        points: 2,
        explanation:
          'El equipo puede identificar qué distingue a dos códigos iguales y qué casos requieren la verificación del taller.',
      },
      {
        text: 'Una importación directa que conserve la fila más reciente de cada código. Confirmo la entrega esta semana.',
        points: 0,
        explanation:
          'Una referencia repetida puede pertenecer a otra serie. Has comprometido el plazo sin validar el criterio de selección.',
        critical: true,
      },
      {
        text: 'Un recuento por marca, número de imágenes disponibles y una plantilla de la ficha para cada familia.',
        points: 1,
        explanation:
          'El volumen y las fotos sirven para planificar la carga. Queda abierta la regla que distingue dos versiones.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Comparación de ofertas',
    client:
      'Otro proveedor me cobra solo una cuota y habla de «catálogo incluido». Mi hermano decide la inversión. El viernes revisamos las dos ofertas.',
    task: '¿Qué desglosas para que los dos puedan decidir el viernes?',
    options: [
      {
        text: 'La creación de las páginas y el mantenimiento mensual. Acordaría después quién corrige las referencias.',
        points: 1,
        explanation:
          'Ya separas inicio y recurrencia. Aún no sabrán si comparan la misma carga y la misma revisión de compatibilidad.',
      },
      {
        text: 'Inicio, cuotas e IVA del periodo. Compararía carga, verificación y actualizaciones de cada catálogo.',
        points: 2,
        explanation:
          'El precio se interpreta con las mismas tareas y el mismo periodo. Pide confirmar lo que cubre la otra cuota.',
      },
      {
        text: 'Las dos cuotas frente a frente. Para que las cifras encajen, incluyo las sucesivas revisiones del proveedor.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'Esa carga futura tiene un coste por estimar y continuarían faltando las condiciones relativas a la creación inicial.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Relevo con el taller',
    client:
      'El martes mi hermano traerá un ejemplo de los dos códigos iguales. El jueves a las doce me podéis enseñar una prueba en el taller. Queda pendiente su aprobación.',
    task: '¿Qué nota le dejas a Alba para que prepare la reunión?',
    options: [
      {
        text: 'Consulta por modelo y código. Alba revisa duplicados el martes y prepara la prueba del jueves a las 12. Decide el hermano.',
        points: 2,
        explanation:
          'La ficha separa comprobación, reunión y decisión. Alba puede preparar una prueba ficticia antes de valorar el resto del catálogo.',
      },
      {
        text: 'Presentación de piezas el jueves a las doce. Hay códigos repetidos en la hoja. Recordar que el viernes revisan las propuestas.',
        points: 1,
        explanation:
          'El contexto es correcto. Falta asignar la revisión de la muestra del martes y señalar quién decide el gasto.',
      },
      {
        text: 'Proyecto aceptado. Alba revisa el catálogo el martes, prepara la apertura del jueves y el viernes confirma la primera cuota.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'Se ha acordado un ensayo. La decisión económica sigue abierta y tampoco se ha fijado una publicación.',
      },
    ],
  },
];
const SCHOOL: Decision[] = [
  {
    id: 'listen',
    title: 'Familias y secretaría',
    client:
      'Hola, soy Pilar, la directora. Queremos una web como la del Colegio Santo Tomás. Entre las admisiones y las fotos de fin de curso nos llaman todos los días. ¿Qué nos recomendáis?',
    task: '¿Con qué pregunta separas las dos necesidades del colegio?',
    options: [
      {
        text: '¿Qué buscaba la última familia y qué parte debería ver cualquier visitante al entrar?',
        points: 2,
        explanation:
          'Identificas la tarea que causa llamadas y qué información necesita un acceso diferenciado.',
      },
      {
        text: '¿Cuántas fotografías tenéis y qué secciones queréis destacar en la nueva portada?',
        points: 1,
        explanation:
          'El volumen y la portada ayudan a preparar la propuesta visual. Todavía no sabes qué contenido debe ver cada visitante.',
      },
      {
        text: '¿Podéis entregarme las dos carpetas para montar una galería y un tablón de admisión con el mismo acceso?',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'Dar por válido el mismo acceso para ambos cometidos puede exponer material de familias. Trabaja con una muestra ficticia y revisa destinatarios.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Dos recorridos',
    client:
      'Cualquier persona debe encontrar plazos y requisitos de infantil. Las imágenes de una clase las debería ver únicamente su grupo. ¿Cómo enseñaríais esa diferencia al consejo?',
    task: '¿Qué enseñas en la presentación a familias y al consejo?',
    options: [
      {
        text: 'Abro infantil y localizo requisitos. Después enseño la portada de una galería con imágenes de ejemplo.',
        points: 1,
        explanation:
          'Se ve la separación de tareas, pero faltaría comprobar que una familia de otro grupo no accede al material.',
      },
      {
        text: 'Recorro un álbum accesible por enlace y propongo ocultarlo del menú para que cada grupo use su propia dirección.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'Ocultar una opción del menú no impide que otra persona abra la misma dirección. La demostración necesita probar los permisos.',
      },
      {
        text: 'Abro admisión sin identificarme. Con cuentas ficticias simulo el acceso al grupo propio y la denegación al otro.',
        points: 2,
        explanation:
          'La prueba incluye tanto una acción permitida como el límite de acceso de otro grupo, usando únicamente recursos simulados.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Cambio de grupo',
    client:
      'En septiembre cambian alumnos y tutores. La secretaría ya tiene un programa con las clases. ¿Se puede usar para que cada persona vea lo suyo?',
    task: '¿Qué dato pedirías para valorar la gestión de permisos?',
    options: [
      {
        text: 'Nombres de los cursos y cantidad de personas por aula para preparar una sección de acceso general.',
        points: 1,
        explanation:
          'El recuento acota volumen. Falta entender la relación entre grupo, tutor y cuenta, y cómo cambia al renovarse el curso.',
      },
      {
        text: 'Una muestra inventada de grupos y roles, cambios de curso, bajas y qué admite el programa actual.',
        points: 2,
        explanation:
          'Una muestra con datos ficticios permite probar altas, cambios y retiradas de permisos antes de valorar una integración.',
      },
      {
        text: 'Una exportación de las listas actuales. Os confirmo que la sincronización quedará incluida con la web.',
        points: 0,
        explanation:
          'El programa puede no admitir cambios automáticos. Has confirmado una función técnica antes de comprobar accesos, reglas y frecuencia.',
        critical: true,
      },
    ],
  },
  {
    id: 'plan',
    title: 'Jornada de puertas abiertas',
    client:
      'El lunes es la jornada de puertas abiertas y secretaría necesita que se encuentren los plazos desde el móvil. El consejo vota el proyecto de galería el mes que viene.',
    task: '¿Qué compromiso es útil para la jornada sin anticipar la votación?',
    options: [
      {
        text: 'Pido el calendario validado y consulto una primera entrega de admisión. La galería se valora aparte.',
        points: 2,
        explanation:
          'Identificas el contenido imprescindible, la dependencia y la viabilidad por revisar. El consejo conserva una segunda decisión independiente.',
      },
      {
        text: 'Preparo la galería para el lunes y mantengo la información de admisión en la segunda entrega.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'La prioridad inmediata es el calendario de admisión. La galería depende de una decisión posterior del consejo.',
      },
      {
        text: 'Envío una propuesta conjunta con dos apartados y dejo para el mes que viene la revisión de ambas fechas.',
        points: 1,
        explanation:
          'Ordenas la propuesta, pero dejar las dos fechas abiertas sin consultar qué cabe antes del lunes pierde la oportunidad de ayudar a las familias.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Nota para el equipo',
    client:
      'Secretaría enviará las fechas el martes. El jueves a las cuatro tengo diez minutos para probar el recorrido de infantil. De la galería veremos una propuesta el próximo mes.',
    task: '¿Cómo puede Hugo coordinar las dos tareas?',
    options: [
      {
        text: 'Hugo revisa requisitos el martes y prepara admisión y galería para publicar antes de las puertas abiertas del lunes.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'Se ha acordado una prueba de admisión. El consejo aún tiene pendiente la propuesta de galería y falta validar el calendario de publicación.',
      },
      {
        text: 'Hugo revisa plazos el martes y prueba infantil con Pilar el jueves a las 16. Galería pendiente de votación el próximo mes.',
        points: 2,
        explanation:
          'Conservas el compromiso de prueba, el contenido pendiente y el límite de la segunda fase.',
      },
      {
        text: 'Hugo prepara una revisión del colegio el jueves y recuerda al consejo que todavía tiene que confirmar la galería.',
        points: 1,
        explanation:
          'El relevo necesita identificar la entrega de secretaría y la hora acordada para el recorrido de infantil.',
      },
    ],
  },
];
const INSTALLS: Decision[] = [
  {
    id: 'listen',
    title: 'Solicitudes incompletas',
    client:
      'Soy Raúl. La semana pasada entraron 50 consultas de instalación. Hemos llamado dos veces a casi todos y estamos desbordados. Me gusta cómo se presentan los servicios de Toldos Noa.',
    task: '¿Qué necesitas saber antes de preparar la primera solución?',
    options: [
      {
        text: '¿Preferís que cambie el número de atención de cada servicio o que todas las llamadas entren por centralita?',
        points: 0,
        explanation:
          'La causa de las segundas llamadas podría ser un dato ausente. Asignar líneas presupone el diagnóstico.',
      },
      {
        text: 'En la última consulta, ¿qué faltaba para responder de una vez y quién tuvo que volver a llamar?',
        points: 2,
        explanation:
          'Seguir un ejemplo permite distinguir información ausente, cobertura y reparto interno antes de elegir una solución.',
      },
      {
        text: '¿Cuántas personas contestan el teléfono y en qué días se concentra el trabajo del equipo?',
        points: 1,
        explanation:
          'Los horarios ayudan a estimar el efecto. Aún hay que identificar la razón concreta por la que vuelven a llamar.',
      },
    ],
  },
  {
    id: 'show',
    title: 'Pedir las medidas',
    client:
      'En 20 consultas faltaba la localidad. Hay clientes que todavía no saben el ancho del toldo. Queremos distinguir terraza y ventana y que el equipo pueda orientarles.',
    task: '¿Qué prueba preparas en el móvil para las personas que aún no tienen medidas?',
    options: [
      {
        text: 'Simulo terraza, localidad y «necesito ayuda para medir». Reviso la ficha de prueba del instalador.',
        previous: { text: 'Elijo terraza, indico la localidad y marco «necesito ayuda para medir». Compruebo la solicitud que llega al instalador.' },
        points: 2,
        explanation:
          'Distingues los datos necesarios para repartir la consulta de los que se pueden averiguar después. El equipo conserva el contexto.',
      },
      {
        text: 'Elijo ventana, añado una foto y exijo el ancho y la altura exactos para llevar al instalador una ficha completa.',
        points: 0,
        explanation:
          'Una ficha completa parece útil, pero obligar a conocer ambos valores excluye a quienes piden ayuda precisamente para medir.',
      },
      {
        text: 'Muestro las dos líneas de servicio y cómo llegar al formulario general desde la página de terrazas.',
        points: 1,
        explanation:
          'El visitante reconoce el servicio. Falta demostrar cómo se conserva la localidad y qué recibe el equipo si faltan medidas.',
      },
    ],
  },
  {
    id: 'scope',
    title: 'Reparto entre instaladores',
    client:
      'Tenemos tres equipos. Dos pisan la misma zona en verano. ¿Podemos hacer que las solicitudes vayan siempre al equipo adecuado según localidad y fechas?',
    task: '¿Qué hay que aclarar con la persona que asigna las visitas?',
    options: [
      {
        text: 'El mapa de localidades del verano pasado y dónde quiere recibir cada instalador los avisos.',
        points: 1,
        explanation:
          'El mapa es útil como punto de partida. Hay que concretar qué pasa cuando se solapan equipos, cambian turnos o falta una zona.',
      },
      {
        text: 'Los correos de cada equipo. Con eso confirmo que el reparto automático está incluido para el verano.',
        points: 0,
        explanation:
          'Has comprometido una automatización antes de definir reglas de prioridad, excepciones y actualizaciones.',
        critical: true,
      },
      {
        text: 'Cobertura por fecha, prioridad si coinciden, salida si falta localidad y quién mantiene los cambios.',
        points: 2,
        explanation:
          'Son reglas que pueden probarse con ejemplos. Falta aún plantear una cifra y fecha con el equipo técnico.',
      },
    ],
  },
  {
    id: 'plan',
    title: 'Datos de la semana',
    client:
      'Gerencia quiere saber si, con estos datos, podemos prometer un ahorro del 40 % en llamadas y cuánto costaría mantenerlo.',
    task: '¿Cómo explicas las cifras y los costes a gerencia?',
    options: [
      {
        text: 'Con veinte casos de cincuenta os garantizo un ahorro del 40 % en llamadas. Os preparo una cuota única por ese resultado.',
        points: 0,
        critical: true,
        previous: {
          text: 'Veinte de cincuenta permiten prever el 40 % de ahorro. Sobre esa cifra presentaré una cuota única del servicio.',
          explanation:
            'Estás confundiendo la parte de las consultas sin localidad con el tiempo total de llamadas. Tampoco has validado el coste de reparto.',
          critical: false,
        },
        explanation:
          'El 40 % mide consultas sin localidad. Para saber si bajan las segundas llamadas hay que contarlas antes y después del piloto. El coste del reparto sigue abierto.',
      },
      {
        text: 'El 40 % carecía de localidad. Propongo medir rellamadas y separar arranque, cuotas e IVA del reparto por estimar.',
        points: 2,
        explanation:
          'Calculas la proporción correcta, eliges una prueba medible y dejas a la vista las partidas que todavía hay que valorar.',
      },
      {
        text: 'Probaría el formulario otra semana y compararía cuántas consultas llegan sin localidad en ambos periodos.',
        points: 1,
        explanation:
          'Comparar las semanas es un buen inicio. Además de solicitudes incompletas hay que medir llamadas y responder a la pregunta económica.',
      },
    ],
  },
  {
    id: 'handoff',
    title: 'Entrega a coordinación',
    client:
      'El miércoles os pasa Carmen el mapa de cobertura. Ese viernes a las nueve puedo recibir una videollamada con gerencia para revisar la propuesta. Queremos probarlo en dos pueblos.',
    task: '¿Qué nota dejarías para que Sonia prepare el piloto?',
    options: [
      {
        text: 'Interés en mejorar el formulario. Sonia tiene que llamar el viernes a las nueve y explicar qué puede cambiar la cuota mensual.',
        points: 1,
        explanation:
          'El día es correcto. Faltan la muestra del miércoles y las dos localidades del piloto, que son claves para acotar el trabajo.',
      },
      {
        text: 'Despliegue en tres equipos. Sonia revisa las zonas el miércoles y el viernes gerencia confirma el ahorro del 40 % de llamadas.',
        points: 0,
        critical: true,
        previous: { critical: false },
        explanation:
          'El piloto afecta a dos localidades. Gerencia va a revisar la propuesta y el ahorro es una hipótesis pendiente de medir.',
      },
      {
        text: 'Prueba en dos pueblos. Sonia revisa el mapa de Carmen el miércoles. Viernes 9 h, vídeo con gerencia. Reparto por valorar.',
        points: 2,
        explanation:
          'La nota conserva el alcance del ensayo, la dependencia, el canal, la hora y una decisión técnica que permanece abierta.',
      },
    ],
  },
];
export const CASEBOOK = [
  {
    id: 'homes',
    name: 'Marta',
    business: 'Horizonte Inmuebles',
    project: 'quality-homes',
    decisions: DECISIONS,
  },
  { id: 'atelier', name: 'Irene', business: 'Estudio Lino', project: 'jdc-gallery', decisions: ATELIER },
  { id: 'motor', name: 'Daniel', business: 'Motor Río', project: 'autos-rs-montijo', decisions: MOTOR },
  { id: 'garden', name: 'Lucía', business: 'Campo Norte', project: '05-maquinaria', decisions: GARDEN },
  {
    id: 'school',
    name: 'Pilar',
    business: 'Colegio Alameda',
    project: 'colegio-santo-tomas',
    decisions: SCHOOL,
  },
  { id: 'installs', name: 'Raúl', business: 'Sombra Sur', project: 'toldos-noa', decisions: INSTALLS },
];

// Issued before rubric 2, the signed ticket has no rubric field. A resumed
// paper must display and grade the same options it originally issued.
const originalCases = CASEBOOK.map((record) => ({
  ...record,
  decisions: record.decisions.map((decision) => ({
    ...decision,
    options: decision.options.map(({ previous, ...option }) => ({ ...option, ...previous })),
  })),
}));

export function practicalCase(source: PracticalTicket | string = 'homes') {
  const { caseId, rubric } =
    typeof source === 'string' ? { caseId: source, rubric: PRACTICAL_RUBRIC } : source;
  if (rubric !== undefined && rubric !== PRACTICAL_RUBRIC) return undefined;
  return (rubric === undefined ? originalCases : CASEBOOK).find((c) => c.id === caseId);
}

export function gradePractical(answers: Selection, source: PracticalTicket | string = 'homes') {
  const record = practicalCase(source);
  if (!record || Object.keys(answers).length !== record.decisions.length) return null;
  const review: DecisionReview[] = [];
  for (const d of record.decisions) {
    const i = answers[d.id];
    const option = d.options[i];
    if (!Number.isInteger(i) || !option) return null;
    review.push({
      caseId: record.id,
      title: d.title,
      client: d.client,
      choice: option.text,
      suggested: d.options.find((x) => x.points === 2)!.text,
      points: option.points,
      explanation: option.explanation,
      critical: !!option.critical,
    });
  }
  const total = review.reduce((sum, r) => sum + r.points, 0);
  return { total, passed: total >= MIN_PRACTICAL && !review.some((r) => r.critical), review };
}
