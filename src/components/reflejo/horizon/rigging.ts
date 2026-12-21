import * as T from 'three';
import { sea } from '../ground';
import { finish, turn, type Point } from './batch';
import { fasts, offset } from './berths';
import { Frame } from './frame';
import { marine, salt } from './hulls';
import type { Tack } from './skiff';

function fender(f:Frame,bright:boolean,compact:boolean) {
  const end=bright?marine:0x181e21;
  const tyre=bright?salt:0x373c3b;
  f.beam([0,0,0],[0,-.112,-.087],.009,0xcac0a6,finish.oak,.009,5);
  const c=f.at(0,-.053,-.095);
  const rings=[
    [.027,.019,end],[.078,.041,end],[.108,.069,end],[.125,.074,tyre],[.286,.074,tyre],
    [.311,.068,end],[.343,.041,end],[.354,.009,end],
  ];
  for(let i=1;i<rings.length;i++) {
    const [y,r,color]=rings[i];
    const [h,a]=rings[i-1];
    c.beam([0,-h,0],[0,-y,0],a,color,finish.metal,r,compact?6:9,i===1||i===rings.length-1);
  }
  if(!compact) for(const h of [.147,.251])
    c.beam([0,-h,0],[0,-h-.011,0],.078,tyre,finish.enamel,.078,9);
}

/** Store line and fender vertices after the hull. A small sub-buffer can
 * articulate both ends without scene nodes or draw calls per rope link. */
export function rig(f:Frame,tack:Tack,style:number,compact:boolean) {
  const ropes:{ start:number; rest:T.Vector3; length:number; source:T.Vector3 }[]=[];
  const bumpers:{ start:number; end:number; pivot:T.Vector3 }[]=[];
  const spans=compact?8:13;
  const sides=compact?4:6;
  const from=f.b.length;
  f.b.near(()=>{
    for(const [i,tie] of tack.ties.entries()) {
      const pin=fasts[i];
      const p=new T.Vector3(...tie), q=new T.Vector3(pin[0],pin[1]-sea,pin[2]-offset);
      const axis=new T.Vector3().subVectors(q,p);
      const len=axis.length()+.045;
      const up=new T.Vector3(0,1,0);
      const across=new T.Vector3().crossVectors(axis,up).normalize();
      up.crossVectors(across,axis).normalize();
      ropes.push({start:f.b.length,rest:q,length:len,source:new T.Vector3(...pin)});
      f.b.grid(sides,spans,(a,b)=>{
        const t=a/sides*turn,v=b/spans;
        const radius=.0138;
        const xyz:Point=[
          p.x+axis.x*v+radius*(across.x*Math.cos(t)+up.x*Math.sin(t)),
          p.y+axis.y*v+radius*(across.y*Math.cos(t)+up.y*Math.sin(t)),
          p.z+axis.z*v+radius*(across.z*Math.cos(t)+up.z*Math.sin(t)),
        ];
        return [xyz,style%2?0xa38b6c:0xc2b39a,.76+.19*Math.cos(t)];
      },finish.oak);
    }
    for(const at of tack.fenders){
      const start=f.b.length;
      fender(f.at(...at),style%2===0,compact);
      bumpers.push({start,end:f.b.length,pivot:new T.Vector3(...at)});
    }
  });
  const count=f.b.length-from;
  return (mesh:T.Mesh,yaw:number,quay:T.Vector3)=>{
    const attr=mesh.geometry.getAttribute('position') as T.BufferAttribute;
    const pos=attr.array;
    const rest=pos.slice(3*from,3*(from+count));
    attr.setUsage(T.DynamicDrawUsage);
    const inverse=new T.Quaternion(), frame=new T.Quaternion().setFromAxisAngle(new T.Vector3(0,1,0),yaw);
    const q=new T.Vector3();
    for(const line of ropes)line.source.applyQuaternion(frame).add(quay);
    return (t:number,wind:number)=>{
      inverse.copy(mesh.quaternion).invert();
      for(const [i,line] of ropes.entries()) {
        q.copy(line.source).sub(mesh.position).applyQuaternion(inverse);
        const tie=tack.ties[i];
        const d2=(q.x-tie[0])**2+(q.y-tie[1])**2+(q.z-tie[2])**2;
        // The small-sag catenary tends continuously to a taut line as the
        // hull drifts away from its cleat. The other end remains world-fixed.
        const sag=Math.min(.287,Math.sqrt(Math.max(0,line.length**2-d2)*.1875));
        q.sub(line.rest);
        for(let j=0;j<=spans;j++) {
          const u=j/spans;
          const dx=q.x*u,dy=q.y*u-4*sag*u*(1-u),dz=q.z*u;
          for(let k=0;k<=sides;k++) {
            const index=(line.start+j*(sides+1)+k)*3;
            const source=index-3*from;
            pos[index]=rest[source]+dx;
            pos[index+1]=rest[source+1]+dy;
            pos[index+2]=rest[source+2]+dz;
          }
        }
      }
      for(const [i,body] of bumpers.entries()) {
        const angle=Math.sin(t*2.07+i)*.082*wind-mesh.rotation.z*.78;
        const roll=.061+(.043+.012*wind)*Math.sin(t*1.72+i*.91)-mesh.rotation.x*.66;
        const c=Math.cos(angle),s=Math.sin(angle),u=Math.cos(roll),v=Math.sin(roll);
        const p=body.pivot;
        for(let j=body.start*3;j<body.end*3;j+=3){
          const k=j-3*from;
          const x=rest[k]-p.x,y=rest[k+1]-p.y,z=rest[k+2]-p.z;
          const h=y*u-z*v;
          pos[j]=x*c-h*s+p.x;
          pos[j+1]=x*s+h*c+p.y;
          pos[j+2]=z*u+y*v+p.z;
        }
      }
      attr.clearUpdateRanges();
      attr.addUpdateRange(from*3,count*3);
      attr.needsUpdate=true;
    };
  };
}
