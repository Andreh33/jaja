import { dimensions } from './custom/catalog';
import type { VehiclePose } from '../network/types';
import type { Seat, VehicleSpec } from './assembly';

// All wheel, sight and steering coordinates share the mesh datum: +Z nose,
// +X driver, road at Y = 0. Keep this table independent of the WebGL scene,
// so that simulated traffic and a player taking the wheel use one collider.
const bus = {
  width: 2.46,
  length: 9.82,
  height: 3.164,
  wheelbase: 5.621,
  track: 1.994,
  radius: 0.46,
  steering: 0.725,
};
const commuter = {
  width: 1.794,
  length: 4.22,
  height: 1.532,
  wheelbase: 2.601,
  track: 1.544,
  radius: 0.338,
  steering: 0.551,
};

const eyes = [
  [0.415, 1.116, -0.192],
  [0.398, 1.194, -0.081],
  [0.427, 1.184, -0.138],
  [0.421, 1.358, -0.099],
  [0.446, 1.012, 0.109],
  [0.379, 1.269, -0.051],
  [0.427, 1.247, -0.159],
];
// Longitudinal pull, cornering limit and service brake, in m/s². Keep all
// three tied to the chassis: changes of paint, kit or rim do not grant grip.
const handling = [
  [7.85, 10.75, 12.5], // GT
  [7.15, 9.85, 11.6],  // short hatch
  [7.08, 9.55, 11.7],  // saloon
  [6.92, 8.95, 11.4],  // crossover
  [8.52, 11.45, 13.1], // rear-mid-engine coupe
  [6.43, 9.05, 11.1],  // city car
  [6.98, 9.35, 11.5],  // estate
];
const variants = dimensions.map(([length, width, height, radius], i) => {
  const [wheelbase, track] = [
    [2.713, 1.608],
    [2.603, 1.56],
    [2.881, 1.626],
    [2.674, 1.599],
    [2.633, 1.681],
    [2.395, 1.476],
    [2.902, 1.625],
  ][i];
  const [pull, cornering, braking] = handling[i];
  return { length, width, height, radius, wheelbase, track, steering: 0.552, handling: { pull, cornering, braking } };
});
export const modelIndex = (slot: number) => (slot < 5 ? -1 : (slot - 5) % variants.length);
export function trafficSpec(pose: VehiclePose, index: number): VehicleSpec {
  return { ...(index < 5 ? bus : (variants[modelIndex(index)] ?? commuter)), rest: { ...pose } };
}

export function trafficSeat(index: number): Seat {
  if (index >= 5) {
    const [x, y, z] = eyes[modelIndex(index)];
    return { x, y, z, yaw: Math.PI };
  }
  return index < 5
    ? { x: 0.66, y: 1.812, z: 3.913, yaw: Math.PI }
    : { x: 0.4, y: 1.222, z: -0.076, yaw: Math.PI };
}
// The wheels touch the road but must let kerbs pass underneath the main
// hull. The visible roof is included so tall coaches cannot clip a balcony.
export function trafficSize(index: number) {
  const { width, height, length } = index < 5 ? bus : (variants[modelIndex(index)] ?? commuter);
  const clearance = index < 5 ? 0.269 : 0.17;
  return { w: width, h: height - clearance, d: length, y: (height + clearance) * 0.5 };
}
