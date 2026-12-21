import type { Front } from './facades';
export type Shopfront = {
  f: Front & { project: string; address: string };
  put(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colour: number,
    code?: number,
    bottom?: number,
    top?: number,
    rz?: number,
    rx?: number,
    seed?: number,
  ): void;
  run(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colour: number,
    code?: number,
  ): void;
  plant(x: number, z: number, size: number, tall: number): void;
  label(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    text: string,
    style: 'civic' | 'cafe' | 'brass' | 'neon' | 'tile' | 'orange' | 'indigo',
  ): void;
  blade(
    x: number,
    y: number,
    z: number,
    width: number,
    height: number,
    depth: number,
    colour: number,
    angle: number,
    code?: number,
  ): void;
  logo(x: number, y: number, z: number, width: number, height: number, backgroundHex: number): void;
};
