import type { BufferGeometry } from 'three';
import { SurfaceMesh } from './street-mesh';

export type Repair='ironQuoin'|'sett'|'mortarLoss'|'courseFront'|'ragstone'|'heel'|'brassRose'|'oldPaint'|'bentPipe'|'gusset';
type XYZ=[number,number,number];
const tau=2*Math.PI;

/** Flush return on a vulnerable corner. Front edge runs along +X and
 * the narrower plate folds back on -Z. Individual dents catch the light. */
function ironQuoin(){
  const m=new SurfaceMesh();
  const section=[
    [-.274,.003],[-.273,.014],[-.267,.017],[-.193,.018],[-.154,.013],
    [-.093,.014],[-.05,.021],[-.044,.027],[-.033,.032],[-.021,.034],
    [-.008,.033],[.012,.024],[.021,.015],[.029,.002],[.029,-.021],
    [.025,-.04],[.019,-.046],[.016,-.182],[.004,-.182],[0,-.013],[-.013,.002],
  ];
  let last:number[]=[];
  for(const [j,h] of [0,.013,.024,.061,.17,.284,.426,.62,.667,.683,.69,.721,.759,.771,.804].entries()){
    const bead=h<.027||h>.672&&h<.688||h>.767;
    const shelf=j<2?.83:1;
    const scale=bead?1.34:h>.723?.934:1;
    const current=section.map(([x,z],k)=>{
      const grain=m.rng(),hammer=k>5&&k<16&&j>3&&j<9;
      const dent=hammer&&grain<.112?.0034:0;
      const tarnish=grain<.173&&hammer;
      const tone=tarnish?.476:bead?1.073:.817+.206*grain;
      const hue=tarnish?0xbd7946:j<4&&grain<.4?0x9a937b:0xf8f5ed;
      return m.vertex(x<-.021?x:x*scale-dent,h,z<-.021?z:z*scale-dent,tone*shelf,hue);
    });
    if(last.length)for(let k=0;k<section.length;k++){
      const n=(k+1)%section.length;
      m.face(last[k],last[n],current[n],current[k]);
    }
    if(j===0||h>.803){
      const mid=m.vertex(-.005,h,-.005,.49);
      for(let k=0;k<section.length;k++){
        const n=(k+1)%section.length;
        m.tri(mid,current[j===0?n:k],current[j===0?k:n]);
      }
    }
    last=current;
  }
  return m.finish();
}

function ashlar(mode:'course'|'stone'|'sett'){
  const m=new SurfaceMesh();
  function course(x1:number,x2:number,y1:number,y2:number,level:number){
    const d=.071+.012*m.rng();
    const corner=()=>.034*m.rng()+.002;
    const x=(x1+x2)*.5;
    const y=(y1+y2)*.5;
    const points=[
      [x1+corner(),y1],[x-.129,y1],[x-.095,y1+corner()*.5],[x-.08,y1],[x2-corner(),y1],
      [x2,y1+corner()],[x2,y2-corner()],[x2-corner(),y2],[x+.104,y2],[x+.073,y2-corner()*.6],
      [x+.051,y2],[x-.161,y2],[x1+corner(),y2],[x1,y2-corner()],[x1,y1+corner()]
    ];
    const dry=mode==='sett'?.77+.29*m.rng():.873+.149*m.rng();
    const face=m.vertex(x,y,d+.001,dry);
    const edge:number[]=[],arrises:XYZ[]=[],lip:XYZ[]=[],back:XYZ[]=[];
    for(const [a,b] of points){
      const u=a+(x-a)*(.027+.024*m.rng());
      const v=b+(y-b)*(.037+.067*m.rng());
      const height=(b-y1)/(y2-y1);
      const wet=level===0?.728+.228*height:.829+.181*height;
      const tone=wet*dry;
      const colour=height<.1&&m.rng()<.333?0xc0ba9f:0xf4f3ef;
      const w=d-.0031*m.rng();
      edge.push(m.vertex(u,v,w,tone,colour));
      arrises.push([u,v,w]); lip.push([a,b,d-.007-.008*m.rng()]); back.push([a,b,-.003]);
    }
    for(let i=0;i<points.length;i++){
      const n=(i+1)%points.length;
      const shade=(.558+.346*m.rng())*dry;
      m.tri(face,edge[i],edge[n]);
      m.flat([arrises[i],lip[i],lip[n],arrises[n]],shade,shade<.662?0xd4ceb8:0xe7ded2);
      m.flat([lip[i],back[i],back[n],lip[n]],shade*.83);
    }
    m.flat([[x1,y1,-.002],[x2,y1,-.002],[x2,y2,-.002],[x1,y2,-.002]],.44);
  }
  if(mode==='course'){
    const edges=[[0,.637,1.392,2.214,2.764],[0,.406,1.104,1.921,2.764]];
    for(let j=0;j<2;j++)for(let i=1;i<edges[j].length;i++){
      course(edges[j][i-1]+.005,edges[j][i]-.007,.235*j,.235*(j+1)-.009,j);
    }
  }else if(mode==='stone')course(0,.72,0,.51,1);
  else course(0,.93,0,.378,0);
  return m.finish();
}

/** Offset patches stay just above the wall surface. No transparent material,
 * extra texture or depth-write pass. Small flecks have their own broken lip. */
function scars(paint=false){
  const m=new SurfaceMesh();
  const tints=paint?[0xf8efc5,0xa8937d,0xc0ac89]:[0xad8a65,0xddcfb4,0xc6b399];
  const n=paint?31:27;
  for(let i=0;i<n;i++){
    const main=i<6;
    const hx=paint?i/n:m.rng(),hy=.19+.457*(1-hx)+.149*Math.sin(hx*3.473)+.221*m.rng();
    const u=(.026+m.rng()*.067)*(main?1:.36);
    const v=(.081+m.rng()*.137)*(main?1:.33);
    const z=m.rng();
    const tone=.827+m.rng()*.233;
    const mid=m.vertex(hx,hy,z+.018,tone,tints[i%3]);
    const edge:number[]=[];
    const count=main?11:5;
    for(let k=0;k<count;k++){
      const a=k*tau/count,r=.69+.39*m.rng();
      const x=hx+r*Math.cos(a)*u,y=hy+r*Math.sin(a)*v;
      edge.push(m.vertex(x,y,z,tone+.21,m.rng()>.58?tints[(i+1)%3]:0xf7eed4));
    }
    for(let k=0;k<count;k++)m.tri(mid,edge[k],edge[(k+1)%count]);
  }
  return m.finish();
}

function elbow(){
  const m=new SurfaceMesh();
  const path=[
    [-.011,.287,0,.063],[-.011,.253,0,.063],[-.011,.249,0,.072],[-.011,.22,0,.074],[-.011,.217,0,.066],
    [-.011,.16,0,.064],[-.011,.119,.006,.064],[-.011,.083,.025,.065],[-.011,.056,.052,.065],
    [-.011,.038,.091,.068],[-.011,.033,.142,.069],[-.011,.032,.151,.078],[-.011,.031,.176,.079],
    [-.011,.03,.184,.073],[-.011,.03,.182,.056],[-.011,.03,.157,.052],[-.011,.033,.144,.041]
  ];
  let last:number[]=[];
  for(let i=0;i<path.length;i++){
    const [x,y,z,r]=path[i];
    const a=path[Math.max(0,i===15||i===16?10:i-1)];
    const b=path[Math.min(13,i+1)];
    const theta=Math.atan2(b[2]-a[2],a[1]-b[1]);
    const u=Math.sin(theta),v=Math.cos(theta);
    const edge:number[]=[];
    const size=20;
    for(let j=0;j<size;j++){
      const angle=tau*j/size;
      const dy=Math.sin(angle)*r;
      const finish=i>13?.08:i>11?1.066:i>8?.829:.963;
      const tone=m.rng();
      edge.push(m.vertex(x+Math.cos(angle)*r,y+dy*u,z+dy*v,
        finish*(.864+.153*tone),i>8&&tone<.193?0x977154:0xf0f0ef));
    }
    if(i>0)for(let k=0;k<size;k++){
      const n=(k+1)%size;
      m.face(last[k],last[n],edge[n],edge[k]);
    }
    if(i===path.length-1){
      const center=m.vertex(x,y,z,.022);
      for(let j=0;j<size;j++)m.tri(center,edge[j],edge[(j+1)%size]);
    }
    last=edge;
  }
  return m.finish();
}

function rose(){
  const m=new SurfaceMesh();
  const rings=[
    [.006,.146,.271],[.09,.149,.48],[.124,.142,.763],[.143,.102,.456],[.152,.096,.261],
    [.186,.116,.843],[.209,.098,.916],[.234,.063,.382],[.309,.065,.982],[.371,.077,1.012],
    [.387,.052,.553],[.413,.052,.491],[.423,.089,.873],[.461,.089,.964],[.489,.049,.716],[.5,.008,.412]
  ];
  let last:number[]=[];
  for(const [j,[r,z,tone]] of rings.entries()){
    const current:number[]=[];
    for(let i=0;i<32;i++){
      const a=i*tau/32;
      const fluted=j===8||j===9;
      const cut=fluted&&i%4===0;
      const high=fluted&&i%4===2;
      current.push(m.vertex(Math.cos(a)*r,Math.sin(a)*r,z+(high?.041:cut?-.013:0),
        tone*(cut?.414:.912+.197*m.rng()),j%5===1?0xf9d89e:0xf8f8ef));
    }
    if(last.length)for(let i=0;i<32;i++){
      const n=(i+1)%32;
      m.face(last[i],current[i],current[n],last[n]);
    }
    last=current;
  }
  return m.finish();
}

function wheelGuard(){
  const m=new SurfaceMesh();
  const outline=[
    [0,.001],[0,.44],[.049,.493],[.157,.506],[.211,.488],[.237,.463],
    [.276,.469],[.307,.415],[.42,.393],[.587,.317],[.746,.226],
    [.779,.214],[.788,.229],[.811,.227],[.83,.214],[.879,.192],
    [.918,.199],[.952,.23],[1,.265]
  ];
  let last:number[]=[];
  for(let j=0;j<outline.length;j++){
    const [h,r]=outline[j];
    const band=j===11||j===13||j===5;
    const ring:number[]=[];
    for(let i=0;i<=18;i++){
      const a=tau*i/36;
      const ridges=j>3&&j<13&&i%4===2;
      const facing=.129*Math.sin(a);
      const ellipse=r*.763+(ridges?.019:0);
      const x=Math.cos(a)*ellipse,z=Math.sin(a)*ellipse*1.221;
      const fx=1+.09*Math.sin(i*2.347+h*.744);
      const damage=m.rng()<.066&&h<.369;
      const iron=band?.619:damage?.428:.73+m.rng()*.187;
      const tone=(iron+facing)*fx;
      ring.push(m.vertex(x,h,z,tone,damage?0xca9565:band?0xb6aea7:0xf0f1eb));
    }
    if(last.length)for(let i=1;i<ring.length;i++)m.face(last[i-1],ring[i-1],ring[i],last[i]);
    last=ring;
  }
  return m.finish();
}

function gusset(){
  const m=new SurfaceMesh();
  const face:XYZ[]=[
    [-.038,0,0],[.504,0,0],[.509,.031,0],[.447,.127,0],[.109,.472,0],
    [.038,.519,0],[-.038,.521,0]
  ];
  for(const s of [-1,1]){
    const outline:XYZ[]=face.map(([x,y])=>[x,y,s*.042]);
    m.flat(s>0?outline:outline.reverse(),s>0?.853:.702);
    if(s<0)continue;
    for(let j=0;j<outline.length;j++){
      const [x,y,z]=outline[j],[a,b]=outline[(j+1)%outline.length];
      m.flat([[x,y,z],[x,y,-z],[a,b,-z],[a,b,z]],j>2?.992:.638);
    }
  }
  return m.finish();
}

export function repair(name:string):BufferGeometry|undefined{
  switch(name){
    case 'ironQuoin':return ironQuoin();
    case 'courseFront':return ashlar('course');
    case 'ragstone':return ashlar('stone');
    case 'sett':return ashlar('sett');
    case 'mortarLoss':return scars();
    case 'oldPaint':return scars(true);
    case 'bentPipe':return elbow();
    case 'brassRose':return rose();
    case 'heel':return wheelGuard();
    case 'gusset':return gusset();
  }
}
