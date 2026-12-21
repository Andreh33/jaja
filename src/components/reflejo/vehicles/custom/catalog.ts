export const models = ['Vértice GT', 'Brío R', 'Senda S', 'Alcor X', 'Cénit V10'];
const suspension = [0, -0.021, -0.039, -0.047, 0.071];
export const rideHeight = (code?: string) => suspension[Number(code?.[9])] ?? 0;
export const paint = [0x304256, 0xb02f36, 0x327761, 0xf5f2e7, 0xf1a62f];
export const calipers = [0x313336, 0xec3232, 0xeaba24, 0x22b4ed, 0x9fe239];
export const neon = [0, 0x61efff, 0xff4277, 0xa868ff, 0xffac41];
const specs = [
  ['paint', 'Pintura', 'Azul acero', 'Rojo rubí', 'Verde bosque', 'Blanco perla', 'Ámbar'],
  ['wheels', 'Llantas', 'De serie', 'Forjadas', 'Turbina', 'Multirradio', 'Circuito'],
  ['kit', 'Carrocería', 'De serie', 'Sport', 'Aero', 'Rally', 'GT'],
  ['stripe', 'Vinilo', 'Ninguno', 'Central', 'Doble', 'Franja', 'Competición'],
  ['roof', 'Techo', 'De serie', 'Cristal', 'Negro', 'Contraste', 'Carbono'],
  ['spoiler', 'Alerón', 'Sin alerón', 'Labio', 'Sport', 'Circuito', 'GT'],
  ['trim', 'Molduras', 'De serie', 'Negro', 'Cromo', 'Bronce', 'Carbono'],
  ['glass', 'Cristales', 'Claros', 'Humo', 'Azulados', 'Bronce', 'Oscuros'],
  ['calipers', 'Pinzas', 'Grafito', 'Rojo', 'Amarillo', 'Azul', 'Lima'],
  ['stance', 'Suspensión', 'De serie', 'Sport', 'Pista', 'Baja', 'Rally'],
  ['lights', 'Faros', 'De serie', 'Led', 'Ámbar', 'Hielo', 'Circuito'],
  ['grille', 'Parrilla', 'De serie', 'Horizontal', 'Vertical', 'Malla', 'Sport'],
  ['bonnet', 'Capó', 'De serie', 'Doble toma', 'Cenital', 'Branquias', 'Carbono'],
  ['skirt', 'Taloneras', 'De serie', 'Sport', 'Faldón', 'Contraste', 'GT'],
  ['exhaust', 'Escape', 'De serie', 'Doble', 'Central', 'Cuádruple', 'Titanio'],
  ['front', 'Paragolpes delantero', 'De serie', 'Sport', 'Aero', 'Bajo', 'Circuito'],
  ['rear', 'Paragolpes trasero', 'De serie', 'Sport', 'Aero', 'Bajo', 'Circuito'],
  ['diffuser', 'Difusor', 'De serie', 'Compacto', 'Corto', 'Largo', 'GT'],
  ['mirror', 'Retrovisores', 'De serie', 'Negros', 'Cromados', 'A juego', 'Competición'],
  ['neon', 'Luz inferior', 'Apagada', 'Cian', 'Fucsia', 'Violeta', 'Ámbar'],
] as const;
export type Tuning = Record<(typeof specs)[number][0], number>;
export const options = specs.map(([id, name, ...values]) => ({ id, name, values: values as string[] }));
export const dimensions = [
  [4.51, 1.85, 1.37, 0.337],
  [4.21, 1.79, 1.45, 0.321],
  [4.76, 1.88, 1.45, 0.349],
  [4.42, 1.86, 1.64, 0.365],
  [4.35, 1.97, 1.23, 0.341],
];
export function decodeStyle(code?: string, model = 0): Tuning {
  const safe = /^[0-4]{20}$/.test(code ?? '') ? code : undefined;
  return Object.fromEntries(
    options.map(({ id }, i) => [id, safe ? Number(safe[i]) : i === 0 ? ([1, 3, 0, 2, 4][model] ?? 0) : 0]),
  ) as Tuning;
}
export function encodeStyle(style: Tuning) {
  return options
    .map(({ id }) => {
      const n = style[id];
      return Number.isInteger(n) && n >= 0 && n <= 4 ? n : 0;
    })
    .join('');
}
