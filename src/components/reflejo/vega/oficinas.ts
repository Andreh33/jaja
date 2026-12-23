import type { Place } from '../city';

// Local coordinates are on the existing facade, positive Z out towards
// the pavement. Arrivals face the door and leave the threshold clear.
export const portales = {
  correosMontijo: { shell: 9765, face: 0, x: 3672.715, z: -622.475, yaw: -.28206135 },
  correosPuebla: { shell: 16076, face: 7, x: 2606.75, z: 1007.985, yaw: -.07927278 },
  guardiaCivil: { shell: 13001, face: 1, x: 4256.605, z: -355.525, yaw: 2.6769801 },
  policiaMontijo: { shell: 10197, face: 1, x: 3634.49, z: -730.93, yaw: -.18598343 },
  policiaPuebla: { shell: undefined, face: undefined, x: 2694.425, z: 895.105, yaw: 1.42595 },
};

function puesto(key: keyof typeof portales, name: string, hint: string, distance = 1.32): Place {
  const { x, z, yaw } = portales[key];
  return {
    id: 'vega-oficina-' + key,
    zone: key.endsWith('Puebla') ? 'Puebla de la Calzada' : 'Montijo',
    name, hint, yaw,
    x: x + Math.sin(yaw) * distance,
    z: z + Math.cos(yaw) * distance,
  };
}

export const oficinas = {
  correosMontijo: puesto('correosMontijo', 'Correos · Montijo', 'Calle San Antonio, 3'),
  correosPuebla: puesto('correosPuebla', 'Correos · Puebla', 'Calle Nueva, 10'),
  guardiaCivil: puesto('guardiaCivil', 'Guardia Civil', 'Calle Virgen de Barbaño, 88'),
  policiaMontijo: puesto('policiaMontijo', 'Policía Local · Montijo', 'Plaza Cipriano García Piñero'),
  policiaPuebla: puesto('policiaPuebla', 'Policía Local · Puebla', 'Ayuntamiento · Plaza de España', 1.84),
};

// Each pair of counters faces south into the square. The travel point is
// in front of both counters, on the pedestrian platform, away from steps.
export const mercados: Place[] = [
  { id: 'vega-mercado-montijo', zone: 'Montijo', name: 'Mercado · Montijo',
    x: 3457.19, z: -680.07, y: .072, yaw: 0, hint: 'Plaza de España · Pescadería y carnicería' },
  { id: 'vega-mercado-puebla', zone: 'Puebla de la Calzada', name: 'Mercado · Puebla',
    x: 2713.85, z: 867, y: .626, yaw: 0, hint: 'Plaza de España · Pescadería y carnicería' },
];
