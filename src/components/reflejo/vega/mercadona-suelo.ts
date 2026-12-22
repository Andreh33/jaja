// Local metres from the supermarket origin. Draw and walk the same polygons.
export const aprons: [number[], number, number][] = [
  [[-59, 15, -52, -31, -42, -42, -33, -48, 61, -43, 58, 47, -65, 39], .062, 0x93917f],
  [[-56.9, -28, -56.45, -36, -33, -45, 60, -42, 57, 45, -62, 39, -60, 2], .067, 0x595b5d],
  [[-62, -3, -56, -3, -55, 4, -66, 4, -67, 32, -65, 32, -65, 36, -71, 36, -70, 24, -65, 24], .068, 0x616362],
  [[-65, 24, -55, 24, -55, 32, -69, 32], .069, 0x616362],
  [[-3, 38, 5, 39, 5, 48, -3, 47], .071, 0x616362],
  // Flared entrances above the 75 mm pavement. The two western edges meet
  // the top of the ramp on Avenida de la Puebla, not the road centreline.
  [[-69.455,-2.955,-54,-3,-54,4,-70.978,4.045],.086,0x646665],
  [[-74.781,24.03,-56,24,-56,32,-75.916,32.03],.086,0x626461],
];

export function marketFloor(x: number, z: number) {
  if (Math.abs(x - 7.788) <= .0585 && Math.abs(z) <= 39.466) return .1275;
  if (Math.abs(x - 10.98) <= 3.265 && Math.abs(z) <= 39.45) return .108;
  // Use one level across the zebra so the camera never bobs between white stripes.
  if (x >= -59.31 && x < 7.715 && Math.abs(z) <= 1.69) return x < -54 ? .092 : .075;
  for (let k = aprons.length - 1; k >= 0; k--) {
    const [p, height] = aprons[k];
    let inside = false;
    for (let i = 0, j = p.length - 2; i < p.length; j = i, i += 2) {
      if ((p[i + 1] > z) !== (p[j + 1] > z) &&
          x < p[i] + (p[j] - p[i]) * (z - p[i + 1]) / (p[j + 1] - p[i + 1])) inside = !inside;
    }
    if (inside) return height;
  }
  return 0;
}
