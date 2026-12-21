import {refineSilhouette} from './city/ray';
import type {Piece} from './ground';
import type {Matrix4,Ray,Vector3} from 'three';
import type {Part} from './city';

type Point={x:number;z:number};
export type Contact={x:number;z:number;depth:number};
export type Hull={
 centerX:number;centerZ:number;u:number;v:number;across:number;along:number;round:boolean;
};

// Pick a horizontal basis from the actual transform. This also handles a beam
// authored vertically and rotated onto its side, including arbitrary yaw.
export function footprint(part:Part,matrix:Matrix4,into?:Hull){
 const e=matrix.elements;
 const out=into??{centerX:0,centerZ:0,u:0,v:0,across:0,along:0,round:false};
 out.centerX=e[12];out.centerZ=e[14];
 const x=e[0]**2+e[2]**2,y=e[4]**2+e[6]**2,z=e[8]**2+e[10]**2;
 const major=x>=y&&x>=z?0:y>=z?4:8;
 const length=Math.sqrt(Math.max(x,y,z));
 const u=out.u=length?e[major]/length:1;
 const v=out.v=length?e[major+2]/length:0;
 out.across=.5*(Math.abs(e[0]*u+e[2]*v)+Math.abs(e[4]*u+e[6]*v)+Math.abs(e[8]*u+e[10]*v));
 out.along=.5*(Math.abs(-e[0]*v+e[2]*u)+Math.abs(-e[4]*v+e[6]*u)+Math.abs(-e[8]*v+e[10]*u));
 out.round=y<1e-10&&isRevolved(part.shape);
 return out;
}
function isRevolved(shape:Part['shape']){
 switch(shape){
  case 'cylinder':case 'dowel':case 'disc':case 'cone':case 'dome':
  case 'sphere':case 'bead':case 'bell':case 'basin':case 'cloche':case 'vessel':
  case 'stoneUrn':case 'steppedPot':case 'clayPot':case 'turning':case 'footing':
   return true;
  default:return false;
 }
}
export function planarContact(pos:Point,piece:Piece,r:number,out?:Contact){
 const {box,part,matrix}=piece;
 if(pos.x<=box.min.x-r||pos.x>=box.max.x+r||pos.z<=box.min.z-r||pos.z>=box.max.z+r)return false;
 const hull=piece.hull;
 if(part.motion||part.carrier!==undefined)footprint(part,matrix,hull);
 const {centerX,centerZ,u,v,across:a,along:b}=hull;
 const dx=pos.x-centerX,dz=pos.z-centerZ;
 const lx=dx*u+dz*v,lz=-dx*v+dz*u;
 const x=Math.abs(lx),z=Math.abs(lz);
 if(x>=a+r||z>=b+r)return false;
 let nx=0,nz=0,distance=0;
 if(hull.round&&b>.000001){
  if(Math.abs(a-b)<.00001){
   const d2=x*x+z*z;
   if(d2>=(a+r)**2)return false;
   if(!out)return true;
   const d=Math.sqrt(d2);
   nx=d?x/d:1;nz=d?z/d:0;distance=d-a;
  }else{
   // Closest point of an axis-aligned ellipse. Solve the monotone Lagrange
   // multiplier equation for exterior points, rather than inflating the axes.
   const aa=a*a,bb=b*b;
   const normalized=x*x/aa+z*z/bb;
   if(normalized<1){
    if(!out)return true;
    const gx=x/aa,gz=z/bb,len=Math.hypot(gx,gz);
    nx=len?gx/len:0;nz=len?gz/len:1;
    distance=len?(normalized-1)/(2*len):-b;
    distance=Math.max(-b,distance);
   }else{
    const xx=aa*x*x,zz=bb*z*z;
    let t=Math.max(0,a*(x-a),b*(z-b));
    for(let i=0;i<8;i++){
     const ac=1/(aa+t),bc=1/(bb+t);
     const f=xx*ac*ac,g=zz*bc*bc;
     if(f+g<1.0000001)break;
     t+=(f+g-1)*.5/(f*ac+g*bc);
    }
    const ex=x-aa*x/(aa+t),ez=z-bb*z/(bb+t);
    const d2=ex*ex+ez*ez;
    if(d2>=r*r)return false;
    if(!out)return true;
    distance=Math.sqrt(d2);
    const k=1/(distance||Math.hypot(x/aa,z/bb)||1);
    nx=(distance?ex:x/aa)*k;nz=(distance?ez:z/bb)*k;
   }
  }
 }else{
  const side=x-a,front=z-b;
  if(side>0&&front>0){
   const sq=side*side+front*front;
   if(sq>=r*r)return false;
   if(!out)return true;
   distance=Math.sqrt(sq);nx=side/distance;nz=front/distance;
  }else{
   if(!out)return true;
   if(side>=front){nx=1;distance=side}else{nz=1;distance=front}
  }
 }
 if(lx<0)nx=-nx;
 if(lz<0)nz=-nz;
 out.x=u*nx-v*nz;
 out.z=v*nx+u*nz;
 out.depth=r-distance;
 return true;
}

// The ray already intersects the unit box. Refine round shapes in object
// space, including the end caps of horizontal, tilted and elliptical posts.
export function refineRay(ray:Ray,shape:Part['shape'],out:Vector3){
 if(shape==='spandrel'||shape==='wedge'||shape==='mainsail'||shape==='staysail')return refineSilhouette(ray,shape,out);
 const round=shape==='sphere'||shape==='bead'||shape==='dome';
 const cone=shape==='cone';
 if(!round&&!cone&&shape!=='disc'&&shape!=='dowel'&&shape!=='cylinder')return true;
 const {origin:p,direction:d}=ray;
 let nearest=Infinity;
 const a=d.x*d.x+d.z*d.z+(round?d.y*d.y:cone?-.25*d.y*d.y:0);
 const b=p.x*d.x+p.z*d.z+(round?p.y*d.y:cone?.25*(.5-p.y)*d.y:0);
 const c=p.x*p.x+p.z*p.z+(round?p.y*p.y:0)-(cone?.25*(.5-p.y)**2:.25);
 const discr=b*b-a*c;
 if(discr>=0){
  const k=Math.sqrt(discr);
  for(let i=0;i<2;i++){
   const t=Math.abs(a)>1e-11?(-b+(i?k:-k))/a:-c/(2*b);
   if(t<0||t>=nearest)continue;
   const y=p.y+t*d.y;
   if(y>=(shape==='dome'?0:-.5)-1e-9&&y<=.500000001)nearest=t;
  }
 }
 if(!round&&Math.abs(d.y)>1e-12){
  for(let sign=-1;sign<=(cone?-1:1);sign+=2){
   const t=(.5*sign-p.y)/d.y;
   if(t>=0&&t<nearest&&(p.x+d.x*t)**2+(p.z+d.z*t)**2<=.25)nearest=t;
  }
 }
 if(!Number.isFinite(nearest))return false;
 ray.at(nearest,out);return true;
}