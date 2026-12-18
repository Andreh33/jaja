import type { Group } from 'three';
import type { Workshop } from './studio';
import type { Measures, Finishes } from './vehicles-body';
import type { wheels } from './vehicles-wheels';
import { cosine, sine, smooth } from './vehicles-kit';

// Right turn on the practice floor. Distances are measured at the middle
// of the rear axle, not the centre of the model. The same parameter drives
// the four wheel rotations so a mid-turn reversal retraces the exact path.
export const manoeuvre = {
  startX: -1.05,
  startZ: -0.921,
  startAngle: 0.29,
  radius: 5.5,
  sweep: 0.244,
  duration: 3.64,
};

export function poseAt(t: number, axle: number) {
  const { startX, startZ, startAngle, radius, sweep } = manoeuvre;
  const steering = smooth((t - 0.155) / 0.534) * (1 - smooth((t - 2.976) / 0.573));
  const turn = sweep * smooth((t - 0.706) / 2.251);
  const angle = startAngle + turn;
  const ds = sine(angle) - sine(startAngle);
  const dc = cosine(angle) - cosine(startAngle);
  return {
    x: startX + radius * ds + axle * dc,
    z: startZ - radius * dc + axle * ds,
    angle,
    turn,
    steering,
  };
}

export function tyreAt(m: Measures, trackHalf: number, end: number, d: number, turn: number, steering: number) {
  // The inside and outside tyres share a common instantaneous turning centre.
  const orbit = manoeuvre.radius - d * trackHalf;
  const ahead = end === 1 ? 2 * m.axle : 0;
  const angle = Math.atan2(ahead, orbit) * steering;
  const spin = (turn * Math.hypot(orbit, ahead)) / m.radius;
  return { angle, spin };
}

// A soft penumbra under the floor pan and a darker, much smaller
// contact patch under the tread. All quads are batched into one draw,
// including the two extra shoulders on the sides of the footprint.
export function contactShade(s: Workshop, car: Group, tyres: ReturnType<typeof wheels>) {
  const shade = s.group(car);
  shade.name = 'Sombra de contacto';
  s.shadow(shade, 0, 0.009, 0, 6.12, 3.456, 0.98);
  for (const z of [-0.516, 0.516]) s.shadow(shade, 0, 0.01, z, 4.994, 1.963, 0.773);
  for (const { hub } of tyres.hubs) {
    const { x, z } = hub.position;
    s.shadow(shade, x, 0.008, z, 1.363, 0.986, 0.932);
    s.shadow(shade, x, 0.009, z, 0.853, 0.594, 0.971);
    s.shadow(shade, x, 0.011, z, 0.437, 0.412, 0.989);
  }
  s.pack(shade);
  for (const plane of shade.children) plane.name = 'plane';
}

export function practice(
  s: Workshop,
  car: Group,
  m: Measures,
  f: Finishes,
  tyres: ReturnType<typeof wheels>,
  steering?: Group,
) {
  const amber = s.group(car);
  amber.name = 'Intermitente derecho';
  s.light(amber, 2.358, 0.744, 0.697, 0.727, 0.512, '#ffa008', 1.31);
  s.light(amber, -2.231, 0.886, 0.913, 0.45, 0.315, '#ffa008', 1.13);
  s.light(amber, 0.707, 1.157, 1.152, 0.544, 0.36, '#ffb32e', 1.25);
  s.light(amber, 2.684, 0.011, 0.938, 1.68, 0.74, '#ff9100', 0.281, 'floor');
  s.light(amber, -2.684, 0.011, 0.924, 1.367, 0.724, '#ff9100', 0.196, 'floor');
  const braking = s.group(car);
  braking.name = 'Luces de freno';
  for (const d of [-1, 1]) {
    s.light(braking, -2.163, 0.907, 0.943 * d, 0.503, 0.213, '#ff371d', 0.738);
    s.light(braking, -2.657, 0.012, 0.76 * d, 1.66, 0.794, '#ff1b12', 0.319, 'floor');
  }
  s.pack(braking);
  contactShade(s, car, tyres);
  s.pack(amber);

  let cursor = 0,
    last = -1,
    rate = 0,
    indicatorTime = 0,
    screen = 0;
  const update = (t: number) => {
    const dt = last < 0 ? 0 : Math.min(0.086, Math.max(0, t - last));
    last = t;
    const target = s.action('autoescuela-agora') > 0.5 ? 1 : -1;
    const settled = target === 1 ? cursor === manoeuvre.duration : cursor === 0;
    const lookingAtScreen = rate < -0.04 && !settled;
    screen += (Number(lookingAtScreen) - screen) * (1 - Math.exp(-dt * 5.6));
    if (screen < 0.0001) screen = 0;
    car.userData.checkDisplay = smooth(screen);
    if (settled && rate === 0 && t > 0) return;
    if (settled) rate = 0;
    else rate += (target - rate) * (1 - Math.exp(-dt * 12.7));
    cursor = Math.max(0, Math.min(manoeuvre.duration, cursor + rate * dt));
    indicatorTime = settled ? 0 : indicatorTime + dt;
    amber.visible = !settled && indicatorTime % 0.69 < 0.348;
    f.signal.color.set(amber.visible ? '#ff9104' : '#665337');
    f.reverse.color.set(rate < -0.12 ? '#fffdf1' : '#84919a');
    // Press the pedal before a direction change, then decelerate to a
    // controlled stop. Both lamps and the spill on the tiles switch together.
    const arrival = target > 0 ? cursor : manoeuvre.duration - cursor;
    const reversing = target * rate < 0.71;
    braking.visible = !settled && (reversing || (arrival > 1.91 && arrival < 3.41));
    f.stop.emissiveIntensity = braking.visible ? 1.98 : 0.177;
    const pose = poseAt(cursor, m.axle);
    const u = Math.max(0, Math.min(1, (cursor - 0.706) / 2.251));
    const metresPerSecond = (manoeuvre.radius * manoeuvre.sweep * 6 * u * (1 - u) * rate) / 2.251;
    car.userData.speed = Math.abs(metresPerSecond) * 3.6;
    car.userData.curvature = pose.steering / manoeuvre.radius;
    car.userData.gear = settled ? 'P' : rate < 0 ? 'R' : '1';
    car.userData.blinking = amber.visible;
    if (steering) steering.rotation.x = pose.steering * 5.96;
    car.rotation.y = -pose.angle;
    // Showroom origin is 3.5 mm above the polished tile and the
    // polygonal tyre is inset slightly between two tread samples.
    car.position.set(pose.x, -0.0046, pose.z);
    for (const { hub, brake, end, d } of tyres.hubs) {
      const { angle, spin } = tyreAt(m, tyres.center, end, d, pose.turn, pose.steering);
      hub.rotation.set(0, -angle, -spin, 'YXZ');
      if (brake) brake.rotation.z = spin;
    }
  };
  update(0);
  s.turns.push(update);
}
