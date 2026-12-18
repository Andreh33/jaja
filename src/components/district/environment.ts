import { CubeUVReflectionMapping, DataTexture, DataUtils, HalfFloatType, LinearFilter, RGBAFormat } from 'three';

// Analytic, prefiltered HDR studio. Packing the six directions and roughness levels directly into
// a CubeUV atlas avoids a separate PMREM scene, a render target and startup GPU blur passes.
// The long ceiling strips are also visible in the bonnet and glazing at grazing angles.
let room: Uint16Array | undefined;
const size = 128,
  stride = 3 * size;
const half = DataUtils.toHalfFloat;
const clamp = (t: number) => Math.min(1, Math.max(0, t));
function panes(t: number, center: number, width: number, softness: number) {
  return clamp((width + softness - Math.abs(t - center)) / (2 * softness)) * Math.min(1, width / softness);
}

function paint() {
  const data = new Uint16Array(stride * size * 4 * 4);
  for (let mip = 7; mip >= -2; mip--) {
    const edge = 2 ** Math.max(mip, 4);
    const top = 4 * (size - edge),
      left = 48 * Math.max(4 - mip, 0);
    const blur = [0.944, 0.721, 0.411, 0.28, 0.189, 0.085, 0.042, 0.022, 0.012, 0.007][mip + 2];
    for (let n = 0; n < 6; n++) {
      const col = left + (n % 3) * edge,
        row = top + (n >= 3 ? edge : 0);
      for (let j = 0; j < edge; j++) {
        for (let i = 0; i < edge; i++) {
          const offset = ((row + j) * stride + col + i) * 4;
          const u = (2 * (i - 0.5)) / (edge - 2) - 1,
            v = (2 * (j - 0.5)) / (edge - 2) - 1;
          const norm = 1 / Math.sqrt(1 + u * u + v * v);
          const x = norm * (n === 0 ? 1 : n === 3 ? -1 : n === 5 ? u : -u);
          const y = norm * (n === 1 ? 1 : n === 4 ? -1 : v);
          const z = norm * (n === 2 ? 1 : n === 5 ? -1 : n === 0 ? u : n === 3 ? -u : n === 1 ? -v : v);
          const floor = clamp(0.5 - y / (0.129 + blur));
          const sky = clamp(0.48 + 0.62 * y);
          const windows = panes(y, 0.157, 0.257, blur);
          const warm = panes(x, -0.56, 0.11, blur) + panes(x, 0.082, 0.196, blur) + panes(x, 0.687, 0.071, blur);
          const wall = panes(y, 0.052, 0.066, blur) * panes(z, 0.23, 0.49, blur);
          const broad = panes(y, 0.652, 0.111, blur) * panes(x, 0.341, 0.421, blur) * 11.8;
          const soft = panes(x, 0.919, 0.054, blur) * panes(y, 0.084, 0.173, blur) * 16.7;
          const side = panes(x, -0.883, 0.047, blur) * panes(y, 0.31, 0.277, blur) * 22.5;
          const key = panes(x, -0.073, 0.066, blur) * panes(z, 0.074, 0.777, blur) * 32 * clamp(y * 3);
          const roof = panes(y, 0.845, 0.026, blur) * panes(z, -0.367, 0.212, blur) * 12.4;
          const strips = (key + soft + side + broad + roof) * (1 - blur * 0.845);
          const lights = (warm * windows * 2.761 + wall * 4.534) * (1 - blur * 0.669);
          const lower = 0.164 + 0.236 * blur + 0.069 * panes(z, 0.854, 0.083, blur);
          const base = lower * floor + (0.172 + sky * 0.494) * (1 - floor);
          data[offset] = half(base + lights + strips * 0.932);
          data[offset + 1] = half(base * 1.028 + lights * 0.796 + strips * 0.947);
          data[offset + 2] = half(base * 1.163 + lights * 0.585 + strips);
          data[offset + 3] = half(1);
        }
      }
    }
  }
  return data;
}

export function studioLighting() {
  room ??= paint();
  const map = new DataTexture(room, stride, size * 4, RGBAFormat, HalfFloatType);
  map.mapping = CubeUVReflectionMapping;
  map.magFilter = map.minFilter = LinearFilter;
  map.generateMipmaps = false;
  map.needsUpdate = true;
  return map;
}
