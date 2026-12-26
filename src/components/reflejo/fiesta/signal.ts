import {SphereGeometry,MeshBasicMaterial,InstancedMesh,Matrix4,type Group} from 'three';
import {axle} from './site';
import {period,tau} from './games';

type Bell=Extract<import('../network/district-events').DistrictEvent,{kind:'bells'}>;
export function ferrisSignal(){
 const material=new MeshBasicMaterial({color:0xffe98a,toneMapped:false});
 const bulbs=new InstancedMesh(new SphereGeometry(.116,7,5),material,32),m=new Matrix4();
 bulbs.name='Vegas Bajas · Campana';bulbs.visible=false;
 bulbs.frustumCulled=false;
 let current:Bell|undefined;
 function receive(e:Bell,now:number){
  if(e.at>now+700||now-e.at>9500||current&&current.at>e.at)return;
  current=e;material.color.setHex(e.answer?0x74ffe2:0xffe98a);
 }
 function update(now:number,inside:boolean){
  if(!current||!inside||now-current.at>9500){bulbs.visible=false;return}
  bulbs.visible=true;
  const phase=Math.max(0,now-current.at)*.001;
  const base=(now*.001%period)*tau/period+current.car*tau/axle.count;
  let i=0;
  for(let k=0;k<16;k++){
   const off=current.answer?phase*5-k*.23:k*.039;
   for(const side of [-1,1]){
    const radius=axle.r+.35*Math.sin(phase*6-k*.5);
    bulbs.setMatrixAt(i++,m.makeTranslation(radius*Math.sin(base-off),axle.y-radius*Math.cos(base-off),axle.z+side*1.24));
   }
  }
  bulbs.instanceMatrix.needsUpdate=true;
 }
 return {receive,update,mount(root:Group){root.add(bulbs)},detach(){bulbs.removeFromParent()},get call(){return current},
  dispose(){bulbs.removeFromParent();bulbs.dispose();bulbs.geometry.dispose();material.dispose()}};
}
