import type {Part} from '../city';
import type {Yard} from './puebla';
import {entradaSala,portalSala,salaYaw,salaWorld} from './bazar-entrada';
import {zinc,stone,lens} from './avenidas-acabados';

const dark=0x33373a, pillar=0x56595a, white=0xe6e1d4;
const rails=[-1,1];
const corner=[3271.92,-358.37] as const;
// Concepción Arenal and Júcar meet obliquely. The back of the lot
// returns into the party wall. Do not square the corner into the road.
const perimeter=[
  [corner[0],corner[1],3277.8,-375.70,7],
  [3251.77,-364.69,corner[0],corner[1],8],
  [3255.34,-370.66,3251.59,-377.52,3],
  [3251.59,-377.52,3253.87,-391.81,5],
] as const;
export function salaParcel(){
  const parts:Part[]=[];
  for(const [a,b,x,z] of perimeter)
    parts.push({x:(a+x)*.5,z:(b+z)*.5,y:1.26,h:2.52,w:Math.hypot(x-a,z-b),d:.24,
      ry:-Math.atan2(z-b,x-a),fixed:true,surface:'stone',color:'#e6e1d4'});
  return parts;
}
export function salaStep(i:number){return {z:1.04-.364*i,h:.173+Math.min(i,4-i)*.101}}
export function salaPorch(){
  const parts:Part[]=[];
  for(let i=0;i<5;i++){
    const {z,h}=salaStep(i);
    parts.push({...salaWorld(0,z),y:h/2,w:3.47,d:.364,h,tread:1,ry:salaYaw,
      fixed:true,surface:'stone',color:'#b8ad96'});
  }
  return parts;
}
export function portada(f:Yard,w:number,l:number,r:number,h:number){
  const [a,b,top]=portalSala;
  const mid=entradaSala;
  for(const [i,j] of [[-w/2,a],[b,l],[r,w/2]]){
    f.box((i+j)/2,1.478,.055,j-i,2.947,.131,white,stone);
    f.box((i+j)/2,.153,.127,j-i,.247,.067,0x928d82);
  }
  f.box((l+r)/2,(4.15+h)/2,.054,r-l,4.15-h,.112,white);
  f.box(mid,(4.15+top)/2,.046,b-a,4.15-top,.13,dark,zinc);
  for(const side of rails){
    f.box(mid+side*2.081,2.119,.324,.642,4.217,.684,dark,zinc);
    f.box(mid+side*2.084,.433,.685,.64,.838,.101,white,stone);
    f.box(mid+side*2.09,4.165,.324,.745,.123,.776,0x27282b,zinc);
    f.box(mid+side*3.1,3.54,.081,1.389,1.182,.18,white,stone);
  }
  f.box(mid,3.596,.376,4.33,.826,.76,dark,zinc);
  for(const y of [3.174,4.048])f.box(mid,y,.594,4.94,.085,1.148,0x25282b,zinc);
  f.box(mid,3.841,1.077,.233,.138,.204,dark,zinc);
  f.box(mid,3.778,1.127,.188,.041,.161,0xffdb9e,lens);
  for(let i=0;i<5;i++){
    const {z,h}=salaStep(i);
    f.box(mid,h/2,z,3.468,h,.363,0xb7af9f,stone);
    f.box(mid,h-.011,z+.164,3.473,.021,.036,0xe1d7bc,zinc);
  }
  // Slim white half arch, with a square-section reveal and two feet.
  for(let k=0;k<32;k++){
    const pt=(i:number,d:number,z:number):[number,number,number]=>[
      mid+Math.cos(i*Math.PI/32)*(1.993+d),4.09+Math.sin(i*Math.PI/32)*(1.976+d),z];
    for(const z of [.376,.587])f.quad(pt(k,0,z),pt(k,.112,z),pt(k+1,.112,z),pt(k+1,0,z),white);
    for(const d of [0,.112])f.quad(pt(k,d,.376),pt(k,d,.587),pt(k+1,d,.587),pt(k+1,d,.376),0xc9c5b8);
  }
}

export function cerca(f:Yard){
  for(const [i,[a,b,x,z,n]] of perimeter.entries()){
    const width=f.face(a,b,x,z),d=width/n;
    for(let k=0;k<=n;k++){
      const u=-width/2+d*k;
      f.box(u,1.461,0,.301,2.922,.353,pillar,stone);
      f.box(u,2.932,0,.361,.094,.418,0x444547);
      if(k===n)continue;
      const mid=u+d/2;
      if(i===1&&k===2){
        f.box(mid,1.419,0,d-.31,2.82,.096,0x202424,zinc);
        f.box(mid,.319,.071,d-.296,.416,.068,dark,zinc);
        for(let l=0;l<=17;l++)f.box(mid+(d-.31)*(l/17-.5),1.661,.092,.019,2.332,.042,0x6a6b63,zinc);
        for(let j=0;j<=7;j++)f.box(mid,.526+.324*j,.104,d-.31,.018,.033,0x656961,zinc);
        continue;
      }
      f.box(mid,1.269,0,d-.291,2.512,.211,white,stone);
      f.box(mid,2.54,0,d-.278,.05,.235,0xbdb7a7);
      for(const s of rails)for(let t=0;t<3;t++)
        f.box(mid+s*(d/2-.191-.05*t),2.52,0,.06,.612-.17*t,.202,white,stone);
      if(i===0&&k%3!==1){
        const y=1.41+.163*Math.cos(k);
        for(let j=0;j<21;j++){
          const q=.044+.107*Math.cos(j*.32+k)**2;
          f.box(mid+(j-10)*.098,y+.08*Math.sin(j*.415),.107,.101,q*2,.007,0xb0a591,stone);
        }
      }
    }
    if(i===0){
      for(const x of [-width*.5,width*.5]){
        f.box(x,3.101,0,.084,2.61,.083,dark,zinc);
        f.rod([x,4.28,.01],[x-Math.sign(x)*1.392,2.81,.01],.026,dark,zinc,.026,5);
      }
      for(let j=0;j<10;j++){
        const wire=(k:number):[number,number,number]=>[width*(k*.1-.5),4.31-.225*Math.sin(k*Math.PI/10),0];
        f.rod(wire(j),wire(j+1),.027,0x272827,zinc,.027,5);
      }
    }
  }
}
