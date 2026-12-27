import * as T from 'three';
import { cabrillas } from './cauces-cabrillas';
import { terrainReady } from './altimetry';
import { reflectedSky } from '../horizon/reflected';
import { distantShore, willowRoot } from './canchales';
import type { Masking } from './masking';
import { channelStart, channelEnd, streamZ, sections, incision } from './cabrillas-lecho';
export { bridgeSolids } from './cauces-cabrillas';

// Obra derivada de IGR_HIDROGRAFIA v1 2023 CC-BY 4.0 scne.es.
// Coordinates and estimated widths in decimetres. See terrain-red-vegas.md.
export type River = [name: number, kind: number, width: number, xz: number[], holes?: number[][]];
type Pond = [row: number, xz: number[], holes?: number[][]];
export type Rivers = { names: string[]; rows: River[]; lakes: Pond[] };
let data: Rivers | undefined;
let promise: Promise<Rivers> | undefined;
export const riversReady = () => data;

export function loadRivers(): Promise<Rivers> {
  return (promise ??= fetch('/district/reflejo/vega/terreno-v1-cauces.json?v=22c0d366cd7b3c', {
    signal: AbortSignal.timeout?.(30000),
  }).then(async response => {
    if (!response.ok) throw Error('Cauces no disponibles');
    const rivers: Rivers = await response.json();
    if (!rivers.names?.length || !rivers.rows?.length || !rivers.lakes?.length)
      throw Error('Hidrografía incompleta');
    // The road mask left a gap between the polylines under the auxiliary
    // track. Keep the rendered water and the contact query continuous.
    const id=rivers.names.indexOf('Río Guadiana');
    const west=rivers.rows.find(([n,k,,p])=>n===id&&k===1&&p[0]===40712&&p[1]===44397);
    const east=rivers.rows.find(([n,k,,p])=>n===id&&k===1&&p.at(-2)===41015&&p.at(-1)===44357);
    if(west&&east)east[3].push(west[3][0],west[3][1]);
    return data = rivers;
  }).catch(error => {
    promise = undefined;
    throw error;
  }));
}

const { abs, min, max, floor, ceil, hypot, sin, cos } = Math;
const span = 192;
const key = (i: number, j: number) => i * 1024 + j;
type Stretch = { row: number; index: number; start: number; end: number };
type Tile = { x: number; z: number; id: number; stretches: Stretch[]; ponds: Pond[] };
type Height = (x: number, z: number) => number;
let cached: Map<number, Tile> | undefined;

function index(rivers: Rivers) {
  if (cached) return cached;
  const buckets = new Map<number, Tile>();
  function cell(x: number, z: number) {
    const i = floor(x/span), j = floor(z/span), id = key(i,j);
    let tile = buckets.get(id);
    if (!tile) {
      tile = { x: (i+.5)*span, z: (j+.5)*span, id, stretches: [], ponds: [] };
      buckets.set(id,tile);
    }
    return tile;
  }
  rivers.rows.forEach(([,kind,,line], row)=>{
    if (kind >= 4) return;
    for (let k=0;k<line.length-2;k+=2) {
      const x = line[k]*.1, z = line[k+1]*.1;
      const u = line[k+2]*.1-x, v = line[k+3]*.1-z;
      const pieces = max(1,ceil(hypot(u,v)/64));
      for(let j=0;j<pieces;j++) {
        const mid = (j+.5)/pieces;
        cell(x+u*mid,z+v*mid).stretches.push({row,index:k,start:j/pieces,end:(j+1)/pieces});
      }
    }
  });
  for (const pond of rivers.lakes) {
    const path = pond[1];
    let x = 0, z = 0;
    for (let k = 0;k<path.length;k+=2) { x += path[k]; z += path[k+1]; }
    cell(x*.2/path.length,z*.2/path.length).ponds.push(pond);
  }
  return cached = buckets;
}

// A deterministic tile of independent wave trains and fine aggregate. The
// B channel carries irregular gravel highlights. The normal ripples use RG.
function mineral() {
  const size = 128, bytes = new Uint8Array(size*size*4);
  let seed = 416873;
  for(let j=0;j<size;j++) for(let i=0;i<size;i++) {
    const x = i*Math.PI*2/size,z = j*Math.PI*2/size,k = 4*(j*size+i);
    seed = (Math.imul(seed,1664525)+1013904223)>>>0;
    const fine = (seed>>>24);
    bytes[k] = 128 + 50*sin(x*3+z+1.4*cos(z*4)) + 31*sin(x*7-z*2+cos(x-z)) + 17*cos(x*8+z*13);
    bytes[k+1] = 128 + 52*cos(z*5-x+1.2*sin(x*3)) + 33*cos(x*2+z*9+.8*sin(x-z)) + 19*sin(z*16-x*7);
    bytes[k+2] = fine;
    bytes[k+3] = 128 + 58*sin(x+z+1.7*cos(z*3)) + 34*sin(z*4-x+cos(z*2)) + 22*cos(6*x-z*5);
  }
  const texture = new T.DataTexture(bytes,size,size);
  texture.wrapS = texture.wrapT = T.RepeatWrapping;
  texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = true;
  texture.minFilter = T.LinearMipmapLinearFilter;
  texture.needsUpdate = true;
  return texture;
}

function banks(clock: T.IUniform<number>, wet: T.IUniform<number>, fishing: T.Vector3, dusk:T.IUniform<number>) {
  const noise = mineral();
  const mat = new T.MeshStandardMaterial({ roughness: .87, polygonOffset: true, polygonOffsetFactor:-1, polygonOffsetUnits:-1 });
  const swimmer={value:new T.Vector3(0,0,0)};
  mat.customProgramCacheKey = () => 'vegas-cauces-v4';
  mat.onBeforeCompile = shader => {
    shader.uniforms.streamDusk=dusk;
    Object.assign(shader.uniforms, { streamNoise: {value:noise}, streamClock:clock, streamRain:wet, swimmer, streamHook:{value:fishing} });
    shader.vertexShader = 'attribute vec2 channel; varying vec4 vChannel;\n' +
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vChannel=vec4(position.xz,channel);');
    shader.fragmentShader = reflectedSky+'varying vec4 vChannel; uniform sampler2D streamNoise; uniform float streamClock,streamRain,streamDusk; uniform vec3 swimmer,streamHook;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec2 bankUV = vChannel.xy;
      float typeOfBed = vChannel.w;
      float pool = step(3.5,typeOfBed);
      float seasonal = max(1.-step(.5,typeOfBed),step(4.5,typeOfBed));
      float lined = step(1.5,typeOfBed)*(1.-pool);
      vec4 stones = texture2D(streamNoise,bankUV*.39);
      vec4 silt = texture2D(streamNoise,bankUV*.049);
      float tStream = streamClock*.024;
      vec2 swell = texture2D(streamNoise,bankUV*vec2(.117,.209)+vec2(tStream,-tStream*.46)).rg;
      vec2 ripple = texture2D(streamNoise,bankUV.yx*vec2(.504,.257)-vec2(tStream*.37,tStream)).rg;
      vec2 riffle = swell-.5+(ripple-.5)*.49;
      float bars = (silt.a-.5)*.7+(stones.a-.5)*.24;
      float shore = abs(vChannel.z + bars*(1.-lined)*.47);
      float rainLine = mix(.76,.11+.55*streamRain,seasonal);
      float flooded = 1.-smoothstep(rainLine-.065,rainLine+.065,shore+bars*.12);
      flooded = mix(flooded,1.-seasonal*(1.-smoothstep(.2,.48,streamRain-bars)),pool);
      flooded *= mix(1.,smoothstep(.08,.47,streamRain-bars*.37),seasonal*(1.-pool));
      vec3 clay = mix(vec3(.208,.136,.078),vec3(.331,.277,.203),stones.a);
      vec3 gravel = mix(clay,vec3(.316,.288,.221),lined*.76);
      float soakedBed=mix(streamRain,sqrt(max(0.,streamRain)),1.-pool);
      gravel *= (.59+.68*stones.b+.47*bars)*(1.-.49*soakedBed);
      gravel = mix(gravel,vec3(.085,.108,.042),smoothstep(.71,.99,shore+bars*.34)*(1.-lined)*.8);
      vec3 reeds = mix(vec3(.021,.071,.061),vec3(.082,.126,.089),silt.a);
      vec3 current = mix(reeds,vec3(.048,.107,.116),pool*.61+lined*.22);
      float deep=(1.-seasonal)*(1.-lined)*(1.-smoothstep(.24,.77,shore+bars*.11));
      current=mix(current,vec3(.031,.052,.023)*(.72+.38*silt.r),deep*.91);
      vec2 wake=bankUV-swimmer.xy;
      float wakeDist=length(wake);
      float reach=swimmer.z*(1.-smoothstep(.29,2.1,wakeDist))*smoothstep(.07,.24,wakeDist);
      riffle+=.49*reach*sin(22.*wakeDist-8.*streamClock+stones.r*.78)*wake/max(.08,wakeDist);
      float hookClear=0.;
      if(streamHook.z>0.){
        vec2 deltaHook=bankUV-streamHook.xy;
        float distanceHook=length(deltaHook);
        hookClear=1.-smoothstep(.19,.89,distanceHook);
        float ring=sin(31.*distanceHook-10.4*streamClock);
        riffle=mix(riffle,deltaHook/max(.03,distanceHook)*ring*(.39+.72*streamHook.z),hookClear);
      }
      current *= .8 + .3*swell.y+.17*ripple.y;
      float foam = smoothstep(.83,.96,stones.b)*smoothstep(.47,.67,shore)*flooded;
      diffuseColor.rgb = mix(gravel,current,flooded)+foam*vec3(.35,.38,.32);
      `).replace('#include <roughnessmap_fragment>',`
      #include <roughnessmap_fragment>
      roughnessFactor = mix(.89,.18 + .16*ripple.x,flooded);
      roughnessFactor=mix(roughnessFactor,.61,hookClear);
      `).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      vec3 smallWave = vec3(riffle.x,0.,riffle.y)*(.146+.08*streamRain);
      normal = normalize(normal + mat3(viewMatrix)*smallWave*mix(.32,1.,flooded));
      `).replace('#include <opaque_fragment>',`
      float streamFresnel = pow(1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.),3.);
      float daylit=min(1.,.04+9.*outgoingLight.g);
      float glint=smoothstep(.35,.76,ripple.g*.56+swell.r*.44);
      vec3 shade=mix(vec3(.041,.060,.026),vec3(.089,.12,.064),glint);
      vec3 skyRay=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
      vec3 openSky=skyRadiance(skyRay,streamDusk,streamRain,swell.r);
      vec3 skyOnWater=mix(shade*daylit,openSky*vec3(.47,.63,.54),glint*deep);
      outgoingLight = mix(outgoingLight*.89,skyOnWater,flooded*(.067+streamFresnel*.37));
      #if NUM_DIR_LIGHTS > 0
        vec3 sunLine=reflect(-normalize(vViewPosition),normal);
        float sunSpot=smoothstep(.957,.998,dot(sunLine,directionalLights[0].direction));
        outgoingLight+=directionalLights[0].color*sunSpot*glint*.28*flooded*(1.-hookClear)*(1.-streamRain);
      #endif
      outgoingLight=mix(outgoingLight,current*(.62+daylit*.48),hookClear*.67);
      // Suppress the reflected sky below the skewed concrete slab.
      vec2 culvert=bankUV-vec2(3065.75,388.16);
      if(abs(culvert.y)<6. && abs(culvert.x)<13.){
        float offset=dot(culvert,vec2(.93759,.34775))+1.282;
        outgoingLight*=.22+.78*smoothstep(3.9,6.6,abs(offset));
      }
      #include <opaque_fragment>
      `);
  };
  return { mat, swimmer, dispose() { noise.dispose(); mat.dispose(); } };
}

function ring(line: number[]) {
  const points: T.Vector2[] = [];
  for(let i=0;i<line.length;i+=2) points.push(new T.Vector2(line[i]*.1,line[i+1]*.1));
  return points;
}

function bed(tile: Tile, rivers: Rivers, height: Height, mobile: boolean) {
  const positions: number[] = [], channel: number[] = [], triangles: number[] = [];
  function point(x: number, z: number, bank: number, kind: number) {
    const y = height(x,z);
    const floor=Number.isFinite(y)?y:0;
    const slope=x>=channelStart && x<channelEnd && abs(z-streamZ(x))<2.1 ? incision(x) : 0;
    positions.push(x, floor+.047-slope+.059*abs(bank)**3, z);
    channel.push(bank,kind);
    return positions.length/3-1;
  }
  function triangle(a:number,b:number,c:number) {
    const i=a*3, j=b*3, k=c*3;
    const cross = (positions[j]-positions[i])*(positions[k+2]-positions[i+2]) -
      (positions[j+2]-positions[i+2])*(positions[k]-positions[i]);
    if (abs(cross)<1e-8) return;
    if (cross<0) triangles.push(a,b,c);
    else triangles.push(a,c,b);
  }

  for(const s of tile.stretches) {
    const [,kind,width,line] = rivers.rows[s.row], k = s.index;
    const x = line[k]*.1, z = line[k+1]*.1;
    const dx = (line[k+2]-line[k])*.1, dz = (line[k+3]-line[k+1])*.1;
    // The part west of the Manuel Piñero headwall runs below the field.
    if(width===31 && x>=2613.49 && x<=channelEnd+.01 && z>380 && z<523 &&
       x+dx>=2613.49 && x+dx<=channelEnd+.01 && rivers.names[rivers.rows[s.row][0]]==='Arroyo de las Cabrillas')continue;
    const length = hypot(dx,dz);
    if (length<.01) continue;
    // Bisect the tangent without a miter extension, so corners cannot grow
    // into the road clearance reserved by the compiler.
    const tangent = (i:number) => {
      const a = i>0 ? i-2 : i, b = i<line.length-2 ? i+2 : i;
      const u = line[b]-line[a], v = line[b+1]-line[a+1];
      const scale = 1/(hypot(u,v)||1);
      return [u*scale,v*scale];
    };
    const [ux,uz] = tangent(k), [vx,vz] = tangent(k+2);
    const count = max(1, ceil(length*(s.end-s.start)/(mobile?5:3.75)));
    const columns = width > 150 ? 6 : width>50 ? 4 : 2;
    for(let i=0;i<=count;i++) {
      const t = s.start+(s.end-s.start)*i/count;
      const cx = x + dx*t, cz = z + dz*t;
      const a = ux+(vx-ux)*t, b = uz+(vz-uz)*t;
      const offset = width*.05/(hypot(a,b)||1);
      for(let col=0;col<=columns;col++) {
        const edge = 2*col/columns-1;
        const id = point(cx-b*offset*edge,cz+a*offset*edge,edge,kind);
        if (!col || !i) continue;
        triangle(id-columns-2,id-columns-1,id);
        triangle(id-columns-2,id,id-1);
      }
    }
  }

  // Fill the omitted road crossing at stream elevation. Subdivide the two
  // approaches to match the long gradients cut into the local terrain.
  if(tile.x>=channelStart-span && tile.x<channelEnd+span && tile.z>380-span && tile.z<481+span) {
    let active=false;
    for(let i=1;i<sections.length;i++) {
      const a=sections[i-1],b=sections[i],x=(a+b)*.5,z=streamZ(x);
      if(tile.id!==key(floor(x/span),floor(z/span))){active=false;continue;}
      if(!active)for(let j=-1;j<=1;j++)point(a,streamZ(a)+1.55*j,j,1);
      active=true;
      for(let j=-1;j<=1;j++) {
        const id=point(b,streamZ(b)+1.55*j,j,1);
        if(j===-1)continue;
        triangle(id-4,id-3,id);
        triangle(id-4,id,id-1);
      }
    }
  }

  for(const [row,outline,gaps] of tile.ponds) {
    const kind = rivers.rows[row][1];
    const border = ring(outline), holes = gaps?.map(ring) ?? [];
    const faces = T.ShapeUtils.triangulateShape(border,holes);
    const vertices = border.concat(...holes);
    const indices = vertices.map(p => point(p.x,p.y,0,kind));
    // Keep broad surfaces on the same displaced ground as the thin ribbons.
    // Reuse every midpoint shared by adjacent triangles.
    const halves = new Map<number,number>();
    function split(a:number,b:number,c:number) {
      const size = (u:number,v:number) => (positions[u*3]-positions[v*3])**2 +
        (positions[u*3+2]-positions[v*3+2])**2;
      const ab = size(a,b), bc = size(b,c), ca = size(c,a);
      if(max(ab,bc,ca)<=(mobile?10:7)**2) { triangle(a,b,c); return; }
      if(bc>ab && bc>=ca) [a,b,c]=[b,c,a];
      else if(ca>ab) [a,b,c]=[c,a,b];
      const id = min(a,b)*1000000+max(a,b);
      let m = halves.get(id);
      if(m===undefined) {
        m = point((positions[3*a]+positions[3*b])*.5,(positions[3*a+2]+positions[3*b+2])*.5,0,kind);
        halves.set(id,m);
      }
      split(a,m,c); split(m,b,c);
    }
    for (const [a,b,c] of faces) split(indices[a],indices[b],indices[c]);
  }
  const geo = new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
  geo.setAttribute('channel',new T.Float32BufferAttribute(channel,2));
  geo.setIndex(triangles);
  geo.computeVertexNormals();
  geo.computeBoundingSphere();
  // Additional clearance for parent shader's terrain displacement.
  if (geo.boundingSphere) geo.boundingSphere.radius += 40;
  return geo;
}

export function cauces(root: T.Object3D, height: Height, mobile: boolean, wet: T.IUniform<number> = {value:0}, canopy?: T.Texture, masks?: Masking, fishing = new T.Vector3(), dusk:T.IUniform<number>={value:0}) {
  const group = new T.Group();
  group.name = 'Vegas Bajas · cauces y ramblas';
  root.add(group);
  const clock = {value:0}, material = banks(clock,wet,fishing,dusk);
  let horizon: ReturnType<typeof distantShore> | undefined;
  let rootlet: ReturnType<typeof willowRoot> | undefined;
  let bridge: ReturnType<typeof cabrillas> | undefined;
  const active = new Map<number,T.Mesh>();
  const radius = mobile?365:490;
  let previousX = Infinity, previousZ = Infinity, retry = 0;
  let loading = false, disposed = false;
  let pending: Tile[] = [];
  function request() {
    if (loading || performance.now()<retry) return;
    loading = true;
    void loadRivers().catch(()=>{retry=performance.now()+8000;}).finally(()=>{loading=false;});
  }
  function drop(mesh: T.Mesh) {
    mesh.removeFromParent();
    mesh.geometry.dispose();
  }
  function update(x: number, z: number, time: number, y=0) {
    if(disposed || !Number.isFinite(x) || !Number.isFinite(z)) return;
    clock.value = time;
    material.swimmer.value.set(x,z,y<-.08?1:0);
    group.visible = x>210 || x< -460 || abs(z)>800;
    if(!group.visible) return;
    const crossing = hypot(x-max(2733,min(x,3066)),z-426);
    if(crossing < 356 && !bridge) {
      bridge = cabrillas(mobile,clock,canopy,masks,wet);
      group.add(bridge.group);
    }
    if(bridge) {
      bridge.group.visible = crossing < 394;
      if(crossing > 820) { bridge.dispose(); bridge=undefined; }
    }
    const rivers = riversReady();
    if(!rivers) {request(); return;}
    const reservoir=x>9190 && x<14150 && z< -6760 && z> -9860;
    if (reservoir && !horizon && !pending.length) {
      const terrain=terrainReady();
      const lake=terrain && rivers.rows.find(row=>rivers.names[row[0]]==='Embalse de los Canchales');
      if (terrain && lake) {
        horizon=distantShore(lake,terrain,mobile);
        rootlet=willowRoot();
        group.add(horizon.mesh,rootlet);
      }
    }
    if (horizon) horizon.mesh.visible=reservoir && y<26;
    if (rootlet) rootlet.visible=abs(x-11173)<85 && abs(z+7320)<85;
    if(hypot(previousX-x,previousZ-z)>48) {
      previousX = x;
      previousZ = z;
      pending = [];
      const buckets = index(rivers);
      const distance = (t:Tile)=>hypot(x-t.x,z-t.z);
      for(const [id,mesh] of active) {
        if(distance(buckets.get(id)!) < radius+span+90) continue;
        drop(mesh);
        active.delete(id);
      }
      const search = radius+span;
      for(let i=floor((x-search)/span);i<=floor((x+search)/span);i++)
        for(let j=floor((z-search)/span);j<=floor((z+search)/span);j++) {
          const bucket = buckets.get(key(i,j));
          if(bucket && !active.has(bucket.id) && distance(bucket)<search) pending.push(bucket);
        }
      pending.sort((a,b)=>distance(b)-distance(a));
    }
    const start = performance.now();
    for(let i=0; i<(mobile?2:4) && pending.length; i++) {
      const tile = pending.pop()!;
      const mesh = new T.Mesh(bed(tile,rivers,height,mobile),material.mat);
      mesh.name = 'Red hidrográfica · '+tile.id;
      mesh.receiveShadow = true;
      active.set(tile.id,mesh);
      group.add(mesh);
      if(performance.now()-start>1.8) break;
    }
  }
  function dispose() {
    if(disposed) return;
    disposed=true;
    for(const mesh of active.values()) drop(mesh);
    active.clear();
    pending=[];
    group.removeFromParent();
    bridge?.dispose();
    horizon?.dispose();
    rootlet?.geometry.dispose();
    rootlet?.material.dispose();
    material.dispose();
  }
  return { update, dispose };
}
