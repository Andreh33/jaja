import { frames } from './custom/chassis';

export const passengerSeats = (model: number) =>
  model === 10 ? 4 : model < 0 || model === 0 || model === 4 || model === 9 ? 1 : 3;

export function passengerName(seat: number) {
  return ['','Copiloto','Trasero derecho','Trasero izquierdo','Trasero central','Maletero'][seat] ?? '';
}

// The driver's eyes are the cabin datum. Keep rear riders ahead of their
// headrests as the hatchback and SUV have different rear overhangs.
export function passengerEyes(model: number, seat: number, width: number, depth: number) {
  const x = Math.abs(width);
  if (seat === 1) return { x: -x, z: depth };
  const rear = frames[model]?.[5];
  if (seat===5) return { x:0, z:(rear??-1.95)+.15 };
  const z = rear === undefined ? depth - .92 : Math.max(depth - .97, rear + .577);
  return { x: seat === 4 ? 0 : (seat === 2 ? -1 : 1) * (x + (model === 10 ? .035 : 0)), z };
}
