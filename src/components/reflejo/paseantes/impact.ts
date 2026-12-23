import {Vector3} from 'three';
import type {Ground} from '../ground';
import type {motion} from './motion';
import type {Person,Rig} from './rig';

// Capsules follow the animated joints, including feet, hands and a fallen
// torso. Negative child denotes a tip offset along the local bone axis.
const shells=[
 [0,1,.169],[1,2,.172],[2,-1,.126,.159],
 [3,4,.075],[4,5,.058],[5,-1,.054,-.137],
 [6,7,.075],[7,8,.058],[8,-1,.054,-.137],
 [9,10,.095],[10,11,.073],[11,-1,.072,0,-.171],
 [12,13,.095],[13,14,.073],[14,-1,.072,0,-.171]
];
const a=new Vector3(),b=new Vector3(),axis=new Vector3();
const v=new Vector3(),nearest=new Vector3(),center=new Vector3();
const radial=new Vector3(),velocity=new Vector3(),line=new Vector3();
const touch=new Vector3(),sight=new Vector3();

function shell(rig:Rig,s:number[]){
 const [start,end,,lift,forward]=s;
 a.setFromMatrixPosition(rig[start]);
 if(end<0)b.set(0,lift,forward??0).applyMatrix4(rig[start]);
 else b.setFromMatrixPosition(rig[end]);
 axis.subVectors(b,a);
}
function sphere(origin:Vector3,dir:Vector3,c:Vector3,r:number){
 v.subVectors(c,origin);
 const d=v.dot(dir),k=v.lengthSq()-r*r;
 if(k<=0)return 0;
 return d>0&&d*d>=k?d-Math.sqrt(d*d-k):Infinity;
}
function capsule(origin:Vector3,dir:Vector3,r:number){
 v.subVectors(origin,a);
 const length=axis.length();
 if(length<.0001)return sphere(origin,dir,a,r);
 axis.multiplyScalar(1/length);
 const along=axis.dot(dir),offset=axis.dot(v);
 const A=1-along*along,B=v.dot(dir)-along*offset,C=v.lengthSq()-offset*offset-r*r;
 if(C<=0&&offset>=0&&offset<=length)return 0;
 const k=B*B-A*C;
 if(k>=0&&A>1e-8){
  const t=(-B-Math.sqrt(k))/A,y=offset+t*along;
  if(t>=0&&y>=0&&y<=length)return t;
 }
 return Math.min(sphere(origin,dir,a,r),sphere(origin,dir,b,r));
}

const pads=[[0,.21],[1,.211],[2,.14],[10,.118],[13,.118]];
// Resolve the strongest contact once per pair. Impulses are fed back into
// the ragdolls rather than teleporting joints through the terrain solver.
export function separate(falling:readonly Person[],figures:readonly ReturnType<typeof motion>[],dt:number){
 for(let i=0;i<falling.length;i++){
  const p=falling[i],left=figures[p.id];
  for(let j=0;j<i;j++){
   const q=falling[j],right=figures[q.id];
   if((p.body.x-q.body.x)**2+(p.body.z-q.body.z)**2>5)continue;
   let depth=0,nx=0,nz=0;
   for(const [k,r] of pads){
    const l=left.rig[k].elements;
    for(const [m,s] of pads){
     const u=right.rig[m].elements;
     const x=l[12]-u[12],y=l[13]-u[13],z=l[14]-u[14];
     const d=Math.hypot(x,y,z),penetration=r*p.scale+s*q.scale-d;
     if(penetration<=depth)continue;
     const horizontal=Math.hypot(x,z);
     nx=horizontal<.001?1:x/horizontal;
     nz=horizontal<.001?0:z/horizontal;
     depth=penetration;
    }
   }
   if(!depth)continue;
   const closing=(q.body.vx-p.body.vx)*nx+(q.body.vz-p.body.vz)*nz;
   const impulse=Math.min(3.1,Math.max(0,closing*.56+depth*Math.min(11,dt*450)));
   left.repel(nx*impulse,nz*impulse);
   right.repel(-nx*impulse,-nz*impulse);
  }
 }
}

export function hits(ground:Ground,people:readonly Person[],pose:(person:Person)=>Rig,
 launch:(person:Person,velocity:Vector3,point:Vector3)=>void){
 // The leading edge of a bulky object may touch an expanded capsule while
 // its centre line still ends on the near side of a thin wall or window.
 function shielded(from:Vector3,to:Vector3){
  const len=sight.subVectors(to,from).length();
  return len>.004&&ground.ray(from,sight.divideScalar(len),len,'aim',o=>o.part.solid!==false).length<len-.004;
 }
 function trace(origin:Vector3,dir:Vector3,limit:number,pad=0){
  if(!(limit>0)||dir.lengthSq()<1e-8)return Infinity;
  line.copy(dir).normalize();
  let best=Infinity;
  for(const person of people){
   if(pad>0&&person.stunned)continue;
   center.copy(person.body);center.y+=.77;
   if(sphere(origin,line,center,2.4+pad)>=Math.min(best,limit))continue;
   const rig=pose(person);
   for(const s of shells){
    shell(rig,s);
    const t=capsule(origin,line,s[2]*person.scale+pad);
    if(t>=limit||t>=best)continue;
    if(pad>0){
     touch.copy(origin).addScaledVector(line,t);
     // capsule() normalizes axis. Rebuild the segment before projecting.
     axis.subVectors(b,a);
     const f=v.subVectors(touch,a).dot(axis)/Math.max(1e-7,axis.lengthSq());
     nearest.copy(a).addScaledVector(axis,Math.max(0,Math.min(1,f)));
     if(shielded(origin,touch)||shielded(touch,nearest))continue;
    }
    best=t;
   }
  }
  return best;
 }
 function impact(point:Vector3,radius:number,energy:number,direction?:Vector3){
  if(!(radius>0)||!(energy>0))return 0;
  let count=0;
  for(const person of people){
   center.copy(person.body);center.y+=.77;
   if(point.distanceToSquared(center)>(radius+2.4)**2)continue;
   const rig=pose(person);
   let distance=Infinity;
   for(const s of shells){
    shell(rig,s);
    const f=v.subVectors(point,a).dot(axis)/Math.max(1e-7,axis.lengthSq());
    v.copy(a).addScaledVector(axis,Math.max(0,Math.min(1,f)));
    const d=v.distanceTo(point)-s[2]*person.scale;
    if(d<distance){distance=d;nearest.copy(v)}
   }
   if(distance>=radius)continue;
   // Trace back from the closest bone, so an intact wall still shields
   // someone on the other side when a pulse terminates on its face.
   if(direction){
    if(shielded(nearest,point))continue;
   }else if(distance>.1){
    const len=line.subVectors(point,nearest).length();
    line.divideScalar(len);
    if(ground.ray(nearest,line,len,'camera').length<len-.065)continue;
   }
   const power=Math.min(1.5,energy)*(1-Math.max(0,distance)/radius)**.72;
   if(power<.045)continue;
   radial.setFromMatrixPosition(rig[0]).sub(point);radial.y=0;
   if(radial.lengthSq()<1e-6)radial.set(Math.sin(person.id*2.4),0,Math.cos(person.id*2.4));
   radial.normalize();
   if(direction){
    // Near the impact axis the projectile dominates, at the edge the
    // expanding ring scatters bystanders to either side.
    radial.multiplyScalar(.26+.74*Math.max(0,distance)/radius);
    radial.x+=direction.x*.79;radial.z+=direction.z*.79;
    radial.normalize();
   }
   const mass=.98/person.scale;
   velocity.copy(radial).multiplyScalar((2.3+10*power)*mass);
   // A glancing impact also imparts sideways momentum. In a row
   // of walkers their differing stances fan out the trajectories.
   const side=(person.id%2===0?1:-1)*(.48+power*.77)*(.85+.15*Math.sin(person.yaw));
   velocity.x-=radial.z*side;velocity.z+=radial.x*side;
   velocity.y=(2.6+7.3*power+Math.max(0,direction?.y??0)*2.1)*mass;
   launch(person,velocity,nearest);count++;
  }
  return count;
 }
 return {trace,impact};
}
