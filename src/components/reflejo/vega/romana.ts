import * as T from 'three';
import type { Part } from '../city';
import { Yard } from './puebla';
import { bake, fixture, groupAt } from './mercoguadiana-kit';
import { parked, parkedSolids, type Parked } from './eurospar-parking';
import { bark, zinc, lens } from './avenidas-acabados';
import { plazaBreeze } from './montijo-breeze';
import { kiosk, pumps, forecourtX, station } from './romana-estacion';
import { corner } from './romana-esquina';
import { junction, vergePlanting, vergeSolids } from './romana-isletas';
import { lights, poles, paintShader, pavingAndLights } from './romana-calzada';

// Origin on the axis of the park gate, +X along the fence to the east.
const gate={ x:2910.15,z:1251.38,yaw:.1223 };
const cars:Parked[]=[[-18.788,-18.427,1.574,0xe5e4dc]];
const palms=[[-29.496,-30.694,3.187],[-33.511,-30.156,3.735]];
const center=[-46.497,-40.669];

export function romanaSolids():Part[]{
  const parts:Part[]=[...parkedSolids(gate,cars),
    fixture(gate,-15.448,-14.018,17.119,5.75,3.045),
    fixture(gate,-6.358,-4.117,.69,.69,.854),fixture(gate,-6.358,-7.95,.69,.69,.854),
    {...fixture(gate,forecourtX,-21.394,10.384,17.192,1.225),y:5.971},
  ];
  // Match pedestrian support to the flagged apron, ramp and carriageway.
  for(const [x,z,w,d,h,turn=0] of [
    [14.741,-7.413,42.563,14.71,.119],
    [.031,-17.911,14.602,6.401,.046],
    [1.737,-33.278,59.031,24.301,.091],
    [0,-34.174,4.817,3.519,.113,-.042],
    [-6.908,-34.467,8.782,3.318,.176,-.042],
    [19.123,-33.373,33.301,3.319,.176,-.042],
    [-32.158,-13.513,10.245,14.88,.046],
  ]) parts.push(fixture(gate,x,z,w,d,h,turn));
  for(const z of pumps) {
    parts.push(fixture(gate,forecourtX,z,1.224,5.082,.27));
    parts.push(fixture(gate,forecourtX,z+.498,.656,.561,5.37));
    parts.push(fixture(gate,forecourtX,z-.737,.819,1.208,2.302));
  }
  for(const [x,z,h] of lights)parts.push(fixture(gate,x,z,.181,.181,h));
  for(const [x,z,angle,kind] of poles)parts.push(fixture(gate,x,z,.091,.091,kind==='round'?1.511:2.473,angle));
  for(const [x,z,h] of palms)parts.push(fixture(gate,x,z,.719,.719,h));
  parts.push(fixture(gate,center[0],center[1],.209,.209,12.69));
  parts.push(...vergeSolids(gate));
  return parts;
}

// One wind-animated crown mesh for the two squat palms at the filling
// station. Retain the three existing tall palms planted by glorietas.ts.
function plant(g:T.Group, f:Yard, canopy:T.Texture,mobile:boolean){
  const leaves=new Yard(),uv:number[]=[],flex:number[]=[];
  for(const [x,z,h] of palms) {
    f.place(x,z);
    f.rod([0,.081,0],[0,.218,0],.931,0xb7ad9b,0,.952,12);
    f.rod([0,.216,0],[0,.229,0],.814,0x806848,0,.814,12);
    f.rod([0,.22,0],[0,h,0],.379,0x68513e,bark,.301,10);
    for(let i=0;i<15;i++) {
      const t=h-1.785+i*.106;
      f.rod([0,t,0],[0,t+.114,0],.318+i*.006,i%3===0?0x664732:0x927759,bark,.378+i*.006,8);
    }
    const n=mobile?18:29;
    for(let i=0;i<n;i++){
      const rank=i/n,a=rank*1.717;
      leaves.place(x,z,i*2.399+x*2.5);
      const point=(t:number,d:number):[number,number,number]=>[
        d*(.423-.214*t),
        h-.184+2.827*t-(.768+2.79*rank)*t*t-.121*Math.abs(d),
        (.941+a)*t];
      const cuts=mobile?4:6;
      for(let j=0;j<cuts;j++)for(const d of [-1,1]){
        const u=j/cuts,v=(j+1)/cuts,s=.25+.244*d;
        leaves.quad(point(u,d),point(u,0),point(v,0),point(v,d),i%3===0?0xadc384:0xc2cd83,0,.91-rank*.314);
        uv.push(s,.006+.487*u,.25,.006+.487*u,.25,.006+.487*v,s,.006+.487*v);
        flex.push(.133*u*u,.094*u*u,.094*v*v,.133*v*v);
      }
    }
  }
  f.place();
  // Reuse the palm atlas, depth pass and wind clock for the low hedge and
  // broadleaf tree clusters, with fewer sprays on the small clipped bushes.
  for(const [x,y,z,w,h,d,yaw,color] of vergePlanting(f)){
    const count=y<1?(mobile?12:26):(mobile?22:47);
    for(let i=0;i<count;i++){
      const a=i*2.399+yaw, u=(i+.5)/count;
      const r=Math.sqrt(u*(1-u))*.736;
      leaves.place(x+w*r*Math.cos(a),z+d*r*Math.sin(a),a-Math.PI*.5);
      const half=w*(.109+.04*Math.cos(i));
      const b=y+h*((u-.5)*.568-.138),rise=h*(.137+.186*u);
      const tip=d*(.253-.114*u);
      leaves.quad([-half,b,0],[half,b,0],[half,b+rise,tip],[-half,b+rise,tip],color,0,.53+.44*u);
      uv.push(.006,.506,.494,.506,.494,.994,.006,.994);
      const strength=h*.018;
      flex.push(.002,.002,strength,strength);
    }
  }
  const geometry=leaves.finish();
  geometry.setAttribute('uv',new T.Float32BufferAttribute(uv,2));
  geometry.setAttribute('flex',new T.Float32BufferAttribute(flex,1));
  const mat=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide,map:canopy,alphaTest:.32});
  const phase={value:new T.Vector2()},tree=new T.Mesh(geometry,mat);
  tree.name='Palmeras, arboleda y setos de la glorieta';
  tree.customDepthMaterial=plazaBreeze(mat,phase);
  tree.castShadow=tree.receiveShadow=true;
  g.add(tree);
  return phase;
}

function circle(f:Yard) {
  f.place(center[0],center[1]);
  // One red segment for every other pale segment of the existing kerb.
  for(let i=0;i<42;i+=2){
    const a=2*Math.PI*i/42,b=2*Math.PI*(i+1)/42;
    const p=(u:number,y:number,r:number):[number,number,number]=>[Math.cos(u)*r,y,Math.sin(u)*r];
    f.quad(p(a,.331,10.791),p(b,.331,10.791),p(b,.331,11.114),p(a,.331,11.114),0xb24032);
    f.quad(p(a,.331,11.114),p(b,.331,11.114),p(b,.042,11.183),p(a,.042,11.183),0x973b34);
  }
  f.rod([0,.299,0],[0,12.675,0],.133,0xaaaba7,zinc,.061,10);
  for(let i=0;i<4;i++){
    f.place(center[0],center[1],i*Math.PI/2+.427);
    f.rod([0,12.641,0],[.967,12.974,0],.053,0xb7b7b0,zinc);
    f.rod([.801,12.924,0],[1.534,13.153,0],.134,0x909497,zinc,.097);
    f.rod([.872,12.817,0],[1.46,13.056,0],.073,0xece8d6,lens);
  }
  f.place();
}

export function romana(mobile:boolean,canopy:T.Texture):T.Group[] {
  const g=groupAt('Calzada Romana · Cruce del parque',gate);
  const k=groupAt('Calzada Romana · Quiosco',gate,17685);
  const f=new Yard(),core=new Yard();
  // Only the surveyed block disappears with its shell. The freestanding
  // patio keeps its own physical windbreaks when the block is destroyed.
  kiosk(core,f,mobile);
  bake(k,core,[],canopy,mobile);
  pavingAndLights(f,mobile);
  station(g,f,mobile);
  circle(f);
  for(const car of cars)parked(f,car,mobile);
  junction(f,mobile);
  const phase=plant(g,f,canopy,mobile);
  bake(g,f,[],canopy,mobile);
  const tick=g.userData.tick;
  g.userData.tick=(time:number,dusk:number)=>{tick(time,dusk);phase.value.set(time,dusk)};
  const shell=g.getObjectByName(g.name+' · obra') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  const mat=shell.material,previous=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'vega-romana-1';
  mat.onBeforeCompile=(shader,renderer)=>{
    previous.call(mat,shader,renderer);
    shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',paintShader);
  };
  return [g,k,...corner(gate,mobile,canopy)];
}
