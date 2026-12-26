import type { Yard } from './puebla';
import type { Site } from './linderos';
import { earth, wild } from './avenidas-acabados';
import { inlay } from './firme-local';
import type { Pair } from './parques-plano';
import { walkGrade } from './leon';

// The kerbside edge of each plot fits the two neighbouring building
// corners. Rear corners stop before the next footprint. Local depths run
// away from the street. Rendering and the floor query share this taper.
const plans = [
  ['Estrebedes',3091.08,-1295.27,-2.8185715,9.955,23,.956,earth],
  ['Francisco Pizarro',3046.785,584.33,-1.5239951,7.909,18,.687,wild],
  ['Santo Toribio',3086.6,577.925,1.6437847,13.987,19,.263,wild],
  ['Alcornoque',3375.375,1045.86,-1.478502,10.525,17,.181,earth],
  // Both frontages follow Calle Mérida. The eastern strip ends before
  // 18123/18124 and narrows as the southern street bends towards El Roble.
  ['Mérida oeste',3176.039,1120.97,1.500572,22.26,22,.171,earth],
  ['Mérida este',3184.575,1114.1,-1.641021,35,10.1,1.836,earth],
  // Eastern verge of Avenida de Europa, south of Diego Caballero. Leave
  // the existing opening in the railing opposite the two tyre marks.
  ['Europa',3613.38,-278.25,-1.312,43.8,23.8,1.35,wild],
] as const;
const level = .094;
const plots = plans.map(([name,x,z,yaw,w,length,taper,k]) => ({
  name,x,z,yaw,w,length,taper,k,c:Math.cos(yaw),s:Math.sin(yaw),
}));

export function solarLevel(x:number,z:number) {
  if(x<3042)return walkGrade(x,z);
  const europa=x>3607&&x<3644&&z> -308&&z< -254;
  if (!europa && (x>3400 || z< -1301 || z>1133 || (z<568 && z> -1268))) return;
  if (z>1056 && (x<3152 || x>3197 || z<1096)) return;
  for (const p of plots) {
    const dx=x-p.x, dz=z-p.z;
    if (Math.abs(dx)>30 || Math.abs(dz)>30) continue;
    const depth=-dx*p.s-dz*p.c, u=dx*p.c-dz*p.s;
    if (depth>0 && depth<p.length && u> -p.w/2 && u<p.w/2-depth*p.taper/p.length) return level;
  }
}

function cover(f:Yard, p:typeof plots[number], mobile:boolean) {
  const {w,length,taper,k}=p, a=w/2;
  const ring:Pair[]=[[-a,0],[a,0],[a-taper,-length],[-a,-length]];
  const colour=k===wild ? 0x879746 : 0x9c7951;
  inlay(f,ring,[p.x,p.z],p.yaw,level,colour,k,2.5);
  for (let i=0;i<4;i++) {
    const [u,v]=ring[i],[x,z]=ring[(i+1)%4];
    const n=Math.ceil(Math.hypot(u-x,v-z)/2);
    for(let j=0;j<n;j++){
      const ax=u+(x-u)*j/n,az=v+(z-v)*j/n,bx=u+(x-u)*(j+1)/n,bz=v+(z-v)*(j+1)/n;
      f.quad([ax,-.045,az],[bx,-.045,bz],[bx,level,bz],[ax,level,az],colour);
    }
  }
  const gate=p.name==='Europa';
  const wheel=(d:number)=>5.84-.0095*d*d;
  if(gate) {
    // Two tracks converge towards the back of the lot. Keep the centre
    // strip grassed. All samples use the same height grid as the plot.
    for (const sign of [-1,1]) for(let i=0;i<17;i++) {
      const a=wheel(i)+sign*.79,b=wheel(i+1)+sign*.79;
      const width=.24+.055*Math.sin(i*1.73+sign);
      inlay(f,[[a-width, -i],[a+width,-i],[b+.25,-i-1],[b-.25,-i-1]],
        [p.x,p.z],p.yaw,level+.005,0xa88761,earth,2.5);
    }
    for(let i=0;i<7;i++) {
      const u=-a+2.7+5.73*i;
      inlay(f,[[u-2.7,-length],[u+2.8,-length],[u+1.6,1.82+f.random()-length],[u-2,1.13-length]],
        [p.x,p.z],p.yaw,level+.004,0x596037,wild,2.5);
    }
  }
  const patches=gate ? (mobile?119:217) : k===wild ? 52 : 15;
  for (let i=0;i<patches;i++){
    const z=-.41-f.random()*(length-.81),x=.37-a+f.random()*(w-.74+taper*z/length);
    if(gate && z> -18 && Math.abs(x-wheel(-z))<1.6)continue;
    const h=.087+f.random()*.174;
    for(let j=0;j<(mobile?4:7);j++){
      const angle=j*2.39+z, dx=Math.cos(angle),dz=Math.sin(angle);
      const bx=x+.097*dx,bz=z+.097*dz;
      const tx=bx+dx*.119,tz=bz+dz*.119;
      const top=level+h*(.677+.511*f.random());
      f.quad([bx-.046*dz,level-.029,bz+.046*dx],[bx+.046*dz,level-.029,bz-.046*dx],
        [tx+.009*dz,top,tz-.009*dx],[tx-.009*dz,top,tz+.009*dx], j%2?0x566827:0x788332);
    }
  }
}

export const solares: Site[] = plots.map(p => ({
  name:'Solar · '+p.name, x:p.x, z:p.z, yaw:p.yaw, blocks:[], custom:true,
  dress: (f,_,mobile) => cover(f,p,mobile),
}));
