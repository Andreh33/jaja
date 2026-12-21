import type { CaseKey } from './routing';
import { projects } from '../projects';
import { casePath, stories } from '../project-stories';

type Cue = [CaseKey, string, string, string];
/** Sales prompts, never client testimonials or measured business results. */
const examples: Record<string, Cue> = {
  'colegio-santo-tomas': [
    'web',
    'colegio academia escuela formación admisión',
    '¿Qué documento os piden por teléfono aunque esté publicado?',
    'Pide a alguien que encuentre los requisitos de su etapa sin ayuda.',
  ],
  'granja-orea': [
    'web',
    'colegios niños reserva excursión campamento turismo rural',
    '¿Qué datos pide el monitor a un colegio y cuáles a una familia?',
    'Prueba si los dos grupos encuentran su actividad y saben qué enviar.',
  ],
  'f5-arquitectos': [
    'web',
    'arquitecto reforma construcción interiorismo obra portfolio',
    '¿Qué obra enseñarías a quien te pide una reforma como esta?',
    'Comprueba si se puede pasar de una foto de obra a una consulta que mencione esa referencia.',
  ],
  'quality-homes': [
    'web',
    'piso casa inmobiliaria promoción plano vivienda construcción',
    'Si te escriben por un piso, ¿cómo sabes a qué plano se refieren?',
    'Haz que otra persona encuentre un plano y te diga qué vivienda pediría visitar.',
  ],
  'megias-frutas': [
    'ops',
    'alimentación reparto fruta verdura proveedor restaurante mayorista',
    '¿Qué tienes que confirmar antes de dar precio de suministro a un restaurante?',
    'Toma un encargo ficticio y señala qué datos necesita el equipo de reparto.',
  ],
  zonasport: [
    'shop',
    'moda calzado tallas deportivas ecommerce tienda online',
    '¿Cuándo pregunta el cliente por una talla que ya no te queda?',
    'Sigue un producto desde una marca y desde su categoría. Averigua quién confirma la disponibilidad.',
  ],
  panelex: [
    'ops',
    'obra instalador construcción material industria fabricación chapa fábrica',
    '¿Dónde se pierde la medida correcta entre el presupuesto y el taller?',
    'Relaciona la aplicación del producto con la ficha. Para ensayar el cambio de medidas abre la orden ficticia.',
  ],
  monopatinmonkey: [
    'shop',
    'movilidad venta patinetes arreglo reparación taller repuesto',
    '¿Cómo sabéis si la persona quiere comprar o traer algo a reparar?',
    'Prueba las dos entradas y comprueba si el taller recibiría la referencia necesaria.',
  ],
  'toldos-noa': [
    'web',
    'toldo reparación instalador avería presupuesto hogar medidas',
    '¿Qué tendrías que ver antes de decidir si compensa desplazarse?',
    'Averigua si el visitante identifica dónde pedir una reparación y qué pregunta faltaría.',
  ],
  'autoescuela-agora': [
    'web',
    'carné carnet autoescuela conducir coche matrícula clases academia',
    '¿Qué necesita una persona nueva y qué necesita quien ya ha empezado?',
    'Pide a dos personas que elijan sede. Una busca un permiso y la otra el acceso de alumnos.',
  ],
  'precios-locos': [
    'shop',
    'electrodomésticos hogar grandes superficies venta maquinaria',
    '¿Qué producto te obliga a explicar más cosas antes de venderlo?',
    'Compara la información necesaria para un electrodoméstico con la de una compra por impulso.',
  ],
  'los-leones-nuptiae': [
    'web',
    'sastrería novios bodas hombre moda ropa diseño marca',
    'Cuando alguien viene a probarse un traje, ¿ya sabe qué colección le interesa?',
    'Pide que encuentre el estilo de una ceremonia y vuelva a la otra colección sin perderse.',
  ],
  'my-special-hair': [
    'web',
    'salón pelo peluquería capilar asesoría estética medidas',
    '¿Qué indicación sueles tener que explicar dos veces antes de una cita?',
    'Localiza qué hay que medir y cómo se pide asesoramiento. Evita usar fotos o datos de terceros.',
  ],
  'gigantes-street-food': [
    'tpv',
    'bar carta restaurante pedido comida hamburguesa hostelería cocina caja',
    'Cuando alguien pide desde el móvil, ¿dónde vuelve a teclearlo el equipo?',
    'Identifica dónde se pasa al sistema de pedidos y detente antes de comprar. Comprueba por separado la compatibilidad con la caja.',
  ],
  'autos-rs-montijo': [
    'web',
    'coche concesionario automóvil vehículos ocasión motor compraventa coches',
    'Cuando alguien pide precio de «el gris», ¿qué tendrías que recibir para saber cuál es?',
    'Elige dos coches, compara un dato y comprueba cómo identificas el que quieres consultar.',
  ],
  'jdc-gallery': [
    'tpv',
    'boutique moda ropa talla caja stock inventario tienda',
    '¿Quién confirma la última talla cuando preguntan en tienda y por internet a la vez?',
    'Localiza una prenda y el camino hasta la boutique. Para enseñar el conflicto de stock usa la simulación.',
  ],
  '05-maquinaria': [
    'ops',
    'maquinaria taller motosierra repuesto jardín ferretería agrícola agricultura recambio',
    '¿Qué hace tu técnico cuando solo le traen el número de la pieza?',
    'Busca una referencia y asegúrate de poder repetirla en voz alta. El traspaso al taller se ensaya aparte.',
  ],
  'gonzalez-del-viejo': [
    'shop',
    'ferretería herramienta recogida comercio tienda online envío bricolaje',
    'Si alguien quiere recoger un pedido, ¿cuándo sabe que puede pasar a buscarlo?',
    'Abre la ficha por referencia. Comprueba qué sabe antes de elegir envío o recogida.',
  ],
};
export function samples() {
  return projects.flatMap((project) => {
    const story = stories[project.id];
    if (!story) return [];
    const [service, terms, question, check] = examples[project.id] ?? [
      'web',
      project.sector,
      story.question,
      story.tryIt,
    ];
    return [
      {
        id: project.id,
        name: project.name,
        sector: project.sector,
        image: project.image,
        href: casePath(project),
        task: story.tryIt,
        service,
        terms,
        question,
        check,
      },
    ];
  });
}
export type Sample = ReturnType<typeof samples>[number];
