import * as T from 'three';
import type { Yard } from './puebla';
import { lens, zinc, stone } from './avenidas-acabados';
import { board, folded, glazing, slats } from './mercoguadiana-kit';

const { PI, sin, cos } = Math;
const thin = 0x5c6060, snow = 0xe7e2d6, navy = 0x222836, iron = 0x252629;
const silver = 0xb4b4ac, rust = 0xb82e1c, orange = 0xf68116;
const sides = [-1,1];
type Point = [number,number,number];

// Closed patio bays with folded vinyl weather curtains, tie rails,
// bellied reflections and a black pelmet wrapping around each return.
function screen(f: Yard, w: number, n: number, h: number, mobile: boolean) {
  const pitch=w/n;
  f.box(0,h-.306,0,w,.613,.217,iron,zinc);
  f.box(0,h-.594,.119,w,.041,.045,thin,zinc);
  for(let i=0;i<=n;i++) {
    const x=i*pitch-w*.5;
    f.box(x,h*.5,0,.142,h,.194,iron,zinc);
    if(i===n)break;
    const c=x+pitch*.5;
    f.box(c,.416,0,pitch-.139,.603,.158,0x353439);
    f.panel(c,1.411,.004,pitch-.113,1.808,0x484742,slats);
    const cuts=mobile?4:9;
    for(let j=0;j<cuts;j++) {
      const a=x+.057+(pitch-.114)*j/cuts,b=x+.057+(pitch-.114)*(j+1)/cuts;
      const v=.069+.036*sin(j*4.68),u=.069+.036*sin((j+1)*4.68);
      f.quad([a,.661,v],[b,.661,u],[b,h-.686,u*.76],[a,h-.686,v*.76],
        [0x55565a,0x636463,0x706f6b][(j+i)%3],glazing);
    }
    for(const y of [.663,h-.685])f.box(c,y,.106,pitch-.144,.047,.049,thin,zinc);
    for(const d of sides)f.panel(c+d*pitch*.412,1.359,.117,.027,1.419,0x525255);
    if(i%2!==0){
      f.panel(c,h-.299,.113,.532,.514,0x394244);
      f.rod([c,h-.292,.116],[c,h-.292,.136],.168,0xe1dfd3,0,.168,12);
      f.panel(c,h-.299,.138,.416,.077,0x37534c);
      f.panel(c+.144,h-.12,.138,.086,.081,0xb63c2b);
    }
  }
}

export function kiosk(core: Yard, f: Yard, mobile: boolean) {
  // 17685 is the existing square core. The screens occupy only its
  // roadside apron. The planted east return faces the entrance to the park.
  core.place(-11.428,-6.569,.0207);
  for(const s of sides) {
    core.box(s*4.522,2.117,0,.092,4.234,9.122,0x343335,folded);
    core.box(0,2.117,s*4.522,9.067,4.234,.091,iron,folded);
  }
  core.box(0,4.24,0,9.283,.124,9.267,thin,zinc);
  core.box(0,4.306,0,9.159,.044,9.118,iron);
  f.place();
  f.box(-15.448,.136,-14.018,17.119,.153,5.75,0x787653,stone);
  f.box(-15.448,2.913,-14.018,17.277,.112,5.817,0x38373b,zinc);
  f.place(-15.448,-16.849,PI);
  screen(f,17.133,6,3.045,mobile);
  for(const s of sides) {
    f.place(-15.448+s*8.51,-13.988,-s*PI/2);
    screen(f,5.734,2,3.045,mobile);
  }
  f.place(-20.039,-11.22);
  screen(f,7.931,3,3.045,mobile);
  f.place();
  // Slender yuccas in matching square pots set against the folded steel.
  for(const z of [-4.117,-7.95]){
    const x=-6.358;
    f.box(x,.476,z,.69,.741,.69,0xbcb9ae,stone);
    f.box(x,.848,z,.612,.015,.612,0x5d4931);
    f.rod([x,.849,z],[x,1.482,z],.081,0x6a543c);
    for(let i=0;i<22;i++) {
      const a=2.4*i,r=.224+i*.017,d=1.328+cos(i*.9)*.113;
      const leaf:Point=[x+cos(a)*r,d+.757-i*.039,z+sin(a)*r];
      f.quad([x,d,z],[x+.173*cos(a+.21),d+.198,z+.173*sin(a+.21)],leaf,
        [x+.173*cos(a-.21),d+.198,z+.173*sin(a-.21)],i%3?0x69813c:0x9ca559);
    }
  }
}

export const pumps = [-25.239,-17.554];
export const forecourtX = -32.42;
const centerZ = -21.394;

function dispenser(f:Yard, z:number, mobile:boolean) {
  f.place(forecourtX,z,-PI*.5);
  f.box(0,.162,0,5.082,.222,1.224,0x9a968b,stone);
  f.box(-.498,2.822,0,.534,5.214,.656,silver,zinc);
  f.box(-.496,1.134,0,.561,1.757,.679,navy,zinc);
  f.box(.737,1.046,0,1.187,1.591,.64,navy);
  f.box(.737,2.019,0,1.208,.394,.682,iron);
  f.box(.737,2.252,0,1.231,.099,.718,orange);
  for(const sign of sides){
    f.panel(.732,1.939,sign*.354,.896,.186,0xb9c4a8);
    f.panel(.732,1.939,sign*.359,.576,.089,0x343d32);
    f.panel(.722,1.627,sign*.328,.617,.158,snow);
    f.box(sign*2.159,.666,0,.114,.801,.118,orange);
    for(let i=0;i<3;i++) {
      const x=.303+.432*i, tone=[0x4a923a,0x41494b,0x3f7855][i];
      f.box(x,1.347,sign*.361,.162,.371,.097,tone);
      f.panel(x,1.121,sign*.332,.187,.079,snow);
      let prev:Point=[x,1.288,sign*.413];
      const n=mobile?4:8;
      for(let j=1;j<=n;j++){
        const a=PI*j/n;
        const p:Point=[x+.106*(1-cos(a)),1.288-.698*sin(a)+.21*(1-cos(a)),sign*(.413+.093*sin(a))];
        f.rod(prev,p,.021,iron,0,.021,4);
        prev=p;
      }
    }
  }
}

export function station(root:T.Group, f:Yard, mobile:boolean){
  for(const z of pumps)dispenser(f,z,mobile);
  f.place(forecourtX,centerZ);
  f.box(0,5.474,0,9.924,.217,16.807,snow);
  const corners=[[-1,-1],[1,-1],[1,1],[-1,1]];
  // Gently canted fascia around the light soffit.
  for(let i=0;i<4;i++){
    const [x,z]=corners[i],[u,v]=corners[(i+1)%4];
    f.quad([x*4.948,5.529,z*8.393],[u*4.948,5.529,v*8.393],
      [u*5.237,6.536,v*8.697],[x*5.237,6.536,z*8.697],navy,zinc);
  }
  f.box(0,6.542,0,10.5,.068,17.423,0x5e6164,zinc);
  f.box(0,6.576,0,10.234,.073,17.106,0xaea99c);
  for(const s of sides)for(const z of [-6.141,-1.774,1.774,6.141]){
    f.box(s*2.763,5.348,z,.69,.056,1.432,0xc0bdb4,zinc);
    f.box(s*2.763,5.313,z,.524,.033,1.195,0xffefd7,lens);
  }
  const name = new T.Group();
  name.name='Calzada Romana · Repsol';
  name.position.set(forecourtX+5.137,6.017,centerZ+3.838);
  name.rotation.order='YXZ';
  name.rotation.set(.279,PI/2,0);
  board(name,0,0,.017,6.267,.81,ctx=>{
    ctx.font='italic 1000 248px Arial';
    ctx.fillStyle='#fffcf2';ctx.textAlign='center';
    ctx.fillText('REPSOL',512,217,990);
  });
  root.add(name);
  // Raised orange, white and red relief on the end facing the roundabout.
  f.place(forecourtX-3.092,centerZ-8.812,PI);
  f.rod([0,5.983,-.46],[0,5.983,0],.728,navy,0,.728,24);
  for(let j=0;j<20;j++){
    const p=(u:number,d:number):Point=>[d*.626*cos(u),5.983+.626*sin(u),.011];
    const a=PI*(j+.03)/20-PI/2, b=PI*(j+.97)/20-PI/2;
    f.quad(p(a,-1),p(a,1),p(b,1),p(b,-1),j<7?rust:j>14?0xffbe28:orange);
  }
  f.quad([-.819,5.809,.024],[.644,5.937,.024],[.817,6.14,.024],[-.596,6.033,.024],snow,lens);
  f.place();
}
