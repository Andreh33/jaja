import { roadInk, roadWear } from '../road-wear';
import { shadeGLSL, type townShade } from './town-shade';
import { fieldShader } from './parcelas';
import { settFinish } from './adoquines';
import { boundaryFinish, firedClay } from './stone-finish';
import { boundaryCoat, elevation, exteriorFinish, unpackElevation } from './medianeras';
import { sanAntonio } from './paso-san-antonio';
import { streetCoat } from './revestimiento';
import { isBarbano } from './atlas';
import { sheetMetal, shedFinish } from './naves-cubierta';
import { domesticFinish, unpackHome } from './hogar-acabados';
import { streamCut } from './cabrillas-lecho';
import { entry, walls, landmarks } from './access';
import { pavingHead, roadFinish, type paving } from './paving';
import { sidewalk as lane } from './aceras';
import { cubiertaPuente } from './puente-cubierta';
import { rondaPaint } from './ronda-vigara';
import { colonEdges, colonPaint } from './colon-edificios';
import { aljucen } from './aljucen';
import { azoteaPozo, cal, casaPozoquebrao, muroPozo } from './casa-pozoquebrao';

import * as T from 'three';
import { ironwork, returns } from './ironwork';
import { claim, type Masking, type Slice } from './masking';
import { pigment } from '../pigment';
import { parallax } from '../parallax';
import { edge, segments, type Shell, type Block, type Valley } from './data';
import { roofIndices, roofPoints } from './cubiertas';
import type { Front } from './facades';
import type { structures } from '../materials';
export type Textures = Pick<ReturnType<typeof structures>, 'atlasSet' | 'wet' | 'sunset' | 'canopy'> & {
  probe?:T.CubeTexture;
  paving?: ReturnType<typeof paving>;
  clock?:T.IUniform<number>;
};
export type RainInputs = ReturnType<typeof structures>['rainSurface'];
export function finish({ atlasSet, wet, sunset, paving: p }: Textures, shade?:ReturnType<typeof townShade>) {
  const paint = new T.MeshStandardMaterial({ roughness: 0.89, vertexColors: true, side: T.DoubleSide });
  paint.customProgramCacheKey = () => 'vega-piedra-aseos-campos-fachadas-hogar-19-'+Number(!!shade);
  paint.onBeforeCompile = (s) => {
    if (shade) {
      s.defines={...s.defines,TOWN_SHADE:1};
      s.uniforms.townHeights={value:shade.texture};
      s.uniforms.townOrigin={value:shade.origin};
      s.fragmentShader='uniform sampler2D townHeights; uniform vec3 townOrigin;\n'+s.fragmentShader
        .replace('#include <lights_fragment_end>', '#include <lights_fragment_end>\n'+shadeGLSL);
    }
    Object.assign(s.uniforms, {
      uReliefSteps: atlasSet.reliefSteps ?? {value:0},
      vegaNormal: atlasSet.normalSheet,
      vegaLift: atlasSet.heightActive,
      vegaScans: p?.amount ?? { value: 0 },
      vegaCinema: p?.cinema ?? { value: 0 },
      vegaTar: p?.asphalt ?? atlasSet.albedo,
      vegaSlabs: p?.cement ?? atlasSet.albedo,
      vegaSand: p?.sandstone ?? atlasSet.albedo,
      vegaTarN: p?.asphaltN ?? atlasSet.normalSheet,
      vegaSlabsN: p?.cementN ?? atlasSet.normalSheet,
      vegaSandN: p?.sandstoneN ?? atlasSet.normalSheet,
      finishSheet: atlasSet.albedo,
      mapped: atlasSet.active,
      storm: wet,
      dusk: sunset,
    });
    s.vertexShader =
      'varying vec3 vStreetWorld; attribute vec3 surfaceRef; varying vec3 vRegion;\n' +
      s.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         vRegion=surfaceRef;vStreetWorld=(modelMatrix*vec4(position,1.)).xyz;
         // Keep foundation slabs below asphalt even on a change of grade.
         if(surfaceRef.z==1. && position.y>.008 && position.y<.011) transformed.y-=.025;`,
      ).replace(
        '#include <shadowmap_vertex>',
        `// Wall runs are double-sided and their outer face often points
         // against the vertex normal. Bias the receiver on the visible
         // side of the plane. vNormal already holds the lighting normal.
         #ifdef USE_SHADOWMAP
           if(surfaceRef.z>=30.75 && dot(transformedNormal,mvPosition.xyz)>0.)
             transformedNormal=-transformedNormal;
         #endif
         #include <shadowmap_vertex>`,
      );
    s.fragmentShader =
      pigment +
      roadWear +
      fieldShader +
      pavingHead + parallax + firedClay + boundaryFinish +
      'varying vec3 vRegion; uniform float storm; uniform float dusk;\n' +
      s.fragmentShader
        .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n' + roadFinish + settFinish + shedFinish +
          '\nif(pattern==18.)normal=vegaBump(px,py,du,dv,normal,fieldSlope);\n')
        .replace(
          '#include <color_fragment>',
          `
   #include <color_fragment>
   float pattern=floor(vRegion.z+.5);
   ${unpackHome}
   ${unpackElevation}
   // Bathroom finishes use the existing material and draw call. UVs are
   // metres in the face plane. Do not project the outside pavement indoors.
   vec2 bathAA=max(fwidth(vRegion.xy),vec2(.0001));
   vec2 fieldSlope=vec2(0.);
   vec2 atlasPoint=pattern==18.?vStreetWorld.xz*.19:vRegion.xy;
   vec2 atlasDx=dFdx(atlasPoint),atlasDy=dFdy(atlasPoint);
   vec3 wallDx=dFdx(-vViewPosition),wallDy=dFdy(-vViewPosition);
   float wallDistance=length(vViewPosition);
   if(uReliefSteps>0.&&vegaLift>.5&&mapped>.5&&wallDistance<8.5&&(pattern==2.||pattern==7.||pattern==8.)){
     // The face plane is independent of the filtered, interpolated normal.
     vec3 face=cross(wallDx,wallDy);
     face*=inversesqrt(max(1.e-24,dot(face,face)));
     mat3 frame=reliefBasis(wallDx,wallDy,face,atlasDx,atlasDy);
     float depth=pattern==7.?.028/1.65:pattern==8.?.012/2.22:.012/1.05;
     float mask=(1.-smoothstep(2.4,8.5,wallDistance))*(1.-smoothstep(.017,.086,max(length(atlasDx),length(atlasDy))));
     vec3 shiftedUV=reliefHitUV(vegaNormal,pattern,atlasPoint,atlasDx,atlasDy,frame,normalize(vViewPosition),depth*.69*mask);
     atlasPoint=shiftedUV.xy;
     diffuseColor.rgb*=mix(shiftedUV.z,1.,max(storm,dusk));
   }
   vec3 tint=readPigment(clamp(pattern,0.,15.),atlasPoint,atlasDx,atlasDy);
   float lift=detailValue(clamp(pattern,0.,15.),tint);
   float road=1.-step(.4,abs(pattern-3.));
   float tiles=1.-step(.4,abs(pattern-7.));
   float stone=1.-step(.4,abs(pattern-1.));
   float nearDetail=1.-smoothstep(68.,205.,wallDistance);
   float amount=pattern>=16.?0.:mapped*nearDetail;
   diffuseColor.rgb*=grainColour(clamp(pattern,0.,15.),tint,lift,amount*(.84+.37*tiles));
   ${exteriorFinish}
   // Keep the sunlit clay close to its filtered albedo when the atlas fades.
   // Subtle variations at the scale of whole roof slopes survive the mip chain.
   float middle=smoothstep(35.,132.,wallDistance);
   if(tiles>.5){
     vec2 overhang=vStreetWorld.xz*mat2(.062,.039,-.039,.062);
     float weather=.5+.5*sin(overhang.x+.37*sin(overhang.y))*cos(overhang.y);
     diffuseColor.rgb*=mix(vec3(1.),vec3(.785,.773,.757)+.138*weather,middle);
   }else if(elevationCode>=0.&&!gl_FrontFacing){
     float floorShade=1.-smoothstep(-.2,3.8,vStreetWorld.y);
     diffuseColor.rgb*=1.-middle*(.094+.198*floorShade);
   }else if(road>.5||stone>.5&&vStreetWorld.y<.14){
     vec3 tone=road>.5?vec3(.776,.842,.984):vec3(.764,.795,.845);
     diffuseColor.rgb*=mix(vec3(1.),tone,middle);
   }
   diffuseColor.rgb*=1.-storm*(road*.36+stone*.21);
   if(pattern==${roadInk}.)diffuseColor.rgb=trafficPaint(diffuseColor.rgb,vStreetWorld.xz)*(1.-storm*.21);
   if(pattern==17.)totalEmissiveRadiance+=vec3(1.,.62,.23)*(.27+3.*dusk);
   ${streamCut}
   if(pattern==18.){
    if(vStreetWorld.x > -500. && vStreetWorld.x < 350. && abs(vStreetWorld.z) < 1000.) discard;
    diffuseColor.rgb=vegasField(vStreetWorld.xz,vRegion.xy,mix(.5,tint.r,mapped*nearDetail),storm,fieldSlope);
   }`,
        )
        .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\n if(pattern==23.)metalnessFactor=.72;')
        .replace(
          '#include <clearcoat_normal_fragment_begin>',
          `
    #include <clearcoat_normal_fragment_begin>
    roughnessFactor-=storm*(.54*road+.31*stone);
    clayFinish(diffuseColor.rgb,roughnessFactor,pattern,tint,amount,storm);
    bool fittedEnd=elevationCode==0. && vRegion.z>32.025 && !gl_FrontFacing;
    if(pattern==31.||fittedEnd){
      vec2 face=vRegion.xy*vec2(2.2,2.);
      if(fittedEnd)face.y=vStreetWorld.y;
      if(vRegion.z<30.875){
        float tarnish=1.-smoothstep(.024,.218,face.y);
        roughnessFactor=.427+.241*tarnish-.107*storm;
        metalnessFactor=.393;
        diffuseColor.rgb*=1.-.273*tarnish;
      }else if(!fittedEnd&&vRegion.z>31.3125){
        // Low stone garden plinths. Four jittered corners in the local
        // cell, filtered in metres. Only close, resolved stones need the
        // search; the distant face keeps the original albedo.
        float width=max(bathAA.x*2.2,bathAA.y*2.);
        float detail=1.-smoothstep(.026,.092,width);
        float lift=0.;
        if(detail>.001){
          vec2 uv=mat2(.912,-.411,.411,.912)*(face*vec2(4.31,5.19));
          float drift=mineralPatch(face*vec2(4.33,4.76));
          uv+=vec2(.356,-.229)*drift;
          vec2 base=floor(uv);
          float nearest=3.,second=3.,tone=.5;
          for(int i=0;i<4;i++){
            vec2 corner=base+vec2(float(i%2),float(i/2));
            float value=mineralSeed(corner);
            vec2 jitter=vec2(value,mineralSeed(corner+4.517))-.5;
            vec2 delta=uv-corner-.54*jitter;
            float d=dot(delta,delta);
            if(d<nearest){second=nearest;nearest=d;tone=value;}
            else second=min(second,d);
          }
          float gap=min(.239,5.81*width);
          float body=smoothstep(.021-gap,.123+gap,second-nearest);
          vec3 mineral=mix(vec3(.446,.603,.871),vec3(1.48,1.56,1.48),tone);
          mineral*=.788+.41*drift+.146*(mineralSeed(floor(face*99.))-.5)*(1.-smoothstep(.004,.012,width));
          diffuseColor.rgb*=mix(vec3(1.),mix(vec3(.37,.352,.328),mineral,body),detail);
          lift=detail*(1.97*tone+5.73*body);
        }
        normal=reliefNormal(px,py,normal,vec2(dFdx(lift),dFdy(lift)));
        roughnessFactor=.836-.147*storm;
      }else{
        float endKind=fittedEnd?floor(fract(vRegion.z)*32.+.5)*.5:0.;
        bool courses=fittedEnd?(endKind==2.||endKind==3.||endKind==6.)&&face.y<2.626:vRegion.z>31.125;
        vec3 wallPlane=normal;
        normal=boundaryNormal(face,courses,storm,px,py,normal,diffuseColor.rgb,roughnessFactor);
        if(fittedEnd){ ${boundaryCoat} }
      }
    }
    if(track && proximity>.001 && scanReady.x<.5){
      // Some compact devices only have the district atlas. Keep the same
      // wheel lanes as the scanned road and soften them at a distance.
      float lane=abs(vRegion.z-3.)/.45;
      float worn=1.-smoothstep(.012,.139,min(abs(lane-.244),abs(lane-.774)));
      float gutter=smoothstep(.818,1.,lane);
      float polish=worn*proximity*(1.-smoothstep(.014,.092,bathAA.x+bathAA.y));
      diffuseColor.rgb*=1.-.132*polish-.203*gutter*proximity;
      roughnessFactor-=.068*polish;
    }
    ${domesticFinish}
    if(pattern==19.||pattern==20.){
      bool glazed=pattern==19.;
      vec2 unitSize=glazed?vec2(.30,.15):vec2(.40);
      vec2 uv=vRegion.xy/unitSize;
      vec2 joint=(.5-abs(fract(uv)-.5))*unitSize;
      vec2 edge=smoothstep(vec2(.001)-bathAA*.5,vec2(.0018)+bathAA*.5,joint);
      float body=edge.x*edge.y;
      float shade=fract(52.982*fract(dot(floor(uv),vec2(.06711,.005837))));
      float satin=.99+.06*(shade-.5)+.043*lift;
      float lip=1.-smoothstep(.0012,.0055,min(joint.x,joint.y));
      diffuseColor.rgb=mix(glazed?vec3(.41,.397,.355):vec3(.135,.119,.1),
        diffuseColor.rgb*satin*(1.-.13*lip),body);
      roughnessFactor=mix(.75,glazed?.235+.08*shade:.54,body);
    }
    if(pattern==21.)roughnessFactor=.195;
    if(pattern==22.){
      // A silvered glass approximation with a view-dependent window highlight.
      vec3 r=reflect(-normalize(vViewPosition),normal);
      float lintel=smoothstep(-.24,.75,r.y);
      float sky=1.-smoothstep(.14,.155,abs(r.x+.28));
      float mullion=smoothstep(.008,.015,abs(r.x+.28));
      diffuseColor.rgb*=.42+.45*lintel;
      totalEmissiveRadiance+=(vec3(.14,.194,.23)*(.34+lintel)+vec3(.26,.26,.23)*sky*mullion*smoothstep(-.35,.0,r.y))*(1.-.75*dusk);
      roughnessFactor=.105;
    }
    if(pattern==23.)roughnessFactor=.18;
    if(pattern==24.){totalEmissiveRadiance+=vec3(.95,.77,.53)*(.65+.37*dusk);roughnessFactor=.28;}
   `,
        );
  };
  return paint;
}
const swatches = new Map<number, T.Color>();
const paint = (n: number) => {
  let c = swatches.get(n);
  if (!c) {
    c = new T.Color(n);
    swatches.set(n, c);
  }
  return c;
};
export class Batch {
  pts: number[] = [];
  ids: number[] = [];
  tint: number[] = [];
  uv: number[] = [];
  point(x: number, y: number, z: number, col: number, u: number, v: number, map: number, ao = 1) {
    const c = paint(col);
    this.pts.push(x, y, z);
    this.tint.push(c.r * ao, c.g * ao, c.b * ao);
    this.uv.push(u, v, map);
  }
  // Horizontal ribbons use a consistent grain across seams and junctions.
  strip(
    x: number,
    z: number,
    u: number,
    v: number,
    y: number,
    w: number,
    col: number,
    map = 16,
    start = 0,
    end = start,
    shift = 0,
  ) {
    const a = u - x,
      b = v - z,
      l = Math.hypot(a, b);
    if (l < 0.001) return;
    const i = this.pts.length / 3,
      dx = a / l,
      dz = b / l,
      h = w * 0.5,
      scale = map === 3 ? 2.45 : 1.75;
    const p = (s: number, t: number) => {
      const px = x + s * dx - t * dz,
        pz = z + s * dz + t * dx;
      this.point(px, y, pz, col, px / scale, pz / scale, map === 3 ? map + (0.45 * (t - shift)) / h : map);
    };
    p(-start, shift - h);
    p(-start, shift + h);
    p(l + end, shift + h);
    p(l + end, shift - h);
    this.ids.push(i, i + 1, i + 2, i, i + 2, i + 3);
  }
  wall(
    x: number,
    z: number,
    u: number,
    v: number,
    y: number,
    top: number,
    col: number,
    map = 0,
    bottom = 0.55,
    light = 1,
    along = 0,
    rise = 0,
    scale = map===2 ? 1.12 : 2.2,
  ) {
    const k = this.pts.length / 3,
      start=along/scale,end=(along+Math.hypot(u-x,v-z))/scale,
      low=rise*.5,high=(rise+top-y)*.5;
    this.point(x, y, z, col, start, low, map, bottom);
    this.point(u, y, v, col, end, low, map, bottom);
    this.point(u, top, v, col, end, high, map, light);
    this.point(x, top, z, col, start, high, map, light);
    this.ids.push(k, k + 1, k + 2, k, k + 2, k + 3);
  }
  column(
    x: number,
    z: number,
    base: number,
    h: number,
    r: number,
    top: number,
    col: number,
    map = 16,
    sides = 7,
  ) {
    const i = this.pts.length / 3;
    for (let n = 0; n < sides; n++) {
      const k = i + n * 2,
        j = i + ((n + 1) % sides) * 2,
        c = Math.cos((n * Math.PI * 2) / sides),
        s = Math.sin((n * Math.PI * 2) / sides);
      this.point(x + c * r, base, z + s * r, col, c, 0, map, 0.59);
      this.point(x + c * top, base + h, z + s * top, col, c, h, map);
      this.ids.push(k, k + 1, j + 1, k, j + 1, j);
      if (n > 0 && n + 1 < sides) this.ids.push(i + 1, j + 1, k + 1);
    }
  }
  build(material: T.Material) {
    // Tessellate only low, horizontal paving and lane markings. Existing
    // index offsets are also damage masks. Keep the first child triangle
    // in the original slot, appending subdivisions after every mask.
    if (this.uv[2] !== 18) gradePaving(this);
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute(this.pts, 3));
    g.setAttribute('color', new T.Float32BufferAttribute(this.tint, 3));
    g.setAttribute('surfaceRef', new T.Float32BufferAttribute(this.uv, 3));
    g.setIndex(this.ids);
    g.computeVertexNormals();
    const mesh = new T.Mesh(g, material);
    mesh.castShadow = mesh.receiveShadow = true;
    return mesh;
  }
}
const lime = [0xe7dcca, 0xe3dbc7, 0xf4eadc, 0xe2cbae, 0xebe4d4, 0xe1d1b3, 0xe5ded6, 0xcda997, 0xe2cb9c];
const tile = [0xb76343, 0xa9563e, 0xb65b39, 0xbd6b49, 0x99533c];
function gradePaving(b: Batch) {
  const {pts,tint,uv,ids}=b;
  const end=ids.length;
  const length=(a:number,c:number)=>{
    const dx=pts[a*3]-pts[c*3],dz=pts[a*3+2]-pts[c*3+2];
    return dx*dx+dz*dz;
  };
  const halves=new Map<number,number>();
  const middle=(a:number,c:number)=>{
    const key=Math.min(a,c)*0x1000000+Math.max(a,c);
    const found=halves.get(key);
    if(found!==undefined)return found;
    const at=pts.length/3;
    for(let i=0;i<3;i++){
      const u=a*3+i,v=c*3+i;
      pts.push(.5*(pts[u]+pts[v]));
      tint.push(.5*(tint[u]+tint[v]));
      uv.push(.5*(uv[u]+uv[v]));
    }
    halves.set(key,at);
    return at;
  };
  function split(a:number,c:number,d:number,at:number) {
    const ac=length(a,c),cd=length(c,d),da=length(d,a);
    if(Math.max(ac,cd,da)<=36) {
      ids[at]=a;ids[at+1]=c;ids[at+2]=d;
      return;
    }
    if(cd>ac&&cd>=da){ const prev=a;a=c;c=d;d=prev; }
    else if(da>ac){ const prev=a;a=d;d=c;c=prev; }
    const mid=middle(a,c);
    split(a,mid,d,at);
    split(mid,c,d,ids.length);
  }
  for(let i=0;i<end;i+=3) {
    const a=ids[i],c=ids[i+1],d=ids[i+2];
    const y=pts[a*3+1];
    if(y<.005||y>.089||y!==pts[c*3+1]||y!==pts[d*3+1])continue;
    if(length(a,c)>36||length(c,d)>36||length(d,a)>36)split(a,c,d,i);
  }
}
export function wallPaint(row: Shell) {
  const colon = colonPaint(row[4]);
  if (colon) return colon;
  if(aljucen(row[4]))return {col:0xf5f2e9,brick:false};
  const fitted = rondaPaint(row[4]);
  if (fitted !== undefined) return {col:fitted,brick:false};
  if (row[4] === 14354) return { col: 0xe9ba58, brick: false };
  if (row[4] === 14624 || row[4] === 14625) return { col: 0xf2eee3, brick: false };
  if (casaPozoquebrao(row[4])) return { col: cal, brick: false };
  if ((row[1] === 0 || row[1] === 3) && !isBarbano(row[6][0]*.01,row[6][1]*.01)) {
    const coat = streetCoat(row[2], row[4], row[3]);
    return { col: coat.col, brick: !!coat.brick };
  }
  const industrial = row[1] === 1,
    id = row[4],
    brick = !industrial && id % 7 === 0;
  const col = industrial ? 0xbcb7aa : brick ? 0xa46249 : lime[id % lime.length];
  return { col, brick };
}
function apron(b: Batch, row: Shell) {
  for (const [j] of row[8]) {
    const face = edge(row, j, (j + 1) % row[5][0]);
    const nx = Math.sin(face.yaw),
      nz = Math.cos(face.yaw);
    const d = row[1] === 2 ? 6.6 : 2.7;
    b.strip(
      face.x + nz * face.w * 0.5,
      face.z - nx * face.w * 0.5,
      face.x - nz * face.w * 0.5,
      face.z + nx * face.w * 0.5,
      0.009,
      d,
      0xb6aea1,
      1,
      0.14,
      0.14,
      -d * 0.5,
    );
  }
}
export function building(b: Batch, row: Shell, roofOnly = false) {
  const [height, kind, , , id, , xy, tri] = row;
  if (kind >= 4) return;
  const h = height / 100,
    industrial = kind === 1;
  const { col, brick } = wallPaint(row);
  if (!roofOnly) {
    const pozo = casaPozoquebrao(id);
    segments(row,(j,k)=>walls(row,j,k,(x,z,u,v,base,top)=>pozo
      ? muroPozo(b,x,z,u,v,base,top)
      : elevation(b,row,j,k,col,brick,x,z,u,v,base,top)));
  }
  if (casaPozoquebrao(id)) return azoteaPozo(b,row);
  if (id === 16744) {
    cubiertaPuente(b, row);
    return;
  }
  const points = roofPoints(row);
  const zinc = industrial ? sheetMetal(row, points) : undefined;
  const roof = tile[id % 5];
  const start = b.pts.length / 3;
  for (let j = 0; j < xy.length; j += 2) {
    const x = xy[j] * 0.01,
      z = xy[j + 1] * 0.01;
    if (zinc) zinc(b,x,h,z);
    else b.point(x, h, z, roof, x / 1.82, z / 1.82, 7);
  }
  for (let i = 0; i < tri.length; i += 3)
    b.ids.push(start + tri[i], start + tri[i + 2], start + tri[i + 1]);
  if (points) {
    const at = b.pts.length / 3;
    if (zinc) {
      for (const {x,y,z} of points) zinc(b,x,y,z);
      for (const t of roofIndices) b.ids.push(at + t);
      return;
    }
    // Keep tile channels perpendicular to the ridge, even on a skew lot.
    const ridge = points[4], dx = points[5].x - ridge.x, dz = points[5].z - ridge.z;
    const length = Math.hypot(dx,dz) || 1;
    for (const {x,y,z} of points) {
      const along = ((x-ridge.x)*dx + (z-ridge.z)*dz) / length;
      const down = ((z-ridge.z)*dx - (x-ridge.x)*dz) / length;
      const slope = Math.sign(down)*Math.hypot(down,ridge.y-y);
      b.point(x,y,z,roof,along/1.82,slope/1.82,7);
    }
    // Separate normals and UVs at the two vertical gables. Keep the six
    // original triangles in exactly the same order for cuts and falling roofs.
    for (let i=0; i<roofIndices.length; i++) {
      const j = roofIndices[i];
      if (i<3 || (i>=9 && i<12)) {
        const origin = points[i<3?0:2], p = points[j];
        const along = Math.hypot(p.x-origin.x,p.z-origin.z);
        b.ids.push(b.pts.length/3);
        b.point(p.x,p.y,p.z,col,along/(brick?1.12:2.2),(p.y-h)*.5,brick?2:0);
      } else b.ids.push(at+j);
    }
  }
}
export function frontage(rows: Shell[], data: Valley) {
  const result: Front[] = [];
  for (const row of rows)
    for (const [i, p] of colonEdges(row)) {
      if (landmarks.has(row[4]) || (i === 14 && sanAntonio(row))) continue;
      const door=entry(row);
      const f = { ...edge(row, i, (i + 1) % row[5][0]), shellId: row[4], edgeId: i, threshold:door?.face===i?door.half:undefined };
      const branch = data.places[p]?.[6];
      if (branch) {
        const shift = (offset: number, w: number): Front => ({
          ...f,
          x: f.x + Math.cos(f.yaw) * offset,
          z: f.z - Math.sin(f.yaw) * offset,
          w,
          town: row[2],
          floors: row[3],
          kind: row[1],
          seed: row[4] * 127 + i,
        });
        if (Math.hypot(f.x - branch.x, f.z - branch.z) > Math.abs(branch.offset) + 0.15) {
          result.push({
            ...shift(0, f.w),
            project: branch.project,
            address: branch.address,
            place: data.places[p][0],
          });
          continue;
        }
        const left = (f.w - branch.span) * 0.5 + branch.offset,
          right = (f.w - branch.span) * 0.5 - branch.offset;
        if (left > 0.18) result.push(shift((left - f.w) * 0.5, left));
        if (right > 0.18) result.push(shift((f.w - right) * 0.5, right));
        result.push({
          ...shift(branch.offset, branch.span),
          project: branch.project,
          address: branch.address,
          place: data.places[p][0],
        });
        continue;
      }
      if (p === -3 && f.w > 16) {
        const dx = Math.cos(f.yaw),
          dz = -Math.sin(f.yaw),
          part = 15;
        result.push({
          ...f,
          x: f.x + part * 0.5 * dx,
          z: f.z + part * 0.5 * dz,
          w: f.w - part,
          town: row[2],
          floors: row[3],
          kind: row[1],
          seed: row[4],
        });
        f.x -= (f.w - part) * 0.5 * dx;
        f.z -= (f.w - part) * 0.5 * dz;
        f.w = part;
      }
      result.push({
        ...f,
        town: row[2],
        floors: row[3],
        kind: row[1],
        seed: row[4] * 127 + i,
        place:
          p === -4
            ? 'Torre de La Silera'
            : p === -5
              ? 'Costado del Calderón'
              : p === -2
                ? 'Torre del Marqués'
                : p === -3
                  ? 'Esquina 19/91'
                  : data.places[p]?.[0],
      });
    }
  return result;
}
export function fabric([buildings, lanes]: Block, mat: T.Material, places: Valley['places'], masks?: Masking) {
  const b = new Batch(),
    slices: Slice[] = [],
    trees: number[][] = [];
  for (const shell of buildings) {
    if (shell[1] >= 4 || landmarks.has(shell[4])) continue;
    apron(b, shell);
    const first = b.ids.length;
    building(b, shell);
    returns(b, shell);
    if (masks) claim(slices, shell[4], first, b.ids.length);
  }
  for (const road of lanes) {
    // The railway now crosses under Calle Tentudía. No flat road or lamps on the rails.
    if ((road[0]===344633 && road[1]===-132619) || (road[0]===344622 && road[1]===-130397)) continue;
    lane(b, road, trees, places, masks ? slices : undefined);
    ironwork(b, road);
  }
  const body = b.build(mat);
  masks?.indexed(body, slices);
  return { body, trees };
}
