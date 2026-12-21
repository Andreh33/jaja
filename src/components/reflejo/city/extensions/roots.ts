import type { BufferGeometry } from 'three';
import { Vector3 } from 'three';
import { SurfaceMesh } from '../street-mesh';

export type Herbarium='knotted'|'taproot'|'limb'|'fern'|'tracery'|'wilding';
type P=[number,number,number];
const tau=Math.PI*2;

// A curated trunk path, smooth tangent frame and nested offshoots give the
// centre tree the same silhouette on all clients. No third-party models,
// particles or separate draw calls for individual leaves or bark ridges.
function bough(m:SurfaceMesh,points:P[],width:number,tone:number,n:number,tint:number,flute:number){
  let previous:number[]=[];
  let tangent=new Vector3(1,0,0);
  for(let i=0;i<points.length;i++){
    const u=i/(points.length-1);
    const p=new Vector3(...points[i]),next=new Vector3(...points[Math.min(i+1,points.length-1)]);
    const axis=next.sub(new Vector3(...points[Math.max(0,i-1)])).normalize();
    if(Math.abs(axis.dot(tangent))>.97)tangent=new Vector3(0,0,1);
    const lateral=new Vector3().crossVectors(axis,tangent).normalize();
    tangent=new Vector3().crossVectors(lateral,axis);
    const r=width*(.074+.908*(1-u)**1.092);
    const row=[];
    for(let k=0;k<n;k++){
      const a=tau*k/n;
      const weight=.69+.35*Math.cos(a*3+u*6);
      const rib=1+flute*weight;
      const x=r*Math.cos(a)*rib,y=r*Math.sin(a)*rib;
      const q=p.clone().addScaledVector(tangent,x).addScaledVector(lateral,y);
      row.push(m.vertex(q.x,q.y,q.z,tone*(1.053-.35*weight+.168*m.rng()),tint));
    }
    if(i)for(let k=0;k<n;k++){
      const l=(k+1)%n;
      m.face(previous[k],previous[l],row[l],row[k]);
    }
    else for(let j=2;j<n;j++)m.tri(row[0],row[j],row[j-1]);
    previous=row;
  }
  for(let k=2;k<n;k++)m.tri(previous[0],previous[k-1],previous[k]);
}

const umber=0x8e7560,lightBark=0xb19a75,driftwood=0x736855;
function taproot(trunk:boolean){
  const m=new SurfaceMesh();
  const knots=trunk?10:6;
  for(let i=0;i<knots;i++){
    const t=i*tau/knots;
    const o=trunk?.22:.139;
    const points:P[]=[];
    for(let k=0;k<8;k++){
      const u=k/7;
      const r=(.4+.16*m.rng())*(1-.69*u),a=t+u*1.25;
      points.push([r*Math.sin(a)-.11*u,1.9*u,r*Math.cos(a)-.12*u]);
    }
    bough(m,points,o,.962,6,i%2?umber:lightBark,.263);
  }
  bough(m,[[0,0,0],[.01,.31,-.058],[-.086,1.354,-.09],[-.109,1.886,-.132]],.567,1.057,16,umber,.182);
  return m.finish();
}
function branch(){
  const m=new SurfaceMesh();
  const trunk:P[]=[[0,-.071,0],[-.062,.288,.079],[-.154,.701,.116],[-.036,1.228,.163],
    [.134,1.76,.077],[.538,2.351,.061],[.731,2.852,.073],[.795,3.346,-.103],[1.038,3.75,-.19],
    [1.32,4.36,-.113],[1.379,4.844,-.412]];
  bough(m,trunk,.527,.832,20,lightBark,.24);
  for(let i=0;i<11;i++){
    const a=2.4*i;
    const points:P[]=[];
    for(let j=0;j<trunk.length-2;j++){
      const [x,y,z]=trunk[j];
      const u=j/(trunk.length-3),r=.56*(1-u*.73)*(1-.289*m.rng());
      points.push([x+r*Math.cos(a+u*3.769),y-.013,z+r*Math.sin(a+u*3.769)]);
    }
    bough(m,points,.121+(.066*m.rng()),.847,6,i%2?driftwood:umber,.34);
    const s=Math.sin(a),c=Math.cos(a);
    const root:P[]=[[s*.391,1.379,c*.391],[s*.499,.748,c*.499],[s*.667,.409,c*.664],
      [s*.934,.29,c*.898],[s*1.436,.204,c*1.105],[s*1.739,.15,c*1.224],[s*1.951,.079,c*1.458]];
    bough(m,root,.239,1.127,9,umber,.213);
  }
  const arms:P[][]=[
    [[-.062,.884,.043],[-.282,1.672,.253],[-.477,2.469,.413],[-.906,2.841,.622],[-1.631,3.016,.711],[-1.963,3.512,.939],[-2.103,4.001,1.126]],
    [[-.195,1.527,.043],[-.386,2.112,-.339],[-.59,2.679,-.717],[-1.346,2.951,-1.227],[-1.948,3.321,-1.413],[-2.621,3.749,-1.425]],
    [[.121,1.533,.016],[.594,2.429,-.421],[1.144,2.749,-.951],[1.371,3.315,-1.625],[1.859,3.824,-1.853],[1.917,4.116,-1.952]],
    [[.051,1.515,.041],[.309,2.113,.508],[.609,2.716,.749],[1.152,2.896,1.043],[1.896,3.363,1.237],[2.43,3.591,1.734],[2.972,3.779,1.898]],
    [[.412,2.411,-.062],[.361,2.954,.003],[.094,3.841,-.249],[-.451,4.433,-.718],[-.937,4.726,-.85],[-1.054,5.451,-.977]],
  ];
  for(const [i,arm] of arms.entries()){
    bough(m,arm,.327,.974,12,i%2?driftwood:lightBark,.124);
    for(let j=2;j<arm.length-1;j++){
      const [x,y,z]=arm[j],angle=i*2.114+j*2.1,s=Math.sin(angle),c=Math.cos(angle);
      const tip:P[]=[[x,y,z],[x+.331*s,y+.469,z+.469*c],[x+.701*s,y+.522,z+.842*c],
        [x+.902*s,y+.973,z+.926*c],[x+1.182*s,y+1.27,z+1.272*c]];
      bough(m,tip,.123,.97,7,umber,.122);
    }
  }
  return m.finish();
}

function fern(){
  const m=new SurfaceMesh();
  for(let i=0;i<16;i++){
    const a=2.4*i,u=i/16,s=Math.sin(a),c=Math.cos(a);
    const l=.832+.167*m.rng()-.172*u;
    const tint=i%2?0x72954b:0x577847;
    const point=(t:number):P=>{
      const r=t*l*(1-u*.416),h=Math.sin(t*(2.524-u*1.14))*(.534+u*.396);
      return [r*s,h,r*c];
    };
    bough(m,Array.from({length:8},(_,k)=>point(k/7)),.017,1.11,4,tint,0);
    for(let j=1;j<=9;j++){
      const q=j/10;
      const [x,y,z]=point(q),span=(.061+.122*Math.sin(q*Math.PI))*(.87+.226*m.rng());
      for(const sign of [-1,1]){
        const end:P=[x+span*(.426*s+sign*c),y+span*.119,z+span*(.426*c-sign*s)];
        const a:P=[x,y,z],b:P=point(q+.062);
        const mid:P=[end[0]+.039*s,end[1]+.014,end[2]+.039*c];
        const poly=[a,end,mid,b];
        if(sign>0)poly.reverse();
        const t=.721+.364*q+.184*m.rng();
        m.flat(poly,t,tint);
        m.flat(poly.reverse(),t*.72,tint);
      }
    }
  }
  return m.finish();
}

function wilding(){
  const m=new SurfaceMesh();
  const colours=[0xedc997,0xa54a4a,0xd66f51,0xefddb8,0xe29b50];
  for(let j=0;j<21;j++){
    const a=2.3999*j,r=Math.sqrt(j/21);
    const x=r*Math.sin(a),z=r*Math.cos(a),y=.654+.261*m.rng()-.111*r;
    const turn=tau*m.rng(),size=.075+.043*m.rng();
    const stem:P[]=[[x*.91,0,z*.91],[x*.944,y*.71,z*.969],[x,y,z]];
    bough(m,stem,.012,.938,4,0x829065,0);
    const colour=colours[Math.floor(m.rng()*colours.length)];
    for(let n=0;n<6;n++){
      const t=turn+tau*n/6,dx=size*Math.sin(t),dz=size*Math.cos(t);
      const tip:P=[x+dx,y+.052,z+dz];
      const petal:P[]=[[x,y,z],[x+.757*dx-.348*dz,y+.079,z+.757*dz+.348*dx],tip,[x+.75*dx+.39*dz,y+.096,z+.75*dz-.39*dx]];
      m.flat(petal,.94,colour);
      m.flat(petal.reverse(),.871,colour);
    }
  }
  return m.finish();
}

export function specimen(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'knotted':return branch();
    case 'taproot':return taproot(true);
    case 'limb':return taproot(false);
    case 'fern':return fern();
    case 'wilding':return wilding();
    case 'tracery':return clerestory();
  }
}

function clerestory(){
  const m=new SurfaceMesh();
  const metal=0x456960,ring=0xae865a;
  const line=(x:number,y:number,u:number,v:number,w:number,t=metal)=>{
    const a:P=[x,y,0],b:P=[u,v,0];
    m.ribbon(a,b,w,.921,[0,0,1],t);
    m.ribbon(b,a,w,.719,[0,0,-1],t);
  };
  const arc=(x:number,y:number,r:number,a=0,b=tau,w=.026,tint=metal)=>{
    let lastX=x+r*Math.cos(a),lastY=y+r*Math.sin(a);
    for(let i=1;i<=16;i++){
      const n=a+(b-a)*i/16;
      const px=x+r*Math.cos(n),py=y+r*Math.sin(n);
      line(lastX,lastY,px,py,w,tint);
      lastX=px; lastY=py;
    }
  };
  for(const sign of [-1,1]){
    arc(sign*.5,.92,.491,0,Math.PI,.05);
    arc(sign*.5,.913,.417,0,Math.PI,.019,ring);
    arc(sign*.54,1.495,.108,0,tau,.022,ring);
    line(sign*.511,.006,sign*.511,1.367,.02);
    line(sign*.99,-.004,sign*.99,.869,.043);
    line(sign*.514,1.586,sign*.514,1.716,.029);
  }
  arc(0,.92,1,0,Math.PI,.041);
  arc(0,1.512,.289,0,tau,.031,ring);
  arc(0,1.512,.118,0,tau,.021,ring);
  for(let i=0;i<8;i++){
    const a=i*tau/8,c=Math.cos(a),s=Math.sin(a);
    line(.12*c,1.512+.12*s,.278*c,1.512+.278*s,.016);
  }
  line(0,0,0,1.225,.046);
  for(const y of [.271,.897])line(-1,y,1,y,.032);
  m.flat([[-1,-.018,.046],[1,-.018,.046],[1,.018,.046],[-1,.018,.046]],.9,metal);
  m.flat([[-1,.018,-.046],[1,.018,-.046],[1,-.018,-.046],[-1,-.018,-.046]],.87,metal);
  return m.finish();
}
