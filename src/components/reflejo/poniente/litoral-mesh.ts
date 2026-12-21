import type {BufferGeometry} from 'three';
import {SurfaceMesh} from '../city/street-mesh';

export type LitoralShape='millWing'|'millCourse'|'millRoof'|'salinas'|'millWheel';
type P=[number,number,number];
const {sin,cos,PI}=Math;

// Opposite sails share a through-spar. Their elongated hit boxes rotate
// independently, leaving the four open quadrants free for the aiming ray.
function sails(){
  const m=new SurfaceMesh();
  const timber=0x8c4d29,tar=0x41312b;
  function beam(a:P,b:P,w:number,d:number,hex:number){
    const len=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const ux=(b[0]-a[0])/len*w*.5,uy=(b[1]-a[1])/len*w*.5;
    const corner=(p:P,s:number,t:number):P=>[p[0]-s*uy,p[1]+s*ux,p[2]+t*d*.5];
    const v=[corner(a,-1,-1),corner(b,-1,-1),corner(b,1,-1),corner(a,1,-1)];
    const u=[corner(a,-1,1),corner(b,-1,1),corner(b,1,1),corner(a,1,1)];
    for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.flat([v[i],v[j],u[j],u[i]],.73+.27*m.rng(),hex);
    }
    m.flat(u,1,hex);
    m.flat(v.reverse(),.91,hex);
  }
  beam([0,-5.7,0],[0,5.7,0],.193,.17,timber);
  for(const s of [-1,1]){
    for(const x of [-.563,.551]){
      beam([x*s,1.708*s,.095*x],[x*s,5.631*s,.21*x],.052,.049,timber);
    }
    for(let j=0;j<=11;j++){
      const y=1.79+.345*j;
      const twist=.059+.0049*j;
      beam([-.619*s,y*s,-twist],[.599*s,y*s,twist],.065,.047,j%3===0?tar:timber);
      if(j%2===0)beam([0,(y-.041)*s,0],[0,(y+.041)*s,0],.229,.203,tar);
    }
    beam([0,.313*s,0],[-.542*s,1.846*s,-.056],.032,.021,tar);
    beam([0,.313*s,0],[.542*s,1.846*s,.056],.032,.021,tar);
    // Stitched linen bows out between each pair of battens. Duplicate
    // the back surface so it can also be seen from the seaward stairs.
    const point=(u:number,v:number,back:boolean):P=>{
      const bow=sin(PI*u);
      const crease=sin(PI*11*v)**2;
      const x=-.526+1.061*u+.018*sin(19*v+3*u);
      const y=1.799+3.782*v+.039*bow*(1-v);
      const z=x*(.104+.091*v)-.102-.054*bow-.057*crease+.008*sin(u*7.7+v*22);
      return [x*s,y*s,z+(back?.014:0)];
    };
    for(const back of [false,true]){
      for(let j=0;j<33;j++){
        const a=j/33,b=(j+1)/33;
        for(let i=0;i<7;i++){
          const x=i/7,y=(i+1)/7;
          const quad=[point(x,a,back),point(y,a,back),point(y,b,back),point(x,b,back)];
          const hue=j===30||j===2?0xa6462d:i===0||i===6?0xd4be97:0xfff0cc;
          m.flat(back?quad:quad.reverse(),(.87+.09*m.rng())*(j%3===1?1.06:.92),hue);
        }
      }
    }
  }
  return m.finish();
}

export const panelAngle=PI/12;
export const radius=3.23;
export const wall=.576;

// Twelve curved courses describe the body of the mill. Local +Z points
// outside; chipped limewash leaves a line of exposed stone at the base.
function course(){
  const m=new SurfaceMesh();
  const pts=(u:number,y:number,r:number):P=>[sin(u)*r,y,cos(u)*r];
  const outer=(u:number,y:number)=>pts(u,y,radius-.019*y);
  const inner=(u:number,y:number)=>pts(u,y,radius-wall);
  for(let i=0;i<5;i++){
    const a=panelAngle*(i*.4-1),b=panelAngle*((i+1)*.4-1);
    m.flat([outer(a,0),outer(b,0),outer(b,1),outer(a,1)],.996);
    m.flat([inner(a,1),inner(b,1),inner(b,0),inner(a,0)],.74);
    m.flat([inner(a,0),inner(b,0),outer(b,0),outer(a,0)],.57);
    m.flat([outer(a,1),outer(b,1),inner(b,1),inner(a,1)],.89);
  }
  for(const u of [-panelAngle,panelAngle]){
    const face=[inner(u,0),outer(u,0),outer(u,1),inner(u,1)];
    m.flat(u<0?face:face.reverse(),.71);
  }
  for(let row=0;row<3;row++)for(let i=0;i<4;i++){
    const a=(i*.5-1)*panelAngle+.004;
    const b=a+panelAngle*.5-.007;
    const y=.004+row*.069;
    const h=.063-(row===2?.036*m.rng():0);
    const r=radius+.013+m.rng()*.012;
    const corner=(u:number,v:number)=>pts(u,y+v,r);
    const chips=[corner(a+.006,0),corner(b-.006,.003),corner(b,h*.33),corner(b-.005,h*.95),
      corner(a+.009,h),corner(a,h*.761),corner(a+.001,h*.214)];
    const tone=.608+.281*m.rng();
    m.flat(chips,tone,0xd4bc97);
    for(let j=0;j<chips.length;j++){
      const v=chips[j],u=chips[(j+1)%chips.length];
      m.flat([v,[v[0],v[1],v[2]-.086],[u[0],u[1],u[2]-.086],u],tone*.72,0xa48c67);
    }
  }
  return m.finish();
}

function roof(){
  const m=new SurfaceMesh();
  const count=48,rows=9;
  for(let j=0;j<rows;j++){
    const n=count-j*4;
    for(let i=0;i<n;i++){
      const a=2*PI*(i+j*.5)/n,b=a+2*PI/n;
      const lower=j/rows,higher=(j+1)/rows;
      const r=(h:number)=>1-.902*h-.079*sin(h*PI);
      const vertex=(angle:number,h:number,drip:number):P=>[sin(angle)*(r(h)+drip),h,cos(angle)*(r(h)+drip)];
      const l=vertex(a,lower,.028),u=vertex(b,lower,.028);
      const t=vertex(a,higher,-.004),v=vertex(b,higher,-.004);
      const tone=.789+.291*m.rng();
      m.flat([l,u,v,t],tone);
      m.flat([vertex(a,lower,-.04),vertex(b,lower,-.04),u,l],.461);
      m.flat([l,vertex(a+.013,lower,.033),vertex(a+.013,higher,.001),t],tone*1.14);
    }
  }
  return m.finish();
}

// Cut ceramic tesserae form a scene of a lateen boat returning at sunset.
// Coarse individual glazes remain crisp at one metre from the wall.
function salinas(){
  const m=new SurfaceMesh();
  const cream=0xffebc6,ink=0x1c3455,terra=0xd6542a;
  function paint(x:number,y:number){
    const u=x+.267;
    if(Math.abs(x)>1.912||Math.abs(y)>.92)return ink;
    if(Math.abs(x)>1.84||Math.abs(y)>.846)return cream;
    if(y<-.185&&y>-.351&&Math.abs(u)<.66+(y+.2)*1.3)return ink;
    if(y<-.121&&y>-.191&&Math.abs(u)<.711)return terra;
    if(y>-.151&&y<.69&&Math.abs(u)<.027)return ink;
    if(y>-.08&&u>.047&&u<.689-y*.99)return cream;
    if(y>.013&&u<-.05&&u>-.712+y*1.22)return 0xf9b23c;
    if(y>-.232){
      if(Math.hypot(x-1.024,y-.376)<.379)return 0xffc252;
      if(y<-.081+.089*sin(6*x)+.07*cos(x*8.6))return 0x724451;
      if(y<.109+.104*sin(x*3.2)+.066*cos(x*8.6))return 0xb86c50;
      if(y<.315)return 0xf09461;
      if(y<.539)return 0xd56d50;
      return 0x864764;
    }
    const wave=sin(y*35+sin(x*10));
    if(Math.abs(x-1.047)<.187+.137*cos(32*y)&&wave>.063)return 0xffb862;
    if(wave>.853)return 0x7ab5ab;
    if(wave<-.572)return ink;
    return y<-.48?0x176578:0x267d87;
  }
  m.flat([[-2,-1,0],[2,-1,0],[2,1,0],[-2,1,0]],.91,0x645a4a);
  for(let i=0;i<64;i++)for(let j=0;j<32;j++){
    const x=(i-32)/16,y=(j-16)/16;
    const z=.031+m.rng()*.003;
    const s=.059+m.rng()*.002;
    m.flat([[x,y,z],[x+s,y,z+.003],[x+s,y+s,z],[x,y+s,z]],.804+m.rng()*.316,paint(x+.03125,y+.03125));
  }
  return m.finish();
}

function gear(){
  const m=new SurfaceMesh();
  const teeth=32;
  const n=teeth*4;
  const point=(i:number,r:number,y:number):P=>[r*sin(i*2*PI/n),y,r*cos(i*2*PI/n)];
  for(let i=0;i<n;i++){
    const j=i+1;
    const r=(i:number)=>i%4<2?.906:1;
    const h=(i:number)=>i%4<2?.478:.366;
    const a=point(i,r(i),-h(i)),b=point(j,r(j),-h(j));
    const c=point(j,r(j),h(j)),d=point(i,r(i),h(i));
    const e=point(i,.761,-.5),f=point(j,.761,-.5),g=point(j,.761,.5),k=point(i,.761,.5);
    m.flat([a,b,c,d],i%4===2?1.19:.619);
    m.flat([d,c,g,k],.93);
    m.flat([e,f,b,a],i%4===2?1.29:.94);
    m.flat([e,k,g,f],.52);
  }
  return m.finish();
}

export function litoralSculpt(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'millWing':return sails();
    case 'millCourse':return course();
    case 'millRoof':return roof();
    case 'salinas':return salinas();
    case 'millWheel':return gear();
  }
}
