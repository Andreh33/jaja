// Model IDs are stable in saved styles. Only the showroom is price-sorted.
export const models = ['Vértice GT', 'Brío R', 'Senda S', 'Alcor X', 'Cénit V10', 'Vía 900', 'Linde SW', 'Tramo RS', 'Nexo V8', 'Filo 12', 'Sierra 4×4'];
export const prices = [16000, 3000, 5000, 12000, 25000, 1200, 8000, 9500, 20000, 34000, 14500];
export const silhouettes = ['Gran turismo', 'Compacto sport', 'Berlina', 'SUV', 'Superdeportivo', 'Urbano', 'Familiar', 'Rally', 'Berlina deportiva', 'Biplaza de pista', 'Todoterreno'];
export const order = models.map((_, i) => i).sort((a, b) => prices[a] - prices[b]);
export const stanceMm = [0, -21, -39, -47, 71];
export function rideHeight(code?: string) {
  const custom = code?.[20] === '.' && tuningCode.test(code) ? parseInt(code.slice(23, 25), 36) : 0;
  return (custom ? custom - 48 : (stanceMm[Number(code?.[9])] ?? 0)) / 1000;
}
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
// Keep all 20 legacy slots. Optional extension: rim finish, extra LEDs,
// millimetres (+48, 00 = preset), then at most four ordered vinyl layers.
// Both game saves and room validation use this bounded grammar (41 bytes).
export const tuningCode = /^[0-9a-o][0-4]{19}(?:\.[0-9][0-5](?:[0-2][0-9a-z]|3[0-b])(?:[1-9a][0-9a-p][0-8][0-4]){0,4})?$/;
export const calipers = [0x313336, 0xec3232, 0xeaba24, 0x22b4ed, 0x9fe239];
export const neon = [0, 0x61efff, 0xff4277, 0xa868ff, 0xffac41];
export const glowColors = [...neon, 0x78fe33, 0xff3025, 0x315aff, 0xfaff54, 0xf5fbff];
export const glowNames = ['Apagado', 'Cian', 'Fucsia', 'Violeta', 'Ámbar', 'Lima', 'Rojo', 'Azul', 'Amarillo', 'Blanco'];
export const rimColors = [0, 0xe7f0f8, 0xa1a7b2, 0x51555d, 0x1d2128, 0xb77b46, 0xffc252, 0xed202a, 0x185af2, 0x00ad67];
export const rimNames = ['Original', 'Hielo', 'Aluminio', 'Titanio', 'Negro', 'Bronce', 'Oro', 'Rojo', 'Azul', 'Esmeralda'];
export const patterns = ['Central', 'Doble', 'Franja', 'Competición', 'Bandera', 'Flechas', 'Laterales', 'Ráfaga', 'Damero', 'Dorsal'];
export const widths = [50, 75, 100, 125, 150];
export const maxLayers = 4;
export type Vinyl = { pattern: number; color: number; offset: number; width: number };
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
export type Part = (typeof specs)[number][0];
export type Tuning = Record<Part, number> & {
  vinyl?: readonly Vinyl[];
  rim?: number;
  glow?: number;
  heightMm?: number;
};
export const glowIndex = (style: Tuning) => style.glow ?? style.neon;
export const vinylColor = (style: Tuning, color: number) =>
  paint[color] ?? (style.paint === 3 || style.paint === 4 ? 0x191c21 : 0xf2eee6);
// Old single stripes stay byte-identical until the vinyl editor is used.
export function layers(style: Tuning): readonly Vinyl[] {
  return style.vinyl ?? (style.stripe ? [{ pattern: style.stripe, color: 25, offset: 4, width: 2 }] : []);
}
export function withLayers(style: Tuning, next: readonly Vinyl[]): Tuning {
  const updated = { ...style, stripe: 0 };
  if (next.length) updated.vinyl = next.slice(0, maxLayers);
  else delete updated.vinyl;
  return updated;
}
export const options = specs.map(([id, name, ...values]) => ({ id, name, values: values as string[] }));
export const dimensions = [
  [4.51, 1.85, 1.37, 0.337],
  [4.21, 1.79, 1.45, 0.321],
  [4.76, 1.88, 1.45, 0.349],
  [4.42, 1.86, 1.64, 0.365],
  [4.35, 1.97, 1.23, 0.341],
  [3.79, 1.69, 1.536, 0.297],
  [4.84, 1.878, 1.526, 0.347],
  [4.045, 1.814, 1.49, 0.329],
  [4.81, 1.924, 1.406, 0.354],
  [4.56, 1.982, 1.212, 0.353],
  [4.62, 1.96, 1.89, 0.408],
];
export function decodeStyle(code?: string, model = 0): Tuning {
  const safe = code && tuningCode.test(code) ? code : undefined;
  const style: Tuning = Object.fromEntries(
    options.map(({ id }, i) => [id, safe ? parseInt(safe[i], 25) : i === 0 ? ([1, 3, 0, 2, 4, 18, 9, 21, 10, 12, 15][model] ?? 0) : 0]),
  ) as Record<Part, number>;
  if (safe && safe.length > 20) {
    if (safe[21] !== '0') style.rim = Number(safe[21]);
    if (safe[22] !== '0') style.glow = 4 + Number(safe[22]);
    const height = parseInt(safe.slice(23, 25), 36);
    if (height) style.heightMm = height - 48;
    if (safe.length > 25) {
      const vinyl: Vinyl[] = [];
      for (let i = 25; i < safe.length; i += 4) {
        vinyl.push({
          pattern: parseInt(safe[i], 11),
          color: parseInt(safe[i + 1], 26),
          offset: Number(safe[i + 2]),
          width: Number(safe[i + 3]),
        });
      }
      style.vinyl = vinyl;
    }
  }
  return style;
}
export function encodeStyle(style: Tuning) {
  const base = options
    .map(({ id, values }) => {
      const n = style[id];
      return Number.isInteger(n) && n >= 0 && n < values.length ? n.toString(25) : '0';
    })
    .join('');
  const digit = (n: number | undefined, min: number, max: number, fallback = 0) =>
    n !== undefined && Number.isInteger(n) && n >= min && n <= max ? n : fallback;
  const rim = digit(style.rim, 1, 9);
  const glow = digit(style.glow, 5, 9, 4) - 4;
  const height = digit(style.heightMm, -47, 71, -48) + 48;
  const vinyl = Array.isArray(style.vinyl)
    ? style.vinyl.slice(0, maxLayers).map((layer: Vinyl) => {
        const pattern = digit(layer?.pattern, 1, patterns.length);
        if (!pattern) return '';
        return pattern.toString(11) + digit(layer.color, 0, 25, 25).toString(26) +
          digit(layer.offset, 0, 8, 4) + digit(layer.width, 0, 4, 2);
      }).join('')
    : '';
  return rim || glow || height || vinyl
    ? base + '.' + rim + glow + height.toString(36).padStart(2, '0') + vinyl
    : base;
}
