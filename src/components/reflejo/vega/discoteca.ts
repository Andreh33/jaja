import * as T from 'three';
import type {Ground} from '../ground';
import type {instrument} from '../sound';
import {assembly,recycle} from '../pistas-formas';
import {salaX,salaZ,salaYaw,salaWorld,salaLocal} from './bazar-entrada';
import type {sala} from './sala';

type Position={x:number;y:number;z:number};
const threshold=.103;
function door(side:number){
  const f=assembly();
  for(let i=0;i<11;i++)f.box(-side*(i+.5)*.158,1.66,0,.1581,2.77,.082,[0x632f22,0x743c26,0x69372a][i%3]);
  for(const height of [.41,1.07,2.51,2.96]){
    f.box(-side*.87,height,0,1.73,.112,.128,0x492522);
    for(const i of [1,4,7,10])f.box(-side*i*.158,height,.07,.031,.031,.018,0xbc8e48);
  }
  for(const d of [-1,1]){
    f.bar([-side*1.56,1.22,d*.132],[-side*1.56,1.79,d*.132],.024,0xc99856);
    for(const y of [1.22,1.79])f.box(-side*1.56,y,d*.083,.051,.056,.125,0x946735);
  }
  const leaf=f.mesh('Puerta de la sala',.57,.14);
  leaf.position.set(side*1.752,0,.026);
  return leaf;
}
export function discoteca(scene:T.Scene,ground:Ground,mobile:boolean,sound:Pick<ReturnType<typeof instrument>,'dance'>,open:()=>boolean){
  let room:ReturnType<typeof sala>|undefined,release:(()=>void)|undefined;
  const root=new T.Group();
  root.name='Vegas Bajas · Discoteca';root.position.set(salaX,threshold,salaZ);root.rotation.y=salaYaw;
  let left:ReturnType<typeof door>|undefined,right:ReturnType<typeof door>|undefined;
  let disposed=false,pending=false,retry=0,clock=0,angle=0;
  function enable(){
    if(release||disposed||!room||!open())return;
    release=ground.fixtures(colliders);root.visible=true;
  }
  let colliders:Parameters<Ground['fixtures']>[0]=[];
  function load(){
    pending=true;
    import('./sala').then(m=>{
      if(disposed)return;
      const walls=[
        {x:-4.91,z:-5.94,w:.08,d:11.92,h:4},
        {x:5.17,z:-5.94,w:.08,d:11.92,h:4},
        {x:.13,z:-11.91,w:10.08,d:.07,h:4},
      ];
      colliders=[...m.salaCajas,...walls].map(({x,z,w,d,h})=>({
        ...salaWorld(x,z),ry:salaYaw,y:threshold+h*.5,w,d,h,fixed:true,surface:'stone',color:'#302236'
      }));
      room=m.sala(mobile);root.add(room.group);
      if(root.visible)enable();
    }).catch(()=>{retry=performance.now()+3600}).finally(()=>{pending=false});
  }
  const inReach=(b:Position)=>b.y<3.12&&b.y>-.6&&(b.x-salaX)**2+(b.z-salaZ)**2<5.4**2;
  function update(dt:number,body:Position,players:readonly {pose:Position;online:boolean}[]=[]){
    const distance=(body.x-salaX)**2+(body.z-salaZ)**2;
    if(distance>48**2||!open()){
      if(root.parent&&root.visible){root.visible=false;release?.();release=undefined;sound.dance(0)}
      return;
    }
    if(!left||!right){left=door(-1);right=door(1);root.add(left,right);scene.add(root)}
    root.visible=true;
    if(!room&&!pending&&performance.now()>=retry)load();
    enable();
    const near=inReach(body)||players.some(p=>p.online&&inReach(p.pose));
    angle=T.MathUtils.damp(angle,near?1.54:0,near?8:3,dt);
    left.rotation.y=angle;right.rotation.y=-angle;
    if(!room)return;
    const {x,z}=salaLocal(body.x,body.z);
    const inside=x>-4.92&&x<5.18&&z<.1&&z>-11.94&&body.y<4;
    room.group.visible=inside||angle>.01||distance<12**2;
    const level=inside?.92:Math.max(0,1-Math.sqrt(distance)/21)*(.14+.24*angle);
    const beat=sound.dance(dt>0?level:0);
    clock=beat??clock+dt;
    if(room.group.visible)room.update(clock,dt);
  }
  return {update,ready:()=>!!release,dispose(){
    disposed=true;release?.();release=undefined;sound.dance(0);room?.dispose();recycle(root);
  }};
}
