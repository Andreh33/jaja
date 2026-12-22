import { railLength, railPoint, stops } from './rail-corridor';
import { riversReady } from './cauces';
import type { Place } from '../controls';
import { field, sector, towns, type Valley, type Block } from './data';
import { coordinate, project, villageIsland, type Camera, type Viewport } from './atlas';
import { districtChart } from './district-chart';
import { drawRoute, type Directions } from './map-route';

function parcelPaths(block: Block) {
  const footprints = [new Path2D(), new Path2D(), new Path2D()];
  for (const row of block[0]) {
    const shape = footprints[row[1] >= 4 ? 2 : row[1] === 2 ? 1 : 0],
      xy = row[6];
    let k = 0;
    for (const end of row[5]) {
      shape.moveTo(xy[2 * k] * 0.01, xy[2 * k + 1] * 0.01);
      for (k++; k < end; k++) shape.lineTo(xy[2 * k] * 0.01, xy[2 * k + 1] * 0.01);
      shape.closePath();
    }
  }

  return footprints;
}

// The same drawing survives every drag, wheel or pinch. Only nearby blocks
// need parcel details. Cache by block so they can be released with the map.
export function cartography(data?: Valley) {
  const district = districtChart();
  const track = new Path2D();
  for (let d = 0; d <= railLength; d += 16) {
    const p = railPoint(d);
    if (d === 0) track.moveTo(p.x, p.z);
    else track.lineTo(p.x, p.z);
  }
  const streets = Array.from({ length: 4 }, () => new Path2D());
  const byName = new Map<string, Path2D>();
  const tiles = new WeakMap<Block, Path2D[]>();
  for (const [t, i, k, xy] of data?.network ?? []) {
    const name = towns[t] + ':' + data!.names[i];
    const path = i < 0 ? undefined : (byName.get(name) ?? new Path2D());
    if (path) byName.set(name, path);
    for (const p of [streets[k], path])
      if (p) {
        p.moveTo(xy[0] * 0.1, xy[1] * 0.1);
        for (let j = 2; j < xy.length; j += 2) p.lineTo(xy[j] * 0.1, xy[j + 1] * 0.1);
      }
  }
  let water: Path2D[] | undefined;
  const labels = data?.streets.slice().sort((a, b) => b[5] - a[5]) ?? [];
  const plazas = data?.plazas ?? [];
  return function draw(canvas: HTMLCanvasElement, v: Viewport, cam: Camera, point: Place, bridge: number, route?: Directions) {
    const ctx = canvas.getContext('2d', { alpha: false });
    if (!ctx || !v.w || !v.h) return;
    const { w, h } = v,
      { scale } = cam;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    if (canvas.width !== Math.round(w * dpr)) canvas.width = Math.round(w * dpr);
    if (canvas.height !== Math.round(h * dpr)) canvas.height = Math.round(h * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#102f3d';
    ctx.fillRect(0, 0, w, h);
    ctx.translate(w / 2, h / 2);
    ctx.scale(scale, scale);
    ctx.translate(-cam.x, -cam.z);
    ctx.fillStyle = '#143d42';
    ctx.fillRect(-12500, -16000, 31250, 32250);
    const hydro = riversReady();
    if (hydro && !water) {
      water = [new Path2D(), new Path2D(), new Path2D()];
      for (const [name, type, width, line, holes] of hydro.rows) {
        if (!((name && (type <= 2 || type >= 4)) || width >= 50)) continue;
        const path = water[type >= 4 ? 2 : type === 1 ? 1 : 0];
        for (const points of [line, ...(holes ?? [])]) {
          path.moveTo(points[0] * 0.1, points[1] * 0.1);
          for (let k = 2; k < points.length; k += 2) path.lineTo(points[k] * 0.1, points[k + 1] * 0.1);
          if (type >= 4) path.closePath();
        }
      }
    }
    if (water) {
      ctx.fillStyle = '#20556a';
      ctx.fill(water[2], 'evenodd');
      ctx.strokeStyle = '#34748a';
      ctx.lineWidth = Math.max(0.9 / scale, 3);
      ctx.stroke(water[0]);
      ctx.strokeStyle = '#388ba2';
      ctx.lineWidth = Math.max(1.7 / scale, 6);
      ctx.stroke(water[1]);
    }
    const step = scale < 0.08 ? 1000 : scale < 0.3 ? 500 : 100;
    const minX = cam.x - w / (2 * scale),
      maxX = cam.x + w / (2 * scale);
    const minZ = cam.z - h / (2 * scale),
      maxZ = cam.z + h / (2 * scale);
    ctx.beginPath();
    for (let i = Math.floor(minX / step); i * step < maxX; i++) {
      ctx.moveTo(i * step, minZ);
      ctx.lineTo(i * step, maxZ);
    }
    for (let i = Math.floor(minZ / step); i * step < maxZ; i++) {
      ctx.moveTo(minX, i * step);
      ctx.lineTo(maxX, i * step);
    }
    ctx.strokeStyle = '#a5dacf18';
    ctx.lineWidth = 0.6 / scale;
    ctx.stroke();

    if (data && scale > 0.29) {
      for (let i = field(minX) - 1; i <= field(maxX) + 1; i++) {
        for (let j = field(minZ) - 1; j <= field(maxZ) + 1; j++) {
          const block = data.tiles[sector(i, j)];
          if (!block || !block[0].length) continue;
          let batch = tiles.get(block);
          if (!batch) {
            batch = parcelPaths(block);
            tiles.set(block, batch);
          }
          for (let k = 0; k < 3; k++) {
            ctx.fillStyle = ['#285054', '#40615b', '#6c725d'][k];
            ctx.fill(batch[k]);
            if (scale > 0.57) {
              ctx.lineWidth = 0.48 / scale;
              ctx.strokeStyle = '#143d42';
              ctx.stroke(batch[k]);
            }
          }
        }
      }
    }
    const focus = byName.get(point.zone + ':' + point.name);
    ctx.lineJoin = ctx.lineCap = 'round';
    const overview = scale < 0.2;
    if (minX < 350 && maxX >= -222 && minZ < 164 && maxZ > -176) district(ctx, bridge, scale);
    for (const i of [3, 0, 2, 1, 4]) {
      const path = i === 4 ? focus : streets[i];
      if (!path) continue;
      const strokes = overview ? [0.67, 1.55, 1, 0.6, 3] : [0.83, 1.6, 0.9, 0.83, 3];
      ctx.lineWidth = Math.max(strokes[i] / scale, [4.3, 7, 3.8, 2, 8][i]);
      ctx.strokeStyle = ['#7b9f96', '#d2ccb1', '#c3966a', overview ? '#3c655f' : '#46726b', '#ffd064'][i];
      ctx.stroke(path);
    }
    if (minZ < -1100 && maxZ > -1550 && minX < 6100 && maxX > 1700) {
      ctx.save();
      ctx.lineCap = 'butt';
      ctx.lineWidth = Math.max(2.4 / scale, 3.8);
      ctx.strokeStyle = '#1b3135';
      ctx.stroke(track);
      ctx.lineWidth = Math.max(1.12 / scale, 1.9);
      ctx.strokeStyle = '#ffe2a6';
      ctx.setLineDash([6 / scale, 4 / scale]);
      ctx.stroke(track);
      ctx.restore();
      for (const stop of stops) {
        ctx.beginPath();
        ctx.arc(stop.x, stop.z, Math.max(3.1 / scale, 3.3), 0, Math.PI * 2);
        ctx.fillStyle = '#ffbf4d';
        ctx.fill();
      }
    }
    ctx.fillStyle = '#fae1ac';
    for (const p of plazas) {
      ctx.beginPath();
      ctx.arc(p.at[0], p.at[1], 19, 0, Math.PI * 2);
      ctx.fill();
    }
    if (
      data &&
      scale > 0.2 &&
      Math.abs(cam.x - 6172) < (w * 0.5) / scale + 15 &&
      Math.abs(cam.z - 3040) < (h * 0.5) / scale + 8
    )
      villageIsland(ctx);
    if(route)drawRoute(ctx,route,scale);
    if (scale > 0.31 && data) {
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.font = '500 11px system-ui';
      ctx.textBaseline = 'middle';
      ctx.textAlign = 'center';
      const pin = project(cam, v, coordinate(point));
      const used = [
        [pin.x, pin.z - 34, 119, 51],
        [w - 40, h - 63, 39, 65],
        [46, h - 26, 65, 21],
        [w - 45, 24, 40, 26],
      ];
      if (minX < 830 && maxX > 400 && minZ < 87 && maxZ > 87) {
        const a = project(cam, v, { x: Math.max(367, Math.min(718, cam.x)), z: 87 });
        ctx.fillStyle = '#f9ebce';
        ctx.fillText('Puente de Levante', a.x, a.z - 17);
        used.push([a.x, a.z - 17, 75, 14]);
      }
      for (const [, index, x, z] of labels) {
        if (x < minX || x > maxX || z < minZ || z > maxZ || data.names[index] === point.name) continue;
        const text = data.names[index]
          .replace(/ \(Barbaño\)$/, '')
          .replace(/^Calle /, 'C. ')
          .replace(/^Avenida /, 'Av. ')
          .replace(/^Plaza /, 'Pza. ');
        const a = w / 2 + (x - cam.x) * scale,
          b = h / 2 + (z - cam.z) * scale,
          r = ctx.measureText(text).width * 0.5 + 7;
        if (
          a < r ||
          a > w - r ||
          b < 21 ||
          b > h - 21 ||
          used.some(([u, v, q, d]) => Math.abs(u - a) < q + r && Math.abs(v - b) < d + 19)
        )
          continue;
        if (
          data.places.some(([, , a, b]) => Math.abs(x - a) * scale < r + 18 && Math.abs(z - b) * scale < 32)
        )
          continue;
        used.push([a, b, r, 16]);
        ctx.lineWidth = 3.25;
        ctx.strokeStyle = '#15373c';
        ctx.strokeText(text, a, b);
        ctx.fillStyle = '#cee1d9';
        ctx.fillText(text, a, b);
      }
    }
  };
}
