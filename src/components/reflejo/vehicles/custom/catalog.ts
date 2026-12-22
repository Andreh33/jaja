export const models = ['Vértice GT', 'Brío R', 'Senda S', 'Alcor X', 'Cénit V10'];
const suspension = [0, -0.021, -0.039, -0.047, 0.071];
export const rideHeight = (code?: string) => suspension[Number(code?.[9])] ?? 0;
// The first five slots keep the original paint of existing saves and traffic.
const colours = [
  ['Azul acero', 0x304256], ['Rojo rubí', 0xb02f36], ['Verde bosque', 0x327761],
  ['Blanco perla', 0xf5f2e7], ['Ámbar', 0xf1a62f],
  ['Negro ónix', 0x12151c], ['Grafito', 0x41444a], ['Gris nardo', 0x858c90],
  ['Plata', 0xc3cbd2], ['Champán', 0xddc8a9],
  ['Burdeos', 0x661532], ['Rojo carrera', 0xed202a], ['Naranja lava', 0xfb5216],
  ['Amarillo sol', 0xffdc21], ['Cobre', 0xba6b44],
  ['Verde oliva', 0x697047], ['Verde lima', 0xa2e42b], ['Esmeralda', 0x00ad67],
  ['Turquesa', 0x16c7c9], ['Azul glaciar', 0x94d9ff],
  ['Azul noche', 0x15244f], ['Azul eléctrico', 0x185af2], ['Violeta', 0x7432cb],
  ['Fucsia', 0xe22388], ['Rosa pastel', 0xffa8c9],
] as const;
export const paint = colours.map(([, colour]) => colour);
// A single base-25 paint digit leaves all 19 mechanical options in place.
export const tuningCode = /^[0-9a-o][0-4]{19}$/;
export const calipers = [0x313336, 0xec3232, 0xeaba24, 0x22b4ed, 0x9fe239];
export const neon = [0, 0x61efff, 0xff4277, 0xa868ff, 0xffac41];
const specs = [
  ['paint', 'Pintura', ...colours.map(([name]) => name)],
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
  const safe = code && tuningCode.test(code) ? code : undefined;
  return Object.fromEntries(
    options.map(({ id }, i) => [id, safe ? parseInt(safe[i], 25) : i === 0 ? ([1, 3, 0, 2, 4][model] ?? 0) : 0]),
  ) as Tuning;
}
export function encodeStyle(style: Tuning) {
  return options
    .map(({ id, values }) => {
      const n = style[id];
      return Number.isInteger(n) && n >= 0 && n < values.length ? n.toString(25) : '0';
    })
    .join('');
}
