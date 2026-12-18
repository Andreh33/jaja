import type { Project } from './projects';

export const concerns = ['Catálogo', 'Contacto', 'Reservas', 'Contenido', 'Gestión'] as const;
export type Concern = typeof concerns[number];
export type Story = {
  lead:string;
  question:string;
  choice:string;
  tryIt:string;
  focus:Concern[];
  request:string;
  hue:string;
  film?: 'montijo' | 'gallery' | 'bosque';
  demo?: 'motor' | 'vivienda' | 'moda';
};
export const stories:Record<string,Story>={
  'gonzalez-del-viejo':{
    lead:'¿Qué quieres arreglar?',
    question:'¿Y si sabes lo que quieres hacer, pero desconoces el nombre de la herramienta?',
    choice:'En Ferretería González del Viejo puedes empezar por la tarea. Las guías presentan los materiales y las herramientas que se usan en cada paso. Quien llega con una referencia la busca directamente. Los dos recorridos terminan en la ficha del producto, con entrega a domicilio o recogida en Montijo.',
    tryIt:'Busca «168936» en Productos. Abre la ficha del taladro y fíjate en cómo consultar los gastos de envío o elegir la recogida sin perder de vista el modelo.',
    focus:['Catálogo','Contacto','Contenido'],request:'una tienda que relacione guías prácticas, herramientas y recogida en el local',hue:'#92caff',
  },
  '05-maquinaria':{
    lead:'La referencia está en una pegatina.',
    question:'¿Cómo se encuentra un recambio cuando la máquina lleva años en el cobertizo?',
    choice:'En 05 Maquinaria la búsqueda admite el nombre de la máquina y la referencia de la pieza. Quien todavía está eligiendo puede filtrar el catálogo, comparar modelos y consultar la ficha técnica. Si quedan dudas, puede llevar esa misma referencia al taller de Montijo.',
    tryIt:'Busca «120 Mark II», abre la ficha de la motosierra y localiza la referencia. Compara su peso y la longitud de la espada con los de otro modelo.',
    focus:['Catálogo','Contacto','Contenido'],request:'un catálogo de máquinas y recambios con buscador por referencia y comparador',hue:'#bade67',film:'bosque',
  },
  'autos-rs-montijo':{
    lead:'¿Cuál de los dos te llevas?',
    question:'Cuando dos coches se parecen, ¿qué diferencia acaba pesando en la decisión?',
    choice:'En Autos RS puedes apartar un coche, seguir mirando otros y recuperar tus favoritos. La comparación reúne las características de los candidatos en la misma vista. Así puedes preparar preguntas concretas antes de acercarte a Montijo.',
    tryIt:'Filtra por marca, guarda un modelo y elige otro de la misma categoría. Abre el comparador y localiza la primera diferencia que te importe.',
    focus:['Catálogo','Contacto'], request:'un catálogo con favoritos, comparación y consultas por referencia',hue:'#ff9c6d',film:'montijo',demo:'motor',
  },
  'jdc-gallery':{
    lead:'De una prenda al probador.',
    question:'¿Cómo empieza una visita a la boutique cuando todavía estás en casa?',
    choice:'Formal y Casual son dos puertas de entrada. Primero se ve la caída de la ropa en movimiento. Al abrir la colección, el catálogo deja que manden las fotos, la talla y el color. Reservamos un espacio propio para enseñar el interior de la tienda y explicar cómo llegar.',
    tryIt:'Entra en una colección, busca una prenda con los filtros y sigue las indicaciones hasta la boutique de Montijo.',
    focus:['Catálogo','Contenido','Contacto'], request:'una colección editorial con filtros y una ruta clara hacia mi tienda física',hue:'#f2cdb1',film:'gallery',demo:'moda',
  },
  'quality-homes':{
    lead:'Elegir una casa, planta a planta.',
    question:'¿Qué necesita ver una familia antes de pedir una visita a una promoción?',
    choice:'El recorrido empieza por el edificio y termina en una vivienda concreta. Cada paso añade detalle, desde los espacios comunes hasta los planos y la disponibilidad. El equipo puede actualizar los contenidos y gestionar las consultas desde su CRM.',
    tryIt:'Abre una promoción y busca el plano de una vivienda. Comprueba qué información puedes consultar antes de hablar con el equipo.',
    focus:['Catálogo','Gestión','Contacto'],request:'un catálogo inmobiliario con disponibilidad y consultas conectadas al CRM',hue:'#75d5bc',demo:'vivienda',
  },
  'colegio-santo-tomas':{
    lead:'El colegio antes del primer día.',
    question:'¿Cómo conviven la familia que está eligiendo centro y la que necesita un documento para mañana?',
    choice:'Las etapas educativas ayudan a descubrir cómo se aprende en cada edad. Para el día a día, la agenda, las noticias y los documentos ofrecen accesos concretos. Las fotografías familiares se reservan para la galería privada.',
    tryIt:'Compara el recorrido para solicitar admisión con el de una familia que ya conoce el colegio y busca la agenda.',
    focus:['Contenido','Gestión'],request:'una web con información por etapas, agenda y un espacio privado',hue:'#9bcaa7',
  },
  'granja-orea':{
    lead:'La visita sigue en el campo.',
    question:'¿Qué utilidad tiene la web cuando el visitante ya ha llegado a la granja?',
    choice:'La fotografía y el vídeo presentan la experiencia antes del viaje. Una vez allí, los códigos QR convierten el móvil en guía del recorrido. Las consultas y las noticias se combinan con herramientas privadas para coordinar al equipo.',
    tryIt:'Busca una actividad escolar y después un campamento. Fíjate en las diferencias entre la información que se pide en cada caso.',
    focus:['Contenido','Reservas','Gestión'],request:'una experiencia de visita con códigos QR y una web instalable',hue:'#e1bc77',
  },
  'f5-arquitectos':{
    lead:'Espacio para mirar la obra.',
    question:'¿Cómo se consulta un archivo de arquitectura sin perder la escala de cada proyecto?',
    choice:'La clasificación facilita encontrar un tipo de obra. Al abrirla, el espacio lo ocupa la fotografía. Una estructura de ficha consistente permite pasar de una vivienda a otra y al estudio le queda un sistema para seguir ampliando el archivo.',
    tryIt:'Elige una categoría, entra en un proyecto y recorre su secuencia de fotografías antes de volver al índice.',
    focus:['Contenido','Gestión'],request:'un archivo visual por categorías que pueda editar mi equipo',hue:'#d4cebb',
  },
  'megias-frutas':{
    lead:'Producto fresco, consulta directa.',
    question:'¿Qué busca un profesional cuando necesita cambiar de proveedor de fruta?',
    choice:'Las fotografías identifican los productos. Los contenidos por sector explican para quién trabaja el mayorista y la información local sitúa la distribución. El contacto queda cerca para consultar condiciones concretas.',
    tryIt:'Explora el producto desde la perspectiva de un hostelero y busca cómo plantear una consulta de suministro.',
    focus:['Contacto','Contenido'],request:'una presentación de producto con contenido local para compradores profesionales',hue:'#f8a871',
  },
  zonasport:{
    lead:'Muchas marcas, una tienda.',
    question:'¿Cómo se encuentra una prenda cuando se empieza por el deporte, la edad o una marca conocida?',
    choice:'El catálogo abre varios recorridos para consultar el mismo surtido. La organización por familias de producto se combina con secciones de marca y outlet. Las guías aportan contexto a quien todavía está eligiendo.',
    tryIt:'Entra desde una categoría y busca después por una marca. Comprueba si encuentras la misma clase de producto por los dos caminos.',
    focus:['Catálogo','Gestión','Contenido'],request:'una tienda multimarca con categorías, colecciones y guías de compra',hue:'#a2c2ff',
  },
  panelex:{
    lead:'Del detalle técnico al presupuesto.',
    question:'¿Qué información necesita un profesional para distinguir una cubierta de una fachada?',
    choice:'Las fichas separan aplicaciones y especificaciones. Las guías explican los criterios de elección y devuelven al catálogo a quien ya sabe qué necesita. Ese recorrido facilita plantear una consulta de obra más precisa.',
    tryIt:'Abre una guía sobre panel sándwich y busca el producto que corresponde a su aplicación.',
    focus:['Catálogo','Contacto','Contenido'],request:'fichas técnicas y guías que conecten las búsquedas con el presupuesto',hue:'#85b5f7',
  },
  monopatinmonkey:{
    lead:'¿Comprar o pasar por el taller?',
    question:'¿Cómo atiende la misma web a quien quiere estrenar patinete y a quien quiere reparar el suyo?',
    choice:'El producto y el taller comparten identidad, con recorridos separados. Las fichas ayudan a elegir modelo. La sección de reparación explica el proceso para que el visitante pueda preparar su consulta de taller.',
    tryIt:'Busca un patinete eléctrico y después localiza la información que necesitarías si tuvieras que repararlo.',
    focus:['Catálogo','Reservas','Contacto'],request:'una tienda con catálogo y un recorrido propio para el taller',hue:'#f5ad7f',
  },
  'toldos-noa':{
    lead:'Pedir ayuda con el toldo.',
    question:'¿Qué diferencia hay entre una reparación urgente y un encargo a medida?',
    choice:'Cada motivo de contacto recibe su propia entrada. Hogar, negocios, reparaciones y encargos a medida ordenan las opciones. WhatsApp permite continuar la conversación con el tipo de trabajo ya identificado.',
    tryIt:'Entra como alguien que necesita reparar un toldo y observa qué información encuentras antes del contacto.',
    focus:['Contacto','Contenido'],request:'un recorrido por tipo de servicio para captar consultas por WhatsApp',hue:'#e4c881',
  },
  'autoescuela-agora':{
    lead:'Del primer permiso al examen.',
    question:'¿Qué cambia en la web una vez que el alumno ya se ha matriculado?',
    choice:'La web explica los permisos y las sedes antes de la inscripción. Después, Mi Ágora y el acceso a los tests acercan las herramientas de estudio al móvil con el que el alumno llega a clase.',
    tryIt:'Elige un permiso, busca una sede y localiza el acceso que utilizarías una vez matriculado.',
    focus:['Contacto','Gestión','Contenido'],request:'inscripción online y un área de formación para mis alumnos',hue:'#f0c464',
  },
  'precios-locos':{
    lead:'Una máquina de gancho en la tienda.',
    question:'¿Dónde encaja una sorpresa cuando alguien está eligiendo un electrodoméstico?',
    choice:'La máquina de gancho tiene su propio momento. Para las compras que se deciden con calma quedan el catálogo, las fichas y las guías para el hogar. El carrito permite reunir la selección antes de continuar.',
    tryIt:'Encuentra un electrodoméstico y revisa su ficha. Después busca la máquina de paquetes sorpresa.',
    focus:['Catálogo','Contenido','Contacto'],request:'una tienda con carrito y una experiencia de juego propia',hue:'#ffd45c',
  },
  'los-leones-nuptiae':{
    lead:'Dos firmas en una misma puerta.',
    question:'¿Cómo se presentan dos casas de moda sin diluir su identidad?',
    choice:'La primera elección ya forma parte del diseño. Cada firma tiene su tratamiento fotográfico y su recorrido por las colecciones. El acceso a las tiendas y la atención desde el móvil mantienen el vínculo con Mérida.',
    tryIt:'Entra por una de las marcas y vuelve para descubrir cómo cambia el ritmo de la segunda colección.',
    focus:['Catálogo','Contenido','Contacto'],request:'un acceso común a dos marcas con colecciones diferenciadas',hue:'#c7baa6',
  },
  'my-special-hair':{
    lead:'Orientación antes de elegir.',
    question:'¿Cómo se explica una medida difícil de tomar a distancia?',
    choice:'Una guía lleva la atención al punto exacto que hay que medir y el estudio 3D permite explorar la forma. El catálogo, los resultados y el asesoramiento personal ofrecen varios caminos según lo avanzada que esté la decisión.',
    tryIt:'Busca la guía de medidas y examina el estudio tridimensional antes de abrir el catálogo.',
    focus:['Catálogo','Gestión','Contacto'],request:'un catálogo con guía de medidas, visualización 3D y asesoramiento',hue:'#deb9bb',
  },
  'gigantes-street-food':{
    lead:'De la carta al primer bocado.',
    question:'¿Qué pasa entre ver una hamburguesa y decidir hacer un pedido?',
    choice:'Las categorías y la búsqueda acortan el recorrido por la carta. Los enlaces llevan el pedido a Qamarero. La ubicación y el teléfono siguen disponibles para quien prefiere acercarse al local de Ciudad Real.',
    tryIt:'Busca un ingrediente en la carta y localiza dónde seguiría el pedido. Puedes detenerte antes de salir de la web.',
    focus:['Catálogo','Contacto'],request:'una carta con buscador conectada a mi sistema de pedidos',hue:'#ff9562',
  },
};
export function projectMessage(project:Project){
  return 'Hola, Latech. He visto el proyecto de '+project.name+'. Me interesa '+stories[project.id].request+'. ¿Cómo lo plantearíais para mi negocio?';
}
export function casePath(project:Pick<Project,'id'>){return '/proyectos/'+project.id;}
