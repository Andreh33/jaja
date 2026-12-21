import * as T from 'three';
import { paintSignature, titleOf } from '../brands';
import { finishes } from '../../district/brand-catalog';

// Service colour, nearside advertisement, offside advertisement and rear poster.
// The two local sponsors of Puebla serve the town directly, as does Ágora.
export const services = [
  ['Mérida', 0x943431, 'los-leones-nuptiae', 'los-leones-nuptiae', 'los-leones-nuptiae'],
  ['Montijo', 0x205d61, 'jdc-gallery', 'autos-rs-montijo', '05-maquinaria'],
  ['Badajoz', 0x2d4865, 'panelex', 'my-special-hair', 'panelex'],
  ['Puebla', 0x367760, 'zonasport', 'autoescuela-agora', 'zonasport'],
  ['Ciudad Real', 0x92511e, 'f5-arquitectos', 'quality-homes', 'colegio-santo-tomas'],
] as const;

export function transfers(mobile: boolean) {
  let disposed = false;
  const canvas = document.createElement('canvas'),
    scale = mobile ? 1 : 2;
  canvas.width = 1024 * scale;
  canvas.height = 1024 * scale;
  const c = canvas.getContext('2d')!;
  c.scale(scale, scale);
  const texture = new T.CanvasTexture(canvas);
  texture.colorSpace = T.SRGBColorSpace;
  texture.anisotropy = 4;
  const labels = services.map(() => new T.MeshBasicMaterial({ map: texture, toneMapped: false }));
  const source = new Image();
  function paint(art: boolean) {
    services.forEach(([town, , right, left, tail], i) => {
      const y = i * 198;
      c.fillStyle = '#101510';
      c.fillRect(0, y, 1024, 197);
      c.textAlign = 'left';
      c.textBaseline = 'middle';
      c.font = '700 51px Arial';
      c.fillStyle = '#ffcb70';
      c.fillText('Línea ' + town, 18, y + 47, 472);
      c.fillStyle = '#bddee1';
      c.font = 'bold 27px Arial';
      c.fillText('LATECH', 540, y + 31, 146);
      c.fillStyle = '#d5a25c';
      c.font = 'bold 21px Arial';
      c.fillText('EXPRESO  ·  0' + (i + 1), 540, y + 64, 152);
      c.fillStyle = '#192021';
      for (let j = 0; j < 90; j++) c.fillRect(j * 5.7, y, 0.72, 92);
      for (let j = 0; j < 18; j++) c.fillRect(0, y + j * 5.7, 512, 0.69);
      c.fillStyle = '#e3dece';
      c.fillRect(728, y + 19, 267, 57);
      c.fillStyle = '#245597';
      c.fillRect(728, y + 19, 34, 57);
      c.fillStyle = '#eee';
      c.font = 'bold 23px Arial';
      c.fillText('E', 737, y + 58);
      c.fillStyle = '#152526';
      c.font = 'bold 41px Arial';
      c.fillText(2342 + 871 * i + '  LTC', 774, y + 51, 210);
      for (const [j, id] of [right, left, tail].entries()) {
        const x = j * 340;
        c.fillStyle = finishes[id].back;
        c.fillRect(x, y + 100, 337, 95);
        c.save();
        c.beginPath();
        c.rect(x, y + 100, 337, 95);
        c.clip();
        if (art) {
          c.translate(x, y + 100);
          c.scale(337 / 512, 95 / 88);
          paintSignature(
            c,
            source,
            {
              x: 0,
              y: 0,
              z: 0,
              // Symbol-only logos use the official, wide caption lockup.
              w: ['los-leones-nuptiae', 'zonasport', 'colegio-santo-tomas'].includes(id)
                ? 4.68
                : j === 2
                  ? 3.14
                  : 3.76,
              h: 1,
              d: 0.01,
              brand: id,
              color: '',
              surface: 'steel',
            },
            0,
            0,
          );
        } else {
          c.fillStyle = '#776759';
          c.font = 'bold 24px Arial';
          c.fillText(titleOf(id), x + 14, y + 151, 310);
        }
        c.restore();
      }
    });
    texture.needsUpdate = true;
  }
  paint(false);
  source.onload = () => {
    if (!disposed) paint(true);
  };
  source.src = '/district/reflejo/firmas.webp';
  function signage(i: number) {
    const pos: number[] = [],
      uv: number[] = [],
      indices: number[] = [];
    function panel(
      x: number,
      y: number,
      z: number,
      angle: number,
      w: number,
      h: number,
      u: number,
      v: number,
      a: number,
      b: number,
    ) {
      const start = pos.length / 3,
        cos = Math.cos(angle),
        sin = Math.sin(angle);
      for (const [dx, dy] of [
        [0, 0],
        [1, 0],
        [1, 1],
        [0, 1],
      ]) {
        pos.push(x + cos * (dx - 0.5) * w, y + (dy - 0.5) * h, z - sin * (dx - 0.5) * w);
        uv.push((u + dx * a) / 1024, 1 - (198 * i + v + (1 - dy) * b) / 1024);
      }
      indices.push(start, start + 1, start + 2, start, start + 2, start + 3);
    }
    panel(0, 2.733, 4.876, 0, 2.12, 0.368, 2, 2, 508, 88);
    panel(0, 2.732, -4.879, Math.PI, 1.98, 0.343, 2, 2, 508, 88);
    panel(-1.239, 2.724, 2.567, -Math.PI / 2, 1.56, 0.252, 2, 2, 508, 88);
    panel(0, 0.554, 4.915, 0, 0.564, 0.121, 730, 20, 263, 55);
    panel(0, 0.517, -4.899, Math.PI, 0.564, 0.121, 730, 20, 263, 55);
    panel(-1.235, 0.957, 1.104, -Math.PI / 2, 2.12, 0.556, 3, 102, 330, 91);
    panel(1.235, 0.956, 0, Math.PI / 2, 2.34, 0.622, 343, 102, 330, 91);
    panel(0, 1.537, -4.882, Math.PI, 1.97, 0.63, 683, 102, 330, 91);
    for (const s of [-1, 1]) panel(s * 1.239, 2.724, -3.94, (s * Math.PI) / 2, 0.93, 0.266, 521, 8, 183, 76);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2));
    g.setIndex(indices);
    return new T.Mesh(g, labels[i]);
  }
  return {
    signage,
    dispose() {
      disposed = true;
      source.onload = null;
      texture.dispose();
      for (const mat of labels) mat.dispose();
    },
  };
}
