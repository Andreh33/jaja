/** Offsets for a 13.8 m wooden cutter. +Z points towards the stem. */
export const stations = [
  [-6.04, 2.351, 0.371],
  [-5.48, 2.397, 0.278],
  [-4.82, 2.441, 0.183],
  [-3.84, 2.497, 0.082],
  [-2.65, 2.538, 0.016],
  [-1.42, 2.557, 0],
  [0.03, 2.551, 0.012],
  [1.44, 2.523, 0.054],
  [2.47, 2.477, 0.123],
  [3.47, 2.415, 0.201],
  [4.51, 2.041, 0.349],
  [5.49, 1.552, 0.516],
  [6.34, 1.031, 0.714],
  [7.198, 0.448, 0.935],
  [7.807, 0.062, 1.186],
] as const;
export const lofts = [
  [0, 4],
  [4, 9],
  [9, 14],
] as const;
export const sheer = 3.149;
export const keel = 0.751;
export const chine = [
  [0, 0.039],
  [0.021, 0.096],
  [0.067, 0.198],
  [0.131, 0.346],
  [0.208, 0.511],
  [0.293, 0.658],
  [0.392, 0.779],
  [0.491, 0.866],
  [0.583, 0.911],
  [0.662, 0.942],
  [0.756, 0.964],
  [0.859, 0.982],
  [0.932, 0.99],
  [1, 1],
] as const;
export function offset(z: number) {
  const pos = Math.max(stations[0][0], Math.min(z, stations.at(-1)![0]));
  const i = Math.max(
    1,
    stations.findIndex((item) => item[0] >= pos),
  );
  const [a, w, b] = stations[i - 1],
    [end, r, h] = stations[i];
  const t = (pos - a) / (end - a);
  return { x: w + (r - w) * t, bottom: keel + b + (h - b) * t };
}
export function hullPoint(z: number, t: number): [number, number, number] {
  const { x, bottom } = offset(z);
  const i = Math.max(
    1,
    chine.findIndex((item) => item[0] >= t),
  );
  const [s, a] = chine[i - 1],
    [e, b] = chine[i];
  return [x * (a + ((b - a) * (t - s)) / (e - s)), bottom + t * (sheer - bottom), z];
}
export function plankExtent(i: number) {
  const [a, b] = lofts[i];
  const slice = stations.slice(a, b + 1);
  const x = Math.max(...slice.map((v) => v[1]));
  const x0 = 0.003;
  const y = keel + Math.min(...slice.map((v) => v[2]));
  const start = stations[a][0],
    end = stations[b][0];
  return {
    x: (x + x0) / 2,
    y: (y + sheer) / 2,
    z: (start + end) / 2,
    w: x - x0,
    h: sheer - y,
    d: end - start,
  };
}
