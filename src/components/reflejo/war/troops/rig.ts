import * as T from 'three';
import type { UnitPose } from '../troops';
import { duckDrop } from '../rules';

export const bones = {
  root: 0,
  chest: 1,
  head: 2,
  gun: 3,
  thigh: 4,
  shin: 6,
  boot: 8,
  sleeve: 10,
  elbow: 12,
  palm: 14,
  spark: 16,
  sling: 17,
} as const;
export const boneCount = 18;
const { sin, cos, sqrt, max, min, abs } = Math;
const smooth = (a: number, b: number, x: number) => {
  const u = min(1, max(0, (x - a) / (b - a)));
  return u * u * (3 - 2 * u);
};

export function articulation() {
  const local = new T.Matrix4(),
    body = new T.Matrix4();
  const rootRotation = new T.Quaternion(),
    kick = new T.Quaternion(),
    rotation = new T.Quaternion();
  const launch = new T.Quaternion(),
    rest = new T.Quaternion();
  const world = new T.Vector3(),
    end = new T.Vector3(),
    impact = new T.Vector3();
  const euler = new T.Euler(0, 0, 0, 'YXZ');
  const joints = Array.from({ length: boneCount }, () => new T.Matrix4());
  const shoulder = new T.Vector3(),
    hand = new T.Vector3(),
    middle = new T.Vector3();
  const aim = new T.Vector3(),
    across = new T.Vector3(),
    pole = new T.Vector3(),
    axis = new T.Vector3();
  const basis = new T.Vector3(),
    localFront = new T.Vector3(),
    localRight = new T.Vector3();
  function at(i: number, p: T.Matrix4, x: number, y: number, z: number, rx = 0, ry = 0, rz = 0) {
    local.makeRotationFromEuler(euler.set(rx, ry, rz)).setPosition(x, y, z);
    return joints[i].multiplyMatrices(p, local);
  }
  function link(i: number, a: T.Vector3, b: T.Vector3, length: number) {
    axis.subVectors(b, a);
    const reach = axis.length();
    axis.multiplyScalar(1 / max(1e-8, reach));
    // Local Y is the measured segment. Retain the same forward direction
    // as the pelvis so cuffs, kneepads and pockets do not spin around it.
    basis.crossVectors(localFront, axis);
    if (basis.lengthSq() < 0.002) {
      basis.copy(localRight).addScaledVector(axis, -localRight.dot(axis));
    }
    basis.normalize();
    across.crossVectors(basis, axis);
    joints[i].makeBasis(basis, axis, across).setPosition(a);
    const v = joints[i].elements;
    for (let k = 4; k <= 6; k++) v[k] *= reach / length;
  }
  function solve(i: number, j: number, L: number, R: number, floor: number) {
    aim.subVectors(hand, shoulder);
    const d = max(0.001, aim.length());
    aim.multiplyScalar(1 / d);
    const reach = min(d, L + R - 0.001);
    const offset = (reach * reach + L * L - R * R) / (2 * reach);
    const side = sqrt(max(0.00009, L * L - offset * offset));
    pole.addScaledVector(aim, -pole.dot(aim)).normalize();
    middle
      .copy(shoulder)
      .addScaledVector(aim, d * 0.5 + offset - reach * 0.5)
      .addScaledVector(pole, side);
    middle.y = max(floor, middle.y);
    link(i, shoulder, middle, L);
    link(j, middle, hand, R);
  }

  return function pose(
    o: UnitPose,
    phase: number,
    time: number,
    buffer: Float32Array,
    slot: number,
    groundY = o.y,
    velocityX = o.vx,
    velocityZ = o.vz,
  ) {
    const u = o.id * 0.87341,
      fall = max(0, min(1, o.fall)),
      hit = o.hurt * (1 - smooth(0.011, 0.276, fall));
    const weight = o.kind === 2 ? 1 : o.kind === 1 ? -0.61 : 0;
    const moving = smooth(0.03, 1.27, o.speed);
    const rush = smooth(1.34, 6.65, o.speed);
    const impulse = Math.hypot(velocityX, velocityZ);
    const blast = smooth(3.017, 7.44, impulse);
    const landing = 0.516 + 0.137 * blast + 0.043 * sin(u);
    const slump = smooth(0.036, landing, fall);
    const late = smooth(landing, 0.89, fall);
    const collapse = smooth(0.034, 0.256, fall);
    const rebound = Math.exp(-((fall - landing - 0.067) ** 2) * 469) * (0.043 + 0.081 * blast);
    const travel = 1 - (1 - min(1, fall / (landing + 0.096))) ** 2;
    const step = moving * (1 - collapse);
    const sway = sin(phase);
    const recoil = o.shot * o.shot;
    const breath = sin(u + time * 2.381) * (1 - collapse);
    const bob = (0.015 + 0.025 * rush) * step * abs(cos(phase)) + 0.0037 * breath;
    const crouch = (o.crouch ?? 0) * (1 - collapse);
    const throwing = o.throwing ?? 0;
    const raise = smooth(.02,.42,throwing) * (1 - smooth(.63,.98,throwing)) * (1 - collapse);
    const cast = smooth(.4,.68,throwing);
    const hip = 0.895 - 0.031 * step + 0.016 * weight + bob - 0.042 * hit - duckDrop * crouch;
    const sign = o.id % 2 === 0 ? 1 : -1;
    const yaw = o.yaw + slump * (0.162 * sign + 0.119 * sin(u));
    const face = cos(o.yaw),
      side = sin(o.yaw);
    const dx = impulse < 0.02 ? side : velocityX / impulse;
    const dz = impulse < 0.02 ? face : velocityZ / impulse;
    const aligned = dx * side + dz * face;
    const down = max(0, -aligned);
    const drift = travel * min(1.39, impulse * (0.101 + 0.088 * blast));
    const arc = max(0, 4 * (fall / landing) * (1 - fall / landing)) * blast;
    const roll = (-0.022 * sway * step + hit * 0.082 * sign) * (1 - slump);
    // Apply the impulse in world space. A side hit must tip the shoulder,
    // not swivel a whole body through 180 degrees to face its assailant.
    kick.setFromAxisAngle(impact.set(dz, 0, -dx), slump * (1.498 + 0.044 * late) - rebound * 0.819);
    rootRotation.setFromEuler(euler.set(0, yaw, roll)).premultiply(kick);
    const floor = groundY;
    const settle =
      0.182 +
      0.011 * weight +
      max(0, weight) * 0.021 +
      0.082 * down +
      0.079 * (1 - abs(aligned)) +
      0.129 * abs(aligned) * (1 - abs(aligned));
    const pelvis = (hip - 0.186 * collapse) * (1 - slump) + (settle + rebound) * slump + 0.659 * arc;
    const x = o.x + drift * dx,
      z = o.z + drift * dz;
    body.makeRotationFromQuaternion(rootRotation).setPosition(x, floor + pelvis, z);
    joints[bones.root].copy(body);
    const lead = step * sway;
    const lean =
      (0.067 + 0.073 * rush - 0.093 * hit - 0.032 * recoil - .14*crouch + (.11-.24*cast)*raise) * (1 - slump) + 0.027 * slump * aligned;
    const chest = at(
      bones.chest,
      body,
      lead * 0.016,
      0.02,
      -0.018,
      lean,
      (0.151 - 0.048 * lead - 0.109 * hit * sign) * (1 - slump),
      roll * 0.277,
    );
    const aimPitch = (max(-0.921, min(0.911, o.pitch)) + 0.117 * recoil) * (1 - collapse);
    const head = at(
      bones.head,
      chest,
      -0.012,
      0.692,
      -0.031,
      aimPitch * 0.766 - 0.182 * hit + 0.173 * slump,
      -0.132 + 0.026 * breath + 0.373 * slump * sign,
      -0.053 + 0.166 * hit,
    );
    // The scout visor extends 22 cm past the eye pivot when prone.
    const liftHead = fall > 0 ? max(0, floor + (o.kind === 1 ? 0.253 : 0.192) - head.elements[13]) : 0;
    head.elements[13] += liftHead;
    const aimDown = 0.041 + 0.025 * rush + 0.023 * weight;
    const gun = at(
      bones.gun,
      chest,
      -0.111,
      0.497 - aimDown + 0.012 * breath + 0.017 * recoil + 0.031 * lead,
      -0.271 + 0.063 * recoil - 0.019 * step,
      aimPitch - lean - 0.048 * step - .68*raise,
      -0.147 + 0.084 * lead + 0.029 * breath,
      -0.075 - 0.332 * slump,
    );
    const pack = at(bones.sling, chest, 0, 0.204, 0.099, -0.059 + 0.039 * lead, 0.013, 0.081 * lead);
    pack.elements[13] = max(pack.elements[13], floor + 0.229);
    const release = smooth(0.062, 0.253, fall);
    if (release > 0) {
      // The weapon leaves the hands, tumbles independently and meets the
      // floor before the body stops bouncing. No temporary meshes or tweens.
      const t = min(1, (fall - 0.062) / (landing - 0.018));
      const drop = smooth(0.218, landing + 0.039, fall);
      world.setFromMatrixPosition(gun);
      end.set(
        x - 0.398 * face + 0.22 * dx,
        floor + 0.103 + 0.014 * weight + rebound * 0.71,
        z + 0.398 * side + 0.22 * dz,
      );
      world.lerp(end, drop);
      world.y = max(floor + 0.079, world.y + max(0, 4 * t * (1 - t)) * (0.251 + 0.419 * blast));
      launch.setFromRotationMatrix(gun);
      rest.setFromEuler(euler.set(0.041 * sign, yaw + sign * 0.777, sign * 1.526));
      rotation.slerpQuaternions(launch, rest, smooth(0.088, landing, fall));
      gun.makeRotationFromQuaternion(rotation).setPosition(world);
    }
    const flash = at(bones.spark, gun, 0, 0.029, -0.628 - 0.089 * weight, 0, 0, u + time * 13.1);
    const strength = smooth(0.592, 0.947, o.shot) * (1 - collapse);
    flash.scale(axis.set(strength, strength, strength * (1.21 + 0.317 * sin(phase * 29 + u))));
    localFront.set(0, 0, -1).transformDirection(body);
    localRight.set(-1, 0, 0).transformDirection(body);
    const inverse = 1 / max(0.173, impulse);
    const along = min(1, max(-1, -(side * velocityX + face * velocityZ) * inverse));
    const lateral = min(1, max(-1, (face * velocityX - side * velocityZ) * inverse));
    for (let i = 0; i < 2; i++) {
      const k = i === 0 ? -1 : 1;
      shoulder.set(k * (0.197 + 0.032 * weight), 0.452, 0.008).applyMatrix4(chest);
      shoulder.y = max(shoulder.y, floor + 0.139 + 0.031 * weight);
      hand.set(k < 0 ? -0.008 : 0.004, k < 0 ? -0.074 : -0.039, k < 0 ? 0.009 : -0.268).applyMatrix4(gun);
      if (i===0 && raise>0) {
        // The non-throwing hand retains the weapon at low ready.
        end.set(-.31,.84+.152*sin(Math.PI*cast)-.17*cast,.205-.689*cast).applyMatrix4(chest);
        hand.lerp(end,raise);
      }
      if (release > 0) {
        end
          .set(k * (0.406 + 0.064 * sin(u)), -0.286 + 0.103 * k * sign, -0.092)
          .transformDirection(chest)
          .multiplyScalar(0.534)
          .add(shoulder);
        end.y = max(floor + 0.061, end.y + 0.13 * arc);
        end.y += (floor + 0.066 + rebound - end.y) * smooth(0.32, 0.969, slump);
        hand.lerp(end, release);
        // Fingers lose contact with the moving receiver before it can pull
        // the elbow past its natural reach. Preserve the final shoulder width.
        aim.subVectors(hand, shoulder);
        if (aim.lengthSq() > 0.612 * 0.612) hand.copy(shoulder).addScaledVector(aim, 0.612 / aim.length());
      }
      pole.set(k * (0.622+raise), -1+.57*raise, 0.622).transformDirection(chest);
      solve(bones.sleeve + i, bones.elbow + i, 0.313, 0.294, floor + 0.134);
      const palm = joints[bones.palm + i];
      if (release > 0) {
        launch.setFromRotationMatrix(gun);
        rest.setFromEuler(euler.set(0.077, yaw - 0.674 * k, 1.466 * k));
        rotation.slerpQuaternions(launch, rest, release);
        palm.makeRotationFromQuaternion(rotation).setPosition(hand);
      } else palm.copy(gun).setPosition(hand);
      // Planted foot travels against the body in stance, then rolls onto
      // the toe and clears the floor for swing. The two legs are half a cycle
      // apart even if the actor changes direction while shooting.
      const swing = cos(phase) * k;
      const lift = max(0, sin(phase) * k) * step;
      const stride = (0.218 + 0.147 * rush) * step * swing * (1-.61*crouch);
      const vx = 0.139 * k + 0.033 * k * weight + lateral * stride + slump * (0.143 * k + 0.044 * sin(u)) + .074*k*crouch;
      const vz = 0.091 * k * (1 - step) - along * stride + 0.084 * lift + 0.04 * slump + crouch*(k>0?.179:-.102);
      const ankle = at(
        bones.boot + i,
        body,
        vx,
        0,
        vz,
        0.357 * lift - 0.164 * stride,
        -0.113 * k - 0.462 * slump * k,
        -roll * 0.56,
      );
      const vy =
        (0.084 - pelvis + lift * (0.115 + 0.067 * rush)) * (1 - slump) - (0.749 - 0.061 * k * sign) * slump;
      shoulder.set(0.112 * k, 0, 0.014).applyMatrix4(body);
      shoulder.y = max(shoulder.y, floor + 0.137);
      hand.set(vx, vy, vz).applyMatrix4(body);
      const e = ankle.elements;
      const low = 0.071 * abs(e[1]) + 0.083 * abs(e[5]) + max(0.199 * e[9], -0.084 * e[9]);
      const plant = floor + low + arc * 0.421;
      hand.y = max(plant, hand.y + (plant - hand.y) * smooth(0.34, 0.918, slump));
      aim.subVectors(hand, shoulder);
      if (aim.lengthSq() > 0.871 * 0.871) hand.copy(shoulder).addScaledVector(aim, 0.871 / aim.length());
      ankle.setPosition(hand);
      pole.set((0.074+.312*crouch) * k, 0, -1).transformDirection(body);
      solve(bones.thigh + i, bones.shin + i, 0.421, 0.419, floor + 0.122);
    }
    for (let i = 0; i < boneCount; i++) {
      const v = joints[i].elements;
      const start = (slot * boneCount + i) * 16;
      for (let j = 0; j < 16; j++) buffer[start + j] = v[j];
    }
  };
}
