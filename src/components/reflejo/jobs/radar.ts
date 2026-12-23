import { Group, type Scene } from 'three';
import type { Place } from '../city';
import type { Ground } from '../ground';
import { assembly, recycle } from '../pistas-formas';
import { checkpointSites } from '../vehicles/checkpoints';
import type { Target } from '../vehicles/force-impact';

export function patrolRoute(origin: Place, random = Math.random): Place[] {
  const town = origin.zone === 'Montijo' ? 0 : 1;
  const posts = [...checkpointSites[town]];
  const route: Place[] = [];
  for (let i=0; i<2; i++) {
    const [post]=posts.splice(Math.floor(random()*posts.length),1);
    route.push({id:'vega-radar-'+town+'-'+post.street, name:post.street,
      zone:origin.zone, hint:'Control de velocidad', x:post.x,z:post.z,yaw:post.yaw});
  }
  return route;
}

function tripod() {
  const group=new Group(), legs=assembly(),head=assembly();
  for(let n=0;n<3;n++) {
    const x=Math.sin(n*2*Math.PI/3)*.51,z=Math.cos(n*2*Math.PI/3)*.51;
    legs.bar([x,.04,z],[0,1.08,0],.028,0xbfb9ae,8,.042);
    legs.bar([x,0,z],[x,.16,z],.05,0x293340);
  }
  for(const z of [-2,2]) {
    legs.box(0,.026,z,.34,.052,.34,0x28313a);
    legs.bar([0,.045,z],[0,.52,z],.14,0xff6826,15,.033);
    for(const y of [.15,.34])legs.bar([0,y,z],[0,y+.082,z],.155-y*.222,0xf6f5f2,15,.137-y*.222);
  }
  legs.box(0,1.08,0,.24,.082,.23,0x212633);
  head.box(0,0,0,.33,.23,.33,0x233141);
  head.box(0,.133,0,.352,.05,.38,0xc0e854);
  head.bar([0,0,.133],[0,0,.209],.084,0x151925,16);
  head.bar([0,0,.209],[0,0,.222],.064,0x5ca4b4,16);
  head.box(0,0,-.17,.23,.13,.024,0x72d8ce);
  const pivot=head.mesh('Lector de velocidad');
  pivot.position.y=1.228;
  group.add(legs.mesh('Trípode de Policía Local'),pivot);
  return {group,pivot};
}

export function radar(scene: Scene,ground: Ground,traffic:()=>Iterable<Target>) {
  let stand:ReturnType<typeof tripod>|undefined;
  let age=0, sample=0, speed=0;
  const seen=new Set<number>();
  function reset(){
    if(stand)stand.group.visible=false;
    age=sample=speed=0;
    seen.clear();
  }
  function tick(dt:number,post:Place) {
    stand??=tripod();
    if(!stand.group.parent)scene.add(stand.group);
    const {group,pivot}=stand;
    group.visible=true;
    group.position.set(post.x,ground.surfaceHeight(post.x,post.z,0),post.z);
    group.rotation.y=post.yaw;
    age+=dt;
    pivot.rotation.y=-.3+Math.sin(age*1.35)*.48;
    sample-=dt;
    if(sample>0)return;
    sample=.16;
    const c=Math.cos(post.yaw),s=Math.sin(post.yaw);
    for(const car of traffic()){
      const x=car.x-post.x,z=car.z-post.z;
      // Only a passing vehicle in the monitored street counts. Parked
      // vehicles and traffic crossing on a different road do not.
      if(Math.abs(x*c-z*s)>9||Math.abs(x*s+z*c)>25||Math.abs(Math.cos(car.yaw-post.yaw))<.84||
        Math.abs(group.position.y-car.y)>2||!car.speed||Math.abs(car.speed)<1.5)continue;
      speed=Math.round(Math.abs(car.speed)*3.6);
      seen.add(car.id);
    }
  }
  return {
    tick,reset,
    status(){return {speed,count:seen.size}},
    dispose(){if(stand)recycle(stand.group);stand=undefined},
  };
}
