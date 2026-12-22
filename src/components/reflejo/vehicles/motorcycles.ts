import type { Part } from '../city/types';

// Local metres, +Z forwards. The mesh and rider use the same axle and grip positions.
export const wheelbase = 1.406;
export const bikeEye = { x: 0, y: 1.494, z: 0.078, yaw: Math.PI };
export const bikeSteering = 0.51;
export const bikeSize = { w: 0.791, h: 1.211, d: 2.062 };
export const bikeAxle = wheelbase / 2;
export const bikeRadius = 0.328;
export const bikeLean = (speed: number, steer: number) =>
  Math.atan(Math.max(-0.77, Math.min(0.77, speed * speed * Math.tan(steer * bikeSteering) / (9.81 * wheelbase))));

// Curbside pickup locations. The four bikes in the district already have stable
// part IDs. Append new members only after the last scheduled vehicle.
const stations = [
  [3046.85, 0.075, -696.7, -0.764], // Ronda del Valle, Autos RS
  [3179.8, 0.067, 190.45, Math.PI / 2], // Mercadona
  [2592.6, 0.075, 1237.2, -1.484], // Carmen Amigo
  [2741.4, 0.02, 876.8, -3.11], // Plaza de Puebla
] as const;

export function withMotorcycles(original: Part[]) {
  const parts = original.slice();
  function bike(id: number, x: number, y: number, z: number, yaw: number) {
    const group = 'bike-' + id;
    const chassis: Part = {
      x, y: y + bikeSize.h / 2, z, ry: yaw, ...bikeSize,
      surface: 'steel', color: '#ffffff', shape: 'moto-frame', map: 'esmalte',
      automobile: 'motorcycle', group,
    };
    parts[id] = chassis;
    for (const side of [-1, 1]) {
      const offset = side * bikeAxle;
      parts[id + (side < 0 ? 1 : 2)] = {
        x: x + Math.sin(yaw) * offset, y: y + bikeRadius, z: z + Math.cos(yaw) * offset,
        ry: yaw - Math.PI / 2, w: 2 * bikeRadius, h: 2 * bikeRadius, d: 0.162,
        carrier: id, group, surface: 'steel', color: '#ffffff', shape: 'moto-wheel',
      };
    }
    // The fork and handlebar swivel together, independently of tyre spin.
    const member = { ...chassis, automobile: undefined };
    parts.push({ ...member, carrier: id, solid: false, shape: 'moto-fork' });
    parts.push({ ...member, carrier: id, solid: false, shape: 'moto-stand' });
  }
  for (const [id, part] of original.entries()) {
    if (part.shape !== 'moto-practice' || !part.group?.startsWith('bike-') ||
        original[id + 1]?.shape !== 'moto-wheel' ||
        original[id + 2]?.shape !== 'moto-wheel') continue;
    const rear = original[id + 1], front = original[id + 2];
    bike(id, (rear.x + front.x) / 2, rear.y - bikeRadius, (rear.z + front.z) / 2,
      Math.atan2(front.x - rear.x, front.z - rear.z));
    const helmet = original[id + 3];
    if (helmet?.shape === 'helmet-road' && helmet.group === part.group)
      parts[id + 3] = { ...helmet, carrier: id, solid: false };
  }
  for (const [x, y, z, yaw] of stations) bike(parts.length, x, y, z, yaw);
  return parts;
}
