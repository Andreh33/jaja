import type {BufferGeometry} from 'three';
import {SurfaceMesh} from './street-mesh';

export type Tilework='cenefa'|'cuenca'|'azulejos'|'pendentive'|'porcelain'|'rosette'|'bandedDrum';
type XYZ=[number,number,number];

const lapis=0x284568,blue=0x34678b,pine=0x347166,ochre=0xc08d45,bone=0xf6ebd0;
const circle=Math.PI*2;
const colour=[blue,pine,lapis,pine];

function arabesque(m:SurfaceMesh,x:number,y:number,z:number,r:number,spokes:number,hue:number){
  const center=m.vertex(x,y,z+.013,.968,hue);
  for(let i=0;i<spokes;i++){
    const a=circle*i/spokes;
    const b=a+Math.PI/spokes;
    const c=b+Math.PI/spokes;
    const range=r*(.976+.049*m.rng());
    const mid=r*.503;
    const inner=m.vertex(x+r*.273*Math.cos(a),y+r*.273*Math.sin(a),z+.009,.991,bone);
    const inner2=m.vertex(x+r*.273*Math.cos(c),y+r*.273*Math.sin(c),z+.013,.96,bone);
    const start=m.vertex(x+mid*Math.cos(a),y+mid*Math.sin(a),z+.006,.93,hue);
    const end=m.vertex(x+mid*Math.cos(c),y+mid*Math.sin(c),z+.006,.96,hue);
    const outer=m.vertex(x+range*Math.cos(b),y+range*Math.sin(b),z+.002,1.043,hue);
    m.tri(center,inner,inner2);
    m.face(inner,start,end,inner2);
    m.tri(start,outer,end);
  }
}

function frieze(square=false){
  const m=new SurfaceMesh();
  const n=square?1:8;
  const row=square?1.081:1;
  for(let i=0;i<n;i++){
    const x=i+.5;
    const z=.011*m.rng(),size=.487;
    const pale=i%2?0xf8f2e7:0xf2e5cc;
    m.flat([[x-size,-.5,z],[x+size,-.5,z],[x+size,.5,z],[x-size,.5,z]],.973,pale);
    arabesque(m,x,0,z+.003,square?.461:.393,8,i%2?blue:pine);
    arabesque(m,x,0,z+.023,.104,4,ochre);
    for(const s of [-1,1]){
      const mid=x+.318*s;
      for(const d of [-1,1]){
        const edge=x+.436*s,v=.224*d;
        const poly:XYZ[]=[
          [mid-.119*s,.334*d,z+.004],[mid+.016*s,v,z+.013],
          [edge,v,z+.01],[edge,.331*d,z+.003]
        ];
        m.flat(s*d>0?poly:poly.reverse(),.914,i%2?pine:blue);
      }
      arabesque(m,x+.428*s,0,z+.013,.099,4,ochre);
    }
    for(const offset of [-.411,.411]){
      m.ribbon([x-size,offset,z+.012],[x+size,offset,z+.012],.109,.951,[0,0,1],lapis);
      m.ribbon([x-size,offset,z+.013],[x+size,offset,z+.013],.023,.983,[0,0,1],ochre);
    }
  }
  m.flat([[0,-.5*row,-.007],[n,-.5*row,-.007],[n,.5*row,-.007],[0,.5*row,-.007]],.47,bone);
  return m.finish();
}

function porcelain(){
  const m=new SurfaceMesh();
  const radius=.496;
  const n=20;
  for(let i=0;i<n;i++){
    const a=circle*i/n+.004,b=circle*(i+1)/n-.004;
    const x=radius*Math.cos(a),z=radius*Math.sin(a);
    const v=radius*Math.cos(b),w=radius*Math.sin(b);
    const tone=.874+.127*m.rng();
    for(let j=0;j<3;j++){
      const lo=j/3+.004,hi=(j+1)/3-.004;
      const glaze=colour[(i+2*j)%4];
      m.flat([[x,lo,z],[x,hi,z],[v,hi,w],[v,lo,w]],tone,glaze);
      const y=(hi+lo)*.5;
      const midX=.503*Math.cos((a+b)*.5),midZ=.503*Math.sin((a+b)*.5);
      m.flat([[midX,y+.097,midZ],[x,y,z],[midX,y-.097,midZ],[v,y,w]].reverse() as XYZ[],.916,i%2===0?bone:ochre);
    }
  }
  return m.finish();
}

function mosaic(){
  const m=new SurfaceMesh();
  const count=11;
  for(let i=0;i<count;i++)for(let j=0;j<count;j++){
    const a=i-.5*(count-1),b=j-.5*(count-1);
    const x=a+.023*(m.rng()-.5),y=b+.033*(m.rng()-.5);
    const r=.481-.041*m.rng(),z=.084*m.rng();
    const ring=Math.max(Math.abs(a),Math.abs(b));
    const distance=Math.abs(a)+Math.abs(b);
    const ink=distance===0||distance===5?ochre:ring===5?lapis:
      Math.abs(a)===Math.abs(b)?pine:distance%2?bone:blue;
    m.flat([[x-r,y-r,z],[x+r,y-r,z-.017],[x+r,y+r,z],[x-r,y+r,z+.033]],.824+.247*m.rng(),ink);
  }
  return m.finish();
}

function drum(){
  const m=new SurfaceMesh();
  const latitudes=[0,.089,.129,.406,.754,.898,.974,1];
  const tones=[pine,ochre,lapis,blue,lapis,pine,bone];
  const steps=48;
  for(let j=0;j<steps;j++){
    const a=circle*j/steps+.002,b=circle*(j+1)/steps-.002;
    const x=.5*Math.cos(a),z=.5*Math.sin(a);
    const x1=.5*Math.cos(b),z1=.5*Math.sin(b);
    for(let k=1;k<latitudes.length;k++){
      const lo=latitudes[k-1],hi=latitudes[k]-.012;
      const hue=k===4?(j%3===0?pine:bone):tones[k-1];
      m.flat([[x,lo,z],[x,hi,z],[x1,hi,z1],[x1,lo,z1]],.847+.151*m.rng(),hue);
    }
  }
  return m.finish();
}

function vaulted(){
  const m=new SurfaceMesh();
  const h=12,n=32;
  let previous:number[]=[];
  for(let j=0;j<h;j++){
    const y=j/(h-1);
    const radius=.5*Math.sqrt(1-y*y);
    const row:number[]=[];
    for(let i=0;i<=n;i++){
      const t=i/n*circle;
      const tone=j<2?.959:.723+.166*Math.sin(t*7);
      const x=Math.cos(t)*radius,z=Math.sin(t)*radius;
      row.push(m.vertex(x,y*.5,z,tone,colour[(i+j)%4]));
    }
    if(previous.length)for(let k=1;k<row.length;k++){
      m.face(previous[k-1],previous[k],row[k],row[k-1]);
    }
    previous=row;
  }
  return m.finish();
}

function rose(){
  const m=new SurfaceMesh();
  const n=24;
  const mid=m.vertex(0,0,0,.96,bone);
  for(let i=0;i<n;i++){
    const a=i*circle/n,b=(i+1)*circle/n;
    const p=m.vertex(Math.cos(a),Math.sin(a),-.023,.67,bone);
    const q=m.vertex(Math.cos(b),Math.sin(b),-.023,.83,bone);
    m.tri(mid,p,q);
  }
  arabesque(m,0,0,.009,.92,12,lapis);
  arabesque(m,0,0,.039,.41,8,ochre);
  return m.finish();
}

export function tilework(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'cenefa':return frieze();
    case 'cuenca':return frieze(true);
    case 'azulejos':return mosaic();
    case 'pendentive':return vaulted();
    case 'porcelain':return porcelain();
    case 'rosette':return rose();
    case 'bandedDrum':return drum();
  }
}
