import { paintBar } from '../road-wear';
import type { Yard } from './puebla';
import type { Part } from '../city';
import { bark, tile, type Spray } from './avenidas-acabados';
import { macadam,fixture,type Pose } from './mercoguadiana-kit';
import { parked,parkedSolids,type Parked } from './eurospar-parking';

const { sin, cos, PI, hypot } = Math;
const road=0x777576, paint=0xe6e1d6, chalk=0xe1d7c6, turf=0x869255;
const sides=[-1,1];
const bays:Parked[]=[
  [-10.98,-53.637,-.039,0xf3efe7],[-8.23,-53.477,3.126,0x263346],
  [-5.47,-53.584,.018,0xa7332c],[-80.918,-59.713,.038,0x344354],
  [-78.292,-59.77,3.226,0xe6e2dd],[-72.851,-59.649,3.174,0x798486],
  [10.516,-27.592,3.146,0x3e4c67],[13.213,-27.521,-.063,0xa82d27],
];
const trees=[[-30.197,-56.805],[-20.072,-55.966],[-60.111,-62.228],[7.19,-30.237],[21.448,-30.742]];
// Roadside box shrubs follow the three curved returns; leave gaps in the
// arc where there is an accessible space or a lowered crossing.
const hedges:number[][]=[];
for(const [x,z,r,start,step,n] of [
  [-17.52,-70.93,19.696,1.687,.112,9],[-64.134,-72.692,17.402,.512,.129,11],
  [-64.617,-14.192,11.86,-1.087,-.162,8],
]) for(let i=0;i<n;i++) {
  const a=start+i*step;
  hedges.push([x+r*cos(a),z+r*sin(a)]);
}

export function vergeSolids(gate:Pose):Part[]{
  const parts=parkedSolids(gate,bays);
  for(const [x,z] of trees)parts.push(fixture(gate,x,z,.245,.245,3.345));
  for(const [x,z] of hedges)parts.push(fixture(gate,x,z,.743,.743,.851));
  for(const [x,z,w,d,h] of [
    [-27.21,-57.436,17.01,5.63,.127],[-44.071,-63.803,8.107,14.712,.092],
    [-41.893,-17.469,8.061,10.452,.092],[-73.483,-42.126,21.418,12.137,.092],
    [-10.942,-53.541,13.526,5.621,.139],[-78.194,-59.611,18.891,5.637,.139],
    [-24.386,-40.361,3.27,1.106,.201],[-44.119,-61.883,1.283,2.834,.201],
    [-41.563,-18.477,.844,4.323,.201],[-67.771,-40.198,2.113,.532,.201],
  ])parts.push(fixture(gate,x,z,w,d,h));
  return parts;
}

function line(f:Yard,x:number,z:number,u:number,v:number,w:number,y:number,col=paint){
  const length=f.face(x,z,u,v);
  paintBar(f,0,y,0,length,w,col);
  f.place();
}

// One island per spoke, dimensioned to the available road width. The
// western approach carries two simulated lanes that converge as they leave.
function splitter(f:Yard,x:number,z:number,yaw:number,length:number,w:number) {
  f.place(x,z,yaw);
  const corners=[[-.091,-w/2],[length,0],[-.091,w/2]];
  f.prism(corners.flat(),.083,.174,chalk);
  f.ground([.126,-w*.408,length*.792,0,.126,w*.408],.199,turf,26);
  for(let i=0;i<3;i++){
    const [a,b]=corners[i],[u,v]=corners[(i+1)%3];
    const dist=hypot(u-a,v-b),n=Math.round(dist/.673);
    for(let j=0;j<n;j++){
      const pt=(t:number,d:number,h:number):[number,number,number]=>[
        a+(u-a)*t+(b-v)*d/dist,h,b+(v-b)*t+(u-a)*d/dist];
      const p=j/n,q=(j+1)/n,col=(j+i)%2?0xb84133:chalk;
      f.quad(pt(p,-.016,.208),pt(q,-.016,.208),pt(q,.118,.208),pt(p,.118,.208),col);
      f.quad(pt(p,-.016,.085),pt(q,-.016,.085),pt(q,-.016,.208),pt(p,-.016,.208),col);
    }
  }
  f.place();
  for(const d of sides) {
    const e=(w*.5+.227)*d;
    line(f,x-e*sin(yaw),z+e*cos(yaw),x+cos(yaw)*(length+1.293),z+sin(yaw)*(length+1.293),.096,.104);
  }
}

function hatch(f:Yard,x:number,z:number,yaw:number,n:number){
  for(let i=0;i<n;i++){
    const top=.519+.216*i;
    const px=x+i*1.472*cos(yaw),pz=z+i*1.472*sin(yaw);
    for(const s of sides)line(f,px,pz,px+cos(yaw)-s*top*sin(yaw),pz+sin(yaw)+s*top*cos(yaw),.246,.106);
  }
}

export function junction(f:Yard,mobile:boolean){
  // Short, separately graded approaches avoid conflicts with the generated
  // intersections. The park-side lane is made in romana-calzada.
  f.ground([-49.012,-72.71,-40.089,-72.71,-39.417,-61.771,-33.112,-54.107,
    -17.039,-50.612,-4.371,-50.434,2.978,-50.591,6.771,-46.379,
    -33.016,-44.187,-45.775,-55.101,-54.648,-53.713,-50.198,-60.072],.092,road,macadam);
  f.ground([-50.119,-23.944,-37.862,-28.622,-37.742,-1.91,-45.192,-1.91,-47.712,-16.39],.092,road,macadam);
  f.ground([-95.213,-56.971,-68.179,-55.519,-54.226,-53.634,-60.339,-42.128,-58.627,-33.47,
    -80.325,-36.368,-95.193,-37.314],.092,road,macadam);
  splitter(f,-26.136,-40.591,.068,4.562,2.764);
  splitter(f,-66.619,-40.178,PI+.036,4.317,.917);
  splitter(f,-44.617,-60.396,-1.552,4.583,3.376);
  splitter(f,-41.946,-20.88,1.381,6.067,2.133);
  hatch(f,-21.663,-35.042,.037,7);
  hatch(f,-68.989,-46.811,PI+.029,8);
  f.prism([-85.469,-48.86,-81.134,-48.282,-80.406,-47.614,-80.392,-46.362,
    -81.108,-45.782,-85.469,-45.889],.094,.171,turf,26);
  for(let i=0;i<9;i++)paintBar(f,-48.16+i*.976,.102,-68.371,.46,3.282,paint);
  for(let i=0;i<19;i++)if(i<9||i>11)
    paintBar(f,-88.408,.102,-56.211+i*.993,4.317,.481,paint);
  f.prism([-39.931,-60.911,-17.382,-60.551,-17.284,-50.348,-24.94,-50.714,
    -30.914,-52.072,-35.567,-54.383],.023,.127,0xbaaa92,tile);
  f.prism([-87.773,-68.11,-49.822,-68.044,-50.691,-60.935,-56.925,-56.738,
    -67.805,-55.139,-87.621,-56.39],.023,.127,0xb6a48b,tile);
  for(const [x,z,n] of [[-17.778,-53.553,5],[-87.668,-59.724,7],[9.161,-27.638,8]]){
    const high=x>0?.094:.139;
    f.box(x+n*1.36,high-.014,z,n*2.72,.026,5.758,road,24);
    for(let j=0;j<=n;j++)paintBar(f,x+j*2.72,high+.007,z,.074,5.713,paint);
    paintBar(f,x+n*1.36,high+.006,z-2.833,n*2.72,.087,paint);
    if(x===-17.778){
      for(const d of sides)line(f,x+.041,z+d*2.757,x+5.312,z-d*2.757,.108,high+.013,0xd4b439);
    }
  }
  for(const car of bays){
    const offset=f.pos.length;
    parked(f,car,mobile);
    const lift=car[0]>0?.047:.092;
    for(let k=offset+1;k<f.pos.length;k+=3)f.pos[k]+=lift;
  }
  f.place();
}

export function vergePlanting(f:Yard):Spray[]{
  const sprays:Spray[]=[];
  for(const [x,z] of trees){
    f.place(x,z);
    f.box(0,.154,0,1.349,.058,1.349,0x877862);
    f.rod([0,.147,0],[.083,2.269,.071],.166,0x6a5441,bark,.09,7);
    for(let j=0;j<4;j++){
      const a=j*2.391+z,u=.874*cos(a),v=.874*sin(a);
      f.rod([.048,1.927,.042],[u,2.908,v],.082,0x735640,bark,.033,5);
      sprays.push([x+u,3.329+.226*sin(a),z+v,2.291,1.91,2.226,a,j%2?0xc7d88e:0x9cae6c]);
    }
  }
  for(const [x,z] of hedges){
    f.place(x,z);
    f.rod([0,.112,0],[0,.338,0],.257,0x614f36,bark,.137,6);
    f.rod([0,.26,0],[0,.974,0],.514,0x586428,0,.481,7);
    sprays.push([x,.722,z,1.344,1.204,1.319,z,0x9da655]);
  }
  f.place();
  return sprays;
}
