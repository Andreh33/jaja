import type { Part } from '../city';
import type { Batch } from './geometry';
import type { Lane } from './data';
import { Yard } from './puebla';

// Existing auxiliary track in vias-v1. Keep both endpoints, plan width,
// dirt material and the adjacent road. Railings stop at the ends of the deck.
const x0=4076.50,z0=4412,x1=4094.55,z1=4459.30;
const length=Math.hypot(x1-x0,z1-z0),s=(x1-x0)/length,c=(z1-z0)/length;
const half=2.205,start=16.95,end=38.15,deck=2.49,base=.012,thickness=.25;
const sections=[0,start,end,length];
const point=(u:number,t:number)=>[x0+s*t+c*u,z0+c*t-s*u] as const;
const grade=(t:number)=>base+(deck-base)*Math.min(1,t/start,(length-t)/(length-end));
export function guadianaTrack(r:Lane){
  return r[5]===3&&r[0]===409455&&r[1]===445930&&r[2]===407650&&r[3]===441200;
}
export function trackHeight(x:number,z:number,y:number){
  if(x<x0-3||x>x1+3||z<z0-2||z>z1+2)return;
  const u=(x-x0)*c-(z-z0)*s,t=(x-x0)*s+(z-z0)*c;
  if(Math.abs(u)>half||t<0||t>length)return;
  // The slab itself catches jumps from below and landings from above.
  if(t>=start&&t<=end&&y<deck-.36)return;
  return grade(t);
}
export function trackSlab():Part{
  const [x,z]=point(0,(start+end)/2);
  // The footprint expands the collider by 32 cm at each approach.
  return {x,z,y:deck-thickness*.5,w:half*2,d:end-start-.64,h:thickness,ry:Math.atan2(s,c),
    fixed:true,surface:'stone',color:'#85735e'};
}
const edge=half-.117;
export function trackRails():Part[]{
  return [-edge,edge].map(u=>{
    const [x,z]=point(u,(start+end)/2);
    return {x,z,y:deck+.546,w:.188,d:end-start,h:1.092,ry:Math.atan2(s,c),
      fixed:true,surface:'steel' as const,color:'#557769'};
  });
}

// Pale concrete piers, painted tubing and a narrow repeating loop below
// the handrail. Use the same axis and span as the two collision strips.
function balustrade(b:Batch){
  const f=new Yard(),green=0x517968,iron=0x466855,stone=0xb3aa94;
  const span=end-start-.214,pitch=span/9;
  for(const u of [-edge,edge]){
    const [x,z]=point(u,start+.107);
    f.place(x,z,-Math.atan2(s,c));
    f.lift=deck;
    f.box(0,.039,span/2,.222,.078,span+.21,stone,1);
    for(let i=0;i<=9;i++){
      const a=i*pitch;
      f.box(0,.547,a,.188,1.04,.186,i%3===0?0xa9a18e:stone,1);
      f.rod([-.096,1.055,a],[.096,1.055,a],.097,stone,1,.097,8);
      if(i===9)break;
      for(const h of [.178,.532,1.013]){
        const r=h>1?.021:.012;
        f.rod([0,h,a],[0,h,a+pitch],r,h>1?green:iron,0,r,5);
      }
      for(let j=1;j<=6;j++){
        const t=a+j*pitch/7;
        f.rod([0,.172,t],[0,1.014,t],.011,green,0,.011,4);
        const l=t-.066,r=t+.066;
        f.rod([0,.208,l],[0,.797,l],.012,green,0,.012,4);
        f.rod([0,.208,r],[0,.797,r],.012,green,0,.012,4);
        for(const side of [-1,1]){
          const y=side>0?.797:.208;
          let py=y,pz=l;
          for(let k=1;k<=4;k++){
            const angle=k*Math.PI/4,ny=y+side*.066*Math.sin(angle),nz=t-.066*Math.cos(angle);
            f.rod([0,py,pz],[0,ny,nz],.012,green,0,.012,3);
            py=ny;pz=nz;
          }
        }
      }
    }
  }
  const offset=b.pts.length/3;
  for(const id of f.ids)b.ids.push(offset+id);
  for(let i=0;i<f.pos.length;i+=3){
    const x=f.pos[i],y=f.pos[i+1],z=f.pos[i+2];
    b.pts.push(x,y,z);
    b.tint.push(f.tone[i],f.tone[i+1],f.tone[i+2]);
    b.uv.push((x+z)*1.13,y*1.13,f.material[i/3]?1:0);
  }
}
export function trackBed(b:Batch){
  balustrade(b);
  function vertex(u:number,t:number,y:number,dirt=false){
    const [x,z]=point(u,t);
    if(dirt)b.point(x,y,z,0xb8a17b,x/1.75,z/1.75,14);
    else b.point(x,y,z,0x897864,(u+t)*.55,y*.55,1,.56+.13*y);
  }
  function face(){
    const k=b.pts.length/3-4;
    b.ids.push(k,k+1,k+2,k,k+2,k+3);
  }
  for(let i=1;i<sections.length;i++){
    const a=sections[i-1],d=sections[i],y=grade(a),v=grade(d);
    vertex(-half,a,y,true);vertex(-half,d,v,true);vertex(half,d,v,true);vertex(half,a,y,true);face();
    const bottom=i===2?deck-thickness:-.03;
    for(const side of [-1,1]){
      const x=half*side;
      const u=side===1?a:d,w=side===1?d:a;
      vertex(x,u,bottom);vertex(x,u,grade(u));vertex(x,w,grade(w));vertex(x,w,bottom);face();
    }
    if(i===2){
      vertex(-half,a,bottom);vertex(half,a,bottom);vertex(half,d,bottom);vertex(-half,d,bottom);face();
      for(const sign of [-1,1]){
        const x=sign*half,t=sign===1?a:d;
        vertex(-x,t,-.03);vertex(x,t,-.03);vertex(x,t,bottom);vertex(-x,t,bottom);face();
      }
    }
  }
}
