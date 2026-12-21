import { Vector3, type BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type HarbourShape =
  | 'quayAshlar' | 'coping' | 'saltBloom' | 'dripTrail'
  | 'lifering' | 'athwart' | 'mooringRing' | 'ropeCoil' | 'hemp' | 'chafe' | 'steps' | 'ferrule';

type XYZ=[number,number,number];
const circle=2*Math.PI;
const V=(a:XYZ)=>new Vector3(...a);

/**
 * A set of blocks sharing one draw. The exposed face is +Z. Each elevation
 * has a different chip at the corner and a few irregular splits along the
 * arris. Damp courses become darker and greener towards the waterline.
 */
function ashlar(coping=false){
  const m=new SurfaceMesh();
  const top=coping?.19:.901;
  const length=4.701;
  const pigment=coping?0xece7df:0xefe9dc;
  const notch=(w:number)=>w*(.118+.81*m.rng());
  function block(x0:number,x1:number,y0:number,y1:number,z:number){
    const lower=y0+.009;
    const upper=y1-.009;
    const left=x0+.008,right=x1-.009;
    const hue=.768+.316*m.rng();
    const bottom=coping?hue*.676:y0>.08?hue*.66:hue*.278;
    const cap=coping?hue:y1<=.39?hue*.471:hue;
    const polygon=[
      [left+notch(.123),lower],[right-notch(.063),lower],[right,lower+notch(.048)],
      [right,upper-notch(.067)],[right-notch(.093),upper],[left+notch(.122),upper],
      [left,upper-notch(.057)],[left,lower+notch(.059)]
    ];
    const split=left+(right-left)*(.27+.47*m.rng());
    if(m.rng()>.252)polygon.splice(5,0,[split+.051,upper],[split+.012,upper-.023],
      [split-.033,upper-.011],[split-.061,upper]);
    const front:XYZ[]=[],lip:XYZ[]=[],back:XYZ[]=[];
    const midX=.5*(x0+x1),midY=.5*(y0+y1);
    for(const [x,y] of polygon){
      const offset=notch(.021);
      front.push([x+(midX-x)*.023,y+(midY-y)*.137,z+.007+offset*.55]);
      lip.push([x,y,z-offset]);
      back.push([x,y,-.005]);
    }
    const face=m.vertex(midX,midY,z+.019,hue*.837,pigment);
    const points=front.map(([x,y,d])=>{
      const fraction=(y-lower)/(upper-lower);
      const colour=!coping&&y<.19?0xb7bd9e:pigment;
      return m.vertex(x,y,d,bottom+(cap-bottom)*fraction,colour);
    });
    for(let i=0;i<points.length;i++){
      const j=(i+1)%points.length;
      const fraction=((lip[i][1]+lip[j][1])*.5-lower)/(upper-lower);
      const tone=bottom+(cap-bottom)*fraction;
      m.tri(face,points[i],points[j]);
      m.flat([front[i],lip[i],lip[j],front[j]],tone*(.624+.38*m.rng()),pigment);
      m.flat([lip[i],back[i],back[j],lip[j]],tone*(fraction>.9?.981:.564),pigment);
    }
  }
  m.flat([[0,0,0],[length,0,0],[length,top,0],[0,top,0]],.24,0xb5ab9e);
  if(coping){
    for(let i=0;i<3;i++)block(i*length/3,(i+1)*length/3,0,top,.347+notch(.024));
  }else{
    for(let i=0;i<2;i++){
      const count=i?4:5;
      for(let j=0;j<count;j++){
        const w=length/count;
        block(j*w,(j+1)*w,i*.437,i?top:.436,.102+notch(.017));
      }
    }
  }
  return m.finish();
}

/** Mineral efflorescence. Broken edges and isolated drops avoid an evenly
 * painted horizontal stripe. Kept in a separate short-range instance. */
function bloom(vertical=false){
  const m=new SurfaceMesh();
  if(vertical){
    for(let k=0;k<8;k++){
      const x=.11*k+.053*m.rng();
      const depth=.11+.71*m.rng();
      const width=.018+.044*m.rng();
      const color=k%3?0xbba691:0xe4c6a9;
      let old:number[]=[];
      for(let j=0;j<7;j++){
        const y=j/6,dx=x+.023*Math.sin(y*6.43+k);
        const w=width*(1-.83*y)*(.49+.57*m.rng());
        const row=[m.vertex(dx+w,-depth*y,.44*k,.82,color),
          m.vertex(dx-w,-depth*y,.44*k,.92,color)];
        if(old.length&&(j!==3||m.rng()>.22))m.face(old[0],old[1],row[1],row[0]);
        old=row;
      }
    }
    return m.finish();
  }
  for(let k=0;k<57;k++){
    const cx=k/57;
    const cy=.432+.143*Math.cos(cx*13.4)+.176*Math.sin(cx*17.64)+.238*(m.rng()-.5);
    const w=.002+.011*m.rng(),h=.034+.118*m.rng();
    const pigment=k%3===0?0xc2b499:0xe3dbc6;
    const radius=.056*m.rng();
    const vertices:number[]=[];
    for(let i=0;i<6;i++){
      const angle=circle*i/6;
      const r=.44+.56*m.rng();
      vertices.push(m.vertex(cx+r*w*Math.cos(angle),cy+r*h*Math.sin(angle),radius,
        .677+.34*m.rng(),pigment));
    }
    for(let i=1;i<5;i++)m.tri(vertices[0],vertices[i],vertices[i+1]);
  }
  return m.finish();
}

/** Sweep a faceted rope or forged bar along a spatial centreline. Adjacent
 * sections transport their last normal to avoid a twist at vertical tangents. */
function tube(m:SurfaceMesh,points:XYZ[],r:number,sides:number,hue:number,twist=0,rough=0){
  let previous:number[]=[];
  const normal=new Vector3(0,0,1);
  for(let i=0;i<points.length;i++){
    const p=V(points[i]),f=V(points[Math.min(points.length-1,i+1)]);
    const t=f.sub(V(points[Math.max(0,i-1)])).normalize();
    if(Math.abs(normal.dot(t))>.987)normal.set(1,0,0);
    normal.addScaledVector(t,-normal.dot(t)).normalize();
    const side=new Vector3().crossVectors(t,normal).normalize();
    const ring:number[]=[];
    for(let j=0;j<sides;j++){
      const u=circle*j/sides+i*twist;
      const radius=r*(1-rough*Number(j%3===0));
      const q=p.clone().addScaledVector(normal,radius*Math.cos(u)).addScaledVector(side,radius*Math.sin(u));
      ring.push(m.vertex(q.x,q.y,q.z,hue*(.879+.171*m.rng())*(j%3===0?1-rough*2:1)));
    }
    if(previous.length)for(let j=0;j<sides;j++){
      const k=(j+1)%sides;
      m.face(previous[j],previous[k],ring[k],ring[j]);
    }
    previous=ring;
  }
}

function mooring(){
  const m=new SurfaceMesh();
  const eye:XYZ[]=[],link:XYZ[]=[];
  for(let i=0;i<=24;i++){
    const a=circle*i/24;
    eye.push([.134*Math.cos(a),.139*Math.sin(a)-.12,.112-.049*Math.sin(a)]);
    if(i<=12)link.push([0,.058*Math.cos(a),.111*Math.sin(a)]);
  }
  tube(m,eye,.018,8,.868);
  tube(m,link,.021,8,.66);
  for(const s of [-1,1])tube(m,[[0,s*.058,.021],[0,s*.058,-.064]],.018,6,.724);
  return m.finish();
}

function coil(){
  const m=new SurfaceMesh();
  const rope:XYZ[]=[];
  for(let i=0;i<=128;i++){
    const a=circle*i/19.4,progress=i/128;
    const r=.074+.235*progress;
    const pull=i>119?(i-119)/9:0;
    rope.push([r*Math.sin(a)+.045*Math.cos(a*2.345)*progress-.369*pull,
      .027+.007*Math.cos(a*2)+.039*Math.sin(progress*Math.PI),
      r*Math.cos(a)+.013*Math.sin(a*3.188)-.111*pull]);
  }
  tube(m,rope,.0188,6,.837,.332,.116);
  return m.finish();
}

function lashing(){
  const m=new SurfaceMesh();
  const points:XYZ[]=[];
  for(let i=0;i<64;i++){
    const t=i/63;
    const a=circle*3.179*t;
    const r=.286+.019*Math.cos(a*2);
    points.push([r*Math.sin(a),.069+.191*t,r*Math.cos(a)]);
  }
  tube(m,points,.032,7,.716,.169,.133);
  return m.finish();
}

function hemp(){
  const m=new SurfaceMesh();
  const points:XYZ[]=[];
  for(let i=0;i<=18;i++)points.push([0,i/18,0]);
  tube(m,points,.041,9,.83,.472,.172);
  return m.finish();
}

function ferrule(){
  const m=new SurfaceMesh();
  const count=38;
  let previous:number[]=[];
  for(const [r,h,tone] of [[.493,0,.287],[.498,.061,.649],[.495,.102,.902],[.468,.122,.976],
    [.407,.121,.68],[.394,.096,.431]]){
    const row:number[]=[];
    for(let i=0;i<count;i++){
      const angle=circle*i/count;
      const radius=r+Math.sin(angle*5.91)*.004+.009*m.rng();
      const cut=m.rng()>.823;
      row.push(m.vertex(radius*Math.sin(angle),h-(cut?.012:.001)*m.rng(),radius*Math.cos(angle),
        tone*(.527+m.rng()*.639),cut?0x9b5736:0xf2eee3));
    }
    if(previous.length)for(let i=0;i<count;i++){
      const j=(i+1)%count;
      m.face(previous[i],previous[j],row[j],row[i]);
    }
    previous=row;
  }
  return m.finish();
}

function foothold(){
  const m=new SurfaceMesh();
  const bar:XYZ[]=[[-.206,0,0],[-.206,0,.101],[-.197,0,.127],[-.172,0,.139],
    [.172,0,.139],[.197,0,.127],[.206,0,.101],[.206,0,0]];
  tube(m,bar,.019,8,.91);
  for(let i=-5;i<=5;i++)tube(m,[[i*.021-.004,0,.139],[i*.021+.004,0,.139]],.021,6,.53);
  return m.finish();
}

function lifeRing(){
  const m=new SurfaceMesh();
  const torus:XYZ[]=[],hitch:XYZ[]=[];
  for(let i=0;i<=36;i++){
    const a=circle*i/36;
    torus.push([Math.cos(a),Math.sin(a),0]);
    const rope=1.316+.126*Math.sin(2*a)**2;
    hitch.push([Math.cos(a)*rope,Math.sin(a)*rope,.049]);
  }
  tube(m,torus,.247,12,.974);
  tube(m,hitch,.039,6,.831);
  return m.finish();
}

function ropeBridge(){
  const m=new SurfaceMesh();
  const a:XYZ[]=[];
  for(let i=0;i<=32;i++)a.push([0,-Math.sin(Math.PI*i/32),i/32]);
  tube(m,a,.026,6,.866,.438,.127);
  return m.finish();
}

export function harbourMesh(name:string):BufferGeometry|undefined{
  switch(name){
    case 'quayAshlar':return ashlar();
    case 'coping':return ashlar(true);
    case 'saltBloom':return bloom();
    case 'dripTrail':return bloom(true);
    case 'mooringRing':return mooring();
    case 'ropeCoil':return coil();
    case 'chafe':return lashing();
    case 'hemp':return hemp();
    case 'steps':return foothold();
    case 'ferrule':return ferrule();
    case 'lifering':return lifeRing();
    case 'athwart':return ropeBridge();
  }
}
