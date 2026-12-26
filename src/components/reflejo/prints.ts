import {waterAt} from './geography';
import {sheltered,wetContact} from './weather-contact';
import * as T from 'three';
import type { Gait } from './figures/performance';
import {deck,sea,type Ground} from './ground';

type Contact=(x:number,y:number,z:number,t:number,weight:number)=>number;
type Boot={water:number;time:number;lastX:number;lastZ:number;lastStroke:number;lastRing:number};
export function boots():Boot{
 return {water:0,time:0,lastX:Infinity,lastZ:Infinity,lastStroke:-Infinity,lastRing:-Infinity};
}

// Individual tread blocks wear from their outer edges. The waist has no
// contact patch. The heel makes a darker impression than the toe.
function outsole(){
 const canvas=document.createElement('canvas');
 canvas.width=144;canvas.height=312;
 const c=canvas.getContext('2d')!;
 c.save();
 c.beginPath();
 c.moveTo(70,13);c.bezierCurveTo(120,12,134,59,126,94);
 c.bezierCurveTo(130,123,110,161,111,200);
 c.bezierCurveTo(117,238,133,305,74,301);
 c.bezierCurveTo(24,298,23,270,24,237);
 c.bezierCurveTo(50,173,10,160,14,83);
 c.bezierCurveTo(14,32,31,11,70,13);
 c.clip();
 c.fillStyle='rgba(255,255,255,.116)';c.fillRect(0,0,144,312);
 c.fillStyle='#fff';
 for(let i=0;i<15;i++){
  if(i===9||i===10)continue;
  const y=9+i*19.5;
  c.globalAlpha=i<6?.74:i<8?.52:i<11?.35:.98;
  for(let n=0;n<2;n++){
   c.save();if(n===1){c.translate(144,0);c.scale(-1,1)}
   c.beginPath();
   c.moveTo(68,y+6);c.lineTo(39,y-4);
   c.lineTo(39,y+8);c.lineTo(68,y+18);c.closePath();c.fill();
   c.beginPath();c.roundRect(11,y-4,21.5,15,2);c.fill();
   c.restore();
  }
 }
 c.restore();
 let state=893;
 const next=()=>((state=Math.imul(state,1664525)+1013904223>>>0)/4294967296);
 c.globalCompositeOperation='destination-out';
 for(let j=0;j<1100;j++){
  c.globalAlpha=.72*next();
  const r=next()**3*2.9;
  c.beginPath();c.arc(next()*144,next()*312,r,0,Math.PI*2);c.fill();
 }
 const texture=new T.CanvasTexture(canvas);
 texture.anisotropy=4;
 return texture;
}
const soleVertex=`
 attribute vec3 printInfo;
 varying vec2 coord;
 varying float shade;
 uniform float seconds;
 void main(){
  coord=vec2(.5+printInfo.y*(uv.x-.5),uv.y);
  float age=seconds-printInfo.x;
  shade=printInfo.z*(1.-smoothstep(.35,6.8,age));
  gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
 }`;
const soleFragment=`
 uniform sampler2D ink;
 varying vec2 coord;
 varying float shade;
 void main(){
  float gain=texture2D(ink,coord).a*shade;
  if(gain<.003)discard;
  gl_FragColor=vec4(.025,.049,.054,gain);
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
 }`;

export function prints(scene:T.Scene,ground:Ground,compact:boolean){
 const capacity=compact?43:91;
 const glyph=outsole();
 const attributes=new T.InstancedBufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage);
 const geometry=new T.PlaneGeometry(.154,.33).rotateX(-Math.PI*.5);
 geometry.setAttribute('printInfo',attributes);
 const seconds={value:0};
 const pigment=new T.ShaderMaterial({
  uniforms:{seconds,ink:{value:glyph}},vertexShader:soleVertex,fragmentShader:soleFragment,
  transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-2
 });
 const carpet=new T.InstancedMesh(geometry,pigment,capacity);
 carpet.instanceMatrix.setUsage(T.DynamicDrawUsage);
 carpet.name='Huellas';carpet.frustumCulled=false;carpet.visible=false;
 carpet.renderOrder=2;
 carpet.count=0;
 scene.add(carpet);
 const marks=new Int32Array(capacity).fill(-1);
 const matrix=new T.Matrix4(),center=new T.Vector3(),down=new T.Vector3(0,-1,0);
 let cursor=0,last=-12,revision=-1;
 function stamp(sole:Boot,gait:Gait,x:number,y:number,z:number,yaw:number,side:number,time:number,wet:number,pool:Contact){
  side=gait.plantSide??side;
  y=gait.plantY??y;
  const px=gait.plantX??x+Math.cos(yaw)*side*.118;
  const pz=gait.plantZ??z-Math.sin(yaw)*side*.118;
  const angle=gait.plantYaw??yaw;
  if(y<sea+.03&&waterAt(x,z)||Math.abs(side)<.5)return 0;
  const exposure=(wet>.048?!sheltered(ground,px,y,pz):wetContact(ground,px,y,pz))&&
    ground.ray(center.set(px,y+.18,pz),down.set(0,1,0),25,'camera').item===undefined;
  const volume=exposure?pool(px,y,pz,time,.921+.579*gait.run):0;
  const moisture=exposure?Math.max(wet,volume):0;
  const amount=Math.max(sole.water*Math.exp(-.32*(time-sole.time)),moisture);
  sole.time=time;
  sole.water=amount*.77;
  if(amount<.08||volume>.71)return volume;
  const dx=-Math.sin(angle)*.094,dz=-Math.cos(angle)*.094;
  const from=center.set(px+dx,y+.34,pz+dz);
  const surface=ground.ray(from,down.set(0,-1,0),.81);
  const part=surface.item;
  if(!part&&waterAt(px,pz))return volume;
  const top=part?surface.point.y:ground.floor(px,pz,y);
  if(Math.abs(top-y)>.317)return volume;
  if(part&&(part.part.rz||part.part.rx||part.part.motion||part.part.carrier!==undefined))return volume;
  const slot=cursor++%capacity;
  marks[slot]=part?.id??-1;
  attributes.setXYZ(slot,time,side,amount*(.68-.24*moisture));
  attributes.needsUpdate=true;
  matrix.makeRotationY(angle).setPosition(from.x,top+.0036,from.z);
  carpet.setMatrixAt(slot,matrix);
  carpet.count=Math.min(capacity,cursor);
  carpet.instanceMatrix.needsUpdate=true;
  carpet.visible=true;
  last=time;
  return volume;
 }
 function update(time:number){
  seconds.value=time;
  if(!carpet.visible)return;
  if(time>last+6.9){carpet.visible=false;cursor=carpet.count=0;return}
  if(revision!==ground.revision){
   for(let i=0;i<carpet.count;i++){
    if(marks[i]!==-1&&ground.pieces[marks[i]]?.dead){
     attributes.setZ(i,0);attributes.needsUpdate=true;marks[i]=-1;
    }
   }
   revision=ground.revision;
  }
 }
 function swim(sole:Boot,x:number,y:number,z:number,time:number,wave:(x:number,z:number,weight:number)=>void){
  if(y>sea+.034||!waterAt(x,z)||deck(x,z,ground.opening)===y){sole.lastStroke=-Infinity;return}
  const dist=Math.hypot(x-sole.lastX,z-sole.lastZ);
  const splash=time-sole.lastStroke>.4;
  if(splash||dist>.52||time-sole.lastRing>.83){
   sole.lastX=x;sole.lastZ=z;
   sole.lastRing=time;wave(x,z,splash?.97:dist>.52?.49:.19);
  }
  sole.water=1;sole.time=sole.lastStroke=time;
 }
 return {
  update,swim,stamp,
  reset(){cursor=carpet.count=0;carpet.visible=false;marks.fill(-1)},
  dispose(){carpet.removeFromParent();carpet.dispose();geometry.dispose();pigment.dispose();glyph.dispose()}
 };
}
