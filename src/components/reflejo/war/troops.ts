import * as T from 'three';
import { pattern } from './troops/pattern';
import { articulation } from './troops/rig';
import { combatCloth } from './troops/cloth';

export type UnitPose={
 id:number; x:number; y:number; z:number; yaw:number; pitch:number; speed:number;
 shot:number; hurt:number; fall:number; kind:0|1|2; vx:number; vz:number;
};

export function troops(scene:T.Scene,mobile:boolean){
 const root=new T.Group();
 root.name='Guerra · patrulla';
 const limit=mobile?22:32;
 const pose=articulation();
 const batches=([0,1,2] as const).map(kind=>{
  const model=pattern(kind,mobile),outfit=combatCloth(limit);
  const troop=new T.InstancedMesh(model,outfit.cloth,limit);
  troop.name=['Fusilero','Explorador','Acorazado'][kind];
  const response=new T.InstancedBufferAttribute(new Float32Array(limit),1);
  response.setUsage(T.DynamicDrawUsage);
  model.setAttribute('response',response);
  troop.customDepthMaterial=outfit.depth;
  troop.frustumCulled=false;
  troop.castShadow=true;
  troop.receiveShadow=true;
  troop.count=0;
  troop.visible=false;
  root.add(troop);
  return {model,troop,outfit,response};
 });
 const steps=new Map<number,{tick:number;phase:number}>();
 let tick=0,disposed=false;
 scene.add(root);
 return {
  update(dt:number,time:number,units:readonly UnitPose[]){
   if(disposed)return;
   tick++;
   for(const {troop} of batches)troop.count=0;
   for(const unit of units){
    const {troop,outfit,response}=batches[unit.kind];
    if(troop.count>=limit)continue;
    let gait=steps.get(unit.id);
    if(!gait){
     gait={tick,phase:unit.id*1.277};
     steps.set(unit.id,gait);
    }
    gait.tick=tick;
    gait.phase+=Math.max(0,Math.min(dt,.1))*Math.min(18.47,unit.speed*3.958);
    pose(unit,gait.phase,time,outfit.data,troop.count);
    response.setX(troop.count,unit.hurt);
    troop.count++;
   }
   for(const [id,gait] of steps)if(gait.tick!==tick)steps.delete(id);
   for(const {troop,outfit,response} of batches){
    troop.visible=troop.count>0;
    if(!troop.visible)continue;
    response.needsUpdate=true;
    outfit.transforms.needsUpdate=true;
   }
   root.visible=units.length>0;
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   scene.remove(root);
   steps.clear();
   for(const {model,troop,outfit} of batches){
    troop.dispose();
    model.dispose();
    outfit.dispose();
   }
   root.clear();
  }
 };
}
