import * as T from 'three';
import {basketball} from './vehicles/court';
import {assembly} from './pistas-formas';
import {patio,gravity,type Sport} from './pistas-vuelo';

const {sin,cos,PI}=Math;
const {goal,hoop,height,board}=patio;
const navy=0x203849,cream=0xf5eed8,orange=0xe45221;

// Truncate an icosahedron at one third of each edge. Each stitched
// panel rises slightly in the middle; the small gaps reveal the lining.
function football(){
 const f=assembly(),shell=new T.IcosahedronGeometry(1);
 const p=shell.attributes.position;
 const corners=new Map<string,T.Vector3[]>();
 f.put(new T.SphereGeometry(.968,30,18),0,0,0,0x382e28);
 function panel(points:T.Vector3[],tint:number){
  const centre=new T.Vector3();
  for(const q of points)centre.add(q);
  centre.normalize();
  const u=new T.Vector3().crossVectors(centre,new T.Vector3(.17,1,.46)).normalize();
  const v=new T.Vector3().crossVectors(centre,u);
  const angle=(a:T.Vector3)=>Math.atan2(a.dot(v),a.dot(u));
  points.sort((a,b)=>angle(a)-angle(b));
  const a:number[]=[...centre.toArray()],idx:number[]=[];
  for(let j=1;j<=3;j++)for(let k=0;k<points.length;k++){
   const next=points[(k+1)%points.length];
   for(let i=0;i<3;i++){
    const q=points[k].clone().lerp(next,i/3).normalize().lerp(centre,1-j*.322).normalize();
    a.push(...q.multiplyScalar(j===3?.988:1).toArray());
    const n=points.length*3,b=1+(j-1)*n+k*3+i,c=1+(j-1)*n+(k*3+i+1)%n;
    if(j===1)idx.push(0,b,c);
    else idx.push(b-n,b,c,c,c-n,b-n);
   }
  }
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(a,3));
  g.setAttribute('normal',new T.Float32BufferAttribute(a,3));
  g.setIndex(idx);f.put(g,0,0,0,tint);
 }
 for(let i=0;i<p.count;i+=3){
  const vertices=[0,1,2].map(j=>new T.Vector3().fromBufferAttribute(p,i+j));
  const hex:T.Vector3[]=[];
  for(const u of vertices){
   const key=u.toArray().join(',');
   const edge=corners.get(key)??[];corners.set(key,edge);
   for(const v of vertices)if(u!==v){
    const q=u.clone().lerp(v,1/3).normalize();hex.push(q);
    if(!edge.some(w=>w.distanceToSquared(q)<1e-8))edge.push(q);
   }
  }
  panel(hex,cream);
 }
 shell.dispose();
 for(const edges of corners.values())panel(edges,0x172b3b);
 return f.mesh('Balón · cuero cosido',.65,.01);
}

export function baskets(mobile:boolean,standalone=false){
 const f=assembly(),net=assembly();
 const cyan=0x249998,steel=0x455b67;
 f.box(board,3.422,0,.064,1.2,1.84,cream);
 for(const s of [-1,1]){
  const z=s*.83;
  f.box(board-.036,3.422,z,.012,1.096,.045,navy);
  f.box(board-.036,3.422+s*.526,0,.012,.045,1.64,navy);
  f.box(board-.041,3.318,s*.291,.012,.442,.038,orange);
  f.box(board-.041,3.318+s*.204,0,.012,.037,.58,orange);
  if(!standalone){
   f.bar([goal,2.079,1.189*s],[goal,3.418,.609*s],.044,steel);
   f.bar([goal,2.079,1.189*s],[goal,2.96,1.189*s],.038,cyan);
   f.bar([goal,2.96,1.189*s],[board+.025,3.121,.78*s],.038,steel);
   f.box(goal,2.114,s*1.189,.116,.084,.173,navy);
  }
  f.bar([board-.05,height-.113,s*.073],[hoop+.224,height,s*.073],.014,orange);
 }
 f.box(goal,3.416,0,.097,.083,1.569,navy);
 f.box(board-.074,3.052,0,.084,.154,.218,orange);
 f.ring(hoop,height,0,patio.rim,.0135,orange,40);
 // Diamond plaiting anchored to the rim. Animate in the rim's frame.
 const knots=mobile?10:12;
 for(let j=0;j<4;j++)for(let k=0;k<knots;k++){
  const point=(row:number,u:number):[number,number,number]=>{
   const a=(u+.5*row)*2*PI/knots,r=[.236,.209,.162,.137,.143][row];
   return [cos(a)*r,-row*.101,sin(a)*r];
  };
  for(const offset of [0,-1])net.bar(point(j,k),point(j+1,k+offset),.0042,cream,4);
 }
 const structure=f.mesh('Santo Tomás · tablero y aro'),cord=net.mesh('Red de la canasta',.81,.01);
 structure.castShadow=!mobile;
 const west=new T.Group();
 cord.position.set(hoop,height,0);west.add(structure,cord);
 const east=west.clone();west.rotation.y=PI;
 return [west,east];
}

export function equipment(sport:Sport,mobile:boolean){
 const group=new T.Group(),basket=sport==='baloncesto';
 const ball=basket?new T.Mesh(basketball(),new T.MeshStandardMaterial({vertexColors:true,roughness:.72})):football();
 if(basket)ball.name='Balón · baloncesto';
 ball.scale.setScalar(basket?.238:.11);ball.castShadow=!mobile;ball.receiveShadow=true;
 const shadow=new T.Mesh(new T.CircleGeometry(1,20),new T.MeshBasicMaterial({color:0x10121e,transparent:true,opacity:.46,depthWrite:false}));
 shadow.rotation.x=-PI/2;
 const points=new T.InstancedMesh(new T.IcosahedronGeometry(1,0),new T.MeshBasicMaterial({color:0xffe6a3}),mobile?11:17);
 points.frustumCulled=false;
 const target=new T.Mesh(new T.TorusGeometry(1,.059,6,40),new T.MeshBasicMaterial({color:0xffbf36}));
 target.rotation.y=-PI/2;
 group.add(ball,shadow,points,target);
 const m=new T.Matrix4(),dot=new T.Vector3();
 function preview(at:T.Vector3,v:T.Vector3,duration:number,perfect:boolean){
  points.visible=true;
  points.material.color.setHex(perfect?0x70ffbf:0xffdf8d);
  for(let j=0;j<points.count;j++){
   const t=duration*(.087+.91*(j+1)/points.count);
   dot.copy(at).addScaledVector(v,t);dot.y-=.5*gravity*t*t;
   const r=.014+.01*t+(j===points.count-1?.026:0);
   points.setMatrixAt(j,m.makeScale(r,r,r).setPosition(dot));
  }
  points.instanceMatrix.needsUpdate=true;
 }
 function show(at:T.Vector3,angle:number){
  ball.position.copy(at);ball.rotation.set(.17*angle,.23*angle,angle);
  shadow.position.set(at.x,Math.abs(at.x)<1.49?.102:.081,at.z);
  shadow.scale.setScalar(.102+.014*at.y);
  shadow.material.opacity=.61/(1+at.y);
 }
 return {group,ball,shadow,points,target,preview,show};
}
