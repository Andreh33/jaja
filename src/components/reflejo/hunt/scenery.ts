import * as T from 'three';
import type { Part } from '../city';
import type { Ground } from '../ground';
import { floraSculpt } from '../poniente/flora-mesh';
import { gameAnimals } from './fauna';
import { bushes, type Prey } from './field';
import { reserves } from './reserves';

export { reserves } from './reserves';

function enamel(town: string) {
  if (typeof document === 'undefined') return null;
  const canvas = document.createElement('canvas');
  canvas.width = 768; canvas.height = 384;
  const c = canvas.getContext('2d');
  if (!c) return null;
  c.fillStyle = '#f9f5e8';
  c.fillRect(0, 0, 768, 384);
  c.strokeStyle = c.fillStyle = '#181e18';
  c.lineWidth = 9;
  c.strokeRect(14, 14, 740, 356);
  c.textAlign = 'center';
  c.font = '900 108px Arial, sans-serif';
  c.fillText('COTO DE CAZA', 384, 175, 678);
  c.fillRect(74, 212, 620, 5);
  c.font = 'bold 53px Arial, sans-serif';
  c.fillText(town.toUpperCase(), 384, 302, 626);
  for (const x of [51, 717]) for (const y of [51, 333]) {
    c.fillStyle = '#727570';
    c.beginPath(); c.arc(x, y, 9, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#d1d1c9';
    c.beginPath(); c.arc(x, y - 2, 6, 0, Math.PI * 2); c.fill();
  }
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  return map;
}

function entrance(root: T.Group, ground: Ground, site: typeof reserves[number]) {
  const { x, z } = site.sign;
  const base = ground.surfaceHeight(x, z, 0);
  const ry = Math.atan2(x - site.x, z - site.z);
  const parts: Part[] = [];
  function part(offset: number, y: number, w: number, h: number, d: number, color: string, surface: Part['surface']) {
    parts.push({ x: x + Math.cos(ry) * offset, y: base + y, z: z - Math.sin(ry) * offset,
      w, h, d, ry, color, surface, fixed: true });
  }
  for (const side of [-1, 1]) part(side * .51, .85, .082, 1.91, .084, '#87644a', 'wood');
  part(0, 1.58, 1.24, .64, .1, '#43473d', 'steel');
  const release = ground.fixtures(parts);
  const frame = new T.InstancedMesh(new T.BoxGeometry(), new T.MeshStandardMaterial(), parts.length);
  const matrix = new T.Matrix4(), size = new T.Vector3(), color = new T.Color();
  parts.forEach((p, i) => {
    frame.setMatrixAt(i, matrix.makeRotationY(ry).scale(size.set(p.w, p.h, p.d)).setPosition(p.x, p.y, p.z));
    frame.setColorAt(i, color.set(p.color));
  });
  frame.castShadow = frame.receiveShadow = true;
  frame.name = 'Señal · ' + site.name;
  root.add(frame);
  const map = enamel(site.name);
  const plate = new T.InstancedMesh(new T.PlaneGeometry(1.2, .6), new T.MeshStandardMaterial({ map, roughness: .47 }), 2);
  for (let i = 0; i < 2; i++) {
    const yaw = ry + Math.PI * i;
    plate.setMatrixAt(i, matrix.makeRotationY(yaw).setPosition(x + .053 * Math.sin(yaw), base + 1.58, z + .053 * Math.cos(yaw)));
  }
  plate.receiveShadow = true;
  root.add(plate);
  return () => {
    release();
    map?.dispose();
    for (const mesh of [frame, plate]) {
      mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
    }
  };
}

// The same hiding places and hollow centres on every device. Only the
// peripheral sprigs and wild flowers are thinned on small screens.
function scrub(root: T.Group, ground: Ground, index: number, mobile: boolean) {
  const cover = bushes(index), tufts = mobile ? 6 : 9, flowers = mobile ? 1 : 3;
  const material = new T.MeshStandardMaterial({ vertexColors: true, roughness: .96 });
  const bushesMesh = new T.InstancedMesh(floraSculpt('westGarrigue')!, material, cover.length * tufts);
  const lavender = new T.InstancedMesh(floraSculpt('westLavender')!, material, cover.length * flowers);
  bushesMesh.name = 'Matorral de refugio';
  lavender.name = 'Cantuesos';
  const tint = new T.Color(), matrix = new T.Matrix4(), scale = new T.Vector3();
  const palette = [0x748448, 0x889856, 0x899450, 0x927c43, 0x6a7645];
  for (let i = 0; i < cover.length; i++) {
    const { x, z } = cover[i];
    const y = ground.surfaceHeight(x, z, 0);
    for (let j = 0; j < tufts + flowers; j++) {
      const flower = j >= tufts, k = flower ? j - tufts : j;
      const angle = i * 7.19 + k * 2.4 + (flower ? .3 : 0);
      const r = flower ? .65 + .13 * k : k === 0 ? 0 : .29 + .09 * Math.cos(angle * 2);
      const width = (flower ? .34 : k === 0 ? 1.42 : .86) * (1 + .21 * Math.sin(angle));
      const height = width * (.72 + .15 * Math.cos(angle * 2.6));
      const mesh = flower ? lavender : bushesMesh;
      const slot = i * (flower ? flowers : tufts) + k;
      matrix.makeRotationY(angle).scale(scale.set(width, height, width * .91));
      matrix.setPosition(x + Math.sin(angle) * r, y - .045 + height * .44, z + Math.cos(angle) * r);
      mesh.setMatrixAt(slot, matrix);
      mesh.setColorAt(slot, tint.setHex(flower ? 0xfff0e2 : palette[(i + k) % palette.length]));
    }
  }
  bushesMesh.receiveShadow = lavender.receiveShadow = true;
  bushesMesh.castShadow = !mobile;
  root.add(bushesMesh, lavender);
  return () => {
    for (const mesh of [bushesMesh, lavender]) {
      mesh.dispose(); mesh.geometry.dispose();
    }
    material.dispose();
  };
}

function habitat(scene: T.Scene, ground: Ground, index: number, mobile: boolean) {
  const root = new T.Group();
  // The valley renderer recognises this prefix to apply its elevation grid.
  root.name = 'Vegas Bajas · Coto de ' + reserves[index].name;
  const removeSign = entrance(root, ground, reserves[index]);
  const clearCover = scrub(root, ground, index, mobile);
  scene.add(root);
  return {
    root,
    dispose() { root.removeFromParent(); removeSign(); clearCover(); },
  };
}

export function huntingScene(scene: T.Scene, ground: Ground, mobile: boolean) {
  const sites: ReturnType<typeof habitat>[] = [];
  let game: ReturnType<typeof gameAnimals> | undefined;
  return {
    update(player: { x:number; z:number }, active: number, animals: readonly Prey[], elapsed: number) {
      let hunting = false;
      for (let i = 0; i < reserves.length; i++) {
        const c = reserves[i];
        const near = (player.x - c.x)**2 + (player.z - c.z)**2 < (c.radius + (mobile ? 108 : 175))**2;
        if (near) {
          sites[i] ??= habitat(scene, ground, i, mobile);
          if (i === active && animals.length) hunting = true;
        }
        if (sites[i]) sites[i].root.visible = near;
      }
      if (!hunting) {
        game?.dispose();
        game = undefined;
        return;
      }
      if (!game || game.capacity < animals.length) {
        game?.dispose();
        game = gameAnimals(scene, ground, animals.length);
      }
      game.update(player, animals, elapsed);
    },
    dispose() {
      for (const site of sites) site?.dispose();
      sites.length = 0;
      game?.dispose();
      game = undefined;
    },
  };
}
