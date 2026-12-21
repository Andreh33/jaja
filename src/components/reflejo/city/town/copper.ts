import type { BufferGeometry } from 'three';
import { SurfaceMesh } from '../street-mesh';

export type Metalwork='rose'|'ogive'|'pantheon'|'coffering'|'lacing'|'bellcrest'|'vineLamp'|'meridian';
type P=[number,number,number];
const TAU=Math.PI*2;
const brass=0xc39a5d,reed=0x39645f;
function segment(m:SurfaceMesh,points:P[],width:number,tone:number,tint?:number,facets=6){
  const n=points.length;
  let previous:number[]=[];
  for(let i=0;i<n;i++){
    const [x,y,z]=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(n-1,i+1)];
    const dx=b[0]-a[0],dy=b[1]-a[1],dz=b[2]-a[2];
    const l=Math.hypot(dx,dy,dz),t=Math.hypot(dx,dy)||1;
    const u:P=[-dy/t,dx/t,0],v:P=[-dz*dx/(l*t),-dz*dy/(l*t),t/l];
    const row=[];
    for(let k=0;k<facets;k++){
      const a=TAU*k/facets,c=width*Math.cos(a),s=width*Math.sin(a);
      row.push(m.vertex(x+c*u[0]+s*v[0],y+c*u[1]+s*v[1],z+c*u[2]+s*v[2],tone,tint));
    }
    if(i)for(let k=0;k<facets;k++){
      const j=(k+1)%facets;
      m.face(previous[k],previous[j],row[j],row[k]);
    }
    previous=row;
  }
}
function arc(m:SurfaceMesh,x:number,y:number,r:number,z:number,ribbon:number,n:number,tint?:number){
  const points:P[]=[];
  for(let i=0;i<=n;i++)points.push([x+r*Math.cos(TAU*i/n),y+r*Math.sin(TAU*i/n),z]);
  segment(m,points,ribbon,1,tint);
}
function rosette(){
  const m=new SurfaceMesh();
  arc(m,0,0,.931,0,.068,48,reed);
  arc(m,0,0,.874,.021,.027,48,brass);
  arc(m,0,0,.171,.033,.031,20);
  for(let i=0;i<12;i++){
    const a=TAU*i/12;
    const point=(r:number,t:number):P=>[r*Math.sin(a+t),r*Math.cos(a+t),.026];
    segment(m,[point(.13,0),point(.558,.236),point(.763,.169),point(.874,0),
      point(.763,-.169),point(.558,-.236),point(.13,0)],.034,.962,reed);
    const [x,y]=point(.667,0);
    arc(m,x,y,.078,.052,.021,10,brass);
  }
  return m.finish();
}

function ogive(){
  const m=new SurfaceMesh();
  for(let row=0;row<2;row++){
    const r=1-row*.064;
    const q:P[]=[];
    for(let i=0;i<=20;i++){
      const a=i*Math.PI/20;
      q.push([r*Math.cos(a),r*Math.sin(a),0]);
    }
    segment(m,q,row?.013:.019,.927,row?brass:reed,8);
  }
  for(let i=0;i<18;i++){
    const a=i*Math.PI/18,b=(i+1)*Math.PI/18;
    segment(m,[[Math.cos(a),Math.sin(a),0],[.921*Math.cos(b),.921*Math.sin(b),0]],.01,.961,reed);
  }
  return m.finish();
}

// One curved sail per bay. The lead strips follow a segmental arch, rather
// than a rectangle formed from two pitched sheets with a ridge at the top.
function lacing(){
  const m=new SurfaceMesh();
  for(const z of [-.5,.5]){
    const edge:P[]=[];
    for(let i=0;i<=20;i++){
      const x=-1+.1*i;
      edge.push([x,1-x*x,z]);
    }
    segment(m,edge,.035,.94,reed,8);
  }
  for(let i=0;i<=20;i++){
    const x=-1+.1*i,y=1-x*x,h=.017+(i%4===0?.012:0);
    m.flat([[x-h,y+x*h*2,.5],[x+h,y-x*h*2,.5],[x+h,y-x*h*2,-.5],[x-h,y+x*h*2,-.5]],.951,reed);
    m.flat([[x-h,y+x*h*2,-.5],[x+h,y-x*h*2,-.5],[x+h,y-x*h*2,.5],[x-h,y+x*h*2,.5]],.816,reed);
  }
  return m.finish();
}

// A continuous hemispheric ring between the dome foot and the lantern.
// Construct the profile twice so daylight through a shattered outer panel
// exposes a real painted copper lining, never an inverted backface.
function hemisphere(interior:boolean){
  const m=new SurfaceMesh(),n=64;
  let prev:number[]=[];
  for(let i=0;i<=11;i++){
    const a=i*Math.PI/24,r=Math.cos(a),y=Math.sin(a);
    const row=[];
    for(let j=0;j<n;j++){
      const t=TAU*j/n;
      const light=interior?.867+.12*Math.sin(a):.829+.121*Math.sin(t*16);
      const tint=interior?(j%4===0?0xab8957:(i===2||i===7)?0xf0cea2:0xbacab6):undefined;
      row.push(m.vertex(r*Math.sin(t),y,r*Math.cos(t),light,tint));
    }
    if(i)for(let j=0;j<n;j++){
      const k=(j+1)%n;
      if(interior)m.face(prev[k],prev[j],row[j],row[k]);
      else m.face(prev[j],prev[k],row[k],row[j]);
    }
    prev=row;
  }
  const cap=m.vertex(0,1,0,interior?.579:.97,interior?brass:undefined);
  for(let j=0;j<n;j++){
    const k=(j+1)%n;
    if(interior)m.tri(prev[k],prev[j],cap);else m.tri(prev[j],prev[k],cap);
  }
  return m.finish();
}

function crest(){
  const m=new SurfaceMesh();
  for(let j=0;j<16;j++){
    const t=j*TAU/16,c=Math.cos(t),s=Math.sin(t);
    const levels=[];
    for(let i=0;i<13;i++){
      const a=i*Math.PI/26;
      const row=[];
      for(let k=0;k<6;k++){
        const b=TAU*k/6;
        const h=.012*Math.sin(b),v=.016*Math.cos(b),r=(1.004+h)*Math.cos(a);
        row.push(m.vertex(r*s+v*c,(1.004+h)*Math.sin(a),r*c-v*s,1.05,brass));
      }
      levels.push(row);
      if(!i)continue;
      const prev=levels[i-1];
      for(let k=0;k<6;k++){
        const next=(k+1)%6;
        m.face(prev[next],prev[k],row[k],row[next]);
      }
    }
  }
  return m.finish();
}

function vine(){
  const m=new SurfaceMesh();
  const outline=[[0,.021],[.055,.019],[.096,.076],[.133,.056],[.169,.019],
    [.229,.056],[.277,.035],[.294,.037],[.359,.169],[.426,.278],[.448,.347],[.492,.419],
    [.531,.314],[.656,.124],[.701,.081],[.757,.113],[.832,.085],[.889,.043],[1,.018]];
  let prev:number[]=[];
  for(const [h,r] of outline){
    const row=[];const n=20;
    for(let i=0;i<n;i++)row.push(m.angular(r,h,TAU*i/n,.86+.18*Math.cos(Math.PI*i)));
    if(prev.length)for(let i=0;i<n;i++){
      const j=(i+1)%n;
      m.face(prev[i],prev[j],row[j],row[i]);
    }
    prev=row;
  }
  for(let i=0;i<8;i++){
    const a=TAU*i/8;
    const s=Math.sin(a),c=Math.cos(a);
    const path:P[]=[[.14,.616],[.193,.578],[.264,.512],[.371,.458],[.427,.461],
      [.476,.522],[.486,.54],[.481,.545]].map(([r,h])=>[r*s,h,r*c]);
    segment(m,path,.012,.984,brass);
  }
  return m.finish();
}

export function bronzeWork(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'rose':return rosette();
    case 'ogive':return ogive();
    case 'pantheon':return hemisphere(false);
    case 'coffering':return hemisphere(true);
    case 'lacing':return lacing();
    case 'bellcrest':return crest();
    case 'vineLamp':return vine();
    case 'meridian':return meridian();
  }
}
function meridian(){
  const m=new SurfaceMesh();
  arc(m,0,0,.92,0,.039,42);
  arc(m,0,0,.87,-.009,.012,42);
  return m.finish();
}