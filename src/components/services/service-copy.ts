export type ServiceKey = 'web' | 'shop';
type Offer = {
  title: string;
  description: string;
  name: string;
  path: string;
  type: 'web' | 'tienda';
  area: 'diseno-web' | 'tienda-online';
  places: string[];
  heading: [string, string];
  lead: string;
  contact: string;
  message: string;
  question: string;
  methods: [string, string][];
  projects: [string, string][];
  faq: { q: string; a: string }[];
};

export const services: Record<ServiceKey, Offer> = {
  web: {
    title: 'Diseño web profesional para empresas y negocios · Latech',
    description:
      'Diseñamos páginas web a medida con SEO local, catálogo y contacto por WhatsApp. Prueba una ficha de vehículo y descubre cómo planteamos tu proyecto.',
    name: 'Diseño web',
    path: '/tienda/web',
    type: 'web',
    area: 'diseno-web',
    places: [
      'badajoz',
      'montijo',
      'ciudad-real',
      'madrid',
      'barcelona',
      'valencia',
      'sevilla',
      'malaga',
      'bilbao',
      'zaragoza',
    ],
    heading: ['Diseño web', 'a medida.'],
    lead: 'Una visita a tu web puede acabar en una pregunta concreta. Elige un coche y mira cómo recibes la consulta con el modelo y el horario que interesan al cliente.',
    contact:
      'Cuéntanos qué suele preguntar un cliente antes de decidirse. Si ya tienes una web, incluye el enlace para que podamos verla.',
    message:
      'Hola, Latech. Me interesa una web a medida. ¿Podemos hablar de mi negocio y de cómo conseguir más consultas?',
    question: '¿Qué debería poder hacer tu cliente?',
    methods: [
      [
        'Antes de diseñar',
        'Elegimos contigo un servicio y una pregunta frecuente. Si instalas toldos y te piden precios, por ejemplo, el primer boceto puede enseñar tipos de lona y pedir al cliente una foto del balcón.',
      ],
      [
        'La primera pantalla',
        'Preparamos los textos, la fotografía y el movimiento alrededor de esa decisión. Pruebas la página en tu móvil y recorres el camino completo hasta el mensaje, la llamada o la reserva.',
      ],
      [
        'Cuando te buscan',
        'Organizamos los servicios y las zonas en las que trabajas. Revisamos títulos, enlaces internos, velocidad, mapas del sitio y qué páginas pueden leer los buscadores.',
      ],
      [
        'Después de publicar',
        'Acordamos quién actualiza la web y cómo medir las solicitudes. Si hay clics en WhatsApp, comprobamos contigo cuáles terminan en consultas útiles y qué información falta.',
      ],
    ],
    projects: [
      [
        'autos-rs-montijo',
        'Explorar los coches, guardar favoritos y comparar modelos antes de ir al concesionario.',
      ],
      [
        'granja-orea',
        'Elegir un campamento en casa y, una vez allí, usar los códigos QR de la granja como guía.',
      ],
      [
        'autoescuela-agora',
        'Localizar la autoescuela y consultar el permiso que te interesa desde el móvil.',
      ],
    ],
    faq: [
      {
        q: '¿Cuánto cuesta una página web?',
        a: 'Depende del número de páginas, de los contenidos disponibles y de las funciones que necesites. Puedes preparar una estimación con la calculadora y revisar después con nosotros las partidas de diseño, desarrollo y mantenimiento.',
      },
      {
        q: '¿Puedo conservar mi dominio y las visitas que ya tengo?',
        a: 'Podemos mantener tu dominio. Antes de cambiar la web revisamos qué direcciones reciben visitas y preparamos redirecciones cuando hace falta. Tras publicar, controlamos errores y cambios de tráfico. Las posiciones en buscadores pueden variar.',
      },
      {
        q: '¿Cuánto tiempo lleva el proyecto?',
        a: 'Al revisar los textos, las fotos, los idiomas y las integraciones te damos un calendario. Incluye una fecha para ver la primera propuesta y tiempo para revisar el resultado en el móvil.',
      },
      {
        q: '¿Podré cambiar fotos y textos?',
        a: 'Sí. Podemos preparar un editor para tu equipo o encargarnos de los cambios acordados en el mantenimiento. Si después quieres una sección nueva, te damos un presupuesto antes de desarrollarla.',
      },
      {
        q: '¿Y si quiero cambiar de alojamiento?',
        a: 'Podemos transferirte el código y ayudarte a mover el dominio. Antes del traslado revisamos juntos qué servicios externos, licencias y cuentas hay que mantener.',
      },
    ],
  },
  shop: {
    title: 'Creación de tiendas online a medida con SEO · Latech',
    description:
      'Creamos tiendas online con filtros, variantes, pagos y envíos. Prueba desde el móvil cómo elegir una talla y preparar un pedido con recogida en tienda.',
    name: 'Tiendas online',
    path: '/tienda/online',
    type: 'tienda',
    area: 'tienda-online',
    places: ['badajoz', 'madrid', 'barcelona', 'valencia', 'sevilla', 'malaga', 'murcia', 'vigo'],
    heading: ['Tu tienda', 'online.'],
    lead: 'Un cliente quiere saber si queda su talla y si podrá recogerla al salir del trabajo. Prueba el pedido de ejemplo y mira qué información llega a la tienda.',
    contact:
      'Cuéntanos qué vendes, cuántas referencias manejas y cómo organizas los envíos o la recogida. Si tienes catálogo, puedes incluir el enlace.',
    message:
      'Hola, Latech. Me gustaría crear una tienda online y revisar cómo organizar el catálogo, los pagos y la entrega.',
    question: '¿Qué vas a vender?',
    methods: [
      [
        'Encontrar el producto',
        'Organizamos el catálogo según cómo pide la gente los artículos en tu tienda. Una referencia sirve para localizar un recambio. Para un abrigo, puede importar más la talla que la marca.',
      ],
      [
        'Elegir sin dudas',
        'Diseñamos la ficha con fotos, guía de medidas, variantes y stock por opción. Dejamos visibles la entrega y los cambios antes de pedir los datos del cliente.',
      ],
      [
        'Completar el pedido',
        'Acordamos las formas de pago, los destinos y las reglas de transporte. Probamos el recorrido con pedidos de prueba, incluido qué pasa al cancelar un pago o agotarse una talla.',
      ],
      [
        'Preparar la entrega',
        'Definimos cómo te llega el aviso, qué ve la persona que prepara el paquete y cómo se actualiza el inventario. Si ya trabajas con un programa de gestión, revisamos cómo conectarlo.',
      ],
    ],
    projects: [
      ['05-maquinaria', 'Buscar un recambio por referencia y comparar prestaciones de distintas máquinas.'],
      [
        'jdc-gallery',
        'Filtrar la colección por talla, color y tipo de prenda antes de visitar la boutique.',
      ],
      [
        'gonzalez-del-viejo',
        'Pasar de una guía de bricolaje a las herramientas que pide la tarea y elegir cómo recibirlas.',
      ],
    ],
    faq: [
      {
        q: '¿Cuánto cuesta montar una tienda online?',
        a: 'El presupuesto cambia según el catálogo, las variantes, el transporte y la conexión con tu sistema de stock. Separamos la puesta en marcha, el mantenimiento y los costes de terceros para que puedas calcularlos por separado.',
      },
      {
        q: '¿Puedo seguir vendiendo en mi local o en un marketplace?',
        a: 'Sí. Lo importante es decidir qué inventario manda. Revisamos cómo actualizar cada canal cuando una persona compra la última unidad en la tienda física.',
      },
      {
        q: '¿Qué métodos de pago se pueden integrar?',
        a: 'Podemos conectar Stripe u otra pasarela y estudiar opciones como tarjeta, Bizum o transferencia. Confirmamos con tu proveedor qué métodos admite tu cuenta y qué condiciones tiene cada uno.',
      },
      {
        q: '¿Se puede importar un catálogo existente?',
        a: 'Sí. Empezamos con una muestra que tenga referencias, variantes, precios, fotos y existencias. Revisamos las fichas contigo antes de importar el resto de los productos.',
      },
      {
        q: '¿Admite suscripciones y pedidos recurrentes?',
        a: 'Podemos incluirlos en el alcance. Definimos las renovaciones, la cancelación, la gestión de pagos fallidos y los avisos que recibirá cada cliente.',
      },
    ],
  },
};
