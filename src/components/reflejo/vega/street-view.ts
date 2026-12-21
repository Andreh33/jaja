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
export function panorama(place: Place) {
  const point = sites[localKey(place)];
  if (!point || !place.project) return;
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
