import type { BufferGeometry } from 'three';
import { wetTop } from './alto-strand';
import { SurfaceMesh } from './street-mesh';

export type AltoShape='outerRing'|'terraDrum'|'barrelTile'|'scallop'
 |'copperDome'|'brickInlay'|'vaultRib'|'shutterDoor'|'leadPane'|'clayCrown'|'saltSlab'|'bandShell'|'twinScroll'|'castLedge'|'sandBank'|'sunshade'|'albero'|'beachRail'|'shingle';

const tau=2*Math.PI;
type Point=[number,number,number];

/** Each profile is shared by all instances. Separate rings at sharp changes
 * keep a clean cornice behind the rounded arris. */
function radial(rows:readonly (readonly [number,number,number])[],count:number,facets=0){
  const m=new SurfaceMesh();
  for(let j=0;j<rows.length;j++){
    const [y,r,shade]=rows[j];
    for(let i=0;i<count;i++){
      const radius=facets&&i%facets===1?r*.982:r;
      m.angular(radius,y,(i/count)*tau,shade*(.958+.051*m.rng()));
      if(!j)continue;
      const a=count*(j-1)+i,b=count*(j-1)+(i+1)%count;
      m.face(a,b,b+count,a+count);
    }
  }
  return m.finish();
}

function rhythm(crenellate=false){
  const m=new SurfaceMesh();
  const n=crenellate?32:48;
  for(let i=0;i<n;i++){
    const a=tau*(i-.47)/n,b=tau*(i+.47)/n;
    const h=crenellate?(i%2?.54:1.):1.;
    const tone=.841+.219*m.rng();
    // Independently shaded recessed mortar and a very small cantilever.
    const bottom=m.angular(.91,0,a,.54);
    m.angular(.91,0,b,.48);
    m.angular(.989,.24*h,b,tone*.73);
    m.angular(.989,.24*h,a,tone*.81);
    m.angular(1,.95*h,b,tone);
    m.angular(1,.95*h,a,tone);
    m.angular(.986,h,b,1.08);
    m.angular(.986,h,a,1.08);
    m.angular(.87,h,b,tone*.81);
    m.angular(.87,h,a,tone*.81);
    const p=bottom;
    m.face(p,p+1,p+2,p+3);
    m.face(p+3,p+2,p+4,p+5);
    m.face(p+5,p+4,p+6,p+7);
    m.face(p+7,p+6,p+8,p+9);
    m.face(p+9,p+8,p+1,p);
    m.face(p,p+3,p+5,p+9);
    m.face(p+1,p+8,p+4,p+2);
  }
  return m.finish();
}

function arabesque(){
  const m=new SurfaceMesh();
  const point=(x:number,y:number,d:number):Point=>[x,y,d];
  for(let i=0;i<6;i++) {
    const x=(i+.5)/6;
    const w=1/12;
    const block=(k:number,r:number,shade:number)=>{
      const a=point(x-r*w,.5,k),b=point(x, .5-r*.5,k);
      const c=point(x+r*w,.5,k),d=point(x,.5+r*.5,k);
      m.flat([a,b,c,d],shade);
    };
    block(.01,1,.46); block(.02,.91,.98); block(.03,.69,.32);
    block(.047,.55,.72); block(.065,.41,1.21);
    for(const s of [-1,1]){
      const x0=x+s*w*.12, x1=x+s*w;
      const y=s===-1?.912:.088;
      m.flat([point(x0,y,.031),point(x1,y,.031),point(x1,.5,.031)],.77);
    }
  }
  // The field hidden behind the glazed diamonds.
  m.flat([[0,0,0],[1,0,0],[1,1,0],[0,1,0]],.54);
  return m.finish();
}

/** Curved Mediterranean over-and-under roof tiles. Taper and the rounded
 * nose of each course cast real shadows along the sloped walkable panels. */
function channels(){
  const m=new SurfaceMesh();
  const n=9,segments=5;
  for(let i=0;i<n;i++){
    const shade=.79+.3*m.rng();
    const start=m.vertex(i,0,0,shade*.34);
    m.vertex(i+1,0,0,shade*.34);
    m.vertex(i+1,0,1,shade*.64);
    m.vertex(i,0,1,shade*.64);
    m.face(start,start+3,start+2,start+1);
    for(let j=0;j<=segments;j++){
      const t=Math.PI*j/segments;
      const h=Math.sin(t);
      const x=Math.cos(t);
      const k=m.vertex(i+.5-.4*x,.1+.9*h,0,shade);
      m.vertex(i+.5-.47*x,.01+.9*h,1,shade*.86);
      if(j)m.face(k-2,k-1,k+1,k);
      if(j>1)m.tri(k-1,k+1,k-2*j+1);
    }
  }
  return m.finish();
}

/** Narrow steel arch with folded ribs in its two flanges. */
function arch(){
  const m=new SurfaceMesh();
  const n=27;
  for(let i=0;i<=n;i++){
    const a=Math.PI*i/n;
    const x=Math.cos(a),y=Math.sin(a);
    const k=m.vertex(x,y,-.021,.76);
    m.vertex(x,y,.021,1.);
    m.vertex(x*.97,y*.93,.021,.72);
    m.vertex(x*.97,y*.93,-.021,.612);
    if(i)for(let j=0;j<4;j++)m.face(k+j-4,k+j,k+(j+1)%4,k+(j+1)%4-4);
  }
  return m.finish();
}

function slats(shutter=false){
  const m=new SurfaceMesh();
  const n=shutter?12:5;
  for(let i=0;i<n;i++){
    const y=i/n,top=(i+.932)/n;
    const x=shutter?.06:.018;
    const t=.79+.22*m.rng();
    if(shutter) {
      m.flat([[x,y,.02],[1-x,y,.02],[1-x,top,0],[x,top,0]],t);
      m.flat([[x,y,.02],[x,y,0],[1-x,y,0],[1-x,y,.02]],t*.48);
    }else{
      const k=i===0?0:i%2?.08:.04;
      for(let j=0;j<5;j++){
        const w=.193,z=.004+k*.05;
        const a=j*.2;
        const c=j===2&&i===2?0xa9d6c6:i===0||i===4?0xdbb075:0xe1e7de;
        m.flat([[a,y,z],[a+w,y,z],[a+w,top,z],[a,top,z]],t,c);
      }
    }
  }
  m.flat([[0,0,-.015],[1,0,-.015],[1,1,-.015],[0,1,-.015]],shutter?.43:.22);
  return m.finish();
}

/** A chipped, stepped limestone plate. Real edges around the silhouette,
 * softly faceted side, one slight depression from rain on the cap. */
function slab(){
  const m=new SurfaceMesh();
  const boundary=[
    [-.456,-.5],[-.50,-.448],[-.5,-.211],[-.479,-.131],[-.5,-.097],[-.5,.451],[-.457,.494],
    [.13,.492],[.475,.5],[.498,.454],[.49,-.466],[.451,-.486],
  ];
  const n=boundary.length;
  const top=m.vertex(.01,.5,.064,.961);
  const bottom=m.vertex(.0,-.5,.0,.61);
  for(const [x,z] of boundary){
    const t=.812+.205*m.rng();
    m.vertex(x*.974,.5,z*.974,t);
    m.vertex(x,.381+.063*m.rng(),z,t*.96);
    m.vertex(x*.992,-.5,z*.992,.524);
  }
  for(let i=0;i<n;i++){
    const a=2+i*3,b=2+(i+1)%n*3;
    m.tri(top,a,b);
    m.face(a,a+1,b+1,b);
    m.face(a+1,a+2,b+2,b+1);
    m.tri(bottom,b+2,a+2);
  }
  return m.finish();
}

/** Fluted sounding board: elliptical polar ribs fold back toward a recessed
 * centre. The roof and its pearl underside remain visible in flight. */
function shell(){
  const m=new SurfaceMesh();
  const ribs=11,n=4*ribs;
  const edge=(a:number,h:number,t:number,flute:number,shade:number)=>{
    const x=Math.cos(a),y=Math.sin(a);
    const reach=1-.78*t;
    const r=(h+flute)*reach;
    return m.vertex(x*r,y*r,-t*.65+.113*flute+t*t*.27,shade);
  };
  for(let i=0;i<=n;i++){
    const a=i*Math.PI/n;
    const u=i%4;
    const fl=[.019,-.012,-.027,-.012][u];
    const q=.999+.06*Math.cos(a*11);
    const k=edge(a,1,1,fl,q*.51);
    // Outer copper cladding follows each convex flute.
    edge(a,1,.617,fl,q*.72);edge(a,1,.223,fl,q*.99);edge(a,1,0,fl,1.02);
    edge(a,.967,0,fl,.957);edge(a,.968,.22,fl,.926);
    edge(a,.962,.64,fl,.943);edge(a,.961,1,fl,.535);
    if(i===n)continue;
    for(let j=0;j<7;j++){
      const b=k+j;
      m.face(b,b+8,b+9,b+1);
    }
  }
  return m.finish();
}

function scroll(){
  const m=new SurfaceMesh();
  for(const s of [-1,1]){
    for(let i=0;i<=13;i++){
      const a=i*6.817/13, r=.37*(1-.83*i/13);
      const x=s*(.17+Math.sin(a)*r),y=Math.cos(a)*r;
      const dx=s*.023*Math.sin(a),dy=.023*Math.cos(a);
      const k=m.vertex(x-dx,y-dy,-.03,.47);
      m.vertex(x+dx,y+dy,-.03,.68);
      m.vertex(x+dx,y+dy,.03,.87);
      m.vertex(x-dx,y-dy,.03,.94);
      if(i)for(let j=0;j<4;j++)m.face(k+j-4,k+j,k+(j+1)%4,k+(j+1)%4-4);
    }
  }
  return m.finish();
}

/** Low draw cost substitutes for small mouldings. */
function castLedge(){
  const m=new SurfaceMesh();
  const sections=[[-.5,-.4,.51],[-.36,-.5,.63],[.14,-.477,.85],[.265,-.354,.74],
    [.346,-.477,1.03],[.5,-.472,1.07],[.5,.472,1.],[.346,.477,1.01],[.265,.354,.819],
    [.14,.477,.913],[-.36,.5,.75],[-.5,.401,.48]];
  const n=sections.length;
  for(const [y,z,t] of sections){
    const w=.48+Math.abs(z)*.04;
    m.vertex(-w,y,z,t);m.vertex(w,y,z,t);
  }
  for(let i=0;i<n;i++){
    const a=i*2,b=(i+1)%n*2;
    m.face(a,b,b+1,a+1);
    if(i>0&&i<n-1){
      m.tri(0,b,a);m.tri(1,a+1,b+1);
    }
  }
  return m.finish();
}

/** An irregular layer of dry, damp and submerged sand. The visible bank
 * shares the swim transition and perturbs only the wet margin. */
function sand(){
  const m=new SurfaceMesh();
  const segments=68,rings=30;
  for(let i=0;i<=rings;i++){
    const t=i*Math.PI*.5/rings;
    const rx=Math.sin(t),height=Math.cos(t);
    for(let j=0;j<segments;j++){
      const a=j*tau/segments;
      const x=rx*Math.sin(a),z=rx*Math.cos(a);
      const damp=height+.023*Math.sin(13*a)+.02*Math.sin(31*a);
      const tone=damp<.41?0x998672:damp<.58?0xb4a68c:damp<.737?0xddccab:0xf9edd6;
      const grit=.858+.187*m.rng()+.081*Math.cos(23*x+8*z);
      m.vertex(x,height+.008*m.rng()*Math.sin(2*t)+wetTop(a,rx)*(Math.sin(2*t)**.63),z,grit,tone);
      if(!i)continue;
      const k=(i-1)*segments+j,l=(i-1)*segments+(j+1)%segments;
      m.face(k,k+segments,l+segments,l);
    }
  }
  return m.finish();
}

function parasol(striped:boolean){
  const m=new SurfaceMesh();
  const panels=16;
  const n=3;
  for(let i=0;i<panels;i++){
    const color=i%2===0&&striped?0xffead3:undefined;
    for(let j=0;j<=n;j++){
      const theta=tau*(i+j/n)/panels;
      const bell=Math.sin(j*Math.PI/n);
      const x=Math.sin(theta),z=Math.cos(theta);
      const field=1.-.025*bell;
      const k=m.vertex(0,1.036,0,1.03,color);
      m.vertex(x*.461,.785-.056*bell,z*.461,.94,color);
      m.vertex(x*.818,.44-.061*bell,z*.818,.987,color);
      m.vertex(x*field,.239-.027*bell,z*field,.892,color);
      m.vertex(x*field,.139-.132*bell,z*field,.732,color);
      m.vertex(0,1.032,0,.873,color);
      m.vertex(x*.461,.781-.056*bell,z*.461,.691,color);
      m.vertex(x*.818,.436-.061*bell,z*.818,.657,color);
      m.vertex(x*field,.235-.027*bell,z*field,.571,color);
      m.vertex(x*field,.139-.132*bell,z*field,.701,color);
      if(j)for(let k0=0;k0<4;k0++){
        const a=k+k0;
        m.face(a-10,a-9,a+1,a);
        m.face(a+5,a+6,a-4,a-5);
      }
    }
  }
  return m.finish();
}

function planks(){
  const m=new SurfaceMesh();
  const n=8;
  for(let i=0;i<n;i++){
    const w=1/n;
    const x=i*w,x1=x+.982*w;
    const top=.8+.24*m.rng();
    m.flat([[x,1,0],[x,1,1],[x1,1,1],[x1,1,0]],top);
    m.flat([[x,.06,0],[x,1,0],[x1,1,0],[x1,.06,0]],.62);
    m.flat([[x,.06,1],[x1,.06,1],[x1,1,1],[x,1,1]],.46);
    m.flat([[x,.06,0],[x,.06,1],[x,1,1],[x,1,0]],.371);
    m.flat([[x1,.06,0],[x1,1,0],[x1,1,1],[x1,.06,1]],.418);
  }
  m.flat([[0,0,0],[1,0,0],[1,0,1],[0,0,1]],.346);
  return m.finish();
}

function shingle(){
  const m=new SurfaceMesh();
  for(let i=0;i<32;i++){
    const x=m.rng(),z=m.rng();
    const h=.08+.51*m.rng();
    const w=.018+.022*m.rng();
    const col=[0xf1dfd0,0xb49675,0x765741,0x766f61,0xf7edd6][i%5];
    const c=m.vertex(x,h,z,1.08,col);
    for(let j=0;j<5;j++){
      const a=j*tau/5;
      const k=m.vertex(x+w*Math.sin(a)*.5,.04,z+w*Math.cos(a),.483+.34*m.rng(),col);
      if(j)m.tri(c,k-1,k);
      if(j===4)m.tri(c,k,c+1);
    }
  }
  return m.finish();
}

export function altoMesh(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'outerRing':return radial([
      [0,.935,.54],[.16,.975,.74],[.22,.998,.9],[.28,1,.95],[.34,.986,.88],[.37,.978,.58],
      [.43,.968,.74],[.77,.969,.92],[.82,1,.95],[.94,1,1.04],[1,.989,1.03],[1,.88,.85],[0,.88,.47],[0,.935,.54],
    ],36);
    case 'terraDrum':return radial([
      [0,.86,.54],[.014,.91,.72],[.099,.97,.88],[.143,1,.98],[.189,.972,.82],
      [.72,.93,1.],[.86,.94,.89],[.904,.962,1.],[.94,.97,.93],[1,.97,.71],
    ],48,3);
    case 'clayCrown':return rhythm(true);
    case 'scallop':return rhythm(false);
    case 'copperDome':return radial([
      [.0,1,.51],[.031,1,.87],[.051,.99,.96],[.157,.973,.89],[.291,.944,.92],
      [.436,.883,.95],[.558,.81,.97],[.698,.684,1.04],[.82,.548,.94],[.938,.34,.97],
      [.985,.201,.93],[1,.006,1.],
    ],48,3);
    case 'brickInlay':return arabesque();
    case 'barrelTile':return channels();
    case 'vaultRib':return arch();
    case 'saltSlab':return slab();
    case 'bandShell':return shell();
    case 'twinScroll':return scroll();
    case 'castLedge':return castLedge();
    case 'sandBank':return sand();
    case 'sunshade':return parasol(false);
    case 'albero':return parasol(true);
    case 'beachRail':return planks();
    case 'shingle':return shingle();
    case 'shutterDoor':return slats(true);
    case 'leadPane':return slats();
  }
}
