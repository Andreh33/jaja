import type { BufferGeometry } from 'three';
import { SurfaceMesh } from '../street-mesh';

export type Workpiece = 'theatron'|'lyric'|'melancholy'|'ledger'|'folio'|'ringStone';

type P=[number,number,number];

function block(broad=false){
  const narrow=broad?.66:1;
  const m=new SurfaceMesh();
  const levels=[[0,.984,.68],[.749,1,.793],[.957,1,.92],[1,.986,1.027]];
  const outline=(k:number):[number,number][]=>[
    [-.465*k*narrow,.447*k],[-.427*k*narrow,.5*k],[.423*k*narrow,.5*k],[.475*k*narrow,.452*k],
    [.5*k,-.479*k],[.467*k,-.5*k],[-.457*k,-.5*k],[-.5*k,-.449*k],
  ];
  let prev:number[]=[];
  for(const [h,r,shade] of levels){
    const row=outline(r).map(([x,z])=>m.vertex(x,h,z,shade*(.952+.063*m.rng())));
    if(prev.length)for(let i=0;i<row.length;i++){
      const n=(i+1)%row.length;
      m.face(prev[i],prev[n],row[n],row[i]);
    }
    else for(let j=2;j<row.length;j++)m.tri(row[0],row[j],row[j-1]);
    prev=row;
  }
  for(let j=2;j<prev.length;j++)m.tri(prev[0],prev[j-1],prev[j]);
  return m.finish();
}

const levels=58,slices=62;
const feature=(x:number,y:number,a:number,b:number,w:number,h:number)=>{
  const u=(x-a)/w,v=(y-b)/h;
  return Math.exp(-(u*u+v*v));
};

// The relief is a shaped copper shell, pierced at the eyes and mouth. The
// opposing masks have different jaw breadths and brow and lip curvatures.
function mask(mirth:boolean){
  const m=new SurfaceMesh();
  const scales=mirth?1:-1;
  const mouth=(u:number)=>-.43+scales*.161*(u/.584)**2;
  const eyebrow=(u:number)=>.315-scales*(Math.abs(u)-.306)*.363;
  const sample=(u:number,v:number):P=>{
    const breadth=Math.sqrt(1-v*v*.741)*(v<-.526?(1-(.526+v)**2*.894):1);
    const x=u*breadth*(mirth?.961:1);
    const y=v+.055*Math.cos(u*2.519)*Math.max(0,v+.631);
    const a=Math.abs(u),lips=mouth(u),arch=eyebrow(u);
    const z=.412*(1-x*x)*Math.sqrt(1-.642*v*v)
      +.132*feature(a,v,.492,-.134,.264,.196)
      +.187*feature(u,v,0,-.013,.121,.293)
      +.178*feature(u,v,0,-.163,.169,.069)
      +.073*feature(a,v,.134,-.177,.095,.067)
      -.17*feature(a,v,.407,.156,.226,.139)
      -.069*feature(a,v,.619,-.329,.117,.172)
      +.092*feature(a,v,.377,arch,.273,.077)
      -.19*feature(u,v,0,lips,.508,.074)
      +.117*feature(u,v,0,lips-.117,.43,.075)
      +.089*feature(u,v,0,lips+.089,.422,.081)
      +.126*feature(u,v,0,-.743,.383,.169)
      +.026*Math.cos(u*11.243)*Math.max(0,v-.477);
    return [x,y,z];
  };
  const cell=(i:number,j:number)=>{
    if(i<0||i>=slices||j<0||j>=levels)return false;
    const u=((i+.5)/slices-.5)*2,v=((j+.5)/levels-.5)*2;
    const x=Math.abs(u);
    const eye=((x-.4)/.211)**2+((v-.14+scales*(x-.4)*.231)/.086)**2<1;
    const lips=(u/.463)**2+((v-mouth(u))/.095)**2<1;
    return !eye&&!lips;
  };
  const vertices=new Map<number,[number,number]>();
  const point=(i:number,j:number)=>{
    const key=j*(slices+1)+i;
    const value=vertices.get(key);
    if(value)return value;
    const u=(i/slices-.5)*2,v=(j/levels-.5)*2;
    // Snap only cut-boundary vertices to the analytical ellipse. This
    // removes the square tooth pattern at the eye and lip openings while
    // preserving the cheek and brow normals outside those boundaries.
    let a=u,b=v;
    if(i>0&&j>0&&i<slices&&j<levels){
      const neighbors=[cell(i-1,j-1),cell(i,j-1),cell(i,j),cell(i-1,j)];
      if(neighbors.some(Boolean)&&!neighbors.every(Boolean)){
        if(v>-.065){
          const sign=Math.sign(u);
          const du=Math.abs(u)-.4,dv=v-.14+scales*du*.231;
          const size=Math.hypot(du/.211,dv/.086);
          if(size>.231){a=sign*(.4+du/size);b=.14+(dv-scales*du*.231)/size;}
        }else{
          const dv=v-mouth(u),size=Math.hypot(u/.463,dv/.095);
          if(size>.231){a=u/size;b=mouth(a)+dv/size;}
        }
      }
    }
    const [x,y,z]=sample(a,b);
    const t=.853+.119*Math.cos(v*3)+.121*m.rng();
    const pair:[number,number]=[m.vertex(x,y,z,t),m.vertex(x,y,z-.044,t*.588)];
    vertices.set(key,pair);
    return pair;
  };
  for(let j=0;j<levels;j++)for(let i=0;i<slices;i++){
    if(!cell(i,j))continue;
    const a=point(i,j),b=point(i+1,j),c=point(i+1,j+1),d=point(i,j+1);
    m.face(a[0],b[0],c[0],d[0]);
    m.face(d[1],c[1],b[1],a[1]);
    const walls=[!cell(i,j-1),!cell(i+1,j),!cell(i,j+1),!cell(i-1,j)];
    const rim=[a,b,c,d];
    for(let n=0;n<4;n++){
      if(!walls[n])continue;
      const left=rim[n],right=rim[(n+1)%4];
      m.face(left[0],left[1],right[1],right[0]);
    }
  }
  return m.finish();
}

export function chiselled(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'theatron':return block();
    case 'ringStone':return block(true);
    case 'folio':return scroll(true);
    case 'ledger':return scroll(false);
    case 'lyric':return mask(true);
    case 'melancholy':return mask(false);
  }
}

// The outside cover and the gilded, sprung leaves are independent hits on
// the rotary stand. A curved quire catches light at grazing angles, rather
// than treating every leaf as a thick flat plate.
function scroll(paper:boolean){
  const m=new SurfaceMesh();
  const segments=paper?16:9;
  for(const s of [-1,1]){
    let prev:number[]=[];
    for(let i=0;i<=segments;i++){
      const u=i/segments;
      const z=2*u;
      const wave=paper?.056*Math.sin(u*4.586)*u:0;
      const x=s*((paper?.11:.13)+.005*u+wave);
      const inner=paper?0:.106*s;
      const k=paper?.024*Math.cos(4.06*u):0;
      const low=k-1,high=k+1;
      const edge=paper?1:.616;
      const row=[m.vertex(inner,low,z,.746),m.vertex(x,low,z,edge),m.vertex(x,high,z,1.02),m.vertex(inner,high,z,.623)];
      if(i)for(let j=0;j<4;j++){
        const next=(j+1)%4;
        const a=s>0?j:next,b=s>0?next:j;
        m.face(prev[a],prev[b],row[b],row[a]);
      }else if(s<0)m.face(row[0],row[1],row[2],row[3]);
      else m.face(row[3],row[2],row[1],row[0]);
      prev=row;
    }
    if(s>0)m.face(prev[0],prev[1],prev[2],prev[3]);
    else m.face(prev[3],prev[2],prev[1],prev[0]);
    if(paper)continue;
    for(const [y,h] of [[-.817,.018],[-.732,.037],[.022,.172],[.768,.018],[.823,.018]]){
      const offset=s*.142;
      const profile:P[]=[[offset,y,.108],[offset,y+h,.108],[offset,y+h,1.875],[offset,y,1.875]];
      m.flat(s>0?profile:profile.reverse(),1.871,0xffd69a);
    }
  }
  return m.finish();
}
