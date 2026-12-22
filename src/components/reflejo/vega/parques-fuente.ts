import * as T from 'three';
import type {Batch} from './parques-plano';
import {level} from './parques-vida';

const {sin,cos}=Math;
const shell=0xf5ebd7,shade=0xd6c6ae,stone=0xbcb2a0;
function statue(f:Batch){
 const x=-1.118,z=-9.142;
 const block=(y:number,w:number,h:number,d:number,tint:number)=>f.box(x,y,z,w,h,d,tint);
 block(.313,2.273,.312,1.127,stone);block(.51,1.936,.117,1.011,shade);
 block(.623,1.382,.108,.947,shell);block(.858,.544,.392,.465,shade);
 // A seated figure carved in the round. The folds fan out on the plinth.
 const egg=(a:number,y:number,b:number,w:number,h:number,d:number,angle=0,col=shell)=>{
  f.put(new T.SphereGeometry(1,11,7).scale(w,h,d).rotateX(angle),x+a,y,z+b,col);
 };
 f.bar([x,.69,z+.182],[x,1.097,z],.41,shell,15,.168);
 f.bar([x,1.045,z],[x,1.428,z+.059],.142,shell,12,.19);
 for(let j=0;j<12;j++){
  const a=-1.655+j*.299;
  f.bar([x+.381*sin(a),.702,z+.19+.357*cos(a)],[x+.129*sin(a),1.054,z+.162*cos(a)],.052,j%2?shell:shade,6,.034);
 }
 egg(0,1.413,.052,.23,.106,.157);egg(0,1.515,.071,.072,.126,.069);
 egg(-.018,1.633,.102,.107,.144,.123,.16);
 egg(-.017,1.701,.046,.122,.123,.143,.179,shade);
 egg(-.026,1.711,-.078,.077,.081,.084,.093,shade);
 egg(-.024,1.629,.222,.016,.026,.018);
 for(const d of [-1,1]){
  egg(.217*d,1.287,.127,.067,.201,.068,-.398);
  f.bar([x+d*.222,1.169,z+.193],[x+d*.095,1.132,z+.337],.046,shell,8,.036);
  egg(.077*d,1.119,.343,.066,.029,.045);
  egg(.091*d,1.047,.272,.106,.081,.188,-.037);
 }
 f.put(new T.BoxGeometry(.381,.033,.206).rotateX(-.298),x,1.122,z+.354,shade);
}
function yuccas(f:Batch){
 for(const [x,z,r] of [[-23.9,-36,1.35],[-14.8,-36.64,.976],[-12.6,-35.92,1.286],[6.71,10.43,1.236],[6.43,11.86,.951]]){
  f.bar([x,.057,z],[x,.579*r,z],.107,0x89654e,7,.077);
  for(let k=0;k<33;k++){
   const a=k*2.39,t=k/33,w=r*(1-t)*.796;
   f.bar([x,.529*r,z],[x+w*sin(a),r*(.698+t*1.152),z+w*cos(a)],.055,k%3===0?0x648637:0x396941,4,.002);
  }
 }
}
// White arcs split into beads and falling spray near the surface. The
// time parameter follows a parabola, including the final downward slope.
export function fuente(f:Batch,mobile:boolean,clock:T.IUniform<T.Vector2>){
 statue(f);yuccas(f);
 const n=mobile?118:204,points=new Float32Array(3*n*3);
 for(let j=0;j<3;j++){
  const x=4.91+j*.138,z=3.331+j*.717;
  f.bar([x,.215,z],[x-.124,.369,z],.041,0x84653b,6,.019);
  const arc=(t:number)=>new T.Vector3(x-.124-4.815*t,.369+(4.19+j*.654)*t*(1-t)-.165*t,z-.598*t);
  for(let k=0;k<12;k++)f.bar(arc(k/17).toArray(),arc((k+1)/17).toArray(),.011,0xbadce9,4);
  for(let k=0;k<n;k++)points.set([x,z,j+(k+.5)/n],(j*n+k)*3);
 }
 const geometry=new T.BufferGeometry();
 geometry.setAttribute('position',new T.BufferAttribute(points,3));
 const mat=new T.ShaderMaterial({
  depthWrite:false,transparent:true,uniforms:{uPark:clock,uWater:{value:level}},
  vertexShader:`
   uniform vec2 uPark;uniform float uWater;
   varying float opacity;
   void main(){
    float j=floor(position.z),t=fract(position.z+uPark.x*.917);
    float arc=4.19+j*.654;
    float theta=position.z*1492.15;
    float r=fract(position.z*431.856);
    vec3 dir=vec3(sin(theta),cos(theta),sin(theta*1.86));
    vec3 p=vec3(position.x-.124-4.815*t,.369+arc*t*(1.-t)-.165*t,position.y-.598*t);
    p+=dir*t*t*(.051+.136*r);
    if(fract(position.z)<.246){
     p=vec3(position.x-4.939,uWater+.031,position.y-.598);
     p+=vec3(dir.x*t*.61,r*t*(1.-t)*.942,dir.z*t*.57);
    }
    opacity=(.446+.446*r)*(1.-.744*uPark.y);
    vec4 pos=modelViewMatrix*vec4(p,1.);
    gl_Position=projectionMatrix*pos;
    gl_PointSize=clamp(23./max(.01,-pos.z),1.,7.);
   }`,
  fragmentShader:`
   varying float opacity;
   void main(){
    vec2 p=gl_PointCoord-.5;
    gl_FragColor=vec4(.823,.955,1.,opacity*(1.-smoothstep(.06,.25,dot(p,p))));
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
   }`,
 });
 const jets=new T.Points(geometry,mat);
 jets.name='Tres surtidores · salpicadura';
 geometry.boundingSphere=new T.Sphere(new T.Vector3(2,.751,3),4.15);
 return jets;
}
