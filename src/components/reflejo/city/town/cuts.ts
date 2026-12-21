import type { BufferGeometry } from 'three';
import { SurfaceMesh } from '../street-mesh';

export type PalaceCut = 'balustrade'|'doric'|'acanthus'|'pulvinus'|'caisson'|'grille'|'louvre'|'plaque'|'colonnette'|'hemmedFlag'|'ashlar'|'stacks'|'pedestal'|'stile'|'fanJet'|'parterre'|'gardenGlass'|'deskChair';
type Course = readonly [h:number,r:number,tone:number];
type P = [number,number,number];
const tau=2*Math.PI;

function lathe(m:SurfaceMesh,outline:readonly Course[],n:number,x=0,z=0){
  let previous:number[]=[];
  for(const [h,r,t] of outline){
    const row=[];
    for(let i=0;i<n;i++){
      const a=i*tau/n;
      row.push(m.vertex(x+r*Math.sin(a),h,z+r*Math.cos(a),t));
    }
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      if(previous.length)m.face(previous[i],previous[j],row[j],row[i]);
    }
    previous=row;
  }
}

// Ashlar coping with bevelled arrises and small recesses at the bed joints.
// The profile is not perfectly square: light rolls over the curved edge.
function band(m:SurfaceMesh,y:number,w:number,d:number,curve:readonly Course[]){
  let prev:number[]=[];
  for(const [h,offset,light] of curve){
    const x=w*.5+offset,z=d*.5+offset;
    const c=Math.min(x*.22,z*.22,.037);
    const row=[[-x+c,z],[x-c,z],[x,z-c],[x,-z+c],[x-c,-z],[-x+c,-z],[-x,-z+c],[-x,z-c]]
      .map(([u,v])=>m.vertex(u,y+h,v,light));
    for(let i=0;i<8;i++){
      const j=(i+1)%8;
      if(prev.length)m.face(prev[i],prev[j],row[j],row[i]);
    }
    if(!prev.length)for(let i=2;i<8;i++)m.tri(row[0],row[i],row[i-1]);
    prev=row;
  }
  for(let i=2;i<8;i++)m.tri(prev[0],prev[i-1],prev[i]);
}
const base:Course[]=[[0,-.021,.64],[.026,0,.94],[.087,0,.92],[.121,-.023,1.05],[.144,-.028,.77]];
const capital:Course[]=[[0,-.044,.57],[.052,-.023,.83],[.071,0,.72],[.138,0,1.16],[.159,-.008,1.11]];
const baluster:Course[]=[
  [.134,.136,.79],[.271,.073,.64],
  [.421,.136,.93],[.529,.121,1],[.701,.059,.97],
  [.765,.091,1.14],[.876,.143,.74],
];
function balustrade(){
  const m=new SurfaceMesh();
  band(m,0,4,.319,base);
  band(m,.862,4,.317,capital);
  for(let n=-3;n<=3;n++)lathe(m,baluster,6,n*.496);
  return m.finish();
}

function doric(){
  const m=new SurfaceMesh();
  band(m,0,1,1,[[0,-.018,.66],[.038,0,.85],[.261,0,.96],[.276,-.023,1.08],[.296,-.043,.68]]);
  lathe(m,[
    [.292,.443,.67],[.311,.484,.75],[.397,.476,1.02],[.437,.456,1.11],
    [.457,.436,.74],[.463,.419,.89],[.482,.403,.84],[.551,.398,.76],
    [.574,.392,1.11],[.617,.436,.86],[.682,.436,1.03],[.716,.421,.78],
    [.74,.386,.76],[.793,.381,1.1],[.899,.349,.94],[.936,.339,.84],[1,.341,.97],
  ],16);
  return m.finish();
}

function acanthus(){
  const m=new SurfaceMesh();
  lathe(m,[[0,.312,.92],[.081,.317,.72],[.112,.341,1.09],[.151,.322,.71],
    [.225,.286,.52],[.441,.302,.71],[.554,.367,.89],[.675,.441,.74],[.739,.461,.99]],16);
  // Two offset ranks of leaves. Folded tips cast their own fine shadows.
  for(let n=0;n<16;n++){
    const a=tau*n/16,s=Math.sin(a),c=Math.cos(a);
    const folded=n%2===0;
    let prev:number[]=[];
    const drape=folded?
      [[.146,.322,.048],[.272,.387,.096],[.357,.441,.114],[.391,.471,.075],[.35,.499,.013]]:
      [[.176,.315,.094],[.441,.356,.139],[.56,.439,.101],[.584,.491,.084],[.531,.52,.021]];
    for(const [h,r,w] of drape){
      const row=[];
      for(let j=-1;j<=1;j++){
        const d=r+(j===0?.025:0),x=j*w;
        row.push(m.vertex(s*d+c*x,h,c*d-s*x,j===0?1.09:.78));
      }
      if(prev.length)for(const j of [0,1])m.face(prev[j],prev[j+1],row[j+1],row[j]);
      prev=row;
    }
  }
  band(m,.703,1,1,[[0,-.088,.68],[.043,-.063,.78],[.091,-.021,.91],[.143,0,1.03],
    [.192,-.043,.75],[.211,-.014,.68],[.273,0,1.11],[.297,-.013,.92]]);
  return m.finish();
}

function pulvinus(){
  const m=new SurfaceMesh();
  let prev:number[]=[];
  for(let k=0;k<4;k++){
    const t=k/3,y=t*.999;
    const r=.49-.026*t+.013*Math.sin(t*Math.PI);
    const row:number[]=[];
    for(let i=0;i<36;i++){
      const a=i*tau/36,d=r-(i%2?.029:0);
      row.push(m.angular(d,y,a,.947+(i%2?-.162:.039)));
    }
    if(k) for(let j=0;j<36;j++){
      const b=(j+1)%36;
      m.face(prev[j],prev[b],row[b],row[j]);
    }
    prev=row;
  }
  return m.finish();
}

function coffer(){
  const m=new SurfaceMesh();
  // Four stepped perimeter fascias, with the highest point in the centre.
  let previous:P[]=[];
  for(const [z,y,l] of [[.5,.1,.79],[.491,.058,.88],[.481,.045,1.04],[.457,.045,1.11],
    [.447,.063,.61],[.441,.064,.79],[.439,.042,.86],[.423,.04,1.08],[.391,.13,.84],[.361,.137,.74]]){
    const row:P[]=[[-z,y,z],[z,y,z],[z,y,-z],[-z,y,-z]];
    if(previous.length)for(let i=0;i<4;i++){
      const j=(i+1)%4;
      m.flat([previous[j],previous[i],row[i],row[j]],l);
    }
    previous=row;
  }
  m.flat(previous.reverse(),1);
  return m.finish();
}

export function marble(shape:string):BufferGeometry|undefined{
  switch(shape){
    case 'balustrade': return balustrade();
    case 'doric': return doric();
    case 'acanthus': return acanthus();
    case 'pulvinus': return pulvinus();
    case 'caisson': return coffer();
    case 'grille': return grille();
    case 'louvre': return louvre();
    case 'plaque': return plaque();
    case 'colonnette': return colonnette();
    case 'ashlar': return ashlar();
    case 'stacks': return records();
    case 'pedestal': return writingDesk();
    case 'stile': return balusterRod();
    case 'fanJet': return jet();
    case 'parterre': return parterre();
    case 'gardenGlass': return conservatory();
    case 'deskChair': return deskChair();
    case 'hemmedFlag': return hemmedFlag();
  }
}

// Square edges for window extrusions and inset glass slips. Adjacent faces
// do not share normals; the shadow comes from the actual depth of the bead.
function bar(m:SurfaceMesh,x:number,y:number,z:number,w:number,h:number,d:number,tone:number){
  const u=x-w*.5,v=x+w*.5,b=y-h*.5,t=y+h*.5,l=z-d*.5,r=z+d*.5;
  m.flat([[u,b,r],[v,b,r],[v,t,r],[u,t,r]],tone);
  m.flat([[u,t,l],[v,t,l],[v,b,l],[u,b,l]],tone*.82);
  m.flat([[v,b,r],[v,b,l],[v,t,l],[v,t,r]],tone*.69);
  m.flat([[u,b,l],[u,b,r],[u,t,r],[u,t,l]],tone*.81);
  m.flat([[u,t,r],[v,t,r],[v,t,l],[u,t,l]],tone*1.12);
  m.flat([[u,b,l],[v,b,l],[v,b,r],[u,b,r]],tone*.68);
}

function grille(){
  const m=new SurfaceMesh();
  for(const s of [-1,1]){
    bar(m,1.35*s,0,0,.094,3.55,.181,1.15);
    bar(m,.684*s,0,0,.042,3.5,.117,.92);
    bar(m,0,s*1.719,0,2.638,.121,.156,.921);
    bar(m,.033*s,0,0,.065,3.489,.154,.862);
  }
  for(const [y,h] of [[-.61,.036],[.424,.049],[.911,.109],[1.317,.036]])
    bar(m,0,y,.003,2.668,h,h>.08?.182:.113,1.02);
  for(const s of [-1,1])bar(m,.071*s,-.451,.102,.049,.297,.087,1.398);
  return m.finish();
}

function louvre(){
  const m=new SurfaceMesh();
  for(const s of [-1,1]){
    bar(m,.473*s,0,0,.095,3,.145,1.14);
    bar(m,0,1.448*s,0,.918,.097,.128,.967);
  }
  for(let i=0;i<24;i++){
    const y=(i-11.5)*.117;
    m.flat([[-.452,y-.056,.075],[.452,y-.056,.075],[.452,y+.066,-.037],[-.452,y+.066,-.037]],.95+.133*m.rng());
    m.flat([[-.452,y-.071,.062],[.452,y-.071,.062],[.452,y-.056,.075],[-.452,y-.056,.075]],.437);
    m.flat([[-.452,y+.051,-.047],[.452,y+.051,-.047],[.452,y-.071,.062],[-.452,y-.071,.062]],.622);
  }
  bar(m,0,0,.027,.875,.111,.147,1.012);
  return m.finish();
}

function plaque(){
  const m=new SurfaceMesh();
  // A field with re-entrant quadrants instead of a stamped rectangular slab.
  let previous:number[]=[];
  for(const [z,d,l] of [[-.129,0,.72],[.022,0,.849],[.041,.051,1.066],
    [.031,.116,.923],[.087,.133,.871],[.106,.151,1.131],[.093,.204,.952],[.052,.247,.698]]){
    const row:number[]=[];
    for(let i=0;i<4;i++){
      const sx=(i===0||i===3)?1:-1,sy=i<2?1:-1;
      for(let j=0;j<=2;j++){
        const a=(i%2===0?j:2-j)*Math.PI/4;
        row.push(m.vertex(sx*(1.73-d-(.213+d*.365)*Math.sin(a)),sy*(.64-d-(.213+d*.365)*Math.cos(a)),z,l));
      }
    }
    if(previous.length)for(let i=0;i<row.length;i++){
      const j=(i+1)%row.length;
      m.face(previous[i],previous[j],row[j],row[i]);
    }
    previous=row;
  }
  const center=m.vertex(0,0,.047,.92);
  for(let i=0;i<previous.length;i++)m.tri(center,previous[i],previous[(i+1)%previous.length]);
  return m.finish();
}

function colonnette(){
  const m=new SurfaceMesh();
  band(m,0,.683,.631,[[0,-.013,.65],[.072,0,.92],[.121,0,.95],[.182,-.034,1.16]]);
  lathe(m,[[.169,.291,.77],[.224,.325,.96],[.271,.351,1.01],[.303,.351,.94],
   [.341,.293,.826],[.416,.27,.711],[.479,.245,1.068],[.642,.189,.971],[.857,.197,.84],
   [1.046,.224,.87],[1.306,.251,.821],[1.461,.261,1.12],[1.574,.248,.747],
   [1.682,.182,.825],[1.771,.14,.863],[1.824,.147,.973],[1.863,.186,1.068],
   [1.947,.138,.974],[2.074,.095,.786]],16);
  band(m,2.061,.234,.222,[[0,-.042,.7],[.069,-.033,.812],[.091,-.022,1]]);
  return m.finish();
}
function hemmedFlag(){
  const m=new SurfaceMesh();
  const edge=(x:number,y:number)=>.061*Math.sin(10.24*x+.114*y)+.034*Math.cos(21.4*x-.192*y);
  for(const s of [-1,1]){
    let prev:number[]=[];
    for(let i=0;i<5;i++){
      const row=[];
      for(let j=0;j<=16;j++){
        const x=j/16,y=i/4,z=edge(x,y)+s*.002;
        row.push(m.vertex(x,y,z,.949+.086*Math.cos(23.41*x)));
      }
      if(i)for(let j=0;j<16;j++){
        if(s===1)m.face(prev[j],prev[j+1],row[j+1],row[j]);
        else m.face(prev[j+1],prev[j],row[j],row[j+1]);
      }
      prev=row;
    }
  }
  return m.finish();
}

// A narrow bevel, rather than a furniture cushion, on the very numerous
// stone arrises. 28 triangles retain all twelve highlight-catching edges.
function ashlar(){
  const m=new SurfaceMesh();
  const cross:P[]=[[-.475,-.5,.5],[.475,-.5,.5],[.5,-.5,.475],[.5,-.5,-.475],
    [.475,-.5,-.5],[-.475,-.5,-.5],[-.5,-.5,-.475],[-.5,-.5,.475]];
  const upper=cross.map(([x,y,z])=>[x,-y,z] as P);
  for(let i=0;i<8;i++){
    const j=(i+1)%8;
    m.flat([cross[i],cross[j],upper[j],upper[i]],i%2?.92:1);
  }
  m.flat(upper,1.042);
  m.flat(cross.reverse(),.849);
  return m.finish();
}

// Instanced library strip. The thick leather spines have two brass labels,
// unevenly set-out folios and a single leaning gap at the end of each run.
function records(){
  const m=new SurfaceMesh();
  const palette=[0x3c3934,0x552d1d,0x643a2c,0x253635,0x3e382f,0x823a30,0x91887a,0x23505b];
  let x=0;
  for(let i=0;i<18;i++){
    const w=.051+.033*m.rng(),h=.291+.063*m.rng(),d=.16+.045*m.rng();
    const colour=palette[Math.floor(m.rng()*palette.length)],r=x+w;
    m.flat([[x,0,d],[r,0,d],[r,h,d],[x,h,d]],.98,colour);
    m.flat([[x,h,d],[r,h,d],[r,h,0],[x,h,0]],.791,0xdacdb2);
    m.flat([[x,0,0],[x,0,d],[x,h,d],[x,h,0]],.7,colour);
    m.flat([[r,0,d],[r,0,0],[r,h,0],[r,h,d]],.8,colour);
    for(const [at,size] of [[.092,.011],[.237,.029]]){
      const o=d+.003;
      m.flat([[x+.007,at,o],[r-.006,at,o],[r-.006,at+size,o],[x+.007,at+size,o]],.82,0xdbbc8b);
    }
    x=r+.003;
  }
  return m.finish();
}
function writingDesk(){
  const m=new SurfaceMesh();
  bar(m,0,.732,0,2.1,.084,.832,.935);
  bar(m,0,.68,0,2.049,.057,.813,.718);
  bar(m,0,.567,.263,1.869,.299,.052,.796);
  for(const s of [-1,1]){
    const x=.704*s;
    bar(m,x,.337,.009,.532,.672,.671,.914);
    bar(m,x,.061,0,.57,.122,.726,.69);
    bar(m,x,.306,.351,.444,.37,.036,1.15);
    bar(m,x,.306,.374,.39,.322,.034,.896);
    for(let i=0;i<3;i++){
      bar(m,x,.215+i*.175,-.34,.468,.153,.051,.837+.04*i);
      bar(m,x,.221+i*.175,-.377,.149,.031,.023,1.497);
    }
  }
  return m.finish();
}
function balusterRod(){
  const m=new SurfaceMesh();
  lathe(m,baluster,8);
  return m.finish();
}

// A radial curtain of water. Twelve separated streams are contained in one
// draw and rotate slowly as a single kinetic object in each garden fountain.
function jet(){
  const m=new SurfaceMesh();
  for(let i=0;i<12;i++){
    const a=i*tau/12,c=Math.cos(a),s=Math.sin(a);
    let prev:number[]=[];
    for(let j=0;j<=16;j++){
      const u=j/16,t=u*1.126;
      const r=.439+.521*u;
      const v=.021-.014*Math.sin(Math.PI*u);
      const h=1.309-.746*t*t+.004*Math.cos(i);
      const row=[];
      for(let k=0;k<5;k++){
        const theta=k*tau/5,x=v*Math.sin(theta),z=r+v*Math.cos(theta);
        row.push(m.vertex(z*s+x*c,h+.011*Math.cos(theta),z*c-x*s,.91+m.rng()*.26));
      }
      if(j)for(let k=0;k<5;k++){
        const next=(k+1)%5;
        m.face(prev[next],prev[k],row[k],row[next]);
      }
      prev=row;
    }
  }
  return m.finish();
}

function parterre(){
  const m=new SurfaceMesh();
  const n=20;
  // Eight clipped corners on a limestone planter. Straight segments between
  // chamfers are interrupted at each mortar joint by an inset bevel course.
  const path=[];
  for(let j=0;j<n;j++){
    const a=j*tau/n;
    const c=Math.cos(a),s=Math.sin(a),z=Math.sign(c)*Math.sqrt(Math.abs(c)),x=Math.sign(s)*Math.sqrt(Math.abs(s));
    path.push([x,z]);
  }
  let prev:number[]=[];
  for(const [h,r,t] of [[0,.948,.638],[.049,.975,.884],[.188,.97,.95],[.22,.977,.84],
    [.226,.996,.86],[.244,1,.965],[.291,.999,.92],[.304,.996,1.094],[.304,.886,.92],[.248,.859,.631],[.183,.86,.454]]){
    const row=path.map(([x,z])=>m.vertex(x*r,h,z*r,t));
    if(prev.length)for(let i=0;i<n;i++){
      const k=(i+1)%n;
      m.face(prev[i],prev[k],row[k],row[i]);
    }
    prev=row;
  }
  return m.finish();
}

function conservatory(){
  const m=new SurfaceMesh();
  const n=8;
  for(let i=0;i<n;i++){
    const a=i*tau/n;
    const b=(i+1)*tau/n;
    const v=(ang:number,h:number,r:number):P=>[r*Math.sin(ang),h,r*Math.cos(ang)];
    m.flat([v(a,0,1),v(b,0,1),v(b,.84,.99),v(a,.84,.99)],.836);
    m.flat([v(a,.84,.99),v(b,.84,.99),v(b,.96,.68),v(a,.96,.68)],1.02);
    m.flat([v(a,.96,.68),v(b,.96,.68),[0,1,0]],1.07);
  }
  return m.finish();
}
function deskChair(){
  const m=new SurfaceMesh();
  bar(m,0,.431,0,.536,.071,.524,.876);
  for(const s of [-1,1]){
    for(const d of [-1,1])bar(m,s*.224,.211,d*.227,.061,.422,.061,.92);
    bar(m,0,.162,s*.227,.457,.035,.035,.846);
    bar(m,s*.224,.122,0,.036,.03,.445,.749);
  }
  return m.finish();
}