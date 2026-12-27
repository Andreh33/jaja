import * as T from 'three';
import {Cast,random} from '../powers/throws/kit';
import {appliance} from '../powers/throws/objects';
import type {Point,Prank} from './protocol';
import type { Ground } from '../ground';

const tau=2*Math.PI;
function dispose(root:T.Object3D){
  root.removeFromParent();
  root.traverse(o=>{
    if(o instanceof T.Mesh){
      o.geometry.dispose();
      if(o instanceof T.InstancedMesh)o.dispose();
      const materials=Array.isArray(o.material)?o.material:[o.material];
      for(const m of materials)m.dispose();
    }
  });
}
export function keyring(halo=true){
  const shell=new Cast();
  shell.ring('#c69e48',[0,.114,0],.082,.011);
  for(const s of [-1,1]){
    shell.tube('#ffce56',[s*.033,.067,0],[s*.113,-.188,0],.026);
    shell.box('#ffce56',[s*.147,-.146,0],[.073,.026,.034],[0,0,s*.26]);
    shell.box('#e9b23a',[s*.131,-.085,0],[.067,.023,.034],[0,0,s*.26]);
  }
  shell.box('#273541',[0,.085,.026],[.115,.139,.058],undefined,.014);
  shell.box('#f5ca58',[0,.094,.061],[.068,.064,.016],undefined,.007);
  if(halo)shell.ring('#ffe197',[0,-.364,0],.28,.012,[Math.PI/2,0,0]);
  return shell.mesh('Llaves escondidas',.52);
}

function stain(seed:number){
  const c=new Cast(),rand=random(seed);
  c.oval('#faf0cb',[0,0,0],[.247,.201,.012]);
  c.oval('#ffba23',[.015,-.03,.026],[.105,.109,.04]);
  c.oval('#ffe28d',[-.032,.024,.062],[.022,.008,.003]);
  for(let i=0;i<20;i++){
    const a=rand()*tau,r=.16+rand()*.21;
    c.oval('#fff3cf',[Math.sin(a)*r,Math.cos(a)*r,0],[.015+rand()*.045,.016+rand()*.054,.008]);
  }
  for(const x of [-.177,.074,.154]){
    const h=.29+rand()*.23;
    c.tube('#fff3ca',[x,-.093,0],[x,-h,0],.021,.008);
  }
  return c.mesh('Clara y yema');
}

type Effect={root:T.Object3D;age:number;duration:number;frame:(t:number)=>void};
export function stage(scene:T.Scene,ground:Ground) {
  const effects:Effect[]=[];
  let keys:T.Mesh|undefined;
  const root=new T.Group();
  root.name='Cosas de pueblo';
  scene.add(root);
  function add(mesh:T.Object3D,seconds:number,frame:(t:number)=>void){
    if(effects.length>=18)dispose(effects.shift()!.root);
    effects.push({root:mesh,age:0,duration:seconds,frame});
    root.add(mesh);frame(0);
  }
  function egg(event:Extract<Prank,{action:'egg'|'bell'|'fridge'}>){
    const {start,end,duration,angle}=event;
    const c=new Cast();
    c.oval('#faf1d8',[0,0,0],[.057,.084,.057]);
    const shell=c.mesh('Huevo');
    const mark=stain(event.at);
    mark.position.copy(end);mark.rotation.y=angle;
    const group=new T.Group();
    group.add(shell,mark);
    add(group,duration+20,t=>{
      const s=Math.min(1,t/duration);
      shell.visible=s<1;mark.visible=!shell.visible;
      if(s<1){
        shell.position.lerpVectors(start,end,s);shell.position.y+=s*(1-s)*1.61;
        shell.rotation.x=t*11;
      }else {
        const age=t-duration;
        mark.scale.set(1,1+Math.min(.33,age*.031),1).multiplyScalar(Math.min(1,age*16,(20-age)*1.5));
      }
    });
  }
  function fridge(event:Extract<Prank,{action:'egg'|'bell'|'fridge'}>){
    const {start,end,duration,angle}=event;
    const item=appliance(),obj=item.root;
    const floor=ground.floor(end.x,end.z,start.y)+.5;
    add(obj,duration+4,t=>{
      const f=Math.min(t/duration,1),age=Math.max(0,t-duration);
      obj.position.lerpVectors(start,end,f);
      obj.position.y+=5.7*t*Math.max(0,duration-t);
      if(age){
        obj.position.y=Math.max(floor,end.y-6*age*age);
        obj.position.y+=Math.abs(Math.sin(age*12))*Math.exp(-age*3.1)*.54;
        obj.scale.setScalar(Math.min(1,(4-age)*2.7));
      }
      obj.rotation.set(f*Math.PI*2.5+.25*Math.sin(age*10)*Math.exp(-age*3),angle,.46*Math.sin(f*tau),'YXZ');
      item.move(t,1-f,Math.min(1,age*12)*Math.exp(-age));
    });
  }
  function ceremony(centre:Point){
    const count=140,rand=random(742);
    const group=new T.Group();
    group.position.copy(centre);
    const confetti=new T.InstancedMesh(new T.PlaneGeometry(.044,.094),new T.MeshBasicMaterial({side:T.DoubleSide}),count);
    const transform=new T.Object3D(),tone=new T.Color();
    const particles=Array.from({length:count},(_,i)=>{
      confetti.setColorAt(i,tone.set(['#ffe284','#e66557','#fffdf1','#8ed8ca'][i%4]));
      return {angle:rand()*tau,v:1+rand()*2.9,h:rand()*2+1.23,s:rand()};
    });
    const cast=new Cast();
    for(const s of [-1,1])cast.ring('#f3bf3b',[s*.133,0,0],.208,.032,[0,.36*s,0]);
    const bands=cast.mesh('Alianzas',.75);
    group.add(confetti,bands);
    add(group,6,t=>{
      bands.position.y=2.18+.16*Math.sin(t*2.8);
      bands.rotation.y=t*1.32;
      bands.scale.setScalar(Math.min(1,t*3,(6-t)*1.4));
      for(let i=0;i<count;i++){
        const p=particles[i],a=t-p.s*1.8;
        const r=p.v*(1-Math.exp(-a));
        transform.position.set(Math.sin(p.angle)*r,Math.max(.06,1.3+p.h*a-1.42*a*a),Math.cos(p.angle)*r);
        transform.rotation.set(a*4,p.angle,a*5);
        transform.scale.setScalar(Math.min(1,Math.max(0,a*6),(6-t)*.77));
        transform.updateMatrix();confetti.setMatrixAt(i,transform.matrix);
      }
      confetti.instanceMatrix.needsUpdate=true;
    });
  }
  function bell(point:Point,angle:number){
    const ring=new T.Mesh(new T.RingGeometry(.93,1,44),new T.MeshBasicMaterial({color:'#fff1ab',side:T.DoubleSide,transparent:true}));
    ring.position.copy(point);ring.rotation.y=angle;
    add(ring,1.1,t=>{ring.scale.setScalar(.05+.43*t);ring.material.opacity=1-t/1.1});
  }
  function reveal(point?:Point){
    if(keys)dispose(keys);keys=undefined;
    if(!point)return;
    keys=keyring();keys.position.copy(point);keys.position.y+=.6;root.add(keys);
  }
  function step(dt:number){
    if(keys)keys.rotation.y+=dt*2.63;
    for(let i=effects.length-1;i>=0;i--){
      const e=effects[i];
      e.age+=dt;
      if(e.age>=e.duration){dispose(e.root);effects.splice(i,1)}
      else e.frame(e.age);
    }
  }
  function clear(){
    reveal();
    for(const e of effects)dispose(e.root);
    effects.length=0;
  }
  return {egg,fridge,bell,ceremony,reveal,step,clear,dispose(){clear();root.removeFromParent()}};
}