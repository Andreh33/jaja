// Trunk axes in the local paving frames, in metres. Only the rigid stem
// carries collision. The larger articulated crown remains passable.
export const montijoCentre = [3469.19, -675.32] as const;
export const montijoPalms = [
  [-19.45, 7.45, 9.43],
  [1, -16.1, 10.36],
  [5, 13.55, 8.91],
  [21, -8.55, 10.17],
] as const;
export const pueblaPalms = [
  [-16.1, -11.6, 8.48],
  [-18, 4.6, 9.16],
  [-12.6, 13, 7.24],
  [5, 15.88, 8.67],
  [13.26, 9.25, 8.22],
  [16.4, -7.2, 9.05],
  [6.5, -15.58, 7.73],
  [-4.5, -17.4, 8.34],
] as const;

// Survey positions are rounded to centimetres. Resolve by location rather
// than by the order of the static survey's cylinders.
const key = (x: number, z: number) => Math.round(x * 100) * 1e7 + Math.round(z * 100);
const stems = new Map<number, number>();
for (const [centre, palms] of [
  [montijoCentre, montijoPalms],
  [[2722.25, 876.75], pueblaPalms],
] as const) {
  for (const [x, z, h] of palms) stems.set(key(centre[0] + x, centre[1] + z), h);
}
export function palmHeight(x: number, z: number, surveyed: number) {
  return stems.get(key(x, z)) ?? surveyed;
}
