import * as T from 'three';
import { roadWear } from '../road-wear';
import type { Part } from '../city';
import { crown } from '../orchard';
import { Yard } from './puebla';
import { approach, cabrillasStops } from './cabrillas-viario';
import { earthworks, cabrillasLevel } from './cabrillas-lecho';
import { pozo, pozoSolids, westSpine } from './pozoquebrao';
import { barrierBase } from './barriers';
import { claim, type Slice, type Masking } from './masking';

// ES040, hy-p:Crossing intersecting Arroyo de las Cabrillas, south of the
// roundabout. X is cross-deck, Z points from Montijo towards Puebla.
const centerX = 3065.75, centerZ = 388.16, angle = Math.atan2(3.16,8.52);
const c = Math.cos(angle), s = Math.sin(angle), rails = [-4.47,4.47];
const { sin, cos, PI, hypot } = Math;
const tau = PI*2;
type Pair = [number,number];
// Individual trunk positions are an interpretation of the lines of crowns in
// PNOA Máxima Actualidad. Allow clearance to the car lanes and cycle track.
const grove: Pair[] = [
  [2986,410],[2991,408.8],[2995,408.5],[3001,407.97],[3006,407],[3012,406.3],
  [3018,405.8],[3022.8,405.8],[3028.2,404.4],[3033,402.3],[3038,401.6],
  [3043,398.5],[3048.6,396.6],[3051.7,396.1],[3054.1,394.83],
  [3015,387.8],[3020.3,386.7],[3025.6,385.6],[3030.5,384.4],[3036,381.5],
  [3073.44,393.01],[3076.5,383.8],[3080.7,392.2],[3082.2,384.2],
  [3086.7,391.7],[3088,383.6],[3093.7,391.1],[3096.3,384.7],
  [3100.4,391.2],[3106.4,384.5],[3112.5,390.9],[3119,384.5],
  [3124.5,390.4],[3129.6,383.8],[3137.2,390.7],[3143.2,384.7],
];

export function bridgeSolids(): Part[] {
  const fixtures: Part[] = rails.map((x,i)=>({
    x:centerX+c*x, z:centerZ+s*x, y:.61, w:.24, d:10.5, h:1.22, ry:-angle,
    surface:'steel',color:'#e4e6df',fixed:true,breakaway:barrierBase.cabrillas+i,
  }));
  // The concrete end blocks still support the deck after losing a metal rail.
  for(const x of rails)for(const z of [-5.1,5.1])fixtures.push({
    x:centerX+c*x-s*z,z:centerZ+s*x+c*z,y:.41,w:.42,d:.51,h:.82,ry:-angle,
    surface:'stone',color:'#b5ab9b',fixed:true,
  });
  fixtures.push({x:centerX-c*6.756-s*4.387,z:centerZ-s*6.756+c*4.387,y:.58,w:.223,d:8.872,h:1.16,ry:-angle,surface:'steel',color:'#f4f3e8',fixed:true,breakaway:barrierBase.cabrillas+2},...cabrillasStops());
  for (const [x,z] of grove) fixtures.push({
    x,z,y:1.63+(cabrillasLevel(x,z,0)??0),w:.45,d:.45,h:3.26,shape:'cylinder',surface:'wood',color:'#756349',fixed:true,
  });
  fixtures.push(
    {x:centerX-c*6.665-s*10.548,z:centerZ-s*6.665+c*10.548,y:.55,w:.51,d:1.923,h:1.1,ry:-angle,surface:'steel',color:'#a54131',fixed:true},
    {x:centerX-c*7.338-s*12.048,z:centerZ-s*7.338+c*12.048,y:.45,w:.45,d:.45,h:.9,shape:'cylinder',surface:'steel',color:'#495048',fixed:true},
  );
  return fixtures.concat(pozoSolids());
}

const stone = 0xc3b9ab, rail = 0xf4f3e8, iron = 0xd7d9d4;
function crossing(f:Yard,slices:Slice[]) {
  f.place(centerX,centerZ,angle);
  const rod = f.rod.bind(f);
  // Converging hard shoulders preserve both 2.85 m lanes. No solid or high
  // step across the road, including the expansion joints.
  for(const sign of [-1,1]) {
    const x = 4.47*sign;
    f.box(x,.112,0,.33,.204,10.52,0xa69b88,1);
    f.box(x,.22,0,.38,.07,10.55,stone,1);
    for(let i=0;i<10;i++) {
      const z = i-4.5;
      f.box(3.626*sign,.072,z,1.51,.045,.995, i%3 ? stone : 0xbfb5a7,1);
      const edge = 2.964*sign;
      f.box(edge,.066,z,.202,.078,.986,0xd4cabc,1);
      if(i%4===0) {
        f.box(2.694*sign,.039,z,.199,.012,.455,0x353934);
        for(let l=-4;l<=4;l++) f.box(2.694*sign,.047,z+l*.05,.19,.012,.016,0x7d7a71);
      }
    }
    for (const end of [-1,1]) {
      const z = end*5.1;
      f.box(x,.366,z,.42,.725,.51,0xb5ab9b,1);
      f.box(x,.758,z,.474,.092,.571,stone,1);
      f.box(x,.808,z,.423,.038,.516,0xe3d9c9,1);
      f.box(x,.48,z+.265*end,.16,.28,.026,0x41494b);
      for(const d of [-1,1]) f.box(x,.48+d*.063,z+.281*end,.121,.064,.013,0xf6d692,4);
      f.box(0,.034,4.82*end,5.64,.005,.043,0x655f59);
    }
    const first=f.ids.length;
    for(let i=0;i<=6;i++) {
      const z = -4.8 + i*1.6;
      f.box(x,.271,z,.185,.049,.223,iron);
      f.box(x,.693,z,.077,.819,.071,rail);
      for(const d of [-1,1]) rod([x,.294,z+d*.085],[x,.311,z+d*.085],.018,0xa8a7a5);
    }
    rod([x,1.118,-4.89],[x,1.118,4.89],.041,rail,0,.041,12);
    for(const y of [.404,.632,.86]) rod([x,y,-4.8],[x,y,4.8],.023,rail,0,.023,8);
    for(const end of [-1,1]) {
      // Swept round ends return into the parapet.
      for(let j=0;j<7;j++) {
        const at = (u:number):[number,number,number] => [x,.965+.153*cos(u),end*(4.89+.153*sin(u))];
        rod(at(j*PI/14),at((j+1)*PI/14),.041,rail);
      }
      rod([x,.965,5.043*end],[x,.792,5.043*end],.041,rail);
    }
    claim(slices,barrierBase.cabrillas+(sign>0?1:0),first,f.ids.length);
  }
  f.place();
}

// Burnt-red segregated path and broken central marking, curving away to
// Pozoquebrao. Measured from the aerial view rather than a straight offset.
function cycleway(f:Yard) {
  const knots:Pair[] = [...westSpine,[2967,414.9],[2992,412.7],[3029.8,409.25],[3033,408.3],
    [3052.1,399.7],[3055.1,398.3],[3058.72,395.8],[3060,393.07],[3060.67,391.29],
    [3061.96,387.91],[3063.51,383.79],[3064.31,381.44],[3064.32,380.22],
    [3064.291,376.047],[3064.987,371.324],[3066.244,368.366]];
  const path = new T.CatmullRomCurve3(knots.map(([x,z])=>new T.Vector3(x,0,z)));
  const points = path.getSpacedPoints(Math.ceil(path.getLength()/.86));
  // A shared cross-section at each knot avoids overlapping coplanar
  // rectangles at bends. The red pavement is inlaid between edge bands.
  const stations=points.map((a,i)=>{
    const l=points[Math.max(0,i-1)],r=points[Math.min(points.length-1,i+1)];
    const norm=hypot(r.x-l.x,r.z-l.z)||1;
    const nx=(l.z-r.z)/norm,nz=(r.x-l.x)/norm;
    const w=.63+.44*T.MathUtils.smoothstep(hypot(a.x-centerX,a.z-centerZ),6.8,11.3);
    const y=.115+.03*(1-T.MathUtils.smoothstep(hypot(a.x-centerX,a.z-centerZ),9,15));
    return {w,p:(q:number,dy=0):[number,number,number]=>[a.x+nx*q,y+dy,a.z+nz*q]};
  });
  f.place();
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i];
    f.quad(a.p(-a.w),a.p(a.w),b.p(b.w),b.p(-b.w),points[i].z<377&&points[i].z>369?0xb88271:0xb36451,1);
    for(const t of [-1,1]){
      const u=t*a.w,v=t*b.w;
      f.quad(a.p(u),a.p(u+t*.087),b.p(v+t*.087),b.p(v),0xddcdb3,1);
      f.quad(a.p(u+t*.087),a.p(u+t*.087,-.138),b.p(v+t*.087,-.138),b.p(v+t*.087),0x897965,1);
      f.quad(a.p(u-t*.108,.008),a.p(u-t*.056,.008),b.p(v-t*.056,.008),b.p(v-t*.108,.008),0xe5dcca,6);
    }
    if(i%2===0 && i>4)f.quad(a.p(-.043,.009),a.p(.043,.009),b.p(.043,.009),b.p(-.043,.009),0xf3e3c9,6);
  }
  f.place();
}

function banks(f:Yard,mobile:boolean) {
  earthworks(f,mobile);
}

function bridgeMaterial(wet:T.IUniform<number>) {
  const mat = new T.MeshStandardMaterial({roughness:.79,vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=> 'cabrillas-6';
  mat.onBeforeCompile = shader=>{
    const header = 'varying vec3 crossingBase; varying float crossingCoat; uniform float arroyoWet;\n';
    shader.uniforms.arroyoWet=wet;
    shader.vertexShader = header+'attribute float coat;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n crossingBase=position-vec3(3065.,0.,388.); crossingCoat=coat;');
    shader.fragmentShader=header+roadWear+shader.fragmentShader.replace('#include <color_fragment>',`
    #include <color_fragment>
    vec3 grainPoint=floor(crossingBase*vec3(61.,47.,67.));
    vec3 jitter = fract(grainPoint*vec3(.113,.173,.153));
    jitter+=dot(jitter,jitter.yxz+25.711);
    float grains=fract((jitter.x+jitter.y)*jitter.z);
    if(crossingCoat==1.) {
      float wash = sin(crossingBase.x*1.13+crossingBase.z*.89+sin(crossingBase.z*2.7));
      diffuseColor.rgb*=.87+.28*grains+.052*wash;
    }
    if(crossingCoat==2.) {
      float fluting=sin(crossingBase.x*103.+77.*crossingBase.z+sin(crossingBase.y*6.));
      diffuseColor.rgb*=(.73+.46*grains+.16*fluting)*(.77+.23*smoothstep(.03,1.7,crossingBase.y));
    }
    if(crossingCoat==3.)diffuseColor.rgb*=.81+.42*grains;
    if(crossingCoat==4.)totalEmissiveRadiance+=vec3(1.,.764,.446);
    if(crossingCoat==5.){
      vec2 st=mat2(.906,.423,-.423,.906)*crossingBase.xz/.373;
      vec2 width=fwidth(st)+.001;
      vec2 joint=smoothstep(vec2(.008)-width,vec2(.008)+width,abs(fract(st+.5)-.5));
      float check=mod(dot(floor(st),vec2(1.)),2.);
      float fine=1.-smoothstep(.15,.83,max(width.x,width.y));
      vec3 paving=mix(vec3(.568,.388,.284),mix(vec3(.371,.115,.074),vec3(.787,.743,.64),check),fine);
      diffuseColor.rgb=paving*(.87+.22*grains)*(1.-.41*fine*(1.-joint.x*joint.y));
    }
    if(crossingCoat==6.)diffuseColor.rgb=trafficPaint(diffuseColor.rgb,crossingBase.xz);
    if(crossingCoat==8.){
      float slope=sin(dot(crossingBase,vec3(3.21,17.14,.91))+1.16*sin(crossingBase.z*3.1));
      float shade=smoothstep(-3.,.08,crossingBase.y);
      diffuseColor.rgb*=(.73+.43*grains+.086*slope)*(.47+.53*shade);
      float saturated=smoothstep(.02,.48,arroyoWet)*(1.-smoothstep(-2.,.19,crossingBase.y));
      diffuseColor.rgb*=1.-saturated*.38;
    }
    if(crossingCoat==9.)diffuseColor.rgb*=.892+.25*grains;
    if(crossingCoat==10.){
      vec2 uv=mat2(.996,.089,-.089,.996)*crossingBase.xz*3.87;
      vec2 aa=fwidth(uv)+.002;
      vec2 gap=smoothstep(vec2(.019)-aa,vec2(.019)+aa,abs(fract(uv+.5)-.5));
      float fade=1.-smoothstep(.26,.64,max(aa.x,aa.y));
      diffuseColor.rgb*=(.85+.22*grains)*(1.-.56*fade*(1.-gap.x*gap.y));
    }
    if(crossingCoat==7.)diffuseColor.rgb*=.83+.28*grains+.063*sin(crossingBase.z*3.13);
    `);
  };
  return mat;
}

export function cabrillas(mobile:boolean,clock:T.IUniform<number>,canopy?:T.Texture,masks?:Masking,wet:T.IUniform<number>={value:0}) {
  const group = new T.Group();
  group.name = 'Puente del arroyo de las Cabrillas';
  const f = new Yard();
  const slices:Slice[]=[];
  crossing(f,slices);
  pozo(f,mobile,slices);
  cycleway(f);
  approach(f,mobile,slices);
  banks(f,mobile);
  const leaf = new T.MeshStandardMaterial({
    roughness:.87,vertexColors:true,alphaTest:.43,side:T.DoubleSide,map:canopy??null,
  });
  leaf.customProgramCacheKey=()=> 'bosque-cabrillas-1';
  leaf.onBeforeCompile = shader=>{
    shader.uniforms.cabrillasWind = clock;
    shader.vertexShader='uniform float cabrillasWind; attribute float flex;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>',`
      #include <begin_vertex>
      float rustle = dot(instanceMatrix[3].xz,vec2(.07,.13))+cabrillasWind;
      transformed.xz += flex * vec2(sin(rustle*1.77+position.y*4.),cos(rustle*1.19))*.013;
      `);
  };
  type Plant = [x:number, y:number, z:number, w:number, h:number, d:number, color:number];
  const trees:Plant[] = [], scrub:Plant[] = [];
  // Broken strips of reeds along the water, leaving the mill gates clear.
  for(let i=0;i<24;i++) {
    const a=3076+i*.91;
    scrub.push([a,.42,393.16-.038*(a-3074),1.02+f.random(),.78+f.random()*.62,1.1,0xcacb91]);
  }
  const palette = [0xe8edbd,0xced8a8,0xdae8cd,0xbecbaf,0xe3d5a1];
  for(const [i,[x,z]] of grove.entries()) {
    const foot = cabrillasLevel(x,z,0)??0;
    const lean = f.random()*.36-.18, root = .182+.077*f.random();
    const h = 2.14 + 1.16*f.random();
    const ht = 3.74+3.46*f.random();
    const bare = x>3070 && x<3098;
    const w = (bare?2.36:3.5)+f.random()*(bare?1.32:2.56);
    f.rod([x,foot-.147,z],[x+lean*.52,1.07,z],root*1.23,0x655949,2,root*.83,9);
    f.rod([x+lean*.52,1.07,z],[x+lean,h,z-.14],root*.84,0x726451,2,root*.66,8);
    for(let j=0;j<5;j++) {
      const a = i*1.85+tau*j/5;
      const reach=w*(.125+.11*f.random());
      const dx=cos(a)*reach,dz=sin(a)*reach;
      const fork=h+.66+f.random()*1.04;
      f.rod([x+lean,h-.39,z-.12],[x+dx,fork,z+dz],root*.44,0x675a4b,2,.057);
      f.rod([x+dx,fork,z+dz],[x+dx*1.23,fork+.87,z+dz*1.32],.061,0x7c6c56,2,.019);
      if(bare){
        // Winter silhouettes above the east bank. Taper the small forks
        // into the gaps between neighbouring crowns.
        for(const side of [-1,1]){
          const tip: [number,number,number]=[x+dx*2.15+sin(a)*side*.55,fork+2.01+sin(i+j)*.58,z+dz*2.15-cos(a)*side*.55];
          f.rod([x+dx*1.23,fork+.87,z+dz*1.32],tip,.027,0x735a48,2,.007,4);
          if(!mobile)f.rod(tip,[tip[0]+.37*side,tip[1]+.55,tip[2]-.26],.009,0x675741,2,.003,3);
        }
      }else if(j%2===0) {
        const depth=.56+.18*cos(i*1.71+j*.93);
        const clear=x<3058&&z>390?.52:0;
        trees.push([x+dx,h+ht*(.39+.071*sin(i+j))+clear,z+dz,w*.65,ht*.64,w*depth,palette[(i+j)%palette.length]]);
      }
    }
    if(!bare)trees.push([x+lean,h+ht*.61,z,w,ht*.82,w*(.79+.15*sin(i*1.63)),palette[i%palette.length]]);
    for(let j=0;j<(mobile?2:4);j++) {
      const a=tau*f.random(),r=.61+f.random()*1.36;
      const l=.62+f.random()*1.34;
      scrub.push([x+r*cos(a),(cabrillasLevel(x+r*cos(a),z+r*sin(a),0)??0)+l*.24,z+r*sin(a),l,l*.81,l*.88,palette[(i+j)%5]]);
    }
    // Tapered grass blades in wind-fanned tufts next to each trunk.
    for(let j=0;j<(mobile?12:28);j++) {
      const phase=tau*f.random(),r=.3+1.6*f.random();
      const u=x+r*cos(phase),v=z+r*sin(phase),width=.043+f.random()*.047;
      const y=cabrillasLevel(u,v,0)??0,m=y+.19+f.random()*.43;
      f.quad([u-width,y-.061,v],[u+width,y-.061,v],[u+.157,m,v+.11],[u+.148,m,v+.11],j%3?0x838348:0xb8a15c,3);
    }
  }
  const structural = bridgeMaterial(wet);
  const deck = new T.Mesh(f.finish(),structural);
  masks?.indexed(deck,slices);
  deck.name = 'Calle Cabrilla · paso y carril bici';
  deck.castShadow = deck.receiveShadow = true;
  group.add(deck);
  const planted: T.InstancedMesh[] = [];
  for(const foliage of ['orange','bush'] as const) {
    const plants = foliage==='orange' ? trees : scrub;
    const geometry = crown({x:1,y:0,z:0,w:1,d:1,h:1,foliage,surface:'plant',color:'#839050'},true);
    const mesh = new T.InstancedMesh(geometry,leaf,plants.length);
    mesh.name = foliage==='orange' ? 'Copas de ribera' : 'Sotobosque';
    const matrix = new T.Matrix4(), scale = new T.Vector3(), tint = new T.Color();
    for(const [i,[x,y,z,w,h,d,color]] of plants.entries()) {
      mesh.setMatrixAt(i,matrix.makeRotationY(tau*f.random()).scale(scale.set(w,h,d)).setPosition(x,y,z));
      mesh.setColorAt(i,tint.setHex(color));
    }
    mesh.castShadow = foliage==='orange' || !mobile;
    mesh.receiveShadow = true;
    group.add(mesh);
    planted.push(mesh);
  }
  return {
    group,
    dispose(){
      group.removeFromParent();
      deck.geometry.dispose();
      structural.dispose();
      for(const mesh of planted) { mesh.geometry.dispose(); mesh.dispose(); }
      leaf.dispose();
    },
  };
}
