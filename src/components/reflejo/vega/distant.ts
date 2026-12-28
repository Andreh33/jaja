import * as T from 'three';
import type { GraphicsLevel } from '../graphics';
import { exposed, landmarks } from './access';
import { roofIndices, roofPoints } from './cubiertas';
import { cellSize, marketPlot, sector, type Lane, type Shell, type Valley } from './data';
import { wallPaint } from './geometry';
import { churchDoor } from './puebla-suelo';
import { stops } from './rail-corridor';
import type { Scar } from './remains';

// Nine 80 m survey tiles share a draw. Reuse the near terrain displacement,
// parcel coordinates and winding. At this scale screen derivatives supply
// the normals, so even hard-edged walls can share vertices at their corners.
const span = 3 * cellSize;
const tile = [0xb76343, 0xa9563e, 0xb65b39, 0xbd6b49, 0x99533c];
const zinc = [0x9ea5a8, 0xb7b9b6, 0xa9a89f, 0x939698, 0xb0aaa2, 0xa8afb1];
const { cos, sin, floor, round, hypot } = Math;
const palette = new Map<number, T.Color>();
function pigment(hex: number) {
  let value = palette.get(hex);
  if (!value) {
    value = new T.Color(hex);
    palette.set(hex, value);
  }
  return value;
}

function finish(radius: T.IUniform<number>) {
  const mat = new T.MeshLambertMaterial({ vertexColors: true, flatShading: true, side: T.DoubleSide });
  mat.customProgramCacheKey = () => 'vega-distant-1';
  mat.onBeforeCompile = shader => {
    shader.uniforms.skylineEnd = radius;
    // At a wide FOV, eye-space fog alone leaves bright edges near the
    // corners of the viewport. Finish the last band by radial distance.
    shader.fragmentShader = 'uniform float skylineEnd;\n' + shader.fragmentShader.replace(
      '#include <fog_fragment>',
      `#include <fog_fragment>
       #ifdef USE_FOG
         float edge = smoothstep(skylineEnd*.79, skylineEnd, length(vViewPosition));
         gl_FragColor.rgb = mix(gl_FragColor.rgb, fogColor, edge);
       #endif`,
    );
  };
  return mat;
}

class Shapes {
  positions: number[] = [];
  colors: number[] = [];
  indices: number[] = [];
  constructor(readonly x: number, readonly z: number) {}
  vertex(x: number, y: number, z: number, color: T.Color, ao = 1) {
    this.positions.push(round((x - this.x) * 100), round(y * 100), round((z - this.z) * 100));
    this.colors.push(round(color.r * 255 * ao), round(color.g * 255 * ao), round(color.b * 255 * ao));
  }
  quad(a: number, b: number, c: number, d: number) {
    this.indices.push(a, b, c, a, c, d);
  }
  parcel(row: Shell, scar?: Scar) {
    const [cm, kind, , , id, rings, xy, flat] = row;
    const h = cm * .01;
    const walls = pigment(wallPaint(row).col);
    const roof = pigment((kind === 1 ? zinc : tile)[id % (kind === 1 ? zinc.length : tile.length)]);
    if (scar) {
      // The scar is shared with the near mesh, including multiplayer hits.
      // Keep just the remaining spans. A fallen roof must stay down.
      for (const cell of scar.plan.cells) {
        if (scar.state.gone.has(cell.key)) continue;
        for (const p of exposed(row, cell)) {
          const n = this.positions.length / 3;
          const dx = cos(p.ry) * p.w * .5, dz = -sin(p.ry) * p.w * .5;
          for (const s of [-1, 1]) {
            this.vertex(p.x + dx*s, p.y - p.h*.5, p.z + dz*s, walls, .5 + .5*(p.y - p.h*.5)/h);
            this.vertex(p.x + dx*s, p.y + p.h*.5, p.z + dz*s, walls, .5 + .5*(p.y + p.h*.5)/h);
          }
          this.quad(n,n+1,n+3,n+2);
        }
      }
      if (scar.state.roof) return;
    } else {
      const first = this.positions.length / 3;
      for (let j = 0; j < xy.length; j += 2) {
        const x = xy[j] * .01, z = xy[j+1] * .01;
        this.vertex(x, -.27, z, walls, .41);
        this.vertex(x, h, z, walls, .96);
      }
      let start = 0;
      for (const end of rings) {
        for (let j = start; j < end; j++) {
          const a = first + 2*j, b = first + 2*(j+1 === end ? start : j+1);
          this.quad(a,a+1,b+1,b);
        }
        start = end;
      }
    }
    const ridge = roofPoints(row), first = this.positions.length / 3;
    if (ridge) {
      for (const p of ridge) this.vertex(p.x, p.y, p.z, roof, .87);
      for (const k of roofIndices) this.indices.push(first + k);
    } else {
      for (let j = 0; j < xy.length; j += 2) this.vertex(xy[j]*.01, h, xy[j+1]*.01, roof, .87);
      for (const k of flat) this.indices.push(first + k);
    }
  }
  road([a,b,u,v,width,kind]: Lane) {
    // Tentudía crosses the railway on the raised deck, never at grade.
    if (a === 344633 && b === -132619 || a === 344622 && b === -130397) return;
    const length = hypot(u-a,v-b);
    if (!length) return;
    const color = pigment(kind === 3 ? 0xb8a17b : kind === 2 ? 0xbeb2a2 : 0x4c5059);
    const nx = .005*width*(b-v)/length, nz = .005*width*(u-a)/length;
    const steps = Math.ceil(length/1200);
    for (let i = 0; i <= steps; i++) {
      const x = (a+(u-a)*i/steps)*.01, z = (b+(v-b)*i/steps)*.01;
      const n = this.positions.length / 3;
      this.vertex(x+nx,.055,z+nz,color);
      this.vertex(x-nx,.055,z-nz,color);
      if (i) this.quad(n-2,n-1,n+1,n);
    }
  }
  // Fitted landmarks use the same local datum and yaw as their detailed
  // counterparts. Only volumes large enough to affect the skyline remain.
  volume(x: number, z: number, yaw: number, w: number, d: number, y: number, h: number,
    tint: number, cap: number, peak = 0) {
    const first = this.positions.length / 3, c = cos(yaw), s = sin(yaw);
    const wall = pigment(tint), roof = pigment(cap);
    for (let band = 0; band < 3; band++) for (let j = 0; j < 4; j++) {
      const u = j === 0 || j === 3 ? -.5*w : .5*w, v = j < 2 ? -.5*d : .5*d;
      this.vertex(x+c*u-s*v, band ? h : y, z+s*u+c*v, band === 2 ? roof : wall, band ? 1 : .65);
    }
    for (let j = 0; j < 4; j++) {
      const a = first+j, b = first+(j+1)%4;
      this.quad(a,b,b+4,a+4);
    }
    const n = first+8;
    if (!peak) this.quad(n,n+1,n+2,n+3);
    else {
      this.vertex(x,h+peak,z,roof);
      for (let j=0; j<4; j++) this.indices.push(n+j,n+(j+1)%4,n+4);
    }
  }
  mesh(mat: T.Material, name: string, profile=false) {
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Int16BufferAttribute(this.positions,3));
    g.setAttribute('color', new T.Uint8BufferAttribute(this.colors,3,true));
    g.setIndex(this.indices);
    // Store the profile box once, while the compressed coordinates are
    // still hot. Its enclosing sphere also serves sorting and flat views.
    if (profile) {
      g.computeBoundingBox();
      g.boundingSphere=g.boundingBox!.getBoundingSphere(new T.Sphere());
    } else g.computeBoundingSphere();
    // Ground elevation is applied in the vertex shader after culling.
    g.boundingSphere!.radius += 2400;
    const mesh = new T.Mesh(g, mat);
    mesh.name = name;
    mesh.position.set(this.x,0,this.z);
    mesh.scale.setScalar(.01);
    mesh.updateMatrix();
    mesh.matrixAutoUpdate = false;
    return mesh;
  }
}

// Preserve each church's actual profile instead of extending the low
// cadastral podium up to the height of its bell tower.
function landmark(data: Valley, site: number, x: number, z: number) {
  const b = new Shapes(x,z);
  if (site <= 2) {
    for (let i=floor(x/cellSize)-2; i<=floor(x/cellSize)+2; i++)
      for (let j=floor(z/cellSize)-2; j<=floor(z/cellSize)+2; j++)
        for (const row of data.tiles[sector(i,j)]?.[0] ?? []) {
          if (row[1]<4 || row[4]===8216 || row[4]===17063) continue;
          if (hypot(row[6][0]*.01-x, row[6][1]*.01-z)<91) b.parcel(row);
        }
  }
  if (site===2) {
    const yaw = -.551;
    function nave(u:number, v:number, w:number, d:number, base:number, top:number, color:number, peak=0) {
      b.volume(x+u*cos(yaw)-v*sin(yaw),z+u*sin(yaw)+v*cos(yaw),yaw,w,d,base,top,color,0x714639,peak);
    }
    nave(-5.53,-.34,24.64,14.77,-.32,16.16,0xcfaa82,2.97);
    nave(17.56,-.63,21.5,26.8,-.32,14.56,0xc5a17e);
    nave(16.46,-.74,15.2,15.2,14.52,17.81,0xc6a37f,2.89);
    nave(16.46,-.74,2.66,2.66,20,23.35,0xbdaf93,1.3);
    nave(-21.18,.49,7.3,7.3,-.32,25.3,0xd5c0a3);
    nave(-21.18,.49,6.83,6.83,25.3,29.52,0x6a4831);
    nave(-21.18,.49,7.53,7.53,29.52,30.08,0xd9c4a4);
    nave(-21.18,3.21,2.05,.48,30.08,31.8,0xd9c4a4,.32);
  } else if (site===1) {
    const [u,v] = churchDoor.point(0,-3);
    b.volume(x+u,z+v,churchDoor.yaw,5.99,6,-.32,22.46,0xf5ebd7,0x984f3b,4.82);
    const yaw = Math.atan2(9.749,-31.105);
    const a = x+64.67+sin(yaw)*6.26, c = z-2.06-cos(yaw)*6.26;
    b.volume(a,c,yaw,31.13,11.35,-.32,9.49,0xf5ebd7,0x984f3b,1.84);
    b.volume(a-14.49*cos(yaw),c-14.49*sin(yaw),yaw,3,3,9.49,15.86,0xf5ebd7,0xf5ebd7,1.77);
  } else if (site===3) {
    b.volume(x+35.5,z,0,43,78,-.32,8,0xe1e0d9,0x536673);
    b.volume(x+11.7,z,0,4.85,36,4.16,4.54,0x008349,0x008349);
    for (const u of [-7.3,-23.7,-40.1]) b.volume(x+u,z,0,5,74,2.9,3.12,0x8c9395,0xb7b9b6);
  } else if (site===4) {
    const yaw = Math.PI*.5-stops[1].yaw;
    const hall = (u:number,v:number,w:number,d:number,h:number,color:number) =>
      b.volume(x+u*cos(yaw)-v*sin(yaw),z+u*sin(yaw)+v*cos(yaw),yaw,w,d,-.32,h,color,0x807d70);
    hall(-.88,10.88,27.22,9.59,5.1,0xf0eee6);
    hall(-.88,10.88,12.6,9.1,9.3,0xf0eee6);
    hall(83,23,36,13,16.93,0xdedbc3);
    for (const dx of [-16.84,16.84]) hall(83+dx,23,4.1,6.2,20.55,0xd6cdb2);
  }
  return b;
}

type Chunk = {
  x:number;
  z:number;
  key:number;
  tiles:number[];
  mask:number;
  distance:number;
  mesh?:T.Mesh;
};

export function distantTown(root:T.Group, data:Valley, mobile:boolean,
  near:ReadonlyMap<number, unknown>, sites:readonly {x:number; z:number; group?:T.Group}[]) {
  const layer=new T.Group();
  layer.name='Vegas Bajas · Horizonte';
  root.add(layer);
  const reach={value:0}, mat=finish(reach);
  const chunks=new Map<number,Chunk>(), scars=new Map<number,Scar>();
  const landmarksBySite: (T.Mesh | undefined)[]=[];
  const dirty=new Set<number>();
  const waiting:Chunk[]=[];
  let lastX=Infinity, lastZ=Infinity, checked=-1, lastRange=0;
  let warmed=false;
  function damage(id:number, scar:Scar|undefined, tile:number) {
    if (scar) scars.set(id,scar);
    else scars.delete(id);
    // The near stream owns its cells. A local hit needs no distant
    // rebuild. Locate remote damage directly via the demolition index.
    if (near.has(tile)) return;
    const i=floor(tile/1000), j=tile-1000*i-500;
    const key=sector(floor(i/3),floor(j/3)), chunk=chunks.get(key);
    if (!chunk) return;
    const slot=chunk.tiles.indexOf(tile);
    if (slot>=0 && (chunk.mask & (1<<slot))) dirty.add(key);
  }

  function remove(mesh?:T.Mesh) {
    mesh?.removeFromParent();
    mesh?.geometry.dispose();
  }

  function build(chunk:Chunk) {
    const b=new Shapes(chunk.x,chunk.z);
    const parts=chunk.tiles;
    for (let i=0;i<parts.length;i++) {
      if (!(chunk.mask & (1<<i))) continue;
      const [rows,lanes]=data.tiles[parts[i]];
      for (const row of rows) {
        if (row[1]>=4 || landmarks.has(row[4])) continue;
        b.parcel(row,scars.get(row[4]));
      }
      for (const lane of lanes) b.road(lane);
    }
    if (!b.indices.length) return;
    return b.mesh(mat,'Perfil · '+chunk.key,true);
  }

  function schedule(x:number,z:number,radius:number) {
    // One half-diagonal of a tile plus the travel between reschedules.
    const warm=radius+cellSize*Math.SQRT1_2+24;
    const margin=warm+cellSize*.5;
    const active=new Set<number>();
    for (let i=floor((x-margin)/span);i<=floor((x+margin)/span);i++) {
      for (let j=floor((z-margin)/span);j<=floor((z+margin)/span);j++) {
        const key=sector(i,j), xx=(i+.5)*span, zz=(j+.5)*span;
        const distance=hypot(xx-x,zz-z);
        if (distance>margin+span*.5*Math.SQRT2) continue;
        let chunk=chunks.get(key);
        if (!chunk) {
          const tiles:number[]=[];
          for (let a=i*3;a<i*3+3;a++) for (let c=j*3;c<j*3+3;c++) {
            const id=sector(a,c);
            if (data.tiles[id]) tiles.push(id);
          }
          if (!tiles.length) continue;
          chunk={key,x:xx,z:zz,distance,tiles,mask:0};
          chunks.set(key,chunk);
        }
        active.add(key);
        chunk.distance=distance;
        let mask=0;
        for (let k=0;k<chunk.tiles.length;k++) {
          const id=chunk.tiles[k];
          if (near.has(id)) continue;
          const a=floor(id/1000), c=id-1000*a-500;
          const dx=(a+.5)*cellSize-x, dz=(c+.5)*cellSize-z;
          const cutoff=(chunk.mask & (1<<k)) ? margin : warm;
          if (dx*dx+dz*dz<=cutoff*cutoff) mask|=1<<k;
        }
        if (mask!==chunk.mask) {
          chunk.mask=mask;
          dirty.add(key);
        }
      }
    }
    waiting.length=0;
    for (const [key,c] of chunks) {
      if (!active.has(key)) {
        remove(c.mesh);
        chunks.delete(key);
        dirty.delete(key);
      } else if (dirty.has(key)) waiting.push(c);
    }
    waiting.sort((a,b)=>a.distance-b.distance);
  }

  function update(x:number,z:number,level:GraphicsLevel,attached:number,deadline:number) {
    const radius=mobile ? (level==='performance'?420:500) : (level==='performance'?620:780);
    // The regional height window and the underlying ground span the full
    // ring. Skip the harbour and the outlying empty countryside.
    layer.visible=x>890 && x<6320 && z> -2980 && z<2860;
    if (!layer.visible) {
      if (lastRange) clear();
      return 0;
    }
    const changed=attached!==checked, travel=hypot(lastX-x,lastZ-z);
    if (travel>span) warmed=false;
    if (changed || radius!==lastRange || travel>24 || dirty.size>waiting.length) {
      checked=attached; lastRange=radius; lastX=x; lastZ=z;
      schedule(x,z,radius);
    }
    const station=stops[1];
    for (let i=0;i<=4;i++) {
      const site=i===4?station:i===3?{x:marketPlot.at[0],z:marketPlot.at[1]}:sites[i];
      if (!site) continue;
      const distance=hypot(site.x-x,site.z-z);
      const full=i===4?distance<565:sites[i]?.group?.visible;
      const show=!full && distance<radius+100;
      if (show&&!landmarksBySite[i]) {
        const b=landmark(data,i,site.x,site.z);
        if (b.indices.length) layer.add(landmarksBySite[i]=b.mesh(mat,'Hito · '+i));
      }
      if (landmarksBySite[i]) landmarksBySite[i]!.visible=show;
    }
    // Reserve the first loading frames for the playable street. In motion
    // prioritize sectors where a detailed tile has just been evicted.
    let budget=mobile?2:4;
    while (waiting.length && budget>0) {
      const c=waiting[0];
      if (c.mask && performance.now()>deadline && budget<(mobile?2:4)) break;
      waiting.shift();
      dirty.delete(c.key);
      remove(c.mesh);
      c.mesh=c.mask?build(c):undefined;
      if (c.mesh) layer.add(c.mesh);
      budget--;
    }
    reach.value=radius;
    // Only ease in the haze at startup or a teleport. An ordinary
    // near/far tile swap must not pulse the fog across the whole sky.
    if (!waiting.length) warmed=true;
    return warmed?radius:Math.min(radius,waiting[0].distance);
  }

  function clear() {
    for (const c of chunks.values()) remove(c.mesh);
    chunks.clear();
    for (const mesh of landmarksBySite) remove(mesh);
    landmarksBySite.length=0;
    waiting.length=0;
    dirty.clear();
    checked=-1; lastRange=0; warmed=false;
    lastX=lastZ=Infinity;
  }
  // Only the replaceable town profiles participate in street occlusion.
  // Landmarks retain their separate near/far visibility decisions.
  const profiles:ReadonlyMap<number,Readonly<Pick<Chunk,'mesh'>>>=chunks;
  return {damage,update,profiles,dispose(){
    clear();
    scars.clear();
    layer.removeFromParent();
    mat.dispose();
  }};
}
