import { cutsFor, retained } from './revestimiento';
import type { Front } from './facades';
import { returns } from './ironwork';
import { exposed, walls } from './access';
import { hogar, caidas } from './hogar';
import { reveal, soffit } from './reveal';
import * as T from 'three';
import { Batch, building, wallPaint, frontage, type Textures } from './geometry';
import { facades } from './facades';
import type { Plan, Failure, Bay } from './fracture';
import { edge, segments, type Valley } from './data';
import type { streetscape } from './after-rain';
import { windowPrints } from './window-prints';
import { showWindows } from './dealership';

const { min, max, sin, cos, sqrt, abs, hypot } = Math;
export type Scar = { plan: Plan; state: Failure; hits: Set<number> };
export type Dust = (at: T.Vector3, strength: number, roof: boolean, parts: Bay[]) => void;
type Drop = { start: number; end: number; tick: (time: number) => void; free: () => void };
const stone = [0xa86a4b, 0xb9987e, 0x765040, 0xb7a58d, 0xc1bba8, 0xbaa994, 0xa35239];
const roof = [0x9d4731, 0x874631, 0xc46b49, 0x894637, 0xb4644b, 0x8c4a34];
const position = new T.Vector3(),
  scale = new T.Vector3();
const q = new T.Quaternion(),
  m = new T.Matrix4(),
  angles = new T.Euler();
function chip(wet: T.IUniform<number>, mobile: boolean) {
  // All four profiles share their topology. Choose the silhouette in the vertex
  // shader so mortar, brick, tile and stone stay in the same instanced draw.
  type Vec = [number, number, number];
  const wedge: Vec[] = [
    [-0.99, -0.48, -0.64],
    [-0.69, -0.61, 0.91],
    [0.41, -0.49, 0.74],
    [0.96, -0.54, -0.22],
    [0.42, -0.47, -0.81],
    [-0.71, 0.31, -0.42],
    [-0.42, 0.78, 0.26],
    [0.32, 0.62, 0.49],
    [0.84, 0.337, -0.25],
    [0.186, 0.85, -0.54],
  ];
  const brick: Vec[] = [
    [-0.94, -0.66, -0.81],
    [-0.97, -0.66, 0.84],
    [0.72, -0.66, 0.86],
    [0.97, -0.66, 0.58],
    [0.72, -0.66, -0.76],
    [-0.96, 0.68, -0.81],
    [-0.91, 0.73, 0.85],
    [0.47, 0.72, 0.74],
    [0.859, 0.57, 0.27],
    [0.71, 0.35, -0.64],
  ];
  const shard: Vec[] = [
    [-0.97, -0.64, -0.91],
    [-0.75, -0.39, 0.86],
    [-0.54, -0.62, 0.92],
    [0.78, -0.62, 0.137],
    [0.99, -0.49, -0.54],
    [-0.746, 0.74, -0.594],
    [-0.65, 0.44, 0.28],
    [-0.49, 0.375, 0.561],
    [0.669, 0.11, 0.08],
    [0.836, -0.127, -0.456],
  ];
  const tile: Vec[] = [
    [-0.94, -0.39, -0.76],
    [-0.95, -0.56, 0.54],
    [0.39, -0.51, 0.94],
    [0.783, -0.36, 0.71],
    [0.97, -0.514, -0.84],
    [-0.94, 0.063, -0.76],
    [-0.95, -0.093, 0.54],
    [0.39, -0.043, 0.94],
    [0.783, 0.109, 0.71],
    [0.97, -0.032, -0.84],
  ];
  function shape(profile: Vec[], panel = false) {
    const verts: number[] = [];
    const p = (i: number) => profile[i];
    function tri(i: number, j: number, k: number) {
      for (const v of [p(i), p(j), p(k)]) {
        if (panel) verts.push(v[0] * 0.505, -v[2] * 0.551, v[1] * 0.642);
        else verts.push(...v);
      }
    }
    for (let i = 0; i < 5; i++) {
      const n = (i + 1) % 5;
      tri(i, n, n + 5);
      tri(i, n + 5, i + 5);
    }
    for (let i = 1; i < 4; i++) {
      tri(0, i + 1, i);
      tri(5, i + 5, i + 6);
    }
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(verts, 3));
    g.computeVertexNormals();
    return g;
  }
  function geometry(panel = false) {
    const g = shape(panel ? brick : wedge, panel);
    // Signed normalized bytes hold the extra positions and face normals.
    // 13 vertex inputs including instancing on both desktop and mobile.
    for (const [index, profile] of (panel ? [brick, wedge, shard] : [brick, shard, tile]).entries()) {
      const other = shape(profile, panel);
      for (const key of ['position', 'normal']) {
        const values = other.getAttribute(key).array;
        const packed = Int8Array.from(values, (v) => Math.round(v * 127));
        g.setAttribute(key + index, new T.Int8BufferAttribute(packed, 3, true));
      }
      other.dispose();
    }
    g.boundingSphere = new T.Sphere(new T.Vector3(), panel ? 1.06 : 1.689);
    return g;
  }
  const material = new T.MeshStandardMaterial({ roughness: 0.947, side: T.DoubleSide });
  material.customProgramCacheKey = () => (mobile ? 'vega-chips-m2' : 'vega-chips-2');
  material.onBeforeCompile = (shader) => {
    shader.uniforms.dampMortar = wet;
    const varying = 'varying vec3 brokenSite; varying vec3 brokenTint;\n';
    shader.vertexShader =
      varying +
      `
    attribute vec3 position0,position1,position2,normal0,normal1,normal2;
    ` +
      shader.vertexShader
        .replace(
          '#include <beginnormal_vertex>',
          `
      #include <beginnormal_vertex>
      vec3 sizes=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
      float seed=fract(dot(instanceColor,vec3(19.73,37.31,55.321)));
      bool barrel=sizes.y<sizes.x*.266;
      vec3 debrisPoint=position;
      if(barrel){debrisPoint=position2;objectNormal=normal2;}
      else if(seed<.34){debrisPoint=position0;objectNormal=normal0;}
      else if(seed<.653){debrisPoint=position1;objectNormal=normal1;}
      // Contact darkening is strongest on the underside and fades towards
      // the broken lip. Projections are in metres and follow the tumbling face.
      vec3 local=abs(objectNormal);
      vec3 st=debrisPoint*sizes;
      brokenSite=local.y>max(local.x,local.z)?vec3(st.xz,seed):local.x>local.z?vec3(st.zy,seed):vec3(st.xy,seed);
      brokenTint=vec3(.69+.336*smoothstep(-.58,.59,debrisPoint.y),local.y,barrel?1.:0.);
    `,
        )
        .replace('#include <begin_vertex>', 'vec3 transformed=debrisPoint;');
    shader.fragmentShader =
      varying +
      `
      uniform float dampMortar;
      float flake(vec2 p){
        vec3 h=fract(p.xyx*vec3(.143,.113,.156));
        h+=dot(h,h.yzx+17.169);
        return fract((h.x+h.y)*h.z);
      }
      float aggregate(vec2 p) {
        vec2 i=floor(p),f=fract(p);
        f=f*f*(3.-2.*f);
        return mix(mix(flake(i),flake(i+vec2(1.,0.)),f.x),
                   mix(flake(i+vec2(0.,1.)),flake(i+1.),f.x),f.y);
      }
    ` +
      shader.fragmentShader
        .replace(
          '#include <color_fragment>',
          `
      #include <color_fragment>
      vec2 site=brokenSite.xy+brokenSite.z*13.38;
      vec2 gravel=mat2(.825,.565,-.565,.825)*site*176.;
      vec2 band=fwidth(gravel);
      float nearChip=1.-smoothstep(.59,1.21,max(band.x,band.y));
      float grains=aggregate(gravel);
      float vein=aggregate(site*41.76+grains*.527);
      float flint=smoothstep(.69,.91,grains);
      vec3 mineral=mix(vec3(.74,.611,.456),vec3(.312,.248,.197),vein);
      vec3 tint=diffuseColor.rgb;
      tint=mix(tint,mineral,.081+.098*(1.-brokenTint.y));
      tint*=.88+.219*vein+nearChip*(.416*(grains-.5)+.622*flint);
      if(brokenTint.z>.5){
        float rib=abs(fract(site.x*7.7)-.5);
        tint*=1.+nearChip*(.158*smoothstep(.24,.42,rib)-.202*(1.-smoothstep(.031,.094,rib)));
      }
      diffuseColor.rgb=tint*brokenTint.x*(1.-.196*dampMortar);
    `,
        )
        .replace(
          '#include <roughnessmap_fragment>',
          `
      #include <roughnessmap_fragment>
      roughnessFactor=clamp(.961-.348*dampMortar+.082*(grains-.5)*nearChip,.42,1.);
    `,
        );
    if (!mobile)
      shader.fragmentShader = shader.fragmentShader.replace(
        '#include <normal_fragment_maps>',
        `
      #include <normal_fragment_maps>
      vec2 micro=vec2(dFdx(grains),dFdy(grains));
      normal=normalize(normal+vec3(micro*nearChip*.713,0.));
    `,
      );
  };
  return { raw: geometry(), panel: geometry(true), crushed: material };
}
export function flooring(batch: Batch, row: Plan['row'], collapsed: boolean) {
  const floor = batch.pts.length / 3;
  for (let j = 0; j < row[6].length; j += 2) {
    const x = row[6][j] * 0.01,
      z = row[6][j + 1] * 0.01;
    batch.point(
      x,
      0.085,
      z,
      [0xb59171, 0xababa1, 0xbeb9ac, 0x998e84][row[1]],
      x / 1.76,
      z / 1.76,
      [4, 6, 9, 14][row[1]],
      collapsed ? 0.78 : 0.51,
    );
  }
  for (let i = 0; i < row[7].length; i += 3)
    batch.ids.push(floor + row[7][i], floor + row[7][i + 2], floor + row[7][i + 1]);
}
function remaining(plan: Plan, state: Failure, batch: Batch) {
  const { row, cells } = plan;
  const { col, brick } = wallPaint(row);
  const h = row[0] * 0.01;
  if (!state.roof) {
    building(batch, row, true);
    soffit(batch, plan);
  }
  flooring(batch, row, state.roof);
  const lost = cells.filter((c) => state.gone.has(c.key));
  returns(batch, row, lost, state.roof);
  // Cut the original wall runs, including their separate lintel UV origins.
  // A single upper bay can overlap all three runs of an entrance.
  segments(row, (i, j) => {
    const frame = { ...edge(row, i, j), edgeId: i };
    const holes = cutsFor(frame, lost);
    const c = cos(frame.yaw),
      s = sin(frame.yaw);
    walls(row, i, j, (x, z, u, v, base, top) => {
      const w = hypot(u - x, v - z);
      const start = (x - frame.x) * c - (z - frame.z) * s;
      const pieces = retained(holes, start - w * 0.5, (base + top) * 0.5, w, top - base, true);
      if (pieces === true) {
        batch.wall(x, z, u, v, base, top, col, brick ? 2 : 0, 0.51, 1.08);
      } else if (pieces) {
        const light = (y: number) => 0.51 + (0.57 * (y - base)) / (top - base);
        for (const p of pieces) {
          const a = start - p.right,
            b = start - p.left;
          batch.wall(
            x - c * a,
            z + s * a,
            x - c * b,
            z + s * b,
            p.bottom,
            p.top,
            col,
            brick ? 2 : 0,
            light(p.bottom),
            light(p.top),
            a,
            p.bottom - base,
          );
        }
      }
    });
  });
  for (const c of cells.filter((cell) => !state.gone.has(cell.key)).flatMap((cell) => exposed(row, cell))) {
    reveal(batch, c, plan, state, col);
    const dx = cos(c.ry) * c.w * 0.5,
      dz = -sin(c.ry) * c.w * 0.5;
    const nx = sin(c.ry) * c.d,
      nz = cos(c.ry) * c.d;
    const x = c.x + dx,
      z = c.z + dz,
      u = c.x - dx,
      v = c.z - dz,
      y = c.y - 0.5 * c.h,
      t = y + c.h;
    const a = 0.51 + (0.57 * y) / h,
      b = 0.51 + (0.57 * t) / h;
    batch.wall(u - nx, v - nz, x - nx, z - nz, y, t, 0xb6a48b, 0, a * 0.6, b * 0.66);
    batch.wall(x - nx, z - nz, x, z, y, t, 0x9e593e, 2, 0.56, 0.81);
    batch.wall(u, v, u - nx, v - nz, y, t, 0xb26b4d, 2, 0.68, 0.84);
    batch.strip(x, z, u, v, t, c.d, 0x977662, 2, 0, 0, c.d * 0.5);
    if (y > 0.1) batch.strip(x, z, u, v, y, c.d, 0x89503c, 2, 0, 0, c.d * 0.5);
  }
}
export function ruins(
  root: T.Group,
  main: T.Material,
  data: Valley,
  textures: Textures,
  mobile: boolean,
  skyline: ReturnType<typeof streetscape> | undefined,
  release: (g: T.Group) => void,
) {
  const { raw, panel: panelGeometry, crushed } = chip(textures.wet, mobile);
  const open = new Map<number, { remove: () => void; falls: Drop[] }>();
  let clock = 0;
  function remove(id: number) {
    open.get(id)?.remove();
    open.delete(id);
  }
  function render(scar: Scar, prior?: Failure, at?: T.Vector3, emit?: Dust) {
    const { plan, state } = scar,
      { row, first, cx, cz } = plan;
    remove(row[4]);
    const group = new T.Group();
    group.name = 'Mampostería · ' + row[4];
    root.add(group);
    const falls: Drop[] = [];
    const b = new Batch();
    remaining(plan, state, b);
    const settled = new Batch();
    hogar(plan, state, mobile, data, b, false, settled);
    const rubble = settled.ids.length ? settled.build(main) : undefined;
    if (rubble) group.add(rubble);
    const standing = b.build(main);
    group.add(standing);
    const holes = plan.cells.filter((c) => state.gone.has(c.key));
    const fronts = frontage([row], data);
    const cuts = new Map(fronts.map((f) => [f, cutsFor(f, holes)] as const));
    const supported = new Set(plan.cells.filter((c) => !state.gone.has(c.key)).map((c) => c.face));
    const keep = (
      f: Front,
      x: number,
      y: number,
      w: number,
      h: number,
      onRoof: boolean,
      split: boolean,
    ) => {
      if (onRoof) return !state.roof;
      if (!supported.has(f.edgeId!) || (state.roof && y >= f.h)) return false;
      const openings = cuts.get(f)!;
      return !openings.length || retained(openings, x, y, w, h, split);
    };
    const decoration = facades(fronts, mobile, textures, skyline, undefined, keep);
    const stands = (f: Front, x: number, y: number, w: number, h: number) =>
      keep(f, x, y, w, h, false, false) === true;
    const stores = fronts.filter((f) => f.project && supported.has(f.edgeId!));
    if (stores.some((f) => f.project === 'autos-rs-montijo'))
      decoration.add(showWindows(stores, mobile, undefined, stands));
    if (stores.length) {
      const showcase = windowPrints(stores, mobile, textures.sunset, undefined, stands);
      if (showcase) decoration.add(showcase);
    }
    group.add(decoration);
    const height = row[0] * 0.01;
    const drop = sqrt((2 * height) / 9.81);
    const landing = new T.Vector3(cx, 0.1, cz);
    const freshRoof = state.roof && !!at && !prior?.roof;
    const start = clock;
    // Each slab, its partitions, shelving and furniture share the same rigid
    // transform until contact. Both local and replicated edits use the same
    // change in the support graph. A restored save only needs settled debris.
    if (at)
      for (const { batch, x, y, z } of caidas(plan, prior, state, mobile, data)) {
        const flight = batch.build(main);
        flight.name = 'Planta en caída · ' + y.toFixed(2);
        flight.geometry.translate(-x, -y, -z);
        flight.position.set(x, y, z);
        group.add(flight);
        const delay = 0.035 + Math.min(0.18, y * 0.014),
          time = Math.sqrt((2 * Math.max(y, 0.28)) / 9.81);
        const axis = new T.Vector3(state.tiltZ, 0, -state.tiltX);
        if (axis.lengthSq() < 0.001) axis.set(at.z - z, 0, x - at.x);
        if (axis.lengthSq() < 0.001) axis.set(1, 0, 0);
        axis.normalize();
        const angle = Math.min(0.18, Math.max(0.024, y * 0.15) / Math.max(1, Math.sqrt(plan.area) * 0.51));
        let contact = false;
        falls.push({
          start,
          end: start + delay + time + 0.19,
          tick(t) {
            const dt = max(0, t - start - delay),
              progress = min(1, dt / time);
            flight.position.set(
              x - axis.z * 0.15 * progress,
              y - 4.905 * dt * dt,
              z + axis.x * 0.15 * progress,
            );
            flight.quaternion.setFromAxisAngle(axis, angle * progress * progress);
            if (!contact && dt >= time) {
              contact = true;
              if (y > 1) emit?.(new T.Vector3(x, 0.16, z), Math.min(1.63, 0.65 + time * 0.53), false, []);
            }
          },
          free() {
            flight.removeFromParent();
            flight.geometry.dispose();
          },
        });
      }
    if (freshRoof) {
      const batch = new Batch();
      building(batch, row, true);
      soffit(batch, plan);
      const slab = batch.build(main);
      slab.geometry.translate(-cx, -height, -cz);
      slab.position.set(cx, height, cz);
      // The same pivot drives the entire roof, including details authored in
      // facade coordinates. Never rebuild these in the stationary ruin.
      const fittings = facades(
        fronts,
        mobile,
        textures,
        skyline,
        undefined,
        (_f, _x, y, _w, _h, onRoof) => onRoof || y >= _f.h,
      );
      fittings.name = 'Cubierta · remates en caída';
      fittings.position.set(-cx, -height, -cz);
      slab.add(fittings);
      group.add(slab);
      let dx = state.tiltX,
        dz = state.tiltZ;
      if (hypot(dx, dz) < 0.1) {
        dx = at.x - cx;
        dz = at.z - cz;
      }
      const axis = new T.Vector3(dz, 0, -dx).normalize();
      const extent = plan.base.reduce((r, c) => max(r, abs((c.x - cx) * axis.z - (c.z - cz) * axis.x)), 1);
      const roll = min(0.29, (height * 0.29) / extent);
      const time = drop * sqrt(1 - (extent * roll) / height);
      landing.set(cx - axis.z * extent * 0.55, 0.14, cz + axis.x * extent * 0.55);
      let arrived = false;
      falls.push({
        start,
        end: start + 0.14 + time + 0.31,
        tick: (t) => {
          const phase = max(0, (t - start - 0.14) / time);
          const f = min(1, phase) ** 2;
          slab.quaternion.setFromAxisAngle(axis, roll * f);
          slab.position.set(
            cx - axis.z * 0.25 * f,
            height - 4.905 * max(0, t - start - 0.14) ** 2,
            cz + axis.x * 0.25 * f,
          );
          if (!arrived && phase >= 1) {
            emit?.(landing, 2.38, true, []);
            arrived = true;
          }
        },
        free() {
          release(fittings);
          slab.removeFromParent();
          slab.geometry.dispose();
        },
      });
    }
    if (rubble && falls.length) {
      const end = Math.max(...falls.map((d) => d.end)) - 0.16;
      rubble.visible = false;
      falls.push({
        start,
        end,
        tick(t) {
          rubble.visible = t >= end;
        },
        free() {
          rubble.visible = true;
        },
      });
    }
    const fresh = holes.filter((c) => at && !prior?.gone.has(c.key));
    if (fresh.length && at)
      emit?.(at, min(2.4, 0.74 + sqrt(fresh.length) * 0.32), false, fresh.slice(0, mobile ? 4 : 8));
    // Stable fragments are generated from the cell keys. A restored save and
    // a late visitor see identical piles with no continuing rigid body cost.
    const limit = mobile ? 930 : 1900;
    const per = min(mobile ? 19 : 31, max(3, Math.floor(limit / max(1, holes.length))));
    const caps = state.roof ? min(mobile ? 350 : 800, Math.ceil(plan.area * 2.7)) : 0;
    const total = min(holes.length * per, limit) + caps;
    const debris = new T.InstancedMesh(raw, crushed, max(1, total));
    if (!total) debris.setColorAt(0, new T.Color());
    debris.count = total;
    debris.receiveShadow = true;
    debris.name = 'Escombros de la casa';
    group.add(debris);
    const pieces: {
      slot: number;
      x: number;
      y: number;
      z: number;
      dx: number;
      dy: number;
      dz: number;
      t: number;
      duration: number;
      size: number;
      spin: number;
      angle: number;
      thick: number;
    }[] = [];
    const tint = new T.Color();
    const facade = wallPaint(row);
    const paint = new T.Color(facade.col);
    const mortar = new T.Color(0xc8beac);
    const depthRatio = new Float32Array(total);
    const lean = new Float32Array(total);
    // A compact height field at rest eliminates floating pebbles. The cost
    // is per building update, never per frame, even when revisiting a save.
    const bankHeight = new Map<number, number>();
    let seed = first;
    const rand = () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
    const pose = (
      i: number,
      x: number,
      y: number,
      z: number,
      size: number,
      thick: number,
      yaw: number,
      spin: number,
    ) => {
      position.set(x, y, z);
      scale.set(size, thick, size * depthRatio[i]);
      q.setFromEuler(
        angles.set(spin + lean[i] * sin(i), yaw + spin * 0.7, spin * 0.48 + lean[i] * cos(i * 27), 'YXZ'),
      );
      debris.setMatrixAt(i, m.compose(position, q, scale));
    };
    let face = 0,
      area = 0;
    const tri = row[7],
      xy = row[6];
    const triangles: number[] = [];
    if (caps)
      for (let f = 0; f < tri.length; f += 3) {
        const a = tri[f] * 2,
          b = tri[f + 1] * 2,
          c = tri[f + 2] * 2;
        area += abs((xy[b] - xy[a]) * (xy[c + 1] - xy[a + 1]) - (xy[c] - xy[a]) * (xy[b + 1] - xy[a + 1]));
        triangles.push(area);
      }
    for (let i = 0; i < total; i++) {
      let x: number, y: number, z: number, fall: boolean;
      const tile = i < caps;
      if (tile) {
        while (face < triangles.length - 1 && triangles[face] < ((i + 0.5) * area) / caps) face++;
        const a = tri[face * 3] * 2,
          b = tri[face * 3 + 1] * 2,
          c = tri[face * 3 + 2] * 2;
        const u = sqrt(rand()),
          v = rand();
        x = (xy[a] * (1 - u) + u * (xy[b] * (1 - v) + xy[c] * v)) * 0.01;
        z = (xy[a + 1] * (1 - u) + u * (xy[b + 1] * (1 - v) + xy[c + 1] * v)) * 0.01;
        y = 0.17;
        fall = freshRoof;
      } else {
        const panel = holes[Math.floor(((i - caps) * holes.length) / (total - caps))];
        if ((i - caps) % per === 0) seed = panel.key;
        const a = (rand() - 0.5) * panel.w;
        x = panel.x + a * cos(panel.ry);
        z = panel.z - a * sin(panel.ry);
        y = panel.y + (rand() - 0.5) * panel.h;
        fall = !!at && !prior?.gone.has(panel.key);
      }
      const size = tile ? 0.108 + rand() ** 2 * 0.379 : 0.039 + rand() ** 2 * 0.268;
      const thick = size * (tile ? 0.148 + 0.079 * rand() : 0.298 + 0.479 * rand());
      depthRatio[i] = tile ? 0.49 + 0.326 * rand() : 0.34 + 0.513 * rand();
      const angle = rand() * 6.28,
        spread = 0.14 + rand() ** 2 * (tile ? 0.85 : 1.55);
      const dx = x + cos(angle) * spread,
        dz = z + sin(angle) * spread;
      const bank = max(0, 1 - spread / 0.963);
      lean[i] = (0.031 + rand() ** 2 * 0.292) * (0.32 + bank);
      const bin = Math.round((dx - cx) * 5) * 65536 + Math.round((dz - cz) * 5);
      const floor = tile ? 0.084 : 0.031;
      const support = max(floor, bankHeight.get(bin) ?? 0);
      const dy = support + thick * (tile ? 0.477 : 0.517) + size * lean[i] * 0.342;
      const peak = dy + thick * (tile ? 0.117 : 0.484);
      bankHeight.set(bin, min(0.63, peak));
      if (size > 0.147)
        for (const edge of [1, -1, 65536, -65536]) {
          bankHeight.set(bin + edge, max(bankHeight.get(bin + edge) ?? 0, min(0.42, peak * 0.529)));
        }
      const palette = tile ? roof : stone;
      tint.set(palette[Math.floor(rand() * palette.length)]);
      const type = rand();
      if (tile) tint.lerp(mortar, type < 0.124 ? 0.683 : 0.082);
      else if (type < 0.32) tint.lerp(paint, 0.514 + rand() * 0.36);
      else if (type < 0.59) tint.lerp(mortar, 0.417 + rand() * 0.358);
      else if (facade.brick) tint.lerp(paint, 0.58);
      tint.multiplyScalar((0.686 + rand() * 0.588) * (1 - 0.14 * bank));
      debris.setColorAt(i, tint);
      const spin = rand() * 6.1;
      const duration = 0.275 + sqrt(max(0.012, (2 * (y - dy)) / 9.81)) + 0.117 * rand();
      const t = start + (tile ? drop * 0.96 : 0.05 + rand() * 0.21);
      if (fall) {
        pieces.push({ slot: i, x, y, z, dx, dy, dz, t, duration, size, spin, angle, thick });
        pose(i, x, tile ? -4 : y, z, size, thick, angle, spin);
      } else pose(i, dx, dy, dz, size, thick, angle, 0);
    }
    if (pieces.length) {
      debris.frustumCulled = false;
      falls.push({
        start,
        end: pieces.reduce((end, p) => max(end, p.t + p.duration), start),
        tick(time) {
          for (const p of pieces) {
            if (time < p.t) continue;
            const f = min(1, (time - p.t) / p.duration);
            // Ballistic descent followed by two short, progressively
            // weaker hops. The final pose is exactly the save-game pose.
            if (f === 1) {
              pose(p.slot, p.dx, p.dy, p.dz, p.size, p.thick, p.angle, 0);
              continue;
            }
            const flight = min(1, f / 0.76);
            const rolling = max(0, (f - 0.76) / 0.24);
            const hop = rolling < 0.68 ? rolling / 0.68 : (rolling - 0.68) / 0.32;
            const rebound = min(0.263, 0.057 + 0.027 * p.y) * (rolling < 0.68 ? 1 : 0.21);
            const s = 0.856 * flight + 0.144 * rolling * (2 - rolling);
            const bounce =
              4 * flight * (1 - flight) * (0.126 + p.size * 0.41) + 4 * hop * (1 - hop) * rebound;
            pose(
              p.slot,
              p.x + (p.dx - p.x) * s,
              p.y + (p.dy - p.y) * flight * flight + bounce,
              p.z + (p.dz - p.z) * s,
              p.size,
              p.thick,
              p.angle,
              p.spin * (1 - s),
            );
          }
          debris.instanceMatrix.needsUpdate = true;
        },
        free() {
          debris.computeBoundingSphere();
          debris.frustumCulled = true;
        },
      });
    }
    const slabs = fresh.filter((c) => !scar.hits.has(c.key) && c.y > 1);
    if (slabs.length) {
      const fragments = new T.InstancedMesh(panelGeometry, crushed, min(slabs.length, 120));
      fragments.castShadow = true;
      fragments.frustumCulled = false;
      group.add(fragments);
      for (let i = 0; i < fragments.count; i++)
        fragments.setColorAt(
          i,
          tint
            .copy(paint)
            .lerp(mortar, 0.264 + sin(i * 13.4) * 0.193)
            .multiplyScalar(0.64 + 0.119 * cos(i * 71.71)),
        );
      const motion = {
        start,
        end: start + drop + 0.5,
        tick(time: number) {
          for (let i = 0; i < fragments.count; i++) {
            const a = slabs[i],
              t = max(0, time - start - 0.07 - a.level * 0.041 - 0.038 * (i % 4));
            const y = a.y - 4.905 * t * t;
            position.set(a.x + t * t * state.tiltX * 0.53, y, a.z + t * t * state.tiltZ * 0.53);
            scale.set(a.w, a.h, a.d);
            q.setFromEuler(angles.set(0.41 * t * sin(i), a.ry, 0.61 * t * cos(i)));
            fragments.setMatrixAt(i, m.compose(position, q, scale));
          }
          fragments.instanceMatrix.needsUpdate = true;
        },
        free() {
          fragments.removeFromParent();
          fragments.dispose();
        },
      };
      motion.tick(start);
      falls.push(motion);
    }
    open.set(row[4], {
      falls,
      remove() {
        for (const motion of falls) motion.free();
        release(decoration);
        standing.geometry.dispose();
        rubble?.geometry.dispose();
        debris.dispose();
        group.removeFromParent();
      },
    });
  }
  return {
    render,
    remove,
    update(t: number) {
      clock = t;
      for (const { falls } of open.values())
        for (let i = falls.length - 1; i >= 0; i--) {
          const f = falls[i];
          f.tick(t);
          if (t >= f.end) {
            f.free();
            falls.splice(i, 1);
          }
        }
    },
    dispose() {
      for (const id of open.keys()) remove(id);
      raw.dispose();
      panelGeometry.dispose();
      crushed.dispose();
    },
  };
}
