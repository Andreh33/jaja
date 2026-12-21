export const WORKSHOPS = [
  {
    heading: 'De una petición vaga a un objetivo compartido',
    dialogue: [
      ['Cliente', 'Queremos renovar la web porque parece antigua.'],
      [
        'Comercial',
        'Cuando alguien os visita desde el móvil, ¿qué necesita encontrar y qué debería hacer después?',
      ],
      ['Cliente', 'Las familias preguntan continuamente por las etapas y la admisión.'],
      [
        'Comercial',
        'Entonces revisemos cómo encuentran cada etapa y cómo consultan admisión. ¿Quién mantiene esa información y quién valida el proyecto?',
      ],
    ],
    tool: 'Ficha de diagnóstico',
    prompt: 'Cuéntale a la directora qué probarías con una familia y qué te falta saber.',
    summary:
      'Las familias necesitan encontrar su etapa y consultar los requisitos de admisión desde el móvil. Falta saber quién mantendrá la información y quién puede aprobar la propuesta.',
    criteria: [
      'He explicado qué necesita encontrar una familia desde el móvil.',
      'He preguntado quién mantiene los datos de admisión.',
      'He preguntado quién puede aprobar la propuesta.',
    ],
    checklist: [
      'Acción principal del visitante y ejemplo reciente del problema.',
      'Públicos distintos y qué información necesita cada uno.',
      'Herramientas actuales, contenidos disponibles y responsable de mantenerlos.',
      'Quién decide, criterios de elección y próxima conversación con fecha.',
    ],
    projectIds: ['colegio-santo-tomas', 'f5-arquitectos'],
    connection:
      'El colegio organiza información para familias. F5 presenta obras de arquitectura. Compáralos para explicar por qué una misma estructura no sirve a todos los negocios. Son referencias de funciones y presentación, sin atribuirles resultados comerciales.',
  },
  {
    heading: 'Una primera conversación que respeta el tiempo',
    dialogue: [
      [
        'Comercial',
        'Hola, te llamo de Latech. Nos has escrito por las solicitudes de presupuesto. ¿Te viene bien un minuto?',
      ],
      ['Cliente', 'Estoy con alguien. ¿Me puedes mandar algo?'],
      [
        'Comercial',
        '¿Te vendría mejor ver ejemplos del estudio o cómo se organiza una consulta? Así te envío algo relacionado con tu negocio.',
      ],
      ['Cliente', 'Lo de las consultas. Puedes escribir al correo del negocio.'],
      [
        'Comercial',
        'Te envío un resumen y lo revisas cuando puedas. Si te encaja, acordamos una conversación.',
      ],
    ],
    tool: 'Antes y después de una llamada solicitada',
    prompt: 'Tienes al cliente ocupado. Cierra la llamada respetando lo que te ha pedido.',
    summary:
      'Nos has pedido un resumen de cómo se organiza una consulta. Te lo enviaré al correo del negocio. Lo revisas cuando puedas y, si te encaja, acordamos una conversación.',
    criteria: [
      'He concretado que solo enviaré un resumen sobre las consultas.',
      'He confirmado que se enviará al correo del negocio.',
      'He dejado que el cliente decida si quiere volver a hablar.',
    ],
    checklist: [
      'La persona pidió la llamada. He comprobado su solicitud y que sigue vigente.',
      'He seguido el protocolo de identificación, finalidad, privacidad, oposición y grabación.',
      'He comprobado si podía hablar y he respetado que estaba ocupado.',
      'Solo enviaré el resumen solicitado por el canal acordado. Ante una oposición, la registraré y detendré el seguimiento.',
    ],
    projectIds: ['toldos-noa', 'panelex'],
    connection:
      'Toldos Noa diferencia líneas de servicio y orienta la consulta hacia presupuesto. En Panelex, fíjate en cómo cambia la consulta al incluir una referencia de catálogo. ¿Qué información necesitaría el equipo para responder sin pedir al cliente que vuelva a empezar?',
  },
  {
    heading: 'Explicar una propuesta por partidas',
    dialogue: [
      ['Cliente', '¿Todo lo que veo en vuestra web está incluido?'],
      [
        'Comercial',
        'Vamos a separar lo que necesitas ahora. La creación y el mantenimiento son partidas distintas. La tienda y otros servicios se valoran según el alcance.',
      ],
      ['Cliente', 'Solo necesito mostrar productos y recibir consultas.'],
      [
        'Comercial',
        'Definamos ese catálogo y cómo se actualiza. Si después quieres cobrar en la web, revisaremos productos, pagos y gestión antes de añadir la tienda.',
      ],
    ],
    tool: 'Lectura del presupuesto antes de enviarlo',
    prompt: 'Explica qué incluirías en la primera oferta y qué valorarías si quieren cobrar en la web.',
    summary:
      'Ahora os interesa que el cliente pueda consultar productos. Acordemos quién prepara las fichas y cómo se actualizan. Si más adelante queréis vender, valoraremos el pago y la gestión de pedidos.',
    criteria: [
      'He acotado la primera oferta a un catálogo con consultas.',
      'He preguntado quién prepara y actualiza las fichas.',
      'He separado el pago y la gestión de pedidos de la oferta inicial.',
    ],
    checklist: [
      'Trabajo inicial, cuotas, periodicidad y servicios de terceros desglosados.',
      'Extras confirmados separados de opciones todavía por decidir.',
      'Impuestos indicados según el presupuesto vigente.',
      'Alcance del mantenimiento y coste de renovar el dominio. Migración de correo y conexiones pendientes de valoración, si proceden.',
    ],
    projectIds: ['megias-frutas', 'precios-locos', '05-maquinaria'],
    connection:
      'Compara la consulta de producto en Frutas Megías y el paso por el carrito en Precios Locos. En 05 Maquinaria, busca la referencia de una pieza y piensa qué tendría que comprobar el taller antes de recomendarla.',
  },
  {
    heading: 'Mostrar una tarea y escuchar la objeción',
    dialogue: [
      [
        'Comercial',
        'Imagina que buscas un modelo concreto desde el móvil. Vamos a encontrar su ficha y revisar qué harías después.',
      ],
      ['Cliente', 'Me gusta, pero otra propuesta cuesta menos.'],
      [
        'Comercial',
        '¿Comparamos las dos ofertas? Miremos quién prepara el catálogo y si se puede comprar. ¿Qué cuota mensual tiene cada una? ¿Cómo se organiza el arranque?',
      ],
      ['Cliente', 'No sé si en la otra cargan los productos.'],
      [
        'Comercial',
        'Dejemos ese punto por confirmar y aclaremos también volumen y origen de datos antes de comparar el total.',
      ],
    ],
    tool: 'Preparación de una demo de diez minutos',
    prompt: 'Te dicen que la otra oferta es más barata. Explica qué compararías antes de hablar del precio.',
    summary:
      'Nos falta saber si la otra oferta cubre la carga de productos. Revisemos cuántos son, dónde están las fichas y quién las preparará. Con ese dato podremos comparar el arranque y las cuotas.',
    criteria: [
      'He identificado que falta comprobar si la otra oferta cubre la carga de productos.',
      'He pedido la cantidad de fichas, el origen y quién las prepara.',
      'He distinguido el trabajo inicial de las cuotas.',
    ],
    checklist: [
      'Una tarea principal acordada en el diagnóstico.',
      'Datos de ejemplo identificados como simulación.',
      'Dos o tres pasos visibles, también en móvil.',
      'Preguntar qué falta, registrar objeciones y verificar cualquier función nueva.',
    ],
    projectIds: ['autos-rs-montijo', 'quality-homes', 'jdc-gallery'],
    connection:
      'Fíjate en los filtros de JDC Gallery y en la comparación de coches de Autos RS Montijo. En Quality Homes, busca los planos y la disponibilidad. Si una inmobiliaria quisiera comparar dos pisos, ¿qué habría que construir y cómo se actualizarían las fichas?',
  },
  {
    heading: 'Cerrar el acuerdo y coordinar el arranque',
    dialogue: [
      ['Cliente', 'Aceptamos. ¿Podéis publicarla el viernes?'],
      [
        'Comercial',
        'Gracias, queda registrada la aceptación. Antes de fijar la fecha, repasaremos las fotos, los accesos y el trabajo aprobado con el equipo.',
      ],
      ['Cliente', 'Las fotografías todavía están pendientes.'],
      [
        'Comercial',
        '¿Quién nos va a enviar las fotos? Si sabemos cuándo llegan, podremos revisar el calendario con el equipo.',
      ],
    ],
    tool: 'Acta de traspaso a ejecución',
    prompt: 'Responde a la petición de publicar el viernes sin comprometer una fecha que depende de las fotos.',
    summary:
      'Habéis aceptado la propuesta y queréis publicar el viernes. Nos faltan las fotografías. En cuanto sepamos quién las envía y cuándo llegan, revisaremos el calendario con el equipo y os confirmaremos una fecha.',
    criteria: [
      'He distinguido la propuesta aceptada de la fecha solicitada.',
      'He preguntado quién envía las fotos y cuándo llegarán.',
      'He explicado que falta validar el calendario con el equipo.',
    ],
    checklist: [
      'Versión aprobada, alcance, exclusiones, pago inicial, cuotas e impuestos. Baja y entrega de archivos por escrito.',
      'Objetivo y recorrido acordados. Cada cambio requiere revisar precio, fechas y aceptación de la nueva versión.',
      'Contacto que decide y contacto que entrega materiales.',
      'Pendientes con responsable, calendario por validar y canal para accesos técnicos.',
    ],
    projectIds: ['monopatinmonkey', 'granja-orea', 'autoescuela-agora'],
    connection:
      'En Monopatín Monkey, averigua qué variantes necesitarían fotos propias. En Ágora separa la inscripción del área de alumnos. En Granja Orea distingue lo que ve un visitante de las herramientas del equipo. ¿Cuál de esos trabajos debería figurar por separado en la oferta?',
  },
  {
    heading: 'De la llamada a un registro que se puede continuar',
    dialogue: [
      [
        'Comercial',
        '¿Lo he entendido bien? Queréis separar consultas por servicio y la gerencia revisa el presupuesto.',
      ],
      ['Cliente', 'Sí. Escribidme el martes y lo vemos con ella.'],
      [
        'Nota CRM',
        'Gerencia evalúa organizar las consultas por servicio. Falta definir el formulario. Alba enviará un resumen el martes y preguntará cuándo pueden revisarlo.',
      ],
      [
        'Nota CRM',
        'La propuesta queda en evaluación. Seguimos pendientes de aceptación y fecha de publicación.',
      ],
    ],
    tool: 'Plantilla de nota comercial',
    prompt: 'Deja un mensaje para que Alba sepa qué hacer el martes y qué debe confirmar antes.',
    summary:
      'Gerencia está valorando separar las consultas por servicio. El martes Alba enviará un resumen por el canal que confirme el cliente. Falta acordar la revisión y definir el formulario. La propuesta sigue en evaluación.',
    criteria: [
      'He explicado qué valora gerencia y qué sigue pendiente.',
      'He asignado a Alba el envío del resumen el martes.',
      'He dejado pendiente confirmar el canal y la fecha de revisión.',
    ],
    checklist: [
      'Necesidad expresada por la persona que contactó.',
      'Participantes en la decisión y criterios conocidos.',
      'Preguntas abiertas y responsable de resolverlas.',
      'Alba debe confirmar por qué canal enviar el resumen del martes. Fecha de revisión y aprobación aún pendientes.',
    ],
    projectIds: ['quality-homes'],
    connection:
      'Quality Homes es un ejemplo de consultas conectadas a un CRM propio. La inmobiliaria de Marta es un caso ficticio distinto. Antes de plantear una conexión, pregunta qué herramienta utiliza el negocio y qué debe recibir cada oficina.',
  },
];
