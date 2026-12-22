import type { Part } from './city';
import type { Yard } from './vega/puebla';

// Keep road paint distinct from pale stone, paving and vertical signs.
// The district reuses its existing block attribute. Vega uses a coat ID.
export const roadInk = 25;
const strips = new WeakSet<Part>();
export function roadStripe(part: Part) {
  strips.add(part);
  return part;
}
export function isRoadStripe(part: Part) {
  return (part.shape === 'wornPaint' && part.map === 'losa') || strips.has(part);
}

export const stopStencil = [
  [[4,6],[1,6],[0,5],[0,4],[1,3],[3,3],[4,2],[4,1],[3,0],[0,0]],
  [[0,6],[4,6],[2,6],[2,0]],
  [[0,1],[0,5],[1,6],[3,6],[4,5],[4,1],[3,0],[1,0],[0,1]],
  [[0,0],[0,6],[3,6],[4,5],[4,4],[3,3],[0,3]],
];


// A painted rectangle needs its upper face only. Otherwise the sides of
// long parking lines can cut through a grade change or cast thin shadows.
export function paintBar(yard: Yard, x: number, y: number, z: number, w: number, d: number, color: number) {
  const a = x - w * .5, b = x + w * .5, u = z - d * .5, v = z + d * .5;
  yard.quad([a,y,v], [b,y,v], [b,y,u], [a,y,u], color, roadInk);
}

// contours.ts displaces vertices on a world-aligned 10 m grid. A single
// car park polygon can span twelve cells and hide its own parking lines.
// Clip only low horizontal faces of painted lots to cell boundaries,
// preserving the original index slots and each material's vertex format.
export function gradeLot(yard: Yard, x: number, z: number, yaw = 0) {
  const { pos, ids, material, normal, tone } = yard;
  if (!material.includes(roadInk)) return;
  const c = Math.cos(yaw), s = Math.sin(yaw);
  const coord = (i: number, east: boolean) => east
    ? x + c * pos[3 * i] + s * pos[3 * i + 2]
    : z - s * pos[3 * i] + c * pos[3 * i + 2];
  const interpolate = (i: number, j: number, t: number) => {
    const n = material.length;
    material.push(material[i]);
    for (let k = 0; k < 3; k++) {
      const a = i * 3 + k, b = j * 3 + k;
      pos.push(pos[a] + (pos[b] - pos[a]) * t);
      normal.push(normal[a]);
      tone.push(tone[a] + (tone[b] - tone[a]) * t);
    }
    return n;
  };
  function cut(path: number[], east: boolean, emit: (p: number[]) => void) {
    const coords = path.map(i => coord(i, east));
    const lo = Math.min(...coords), hi = Math.max(...coords);
    for (let line = 10 * Math.ceil((lo + .0001) / 10); line < hi - .0001; line += 10) {
      const before: number[] = [], after: number[] = [];
      let j = path[path.length - 1], a = coord(j, east) - line;
      for (const i of path) {
        const b = coord(i, east) - line;
        if ((a < -.0001 && b > .0001) || (a > .0001 && b < -.0001)) {
          const n = interpolate(j, i, a / (a - b));
          before.push(n);
          after.push(n);
        }
        if (b <= .0001) before.push(i);
        if (b >= -.0001) after.push(i);
        j = i;
        a = b;
      }
      emit(before);
      path = after;
    }
    emit(path);
  }
  const short = (i: number, j: number) =>
    Math.abs(pos[i * 3] - pos[j * 3]) < 5 && Math.abs(pos[i * 3 + 2] - pos[j * 3 + 2]) < 5;
  const end = ids.length;
  for (let i = 0; i < end; i += 3) {
    const a = ids[i], b = ids[i + 1], d = ids[i + 2];
    const y = pos[3 * a + 1];
    if (y < .02 || y > .165 || normal[3 * a + 1] < .99 || y !== pos[3 * b + 1] || y !== pos[3 * d + 1]) continue;
    if (short(a,b) && short(b,d) && short(d,a)) continue;
    let at = i;
    cut([a,b,d], true, strip => cut(strip, false, face => {
      for (let k = 2; k < face.length; k++) {
        ids[at] = face[0];
        ids[at + 1] = face[k - 1];
        ids[at + 2] = face[k];
        at = ids.length;
      }
    }));
  }
}

// The coordinates are metres on the road surface. Wind, time and the
// camera don't move the chips. Fade each scale before it can sparkle.
export const roadWear = `
float pigmentChip(vec2 cell) {
  vec3 h=fract(cell.xyx*vec3(.1031,.11369,.13787));
  h+=dot(h,h.yzx+19.19);
  return fract((h.x+h.z)*h.y);
}
vec3 trafficPaint(vec3 enamel, vec2 metres) {
  float pixel=max(.0001,length(fwidth(metres)));
  vec2 p=mat2(.923,.385,-.385,.923)*metres;
  vec3 detail=1.-smoothstep(vec3(.004,.023,.081),vec3(.024,.084,.25),vec3(pixel));
  float grit=pigmentChip(floor(p*82.));
  float flake=pigmentChip(floor(p*22.+grit*.61*detail.x));
  float scar=pigmentChip(floor((p.yx+p*.16)*vec2(4.76,8.31)+.49*flake*detail.y));
  float rub=smoothstep(.57,.84,.42*scar+.38*flake+.20*grit);
  float erosion=.175+.232*(scar-.5)*detail.z+.238*(flake-.5)*detail.y;
  erosion+=.134*(grit-.5)*detail.x+.61*rub*detail.x;
  vec3 tar=vec3(.083,.081,.086)*(.917+.17*grit*detail.x);
  return mix(enamel,tar,clamp(erosion,.024,.944));
}
`;
