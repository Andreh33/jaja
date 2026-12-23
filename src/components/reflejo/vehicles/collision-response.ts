import type {Hull} from '../contact';

type Body = {x:number; z:number; w:number; l:number; s:number; c:number};

// Sliding tyres dissipate energy with distance. Use the same deceleration
// and vector cap for stopped traffic and unoccupied cars, in either gear.
export const slideDeceleration=12, maxSlideSpeed=18;
export function slideRatio(speed:number,seconds:number){
  return speed>0?Math.max(0,1-slideDeceleration*seconds/speed):0;
}

export function blockedSlide(ground:import('../ground').Ground,x:number,z:number,y:number,s:number,c:number,w:number,d:number){
  const extension=ground.extension;
  if(extension&&x>350)for(let i=-1;i<=1;i++){
    const a=x+i*s*d,b=z+i*c*d;
    if(extension.blocked(a+c*w,b-s*w,y+.19)||extension.blocked(a-c*w,b+s*w,y+.19))return true;
  }
  return false;
}

// Mass in kg and inverse yaw inertia for rectangular footprints. Only use
// dimensions already present on each vehicle, including custom traffic.
function mass(w:number,l:number) {
  if(Math.max(w,l)>4)return 10800;
  if(Math.min(w,l)<.58)return 310;
  return Math.max(1040,Math.min(2400,4*w*l*178));
}

/** The normal points from the struck vehicle to the driver. Work at the
 * midpoint of the shared contact patch instead of applying every hit at
 * the centre of mass. This makes the sign of a tail spin depend on which
 * corner was clipped, including collisions at oblique angles. */
export function resolveImpact(a:Body,b:Hull,nx:number,nz:number,vx:number,vz:number,spin:number){
  const closing=-(vx*nx+vz*nz);
  if(closing<=.3)return;
  const dx=b.centerX-a.x,dz=b.centerZ-a.z;
  const offset=dz*nx-dx*nz;
  const edgeA=a.w*Math.abs(a.c*nz+a.s*nx)+a.l*Math.abs(a.c*nx-a.s*nz);
  const edgeB=b.across*Math.abs(b.v*nx-b.u*nz)+b.along*Math.abs(b.u*nx+b.v*nz);
  const armA=(Math.max(-edgeA,offset-edgeB)+Math.min(edgeA,offset+edgeB))*.5;
  const armB=armA-offset;
  const invA=1/mass(a.w,a.l),invB=1/mass(b.across,b.along);
  const ia=3*invA/(a.w*a.w+a.l*a.l);
  const ib=3*invB/(b.across*b.across+b.along*b.along);
  const approach=Math.max(0,closing-spin*armA);
  if(approach<=.3)return;
  const bounce=Math.min(.29,.026*approach);
  const impulse=(1+bounce)*approach/(invA+invB+armA*armA*ia+armB*armB*ib);
  const friction=Math.min(.14*impulse,Math.max(-.14*impulse,(vx*nz-vz*nx)/(invA+invB)));
  const x=nx*impulse-nz*friction,z=nz*impulse+nx*friction;
  return {closing:approach,x:x*invA,z:z*invA,yaw:impulse*armA*ia,
    otherX:-x*invB,otherZ:-z*invB,otherYaw:-impulse*armB*ib};
}
