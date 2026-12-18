import { Group, Vector3, type Scene, type WebGLRenderer } from 'three';
import type { Workshop } from './studio';
import { Coachwork, type Shop } from './vehicles-kit';
import { body, dimensions, finishes } from './vehicles-body';
import { badges, plates, schoolLivery } from './vehicles-markings';
import { lights } from './vehicles-optics';
import { fittings } from './vehicles-details';
import { cabin } from './vehicles-cabin';
import { practice } from './vehicles-drive';
import { wheels } from './vehicles-wheels';

// Front +X, driver on -Z, centre of footprint at the origin. No external
// model loaders are required. The Workshop owns all buffers and textures.
function assemble(shop:Shop,s:Workshop,wheelAngle?:()=>number){
  const car=new Group();
  car.name=shop==='agora'?'Ágora · Golf VII':'Autos RS · Kuga';
  car.userData.driverHeight=shop==='agora'?1.30:1.372;
  s.external.add(car);
  const c=new Coachwork(s,'vehicle/'+shop+(wheelAngle?'/street':''));
  const road=!!wheelAngle;
  const m=dimensions(shop),f=finishes(c,shop,road);
  body(c,m,f,road);
  const tyres=wheels(c,car,shop,m,f,wheelAngle);
  lights(c,m,f,road);
  plates(c,m,f,road);
  badges(c,m,f,road);
  fittings(c,m,f,road);
  const steering=road?undefined:cabin(c,car,m,f);
  if(m.golf)schoolLivery(c,m,f);
  else if(!road){
    s.turns.push(()=>{
      f.led.emissiveIntensity=.311+4.38*s.action('autos-rs-montijo');
    });
  }
  c.finish(car);
  return {car,m,f,tyres,steering};
}

export function createShowcaseCar(shop:Shop,s:Workshop,wheelAngle?:()=>number):Group{
  return assemble(shop,s,wheelAngle).car;
}

export function drivingTest(s:Workshop,p:Group):void{
  const {car,m,f,tyres,steering}=assemble('agora',s);
  p.add(car);
  s.tracking.set('autoescuela-agora',car);
  practice(s,car,m,f,tyres,steering);
}

// Reuse world-space vectors when looking from the seat. The local head
// position follows the real steering manoeuvre and the showroom turntable.
const sightLines=new WeakMap<Group,{eye:Vector3;target:Vector3;fov:number}>();
export function driverView(car:Group,aspect=1.6){
  const view=sightLines.get(car)??{eye:new Vector3(),target:new Vector3(),fov:81};
  sightLines.set(car,view);
  const wide=Math.max(0,Math.min(1,(aspect-.61)/.72));
  const yaw=.024+.106*wide;
  const h=car.userData.driverHeight;
  const x=-.095,z=-.437;
  view.fov=95-14*wide;
  car.updateWorldMatrix(true,false);
  view.eye.set(x,h,z).applyMatrix4(car.matrixWorld);
  view.target.set(x+Math.cos(yaw),h-.31,z+Math.sin(yaw)).applyMatrix4(car.matrixWorld);
  return view;
}

// Keep additional cabin detail out of street renders. Accessors are
// registered per car rather than attaching a scene controller to userData.
const cockpitViews=new WeakMap<Group,(active:boolean)=>void>();
export function setCockpit(car:Group,active:boolean){
  cockpitViews.get(car)?.(active);
}

const mirrors=new WeakMap<Group,(renderer:WebGLRenderer,scene:Scene,t:number)=>void>();
export function updateCarMirrors(car:Group,renderer:WebGLRenderer,scene:Scene,t:number){
  mirrors.get(car)?.(renderer,scene,t);
}
