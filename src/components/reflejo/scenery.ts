import { CatmullRomCurve3, Vector3, type BufferGeometry } from 'three';
import {SurfaceMesh} from './city/street-mesh';

export type Artifact = 'urn'|'urnPot'|'amphora'|'velvetSeat'|'carRoof'|'carApron'|'destination'|'railRim'|'carNose'|'trainLamp'|'dial'|'subwayBench';

const tau=2*Math.PI;
type Point=[number,number,number];
type Profile=[radius:number,y:number,brightness:number,pigment?:number];
const brass=0xe6bc72, umber=0x9d703b, milk=0xf5ebcf, indigo=0x294e6f;

function band(m:SurfaceMesh,prev:number[],row:number[]){
 for(let i=0;i<row.length;i++){
  const j=(i+1)%row.length;
  m.face(prev[i],prev[j],row[j],row[i]);
 }
}

// Parallel transport keeps a swept handle round through both bends, without
// a discontinuity at its top or a dark seam down its centre.
function curve(m:SurfaceMesh,points:Point[],width:number,tint:number,sides=8,steps=12){
 const path=new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(x,y,z)));
 const frames=path.computeFrenetFrames(steps,false);
 const t=new Vector3(),p=new Vector3();
 let prev:number[]=[];
 for(let j=0;j<=steps;j++){
  const k=j/steps;
  path.getPointAt(k,t);
  const r=width*(1+.24*Math.abs(2*k-1)**5);
  const row=[];
  for(let i=0;i<sides;i++){
   const a=tau*i/sides;
   p.copy(t).addScaledVector(frames.normals[j],r*Math.cos(a)).addScaledVector(frames.binormals[j],r*Math.sin(a));
   row.push(m.vertex(p.x,p.y,p.z,.98+.11*Math.cos(a),tint));
  }
  if(j)band(m,prev,row);
  prev=row;
 }
}

function turn(m:SurfaceMesh,rings:Profile[],sides=40,fluting?: (height:number,theta:number)=>number){
 let prev:number[]=[];
 for(const [r,y,level,pigment] of rings){
  const row=[];
  for(let i=0;i<sides;i++){
   const a=i*tau/sides;
   const dr=fluting?.(y,a)??0;
   const tone=level*(.978+.032*m.rng()+Math.min(.11,dr*6));
   row.push(m.vertex((r+dr)*Math.sin(a),y,(r+dr)*Math.cos(a),tone,pigment));
  }
  if(prev.length)band(m,prev,row);
  else{
   const center=m.vertex(0,y,0,level,pigment);
   for(let i=0;i<sides;i++)m.tri(row[(i+1)%sides],row[i],center);
  }
  prev=row;
 }
 const [,y,level,pigment]=rings[rings.length-1];
 const center=m.vertex(0,y,0,level,pigment);
 for(let i=0;i<sides;i++)m.tri(prev[i],prev[(i+1)%sides],center);
}

function urn(){
 const m=new SurfaceMesh();
 turn(m,[
  [.25,0,.62],[.267,.012,.7],[.267,.053,.91],[.257,.065,1.08],[.206,.073,.79],
  [.223,.102,1],[.216,.123,1.08],[.166,.139,.85],[.115,.183,.64],[.106,.215,.74],
  [.127,.243,1],[.148,.254,.97],[.154,.271,.92],[.139,.282,.6],
  [.224,.315,.61],[.289,.35,.76],[.355,.402,.87],[.399,.474,.95],
  [.426,.559,.99],[.432,.61,1.02],[.437,.633,.87],[.451,.642,1.09],
  [.453,.665,1.01],[.444,.676,.91],[.418,.691,.84],[.38,.726,1.05],[.351,.765,.95],
  [.346,.798,.77],[.362,.846,.94],[.384,.86,1.04],[.389,.875,1.01],
  [.411,.887,.826],[.44,.906,.89],[.452,.934,1.02],[.449,.97,1.1],
  [.437,.989,1.1],[.418,1,1.12],[.369,.992,.911],[.351,.967,.83],
  [.352,.936,.76],[.321,.882,.48],[.308,.795,.32],[.351,.722,.21],[.372,.63,.148]
 ],48,(y,a)=>y>.29&&y<.63?.018*Math.sin((y-.29)*Math.PI/.34)*Math.cos(12*a):0);
 for(const s of [-1,1]){
  curve(m,[[s*.404,.554,0],[s*.487,.562,0],[s*.55,.662,0],[s*.552,.746,0],
   [s*.51,.784,0],[s*.471,.764,0],[s*.46,.701,0],[s*.421,.668,0]],.035,milk,9,16);
 }
 return m.finish();
}

function urnPot(){
 const m=new SurfaceMesh();
 turn(m,[
  [.293,0,.47],[.315,.026,.81],[.316,.064,1.07],[.301,.072,.67],[.311,.092,.88],
  [.36,.158,.96],[.402,.26,1.02],[.433,.395,1],[.447,.568,.982],
  [.45,.676,.921],[.452,.708,.86],[.461,.713,1.1],[.459,.727,1.03],[.449,.736,.84],
  [.446,.799,1],[.451,.805,.8],[.459,.815,1.04],[.456,.824,.98],[.44,.841,.92],
  [.445,.875,.733],[.487,.888,.858],[.499,.913,.962],[.5,.967,1.082],[.49,.992,1.04],
  [.478,1,1.108],[.441,.998,.95],[.431,.983,.771],[.428,.946,.62],
  [.409,.921,.41],[.412,.872,.49,0x443020],[.387,.855,.67,0x473721]
 ],36,(y,a)=>y>.102&&y<.702?.013*Math.sin((y-.102)*Math.PI/.6)*Math.cos(12*a):0);
 return m.finish();
}

function amphora(){
 const m=new SurfaceMesh();
 turn(m,[
  [.178,0,.56],[.19,.011,.811],[.19,.036,.917],[.174,.047,.89],
  [.173,.054,1,indigo],[.188,.084,.89,indigo],[.233,.126,.84,milk],
  [.267,.178,.881,milk],[.299,.245,.952],[.324,.325,.991],[.334,.387,1],
  [.333,.436,.996],[.329,.47,1.15,umber],[.325,.497,.83,indigo],
  [.322,.512,.96,indigo],[.315,.536,1.035,milk],[.309,.557,1.074,milk],
  [.299,.589,1,indigo],[.272,.641,.92,indigo],[.248,.674,1.014,milk],
  [.221,.702,1.097],[.171,.744,1.097],[.133,.77,.94,umber],[.125,.782,1.051,brass],
  [.112,.79,.731],[.109,.828,.952,indigo],[.114,.909,.91,indigo],[.126,.925,1.073,brass],
  [.122,.939,.86],[.148,.949,.91],[.153,.973,1.082],[.141,.996,1.12],[.128,1,1.1],
  [.105,.995,.752],[.097,.979,.611],[.095,.94,.421],[.082,.844,.212]
 ],36);
 for(const s of [-1,1]){
  curve(m,[[s*.108,.911,0],[s*.183,.931,0],[s*.247,.913,0],[s*.267,.856,0],
   [s*.257,.769,0],[s*.235,.708,0],[s*.214,.679,0]],.025,indigo,9,16);
 }
 return m.finish();
}

// The upholstered panels have a shallow seat depression and piping. Their
// profiles follow the grain of the frame, including a slight backward rake.
function velvetSeat(){
 const m=new SurfaceMesh();
 const walnut=0x5c3021,oak=0x985e38,claret=0x812d33,jacquard=0x9b3940;
 function cushion(x0:number,y0:number,z0:number,w:number,h:number,d:number,tint:number,rake=0,tuft=false){
  const sections=[[-1,.81,.64],[-.936,.934,.79],[-.74,.989,.94],[.56,1,1],[.85,.961,1.055],[1,.852,1.08]];
  const n=20;
  let prev:number[]=[];
  for(const [k,q,brightness] of sections){
   const row=[];
   for(let i=0;i<n;i++){
    const a=tau*i/n;
    const sin=Math.sin(a),cos=Math.cos(a);
    const fx=Math.sign(sin)*Math.abs(sin)**.42;
    const fz=Math.sign(cos)*Math.abs(cos)**.42;
    const x=fx*w*q*.5;
    const depth=tuft?.009*Math.cos(4*Math.PI*fx)*Math.max(0,fz)**4:0;
    const z=fz*d*q*.5-k*rake+depth;
    const y=k*h*.5;
    row.push(m.vertex(x0+x,y0+y,z0+z,brightness*(1+depth*7),tint));
   }
   if(prev.length)band(m,prev,row);
   else{
    const j0=m.vertex(x0,y0-.5*h,z0+rake,.52,tint);
    for(let i=0;i<n;i++)m.tri(row[(i+1)%n],row[i],j0);
   }
   prev=row;
  }
  const cap=m.vertex(x0,y0+h*.5,z0-rake,1,tint);
  for(let i=0;i<n;i++)m.tri(prev[i],prev[(i+1)%n],cap);
 }
 for(const s of [-1,1]){
  for(const r of [-1,1]){
   const x=s*.276,z=r*.222;
   curve(m,[[x*1.07,.008,z*1.02],[x*1.035,.068,z],[x*.985,.336,z*.96],[x,.446,z]],.031,walnut,8,4);
   cushion(x*1.065,.026,z*1.02,.08,.048,.077,umber);
   curve(m,[[x,.415,z],[s*.303,.529,z*.98],[s*.308,.613,z*.986]],.025,oak,7,3);
  }
  curve(m,[[s*.286,.397,-.24],[s*.282,.606,-.29],[s*.276,.877,-.341],[s*.25,1.014,-.342]],.033,walnut,8,6);
  cushion(s*.309,.619,-.008,.104,.062,.589,walnut);
  cushion(s*.308,.655,-.011,.086,.041,.506,claret);
  curve(m,[[s*.315,.618,.279],[s*.316,.644,.281],[s*.322,.654,.262]],.009,brass,7,4);
 }
 cushion(0,.399,.007,.589,.088,.575,oak);
 cushion(0,.463,.026,.55,.124,.547,jacquard);
 cushion(0,.763,-.314,.61,.547,.122,walnut,.057);
 cushion(0,.771,-.259,.535,.495,.123,claret,.055,true);
 curve(m,[[-.273,1,-.334],[-.203,1.032,-.35],[0,1.052,-.359],[.203,1.032,-.35],[.273,1,-.334]],.023,oak);
 curve(m,[[-.239,.467,.274],[-.191,.469,.293],[0,.469,.299],[.191,.469,.293],[.239,.467,.274]],.004,umber,5,8);
 curve(m,[[-.229,.874,-.214],[-.225,.967,-.226],[0,.989,-.236],[.225,.967,-.226],[.229,.874,-.214]],.004,brass,5,14);
 return m.finish();
}

// The coachbuilding profiles are rolled through a set of rings. The long
// axis is X. End caps keep their own normals at the coach joints.
function extrusion(section:number[][],ends:number[][],colour?:number){
 const m=new SurfaceMesh();
 let previous:number[]=[];
 for(let i=0;i<ends.length;i++){
  const [x,width,height,level]=ends[i];
  const row=section.map(([z,y,shade])=>m.vertex(x,y*height,z*width,level*shade,colour));
  if(i)band(m,row,previous);
  if(!i||i===ends.length-1){
   const cap=section.map(([z,y,shade])=>m.vertex(x,y*height,z*width,level*shade,colour));
   const mid=m.vertex(x,0,0,level,colour);
   for(let j=0;j<cap.length;j++){
    const a=cap[j],b=cap[(j+1)%cap.length];
    if(i)m.tri(mid,b,a);else m.tri(mid,a,b);
   }
  }
  previous=row;
 }
 return m.finish();
}
function coach(kind:string){
 if(kind==='dial'){
  const mesh=new SurfaceMesh();
  turn(mesh,[[.411,0,.8],[.457,.21,1],[.5,.436,.95],[.5,.764,.91],[.496,.863,1.08],[.48,1,1.025],[.434,1,.96],[.41,.844,.77],[.403,.802,.953,0xffebc3]],52);
  return mesh.finish();
 }
 if(kind==='trainLamp'){
  const m=new SurfaceMesh();
  turn(m,[[.401,0,.61],[.444,.233,.76],[.498,.391,1.06],[.499,.601,.72],[.403,.668,1],[.346,.861,.9],[.186,1,1]],16);
  return m.finish();
 }
 if(kind==='railRim'){
  const m=new SurfaceMesh();
  turn(m,[[.326,0,.536],[.386,.18,.72],[.389,.41,.742],[.499,.559,1.06],[.477,.829,.931],[.458,.918,1.12],[.381,1,.701],[.293,.863,.911],[.193,.725,.438],[.089,.975,.945]],24);
  return m.finish();
 }
 const ends=[[-.5,.932,.82,.657],[-.494,.986,.964,.911],[-.476,1,1,1],[.476,1,1,1],[.494,.986,.964,.911],[.5,.932,.82,.657]];
 if(kind==='carRoof')return extrusion([
  [.421,-.5,.85],[.465,-.412,.79],[.5,-.227,.984],[.484,.053,1.093],[.445,.244,1.04],[.349,.404,1.089],[.16,.5,1.027],[-.16,.5,1.027],[-.349,.404,1.089],[-.445,.244,1.04],[-.484,.053,1.093],[-.5,-.227,.984],[-.465,-.412,.79],[-.421,-.5,.85]
 ],ends);
 if(kind==='carApron')return extrusion([
  [.306,-.5,.713],[.444,-.395,.928],[.488,-.255,1.068],[.495,-.13,1.06],[.5,.198,.998],[.483,.455,1.094],[.45,.5,1.033],[-.45,.5,1.033],[-.483,.455,1.094],[-.5,.198,.998],[-.495,-.13,1.06],[-.488,-.255,1.068],[-.444,-.395,.928],[-.306,-.5,.713]
 ],ends);
 const profile:number[][]=[];
 for(let i=0;i<28;i++){
  const a=tau*i/28,j=Math.sin(a),k=Math.cos(a);
  const exp=kind==='subwayBench'?.664:.45;
  profile.push([Math.sign(k)*Math.abs(k)**exp,Math.sign(j)*Math.abs(j)**exp,.894+j*.16]);
 }
 if(kind==='carNose')return extrusion(profile,[
  [-.5,.85,.82,.748],[-.42,.958,.94,.936],[-.26,1,1,1],[.23,1,1,1],[.354,.968,.958,1.09],[.439,.877,.918,1.028],[.48,.707,.831,.972],[.5,.546,.744,.963]
 ]);
 return extrusion(profile,ends);
}

export function artifact(shape:string):BufferGeometry|undefined{
 switch(shape){
  case 'carApron':case 'carRoof':case 'destination':case 'carNose':case 'trainLamp':case 'railRim':case 'dial':case 'subwayBench':return coach(shape);
  case 'urn':return urn();
  case 'urnPot':return urnPot();
  case 'amphora':return amphora();
  case 'velvetSeat':return velvetSeat();
 }
}
