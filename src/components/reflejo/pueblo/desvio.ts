import type { Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import { valleyReady, type Valley } from '../vega/data';
import { lots, partition, failure } from '../vega/fracture';
import { FIRST_HOUSE } from '../network/wire';
import { firstBarrier } from '../vega/barriers';
import { gap, type XZ } from './sitios';

type Step = XZ & { y:number };
export type Walk = { path:Step[]; length:number };
export type Advice = 'brake'|'unsafe';
export type Diversion = (car:VehiclePose,goal:XZ,broken:ReadonlySet<number>)=>Walk|Advice|undefined;
const {sin,cos,hypot,abs}=Math;
const tables=new WeakMap<Valley,ReturnType<typeof lots>>();

// Recreate the fallen bays from their room keys, even on a newly joined
// client. Dust particles and detail settings never determine a taxi fare.
function fallen(data:Valley,broken:ReadonlySet<number>,goal:XZ){
  let index=tables.get(data);
  const debris:XZ[]=[],visited=new Set<number>();
  for(const key of broken){
    if(key<FIRST_HOUSE || key>=firstBarrier)continue;
    if(!index){index=lots(data);tables.set(data,index)}
    const row=index.find(key);
    if(!row||visited.has(row[4]))continue;
    visited.add(row[4]);
    const xy=row[6];
    let near=false;
    for(let i=0;i<xy.length;i+=2)
      if(hypot(xy[i]*.01-goal.x,xy[i+1]*.01-goal.z)<55){near=true;break}
    if(!near)continue;
    const plan=partition(row,index.starts[row[4]]);
    const loss=failure(plan,broken);
    for(const bay of plan.base){
      for(let i=0;i<plan.levels;i++)if(loss.gone.has(bay.key+i*plan.n)){
        debris.push(bay);
        break;
      }
    }
  }
  return debris;
}

// A stopped driver can choose either kerb before the blocked approach.
// Search only the last few metres. Prefer a straight walk; try the opposite
// pavement and short doglegs before declining an unsafe drop-off.
export function detour(ground:Ground,car:VehiclePose,goal:XZ,broken:ReadonlySet<number>,data=valleyReady()):Walk|Advice|undefined {
  const d=gap(goal,car);
  if(!data || !broken.size || d<10 || d>32)return;
  const rubble=fallen(data,broken,goal);
  const dx=(goal.x-car.x)/d,dz=(goal.z-car.z)/d;
  let blocked=0;
  for(const p of rubble){
    const u=p.x-car.x,v=p.z-car.z,along=u*dx+v*dz;
    // 1.69 m of scatter and the 2.85 m half-width of a town street.
    // A fallen frontage can block the kerb even if the centre is open.
    if(along>2.6 && along<d+1.4 && abs(u*dz-v*dx)<4.54)blocked++;
  }
  if(blocked<2)return;
  if(abs(car.speed)>=.83)return 'brake';
  const s=sin(car.yaw),c=cos(car.yaw);
  function step(x:number,z:number,y:number){
    const u=x-car.x,v=z-car.z;
    if(abs(u*c-v*s)<1.29 && abs(u*s+v*c)<2.78)return;
    for(const r of rubble)if((x-r.x)**2+(z-r.z)**2<1.92**2)return;
    const h=ground.footHeight(x,z,y);
    if(abs(h-y)>.32 || abs(h-car.y)>.96 || ground.inWater(x,z,h))return;
    if(ground.safe({x,y:h,z}))return {x,y:h,z};
  }
  for(const side of [-1,1]){
    const first=step(car.x+c*side*1.65-s*.42,car.z-s*side*1.65-c*.42,car.y);
    if(!first)continue;
    for(const drift of [0,2.4,-2.4,4.1,-4.1]){
      const path=[first];
      let length=0;
      const lane=(first.x-car.x)*dz-(first.z-car.z)*dx+drift;
      const lateral=Math.max(-3.2,Math.min(3.2,lane));
      const points=[[2.97,lane],[d-3.1,lane],[d,lateral]];
      let clear=true;
      for(const [along,cross] of points){
        const x=car.x+dx*along+dz*cross,z=car.z+dz*along-dx*cross;
        const start=path[path.length-1],len=hypot(x-start.x,z-start.z);
        const n=Math.ceil(len/.34);
        let y=start.y;
        for(let i=1;i<=n;i++){
          const p=step(start.x+(x-start.x)*i/n,start.z+(z-start.z)*i/n,y);
          if(!p){clear=false;break}
          y=p.y;
          if(i===n)path.push(p);
        }
        if(!clear)break;
        length+=len;
      }
      if(clear)return {path,length};
    }
  }
  return 'unsafe';
}

export function follow(walk:Walk,distance:number){
  const path=walk.path;
  for(let i=1;i<path.length;i++){
    const a=path[i-1],b=path[i],d=gap(a,b);
    if(distance<=d || i===path.length-1){
      const k=Math.min(1,distance/(d||1));
      return {x:a.x+(b.x-a.x)*k,z:a.z+(b.z-a.z)*k,y:a.y+(b.y-a.y)*k,
        angle:Math.atan2(b.x-a.x,b.z-a.z)};
    }
    distance-=d;
  }
  return {...path[0],angle:0};
}
