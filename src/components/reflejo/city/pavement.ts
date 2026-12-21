import type { Part } from './types';
import type { Piece } from '../ground';
import type { Contact } from '../contact';

// One 20 cm sample per square, stored in millimetres. This field is for
// permanent, low, decorative paving only. Props, stairs, decks and bridges
// retain their own live collision; a broken slab never leaves a ghost step.
const samples = 5;
const ceiling = 0.18;
const margin = 3;

function covers(p: Part, dependent: boolean) {
  if (p.rx || p.rz || p.motion || p.h < 0.018 || p.y + p.h * 0.5 > ceiling || p.y + p.h * 0.5 <= 0)
    return false;
  if (!dependent && (!p.fixed || p.solid !== false)) return false;
  if (
    !p.fixed &&
    p.shape !== 'kerb' &&
    p.shape !== 'weatheredPaver' &&
    p.shape !== 'disc' &&
    p.shape !== 'castCover' &&
    p.shape !== 'gully'
  )
    return false;
  if (p.w < 0.24 || p.d < 0.24) return false;
  return (
    !p.shape ||
    p.shape === 'disc' ||
    p.shape === 'cylinder' ||
    p.shape === 'box' ||
    p.shape === 'kerb' ||
    p.shape === 'castCover' ||
    p.shape === 'gully' ||
    p.shape === 'cornerStone' ||
    p.shape === 'weatheredPaver'
  );
}

export function pavement(parts: Part[]): { at(x: number, z: number): number } {
  const slabs: Part[] = [];
  let x0 = Infinity,
    z0 = Infinity,
    x1 = -Infinity,
    z1 = -Infinity;
  for (const p of parts) {
    if (!p.fixed || p.solid !== false || p.motion) continue;
    if (covers(p, false)) slabs.push(p);
    // Road markings cannot carry a body themselves. Their fixed dependent
    // tactile kerbs, however, rise well above the thickness of the paint.
    if (p.extra)
      for (const trim of p.extra) {
        if (covers(trim, true)) slabs.push(trim);
      }
  }
  if (!slabs.length)
    return {
      at() {
        return 0;
      },
    };
  // Bounds include dependents beyond their host (sidewalk on an asphalt
  // strip, for instance). Rasterise oriented slabs in the local frame.
  const plates = slabs.map((p) => {
    const angle = p.ry ?? 0,
      c = Math.cos(angle),
      s = Math.sin(angle);
    const w = p.w * 0.5,
      d = p.d * 0.5;
    const dx = Math.abs(c) * w + Math.abs(s) * d,
      dz = Math.abs(s) * w + Math.abs(c) * d;
    x0 = Math.min(x0, p.x - dx);
    x1 = Math.max(x1, p.x + dx);
    z0 = Math.min(z0, p.z - dz);
    z1 = Math.max(z1, p.z + dz);
    return { p, c, s, w, d, dx, dz };
  });
  const left = Math.floor(x0 * samples) - margin,
    top = Math.floor(z0 * samples) - margin;
  const width = Math.ceil(x1 * samples) - left + margin + 1;
  const depth = Math.ceil(z1 * samples) - top + margin + 1;
  const heights = new Uint8Array(width * depth);
  for (const { p, c, s, w, d, dx, dz } of plates) {
    const value = Math.round((p.y + 0.5 * p.h) * 1000);
    const ax = Math.ceil((p.x - dx) * samples - 1e-6);
    const bx = Math.floor((p.x + dx) * samples + 1e-6);
    const az = Math.ceil((p.z - dz) * samples - 1e-6);
    const bz = Math.floor((p.z + dz) * samples + 1e-6);
    const round = p.shape === 'disc' || p.shape === 'cylinder' || p.shape === 'castCover';
    const aligned = !round && Math.min(Math.abs(c), Math.abs(s)) < 1e-6;
    for (let j = az; j <= bz; j++) {
      const dz = j / samples - p.z;
      let index = (j - top) * width + ax - left;
      for (let i = ax; i <= bx; i++, index++) {
        if (heights[index] >= value) continue;
        if (!aligned) {
          const dx = i / samples - p.x;
          const u = (dx * c - dz * s) / w,
            v = (dx * s + dz * c) / d;
          if (round ? u * u + v * v > 1 : Math.max(Math.abs(u), Math.abs(v)) > 1) continue;
        }
        heights[index] = value;
      }
    }
  }
  return {
    at(x: number, z: number) {
      // A separable quadratic B-spline keeps both position and velocity
      // continuous across cell boundaries. No allocations on the hot path.
      const u = x * samples - left,
        v = z * samples - top;
      const i = Math.round(u),
        j = Math.round(v);
      if (i < 1 || j < 1 || i >= width - 1 || j >= depth - 1) return 0;
      const dx = u - i,
        dz = v - j;
      const a = 0.5 * (0.5 - dx) * (0.5 - dx),
        b = 0.75 - dx * dx,
        c = 1 - a - b;
      const l = 0.5 * (0.5 - dz) * (0.5 - dz),
        m = 0.75 - dz * dz,
        n = 1 - l - m;
      const p = j * width + i;
      const lo = p - width,
        hi = p + width;
      return (
        0.001 *
        (l * (a * heights[lo - 1] + b * heights[lo] + c * heights[lo + 1]) +
          m * (a * heights[p - 1] + b * heights[p] + c * heights[p + 1]) +
          n * (a * heights[hi - 1] + b * heights[hi] + c * heights[hi + 1]))
      );
    },
  };
}

/**
 * The collision step occurs when the leading edge of the body reaches a
 * riser. Draw the body on the continuous incline between consecutive edges.
 * The final tread reaches its actual height before the landing. The caller
 * supplies only live contacts, so destroyed steps make real holes.
 */
export function rampOffset(part: Part, x: number, z: number, reach = 0.32): number {
  if (!part.tread) return 0;
  if (part.annulus) {
    const edge = part.w * 0.5 + reach;
    const run = edge - Math.hypot(part.x - x, part.z - z);
    return part.tread * Math.max(-1, Math.min(0, run / part.annulus - 1));
  }
  const yaw = part.ry ?? 0;
  if (part.rz) {
    // Inclined roof sheets and gangways are contiguous planes. Subtract
    // the AABB high corner, not the top at the centre of the sheet.
    const u = (x - part.x) * Math.cos(yaw) - (z - part.z) * Math.sin(yaw);
    const c = Math.cos(part.rz),
      s = Math.sin(part.rz);
    const halfHeight = 0.5 * (part.h * c + part.w * Math.abs(s));
    return Math.min(0, (u * s) / c + (part.h * 0.5) / c - halfHeight);
  }
  const ascent = (part.x - x) * Math.sin(yaw) + (part.z - z) * Math.cos(yaw);
  const fraction = (ascent + reach) / part.d - 0.5;
  return part.tread * Math.max(-1, Math.min(0, fraction));
}

function gable(part: Part) {
  return part.shape === 'wedge' && !part.rx && !part.rz;
}

function pitched(part: Part) {
  return (part.shape === 'dome' || (part.shape === 'cone' && part.h > 1.3)) && !part.rx && !part.rz;
}

/**
 * The footprint first rejects points outside the eaves. Where a person's
 * centre is just beyond them, the lip still carries their heels at its actual
 * lower edge. Large sloping roofs then follow the visible profile exactly.
 */
export function supportTop(piece: Piece, x: number, z: number) {
  const { part, box } = piece;
  if (part.roof) {
    const m = piece.matrix.elements;
    const plane = part.y + (0.5 * part.h * part.h - (x - part.x) * m[4] - (z - part.z) * m[6]) / m[5];
    return Math.max(box.min.y + m[5], Math.min(box.max.y, plane));
  }
  if (gable(part)) {
    const e = piece.inverse.elements;
    const u = e[0] * x + e[8] * z + e[12];
    return part.y + part.h * Math.max(-0.5, Math.min(0.5, u));
  }
  if (!pitched(part)) return box.max.y;
  const e = piece.inverse.elements;
  const a = e[0] * x + e[8] * z + e[12],
    b = e[2] * x + e[10] * z + e[14];
  const r2 = 4 * (a * a + b * b);
  if (r2 >= 1) return box.min.y;
  const fraction = part.shape === 'dome' ? Math.sqrt(1 - r2) : 1 - Math.sqrt(r2);
  return box.min.y + fraction * (box.max.y - box.min.y);
}

/**
 * A jump into the steep rim must meet the contour at the current foot
 * level. Using the full footprint pushes players off the dome sideways.
 * The gradient gives the normal. Intersect that normal with the appropriate
 * elliptical contour to obtain an exact correction, even on oval roofs.
 */
export function limitSlope(piece: Piece, x: number, z: number, level: number, hit: Contact) {
  const { part, box } = piece;
  if (level < box.min.y) return;
  if (part.roof || gable(part)) {
    let gx: number, gz: number;
    if (part.roof) {
      const m = piece.matrix.elements;
      if (level < box.min.y + m[5]) return;
      gx = -m[4] / m[5];
      gz = -m[6] / m[5];
    } else {
      const e = piece.inverse.elements;
      gx = e[0] * part.h;
      gz = e[8] * part.h;
    }
    const slope = Math.sqrt(gx * gx + gz * gz);
    if (slope < 1e-8) return;
    const top =
      part.y +
      (part.roof ? (0.5 * part.h * part.h) / piece.matrix.elements[5] : 0) +
      gx * (x - part.x) +
      gz * (z - part.z);
    const depth = (top - level) / slope;
    if (depth > 0 && depth < hit.depth) {
      hit.depth = depth;
      hit.x = -gx / slope;
      hit.z = -gz / slope;
    }
    return;
  }
  if (!pitched(part)) return;
  const h = (level - box.min.y) / (box.max.y - box.min.y);
  if (h >= 1) return;
  const e = piece.inverse.elements;
  const a = e[0] * x + e[8] * z + e[12],
    b = e[2] * x + e[10] * z + e[14];
  const r2 = 0.25 * (part.shape === 'dome' ? 1 - h * h : (1 - h) * (1 - h));
  const inside = r2 - a * a - b * b;
  if (inside <= 0) return;
  const gx = a * e[0] + b * e[2],
    gz = a * e[8] + b * e[10];
  const length = Math.sqrt(gx * gx + gz * gz);
  const nx = length > 1e-12 ? gx / length : hit.x,
    nz = length > 1e-12 ? gz / length : hit.z;
  const u = e[0] * nx + e[8] * nz,
    v = e[2] * nx + e[10] * nz;
  const beta = a * u + b * v;
  const depth = inside / (Math.sqrt(beta * beta + inside * (u * u + v * v)) + beta);
  if (depth < hit.depth) {
    hit.x = nx;
    hit.z = nz;
    hit.depth = depth;
  }
}
