import * as T from 'three';
import type { VehiclePose } from '../network/types';
import type { VehicleSpec } from './assembly';

export const tankSize = 50;
// National Gasóleo A, 22 Dec 2026 18:45 (Ballenoil / MITECO), in milli-euros.
export const dieselPrice = 1603;
export const priceLabel = '1,603 €/l';
type Point = {x:number;y:number;z:number};
type Car = {car:VehiclePose;spec:VehicleSpec};
type Sale = {payDiesel:(mills:number)=>boolean};
const {sin,cos,hypot,min,max}=Math;
const transform=(x:number,z:number,yaw:number,u:number,v:number)=>({x:x+u*cos(yaw)+v*sin(yaw),z:z+v*cos(yaw)-u*sin(yaw)});
// The blue dispenser by the wash bays and the two pumps on Calzada Romana.
const station=transform(3069.52,275.94,1.4119926706370742,-65.234,-8.291);
export const pumps=[
  transform(station.x,station.z,1.4119926706370742-.166,5.47,.834),
  ...[-25.239,-17.554].map(z=>transform(2910.15,1251.38,.1223,-32.42,z-.737)),
];
function gap(a:Point,b:{x:number;z:number}){return hypot(a.x-b.x,a.z-b.z)}
export function filler(e:Car){
  const {car:p,spec}=e;
  return {...transform(p.x,p.z,p.yaw,spec.width*.5,-spec.wheelbase*.47),y:p.y+.79};
}

// Time is scaled for a small map. Only cruise.step for the local driver's
// current car consumes fuel. Stationary NPC simulation never calls this.
export function consume(speed:number,gas:number,burnout:boolean,nitro:boolean,dt:number){
  const v=Math.abs(speed);
  if(!v&&!gas&&!burnout)return 0;
  return dt*(.001+v*(.00085+.000002*v*v)+Math.abs(gas)*.004+(burnout?.045:0)+(nitro?.06:0));
}

function nozzle(scene:T.Scene){
  const root=new T.Group();
  root.name='Manguera de gasóleo';
  const rubber=new T.MeshStandardMaterial({color:0x20232b,roughness:.8});
  const blue=new T.MeshStandardMaterial({color:0x20539c,roughness:.51});
  const steel=new T.MeshStandardMaterial({color:0xb6b8bf,metalness:.48,roughness:.35});
  const pipe=new T.CylinderGeometry(.026,.026,1,8);
  const links=new T.InstancedMesh(pipe,rubber,16);
  links.frustumCulled=false;
  root.add(links);
  const gun=new T.Group();
  root.add(gun);
  const block=new T.BoxGeometry();
  function part(m:T.Material,x:number,y:number,z:number,w:number,h:number,l:number,tilt=0){
    const piece=new T.Mesh(block,m);
    piece.position.set(x,y,z);piece.scale.set(w,h,l);piece.rotation.x=tilt;gun.add(piece);
  }
  part(blue,0,0,0,.082,.102,.249);
  part(rubber,0,-.076,.086,.055,.16,.058,-.37);
  part(rubber,0,-.125,-.018,.036,.018,.169);
  part(steel,0,-.084,-.014,.016,.018,.109,.34);
  part(rubber,0,-.08,-.102,.031,.102,.023);
  part(steel,0,.015,-.204,.034,.034,.179,.19);
  scene.add(root);
  const v=new T.Vector3(),a=new T.Vector3(),b=new T.Vector3(),up=new T.Vector3(0,1,0),link=new T.Object3D();
  return {
    show(start:Point,end:T.Vector3,rotation:T.Quaternion){
      gun.position.copy(end);gun.quaternion.copy(rotation);
      v.set(0,-.14,.134).applyQuaternion(rotation).add(end);
      a.copy(start);
      for(let i=0;i<links.count;i++){
        const f=(i+1)/links.count;
        b.copy(start).lerp(v,f);
        b.y=max(.17,b.y-3.85*f*(1-f));
        link.position.lerpVectors(a,b,.5);link.scale.y=b.distanceTo(a)+.002;
        link.quaternion.setFromUnitVectors(up,a.subVectors(b,a).normalize());
        link.updateMatrix();links.setMatrixAt(i,link.matrix);a.copy(b);
      }
      links.instanceMatrix.needsUpdate=true;
    },
    dispose(){
      root.removeFromParent();links.dispose();
      for(const obj of [block,pipe,rubber,blue,steel])obj.dispose();
    },
  };
}

export function forecourt(scene:T.Scene, body:Point, camera:T.Camera, wallet:Sale,
  vehicle:()=>Car|undefined, notify:(text:string)=>void, tanks=new Map<number,number>()){
  const level=(id:number)=>tanks.get(id)??tankSize;
  let pump:Point|undefined, filling=false,litres=0,paid=0,elapsed=0;
  let view:ReturnType<typeof nozzle>|undefined;
  const tip=new T.Vector3(),rotation=new T.Quaternion();
  function stop(){
    if(paid)notify('Repostaje · '+litres.toFixed(1)+' l · '+(paid/1000).toFixed(2)+' €');
    pump=undefined;filling=false;litres=paid=elapsed=0;view?.dispose();view=undefined;
  }
  function nearby(){
    if(Math.abs(body.y)>1.3)return;
    const site=pumps.find(p=>gap(body,p)<1.9);
    return site&&{...site,y:1.41};
  }
  const inReach=(car:Car)=>pump&&gap(filler(car),pump)<6.6&&gap(body,filler(car))<1.98;
  function cue(){
    if(!pump)return nearby()?'Coger manguera · '+priceLabel:'';
    if(filling)return 'Parar · '+litres.toFixed(1)+' l · '+(paid/1000).toFixed(2)+' €';
    const car=vehicle();
    return car&&inReach(car)?'Repostar · '+priceLabel:'Soltar manguera';
  }
  function use(){
    if(!pump){
      pump=nearby();
      if(!pump)return false;
      notify('Ve a la rueda trasera del conductor · '+priceLabel);return true;
    }
    const e=vehicle();
    if(filling||!e||!inReach(e)){stop();return true}
    if(level(e.car.id)>=tankSize){stop();notify('Depósito lleno');return true}
    filling=true;
    return true;
  }
  function frame(dt:number,allowed:boolean){
    if(!pump)return;
    const e=vehicle();
    if(!allowed||gap(body,pump)>6.7||Math.abs(body.y)>1.6){stop();return}
    if(filling&&(!e||!inReach(e))){stop();return}
    if(filling&&e){
      const p=e.car,spout=filler(e);
      rotation.setFromAxisAngle(tip.set(0,1,0),p.yaw+Math.PI*.5);
      tip.set(.267,0,0).applyAxisAngle(T.Object3D.DEFAULT_UP,p.yaw).add(spout);
      elapsed+=dt;
      while(elapsed+1e-9>=.05){
        elapsed=max(0,elapsed-.05);
        const amount=min(.2,tankSize-level(p.id));
        const total=Math.round((litres+amount)*dieselPrice);
        if(amount<=1e-8){stop();return}
        if(!wallet.payDiesel(total-paid)){stop();notify('Saldo insuficiente para seguir repostando');return}
        litres+=amount;paid=total;tanks.set(p.id,min(tankSize,level(p.id)+amount));
        if(tankSize-level(p.id)<1e-8){stop();return}
      }
    }else{
      camera.getWorldQuaternion(rotation);
      tip.set(.232,-.164,-.46).applyQuaternion(rotation).add(camera.getWorldPosition(new T.Vector3()));
    }
    (view??=nozzle(scene)).show(pump,tip,rotation);
  }
  return {cue,use,frame,stop,tanks,level,get holding(){return !!pump}};
}
