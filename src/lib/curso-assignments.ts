export type ChoiceField = {
  label: string;
  answers: [string, string, string];
  correct: 0 | 1 | 2;
  feedback: [string, string, string];
};
export type Scenario = {
  label: string;
  message: string;
  fields: ChoiceField[];
  recap: string;
};

export const FIRST_BRIEF: Scenario[] = [
  {
    label: 'Colegio',
    message:
      'Otra familia ha llamado para saber si sigue abierto el plazo de infantil. Desde el móvil, la fecha de admisión parece la misma para todas las etapas.',
    fields: [
      {
        label: 'Quién entra',
        answers: [
          'La dirección del centro',
          'Una familia que busca infantil',
          'Una familia que ya está matriculada',
        ],
        correct: 1,
        feedback: [
          'Dirección valida la inversión. La visita que debes resolver corresponde a quien llama.',
          'Bien. Acotas público y etapa.',
          'La consulta llega antes de la matrícula.',
        ],
      },
      {
        label: 'Qué quiere hacer',
        answers: [
          'Encontrar la fecha de admisión de infantil',
          'Consultar el calendario de excursiones',
          'Ver las fotos del último curso',
        ],
        correct: 0,
        feedback: [
          'La tarea incluye el dato concreto y la etapa.',
          'El calendario de actividades corresponde a otro momento del curso.',
          'Una galería familiar necesita permisos propios. En esta llamada se pregunta por una fecha.',
        ],
      },
      {
        label: 'Cómo lo compruebas',
        answers: [
          'Comparo las visitas a la portada',
          'Recuento las fotos de cada etapa',
          'Observo si encuentra el plazo en el móvil',
        ],
        correct: 2,
        feedback: [
          'Las visitas miden cuántas personas llegan. Falta observar la tarea.',
          'El número de recursos no indica si una familia localiza el dato.',
          'La familia puede mostrar el resultado y secretaría comprobar la fecha.',
        ],
      },
    ],
    recap:
      'Una familia que busca infantil debe localizar el plazo correcto desde el móvil. Secretaría podrá validar la fecha que ha encontrado.',
  },
  {
    label: 'Arquitectura',
    message:
      'Alguien que quiere reformar su casa nos escribe por una obra del archivo. Cada semana tenemos que llamar para averiguar cuál ha visto.',
    fields: [
      {
        label: 'Quién entra',
        answers: [
          'La persona que actualiza el archivo',
          'Una empresa instaladora de la obra',
          'Un propietario que busca una reforma',
        ],
        correct: 2,
        feedback: [
          'Esa persona mantiene las fichas. El recorrido empieza fuera del estudio.',
          'La llamada aún se refiere a una idea de reforma. No se ha elegido quién la ejecuta.',
          'El perfil permite elegir una referencia de obra similar a su casa.',
        ],
      },
      {
        label: 'Qué quiere hacer',
        answers: [
          'Solicitar el plano privado del inmueble',
          'Pedir una cita indicando la obra elegida',
          'Añadir una reforma a la colección',
        ],
        correct: 1,
        feedback: [
          'La pregunta se refiere a una cita. Compartir planos privados requeriría una revisión aparte.',
          'La solicitud incorpora el dato que evita empezar de cero.',
          'Publicar en la colección es una tarea interna del estudio.',
        ],
      },
      {
        label: 'Cómo lo compruebas',
        answers: [
          'Recepción ve el título de la obra en la petición',
          'Aumentan las vistas del archivo de obras',
          'Se publica cada mes una galería nueva',
        ],
        correct: 0,
        feedback: [
          'La prueba conecta la elección del visitante con la información que recibe el estudio.',
          'Las visitas al archivo pueden crecer aunque las consultas sigan llegando sin referencia.',
          'Publicar nuevas obras amplía la colección. Falta comprobar la recepción de la solicitud.',
        ],
      },
    ],
    recap:
      'Un propietario podrá pedir una cita desde la reforma elegida. Recepción comprobará que la solicitud incluye la referencia de esa obra.',
  },
];

export const FOLLOW_UP: Scenario = {
  label: 'Instalaciones',
  message:
    'El martes mándame dos ejemplos al correo del negocio. Los revisaré con gerencia y, si nos encaja, os escribo yo.',
  fields: [
    {
      label: 'Qué mensaje envías el martes',
      answers: [
        'Aquí tienes los dos ejemplos y una invitación para la reunión del viernes.',
        'Te paso dos ejemplos de solicitud por servicio y zona. Si os sirven, puedes responderme aquí.',
        'Como elegisteis nuestra propuesta, te envío las instrucciones para el arranque.',
      ],
      correct: 1,
      feedback: [
        'El correo estaba acordado. La reunión del viernes sigue sin confirmación.',
        'El mensaje cumple lo solicitado y deja la iniciativa en el cliente.',
        'Pedir ejemplos no confirma la aceptación de una propuesta.',
      ],
    },
    {
      label: 'Qué dejas escrito en la ficha una vez enviado',
      answers: [
        'Enviado por correo el martes. El contacto consultará a gerencia y tendrá la iniciativa.',
        'Interés confirmado. Llamar a gerencia el viernes para cerrar las condiciones.',
        'El negocio ha pedido que no volvamos a contactar por ningún canal.',
      ],
      correct: 0,
      feedback: [
        'Cierra la tarea de envío y deja constancia de quién decidirá si continúa.',
        'Gerencia revisará el correo internamente. Falta autorización para esa llamada de cierre.',
        'La persona se ha reservado el siguiente paso. No ha pedido cortar todo contacto.',
      ],
    },
  ],
  recap:
    'El martes queda registrado el envío de ambos ejemplos. El aviso se cierra y se espera a que el contacto retome la conversación.',
};
