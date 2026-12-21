// Obra derivada de MDT05-cob1 y MDT25-cob1 2008-2015 CC-BY 4.0 scne.es.
// Coordinates, accuracy and build instructions in scripts/reflejo-vegabaja/terrain-red-vegas.md.
const asset = '/district/reflejo/vega/terreno-v1.bin?v=919037f1e13945';
const grids = [
  [-12500, -16000, 18750, 16250, 25],
  [750, -2250, 5250, 2500, 5],
  [5350, 2375, 7100, 3900, 5],
] as const;
const [minX, minZ, maxX, maxZ] = grids[0];
export const terrainBounds = Object.freeze({ minX, minZ, maxX, maxZ });
const size = grids.reduce(
  (bytes, [x, z, endX, endZ, step]) => bytes + 20 + 2 * (1 + (endX - x) / step) * (1 + (endZ - z) / step),
  4,
);
const invalid = 'Modelo de elevaciones de Vegas Bajas incorrecto';
const { min, max, floor } = Math;

export type Terrain = {
  contains(x: number, z: number): boolean;
  /** Orthometric metres above sea level, or NaN outside the available grid. */
  elevation(x: number, z: number): number;
  /** Signed rise per metre towards east (+X) and south (+Z), and the unsigned grade. */
  slope(x: number, z: number, distance?: number): { dx: number; dz: number; percent: number; degrees: number };
};

async function unpack(input: ArrayBuffer) {
  // A static host may already have decoded gzip at the transport layer.
  if (new Uint8Array(input)[0] !== 0x1f) return new Uint8Array(input);
  const bytes = new Uint8Array(size);
  const reader = new Blob([input]).stream().pipeThrough(new DecompressionStream('gzip')).getReader();
  let n = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    if (n + value.length > size) {
      await reader.cancel();
      throw Error(invalid);
    }
    bytes.set(value, n);
    n += value.length;
  }
  if (n !== size) throw Error(invalid);
  return bytes;
}

export async function decodeTerrain(input: ArrayBuffer): Promise<Terrain> {
  const bytes = await unpack(input);
  const view = new DataView(bytes.buffer);
  if (bytes.length !== size || view.getUint32(0) !== 0x4c564731) throw Error(invalid); // LVG1
  let offset = 4;
  const layers = grids.map((grid) => {
    for (const value of grid) {
      if (view.getInt32(offset, true) !== value) throw Error(invalid);
      offset += 4;
    }
    const [x0, z0, endX, endZ, step] = grid;
    const cols = 1 + (endX - x0) / step, rows = 1 + (endZ - z0) / step;
    const count = rows * cols;
    const heights = new Uint16Array(count);
    for (let j = 0; j < count; j += cols) {
      let value = 0;
      for (let i = j; i < j + cols; ++i) {
        value = (value + bytes[offset + i] + (bytes[offset + count + i] << 8)) & 65535;
        if (value < 10000) throw Error(invalid);
        heights[i] = value;
      }
    }
    offset += count * 2;
    return {
      x0, z0, endX, endZ,
      sample(x: number, z: number) {
        const a = (x - x0) / step, b = (z - z0) / step;
        const i = min(floor(a), cols - 2), j = min(floor(b), rows - 2);
        const k = i + j * cols, s = a - i;
        const top = heights[k] + s * (heights[k + 1] - heights[k]);
        const bottom = heights[k + cols] + s * (heights[k + cols + 1] - heights[k + cols]);
        return (top + (b - j) * (bottom - top)) * .01;
      },
    };
  });

  function contains(x: number, z: number) {
    return x >= minX && z >= minZ && x <= maxX && z <= maxZ;
  }

  function elevation(x: number, z: number) {
    if (!contains(x, z)) return NaN;
    for (let i = 1; i < layers.length; i++) {
      const tile = layers[i];
      const edge = min(x - tile.x0, z - tile.z0, tile.endX - x, tile.endZ - z);
      if (edge <= 0) continue;
      const local = tile.sample(x, z);
      // Feather the two resolutions over three 25 m intervals to avoid a step.
      if (edge >= 75) return local;
      const wide = layers[0].sample(x, z), t = edge / 75;
      return wide + t * t * (3 - 2 * t) * (local - wide);
    }
    return layers[0].sample(x, z);
  }

  function slope(x: number, z: number, distance = 5) {
    if (!contains(x,z) || !(distance > 0) || !Number.isFinite(distance))
      return { dx: NaN, dz: NaN, percent: NaN, degrees: NaN };
    const x0 = max(minX, x - distance), x1 = min(maxX, x + distance);
    const z0 = max(minZ, z - distance), z1 = min(maxZ, z + distance);
    const dx = (elevation(x1, z) - elevation(x0, z)) / (x1 - x0);
    const dz = (elevation(x, z1) - elevation(x, z0)) / (z1 - z0);
    const grade = Math.hypot(dx, dz);
    return { dx, dz, percent: 100 * grade, degrees: Math.atan(grade) * (180 / Math.PI) };
  }
  return { contains, elevation, slope };
}

let ready: Terrain | undefined;
let pending: Promise<Terrain> | undefined;
export const terrainReady = () => ready;

export function loadTerrain(): Promise<Terrain> {
  return (pending ??= fetch(asset, { signal: AbortSignal.timeout?.(30000) })
    .then(async (response) => {
      if (!response.ok) throw Error('Relieve de Vegas Bajas no disponible');
      ready = await decodeTerrain(await response.arrayBuffer());
      return ready;
    })
    .catch((error) => {
      pending = undefined;
      throw error;
    }));
}
