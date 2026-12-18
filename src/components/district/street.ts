import { projects } from '@/lib/projects';

const directory = [
  [
    'autos-rs-montijo',
    'AUTOS RS',
    'Comparar coches de ocasión y preparar una visita.',
    '#8edfff',
    'un coche que gira',
    'Encender las largas',
    'Apagar las largas',
  ],
  [
    'jdc-gallery',
    'JDC Gallery',
    'Elegir prendas por talla, color y colección.',
    '#ffaac1',
    'vestidos de fiesta',
    'Cambiar de colección',
    'Ver la primera colección',
  ],
  [
    'quality-homes',
    'QUALITY',
    'Consultar la disponibilidad de cada vivienda.',
    '#b8eecc',
    'una promoción con balcones',
    'Iluminar las viviendas',
    'Apagar las luces',
  ],
  [
    'f5-arquitectos',
    'F5',
    'Recorrer las obras de un estudio de arquitectura.',
    '#f4dbad',
    'una maqueta de vivienda',
    'Separar las plantas',
    'Montar la casa',
  ],
  [
    'granja-orea',
    'Orea Camp',
    'Descubrir la granja con un recorrido por QR.',
    '#bbeb88',
    'una chimenea y dos sillas de montar',
    'Encender la chimenea',
    'Apagar el fuego',
  ],
  [
    'megias-frutas',
    'Megías',
    'Explorar el catálogo de fruta para profesionales.',
    '#ffb657',
    'una balanza de frutería',
    'Pesar las naranjas',
    'Vaciar la báscula',
  ],
  [
    'colegio-santo-tomas',
    'SANTO TOMÁS',
    'Acompañar a las familias hasta la admisión.',
    '#b1e6b9',
    'una pizarra en el aula',
    'Estudiar los planetas',
    'Volver a las letras',
  ],
  [
    'autoescuela-agora',
    'ÁGORA',
    'Inscribirse en la autoescuela y acceder al área de alumnos.',
    '#ffe478',
    'un coche de prácticas',
    'Ensayar el giro',
    'Volver a aparcar',
  ],
  [
    'panelex',
    'PANELEX',
    'Comparar materiales y calcular un presupuesto.',
    '#82cfff',
    'paneles de construcción',
    'Separar los paneles',
    'Volver a apilar',
  ],
  [
    'toldos-noa',
    'Toldos Noa',
    'Pedir un presupuesto a medida por WhatsApp.',
    '#ffd9a8',
    'una terraza con toldo',
    'Recoger el toldo',
    'Extender el toldo',
  ],
  [
    'my-special-hair',
    'MySpecialHair',
    'Explorar un estudio capilar en tres dimensiones.',
    '#f7d6e5',
    'espejos redondos',
    'Encender los espejos',
    'Apagar los espejos',
  ],
  [
    'los-leones-nuptiae',
    'Nuptiae',
    'Descubrir dos colecciones de ceremonia.',
    '#fcebc8',
    'trajes de ceremonia',
    'Cambiar los trajes',
    'Volver a los primeros',
  ],
  [
    'zonasport',
    'ZONA SPORT',
    'Elegir material deportivo y recogerlo en tienda.',
    '#c7ff70',
    'una canasta',
    'Lanzar a canasta',
    'Recoger el balón',
  ],
  [
    'precios-locos',
    'PRECIOS LOCOS',
    'Descubrir productos y jugar a la máquina de gancho.',
    '#ff7d64',
    'una máquina de gancho',
    'Sacar premio',
    'Soltar premio',
  ],
  [
    'monopatinmonkey',
    'MONKEY',
    'Comparar patinetes y solicitar una reparación.',
    '#ff985f',
    'dos patinetes',
    'Hacer un caballito',
    'Bajar las ruedas',
  ],
  [
    'gigantes-street-food',
    'GIGANTES',
    'Buscar en la carta y pasar al pedido.',
    '#ffbe6c',
    'una hamburguesa gigante',
    'Separar ingredientes',
    'Montar la hamburguesa',
  ],
  [
    '05-maquinaria',
    '05 MAQUINARIA',
    'Encontrar una máquina o un recambio por su referencia.',
    '#ff8838',
    'una motosierra de exposición',
    'Ver el despiece',
    'Montar la máquina',
  ],
  [
    'gonzalez-del-viejo',
    'GONZÁLEZ DEL VIEJO',
    'Elegir herramientas para una tarea y dónde recogerlas.',
    '#85b6ff',
    'un taladro y su maletín',
    'Abrir el maletín',
    'Cerrar el maletín',
  ],
] as const;

export const shops = directory.map(([id, sign, pitch, glow, hint, action, undo]) => {
  const match = projects.find((p) => p.id === id);
  if (!match) throw new Error('Distrito · falta el proyecto ' + id);
  return { ...match, sign, pitch, glow, hint, action, undo };
});

export const count = shops.length;
export const block = 11.8;
export const parkingOffset = -1.32;
export const newest = projects.at(-1)?.id;
export function wrap(stop: number) {
  return ((stop % count) + count) % count;
}
export function delta(from: number, to: number) {
  return wrap(to - from + count / 2) - count / 2;
}

export const places = ['Noche', 'Amanecer', 'Día', 'Atardecer'] as const;
export type Time = (typeof places)[number];
export type Season = 'invierno' | 'primavera' | 'verano' | 'otoño';

const timezone = new Intl.DateTimeFormat('sv-SE', {
  timeZone: 'Europe/Madrid',
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
  hour: '2-digit',
  minute: '2-digit',
  hourCycle: 'h23',
});
export function localTime(now: Date) {
  const parts = Object.fromEntries(timezone.formatToParts(now).map(({ type, value }) => [type, value]));
  const day = parts.year + '-' + parts.month + '-' + parts.day;
  const clock = parts.hour + ':' + parts.minute;
  const hour = Number(parts.hour),
    minute = Number(parts.minute);
  const month = Number(parts.month),
    season: Season = month < 3 || month === 12 ? 'invierno' : month < 6 ? 'primavera' : month < 9 ? 'verano' : 'otoño';
  const at = hour + minute / 60;
  const [rise, set] = season === 'invierno' ? [8, 18] : season === 'verano' ? [7, 21.5] : [7.5, 20];
  const phase: Time =
    at < rise - 0.5 || at >= set + 1 ? 'Noche' : at < rise + 1 ? 'Amanecer' : at < set - 1 ? 'Día' : 'Atardecer';
  return { day, clock, phase, season, holidays: month === 12 || (month === 1 && Number(parts.day) <= 6) };
}

export function randomSequence(seed: number) {
  return () => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

// A different trail in three areas of the street, shared by everyone on Madrid time.
export function catRoute(day: string) {
  const random = randomSequence(Number(day.replaceAll('-', '')) ^ 127941);
  random(); // Mix adjacent calendar days before choosing the first storefront.
  const first = Math.floor(random() * count);
  return [first, wrap(first + 3 + Math.floor(random() * 4)), wrap(first + 9 + Math.floor(random() * 4))];
}
export function nextClue(route: number[], found: number[]) {
  const next = route.find((id) => !found.includes(id));
  return next === undefined
    ? 'Los tres gatos han vuelto a casa. Mañana te esperan en otros locales.'
    : 'Busca ' + shops[next].hint + ' en el escaparate.';
}
