import type { BufferGeometry } from 'three';
import { SurfaceMesh } from '../city/street-mesh';

export type AtalayaShape = 'meridianShutter' | 'meridianRose' | 'meridianLens';
const { PI, cos, sin } = Math;
const tau=2*PI;
type Point=[number,number,number];

// One half of the retractable astrodome. Sweep a folded copper profile
// around Z. Its open edge stays parallel to the telescope at all azimuths.
function shutter(){
  const m=new SurfaceMesh();
  type Course=[radius:number,z:number,shade:number,color:number];
  const copper=0x5e9489, brass=0xd6a056, bronze=0x71442d, lining=0x374846;
  const rows:Course[]=[
    [.938,.18,.55,bronze],[.98,.18,.94,brass],[1,.184,1.08,brass],
    [1,.204,.96,brass],[.977,.207,.53,bronze],
  ];
  for(let i=0;i<24;i++){
    const a=.219+i*.053;
    const r=cos(a),z=sin(a);
    if(i>0&&i%3===0){
      rows.push([r+.009,z-.007,.44,copper],[r+.019,z-.004,1.02,copper],
        [r+.019,z+.002,1.14,copper],[r+.004,z+.005,.54,copper]);
    } else rows.push([r,z,.98,copper]);
  }
  rows.push([.078,.998,.81,bronze],[.067,1.002,1.06,brass],[.045,1.002,1,brass],
    [.044,.96,.58,bronze]);
  for(let i=11;i>=0;i--){
    const a=.21+i*.108;
    rows.push([.962*cos(a),.962*sin(a),i%3===0?.73:.91,lining]);
  }
  rows.push(rows[0]);
  const sectors=16;
  for(let i=0;i<sectors;i++){
    const scale=.86+.19*m.rng();
    const angles=[0,.03,.35,.68,.97,1];
    for(let j=0;j<rows.length;j++){
      const [radius,z,tone,color]=rows[j];
      for(let k=0;k<angles.length;k++){
        const a=(i+angles[k])*PI/sectors;
        const seam=k===0||k===angles.length-1;
        const r=radius*(seam?.996:1);
        const v=m.vertex(r*cos(a),r*sin(a),z,tone*scale*(seam?.51:1),color);
        if(k&&j)m.face(v-angles.length-1,v-angles.length,v,v-1);
      }
    }
  }
  // Close the end caps above the circular bearing rail.
  for(const s of [-1,1]){
    for(let i=0;i<16;i++){
      const a=.19+i*.085,b=a+.085;
      const edge=(angle:number,r:number):Point=>[s*r*cos(angle),0,r*sin(angle)];
      const cap=[edge(a,.95),edge(a,1),edge(b,1),edge(b,.95)];
      m.flat(s>0?cap:cap.reverse(),.75,bronze);
    }
  }
  return m.finish();
}

// The meridian line on the rotunda floor points through the south arch.
// Each facet takes the light independently, like tiles cut from two glazes.
function rose(){
  const m=new SurfaceMesh();
  const point=(r:number,a:number,y:number):Point=>[r*sin(a),y,r*cos(a)];
  for(let i=0;i<96;i++){
    const a=i*tau/96,b=(i+1)*tau/96;
    for(const [inner,outer,tone,hex] of [
      [.018,.538,.31,0x346071],[.54,.56,.94,0xdda455],[.56,.848,.57,0x305973],
      [.848,.861,1,0xd1934d],[.862,.976,.81,i%2?0xf9eacf:0x35736c],[.978,1,.82,0xda994f]
    ]){
      m.flat([point(inner,a,0),point(outer,a,0),point(outer,b,0),point(inner,b,0)],tone*(.86+.25*m.rng()),hex);
    }
    const l=i%6===0?.672:i%3===0?.73:.793;
    m.ribbon(point(l,a,.42),point(.835,a,.42),i%6?.005:.012,1,[0,1,0],0xfed795);
  }
  for(let i=0;i<16;i++){
    const a=i*tau/16, center=point(.225,a,1);
    const tip=point(i%4===0?.82:i%2===0?.68:.51,a,1);
    const left=point(.292,a-PI/16,1),right=point(.292,a+PI/16,1);
    m.flat([center,left,tip],1,0xffe6ae);
    m.flat([center,tip,right],1,0xc88243);
  }
  return m.finish();
}

// Stepped dew shield, recessed optical glass and blackened baffles, facing +Y.
function lens(){
  const m=new SurfaceMesh();
  const n=40;
  const rows=[
    [.31,0,.4,0x2d3e42],[.46,0,.8,0x8c6339],[.49,.04,1,0xdcae6c],
    [.49,.085,.96,0xcea360],[.475,.1,.76,0x785734],[.475,.79,1,0x254249],
    [.481,.82,1,0xcf9056],[.481,.85,.66,0xa36a3a],[.49,.89,.73,0x8e6438],
    [.50,.91,1,0xecc17c],[.50,.98,1,0xf5c584],[.49,1,1,0xf9d486],
    [.437,1,.77,0xc69b56],[.426,.97,.66,0x374247],[.426,.86,.54,0x192832],
    [.40,.85,.78,0x374848],[.40,.79,.43,0x253035],[.376,.79,.97,0xac8245],
    [.375,.75,.9,0x192d36],[.36,.764,.8,0x163446],[.323,.793,.94,0x44848a],
    [.241,.853,1,0x216475],[.161,.881,.71,0x214057],[.07,.892,1,0x36688b]
  ];
  for(let j=0;j<rows.length;j++){
    const [r,h,tone,color]=rows[j];
    for(let i=0;i<n;i++){
      const a=tau*i/n;
      const caustic=j>18?1+2*Math.pow(Math.max(0,cos(a-.68)),15):1;
      const v=m.vertex(sin(a)*r,h,cos(a)*r,tone*caustic,color);
      const next=i===n-1?v+1-n:v+1;
      if(j)m.face(v-n,next-n,next,v);
    }
  }
  const cap=m.vertex(0,.895,1e-6,1,0x2b526f);
  for(let i=0;i<n;i++)m.tri(cap,cap-n+i,cap-n+(i+1)%n);
  return m.finish();
}

export function atalayaSculpt(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'meridianShutter':return shutter();
    case 'meridianRose':return rose();
    case 'meridianLens':return lens();
  }
}
