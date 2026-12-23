import * as T from 'three';
import {assembly} from '../pistas-formas';
import {axle,roundabout,track} from './site';
import {cabinAt,tau} from './games';
import {ivory,brass,red,ink,blue,teal,lamps,enamel,sparkle,type Power,type Batch,type Sparks,type Letters} from './lights';

const {cos,sin,PI}=Math;
const shellColors=[red,teal,blue,brass,0xa12f65,0x50876d];
export function copies(f:Batch,n:number,name:string,power:Power){
 const model=enamel(f,name,power,.29);
 const mesh=new T.InstancedMesh(model.geometry,model.material,n);
 mesh.name=name;mesh.receiveShadow=true;mesh.instanceMatrix.setUsage(T.DynamicDrawUsage);
 // The entire fair is distance-culled. Avoid a stale bound while the ride turns.
 mesh.frustumCulled=false;
 for(let i=0;i<n;i++)mesh.setColorAt(i,new T.Color(shellColors[i%shellColors.length]));
 return mesh;
}
function wheel(f:Batch,dots:Sparks,small:boolean){
 for(const side of [-1,1]){
  const z=side*1.374;
  for(const [r,t,col] of [[axle.r,.104,ivory],[axle.r-.82,.085,red],[4.72,.085,brass],[2,.107,ivory]]){
   f.put(new T.TorusGeometry(r,t,5,small?48:80),0,0,z,col);
  }
  for(let i=0;i<axle.count;i++){
   const a=tau*i/axle.count,b=a+tau/axle.count;
   f.bar([0,0,z*.43],[sin(a)*axle.r,-cos(a)*axle.r,z],.145,ivory,6,.069);
   f.bar([sin(a)*4.72,-cos(a)*4.72,z],[sin(b)*13.2,-cos(b)*13.2,z],.025,brass,4);
   f.bar([sin(b)*4.72,-cos(b)*4.72,z],[sin(a)*13.2,-cos(a)*13.2,z],.025,brass,4);
   f.bar([sin(a)*axle.r,-cos(a)*axle.r,z],[sin((a+b)/2)*13.18,-cos((a+b)/2)*13.18,z],.045,ivory,5);
   f.bar([sin(b)*axle.r,-cos(b)*axle.r,z],[sin((a+b)/2)*13.18,-cos((a+b)/2)*13.18,z],.045,ivory,5);
   if(side===1){
    f.bar([sin(a)*14,-cos(a)*14,-z],[sin(a)*14,-cos(a)*14,z],.081,blue,6);
    for(let k=0;k<11;k++){
     const r=2.2+k*.96;
     dots.add(sin(a)*r,-cos(a)*r,z*(.48+r*.044)+.09,lamps[i%4],.34);
    }
   }
  }
  for(let i=0;i<128;i++){
   const a=i*tau/128;
   dots.add(14*sin(a),14*cos(a),z*1.096,lamps[Math.floor(i/8)%4],.49);
   dots.add(4.72*sin(a),4.72*cos(a),z*1.08,lamps[4],.25);
  }
 }
}
function cabin(small:boolean){
 const f=assembly();
 // Hanging cage. Keep a clear sight line over the brass handrail.
 f.bar([0,-2.16,0],[0,-2.03,0],1.046,0xaaa79a,12);
 f.bar([0,-2.03,0],[0,-1.47,0],1.016,0xf4eee1,12,1.083);
 f.bar([0,-1.47,0],[0,-1.469,0],1.08,0x5c635f,12);
 f.bar([0,-.139,0],[0,.16,0],1.22,0xfffcf6,12,.69);
 f.bar([0,.16,0],[0,.23,0],.69,0xb4b0ba,12,.34);
 f.ring(0,-1.47,0,1.07,.062,0xffe6be,16);
 f.ring(0,-1.12,0,1.089,.035,0xfde9cb,16);
 for(let i=0;i<6;i++)f.bar([cos(i*tau/6),-1.487,sin(i*tau/6)],[cos(i*tau/6),-.111,sin(i*tau/6)],.035,0xeaded4,5);
 if(!small)for(const d of [-1,1])f.box(0,-1.36,.651*d,1.21,.17,.35,0x544d4f);
 return f;
}
export function ferris(base:Batch,root:T.Group,dots:Sparks,power:Power,clock:Power,small:boolean){
 const {z,y}=axle;
 const rim=new T.Group();rim.name='Noria · Corona';rim.position.set(0,y,z);root.add(rim);
 const f=assembly(),lights=sparkle();
 wheel(f,lights,small);rim.add(enamel(f,'Corona calada',power,.34),lights.build('Guirnalda de la noria',power,clock));
 const cars=copies(cabin(small),axle.count,'Cabinas articuladas',power);root.add(cars);
 const matrix=new T.Matrix4();
 for(const sign of [-1,1]){
  base.box(sign*3,.32,z,3.8,.64,5.3,ink);
  for(const side of [-1,1]){
   const t=z+side*2.35;
   base.bar([sign*4.1,.42,t],[0,y,t],.417,ivory,8,.192);
   base.bar([sign*4.1,.42,t],[sign*2.5,6.6,t],.434,red,8,.355);
   for(let j=0;j<20;j++)dots.add(sign*4.1*(1-j/20),.42+(y-.42)*j/20,t+.41*side,lamps[j%2?1:4],.3);
  }
  base.bar([0,y,z+sign*2.32],[0,y,z+sign*2.76],1.46,blue,20);
  base.bar([0,y,z+sign*2.76],[0,y,z+sign*2.87],1.218,red,20);
  for(let i=0;i<12;i++){
   const a=i*tau/12;
   base.bar([sin(a)*.29,y+cos(a)*.29,z+2.9],[sin(a)*.95,y+cos(a)*.95,z+2.9],.13,brass,4,.02);
   dots.add(sin(a)*1.28,y+cos(a)*1.28,z+2.95,lamps[4],.4);
  }
 }
 base.bar([0,y,z-2.85],[0,y,z+2.85],.34,ink,12);
 base.box(0,.153,z,11,.31,5.27,0x837b65);
 for(let k=0;k<2;k++)base.box(0,.07+.112*k,z+3.1-k*.32,3.74,.139,.32,ivory);
 return (angle:number)=>{
  rim.rotation.z=angle;
  for(let i=0;i<axle.count;i++){
   const a=angle+i*tau/axle.count,p=cabinAt(a);
   matrix.makeRotationZ(sin(a)*.014).setPosition(p.x,p.y,z);
   cars.setMatrixAt(i,matrix);
  }
  cars.instanceMatrix.needsUpdate=true;
 };
}
function horse(){
 const f=assembly();
 function shape(x:number,y:number,z:number,w:number,h:number,d:number,c:number,rx=0){
  f.put(new T.SphereGeometry(1,9,6).scale(w,h,d).rotateX(rx),x,y,z,c);
 }
 shape(0,.97,0,.225,.301,.596,0xfff6e2);
 shape(0,1.222,-.42,.156,.394,.19,0xfbead3,-.56);
 shape(0,1.499,-.621,.166,.14,.245,0xffefd6,-.26);
 shape(0,1.185,0,.235,.114,.273,0x583937);
 f.bar([0,1.559,-.447],[0,1.073,-.16],.096,0x603228,6,.13);
 f.bar([0,1.05,.48],[0,.601,.826],.074,0x663827,5,.125);
 for(const side of [-1,1]){
  shape(.143*side,1.537,-.586,.039,.037,.04,ink);
  f.bar([.083*side,1.568,-.485],[.106*side,1.756,-.459],.063,0xffefd6,6,.012);
  for(const end of [-1,1]){
   const x=.138*side,t=end*.318,k=t+side*.196;
   f.bar([x,.92,t],[x,.559,k],.085,0xffefdd,6,.053);
   f.bar([x,.559,k],[x,.264,k+.06],.049,0xffefdd,6);
   f.bar([x,.264,k+.06],[x,.179,k+.035],.065,0x553229,6,.092);
  }
 }
 return f;
}
export function carousel(base:Batch,root:T.Group,dots:Sparks,power:Power){
 const {x,z}=roundabout;
 const spin=new T.Group();root.add(spin);spin.position.set(x,0,z);
 const horses=horse().mesh('Caballitos',.46,.06);
 const animals=new T.InstancedMesh(horses.geometry,horses.material,10);animals.frustumCulled=false;spin.add(animals);
 const f=assembly();
 base.bar([x,.006,z],[x,.149,z],6.99,blue,32);
 base.bar([x,.15,z],[x,.176,z],6.81,0xa4784f,32);
 base.bar([x,.16,z],[x,4.7,z],1.59,ivory,16,1.6);
 for(let i=0;i<20;i++){
  const a=i*tau/20;
  const fabric=new T.CylinderGeometry(.294,7.2,2.4,4,1,true,a,tau/20);
  base.put(fabric,x,5.82,z,i%2?red:ivory);
  base.bar([x+1.6*sin(a),.16,z+1.6*cos(a)],[x+1.6*sin(a),4.7,z+1.6*cos(a)],.147,i%2?brass:teal,6);
  if(i%2===0)f.bar([5.23*cos(a),.17,-5.23*sin(a)],[5.23*cos(a),4.6,-5.23*sin(a)],.031,brass,6);
 }
 base.bar([x,4.09,z],[x,4.62,z],7.19,blue,40);
 base.bar([x,4.3,z],[x,4.57,z],7.223,brass,40);
 base.bar([x,7,z],[x,8.35,z],.11,red,7,.074);
 base.put(new T.SphereGeometry(.248,8,6),x,7,z,brass);
 for(let i=0;i<100;i++){
  const a=i*tau/100;
  dots.add(x+7.26*cos(a),4.374,z+7.26*sin(a),lamps[i%2?1:4],.335);
  if(i%5===0)for(let k=1;k<11;k++)dots.add(x+(7.25-.65*k)*cos(a),4.64+.226*k,z+(7.25-.65*k)*sin(a),lamps[4],.246);
 }
 spin.add(enamel(f,'Barras de latón',power));
 const mat=new T.Matrix4();
 return (angle:number,t:number)=>{
  spin.rotation.y=angle;
  for(let i=0;i<10;i++){
   const a=i*tau/10;
   mat.makeRotationY(a).setPosition(5.23*cos(a),.16+.12*cos(t*2.7+a),-5.23*sin(a));
   animals.setMatrixAt(i,mat);
  }
  animals.instanceMatrix.needsUpdate=true;
 };
}
export function arena(base:Batch,dots:Sparks,signs:Letters){
 const {x,z,w,d}=track;
 base.box(x,.044,z,w,.082,d,0x52595d);
 base.box(x,5.635,z,w+.96,.13,d+.71,blue);
 for(let i=0;i<14;i++){
  const u=x-w/2+w/14*(i+.5);
  base.box(u,5.51,z,w/14-.002,.14,d+.75,i%2?red:ivory);
  base.box(u,5.374,z,.051,.157,d+.75,brass);
 }
 for(const s of [-1,1]){
  base.box(x,.28,z+s*d/2,w,.41,.35,ink);
  base.box(x+s*w/2,.28,z,.35,.41,d,ink);
  base.box(x,.514,z+s*d/2,w,.084,.35,brass);
  base.box(x+s*w/2,.514,z,.35,.084,d,brass);
  base.box(x+s*(w/2+.24),5.08,z,.27,.68,d+.63,teal);
  for(const a of [-1,1]){
   base.bar([x+s*w/2,.1,z+a*d/2],[x+s*w/2,5.5,z+a*d/2],.176,red,8);
   for(let j=0;j<18;j++)dots.add(x+s*w/2,1.1+j*.21,z+a*(d/2+.2),lamps[j%2?2:4],.28);
  }
  for(let i=0;i<42;i++)dots.add(x+s*(w/2+.4),4.81,z-6.355+.31*i,lamps[i%3===0?2:3],.3);
 }
 signs.add(x-w/2-.397,5.21,z,8.19,.68,-PI/2,'AUTOS DE CHOQUE');
}
export function kart(){
 const f=assembly();
 for(const [y,h,r,c] of [[.246,.21,1.04,0x21242a],[.433,.2,1,0xc0c0c0],[.56,.036,.998,ivory]]){
  f.put(new T.CylinderGeometry(r*.877,r,h,18).scale(.795,1,1),0,y,0,c);
 }
 f.put(new T.SphereGeometry(.446,12,5,0,tau,0,PI/2).scale(1.47,.665,1),0,.543,-.44,0xfafafa);
 f.box(0,.68,.453,1.04,.139,.52,0x3e3442);
 f.box(0,.905,.625,1.055,.563,.128,0x393245);
 f.bar([0,.755,-.385],[0,1.052,-.188],.032,0x888888,7);
 f.put(new T.TorusGeometry(.181,.025,5,14).rotateX(.597),0,1.04,-.181,0x393136);
 f.bar([0,.55,.831],[0,5.327,1.16],.026,0xc9cdcf,6);
 f.bar([0,5.31,.91],[0,5.31,1.29],.042,0x333333,6);
 for(const s of [-1,1]){
  f.box(s*.362,.588,-.791,.198,.083,.061,0xffefb7);
  f.box(s*.362,.588,.791,.181,.07,.058,0xff493d);
 }
 return f;
}