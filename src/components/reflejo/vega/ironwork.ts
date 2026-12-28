import { cutsFor, retained } from './revestimiento';
import { boundaryCode } from './medianeras';
import { casaPozoquebrao } from './casa-pozoquebrao';
import type { Bay } from './fracture';
import { opening } from './access';
import { porch, sanAntonio } from './paso-san-antonio';
import { accessSign } from './senales-acceso';
import type { Batch } from './geometry';
import { edge, valleyReady, type Lane, type Shell } from './data';

const segments = 18;
const ring = Array.from({ length: segments }, (_, i) => {
  const angle = (-2 * Math.PI * i) / segments;
  return [Math.cos(angle), Math.sin(angle)];
});
const black = 0x1d1c1c,
  cast = 0x494442,
  lip = 0x777069;

function lid(b: Batch, x: number, z: number, y: number, ox: number, oz: number) {
  // 68 cm socket, 59 cm lid. Nested discs are cheaper than separate annuli.
  // The bevel catches the sky on one side and darkens on the opposite edge.
  const disc = (radius: number, rise: number, colour: number, bevel = 0) => {
    const k = b.pts.length / 3;
    for (let i = 0; i < segments; i++) {
      const [u, v] = ring[i];
      b.point(x + u * radius, y + rise, z + v * radius, colour, u, v, 16, 1 + bevel * (v - u));
      if (i > 1) b.ids.push(k, k + i - 1, k + i);
    }
  };
  disc(0.34, 0.0015, black);
  disc(0.328, 0.0026, lip, 0.32);
  disc(0.309, 0.0037, black);
  disc(0.295, 0.0048, cast, 0.14);
  // Drain slots and twin lifting holes turn with the direction of the street.
  const dx = (ox + oz) * 0.707107,
    dz = (oz - ox) * 0.707107;
  for (let i = -4; i <= 4; i++) {
    const h = Math.sqrt(0.063 - i * i * 0.00325);
    for (let s = -1; s <= 1; s += 2) {
      const u = x - i * 0.057 * dz,
        v = z + i * 0.057 * dx;
      b.strip(
        u + dx * 0.028 * s,
        v + dz * 0.028 * s,
        u + dx * h * s,
        v + dz * h * s,
        y + 0.0061,
        0.019,
        black,
      );
    }
  }
  for (const s of [-1, 1]) {
    const u = x + s * dx * 0.27,
      v = z + s * dz * 0.27;
    b.strip(u - dz * 0.042, v + dx * 0.042, u + dz * 0.042, v - dx * 0.042, y + 0.0062, 0.025, black);
  }
}

function grate(b: Batch, x: number, z: number, y: number, dx: number, dz: number) {
  // 56 × 31 cm curb inlet, seven cross ribs and one continuous spine.
  const band = (length: number, width: number, rise: number, colour: number) =>
    b.strip(x - dx * length, z - dz * length, x + dx * length, z + dz * length, y + rise, width, colour);
  band(0.28, 0.31, 0.0016, black);
  band(0.266, 0.289, 0.0028, lip);
  band(0.244, 0.242, 0.004, black);
  for (let i = -3; i <= 3; i++) {
    const u = x + dx * i * 0.061,
      v = z + dz * i * 0.061;
    b.strip(u - dz * 0.121, v + dx * 0.121, u + dz * 0.121, v - dx * 0.121, y + 0.0052, 0.026, 0x615c58);
  }
  band(0.244, 0.028, 0.0064, 0x625e59);
}

export function ironwork(b: Batch, road: Lane) {
  const [ax, az, bx, bz, width, kind, street, town, quiet] = road;
  // Never use footpaths, dirt, the harbour connector, unnamed roads or the
  // protected approaches to squares. Work inside the asphalt, not on patios.
  if (quiet || kind > 1 || street < 0 || town === 2) return;
  // M37, M50 and P55. These garage entrances use the same height as
  // the slab at the door. The square grates sit on the drainage course.
  if (ax===361750 && az===-80032 && bx===361594)
    return grate(b,3616.86,-802.94,.075,-.237,-.972);
  if (ax===330147 && az===-79628 && bx===332051)
    return lid(b,3319.01,-812.48,.075,.715,-.699);
  if (ax===288716 && az===78044 && bx===288038) {
    grate(b,2885.37,772.27,.075,-.218,-.976);
    return lid(b,2884.24,771.85,.075,-.218,-.976);
  }
  if (width < 380) return;
  const length = Math.hypot(bx - ax, bz - az);
  if (length < 1580) return;
  let hash = Math.imul(ax ^ bz, 0x7feb352d) ^ Math.imul(az ^ bx, 0x846ca68b);
  hash = (hash ^ (hash >>> 16)) >>> 0;
  if ((hash & 255) >= 104) return;
  const data = valleyReady();
  if (data && /plaz|puente|glorieta|rotonda|carretera/i.test(data.names[street])) return;
  const circle = (hash & 255) < 33;
  const dx = (bx - ax) / length,
    dz = (bz - az) / length;
  const sign = hash & 256 ? -1 : 1;
  // 44–56% keeps clear of the 3.10–5.15 m crossing at the segment start.
  // On avenues, the painted shoulder is at w/2 − 24 cm, so move the
  // inlet inboard. The circular lid stays well clear of the centre dashes.
  const along = 0.44 + ((hash >>> 9) & 255) * (0.12 / 255);
  const inset = kind === 1 && width > 575 ? 0.514 : 0.193;
  const across = sign * (circle ? width * 0.00216 : width * 0.005 - inset);
  const x = (ax + along * (bx - ax)) * 0.01 - across * dz;
  const z = (az + along * (bz - az)) * 0.01 + across * dx;
  if (data?.places.some(([, , u, v]) => (x - u) ** 2 + (z - v) ** 2 < 64)) return;
  const y = kind === 1 ? 0.024 : 0.02;
  if (circle) lid(b, x, z, y, dx, dz);
  else grate(b, x, z, y, dx, dz);
}

// Exterior returns only. A party wall is left blind; inventing extra doors
// and windows here would place them against the neighbouring house. These
// are short courses of render, zinc caps and pilasters no thicker than 9 cm.
// Bake them in the existing static tile, not one draw per roof or gutter.
export function returns(b: Batch, row: Shell, lost?: readonly Bay[], noRoof = false) {
  const [height, kind, , , seed, ends, , , fronts] = row;
  // The wall at Cruz / El Romero has a sign but no window fronts.
  accessSign(b,row,lost);
  if (kind >= 4 || !fronts.length || height < 290 || casaPozoquebrao(seed)) return;
  if (sanAntonio(row)) porch(b,lost,noRoof);
  const n = ends[0],
    h = height * 0.01;
  const industrial = kind === 1;
  for (let i = 0; i < n; i++) {
    if (opening(row, i) || fronts.some(([j]) => j === i)) continue;
    const adjacent = fronts.some(([j]) => (j + 1) % n === i || (i + 1) % n === j);
    if (!adjacent && !industrial) continue;
    const face = edge(row, i, (i + 1) % n);
    if (face.w < (industrial ? 5.2 : 6.6)) continue;
    const hash = Math.imul(seed + i, 0x7feb352d) >>> 0;
    const nx = Math.sin(face.yaw),
      nz = Math.cos(face.yaw);
    const half = face.w * 0.5 - 0.024;
    const cuts = lost ? cutsFor({ ...face, edgeId: i }, lost) : [];
    const course = (
      at: number,
      width: number,
      y: number,
      top: number,
      offset: number,
      col: number,
      material: number,
      shade: number,
      light: number,
    ) => {
      const x = face.x + nx * offset,
        z = face.z + nz * offset;
      const a = at - width * 0.5,
        q = at + width * 0.5;
      if (noRoof && y >= h - 0.227) return;
      const parts = cuts.length ? retained(cuts, at, (top + y) * 0.5, width, top - y, true) : true;
      if (parts === true)
        b.wall(x + a * nz, z - a * nx, x + q * nz, z - q * nx, y, top, col, material, shade, light);
      else if (parts)
        for (const p of parts) {
          const ao = (v: number) => shade + ((light - shade) * (v - y)) / (top - y);
          b.wall(
            x + p.left * nz,
            z - p.left * nx,
            x + p.right * nz,
            z - p.right * nx,
            p.bottom,
            p.top,
            col,
            material,
            ao(p.bottom),
            ao(p.top),
            p.left - a,
            p.bottom - y,
          );
        }
    };
    const zinc = industrial ? 0x797e7a : 0x948476;
    // Keep projecting plinths in the same wash as the wall behind them.
    const detail = boundaryCode(seed,i);
    const wash = detail===1 ? 0x395886 : detail===2 || detail===6 ? 0xdcd6bc
      : detail===5 ? 0xb9a494 : undefined;
    const stone = wash ?? (industrial ? 0xa39e90 : hash & 1 ? 0xa29483 : 0xa9a499);
    const width = 2 * half;
    const plinth = 0.39 + 0.013 * (hash % 23);
    course(0, width, 0.041, plinth, 0.021, stone, wash ? 31 : 14, 0.309, 0.914);
    course(0, width, plinth, plinth + 0.037, 0.033, wash ?? zinc, wash ? 31 : 5, 0.49, 1.07);
    course(0, width, h - 0.226, h - 0.062, 0.026, 0xb7a998, 0, 0.917, 0.347);
    course(0, width, h - 0.066, h + 0.009, 0.053, zinc, 5, 0.539, 0.956);
    if (industrial) {
      // Divide the long corrugated gable into structural bays.
      const m = Math.max(2, Math.min(7, Math.round(width / 5.8)));
      for (let j = 1; j < m; j++) {
        const at = (j / m - 0.5) * width;
        course(at, 0.181, 0.046, h - 0.072, 0.043, 0x75797c, 5, 0.355, 0.653);
        course(at + 0.014, 0.127, 0.054, h - 0.078, 0.064, 0xd3cfc6, 5, 0.576, 1.147);
      }
    } else if (width > 9.17 && h > 4.12) {
      const x = (hash & 4 ? -1 : 1) * (half - 0.262);
      if (!noRoof && retained(cuts, x, h * 0.5, 0.1, h, false))
        b.column(
          face.x + nx * 0.071 + x * nz,
          face.z + nz * 0.071 - x * nx,
          0.105,
          h - 0.213,
          0.047,
          0.041,
          zinc,
          5,
          5,
        );
      if (h > 7.8 && hash % 3 !== 0) {
        const band = h / Math.max(2, row[3]);
        course(0, width, band - 0.088, band + 0.062, 0.019, 0xbbae9d, 6, 0.645, 0.959);
      }
    }
  }
}
