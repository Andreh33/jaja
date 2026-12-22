import * as T from 'three';
import type { Part } from '../city';
import { crown } from '../orchard';
import { Yard } from './puebla';
import { approach } from './cabrillas-viario';

// ES040, hy-p:Crossing intersecting Arroyo de las Cabrillas, south of the
// roundabout. X is cross-deck, Z points from Montijo towards Puebla.
const centerX = 3065.75, centerZ = 388.16, angle = Math.atan2(3.16,8.52);
const c = Math.cos(angle), s = Math.sin(angle), rails = [-4.47,4.47,-6.631,-7.073];
const { sin, cos, PI, hypot } = Math;
const tau = PI*2;
type Pair = [number,number];
// Individual trunk positions are an interpretation of the lines of crowns in
// PNOA Máxima Actualidad. Allow clearance to the car lanes and cycle track.
const grove: Pair[] = [
  [2986,410],[2991,408.8],[2995,408.5],[3001,407.97],[3006,407],[3012,406.3],
  [3018,405.8],[3022.8,405.8],[3028.2,404.4],[3033,402.3],[3038,401.6],
  [3043,398.5],[3048.6,396.6],[3052.1,393.6],[3054.1,386.5],
  [3015,387.8],[3020.3,386.7],[3025.6,385.6],[3030.5,384.4],[3036,381.5],
  [3072.5,391.4],[3076.5,383.8],[3080.7,392.2],[3082.2,384.2],
  [3086.7,391.7],[3088,383.6],[3093.7,391.1],[3096.3,384.7],
  [3100.4,391.2],[3106.4,384.5],[3112.5,390.9],[3119,384.5],
  [3124.5,390.4],[3129.6,383.8],[3137.2,390.7],[3143.2,384.7],
];

export function bridgeSolids(): Part[] {
  const fixtures: Part[] = rails.map(x=>({
    x:centerX+c*x, z:centerZ+s*x, y:.61, w:.24, d:10.5, h:1.22, ry:-angle,
    surface:'steel',color:'#e4e6df',fixed:true,
  }));
  for (const [x,z] of grove) fixtures.push({
    x,z,y:1.63,w:.45,d:.45,h:3.26,shape:'cylinder',surface:'wood',color:'#756349',fixed:true,
  });
  fixtures.push(
    {x:3056.563,z:393.763,y:.55,w:.51,d:1.923,h:1.1,ry:-angle,surface:'steel',color:'#a54131',fixed:true},
    {x:3056.028,z:395.164,y:.45,w:.45,d:.45,h:.9,shape:'cylinder',surface:'steel',color:'#495048',fixed:true},
  );
  return fixtures;
}

const stone = 0xc3b9ab, rail = 0xf4f3e8, iron = 0xd7d9d4;
function crossing(f:Yard) {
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
  }
  f.place();
}

// Burnt-red segregated path and broken central marking, curving away to
// Pozoquebrao. Measured from the aerial view rather than a straight offset.
function cycleway(f:Yard) {
  const knots:Pair[] = [[2967,414.9],[2992,412.7],[3029.8,409.25],[3033,408.3],
    [3052.1,399.7],[3055.1,398.3],[3058.72,395.8],[3060,393.07],[3060.67,391.29],
    [3061.92,387.91],[3063.45,383.79],[3064.17,381.44],[3064.32,380.22],
    [3064.291,376.047],[3064.987,371.324],[3066.244,368.366]];
  const path = new T.CatmullRomCurve3(knots.map(([x,z])=>new T.Vector3(x,0,z)));
  const points = path.getSpacedPoints(Math.ceil(path.getLength()/.86));
  for(let i=1;i<points.length;i++) {
    const a=points[i-1], b=points[i];
    const d=f.face(a.x,a.z,b.x,b.z);
    const strip=(y:number,z:number,width:number,color:number,length=d+.03)=>{
      f.quad([-length/2,y,z-width],[length/2,y,z-width],[length/2,y,z+width],[-length/2,y,z+width],color,1);
    };
    const width = .63+.44*T.MathUtils.smoothstep(hypot(a.x-centerX,a.z-centerZ),6.8,11.3);
    strip(.097,0,width+.087,0xddcdb3);
    strip(.1,0,width,a.z<377 && a.z>369?0xb88271:0xb36451);
    for(const side of [-1,1]) strip(.105,(width-.082)*side,.026,0xe5dcca);
    if(i%2===0) strip(.109,0,.044,0xf3e3c9,.57);
  }
  f.place();
}

function banks(f:Yard,mobile:boolean) {
  const count=mobile?118:208;
  for(const side of [-1,1]) for(let i=0;i<count;i++) {
    const x=3071.64 + 49*(i+f.random())/count;
    const z=388.13-.0146*(x-3071)+side*(1.15+.23*sin(x*.93)+f.random()*1.68);
    const shade=f.random();
    const colour=shade<.42?0x7d8649:shade<.72?0xafaa66:0x788647;
    const tall=.31+f.random()*.54*(.59+.42*sin(x*1.93));
    for(let k=0;k<6;k++) {
      const a=tau*k/6+f.random()*.44;
      const u=cos(a),v=sin(a), h=tall*(.67+f.random()*.69);
      const dx=u*.12,dz=v*.12;
      f.quad([x+dx-v*.036,.05,z+dz+u*.036],[x+dx+v*.036,.05,z+dz-u*.036],
        [x+dx*2.7+.007,h,z+dz*2.7],[x+dx*2.7,h,z+dz*2.7+.007],colour,3);
    }
    if(shade<.28) {
      f.rod([x,.061,z],[x+.07,tall+.19,z+.02],.009,0x948449,3,.005,4);
      f.rod([x+.07,tall+.19,z+.02],[x+.08,tall+.33,z+.023],.025,0x684d35,3,.016,5);
    }
    if(shade>.43) {
      f.rod([x,.017,z-side*.49],[x+.023,.113+shade*.073,z-side*.49],.093+.084*shade,shade>.69?0x92846d:0x847966,1,.049+.056*shade,5);
    }
  }
}

function bridgeMaterial() {
  const mat = new T.MeshStandardMaterial({roughness:.79,vertexColors:true,side:T.DoubleSide});
  mat.customProgramCacheKey=()=> 'cabrillas-2';
  mat.onBeforeCompile = shader=>{
    const header = 'varying vec3 crossingBase; varying float crossingCoat;\n';
    shader.vertexShader = header+'attribute float coat;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n crossingBase=position-vec3(3065.,0.,388.); crossingCoat=coat;');
    shader.fragmentShader=header+shader.fragmentShader.replace('#include <color_fragment>',`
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
    if(crossingCoat==6.)diffuseColor.rgb*=.71+.28*grains-.36*step(.91,grains);
    if(crossingCoat==7.)diffuseColor.rgb*=.83+.28*grains+.063*sin(crossingBase.z*3.13);
    `);
  };
  return mat;
}

export function cabrillas(mobile:boolean,clock:T.IUniform<number>,canopy?:T.Texture) {
  const group = new T.Group();
  group.name = 'Puente del arroyo de las Cabrillas';
  const f = new Yard();
  crossing(f);
  cycleway(f);
  approach(f,mobile);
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
    const lean = f.random()*.36-.18, root = .182+.077*f.random();
    const h = 2.14 + 1.16*f.random();
    const ht = 3.74+3.46*f.random();
    const bare = x>3070 && x<3098;
    const w = (bare?2.36:3.5)+f.random()*(bare?1.32:2.56);
    f.rod([x,-.12,z],[x+lean*.52,1.07,z],root*1.23,0x655949,2,root*.83,9);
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
      }else if(j%2===0) trees.push([x+dx,h+ht*.34,z+dz,w*.65,ht*.71,w*.74,palette[(i+j)%palette.length]]);
    }
    if(!bare)trees.push([x+lean,h+ht*.61,z,w,ht*.82,w*.88,palette[i%palette.length]]);
    for(let j=0;j<(mobile?2:4);j++) {
      const a=tau*f.random(),r=.61+f.random()*1.36;
      const l=.62+f.random()*1.34;
      scrub.push([x+r*cos(a),l*.24,z+r*sin(a),l,l*.81,l*.88,palette[(i+j)%5]]);
    }
    // Tapered grass blades in wind-fanned tufts next to each trunk.
    for(let j=0;j<(mobile?12:28);j++) {
      const phase=tau*f.random(),r=.3+1.6*f.random();
      const u=x+r*cos(phase),v=z+r*sin(phase),width=.043+f.random()*.047;
      const m=.19+f.random()*.43;
      f.quad([u-width,.017,v],[u+width,.017,v],[u+.157,m,v+.11],[u+.148,m,v+.11],j%3?0x838348:0xb8a15c,3);
    }
  }
  const structural = bridgeMaterial();
  const deck = new T.Mesh(f.finish(),structural);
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
