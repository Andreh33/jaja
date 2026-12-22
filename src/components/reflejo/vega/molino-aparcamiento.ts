import * as T from 'three';
import type { Yard } from './puebla';
import type { Part } from '../city';

// Coordinates in the station frame. The pavement of Confederación diverges
// from the rails by 2.3 degrees, with a small bend opposite the shelter.
const kerb=(x:number)=>19.329+(x+5.03)*(x< -5.03?.04073:.03978);
const bays=[[-48,-9,15],[-9,6,6],[12,37,10],[43,49,2]] as const;
export const molinoCars=[
  [-41.5,0xe9e5d8],[-31.1,0x263e5c],[-18.1,0x984333],[-2.75,0xbbbdbf],
  [15.75,0x343936],[25.75,0xe2dac5],[33.25,0x284553],[44.5,0x9ca5ad],
].map(([x,tint])=>({x,z:kerb(x)-2.784,tint}));

type Solid=(x:number,z:number,w:number,d:number,h:number,base:number,material?:Part['surface'])=>void;
export function parking(f:Yard|undefined,solid:Solid,mobile:boolean){
  for(const {x,z} of molinoCars){
    solid(x,z,1.79,4.18,1.45,.115,'steel');
    f?.box(x,.119,z,1.81,.005,4.23,0x4e5053);
  }
  // Only short bays are triangulated. At either stair a generous clear strip
  // carries the pedestrian path all the way from the lowered kerb.
  for(const [a,b,n] of bays){
    const w=(b-a)/n;
    for(let i=0;i<n;i++){
      const u=a+i*w,v=u+w,z=kerb((u+v)*.5);
      solid((u+v)*.5,z-2.821,w,5.08,.114,0);
      if(!f)continue;
      const band=(l:number,r:number,m:number,p:number,y:number,t:number,c:number)=>{
        f.quad([l,y,kerb(l)-m],[l,t,kerb(l)-p],[r,t,kerb(r)-p],[r,y,kerb(r)-m],c,12);
      };
      for(const [m,p] of [[5.354,3.126],[3.126,.651]])band(u,v,m,p,.114,.114,0x646869);
      band(u,v,.651,.209,.114,.081,0x646869);
      band(u,u+.07,5.26,.714,.126,.126,0xe5dfcf);
      if(i===n-1)band(v-.07,v,5.26,.714,.126,.126,0xe5dfcf);
      band(u,v,5.345,5.226,.125,.125,0xe5dfcf);
      f.box((u+v)*.5,.165,z-5.01,1.364,.118,.165,0xc0bcb2,1);
    }
  }
  const leaves=f?new T.IcosahedronGeometry(1,0):undefined;
  const crown=f?new T.IcosahedronGeometry(1,1):undefined;
  for(const x of [-43.68,-27.9,-12.24,3.55,21.08,35.04,46.84]){
    const z=kerb(x)-6.143;
    solid(x,z,.354,.354,3.22,.091,'wood');
    if(!f||!leaves)continue;
    const h=3.294+.54*Math.sin(x*3.1);
    f.box(x,.121,z,1.252,.039,1.13,0x71624d,12);
    for(const s of [-1,1]){
      f.box(x+s*.612,.146,z,.073,.093,1.217,0xada18d,1);
      f.box(x,.146,z+s*.569,1.153,.093,.076,0xc1b59d,1);
    }
    f.rod([x,.11,z],[x+.098,h-.52,z],.174,0x635043,12,.089,8);
    for(let k=0;k<(mobile?4:7);k++){
      const p=((k<(mobile?1:3)&&crown)||leaves).getAttribute('position');
      const phase=x+k*2.4,dx=k?1.06*Math.sin(phase):0,dz=k?1.032*Math.cos(phase):0;
      const y=h+(k?.437*Math.sin(k*4.15):1.034);
      if(k)f.rod([x+.068,h*.571,z],[x+dx,y,z+dz],.069,0x695746,12,.022,5);
      const first=f.material.length;
      f.ink.setHex([0x8c9c4e,0x647b41,0x84934a,0x586f40,0x7d9445][k%5]);
      for(let j=0;j<p.count;j++){
        const a=p.getX(j),b=p.getY(j),c=p.getZ(j);
        const size=1.354+.246*Math.sin(a*7+b*14+c*11+phase);
        f.pos.push(x+dx+a*size,y+b*size,z+dz+c*size);
        f.normal.push(a,b,c);f.material.push(13);
        const light=.776+.267*b+.116*Math.cos(phase+b*31+c*69);
        f.tone.push(f.ink.r*light,f.ink.g*light,f.ink.b*light);
        f.ids.push(first+j);
      }
    }
  }
  leaves?.dispose();crown?.dispose();
}
