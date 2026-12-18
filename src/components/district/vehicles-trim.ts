import {
  DoubleSide,
  MeshStandardMaterial,
  RepeatWrapping,
  BoxGeometry,
  CylinderGeometry,
  type Material,
} from 'three';
import { type Coachwork, type XYZ, PI, sine } from './vehicles-kit';
import type { Finishes } from './vehicles-body';

export function cockpitFinishes(c: Coachwork, f: Finishes) {
  const skin = (key: string, color: string, pattern: 'grain' | 'stripes' | 'dots') =>
    c.studio.material('vehicle/interior/' + key, () => {
      const map = c.studio.texture('veh/leather/' + pattern, 256, 256, (ctx) => {
        const pixels = ctx.createImageData(256, 256);
        let seed = 3835;
        for (let y = 0; y < 256; y++)
          for (let x = 0; x < 256; x++) {
            seed = (seed * 16807) % 2147483647;
            const n = seed / 2147483647;
            const dot = Math.hypot((x % 16) - 8, (y % 16) - 8);
            const shade =
              pattern === 'dots'
                ? dot < 2.8
                  ? 27
                  : dot < 4.2
                    ? 231
                    : 179 + n * 42
                : pattern === 'stripes'
                  ? 145 + 69 * (0.5 + 0.5 * sine(y * 17 + 2 * n)) + 34 * n
                  : 150 + 83 * n;
            const pos = (y * 256 + x) * 4;
            for (let i = 0; i < 3; i++) pixels.data[pos + i] = shade;
            pixels.data[pos + 3] = 255;
          }
        ctx.putImageData(pixels, 0, 0);
      });
      map.wrapS = map.wrapT = RepeatWrapping;
      return new MeshStandardMaterial({
        color,
        map,
        bumpMap: map,
        bumpScale: 0.00126,
        metalness: pattern === 'stripes' ? 0.61 : 0.041,
        roughness: pattern === 'stripes' ? 0.36 : 0.745,
        envMapIntensity: 0.22,
        side: DoubleSide,
      });
    });
  const lamp = (key: string, color: string, power: number) =>
    c.studio.material(
      'vehicle/interior/' + key,
      () =>
        new MeshStandardMaterial({
          color,
          emissive: color,
          emissiveIntensity: power,
          roughness: 0.42,
          envMapIntensity: 0.22,
          side: DoubleSide,
        }),
    );
  return {
    ...f,
    leather: skin('grain', '#292e34', 'grain'),
    rim: skin('dots', '#181a1f', 'dots'),
    nickel: skin('stripes', '#949ba0', 'stripes'),
    black: c.paint('padded', '#16191e', 0.083, 0.478),
    satin: c.paint('satin', '#5f666e', 0.671, 0.312),
    redInk: lamp('scarlet', '#bc1423', 0.57),
    whiteInk: lamp('porcelain', '#bde3fc', 0.61),
    blueInk: lamp('aqua', '#2080cc', 1.14),
  };
}
export type CoachPaint = ReturnType<typeof cockpitFinishes>;

export function bevel(
  c: Coachwork,
  mat: Material,
  size: XYZ,
  position: XYZ,
  r = 0.006,
  rotation: XYZ = [0, 0, 0],
  hex = '#ffffff',
) {
  if (r < 0.0028) c.mesh(mat, new BoxGeometry(...size), position, rotation, [1, 1, 1], hex);
  else c.rounded(mat, size, 1, r, position, rotation, hex);
}
export function disc(
  c: Coachwork,
  mat: Material,
  position: XYZ,
  r: number,
  deep = 0.012,
  zScale = 1,
  hex = '#ffffff',
) {
  c.mesh(mat, new CylinderGeometry(r, r, deep, 32), position, [0, 0, PI / 2], [1, 1, zScale], hex);
}

export function print(
  c: Coachwork,
  key: string,
  w: number,
  h: number,
  draw: (ctx: CanvasRenderingContext2D) => void,
) {
  return c.studio.material(c.prefix + '/print/' + key, () => {
    const map = c.studio.texture(c.prefix + '/ink/' + key, w, h, draw);
    return new MeshStandardMaterial({
      map,
      emissiveMap: map,
      emissive: '#ffffff',
      emissiveIntensity: 0.674,
      side: DoubleSide,
      roughness: 0.441,
      metalness: 0.043,
      envMapIntensity: 0.109,
      alphaTest: 0.351,
    });
  }) as MeshStandardMaterial;
}

// Print directly on to a moulded instrument face; X points towards the engine.
export function face(c: Coachwork, mat: Material, at: XYZ, w: number, h: number, tilt = 0, yaw = 0) {
  c.patch(mat, 2, 2, (u, v) => [
    at[0] + tilt * h * (v - 0.5) + yaw * w * (u - 0.5),
    at[1] + h * (v - 0.5),
    at[2] + w * (u - 0.5),
  ]);
}
