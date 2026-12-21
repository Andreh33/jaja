import type { Place } from '../city';
import { localKey } from './data';
// A panorama for the closest available street may predate the shop or face
// a neighbouring unit. Keep it independent of the current in-game sign.
const sites: Record<string, [number, number, number]> = {
  'autos-rs-montijo-70': [38.9086845, -6.6213475, 314],
  'gonzalez-del-viejo-11': [38.9090194, -6.6151585, 44],
  'gonzalez-del-viejo-24': [38.903481, -6.6199971, 288],
  '05-maquinaria-2a': [38.907399, -6.6120913, 212],
  '05-maquinaria-7': [38.9074111, -6.6110552, 322],
  'jdc-gallery-3': [38.9087791, -6.6165676, 261],
  'zonasport-3': [38.8939883, -6.6259809, 99],
  'panelex-62': [38.8913943, -6.6281725, 355],
  'autoescuela-agora-2': [38.8939412, -6.6252311, 209],
  'precios-locos-64': [38.9088868, -6.6211304, 313],
  'autoescuela-agora-4': [38.90806223, -6.61537072, 236],
};
// Inverse ETRS89 / UTM 29N. Use a viewpoint and omit dated panorama IDs,
// letting Maps resolve its current coverage at the requested street.
function viewpoint(p: Place): [number, number, number] {
  const a = 6378137,
    e = 0.0066943800229,
    k = 0.9996,
    ep = e / (1 - e),
    r = Math.sqrt(1 - e),
    f = (1 - r) / (1 + r);
  const mu = (4308633 - p.z) / (k * a * (1 - e / 4 - (3 * e ** 2) / 64 - (5 * e ** 3) / 256));
  const phi =
    mu +
    (1.5 * f - (27 * f ** 3) / 32) * Math.sin(2 * mu) +
    ((21 * f ** 2) / 16 - (55 * f ** 4) / 32) * Math.sin(4 * mu) +
    ((151 * f ** 3) / 96) * Math.sin(6 * mu) +
    ((1097 * f ** 4) / 512) * Math.sin(8 * mu);
  const co = Math.cos(phi),
    ta = Math.tan(phi),
    t = ta * ta,
    c = ep * co * co,
    q = 1 - e * Math.sin(phi) ** 2;
  const n = a / Math.sqrt(q),
    D = (203200 + p.x) / (n * k),
    deg = 180 / Math.PI;
  const lat =
    phi -
    ((ta * q) / (1 - e)) *
      (D ** 2 / 2 -
        ((5 + 3 * t + 10 * c - 4 * c * c - 9 * ep) * D ** 4) / 24 +
        ((61 + 90 * t + 298 * c + 45 * t * t - 252 * ep - 3 * c * c) * D ** 6) / 720);
  const lon =
    (D -
      ((1 + 2 * t + c) * D ** 3) / 6 +
      ((5 - 2 * c + 28 * t - 3 * c * c + 8 * ep + 24 * t * t) * D ** 5) / 120) /
    co;
  return [
    +(lat * deg).toFixed(7),
    +(-9 + lon * deg).toFixed(7),
    Math.round((720 - p.yaw * deg + lon * Math.sin(lat) * deg) % 360),
  ];
}
export function panorama(place: Place) {
  if (!place.id.startsWith('vega-')) return;
  const point = sites[localKey(place)] ?? viewpoint(place);
  const [lat, lon, yaw] = point;
  return (
    'https://www.google.com/maps/@?api=1&map_action=pano&viewpoint=' +
    lat +
    '%2C' +
    lon +
    '&heading=' +
    yaw +
    '&pitch=4&fov=90'
  );
}
