import { BufferGeometry, Color, Float32BufferAttribute, Vector3 } from 'three';

export type StreetMesh='kerb'|'cornerStone'|'gully'|'castCover'|'tactile'|'leafLitter'|'fissure'|'wornPaint'|'weatheredPaver';
type XYZ=[number,number,number];
const TAU=Math.PI*2;
const up:XYZ=[0,1,0];

/**
 * Compact indexed vertex-coloured street parts. Every sculpt is normalized to
 * the authored collision envelope, even after its outline or edges are worn.
 * Street pieces share GPU geometry. Only materials and instance matrices vary.
 */
export class SurfaceMesh {
  private positions:number[]=[];
  private colors:number[]=[];
  private indices:number[]=[];
  private readonly colour=new Color();
  private seed=43;
  rng(){
    this.seed=Math.imul(this.seed,1664525)+1013904223>>>0;
    return this.seed/4294967296;
  }
  vertex(x:number,y:number,z:number,shade:number,hex?:number){
    if(hex===undefined)this.colour.setScalar(shade);
    else this.colour.setHex(hex).multiplyScalar(shade);
    this.positions.push(x,y,z);
    this.colors.push(this.colour.r,this.colour.g,this.colour.b);
    return this.positions.length/3-1;
  }
  tri(a:number,b:number,c:number){this.indices.push(a,b,c)}
  face(a:number,b:number,c:number,d:number){
    this.indices.push(a,b,c,a,c,d);
  }
  flat(poly:XYZ[],tone:number,hex?:number){
    const first=this.positions.length/3;
    for(const [x,y,z] of poly)this.vertex(x,y,z,tone,hex);
    for(let i=1;i<poly.length-1;i++)this.tri(first,first+i,first+i+1);
  }
  /** A strip whose front face follows the indicated normal. */
  ribbon(a:XYZ,b:XYZ,width:number,tone:number,normal:XYZ=up,hex?:number){
    const u=new Vector3(...a),v=new Vector3(...b);
    const side=v.clone().sub(u).cross(new Vector3(...normal)).normalize().multiplyScalar(width*.5);
    this.flat([u.clone().add(side).toArray(),v.clone().add(side).toArray(),
      v.clone().sub(side).toArray(),u.clone().sub(side).toArray()],tone,hex);
  }
  angular(r:number,y:number,angle:number,tone:number){
    return this.vertex(r*Math.sin(angle),y,r*Math.cos(angle),tone);
  }
  finish(){
    const geo=new BufferGeometry();
    geo.setIndex(this.indices);
    geo.setAttribute('position',new Float32BufferAttribute(this.positions,3));
    geo.setAttribute('color',new Float32BufferAttribute(this.colors,3));
    const uv:number[]=[];
    for(let i=0;i<this.positions.length;i+=3)uv.push(this.positions[i],this.positions[i+2]);
    geo.setAttribute('uv',new Float32BufferAttribute(uv,2));
    geo.computeBoundingBox();
    const c=geo.boundingBox!.getCenter(new Vector3());
    const size=geo.boundingBox!.getSize(new Vector3());
    geo.translate(-c.x,-c.y,-c.z);
    geo.scale(1/size.x,1/size.y,1/size.z);
    geo.computeVertexNormals();
    return geo;
  }
}

function slab(mesh:SurfaceMesh,cz:number,width:number,depth:number,thickness:number,tone:number,wear:number){
  const x=width*.5,z=depth*.5;
  const n=()=>wear*(.55+.88*mesh.rng());
  // Split corners by different amounts. A lowered, slightly irregular arris
  // highlights the lipped edge even where the joint runs into shadow.
  const contour=[
    [-x+n(),-z],[-x,-z+n()],[-x,z-n()],[x-n(),z],[x,z-n()],[x,-z+n()],
  ];
  if(mesh.rng()>.57)contour.splice(4,0,[x,z*.549],[x*.963,z*.446],[x,z*.379]);
  else contour.splice(2,0,[-x*.969,-z*.41],[-x,-z*.348]);

  const top:number[]=[];
  const bottom:number[]=[];
  for(const [a,b] of contour){
    const h=mesh.rng()*.024;
    top.push(mesh.vertex(a*(1-wear*.136/width),thickness-h*.12,b*(1-wear*.41/depth)+cz,tone*(1-h*2)));
    bottom.push(mesh.vertex(a,thickness-(.013+h*.251),b+cz,tone*(.72-h*3)));
  }
  const center=mesh.vertex(0,thickness,cz,tone);
  for(let i=0;i<top.length;i++){
    const j=(i+1)%top.length,a=contour[i],b=contour[j];
    mesh.tri(center,top[i],top[j]);
    mesh.face(top[i],bottom[i],bottom[j],top[j]);
    mesh.flat([[a[0],thickness-.011,a[1]+cz],[a[0],0,a[1]+cz],[b[0],0,b[1]+cz],[b[0],thickness-.011,b[1]+cz]],tone*.71);
  }
}

function kerb(paver=false){
  const m=new SurfaceMesh();
  const n=paver?1:7;
  for(let i=0;i<n;i++)slab(m,i,paver?.9:.294,paver?.986:.991,paver?.081:.169,.78+m.rng()*.342,paver?.062:.046);
  return m.finish();
}

function radiusKerb(){
  const m=new SurfaceMesh();
  const segments=5;
  for(let i=0;i<segments;i++){
    const a=TAU*.25*i/segments+.003;
    const b=TAU*.25*(i+1)/segments-.003;
    const hue=.71+m.rng()*.329;
    const ring=(r:number,h:number,tone:number)=>[a,(a+b)*.5,b].map(t=>m.angular(r,h,t,tone));
    const courses=[ring(1,0,hue*.287),ring(1,.211,hue*.73),ring(.984,.226,hue*.963),
      ring(.733,.226,hue),ring(.718,.221,hue*.8),ring(.718,.192,hue*.711)];
    for(let n=0;n<courses.length-1;n++)for(const j of [0,1]){
      const prev=courses[n],next=courses[n+1];
      m.face(prev[j],prev[j+1],next[j+1],next[j]);
    }
    const p=m.vertex(0,.204,0,1.12);
    for(const j of [0,1])m.tri(p,courses[5][j],courses[5][j+1]);
  }
  return m.finish();
}

function firstFlush(){
  const m=new SurfaceMesh();
  // Pinch each inlet at its centre so the upper edges catch raking sunlight.
  const widths=[-.445,-.236,0,.236,.445];
  m.flat([[-.495,0,-.496],[-.495,0,.496],[.495,0,.496],[.495,0,-.496]],.062);
  for(const side of [-1,1]){
    m.ribbon([side*.477,.88,-.5],[side*.477,.88,.5],.046,1.02);
    m.ribbon([-.5,.78,side*.474],[.5,.78,side*.474],.052,.94);
  }
  for(const x of widths){
    m.ribbon([x,.993,-.433],[x,.993,.433],.029,.89);
    m.ribbon([x+.019,.473,-.443],[x+.019,.473,.443],.012,.29);
  }
  for(let j=0;j<12;j++){
    const z=(j-5.5)*.074;
    for(const s of [-1,1]){
      const dx=s*.433;
      m.flat([[0,.934,z],[0,.927,z+s*.023],[dx,.923,z+s*.052],[dx,.943,z+s*.029]],s===1?.93:.78);
      m.ribbon([0,.854,z],[dx,.866,z+s*.03],.031,.382);
    }
  }
  return m.finish();
}

function sewerCover(){
  const m=new SurfaceMesh();
  const n=20;
  let previous:number[]=[];
  for(const [r,h,tone] of [[.5,0,.16],[.492,.47,.77],[.467,.56,.81],[.458,.49,.229],
    [.435,.49,.129],[.426,.575,.92],[.387,.601,.72],[.374,.573,.326],[.151,.57,.387],[.144,.642,.86],
    [.093,.709,.651],[.078,.696,.271],[.057,.78,.9]]){
    const ring=[];
    for(let i=0;i<n;i++)ring.push(m.angular(r,h,TAU*i/n,tone*(.956+.11*m.rng())));
    if(previous.length)for(let i=0;i<n;i++){
      const j=(i+1)%n;m.face(previous[i],previous[j],ring[j],ring[i]);
    }
    previous=ring;
  }
  const boss=m.vertex(0,.801,0,1);
  for(let i=0;i<n;i++)m.tri(boss,previous[i],previous[(i+1)%n]);
  for(let j=0;j<2;j++){
    const r=.21+j*.087,count=12+j*4;
    for(let i=0;i<count;i++){
      const a=TAU*(i+j*.5)/count;
      const s=Math.sin(a),c=Math.cos(a);
      const left=m.vertex((r-.032)*s,.601,(r-.032)*c,.42);
      const top=m.vertex(r*s+.031*c,.637,r*c-.031*s,.86);
      const right=m.vertex((r+.032)*s,.617,(r+.032)*c,.541);
      const bottom=m.vertex(r*s-.031*c,.638,r*c+.031*s,.712);
      const centre=m.vertex(r*s,.973,r*c,.994);
      m.tri(left,centre,top);
      m.tri(top,centre,right);
      m.tri(right,centre,bottom);
      m.tri(bottom,centre,left);
    }
  }
  for(const s of [-1,1]){
    m.ribbon([.37*s,.73,-.032],[.37*s,.73,.032],.067,.079);
    m.ribbon([.391*s,.74,-.034],[.391*s,.74,.032],.011,.86);
  }
  return m.finish();
}

function tactile(){
  const m=new SurfaceMesh();
  for(let i=0;i<8;i++)for(let j=0;j<3;j++){
    const x=(j-1)*.142,z=(i-3.5)*.141;
    const ring:number[]=[];
    for(let k=0;k<8;k++)ring.push(m.vertex(x+.041*Math.sin(k*TAU/8),0,z+.041*Math.cos(k*TAU/8),.64));
    const centre=m.vertex(x,1,z,1.09);
    for(let k=0;k<8;k++)m.tri(centre,ring[k],ring[(k+1)%8]);
  }
  return m.finish();
}

function fallenLeaves(){
  const m=new SurfaceMesh();
  const colours=[0x84563d,0x806033,0x845b36,0xaea456,0x755836,0x918441];
  for(let i=0;i<11;i++){
    const cx=(m.rng()-.5)*.84,cz=(m.rng()-.5)*.79;
    const angle=m.rng()*TAU,count=4;
    const length=.074+m.rng()*.108;
    const width=length*(.479+.073*m.rng());
    const s=Math.sin(angle),c=Math.cos(angle);
    const colour=colours[Math.floor(m.rng()*colours.length)];
    let prev:number[]=[];
    for(let j=0;j<count;j++){
      const t=j/(count-1),u=t-.5;
      const span=(.058+.94*Math.sin(Math.PI*t))*width*.5;
      const curve=.066*u*u+.0025*i;
      const row:number[]=[];
      for(let k=-1;k<=1;k++){
        const side=k*span+u*u*width*.264;
        row.push(m.vertex(cx+side*c+u*length*s,curve+.021*Math.abs(k)*m.rng(),cz-side*s+u*length*c,.68+.409*m.rng(),colour));
      }
      if(prev.length)for(let k=0;k<2;k++)m.face(prev[k],row[k],row[k+1],prev[k+1]);
      prev=row;
    }
  }
  return m.finish();
}

function crack(){
  const m=new SurfaceMesh();
  const branch=(start:XYZ,angle:number,n:number,width:number,depth:number)=>{
    let a=start;
    for(let i=0;i<n;i++){
      angle+=(m.rng()-.5)*1.13;
      const d=(.043+m.rng()*.068)*(depth===0?1:.632);
      const b:XYZ=[a[0]+Math.sin(angle)*d,m.rng()*.012,a[2]+Math.cos(angle)*d];
      const u=1-i/n;
      m.ribbon(a,b,width*u,.831+m.rng()*.31);
      if(!depth&&i>1&&i<n-2&&m.rng()<.36)branch(a,angle+(m.rng()>.5?1.31:-1.31),6,width*.597,1);
      a=b;
    }
  };
  branch([0,0,0],.218,16,.013,0);
  return m.finish();
}

function roadMark(){
  const m=new SurfaceMesh();
  const n=23;
  let prev:number[]=[];
  const width=1;
  for(let i=0;i<n;i++){
    const z=i/(n-1);
    const l=m.rng(),r=m.rng();
    const edge=width*(.488-l*l*l*.021);
    const white=.883+.147*r;
    const row=[
      m.vertex(-edge,.082*l,z,.77+.21*l),
      m.vertex(-edge+r*.018,.083,z,white),
      m.vertex(.453,.082*l,z,white-.027*r),
      m.vertex(.487-r*r*r*.021,.081*r,z,.61+.349*r)
    ];
    if(prev.length)for(let k=0;k<3;k++){
      if(k===1||m.rng()>.072)m.face(prev[k],row[k],row[k+1],prev[k+1]);
      else m.tri(prev[k],row[k],row[k+1]);
    }
    prev=row;
  }
  return m.finish();
}

export function streetSculpt(name:string):BufferGeometry|undefined{
  switch(name){
    case 'kerb':return kerb();
    case 'cornerStone':return radiusKerb();
    case 'weatheredPaver':return kerb(true);
    case 'gully':return firstFlush();
    case 'castCover':return sewerCover();
    case 'tactile':return tactile();
    case 'leafLitter':return fallenLeaves();
    case 'fissure':return crack();
    case 'wornPaint':return roadMark();
  }
}
