import type { Place } from '../controls';

export const isBarbano = (x: number, z: number) => x >= 5600 && x <= 6660 && z >= 2510 && z <= 3490;

export type Area = 'district' | 'montijo' | 'puebla' | 'barbano';
export const districts = {
  district: 'Distrito',
  montijo: 'Montijo',
  puebla: 'Puebla de la Calzada',
  barbano: 'Barbaño',
} as const;
export type Scope = Area | 'all';
export const areas = Object.keys(districts) as Area[];
export function area(p: Place): Area {
  if (isBarbano(p.x, p.z)||p.zone===districts.barbano&&p.id.startsWith('vega-finca-')) return 'barbano';
  if (p.zone === 'Mis coches' && p.x > 350) return p.z > 0 ? 'puebla' : 'montijo';
  if (!p.id.startsWith('vega-')) return 'district';
  return p.zone === districts.puebla ? 'puebla' : 'montijo';
}
export const label = (p: Place) => p.name.replace(/ \(Barbaño\)$/, '');

export function coordinate(p: Place) {
  if (p.zone === 'Mis coches' || p.id === 'map-pin' || p.id==='finca-orea') return { x: p.x, z: p.z };
  if (p.id.startsWith('vega-')) return { x: p.x, z: p.z };
  if (p.id === 'intercambiador') return { x: -22, z: -88 };
  if (p.id === 'ayuntamiento') return { x: 0, z: -112 };
  if (p.id === 'teleferico-cima') return { x: -204, z: 54 };
  if (p.id === 'oculo-poniente') return { x: -174, z: 32 };
  if (p.id === 'maqueta') return { x: 12, z: 2 };
  if (p.id === 'banos') return { x: -96, z: 65 };
  if (p.id === 'espigon') return { x: -87, z: 94 };
  if (p.id === 'imprenta') return { x: -45, z: 32 };
  if (p.id === 'cosecha') return { x: -105, z: 20 };
  if (p.id === 'azahar') return { x: -80, z: -6 };
  if (p.id === 'motor') return { x: 35, z: -6 };
  if (p.id === 'llave') return { x: 55, z: -6 };
  if (p.id === 'estudio') return { x: -7, z: -3 };
  if (p.id === 'puente') return { x: 0, z: 47 };
  if (p.id === 'faro') return { x: 0, z: 94 };
  return { x: p.x - 12 * Math.sin(p.yaw), z: p.z - 12 * Math.cos(p.yaw) };
}
export const roads = [
  'M130 87H240 M-130 -160H130V144 M-130 144V-160 M-174 -76H216 M143 34H216 M143 -76V34 M216 -76V144',
  ...[-65, -25, 25, 65].map((x) => 'M' + x + ' -76V118'),
  ...[-31, 12, 35, 62, 87].map((z) => 'M-130 ' + z + 'H130'),
  'M0 -3V86',
  'M-92 -55 V26',
  'M95 -55V40',
  'M-118 109H118',
];
export const lake = 'M-59 39.7H59V54.7H-59Z M-96 164V118H96V164Z';

export type Position = { x: number; z: number };
export type Viewport = { w: number; h: number };
export type Camera = Position & { scale: number };
// One unit is a metre in the game's east/south axes. Fit all four centres with
// room above the markers and space for the controls on the right.
export function overview({ w, h }: Viewport, places: Position[]): Camera {
  const xs = places.map((p) => p.x),
    zs = places.map((p) => p.z);
  const left = Math.min(...xs),
    right = Math.max(...xs),
    top = Math.min(...zs),
    bottom = Math.max(...zs);
  const scale = Math.min(
    Math.max(100, w - 150) / (right - left || 1),
    Math.max(90, h - 106) / (bottom - top || 1),
  );
  return { x: (left + right) * 0.5 + 11 / scale, z: (top + bottom) * 0.5 - 9 / scale, scale };
}
export function localView({ w, h }: Viewport, p: Place, wide: boolean): Camera {
  const pos = coordinate(p);
  const scale = wide
    ? area(p) === 'district'
      ? Math.min(w / 505, h / 385)
      : Math.min(w, h) / (area(p) === 'barbano' ? 660 : 1150)
    : Math.min(w, h) / (area(p) === 'district' ? 200 : 510);
  return {
    x: wide && area(p) === 'district' ? 0 : pos.x,
    z: wide && area(p) === 'district' ? -6 : pos.z,
    scale,
  };
}

export const project = (cam: Camera, v: Viewport, p: Position) => ({
  x: v.w / 2 + (p.x - cam.x) * cam.scale,
  z: v.h / 2 + (p.z - cam.z) * cam.scale,
});
export const unproject = (cam: Camera, v: Viewport, p: Position) => ({
  x: cam.x + (p.x - v.w / 2) / cam.scale,
  z: cam.z + (p.z - v.h / 2) / cam.scale,
});
// A pinch can zoom and move its midpoint at the same time. Keep the world
// position under both fingers instead of zooming the centre of the screen.
export function gesture(cam: Camera, v: Viewport, from: Position, to: Position, factor: number): Camera {
  const at = unproject(cam, v, from);
  const scale = Math.min(Math.min(v.w, v.h) / 64, Math.max(Math.min(v.w, v.h) / 33500, cam.scale * factor));
  return {
    x: Math.min(18750, Math.max(-12500, at.x - (to.x - v.w / 2) / scale)),
    z: Math.min(16250, Math.max(-16000, at.z - (to.z - v.h / 2) / scale)),
    scale,
  };
}
export function scaleBar(scale: number) {
  const target = 78 / scale;
  const exp = 10 ** Math.floor(Math.log10(target));
  return Math.max(1, (target / exp >= 5 ? 5 : target / exp >= 2 ? 2 : 1) * exp);
}

// Small pedestrian island inside Barbaño's road loop. Keep it in the same
// orientation as the square in the 3D world, on both map scales.
export function villageIsland(c: CanvasRenderingContext2D) {
  c.save();
  c.translate(6172, 3040);
  c.rotate(0.343);
  c.lineWidth = 7.76;
  c.strokeStyle = '#c9be9d';
  c.lineCap = 'round';
  c.beginPath();
  c.moveTo(-9.18, 0);
  c.lineTo(9.18, 0);
  c.stroke();
  c.fillStyle = '#61805e';
  c.beginPath();
  c.arc(0, 0, 2.41, 0, Math.PI * 2);
  c.fill();
  c.restore();
}
