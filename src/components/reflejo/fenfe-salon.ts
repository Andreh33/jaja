import * as T from 'three';
import {assembly,recycle} from './pistas-formas';
import {notices} from './fenfe-imprenta';
import {pair,finish,rounded,trim,ink,silver} from './fenfe-tapiceria';

type Frame=ReturnType<typeof assembly>;
const sides=[-1,1],{PI,abs}=Math;
const partition=4.166,coachLength=17.82;
const enamel=0xe5ddd4;
function loop(path:T.Path,w:number,h:number,r:number){
 const x=w/2,y=h/2;
 path.moveTo(-x+r,-y);
 path.lineTo(x-r,-y);path.quadraticCurveTo(x,-y,x,-y+r);
 path.lineTo(x,y-r);path.quadraticCurveTo(x,y,x-r,y);
 path.lineTo(-x+r,y);path.quadraticCurveTo(-x,y,-x,y-r);
 path.lineTo(-x,-y+r);path.quadraticCurveTo(-x,-y,-x+r,-y);
}
function gasket(w:number,h:number,r:number,t:number,outer=0){
 const shape=new T.Shape(),hole=new T.Path();
 loop(shape,w,h,outer);loop(hole,w-2*t,h-2*t,r);
 shape.holes.push(hole);
 return new T.ShapeGeometry(shape,4);
}
function windows(f:Frame,lights:Frame,s:number){
 for(const x of [-7.49,-3.21,-1.07,1.07,3.21,7.49]){
  const y=2.12;
  f.box(x,1.137,s*1.285,2.139,1.092,.05,enamel);
  f.box(x,1.672,s*1.257,1.86,.043,.083,0xcac2b6);
  // The actual transparent pane is part of the shared coach shell.
  // Dress the recess without filling the view out to the platform.
  const pane=(w:number,h:number,r:number,t:number,z:number,color:number,outer=0)=>{
   f.put(gasket(w,h,r,t,outer).rotateY(s>0?PI:0),x,y,s*z,color);
  };
  pane(2.139,1.214,.097,.192,1.275,enamel);
  pane(1.791,.865,.081,.039,1.279,ink,.105);
  pane(1.725,.801,.058,.019,1.302,0x939594,.082);
  f.box(x,2.448,s*1.326,1.688,.113,.032,0x968e82);
  f.box(x,2.392,s*1.308,1.684,.018,.036,trim);
  f.box(x,2.579,s*1.253,2.138,.014,.028,ink);
  for(const d of sides){
   f.bar([x+d*.971,2.312,s*1.275],[x+d*.971,2.312,s*1.253],.021,trim,9);
   f.bar([x+d*.971,2.312,s*1.253],[x+d*.971,2.312,s*1.248],.009,ink,6);
   f.box(x+d*1.063,2.086,s*1.268,.006,1.021,.009,0xbcb2a7);
  }
 }
 // Overhead shelf, ribbed edge, louvres and recessed reading lights.
 f.box(0,2.562,s*.97,8.26,.057,.612,0xadaea9);
 f.box(0,2.597,s*1.007,8.23,.019,.581,0x838985);
 f.bar([-4.118,2.57,s*.666],[4.118,2.57,s*.666],.061,silver,13);
 f.box(0,2.601,s*.699,8.198,.013,.126,0xcecec6);
 f.box(0,2.669,s*.671,8.232,.013,.013,trim);
 f.box(0,2.673,s*.663,8.232,.036,.014,silver);
 for(const x of [-3.61,-2.323,-1.04,0,1.04,2.323,3.61]){
  f.box(x,2.628,s*.671,.021,.132,.029,trim);
  f.box(x,2.535,s*.865,.251,.014,.107,0x90928d);
  for(const d of sides){
   const l=x+d*.056;
   f.bar([l,2.517,s*.852],[l,2.53,s*.852],.035,ink,9);
   lights.bar([l,2.511,s*.852],[l,2.52,s*.852],.022,0xffedcd,8);
  }
 }
 f.box(0,2.821,s*.471,8.319,.072,.237,0xbab4ac);
 lights.box(0,2.779,s*.458,8.233,.026,.148,0xffe6b9);
 for(const x of [-3.14,-1.05,1.05,3.14]){
  f.box(x,2.781,s*.46,.018,.045,.194,silver);
  for(let k=0;k<8;k++)f.box(x-.078+k*.022,2.774,s*.596,.009,.021,.097,trim);
 }
}

function table(f:Frame,s:number){
 const z=s*.841;
 // Two folding leaves with beech edges and a transverse split in the laminate.
 f.box(0,1.348,z,.589,.063,.838,0x653826);
 for(const d of sides){
  rounded(f,.151*d,1.38,z,.298,.047,.853,.021,0x78442b);
  rounded(f,.15*d,1.404,z,.293,.018,.848,.009,0xe7d2b5);
  f.box(.151*d,1.414,z,.294,.002,.005,0x835639);
  for(const t of sides){
   const a=z+.257*t;
   f.box(.301*d,1.361,a,.01,.067,.053,trim);
   f.bar([d*.307,1.371,a-.03],[d*.307,1.371,a+.03],.007,silver,6);
   for(const y of [1.341,1.391])f.bar([d*.304,y,a],[d*.309,y,a],.004,ink,5);
  }
 }
 f.box(0,1.305,z,.16,.046,.74,silver);
 for(const t of sides){
  f.bar([0,.631,z+t*.266],[0,1.314,z+t*.266],.038,0xa9a89f,10);
  f.bar([0,.618,z+t*.266],[0,.66,z+t*.266],.059,trim,10);
 }
}
function bulkhead(f:Frame,s:number){
 const x=partition*s;
 for(const d of sides){
  const z=.874*d;
  f.box(x,1.72,z,.107,2.225,.879,enamel);
  f.box(x-.06*s,1.586,d*.434,.028,1.957,.064,silver);
  f.box(x-.061*s,.671,z,.026,.117,.863,trim);
  f.box(x-.064*s,1.645,d*.463,.011,1.802,.007,0x787970);
  f.put(gasket(.743,.523,.074,.006,.081).rotateY(-s*PI/2),x-.056*s,2.237,d*.886,0x8e8c85);
  for(const h of [2.019,2.447])f.bar([x-.053*s,h,.54*d],[x-.063*s,h,.54*d],.009,trim,7);
 }
 f.box(x,2.656,0,.117,.372,.922,enamel);
 rounded(f,x-.07*s,2.671,0,.062,.293,.696,.027,0xb5b3ab);
 f.box(x-.103*s,2.664,0,.015,.201,.492,0x141920);
 f.box(x-.091*s,2.491,0,.042,.049,.951,silver);
 f.box(x,.619,0,.131,.011,.926,trim);
}
function sliders(){
 const f=assembly();
 for(const d of sides){
  f.box(0,1.54,d*.199,.039,1.843,.034,silver);
  f.box(0,1.54,d*.177,.018,1.801,.009,0x262525);
  f.box(0,1.546+d*.908,0,.039,.037,.424,silver);
  f.box(d*.022,1.537,-.19,.011,.159,.01,trim);
 }
 const stock=finish(f,'599 · Correderas');
 const frame=new T.InstancedMesh(stock.geometry,stock.material,4);
 const material=new T.MeshStandardMaterial({color:0x493d35,metalness:.25,roughness:.13,
  transparent:true,opacity:.696,depthWrite:false,forceSinglePass:true,side:T.DoubleSide});
 const glass=new T.InstancedMesh(new T.PlaneGeometry(.368,1.789).rotateY(PI/2).translate(0,1.547,0),material,4);
 frame.name=stock.name;glass.name='599 · Cristal ahumado';
 const matrix=new T.Matrix4();
 let last=-1,previous=-1;
 frame.frustumCulled=glass.frustumCulled=false;
 function update(x:number,z:number){
  const onTrain=abs(z)<1.583;
  const slide=(s:number)=>onTrain?.413*(1-T.MathUtils.smoothstep(abs(x-s*partition),.447,1.406)):0;
  const left=slide(-1),right=slide(1);
  if(left===last&&previous===right)return;
  last=left;previous=right;
  let k=0;
  for(const s of sides)for(const d of sides){
   const h=s>0?right:left;
   matrix.makeRotationY(d>0?0:PI).setPosition(s*partition,0,d*(.213+h));
   frame.setMatrixAt(k,matrix);glass.setMatrixAt(k++,matrix);
  }
  frame.instanceMatrix.needsUpdate=glass.instanceMatrix.needsUpdate=true;
 }
 return {frame,glass,update};
}

export function salon(){
 const root=new T.Group();
 root.name='599 · Media Distancia';
 const f=assembly(),lights=assembly(),art=notices(),chairs=pair(),door=sliders();
 const seat=new T.InstancedMesh(chairs.geometry,chairs.material,16);
 seat.name=chairs.name;
 const m=new T.Matrix4();
 let id=0;
 f.box(0,.61,0,16.994,.009,2.595,0xdacdb9);
 f.box(0,2.851,0,8.267,.083,1.319,0xece2d2);
 for(const side of sides){
  windows(f,lights,side);
  table(f,side);
  bulkhead(f,side);
  art.end(side,side*(partition-.075));
  f.box(0,.617,side*.318,16.916,.011,.036,trim);
  f.box(0,.623,side*.318,16.915,.004,.015,silver);
  f.box(0,.617,side*1.24,16.924,.013,.049,0x807d72);
  for(const d of sides){
   const z=d*.807;
   for(const row of [.878,2.196,3.579,7.675]){
    const x=row*side;
    m.makeRotationY(-side*PI/2).setPosition(x,0,z);
    seat.setMatrixAt(id++,m);
    for(const lateral of sides)art.cloth(x,z+.223*lateral);
   }
  }
 }
 const lamps=lights.mesh('599 · Luminarias cálidas');
 lamps.material.emissive.setHex(0xffd792);lamps.material.emissiveIntensity=1.41;
 const printed=art.build();
 root.add(finish(f,'599 · Paneles, mesas y equipajeros'),seat,printed,lamps,door.frame,door.glass);
 function update(localX:number,localZ:number){
  const centre=T.MathUtils.clamp(Math.round(localX/coachLength),-1,1)*coachLength;
  root.position.x=centre;
  door.update(localX-centre,localZ);
 }
 update(0,0);
 return {root,update,dispose(){printed.material.map?.dispose();recycle(root)}};
}
