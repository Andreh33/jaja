export const collections = {
  motor: {
    title: 'Automoción', channel: '11', project: 'autos-rs-montijo', credit: 'Autos RS Montijo', film: 'montijo',
    compare: 'Comparar coches', action: 'Probar los dos', ask: 'comparar vehículos y pedir una prueba con las referencias elegidas',
    labels: ['Uso', 'Cambio', 'Kilómetros'],
    items: [
      ['T-Roc', 't-roc', 'RS-41', 'Ciudad', 'Manual', '42.000'],
      ['Kuga', 'ford-kuga', 'RS-86', 'Familiar', 'Automático', '31.000'],
      ['Countryman', 'mini-countryman', 'RS-03', 'Mixto', 'Automático', '26.000'],
      ['Karoq', 'skoda-karoq', 'RS-52', 'Familiar', 'Manual', '35.000'],
    ],
  },
  vivienda: {
    title: 'Inmobiliaria', channel: '07', project: 'quality-homes', credit: 'Planos de ejemplo', film: null,
    compare: 'Comparar pisos', action: 'Visitar los dos', ask: 'comparar viviendas y pedir una visita con los planos elegidos',
    labels: ['Superficie', 'Dormitorios', 'Exterior'],
    items: [
      ['Ático', '', 'A-04', '102 m²', '3', 'Terraza'],
      ['Bajo', '', 'B-01', '86 m²', '2', 'Patio'],
      ['Estudio', '', 'C-02', '52 m²', '1', 'Balcón'],
      ['Dúplex', '', 'D-03', '114 m²', '3', 'Jardín'],
    ],
  },
  moda: {
    title: 'Moda', channel: '12', project: 'jdc-gallery', credit: 'JDC Gallery', film: 'gallery',
    compare: 'Elegir prendas', action: 'Probarme las dos', ask: 'elegir prendas del catálogo y organizar una prueba en tienda',
    labels: ['Tipo', 'Talla', 'Prueba'],
    items: [
      ['Duna', 'duna', 'JD-01', 'Parka', 'S', 'En tienda'],
      ['Lola', 'lola', 'JD-02', 'Parka', 'M', 'En tienda'],
      ['Lucy', 'lucy', 'JD-03', 'Parka', 'L', 'En tienda'],
      ['Vera', 'vera', 'JD-04', 'Jersey', 'M', 'En tienda'],
    ],
  },
} as const;
export type Scene = keyof typeof collections;
export const scenes = Object.keys(collections) as Scene[];
export type ScreenState = { scene: Scene; left: number; right: number; side: 'cover' | 'compare' | 'back'; slot: 0 | 1 | 2 };
export const slots = ['Por concretar', 'Por la mañana', 'Por la tarde'] as const;
export const defaultScreen: ScreenState = { scene: 'motor', left: 0, right: 1, side: 'cover', slot: 0 };
export function encodeScreen(s: ScreenState) {
  return [s.scene, s.left, s.right, s.side, s.slot].join('-');
}
export function decodeScreen(value: string): ScreenState | null {
  const match = /^(motor|vivienda|moda)-([0-3])-([0-3])-(cover|compare|back)-([0-2])$/.exec(value);
  if (!match || match[2] === match[3]) return null;
  return {scene:match[1] as Scene, left:+match[2], right:+match[3], side:match[4] as ScreenState['side'], slot:+match[5] as ScreenState['slot']};
}
export function nextItem(state: ScreenState, column: 'left' | 'right') {
  const other = column === 'left' ? state.right : state.left;
  let index = (state[column] + 1) % 4;
  if (index === other) index = (index + 1) % 4;
  return { ...state, [column]: index };
}
export function showroomBrief(scene: Scene, detail = '') {
  const c = collections[scene];
  return ['Hola, Latech. He probado vuestra demo de ' + c.title.toLowerCase() + '.', 'Me gustaría que mis clientes pudieran ' + c.ask + '.', detail.trim(), '¿Podemos hablar de cómo integrarlo en mi negocio?'].filter(Boolean).join(' ');
}
