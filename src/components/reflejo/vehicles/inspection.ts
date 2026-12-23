import type { VehiclePose } from '../network/types';
import type { checkpoints } from './checkpoints';

type Control = NonNullable<ReturnType<ReturnType<typeof checkpoints>['near']>>;
type Car = Pick<VehiclePose, 'id' | 'speed'>;
type Result = 'clear' | 'speed' | 'missed' | 'unlicensed';
export const bail = 250;

// All speeds in the simulation are m/s. Record a single reading on the
// approach, before the driver brakes to hand over their licence.
export function inspection(issue: (result: Result, kmh: number) => void) {
  let vehicle: number | undefined, street = '', reading = 0, nearest = Infinity;
  let previous = '', elapsed = 0, cooldown = 0;
  let result: Result | undefined, ready = false;
  function reset() {
    street = ''; nearest = Infinity; vehicle = result = undefined;
    reading = elapsed = 0; ready = false;
  }
  function finish(reason: Result) {
    previous = street; cooldown = 45; result = reason;
    ready = false; elapsed = 4;
    issue(reason, reading);
  }
  function update(dt: number, post?: Control, car?: Car) {
    cooldown = Math.max(0, cooldown - dt);
    if (!car || !post || vehicle !== undefined && (post.street !== street || vehicle !== car.id)) {
      reset(); return;
    }
    if (result) {
      elapsed -= dt;
      if (elapsed <= 0) reset();
      return;
    }
    if (vehicle === undefined) {
      if (!post.onRoad || post.distance > 28 || previous === post.street && cooldown > 0) return;
      street = post.street; vehicle = car.id;
    }
    if (post.distance < nearest) {
      nearest = post.distance;
      reading = Math.max(reading, Math.round(Math.abs(car.speed) * 3.6));
    }
    ready = post.distance <= 15 && Math.abs(car.speed) < .75;
    // Turning away before reaching the officer isn't skipping a control.
    if (nearest <= 12 && post.distance > 18) finish('missed');
    else if (post.distance > 34) reset();
  }
  function show(car: Car, licensed: boolean) {
    if (!ready || car.id !== vehicle || Math.abs(car.speed) >= .75) return;
    finish(!licensed ? 'unlicensed' : reading > 50 ? 'speed' : 'clear');
  }
  return {
    show, update,
    clear() { reset(); previous = ''; cooldown = 0 },
    get active() { return vehicle !== undefined },
    status() { return vehicle === undefined ? undefined : { ready, result, reading } },
  };
}
