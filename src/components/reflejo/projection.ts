import * as T from 'three';
import type { Body, Ground, Piece } from './ground';
import { clamp } from './ground';
import { baseShape } from './materials';
import type { Part } from './city';

type Still={
 matrix:T.Matrix4;color:string;shape:NonNullable<Part['shape']>;id:number;
};
type Cut={
 point:T.Vector3;
 subject:Still[];
 background:Still[];
 view:T.Vector3;
 direct:number;
 total:number;
};
type PieceMotion={unit:Still;batch:T.InstancedMesh;index:number;initial:T.Vector3;size:T.Vector3;q:T.Quaternion;speed:T.Vector3;spin:number;delay:number};

// This theatre never reads the user's display or records video. A short
// independent scene contains a bounded copy of the affected geometry.
export function snapshot(point:T.Vector3,parts:number[],direct:number,ground:Ground,body:Body):Cut{
 const subject:Still[]=[],background:Still[]=[];
 const view=new T.Vector3(body.x-point.x,0,body.z-point.z);
 if(view.length()<.8)view.set(0,0,1);
 view.normalize();
 function freeze(piece:Piece):Still{
  return {matrix:piece.matrix.clone(),id:piece.id,color:piece.part.color,shape:piece.part.shape??'box'};
 }
 for(const id of parts.slice(0,246))subject.push(freeze(ground.pieces[id]));
 const candidates=ground.local(point.x,point.z,20)
 .filter(o=>!o.dead&&o.box.distanceToPoint(point)<19&&
    (o.part.y<.34||(o.part.x-point.x)*view.x+(o.part.z-point.z)*view.z<.3))
 .sort((a,b)=>a.box.distanceToPoint(point)-b.box.distanceToPoint(point));
 for(const item of candidates.slice(0,310))background.push(freeze(item));
 return {point:point.clone(),subject,background,view,direct,total:parts.length};
}

function film(cut:Cut,renderer:T.WebGLRenderer,mobile:boolean){
 const display=new T.WebGLRenderTarget(mobile?626:1024,mobile?203:332);
 display.texture.colorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();
 scene.background=new T.Color('#f6d49d');
 scene.fog=new T.Fog('#f6d49d',16,38);
 const camera=new T.PerspectiveCamera(39,3.085,.15,100);
 const key=new T.DirectionalLight('#ffdb97',2.4);key.position.set(13,17,9);
 scene.add(key,new T.HemisphereLight('#fff1dc','#b24927',2.68));
 const material=new T.MeshLambertMaterial();
 const timeline:PieceMotion[]=[];
 const groups=new Map<Still['shape'],Still[]>();
 const active=new Set(cut.subject);
 const batches:T.InstancedMesh[]=[];
 const fade=new T.Color('#e6bf8c');
 const v=new T.Vector3(),q=new T.Quaternion(),m=new T.Matrix4(),size=new T.Vector3(),turn=new T.Euler();
 for(const part of [...cut.subject,...cut.background]){
  if(!groups.has(part.shape))groups.set(part.shape,[]);
  groups.get(part.shape)!.push(part);
 }
 for(const [shape,list] of groups){
  const batch=new T.InstancedMesh(baseShape(shape),material,list.length);
  batch.frustumCulled=false;scene.add(batch);batches.push(batch);
  list.forEach((unit,index)=>{
   const hot=active.has(unit);
   const color=new T.Color(unit.color);
   batch.setColorAt(index,color.lerp(fade,hot?.061:.48));
   batch.setMatrixAt(index,unit.matrix);
   if(!hot)return;
   const initial=new T.Vector3(),rot=new T.Quaternion(),scale=new T.Vector3();
   unit.matrix.decompose(initial,rot,scale);
   const id=unit.id, falling=cut.subject.indexOf(unit)>=cut.direct;
   const speed=initial.clone().sub(cut.point).normalize().multiplyScalar(falling?1.13:3.64);
   speed.x+=Math.cos(id*3.84)*2.1;speed.z+=Math.sin(id*5.31)*1.95;
   speed.y=falling?.26:3.1+Math.abs(Math.cos(id*5.7))*3.77;
   timeline.push({unit,batch,index,initial,size:scale,q:rot,speed,spin:Math.sin(id)*2.7,delay:falling?.24+.26*Math.cos(id)**2:0});
  });
 }
 const ground=new T.Mesh(new T.PlaneGeometry(127,127),new T.MeshLambertMaterial({color:'#cd9f67'}));
 ground.position.set(cut.point.x,-.036,cut.point.z);ground.rotation.x=-Math.PI*.5;scene.add(ground);
 const cameraArc=new T.Vector3(),centre=cut.point.clone();
 centre.y=Math.max(2.35,centre.y);
 const distance=clamp(7.7+Math.sqrt(cut.subject.length)*.64,8,21);
 const up=new T.Vector3(0,1,0);
 let last=-2;
 return {
  texture:display.texture,
  render(time:number){
   if(time-last<1/24&&time>last)return;
   last=time;
   const progress=(time%8)/8;
   const t=Math.min(1.95,Math.max(0,progress<.67?(progress-.117)*3.95:(.97-progress)*6.5));
   for(const cue of timeline){
    const u=Math.max(0,t-cue.delay);
    v.copy(cue.initial).addScaledVector(cue.speed,u);
    v.y-=8.5*u*u;
    const floor=cue.size.y*.32;
    if(v.y<floor)v.y=floor+Math.abs(Math.sin(u*11))*.13;
    q.copy(cue.q).multiply(rotation.setFromEuler(turn.set(u*cue.spin,u*.8,u*cue.spin*.67)));
    size.copy(cue.size).multiplyScalar(1-.42*clamp(u,0,1));
    cue.batch.setMatrixAt(cue.index,m.compose(v,q,size));cue.batch.instanceMatrix.needsUpdate=true;
   }
   cameraArc.copy(cut.view).applyAxisAngle(up,Math.sin(progress*Math.PI*2)*.443);
   camera.position.copy(centre).addScaledVector(cameraArc,distance);
   camera.position.y+=distance*.218;
   camera.lookAt(centre);
   const before=renderer.getRenderTarget();
   renderer.setRenderTarget(display);renderer.render(scene,camera);renderer.setRenderTarget(before);
  },
  dispose(){
   for(const batch of batches){batch.geometry.dispose();batch.dispose()}
   display.dispose();material.dispose();ground.geometry.dispose();ground.material.dispose();
  }
 };
}
const rotation=new T.Quaternion();

export function theatre(scene:T.Scene,ground:Ground,renderer:T.WebGLRenderer,mobile:boolean){
 const screen=ground.pieces.find(o=>'screen' in o.part&&o.part.screen);
 const canvas=new T.Mesh(new T.PlaneGeometry(22.84,7.36),new T.MeshBasicMaterial({toneMapped:false}));
 canvas.visible=false;
 if(screen){
  canvas.position.set(screen.part.x,screen.part.y,screen.part.z-.66);
  canvas.rotation.y=Math.PI;
  scene.add(canvas);
 }
 let cut:Cut|null=null;
 let show:ReturnType<typeof film>|null=null;
 let start=0;
 function stop(){
  canvas.visible=false;
  show?.dispose();show=null;
  canvas.material.map=null;
 }
 return {
  take(at:T.Vector3,parts:number[],direct:number,body:Body){
   if(!screen||parts.includes(screen.id))return;
   stop();
   cut=snapshot(at,parts,direct,ground,body);
  },
  get available(){return !!cut},
  get count(){return cut?.total??0},
  get intact(){return screen&&!screen.dead},
  get active(){return !!show},
  toggle(time:number){
   if(show){stop();return}
   if(!cut||!screen||screen.dead)return;
   show=film(cut,renderer,mobile);
   canvas.material.map=show.texture;canvas.material.needsUpdate=true;
   canvas.visible=true;start=time;
  },
  update(time:number,body:Body){
   if(!show||!screen)return;
   if(screen.dead||Math.hypot(body.x-screen.part.x,body.z-screen.part.z)>40){stop();return}
   show.render(time-start);
  },
  reset(){stop();cut=null},
  dispose(){stop();canvas.removeFromParent();canvas.geometry.dispose();canvas.material.dispose()}
 };
}
