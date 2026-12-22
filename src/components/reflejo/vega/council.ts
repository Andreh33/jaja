import type { Part, Place } from '../city';

// A second floor layer below each footprint keeps visitors in the same map cell.
// Network poses, collision and camera all use the same metre coordinates.
export const civicLevel = -8.5;
function entry(name: string, x: number, z: number, yaw: number, landing: number, h: number) {
  const s = Math.sin(yaw),
    c = Math.cos(yaw);
  const center = { x: x - s * 8.6, z: z - c * 8.6 };
  function point(a: number, b: number) {
    return { x: center.x + c * a + s * b, z: center.z - s * a + c * b };
  }
  return { name, x, z, yaw, s, c, center, point, h, landing };
}
export const halls = [
  entry('Ayuntamiento de Montijo', 3439.071, -666.06, 1.76725166, 1.46, 4.25),
  entry('Ayuntamiento de Puebla de la Calzada', 2694.425, 895.105, 1.42595, 1.72, 4.4),
];
// The two cultural venues share a display name. Keep the entrance, room
// and return landing tied to a single surveyed door, independently of names.
export const civicHalls = [
  ...halls,
  entry('Casa de la Cultura', 3346.086, -856.941, 0.7960397116, 1.78, 4.25),
  entry('Casa de la Cultura', 2704.828, 902.962, 3.0296, 1.74, 4.25),
];
export type Hall = (typeof civicHalls)[number];
export function insideHall(x: number, z: number, y: number) {
  if (x < 350 || y >= -2.5) return;
  return civicHalls.find((h) => {
    const dx = x - h.center.x,
      dz = z - h.center.z;
    return Math.abs(dx * h.c - dz * h.s) < 6.65 && Math.abs(dx * h.s + dz * h.c) < 8.05;
  });
}
export function approach({ x, z, y }: { x: number; z: number; y: number }, yaw: number) {
  if (x < 350 || y > 2.65 || y < -0.5) return;
  return civicHalls.find((h) => {
    const dx = x - h.x,
      dz = z - h.z,
      d = Math.hypot(dx, dz);
    if (d > 20.6 || dx * h.s + dz * h.c < -0.02) return false;
    return (
      d < 2.6 || (dx * Math.sin(yaw) + dz * Math.cos(yaw) > 0.884 * d && dx * h.s + dz * h.c > 0.5 * d)
    );
  });
}
export function threshold(h: Hall, place: Place, entering: boolean): Place {
  const venue = h === civicHalls[2] ? 'Sala de exposiciones' : h === civicHalls[3] ? 'Teatro' : '';
  return entering
    ? {
        ...place,
        ...h.point(0, 6.17),
        y: civicLevel,
        yaw: h.yaw,
        id: venue ? 'cultura' : 'plenos',
        hint: (venue || 'Salón de plenos') + ' · Recreación',
      }
    : { ...place, ...h.point(0, 8.6 + h.landing), y: 0, yaw: h.yaw + Math.PI, id: 'salida' };
}
type Obstacle = [number, number, number, number, number, number];
export function councilSolids(h: Hall, furniture: Obstacle[]) {
  const box = (
    x: number,
    z: number,
    w: number,
    d: number,
    height: number,
    yaw: number,
    base = 0,
  ): Part => ({
    ...h.point(x, z),
    y: civicLevel + base + height * 0.5,
    w,
    d,
    h: height,
    ry: h.yaw + yaw,
    color: '#9a8064',
    surface: 'stone',
    fixed: true,
  });
  return [
    box(-6.41, 0, 0.24, 16, h.h, 0),
    box(6.41, 0, 0.24, 16, h.h, 0),
    box(0, 7.77, 13.2, 0.25, h.h, 0),
    box(0, -7.77, 13.2, 0.25, h.h, 0),
    box(0, 0, 13.2, 16, 0.22, 0, h.h),
    ...furniture.map((row) => box(...row)),
  ];
}
