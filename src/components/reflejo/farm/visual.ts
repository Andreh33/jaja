import type { Scene } from 'three';
import type { Ground, Body } from '../ground';
import type { Design } from '../casa/plan';
import type { figure } from '../figures';
import { at, distance, fruit, orea, type Point } from './land';
import { horse, type HorseLook, type HorsePose } from './horse';
import { blanketRack, homestead, marketBox, plants } from './yard';
import type { Estate } from './protocol';

type Site = {
  building:ReturnType<typeof homestead>;
  garden?:ReturnType<typeof plants>;
  design:Design;
  clear:()=>void;
  marker:string;
  harvest:string;
  active:boolean;
};
type Rig = ReturnType<typeof horse> & {mark:string;last:number;pose:HorsePose;bob:number};
export type PlayerModel=ReturnType<typeof figure>;
export type Sound=(type:'wood'|'stone'|'water'|'bell'|'restore'|'foot'|'swoop',pan:number,volume:number,pitch?:number)=>void;

export function landscape(scene:Scene,ground:Ground,body:Body,mobile:boolean,sound:Sound) {
  const sites=new Map<string,Site>(),rigs=new Map<string,Rig>();
  let box:ReturnType<typeof marketBox>|undefined,frame=0,roofBeat=0;
  let rack:ReturnType<typeof blanketRack>|undefined;
  function clear(site:Site) {
    site.clear();site.building.dispose();site.garden?.dispose();
  }
  function begin(sold:boolean,delivered:boolean,home?:Point) {
    frame++;
    for(const site of sites.values())site.active=false;
    for(const [key,rig] of rigs) {
      if(frame>rig.last+16) {rig.dispose();rigs.delete(key);}
      else rig.root.visible=false;
    }
    const show=sold&&distance(body,fruit)<75;
    if(show&&!box){box=marketBox();scene.add(box.root);}
    else if(!show&&box){box.dispose();box=undefined;}
    const where=!delivered?undefined:distance(body,orea)<73?at(orea,-3.3,-7.2):
      home&&distance(body,home)<73?at(home,-17.07,-10.9):undefined;
    if(rack&&(!where||distance(rack.root.position,where)>.01)){rack.dispose();rack=undefined;}
    if(where&&!rack){rack=blanketRack(where);scene.add(rack.root);}
  }
  function estate(key:string,point:Point,plot:number,design:Design,roof:Estate['roof'],stages:Estate['stages'],dt:number,epoch:number,raining:boolean) {
    const d=distance(point,body);
    let site=sites.get(key);
    if(d>(site?209:154))return;
    const mark=[plot,point.x,point.z,roof].join('/');
    if(!site||site.marker!==mark||site.design!==design){
      if(site)clear(site);
      const building=homestead(point,plot,design,roof);
      const release=ground.fixtures(building.parts);
      scene.add(building.root);
      site={building,design,clear:release,marker:mark,harvest:'',active:true};
      sites.set(key,site);
    }
    site.active=true;
    const harvest=stages.join(',');
    if(harvest!==site.harvest) {
      site.garden?.dispose();site.garden=plants(point,stages);
      scene.add(site.garden.root);site.harvest=harvest;
    }
    if(d<48)site.building.tick(dt,epoch/1000);
    if(roof!=='none'&&raining&&epoch>roofBeat) {
      const covered=roof==='stables'?{x:point.x-23.5,z:point.z-13.1}:{x:point.x+30.4,z:point.z+3.83};
      const near=distance(body,covered);
      if(near<9) {
        roofBeat=epoch+65+Math.random()*190;
        sound('water',Math.random()-.5,.091*(1-near/10),1.25+Math.random()*.6);
      }
    }
  }
  function finish() {
    for(const [key,site] of sites)if(!site.active){clear(site);sites.delete(key);}
  }
  function mount(key:string,look:HorseLook,pose:HorsePose,dt:number,time:number,playing:boolean) {
    const d=distance(body,pose);
    if(d>(mobile?63:103))return 0;
    const mark=[look.breed,look.name,look.blanket,look.brushed].join('/');
    let rig=rigs.get(key);
    if(!rig||rig.mark!==mark){
      rig?.dispose();
      rig=Object.assign(horse(look,mobile),{mark,last:frame,pose,bob:0});
      scene.add(rig.root);
      rigs.set(key,rig);
    }
    rig.root.visible=true;rig.last=frame;rig.pose=pose;
    const volume=playing?Math.max(0,1-d/17):0;
    rig.bob=rig.update(ground,pose,dt,time,volume?i=>{
      const hard=ground.floorSound(pose.x,pose.z,pose.y)!=='earth' && !(pose.x>350&&ground.extension?.paving?.(pose.x,pose.z)===0);
      sound(hard?'stone':'wood',i<2?-.18:.18,(hard?.26:.19)*volume,(i%2?.96:.81)+Math.min(.11,pose.speed*.014));
    }:undefined);
    return rig.bob;
  }
  function rider(model:PlayerModel,pose:HorsePose,bob:number,dt:number,time:number,progress:number) {
    model.root.visible=true;
    model.root.position.set(pose.x,pose.y+1.566+bob,pose.z);
    model.root.rotation.set(0,pose.yaw,0,'YXZ');
    model.pilot(dt,pose.turn,time,'horse',false,progress);
  }
  function obstacles() {
    const points:HorsePose[]=[];
    for (const rig of rigs.values()) if(frame===rig.last&&distance(body,rig.pose)<60)points.push(rig.pose);
    return points;
  }
  function dispose() {
    rack?.dispose();rack=undefined;
    box?.dispose();box=undefined;
    for(const site of sites.values())clear(site);
    for(const rig of rigs.values())rig.dispose();
    rigs.clear();sites.clear();
  }
  return {begin,estate,finish,mount,rider,obstacles,dispose};
}
