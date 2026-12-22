import { paintBar } from '../road-wear';
import type * as T from 'three';
import type { Valley } from './data';
import type { Part } from '../city';
import { Yard } from './puebla';
import { brick, lens, timber, zinc, type Spray } from './avenidas-acabados';
import { bake, board, fixture, glazing, groupAt, macadam, surveyed } from './mercoguadiana-kit';
import { parked, parkedSolids, pole, streetPoles, type Parked } from './eurospar-parking';

const north = { x: 3084.765, z: 151.135, yaw: Math.atan2(2.39, -8.21) };
const wall = 0xa6553c, dark = 0x333b3d, frame = 0x7d817c, panel = 0xbec1ba;
const lr = [-1,1];
const cars: Parked[] = [
  [-12.94, 10.77, .098, 0xdddddc], [-9.855, 10.73, 3.095, 0x485268],
  [13.71, 6.176, -1.571, 0xeeeeeb, true], [13.61, 9.078, -1.532, 0x9b3630],
  [13.48, 14.833, 1.601, 0xb4b7b7], [13.55, 17.643, 1.562, 0x8c9398],
];
const seats = [[10.67,23.681,0],[-15.335,20.912,-.735],[7.918,2.911,0]];
const poles = [[-6.64,8.314,5.231],[16.912,11.169,6.235]];
const fence = [
  [-18.4,-20.3,-18.4,16], [-18.4,16,-14.77,20.122], [-14.77,20.122,-9.116,22.6],
  [-9.116,22.6,4,22.6], [8,22.6,18.5,22.6], [18.5,22.6,18.5,12.433],
  [18.5,6.718,18.5,-25.1],
];

export function saludSolids(): Part[] {
  return [
    ...fence.map(([x,z,u,v])=>fixture(north,(x+u)/2,(z+v)/2,Math.hypot(u-x,v-z),.214,2.121,Math.atan2(z-v,u-x))),
    ...seats.map(([x,z,ry])=>fixture(north,x,z,2.113,.572,.811,ry)),
    ...parkedSolids(north,cars), ...streetPoles(north,poles),
  ];
}

function bay(f: Yard, u: number, y: number, w: number, depth: number, closed: boolean) {
  f.panel(u,y,depth,w,1.576,dark);
  for(const s of lr) {
    f.panel(u+s*w*.245,y,depth+.019,w*.468,1.451,closed?0x34404a:0x5d727f,glazing);
    f.box(u+s*w*.487,y,depth+.056,.077,1.586,.148,frame,zinc);
  }
  f.panel(u,y,depth+.038,.072,1.53,0x293133);
  f.box(u,y-.8,depth+.047,w+.136,.087,.278,0xdbd6c8);
  const blind=closed?.714:.232;
  f.panel(u,y+.793-blind*.5,depth+.078,w-.103,blind,0x464945);
  for(let i=0;i<blind/.107;i++) f.panel(u,y+.764-i*.107,depth+.085,w-.13,.014,frame);
}

function centre(g: T.Group, f: Yard) {
  f.box(0,3.669,-1.685,8.483,7.326,3.47,wall,brick);
  f.box(0,7.246,-1.727,8.527,.184,3.816,panel,zinc);
  f.box(0,7.871,-2.179,6.877,1.399,2.956,wall,brick);
  f.box(0,8.543,-2.189,6.958,.087,3.007,frame,zinc);
  for(const s of lr) {
    const x=s*2.013;
    bay(f,x,5.307,2.798,.105,s<0);
    f.box(x,6.478,.098,2.852,.718,.097,panel);
    f.box(x,1.527,.086,3.745,3.05,.158,0x41494b);
    for(const u of [-1.17,0,1.17]) f.panel(x+u,1.479,.175,1.106,2.598,0x374649,glazing);
  }
  f.box(0,3.144,.693,8.601,.22,1.681,frame,zinc);
  f.box(0,3.703,.754,8.584,1.118,1.453,wall,brick);
  f.box(0,4.323,.75,8.699,.137,1.67,panel);
  for(const s of lr) {
    f.box(s*3.995,1.515,1.277,.194,3.013,.216,0x4c4943);
    f.box(s*1.737,3.023,.759,.758,.043,.194,0xffecd3,lens);
  }
  board(g,0,3.753,1.507,7.772,.916,ctx=>{
    ctx.fillStyle='#eee6d4';ctx.font='bold 101px Arial';ctx.textAlign='center';
    ctx.fillText('Centro de Salud',522,103,726);
    ctx.font='bold 83px Arial';ctx.fillText('Montijo - Puebla de la Calzada',542,211,923);
    ctx.fillRect(22,87,56,28);ctx.fillRect(42,44,16,112);
  });
}

function wing(f: Yard, width: number, height: number, bays: number, entry = false) {
  const pitch=width/bays;
  if(entry){
    for(const s of lr) {
      f.box(s*(width*.25+.355),1.145,.093,width*.5-.71,2.29,.201,wall,brick);
      f.box(s*.757,1.164,.266,.085,2.318,.193,frame,zinc);
    }
    f.box(0,(height+2.29)*.5,.087,width,height-2.29,.19,wall,brick);
  } else f.box(0,height*.5,.087,width,height,.19,wall,brick);
  for(let i=0;i<bays;i++){
    const u=pitch*(i+.5)-width*.5,w=pitch*.677;
    for(const k of [0,1]){
      if(!k&&entry&&Math.abs(u)<w*.5+.81)continue;
      const h=k*3.343;
      f.panel(u,h+1.663,.212,w,3.086,panel);
      bay(f,u,2.132+h,w,.229,(i+2*k)%3===1);
    }
    f.box(u,6.964,.212,w,.473,.173,0xb6b8af);
    f.box(u,3.432,.204,w,.123,.193,frame);
  }
  f.box(0,7.185,.347,width+.144,.143,.837,0x8e8d84,zinc);
  f.box(0,7.662,.123,width+.057,.375,.286,wall,brick);
  f.box(0,7.868,.128,width+.185,.078,.426,frame);
  if(entry)f.box(0,2.537,.812,2.494,.19,1.416,panel);
}

function curved(f: Yard) {
  // The actual entrance in cadastral block 4061 is on the fourth facet.
  const path = [[-4.58,1.74],[-6.22,3.98],[-8.8,5.03],[-11.54,4.54],[-13.61,2.68],[-14.38,0],[-4.28,0]];
  for(let i=0;i<path.length;i++){
    const [a,b]=path[i], [u,v]=path[(i+1)%path.length];
    const w=f.face(u,v,a,b);
    if(i===3){
      for(const s of lr){
        f.box(s*(w*.25+.354),1.146,.092,w*.5-.708,2.291,.164,0x485359,glazing);
        f.box(s*.748,1.178,.167,.074,2.358,.132,frame);
      }
      f.panel(0,2.71,.172,w,.84,0x37494e,glazing);
    }else{
      f.box(0,1.608,.09,w+.04,3.212,.163,0x354147,glazing);
      for(const x of [-w*.475,0,w*.475])f.box(x,1.548,.204,.068,3.087,.089,dark);
    }
    f.box(0,3.671,.053,w+.086,1.071,.404,wall,brick);
    for(const y of [3.057,4.242])f.box(0,y,.226,w+.249,.121,.449,frame,zinc);
  }
  f.place();
  f.ground(path.flat(),4.258,0x827c73);
}

function perimeter(f: Yard, mobile: boolean, shrubs: Spray[]) {
  f.ground([-18.4,0,18.5,0,18.5,22.6,-9.116,22.6,-14.77,20.122,-18.4,16],.046,0x938e83,macadam);
  f.ground([-19.98,15.8,-18.4,16,-14.77,20.122,-9.116,22.6,4,22.6,4,23.587,-9.416,23.833,-15.443,21.476],.051,0x738144);
  for(const [x,z,u,v] of fence){
    const w=f.face(x,z,u,v),n=Math.ceil(w/3.039),span=w/n;
    for(let i=0;i<n;i++){
      const left=-w*.5+i*span, mid=left+span*.5;
      f.box(mid,.372,0,span,.744,.212,wall,brick);
      f.box(mid,.757,0,span,.063,.251,0xaba498);
      f.box(mid,2.193,0,span,.052,.059,frame,zinc);
      f.box(left,1.505,0,.108,1.603,.107,panel,zinc);
      const bars=Math.ceil(span/(mobile?.131:.092));
      for(let j=1;j<bars;j++){
        const a=left+span*j/bars;
        f.quad([a-.025,.781,-.033],[a+.025,.781,.033],[a+.025,2.181,.033],[a-.025,2.181,-.033],0x818582);
      }
      for(const y of [.91,1.879])f.panel(left+span*.5,y,.03,span,.02,frame);
    }
    f.box(w*.5,1.505,0,.108,1.603,.107,panel,zinc);
  }
  f.place();
  for(const x of [3.93,8.07])f.box(x,1.196,22.58,.121,2.378,.121,dark);
  for(let i=0;i<26;i++)f.box(.494+.131*i,1.466,22.714,.031,1.541,.033,dark);
  f.box(2.177,2.232,22.714,3.522,.078,.09,dark);
  for(const [x,z,yaw] of seats){
    f.place(x,z,-yaw);
    for(const s of lr){
      f.box(.807*s,.274,0,.078,.505,.479,dark,zinc);
      f.rod([.807*s,.324,-.187],[.807*s,.917,-.277],.029,dark,zinc);
    }
    for(let i=0;i<4;i++){
      f.box(0,.487,i*.121-.207,2.091,.055,.107,0x805a44,timber);
      f.box(0,.611+i*.096,-.223-i*.013,2.079,.077,.047,0x946849,timber);
    }
    f.place();
  }
  for(const [x,z,h] of poles)pole(f,x,z,h,false);
  for(const [x,z] of [[-11.12,18.55],[-8.7,19.617],[-7.45,19.778],[1.16,19.563],[16.817,20.668]])
    shrubs.push([x,.739,z,2.04,1.364,1.023,x,0xc3ca8d]);
  for(let i=0;i<6;i++)paintBar(f,13.594,.0535,4.778+i*2.884,5.192,.084,0xd1cdc3);
  for(const car of cars)parked(f,car,mobile);
}

export function salud(data: Valley, mobile: boolean, canopy: T.Texture): T.Group[] {
  const groups:T.Group[]=[];
  for(const [id,title] of [[4062,'Consultas'],[4060,'Vestíbulo'],[4061,'Galería curva']] as const){
    const site=surveyed(data,id===4062?38502:38501,id,0);
    if(!site)continue;
    const g=groupAt('Centro de Salud · '+title,north,id), f=new Yard();
    if(id===4060) centre(g,f);
    else if(id===4061) curved(f);
    else {
      for(const x of [-9.326,9.103]){f.place(x,0);wing(f,x<0?10.108:9.642,site.h,2)}
      f.place(-14.372,-29.099,Math.PI*.5);wing(f,58.192,site.h,13,true);
      f.place(-.211,-58.186,Math.PI);wing(f,28.299,site.h,6);
      f.place(13.934,-29.097,-Math.PI*.5);wing(f,58.192,site.h,13);
    }
    bake(g,f,[],canopy,mobile);
    groups.push(g);
  }
  if(groups.length){
    const g=groupAt('Centro de Salud · Recinto',north),f=new Yard(), shrubs:Spray[]=[];
    perimeter(f,mobile,shrubs);bake(g,f,shrubs,canopy,mobile);groups.push(g);
  }
  return groups;
}
