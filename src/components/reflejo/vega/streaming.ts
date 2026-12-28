import type { PerspectiveCamera } from 'three';

type Point={x:number;z:number};

// Use a short baseline in metres rather than a single frame: millimetre
// corrections from a room or a parked car should not steer the queue.
export function streetLead(mobile:boolean,stops:readonly Point[]){
  let a=Infinity,b=Infinity,since=0;
  let lookX=0,lookZ=0;
  const max=mobile?32:52,base=mobile?12:20;
  const lead={x:0,z:0,length:0};
  function sample(x:number,z:number,now:number,onboard:boolean,camera?:PerspectiveCamera){
    // The camera is already posed for this frame. Its horizontal projection
    // naturally loses influence when looking down from a high vantage point.
    // Ignore a distant cover camera or an old pose during a map jump.
    if(camera&&(camera.position.x-x)**2+(camera.position.z-z)**2<96**2){
      lookX=-camera.matrixWorld.elements[8];
      lookZ=-camera.matrixWorld.elements[10];
    }else lookX=lookZ=0;
    const dx=x-a,dz=z-b,dt=now-since;
    const moved=Math.hypot(dx,dz);
    if(moved<1 && dt>=0 && dt<.5)return lead;
    a=x;b=z;since=now;
    // Drop a sample on a map jump, save load or suspended tab. A new
    // direction will be available after the next metre of actual travel.
    if(moved<1 || moved>=45 || dt<=0 || dt>4 || moved/dt>130){
      lead.x=lead.z=lead.length=0;
      return lead;
    }
    let ux=dx/moved,uz=dz/moved;
    let distance=Math.min(max,Math.max(base,moved/dt*(mobile?1:1.35)));
    if(onboard){
      // Station entrances sit off the track. As the train slows, use the
      // upcoming platform instead of extrapolating past the doors.
      let nearest=360;
      for(const stop of stops){
        const sx=stop.x-x,sz=stop.z-z,d=Math.hypot(sx,sz);
        if(d>0 && d<nearest && sx*dx+sz*dz>0){
          nearest=d;ux=sx/d;uz=sz/d;
        }
      }
      if(nearest<360)distance=Math.min(max,nearest);
    }
    lead.x=distance*ux;lead.z=distance*uz;lead.length=distance;
    return lead;
  }
  // Only rank within a loading band. Looking back in a fast car can
  // advance a visible block without starving the road under the wheels.
  function priority(dx:number,dz:number,dist:number){
    return dist-.34*(dx*lookX+dz*lookZ)-.20*(dx*lead.x+dz*lead.z)/max;
  }
  function approaching(dx:number,dz:number,range:number){
    return lead.length>0&&(dx-lead.x)**2+(dz-lead.z)**2<range*range;
  }
  return {sample,max,priority,approaching};
}
