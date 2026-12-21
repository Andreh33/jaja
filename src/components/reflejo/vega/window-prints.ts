import { roomFor } from './access';
import * as T from 'three';
import type { Front } from './facades';
import { claim, type Masking, type Slice } from './masking';

type Cut = readonly [number, number, number, number];
const whole: Cut = [0, 0, 1, 1];
// Source rectangles are expressed in the existing brand artwork, which
// doubles as a contact sheet. No separate texture is needed per SKU.
export function windowPrints(fronts: Front[], mobile: boolean, night: T.IUniform<number>, masks?: Masking, keep?:(f:Front,x:number,y:number,w:number,h:number)=>boolean) {
  if (typeof document === 'undefined' || typeof Image === 'undefined') return;
  const quad: T.Vector3 = new T.Vector3(),
    slices: Slice[] = [],
    pos: number[] = [],
    uv: number[] = [],
    ids: number[] = [];
  const cells: { url: string; cut: Cut; ratio: number; rot: boolean }[] = [];
  const brand = '/district/reflejo/showroom/detalle/',
    studio = '/district/reflejo/estudio/',
    catalog = '/district/reflejo/showroom/';
  for (const f of fronts) {
    if (!f.project) continue;
    const store = brand + f.project + '.webp',
      c = Math.cos(f.yaw),
      s = Math.sin(f.yaw);
    function card(
      x: number,
      y: number,
      d: number,
      w: number,
      h: number,
      url = store,
      cut: Cut = whole,
      rot = false,
    ) {
      if(keep&&!keep(f,x,y,w,h))return;
      const room=roomFor(f);
      if(room && Math.abs(x-room[0])<w*.5+1 && y-h*.5<2.36)return;
      const n = cells.length;
      cells.push({ url, cut, ratio: w / h, rot });
      const i = pos.length / 3;
      for (const [a, b] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        const t = x + (a - 0.5) * w;
        quad.set(f.x + c * t + s * d, y + (b - 0.5) * h, f.z - s * t + c * d);
        pos.push(quad.x, quad.y, quad.z);
        uv.push(n, a, b);
      }
      ids.push(i, i + 1, i + 2, i, i + 2, i + 3);
      if (masks) claim(slices, f.shellId, ids.length - 6, ids.length);
    }
    switch (f.project) {
      case 'gonzalez-del-viejo':
        if (f.address?.includes('Rivera')) {
          const slices: Cut[] = [
            [0.51, 0.02, 0.47, 0.461],
            [0.509, 0.506, 0.227, 0.357],
            [0.758, 0.506, 0.231, 0.358],
          ];
          for (const i of [-1, 0, 1]) {
            const x = (i * f.w) / 3;
            card(x, 4.989, 0.246, 1.442, 1.589, store, slices[i + 1]);
            if (i)
              card(
                x,
                1.672,
                0.171,
                0.873,
                0.988,
                store,
                i < 0 ? [0.02, 0.542, 0.46, 0.39] : [0.755, 0.508, 0.24, 0.354],
              );
          }
        } else {
          for (const side of [-1, 1]) {
            const u = side > 0 ? 6.162 : -7.799,
              z = side > 0 ? 0.973 : 0.166;
            const col = side > 0 ? 8.908 / 4 : 5.61 / 3;
            for (let j = 0; j < (side > 0 ? 4 : 3); j++) {
              const x = u + col * (j - (side > 0 ? 1.5 : 1));
              const cut: Cut[] = [
                [0.509, 0.009, 0.484, 0.485],
                [0.745, 0.502, 0.248, 0.367],
                [0.018, 0.552, 0.469, 0.36],
                [0.505, 0.502, 0.235, 0.367],
              ];
              card(x, 1.834, z + 0.046, col - 0.14, 1.027, store, cut[(j + (side > 0 ? 0 : 1)) % 4]);
            }
          }
        }
        break;
      case '05-maquinaria':
        if (f.w > 15) break;
        if (f.address?.includes('Huertas'))
          card(-1.087, 1.464, 0.147, 4.04, 2.426, store, [0.504, 0.505, 0.493, 0.392]);
        else
          for (const i of [-1, 1])
            for (let j = 0; j < 3; j++) {
              const slice: Cut[] = [
                [0.502, 0.01, 0.492, 0.39],
                [0.53, 0.61, 0.447, 0.232],
                [0.01, 0.538, 0.488, 0.326],
              ];
              card(
                2.137 * i,
                1.193 + j * 0.568,
                0.172,
                1.481,
                0.526,
                store,
                slice[(j + (i > 0 ? 1 : 0)) % 3],
              );
            }
        break;
      case 'jdc-gallery':
        for (const i of [-1, 1]) {
          const x = i * f.w * 0.307;
          card(
            x,
            1.581,
            0.144,
            f.w * 0.334,
            2.391,
            studio + 'salon-jdc.webp',
            i < 0 ? [0, 0.05, 0.59, 0.9] : [0.38, 0.05, 0.62, 0.9],
          );
          card(
            x + i * 0.54,
            1.319,
            0.182,
            0.889,
            1.848,
            store,
            i > 0 ? [0.022, 0.51, 0.47, 0.473] : [0.506, 0.01, 0.478, 0.472],
            true,
          );
        }
        break;
      case 'panelex':
        for (const i of [-1, 1])
          card(
            i * f.w * 0.316,
            2.923,
            0.292,
            f.w * 0.238,
            2.584,
            i < 0 ? studio + 'almacen-panelex.webp' : catalog + 'panelex-teja.webp',
          );
        break;
      case 'precios-locos':
        for (let i = 0; i < 3; i++)
          card(
            1.154 + (i - 3) * 0.661,
            1.298,
            0.194,
            0.607,
            0.771,
            catalog + (i === 1 ? 'corbero' : 'bosch') + '.webp',
          );
        card(-3.294, 1.753, 0.179, 0.646, 0.865, store, [0.226, 0.074, 0.2, 0.348]);
        break;
      case 'zonasport':
        for (const i of [-1, 1])
          card(
            f.w * 0.289 * i,
            1.524,
            0.152,
            1.977,
            1.704,
            store,
            i < 0 ? [0.014, 0.003, 0.48, 0.39] : [0.508, 0, 0.485, 0.485],
          );
        break;
      case 'autoescuela-agora':
        if (f.town === 0) {
          card(1.054, 1.169, 0.169, 0.714, 0.559, studio + 'golf-agora.webp');
          card(
            1.471,
            1.342,
            0.126,
            1.633,
            2.28,
            '/estudio/agora-montijo.webp',
            [0.618, 0.392, 0.18, 0.444],
          );
        } else {
          card(
            -f.w * 0.248 + 1.238,
            1.704,
            0.171,
            2.782,
            2.39,
            catalog + 'agora-puebla.webp',
            [0.506, 0.231, 0.483, 0.609],
          );
          card(-f.w * 0.248 + 1.544, 0.682, 0.244, 0.63, 0.403, studio + 'golf-agora.webp');
        }
        break;
    }
  }
  if (!cells.length) return;
  const cols = Math.ceil(Math.sqrt(cells.length)),
    rows = Math.ceil(cells.length / cols);
  const side = Math.min(mobile ? 354 : 538, Math.floor(2048 / cols));
  const sheet = document.createElement('canvas');
  sheet.width = cols * side;
  sheet.height = rows * side;
  const ctx = sheet.getContext('2d');
  if (!ctx) return;
  const map = new T.CanvasTexture(sheet);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const loaded = new Map<string, HTMLImageElement>();
  for (const url of new Set(cells.map((cell) => cell.url))) {
    const img = new Image();
    loaded.set(url, img);
    img.onload = () => {
      cells.forEach(({ url: id, cut: [a, b, w, h], ratio, rot }, idx) => {
        if (id !== url) return;
        const sw = w * img.naturalWidth,
          sh = h * img.naturalHeight;
        const fit = rot ? 1 / ratio : ratio;
        const u = Math.min(sw, sh * fit),
          v = Math.min(sh, sw / fit);
        ctx.save();
        ctx.translate(side * ((idx % cols) + 0.5), side * (Math.floor(idx / cols) + 0.5));
        if (rot) ctx.rotate(-Math.PI * 0.5);
        ctx.drawImage(
          img,
          a * img.naturalWidth + (sw - u) * 0.5,
          b * img.naturalHeight + (sh - v) * 0.5,
          u,
          v,
          -side * 0.5,
          -side * 0.5,
          side,
          side,
        );
        ctx.restore();
      });
      map.needsUpdate = true;
    };
    img.src = url;
  }
  map.addEventListener('dispose', () => {
    for (const image of loaded.values()) image.onload = null;
    loaded.clear();
  });
  const g = new T.BufferGeometry(),
    pairs: number[] = [];
  for (let i = 0; i < uv.length; i += 3) {
    const n = uv[i];
    pairs.push(
      ((n % cols) + 0.006 + uv[i + 1] * 0.988) / cols,
      1 - (Math.floor(n / cols) + 0.994 - uv[i + 2] * 0.988) / rows,
    );
  }
  g.setIndex(ids);
  g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new T.Float32BufferAttribute(pairs, 2));
  g.computeVertexNormals();
  const material = new T.MeshStandardMaterial({
    map,
    roughness: 0.677,
    alphaTest: 0.55,
    polygonOffset: true,
    polygonOffsetUnits: -1,
  });
  material.onBeforeCompile = (shader) => {
    shader.uniforms.windowDusk = night;
    shader.fragmentShader =
      'uniform float windowDusk;\n' +
      shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',
        '#include <emissivemap_fragment>\n totalEmissiveRadiance+=diffuseColor.rgb*(.081+.276*windowDusk);',
      );
  };
  const display = new T.Mesh(g, material);
  display.name = 'Exposición · Catálogo del comercio';
  display.receiveShadow = true;
  masks?.indexed(display, slices);
  return display;
}
