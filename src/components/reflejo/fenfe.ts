import * as T from 'three';
import { Frame, sides } from './city/kit';
import type { Part } from './city';
import { sculpt } from './city/geometry';
import { trainDoors, trainSet } from './station';
import { subwayCar } from './metro-tags';
import { cabLights } from './fenfe-lights';
import {salon} from './fenfe-salon';

// Camera sockets relative to the centre of one coach. Y is eye height
// above the track bed. +Z looks towards the two Montijo platforms.
export const fenfeSeats = [
  { x: 1.07, y: 1.9, z: 0.86, forward: 1 },
  { x: -1.07, y: 1.9, z: 0.86, forward: -1 },
  { x: 3.21, y: 1.9, z: 0.86, forward: -1 },
  { x: -3.21, y: 1.9, z: 0.86, forward: 1 },
  { x: 1.07, y: 1.9, z: -0.86, forward: 1 },
] as const;

// The surface service uses the same local coach sockets as Central but no
// physical IDs. Group instances by material, shape and door travel.
export function fenfeTrain(near = true) {
  const root = new T.Group();
  root.name = 'fenfe · Media Distancia';
  const plan = new Frame({ parts: [], places: [] });
  trainSet(plan, 17.82, 0, 0, 0);
  trainDoors(plan, 0, 0, 0, 0);
  const parts = new Map<string, Part[]>(),
    shapes = new Map<string, T.BufferGeometry>();
  const paint = new T.MeshStandardMaterial({ roughness: 0.36, metalness: 0.16 });
  const tint = paint.clone();
  tint.vertexColors = true;
  const glass = new T.MeshStandardMaterial({
    roughness: 0.14,
    metalness: 0.22,
    transparent: true,
    opacity: 0.65,
  });
  const glow = new T.MeshBasicMaterial({ toneMapped: false });
  for (const node of plan.city.parts)
    for (const p of [node, ...(node.extra ?? [])]) {
      const key =
        (p.shape ?? 'box') +
        '/' +
        (subwayCar.get(p)?.leaf ?? 0) +
        '/' +
        (p.surface === 'glass' || p.surface === 'light' ? p.surface : 'solid');
      if (!parts.has(key)) parts.set(key, []);
      parts.get(key)!.push(p);
    }
  const wings: Array<[T.InstancedMesh, number]> = [];
  const batches: T.InstancedMesh[] = [];
  const socket = new T.Object3D();
  for (const group of parts.values()) {
    const a = group[0],
      shape = a.shape ?? 'box',
      leaf = subwayCar.get(a)?.leaf ?? 0;
    let geo = shapes.get(shape);
    if (!geo) {
      geo =
        sculpt(shape) ??
        (shape === 'sphere'
          ? new T.SphereGeometry(0.5, 12, 8)
          : shape === 'cylinder' || shape === 'dowel'
            ? new T.CylinderGeometry(0.5, 0.5, 1, 8)
            : new T.BoxGeometry());
      shapes.set(shape, geo);
    }
    const mat =
      a.surface === 'glass' ? glass : a.surface === 'light' ? glow : geo.hasAttribute('color') ? tint : paint;
    const batch = new T.InstancedMesh(geo, mat, group.length);
    group.forEach((p, i) => {
      socket.position.set(p.x, p.y, p.z);
      socket.rotation.set(p.rx ?? 0, p.ry ?? 0, p.rz ?? 0);
      socket.scale.set(p.w, p.h, p.d);
      socket.updateMatrix();
      batch.setMatrixAt(i, socket.matrix);
      batch.setColorAt(i, new T.Color(p.color));
    });
    batch.castShadow = mat !== glass && mat !== glow;
    batch.receiveShadow = true;
    root.add(batch);
    batches.push(batch);
    if (leaf) wings.push([batch, leaf]);
  }
  const lamps = sides.map((side) => cabLights(root, side));
  let cabin: ReturnType<typeof salon> | undefined;
  function update(open: number, heading: number, localX=0,localZ=0) {
    const k = 1 - T.MathUtils.clamp(open, 0, 1);
    for (const [batch, delta] of wings) batch.position.x = delta * k;
    for (const lamp of lamps) lamp.update(heading);
    if(Math.abs(localZ)<13 && Math.abs(localX)<32){
      if(!cabin){cabin=salon();root.add(cabin.root)}
      cabin.root.visible=true;
      cabin.update(localX,localZ);
    }else if(cabin)cabin.root.visible=false;
  }
  update(0, 1, 0, near?0:Infinity);
  return {
    root,
    update,
    dispose() {
      root.removeFromParent();
      cabin?.dispose();
      for (const b of batches) b.dispose();
      for (const g of shapes.values()) g.dispose();
      for (const mat of [paint, tint, glass, glow]) mat.dispose();
      for (const lamp of lamps) lamp.dispose();
    },
  };
}
