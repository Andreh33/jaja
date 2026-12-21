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

export function trafficSpec(pose: VehiclePose, index: number): VehicleSpec {
  return { ...(index < 5 ? bus : commuter), rest: { ...pose } };
}

export function trafficSeat(index: number): Seat {
  return index < 5
    ? { x: 0.66, y: 1.812, z: 3.913, yaw: Math.PI }
    : { x: 0.4, y: 1.222, z: -0.076, yaw: Math.PI };
}
// The wheels touch the road but must let kerbs pass underneath the main
// hull. The visible roof is included so tall coaches cannot clip a balcony.
export function trafficSize(index: number) {
  const { width, height, length } = index < 5 ? bus : commuter;
  const clearance = index < 5 ? 0.269 : 0.17;
  return { w: width, h: height - clearance, d: length, y: (height + clearance) * 0.5 };
}
