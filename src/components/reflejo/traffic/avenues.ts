import type { Part } from '../city';
import { extraCarSlot, trafficSize } from '../vehicles/traffic-physics';

// Surveyed road centre lines, in local metres. Keep the end manoeuvres
// entirely inside uninterrupted stretches of the main carriageway.
const guides = [
  [
    [3099.923, -760.814],
    [3087.95, -744.95],
    [3074.35, -730.71],
    [3050.86, -706.28],
    [3027.38, -681.84],
    [3000.85, -654.16],
    [2992.312, -644.272],
  ],
  [
    [3252.585, -285.402],
    [3241.7, -267.16],
    [3223.99, -234.38],
    [3219.44, -225.82],
    [3210.7, -204.99],
    [3200.1, -178.67],
    [3191.08, -151.94],
    [3182.05, -125.22],
    [3175.87, -109.62],
    [3167.09, -80.29],
    [3163.79, -70.1],
    [3155.04, -42.99],
    [3151.67, -32.35],
    [3145.46, -11.09],
    [3141.69, 4.12],
    [3137.23, 26.22],
    [3133.01, 47.33],
    [3130.38, 59.61],
    [3128.37, 69.105],
  ],
  [
    [3113.238, 175.654],
    [3107.23, 203.27],
    [3104.81, 220.32],
    [3101.02, 246.63],
    [3097.24, 272.94],
    [3096.48, 276.96],
    [3091.27, 303.53],
    [3085.29, 330.57],
    [3084.97, 331.68],
    [3082.34, 340.53],
    [3076.383, 354.369],
  ],
  [
    [2718.2, 1230.15],
    [2676.45, 1233.77],
    [2634.69, 1237.4],
    [2592.93, 1241.02],
    [2552.4, 1244.5],
    [2511.78, 1248.01],
    [2471.21, 1251.51],
    [2430.6, 1255],
    [2392.6, 1258.3],
    [2354.5, 1261.52],
    [2316.42, 1264.78],
    [2278.35, 1268.03],
    [2246.754, 1270.738],
  ],
  // Barbaño, Puebla and the eastern approach to Montijo.
  [
    [6171.8, 3061.45],
    [6170.66, 3064.6],
    [6161.23, 3090.56],
    [6151.8, 3116.52],
    [6138.78, 3152.52],
    [6131.58, 3172.37],
    [6127.3, 3184.15],
  ],
  [
    [6085, 3032.54],
    [6064.26, 3034.82],
    [6035.56, 3037.96],
    [6007.99, 3039.8],
    [5975.02, 3042.06],
    [5942.04, 3044.32],
    [5915.3, 3046.14],
    [5894.6, 3047.55],
  ],
  [
    [2646, 890.67],
    [2622.47, 895.28],
    [2590.24, 900.79],
    [2548.42, 904.54],
    [2513.03, 908.9],
    [2476.24, 913.71],
    [2439.45, 918.51],
    // Calle Badajoz narrows to 5.70 m. Align the last half of the approach
    // with the surveyed centre at the U-turn, keeping both bumpers inside
    // the kerbs even on the 4.84 m estate. Keep the upstream spawn unchanged.
    [2423.285, 920.615],
    [2407.122, 922.737],
  ],
  [
    [3566.35, -437.5],
    [3575.73, -409.83],
    [3581.26, -384.16],
    [3586.79, -358.48],
    [3597.27, -319.43],
    [3600.16, -308.51],
    [3601.41, -304.1],
    [3610.04, -271.49],
    [3618.68, -238.88],
    [3627.31, -206.27],
    [3629.61, -197.89],
    [3636.29, -177.96],
    [3644.8, -154.63],
    [3656.5, -127],
  ],
];
function localRoute(path: number[][]) {
  const offset = 1.38,
    radius = 0.435,
    turn = Math.PI * radius;
  const arc = [0];
  for (let i = 1; i < path.length; i++)
    arc.push(arc[i - 1] + Math.hypot(path[i][0] - path[i - 1][0], path[i][1] - path[i - 1][1]));
  const end = arc[arc.length - 1],
    length = 2 * (end + turn);
  function centre(s: number) {
    let i = 1;
    while (i < arc.length - 1 && arc[i] < s) i++;
    const f = (s - arc[i - 1]) / (arc[i] - arc[i - 1]),
      [x0, z0] = path[i - 1],
      [x1, z1] = path[i];
    return { x: x0 + f * (x1 - x0), z: z0 + f * (z1 - z0) };
  }
  function position(distance: number) {
    const at = ((distance % length) + length) % length;
    const forward = at < end + turn;
    const t = forward ? at : at - end - turn;
    const s = forward ? Math.min(end, t) : Math.max(0, end - t);
    // Smooth the surveyed tangent, otherwise an abrupt normal change
    // displaces the side of the car by centimetres at a segment boundary.
    const a = centre(s - 2.2),
      b = centre(s + 2.2),
      p = centre(s);
    const yaw = Math.atan2(b.x - a.x, b.z - a.z) + (forward ? 0 : Math.PI) + Math.max(0, t - end) / radius;
    // The axis of a turning car moves toward the crown of the street.
    // Leave clearance for the estate's outside bumper corners.
    const f = Math.min(1, s / 10, (end - s) / 10),
      r = radius + (offset - radius) * f * f * (3 - 2 * f);
    return { x: p.x - r * Math.cos(yaw), z: p.z + r * Math.sin(yaw) };
  }
  function sample(s: number) {
    const point = position(s),
      a = position(s - 0.12),
      b = position(s + 0.12);
    return { ...point, yaw: Math.atan2(b.x - a.x, b.z - a.z) };
  }
  function steering(s: number) {
    const a = sample(s - 1.2).yaw - sample(s + 1.2).yaw;
    return Math.max(-1, Math.min(1, Math.atan2(Math.sin(a), Math.cos(a)) / 0.55));
  }
  const speed = 7.21,
    crawl = 0.467,
    approach = 7.5;
  const bend = (turn * 0.5) / crawl,
    ramp = (2 * approach) / (speed + crawl);
  const half = 2 * (bend + ramp) + (end - approach * 2) / speed;
  function timetable(epoch: number, index: number) {
    const t = (((epoch / (half * 1000) + index * 0.99 + 0.15) % 2) + 2) % 2;
    const phase = (t % 1) * half;
    const elapsed = Math.min(phase, half - phase);
    const dt = Math.max(0, elapsed - bend);
    const velocity = crawl + (speed - crawl) * Math.min(1, dt / ramp);
    const dist =
      elapsed <= bend
        ? elapsed * crawl
        : dt < ramp
          ? turn * 0.5 + (velocity + crawl) * dt * 0.5
          : turn * 0.5 + approach + speed * (dt - ramp);
    const s = Math.floor(t) * (end + turn) + (phase <= half * 0.5 ? dist : end + turn - dist) - turn * 0.5;
    return { s, velocity, brake: velocity < speed, door: 0 };
  }
  return { length, sample, steering, timetable, spin: 1 / 0.337 };
}
export const townRoutes = guides.map(localRoute);
// Three longer avenues have room for a third service halfway between the
// first two. Append their pieces *after* the bikes to preserve all saved IDs.
const additional = [1, 3, 7, 0];
export function townService(slot: number) {
  const extra = slot >= extraCarSlot;
  const route = extra ? additional[slot - extraCarSlot] : (slot - 13) >> 1;
  return { lane: townRoutes[route], index: extra ? 0.5 : (slot - 13) % 2 };
}
export function townCars(): Part[] {
  return Array.from({ length: guides.length * 2 }, (_, i) => trafficPart(i + 13));
}
export function extraCars(): Part[] {
  return additional.map((_, i) => trafficPart(extraCarSlot + i));
}
function trafficPart(traffic: number): Part {
  const { lane, index } = townService(traffic);
  const p = lane.sample(lane.timetable(0, index).s);
  const { w, h, d, y } = trafficSize(traffic);
  return {
    x: p.x,
    z: p.z,
    ry: p.yaw,
    w,
    h,
    d,
    y: y + 0.025,
    color: '#42474b',
    surface: 'steel',
    fixed: true,
    traffic,
    automobile: 'occasion',
  };
}
