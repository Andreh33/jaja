import * as T from 'three';
import { loadTerrain, terrainReady, terrainBounds, type Terrain } from './altimetry';

const { min, max, abs, round, floor } = Math;
const step = 10, radius = 108, width = 2*radius+1;
// The IGN grid at the district origin is 189 m. Aligning the flat quay
// with that elevation avoids an artificial ramp at the bridge.
const offset = 189;
const smooth = (n:number) => n<=0 ? 0 : n>=1 ? 1 : n*n*(3-2*n);

// Local road datums in metres, followed by grade east/south and fit radius.
// Keep the survey untouched. The Puebla plinth is already modelled above
// its carriageway, so the survey bump must not lift its staircases twice.
const squares = [
  [3469.19, -675.32, 193.92, -0.00335, -0.01158, 42],
  [2722.25, 876.75, 191, 0, 0, 38],
  [6172, 3040, 191, 0, 0, 34],
] as const;
function plazaGrade(x: number, z: number, base: number) {
  for (const [cx, cz, level, dx, dz, reach] of squares) {
    const u = x - cx, v = z - cz;
    if (abs(u) >= reach + 55 || abs(v) >= reach + 55) continue;
    const d = Math.hypot(u, v);
    if (d >= reach + 55) continue;
    const plane = level + dx * u + dz * v;
    return plane + (base - plane) * smooth((d - reach) / 55);
  }
  return base;
}

// Keep original metre coordinates and simulation transforms. The same
// world-space offset is applied to regular, instanced and skinned geometry
// in both colour and shadow passes. Camera children are never modified.
const terrainShader = `
uniform highp sampler2D vegasHeight;
uniform vec4 vegasOrigin;
float vegasOffset(vec2 xz){
  if(vegasOrigin.w<=0.) return 0.;
  vec2 texel = (xz-vegasOrigin.xy)/${step*width}. + vec2(.5);
  vec2 packedLevel = textureLod(vegasHeight,texel,0.).rg;
  float edge = max(max(xz.x-350., -500.-xz.x), abs(xz.y)-1000.);
  return (dot(packedLevel,vec2(65280.,255.))*.01 - vegasOrigin.z)*vegasOrigin.w*smoothstep(0.,120.,edge);
}
`;
const project = `
vec4 vegasLocal = vec4(transformed,1.);
#ifdef USE_BATCHING
  vegasLocal = batchingMatrix * vegasLocal;
#endif
#ifdef USE_INSTANCING
  vegasLocal = instanceMatrix * vegasLocal;
#endif
vec4 vegasSite = modelMatrix * vegasLocal;
float vegasRise = vegasOffset(vegasSite.xz);
vec4 mvPosition = modelViewMatrix * vegasLocal;
mvPosition.xyz += viewMatrix[1].xyz * vegasRise;
gl_Position = projectionMatrix * mvPosition;
`;
const world = `
#if defined( USE_ENVMAP ) || defined ( DISTANCE ) || defined ( USE_SHADOWMAP ) || defined ( USE_TRANSMISSION ) || NUM_SPOT_LIGHT_COORDS > 0
  vec4 worldPosition = vegasSite;
  worldPosition.y += vegasRise;
#endif
`;

// Samples are in orthometric metres. A separable low pass avoids stair steps
// inherited from height quantisation and keeps long kerbs on the carriageway.
export function heightWindow() {
  const values = new Uint16Array(width*width);
  const bytes = new Uint8Array(width*width*2);
  const halo = 3, length = width+halo*2;
  const raw = new Float32Array(length*length);
  const scratch = new Float32Array(width*length);
  const origin = new T.Vector4(0,0,offset,0);
  const texture = new T.DataTexture(bytes,width,width,T.RGFormat);
  texture.minFilter = texture.magFilter = T.LinearFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;
  let loaded = false;
  const {minX,maxX,minZ,maxZ}=terrainBounds;
  function average(a:Float32Array,i:number,stride:number) {
    return (20*a[i]+15*(a[i-stride]+a[i+stride])+6*(a[i-2*stride]+a[i+2*stride])+
      a[i-3*stride]+a[i+3*stride])/64;
  }
  function fill(terrain:Terrain,x:number,z:number) {
    if(loaded && abs(x-origin.x)<155 && abs(z-origin.y)<155) return false;
    const cx=round(x/100)*100, cz=round(z/100)*100;
    const shiftX = (cx-origin.x)/step, shiftZ=(cz-origin.y)/step;
    // Scroll overlapping samples in the correct direction. A car moving
    // through town only needs fresh data at one edge of the height texture.
    const delta=shiftZ*length+shiftX;
    for(let n=0;n<length*length;n++) {
      const k=delta<0 ? length*length-1-n : n;
      const i=k%length, j=floor(k/length);
      if(loaded && i+shiftX>=0 && i+shiftX<length && j+shiftZ>=0 && j+shiftZ<length) {
        raw[k]=raw[k+delta];
        continue;
      }
      const u=cx+(i-radius-halo)*step, v=cz+(j-radius-halo)*step;
      const boundary = max(u-350,-500-u,abs(v)-1000);
      // The portal is fictional. Blend into the existing quay, keeping its
      // complete approach, water and original city exactly at y=0.
      const elevation = terrain.elevation(max(minX,min(maxX,u)),max(minZ,min(maxZ,v)));
      raw[k]=offset+(elevation-offset)*smooth((boundary-35)/270);
    }
    for(let j=0;j<length;j++)for(let i=0;i<width;i++)
      scratch[j*width+i]=average(raw,j*length+i+halo,1);
    for(let k=0;k<values.length;k++) {
      const u=cx+(k%width-radius)*step, v=cz+(floor(k/width)-radius)*step;
      const cm=round(100*plazaGrade(u,v,average(scratch,k+halo*width,width)));
      values[k]=cm;
      bytes[k*2]=cm>>>8;
      bytes[k*2+1]=cm&255;
    }
    origin.x=cx; origin.y=cz;
    texture.needsUpdate=true;
    loaded=true;
    return true;
  }
  function sample(x:number,z:number) {
    const a=max(0,min(width-1,(x-origin.x)/step+radius));
    const b=max(0,min(width-1,(z-origin.y)/step+radius));
    const i=min(width-2,floor(a)), j=min(width-2,floor(b));
    const k=j*width+i;
    const h0=values[k]+(a-i)*(values[k+1]-values[k]);
    const h1=values[k+width]+(a-i)*(values[k+width+1]-values[k+width]);
    return (h0+(b-j)*(h1-h0))*.01;
  }
  return { texture,origin,fill,sample };
}

const follows = /^(Vegas Bajas|Vecinos de las Vegas Bajas|Transporte urbano|Tráfico comarcal|Carrocería · |Silueta · |Planeador · |Guerra · efectos)| 0[1-5]$/;
export function contours(scene:T.Scene, mobile:boolean) {
  const grid=heightWindow();
  const origin=grid.origin;
  const uniforms={vegasHeight:{value:grid.texture},vegasOrigin:{value:origin}};
  const bound=new WeakSet<T.Material>();
  const depth=new T.MeshDepthMaterial();
  let active=false,alive=true,nextTry=0,awaiting=false,previous=0;
  let frame=0, lastBound=-1;
  function bind(mat:T.Material) {
    if(bound.has(mat))return;
    bound.add(mat);
    const old=mat.onBeforeCompile, key=mat.customProgramCacheKey()+'-altitude-v1';
    mat.customProgramCacheKey=()=>key;
    mat.onBeforeCompile=(shader, renderer)=>{
      old.call(mat,shader,renderer);
      let vertex=shader.vertexShader;
      if(vertex.includes('#include <project_vertex>')) {
        vertex=vertex.replace('#include <project_vertex>',project)
          .replace('#include <worldpos_vertex>',world);
      } else if(vertex.includes('vec4 eye=modelViewMatrix*vec4(bulb.xyz,1.);')) {
        vertex=vertex.replace('vec4 eye=modelViewMatrix*vec4(bulb.xyz,1.);',
            'vec4 eye=modelViewMatrix*vec4(bulb.xyz,1.);eye.xyz+=viewMatrix[1].xyz*vegasOffset(bulb.xz);');
      } else if(vertex.includes('gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);')) {
        vertex=vertex.replace('gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);',
          'vec3 transformed=position;\n'+project);
      } else return;
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=terrainShader+vertex;
    };
    mat.needsUpdate=true;
  }
  function visit(o:T.Object3D) {
    if(o instanceof T.Camera || !o.visible || o.name==='Puesto de conducción' || o.name==='Cuadro digital')return;
    if(o instanceof T.Mesh) {
      if(Array.isArray(o.material))o.material.forEach(bind);
      else bind(o.material);
      if(o.castShadow) {
        o.customDepthMaterial??=depth;
        bind(o.customDepthMaterial);
        if(o.customDistanceMaterial)bind(o.customDistanceMaterial);
      }
    }
    for(const child of o.children)visit(child);
  }
  const original=scene.onBeforeRender;
  const before:T.Scene['onBeforeRender']=function(...args){
    original.apply(scene,args);
    if(!active || lastBound===frame)return;
    lastBound=frame;
    for(const root of scene.children) {
      if(!root.visible || root instanceof T.Camera)continue;
      if(follows.test(root.name) || (!root.name && root instanceof T.Group && root.position.x>350 &&
          root.children.some(child=>child.name==='Jefe de taller'))) visit(root);
    }
  };
  scene.onBeforeRender=before;
  function update(x:number,z:number,elapsed:number,y=0) {
    if(!alive || !Number.isFinite(x+z+elapsed+y))return;
    frame++;
    const dt=min(.12,max(.001,elapsed-previous));
    previous=elapsed;
    active=y>-.72 && (x>185||x< -445||abs(z)>800);
    if(!active) { origin.w=0; return; }
    const terrain=terrainReady();
    if(!terrain) {
      if(awaiting||performance.now()<nextTry)return;
      awaiting=true;
      void loadTerrain().catch(()=>{nextTry=performance.now()+6000;}).finally(()=>{awaiting=false;});
      return;
    }
    grid.fill(terrain,x,z);
    origin.z=grid.sample(x,z);
    origin.w=min(1,origin.w+dt*(mobile?1.12:1.55));
  }
  return {
    update,
    dispose(){
      alive=active=false;
      origin.w=0;
      if(scene.onBeforeRender===before)scene.onBeforeRender=original;
      depth.dispose();grid.texture.dispose();
    },
  };
}
