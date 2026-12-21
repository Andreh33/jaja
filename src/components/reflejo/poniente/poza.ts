import {p,Q,sides,type Frame} from '../city/kit';
import type {Ground,Body} from '../ground';
import * as T from 'three';
import {marbleMaterial,travertine,venera,waterDisk} from './pozaStone';
import {springField,thermalUniforms,pool,runningWater} from './pozaWater';
import {aerosols} from './pozaSteam';
import {baths,shrine,spout,lampKey,tau,lip,nozzle,basin} from './pozaPlan';

const marble=['stone','#ded0ac'] as const, tuf=['stone','#baa27e'] as const;
const blue=['tile','#295e63'] as const, ochre=['tile','#ca7741'] as const;
const bronze=['steel','#47675b'] as const, gilt=['gold','#bb8847'] as const;
const amber=['light','#ffc474'] as const;

function exedra(f:Frame){
 const shaft=-3.895;
 // A limestone drum carries the shell relief. Its backing and the jet are
 // independent repair targets, so damage to the surround leaves a working tap.
 f.box(0,.851,shaft,3.126,1.728,.732,tuf,{shape:'quayAshlar',group:shrine});
 const drum=f.pole(0,1.845,shaft,3.068,.703,blue,{shape:'disc',ry:-Q,rz:Q,group:shrine});
 const bead=f.trimOn(drum);
 bead.pole(0,1.845,-3.504,2.93,.105,gilt,{shape:'outerRing',ry:-Q,rz:Q});
 for(const s of sides){
  const x=s*1.799;
  const foot=f.box(x,.217,shaft,.957,.464,1.391,tuf,{shape:'saltSlab'});
  f.trimOn(foot).box(x,.488,shaft,.885,.136,1.104,p.salt,{shape:'saltSlab'});
  const column=f.pole(x,1.155,shaft,.659,1.319,marble,{shape:'doric'});
  const trim=f.trimOn(column);
  trim.pole(x,.915,shaft,.603,.056,bronze);
  for(let i=0;i<12;i++){
   const a=tau*i/12;
   trim.pole(x+.227*Math.cos(a),1.425,shaft+.227*Math.sin(a),.048,.694,p.limestone);
  }
  f.pole(x,1.864,shaft,.92,.349,tuf,{shape:'acanthus'});
  const returnWall=f.box(2.635*s,.473,-3.633,1.144,1.011,.646,p.sand,{shape:'quayAshlar',ry:-s*.39});
  const t=f.trimOn(returnWall);
  t.box(2.64*s,.998,-3.63,1.195,.132,.737,marble,{shape:'saltSlab',ry:-s*.39});
 }
 for(let i=0;i<15;i++){
  const t=Math.PI*(i+.5)/15,x=Math.cos(t),y=Math.sin(t),rz=t-Q;
  const key=i===7;
  const block=f.box(1.812*x,1.922+1.812*y,shaft,.382,key?.761:.612,key?.964:.847,i%3?tuf:p.sand,{shape:'saltSlab',rz});
  const rim=f.trimOn(block);
  const z=key?-3.393:-3.448;
  rim.box(1.763*x,1.922+1.763*y,z,.354,.241,.045,i%2?blue:p.teal,{rz});
  rim.box(1.763*x,1.922+1.763*y,z+.032,.123,.123,.021,i%4?marble:ochre,{rz:rz+Q*.5});
  for(const s of sides){
   const r=1.763+s*.124;
   rim.box(r*x,1.922+r*y,z+.006,.367,.037,.046,gilt,{rz});
  }
 }
 for(const s of sides){
  f.box(0,1.885+s*.054,-3.484+s*.014,3.23,.093,.125,bronze,{solid:false,group:shrine});
 }
 const plate=f.box(0,lip,-3.454,1.161,.949,.202,marble,{shape:'plaque',group:spout});
 const boss=f.trimOn(plate);
 boss.pole(0,lip,-3.305,.665,.144,bronze,{shape:'outerRing',ry:-Q,rz:Q});
 boss.pole(0,lip,-3.247,.456,.067,gilt,{shape:'terraDrum',ry:-Q,rz:Q});
 const tube=f.pole(0,lip,(nozzle-3.328)/2,.183,3.328+nozzle,bronze,{ry:-Q,rz:Q,group:spout});
 const fitting=f.trimOn(tube);
 for(const offset of [.025,.131,.559,.603])fitting.pole(0,lip,nozzle-offset,.232,.054,gilt,{shape:'outerRing',ry:-Q,rz:Q});
 fitting.pole(0,lip,nozzle+.003,.146,.015,p.iron,{ry:-Q,rz:Q});
 for(const side of sides){
  fitting.box(side*.169,lip+.068,-2.974,.145,.092,.448,bronze,{ry:side*.396,shape:'saltSlab'});
  fitting.orb(side*.174,lip+.09,-2.785,.083,.086,.092,gilt);
 }
}

function offerings(f:Frame){
 for(const s of sides){
  const x=2.634*s,z=-2.342,h=s>0?1.044:.827;
  const plinth=f.pole(x,h/2,z,.778,h,p.sand,{shape:'doric'});
  const cap=f.trimOn(plinth);
  cap.pole(x,h-.087,z,.657,.125,bronze,{shape:'outerRing'});
  cap.box(x,h,z,.799,.109,.734,marble,{shape:'saltSlab',ry:-s*.212});
  const bowl=f.pole(x,h+.119,z,.487,.13,p.terracotta,{shape:'terraDrum',group:lampKey+s});
  const t=f.trimOn(bowl);
  t.pole(x,h+.157,z,.501,.059,gilt,{shape:'outerRing'});
  t.pole(x,h+.183,z,.421,.011,p.iron);
  for(let i=0;i<5;i++){
   const a=tau*i/5;
   t.orb(x+.176*Math.cos(a),h+.16,z+.176*Math.sin(a),.078,.063,.078,p.gold);
  }
  f.orb(x,h+.24,z,.092,.116,.084,amber,{solid:false,group:lampKey+s});
  const u=s*(s<0?3.919:4.209),v=s<0?.884:-.337;
  const bench=f.box(u,.161,v,.962,.344,1.753,p.sand,{shape:'saltSlab',ry:-s*.23});
  const edge=f.trimOn(bench);
  edge.box(u,.348,v,1.005,.098,1.799,marble,{shape:'saltSlab',ry:-s*.23});
  for(let i=0;i<7;i++){
   const q=(i-3)*.214;
   edge.box(u-s*.468-s*q*.219,.216,v+q*.974,.047,.165,.197,i%2?blue:ochre,{ry:-s*.23});
  }
  const vase=f.box(u,.839,v,.523,.895,.51,p.terracotta,{shape:'amphora',ry:s*.724});
  const decoration=f.trimOn(vase);
  decoration.pole(u,.591,v,.337,.044,blue,{shape:'outerRing'});
  f.box(u-s*.061,.614,v+.524,.373,.459,.37,s<0?blue:p.clay,{shape:'urnPot'});
  f.box(u+s*.141,.583,v-.568,.333,.395,.332,ochre,{shape:'urn'});
  // Bronze offerings and scattered sherds on the intact ledge.
  for(let i=0;i<9;i++){
   const a=i*2.4,r=.038*i;
   const ox=u+s*.303+.062*Math.cos(a),oz=v+r*Math.sin(a);
   edge.pole(ox,.406+i*.001,oz,.055+(i%3)*.013,.009,i%3?gilt:bronze);
  }
 }
 for(let i=0;i<14;i++){
  const a=i*2.39996,u=i%2===0?-3.742:3.388;
  f.box(u+.45*Math.cos(a),.042,2.386+.496*Math.sin(a),.098+.118*(i%4)/4,.069,.172,
   i%3?marble:p.clay,{shape:'saltSlab',ry:a,solid:false});
 }
}

export function poza(frame:Frame){
 const f=frame.at(baths.x,baths.y,baths.z,1);
 exedra(f);
 offerings(f);
 const count=48;
 for(let i=0;i<count;i++){
  const a=basin(tau*i/count,1.076),b=basin(tau*(i+1)/count,1.076);
  f.box((a.x+b.x)*.5,.063,(a.z+b.z)*.5,Math.hypot(a.x-b.x,a.z-b.z)+.053,.156,.186,p.salt,
   {fixed:true,shape:'saltSlab',ry:-Math.atan2(b.z-a.z,b.x-a.x)});
 }
}

function buildBath(){
 const root=new T.Group();
 root.name='Termas · vaso de calcita';
 root.position.set(baths.x,baths.y,baths.z);
 root.rotation.y=Q;
 const field=springField();
 const u=thermalUniforms(field);
 const marble=marbleMaterial(field,u.bathTime);
 const relief=new T.Mesh(venera(),marble),rock=new T.Mesh(travertine(),marble);
 relief.receiveShadow=rock.receiveShadow=true;
 const water=new T.Mesh(waterDisk(),pool(u));
 const stream=runningWater(u),steam=aerosols(u);
 root.add(rock,water,relief,stream,steam);
 return {
  root,u,relief,stream,
  dispose(){
   root.removeFromParent();
   for(const mesh of [water,stream,rock,relief,steam])mesh.geometry.dispose();
   marble.dispose();water.material.dispose();stream.material.dispose();steam.material.dispose();
   field.dispose();
  }
 };
}

function inCave(p:{x:number;y:number;z:number}){
 if(p.x< -208.6||p.x> -172.9||p.y<3.48||p.y>14.45)return false;
 const d=Math.abs(p.z-baths.z);
 return p.x< -189?d<9.3:p.x< -184.5?d<5.29&&p.y<11.85:d<3.4&&p.y<9.93;
}

export function springs(scene:T.Scene,ground:Ground){
 const working=(key:string)=>ground.groups.get(key)?.every(p=>!p.dead)??false;
 let bath:ReturnType<typeof buildBath>|undefined;
 let disposed=false;
 return {
  update(dt:number,time:number,body:Body,camera:T.PerspectiveCamera,night:number,wet:number){
   void dt;void wet;
   if(disposed)return;
   if(!inCave(camera.position)&&!inCave(body)){
    if(bath)bath.root.visible=false;
    return;
   }
   if(!bath){
    bath=buildBath();
    scene.add(bath.root);
   }
   const {u,root,stream,relief}=bath;
   root.visible=true;
   u.bathTime.value=time;
   u.night.value=night;
   stream.visible=working(spout);
   relief.visible=working(shrine);
   u.jet.value=+stream.visible;
   u.fan.value=+relief.visible;
   u.oil.value.set(+working(lampKey+'-1'),+working(lampKey+'1'));
   const step=u.stepPulse.value;
   if(body.y<4.2&&body.y>3.9&&time-step.z>.391&&Math.hypot(body.vx,body.vz)>.44){
    const x=baths.z-body.z,z=body.x-baths.x;
    if((x/3.15)**2+(z/2.5)**2<1)step.set(x,z,time);
   }
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   bath?.dispose();
  }
 };
}
