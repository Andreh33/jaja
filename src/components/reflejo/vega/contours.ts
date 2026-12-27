import * as T from 'three';
import { loadTerrain, terrainReady, terrainBounds, type Terrain } from './altimetry';

const { min, max, abs, round, floor } = Math;
const step = 10, radius = 108, width = 2*radius+1;
// The IGN grid at the district origin is 189 m. Aligning the flat quay
// with that elevation avoids an artificial ramp at the bridge.
const offset = 189;
const smooth = (n:number) => n<=0 ? 0 : n>=1 ? 1 : n*n*(3-2*n);

// Local road datums in metres, grade east/south, fit radius and taper.
// Keep the survey untouched. The Puebla plinth is already modelled above
// its carriageway, so the survey bump must not lift its staircases twice.
const squares = [
  // The dance floor and roof share the slab of the warehouse on Concepción Arenal.
  [3274, -383, 192.77, 0, 0, 24, 55],
  // Give the steeper approaches to Montijo's square room to flatten.
  [3469.19, -675.32, 193.92, -0.00335, -0.01158, 42, 99],
  [2722.25, 876.75, 191, 0, 0, 38, 55],
  [6172, 3040, 191, 0, 0, 34, 55],
] as const;
function plazaGrade(x: number, z: number, base: number) {
  for (const [cx, cz, level, dx, dz, reach, apron] of squares) {
    const u = x - cx, v = z - cz;
    if (abs(u) >= reach + apron || abs(v) >= reach + apron) continue;
    const d = Math.hypot(u, v);
    if (d >= reach + apron) continue;
    const plane = level + dx * u + dz * v;
    return plane + (base - plane) * smooth((d - reach) / apron);
  }
  return base;
}

// Visual exaggeration of existing landforms, never a change to the survey.
// Amplify the district-scale trend, not stair-steps in individual DEM cells.
// Fade out before the Cabrillas watercourse and the rural surroundings.
function streetGrade(x: number, z: number, height: number, trend: number) {
  const north = z < 150;
  const weight = north
    ? smooth(Math.min((x-1770)/720,(5280-x)/820,(z+2010)/590,(130-z)/420))
    : smooth(Math.min((x-1540)/500,(3940-x)/540,(z-496)/255,(1780-z)/305));
  if (!weight) return height;
  const delta = trend - (north ? 193.92 : 191);
  const rise = delta * (north ? .54 : .45) / (1 + Math.abs(delta)/15);
  return height + weight * (rise + .25*(trend-height));
}

// Keep original metre coordinates and simulation transforms. The same
// world-space offset is applied to regular, instanced and skinned geometry
// in both colour and shadow passes. Camera children are never modified.
const terrainShader = `
uniform highp usampler2D vegasHeight;
uniform vec4 vegasOrigin;
float vegasOffset(vec2 xz){
  if(vegasOrigin.w<=0.) return 0.;
  float edge = max(max(xz.x-350., -500.-xz.x), abs(xz.y)-1000.);
  if(edge<=0.) return 0.;
  vec2 cell = clamp((xz-vegasOrigin.xy)/${step}. + vec2(${radius}.),0.,${width-1}.);
  ivec2 ij = min(ivec2(cell),ivec2(${width-2}));
  vec2 sub = cell-vec2(ij);
  vec4 cm = vec4(texelFetch(vegasHeight,ij,0));
  float height = mix(mix(cm.r,cm.g,sub.x),mix(cm.b,cm.a,sub.x),sub.y)*.01;
  return (height-vegasOrigin.z)*vegasOrigin.w*smoothstep(0.,120.,edge);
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
  // Store four corners of each 10 m cell in one WebGL2 integer texel.
  // Linear filtering on packed RG8 rounds the two bytes independently,
  // moving coincident edges by up to a centimetre across a byte carry.
  const cells = width - 1;
  const corners = new Uint16Array(cells*cells*4);
  const pad = 2, span = width+2*pad, halo = 3+pad, length = width+halo*2;
  const raw = new Float32Array(length*length);
  const scratch = new Float32Array(span*length);
  const fine = new Float32Array(span*span);
  const trend = new Float32Array(width*span);
  const mean = (a:Float32Array,i:number,d:number) => (a[i-2*d]+a[i-d]+a[i]+a[i+d]+a[i+2*d])*.2;
  const origin = new T.Vector4(0,0,offset,0);
  const texture = new T.DataTexture(corners,cells,cells,T.RGBAIntegerFormat,T.UnsignedShortType);
  texture.minFilter = texture.magFilter = T.NearestFilter;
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
    // Include a full halo on both passes. A street must look identical
    // whether it entered the moving texture from the east or the west.
    for(let j=0;j<length;j++)for(let i=0;i<span;i++)
      scratch[j*span+i]=average(raw,j*length+i+3,1);
    for(let k=0;k<fine.length;k++) fine[k]=average(scratch,k+3*span,span);
    for(let j=0;j<span;j++)for(let i=0;i<width;i++)
      trend[j*width+i]=mean(fine,j*span+i+pad,1);
    // The full halo makes an already graded metre independent of the window.
    // Slide those finished samples with memmove and grade only exposed strips.
    // Walk rows in source-safe order, including diagonal and reverse travel.
    const left=loaded?max(0,-shiftX):width, right=loaded?min(width,width-shiftX):0;
    for(let row=0;row<width;row++){
      const j=shiftZ<0?width-1-row:row, source=j+shiftZ;
      const reuse=source>=0&&source<width&&left<right;
      if(reuse)values.copyWithin(j*width+left,source*width+left+shiftX,source*width+right+shiftX);
      const v=cz+(j-radius)*step;
      for(let i=0;i<width;i++){
        if(reuse&&i===left){i=right-1;continue}
        const k=j*width+i,u=cx+(i-radius)*step;
        const grade=streetGrade(u,v,fine[(j+pad)*span+i+pad],mean(trend,k+pad*width,width));
        values[k]=round(100*plazaGrade(u,v,grade));
      }
    }
    for(let j=0;j<cells;j++)for(let i=0;i<cells;i++){
      const k=j*width+i, at=(j*cells+i)*4;
      corners[at]=values[k];
      corners[at+1]=values[k+1];
      corners[at+2]=values[k+width];
      corners[at+3]=values[k+width+1];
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
  // Bilinear interpolation cannot exceed the extrema of the enclosed
  // grid corners. Include zero for the transition into the flat district.
  // The slab extrema stay valid between re-centres, even when the local
  // datum and the fade change each frame. Retain them only for live meshes.
  const extents=new WeakMap<object,{version:number;lo:number;hi:number}>();
  function range(box:T.Box3,key?:object) {
    if (!origin.w) return;
    const cached=key&&extents.get(key);
    if(cached?.version===texture.version){
      box.min.y+=min(0,(cached.lo-origin.z)*origin.w);
      box.max.y+=max(0,(cached.hi-origin.z)*origin.w);
      return;
    }
    const west=max(0,min(width-1,floor((box.min.x-origin.x)/step)+radius));
    const north=max(0,min(width-1,floor((box.min.z-origin.y)/step)+radius));
    const east=max(0,min(width-1,Math.ceil((box.max.x-origin.x)/step)+radius));
    const south=max(0,min(width-1,Math.ceil((box.max.z-origin.y)/step)+radius));
    let lo=65535,hi=0;
    for(let j=north;j<=south;j++){
      for(let i=west;i<=east;i++){
        const cm=values[j*width+i];
        lo=min(lo,cm);hi=max(hi,cm);
      }
    }
    if(key)extents.set(key,{version:texture.version,lo:lo*.01,hi:hi*.01});
    box.min.y+=min(0,(lo*.01-origin.z)*origin.w);
    box.max.y+=max(0,(hi*.01-origin.z)*origin.w);
  }
  return { texture,origin,fill,sample,range };
}

const follows = /^(Vegas Bajas|Vecinos de las Vegas Bajas|Transporte urbano|Tráfico comarcal|Carrocería · |Silueta · |Planeador · |Guerra · (?:efectos|patrulla)|Huellas$|Contacto · Neumáticos$)| 0[1-5]$/;
const stamp = 'gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);';
const instanceStamp = 'gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);';

// These effects expand their billboards in view space. Lift each world
// anchor before clipping or expansion, never the projected quad corners.
function reliefVertex(vertex: string) {
  if(vertex.includes('#include <project_vertex>'))
    return vertex.replace('#include <project_vertex>',project).replace('#include <worldpos_vertex>',world);
  if(vertex.includes(instanceStamp)||vertex.includes(stamp))
    return vertex.replace(vertex.includes(instanceStamp)?instanceStamp:stamp,'vec3 transformed=position;\n'+project);
  if(vertex.includes('vec4(tail.xyz,1.)') && vertex.includes('vec4(nose.xyz,1.)'))
    return vertex.replace(/vec4\((tail|nose)\.xyz,1\.\)/g,
        'vec4($1.xyz+vec3(0.,vegasOffset($1.xz),0.),1.)');
  // Lamp halos, explosion plumes, embers and the fountain's moving spray.
  const projected=vertex.replace(/vec4 (eye|mv|a|b)=modelViewMatrix\*vec4\((bulb\.xyz|lobe\.xyz|instanceMatrix\[[01]\]\.xyz|p),1\.\);/g,
    '$&$1.xyz+=viewMatrix[1].xyz*vegasOffset((modelMatrix*vec4($2,1.)).xz);');
  if(projected!==vertex)return projected;
}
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
    const old=mat.onBeforeCompile, key=mat.customProgramCacheKey()+'-altitude-v2';
    mat.customProgramCacheKey=()=>key;
    mat.onBeforeCompile=(shader, renderer)=>{
      old.call(mat,shader,renderer);
      const vertex=reliefVertex(shader.vertexShader);
      if(!vertex)return;
      Object.assign(shader.uniforms,uniforms);
      shader.vertexShader=terrainShader+vertex;
    };
    mat.needsUpdate=true;
  }
  function visit(o:T.Object3D) {
    if(o instanceof T.Camera || !o.visible || o.name==='Puesto de conducción' || o.name==='Cuadro digital')return;
    if(o instanceof T.Mesh || o instanceof T.Points) {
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
      const contact=!root.name && root instanceof T.Mesh && root.material instanceof T.ShaderMaterial &&
          root.material.vertexShader.includes('v=uv*2.-1.;'+stamp);
      if(contact || follows.test(root.name) || (!root.name && root instanceof T.Group && root.position.x>350 &&
          root.children.some(child=>child.name==='Jefe de taller'))) visit(root);
    }
  };
  scene.onBeforeRender=before;
  // Return the rendered displacement, not an absolute elevation. Simulation
  // coordinates already include the pavement and the hand-laid plaza steps.
  function relativeRise(x:number,z:number) {
    if(!origin.w || !Number.isFinite(x+z))return 0;
    const edge=max(x-350,-500-x,abs(z)-1000);
    if(edge<=0)return 0;
    return (grid.sample(x,z)-origin.z)*origin.w*smooth(edge/120);
  }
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
    update, relativeRise, range:grid.range,
    dispose(){
      alive=active=false;
      origin.w=0;
      if(scene.onBeforeRender===before)scene.onBeforeRender=original;
      depth.dispose();grid.texture.dispose();
    },
  };
}
