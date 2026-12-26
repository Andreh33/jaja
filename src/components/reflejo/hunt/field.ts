import { reserves } from './reserves';
import { strip } from '../vehicles/practice';

export type Prey={id:number;kind:'rabbit'|'partridge';x:number;y:number;z:number;yaw:number;speed:number;hidden:boolean};
type Point={x:number;z:number};
const count=24, period=10;
const fraction=(n:number)=>{const a=Math.sin(n*17.787)*24973.73;return a-Math.floor(a)};
export function bushes(index:number):Point[]{
 const c=reserves[index];
 return Array.from({length:38},(_,i)=>{
  const a=i*2.399963+index*.17,r=c.radius*.91*Math.sqrt((38-i)/38);
  // Compress only the western half of the Puebla cover. Both the shrubs
  // and prey routes use this layout. Leave room for sideways flight and
  // lavender tufts, without losing any of the 38 networked hiding spots.
  const west=c.x-(strip.x+strip.width*.5+3.4);
  const dx=Math.cos(a)*r;
  const narrow=dx<0 && west>0 && west<c.radius && Math.abs(c.z-strip.z)<c.radius+strip.half;
  return {x:c.x+dx*(narrow?west/(c.radius*.91):1),z:c.z+Math.sin(a)*r};
 });
}

// Time and shrub indices define identical flights on all clients. Alerting an
// animal moves its departure earlier, without shifting the next cycle.
export function field(index:number,height:(x:number,z:number)=>number){
 const cover=bushes(index);
 const animals:Prey[]=Array.from({length:count},(_,id)=>({
  id,kind:id%3===1?'partridge':'rabbit',x:0,y:0,z:0,yaw:0,speed:0,hidden:true,
 }));
 const alerts=new Float64Array(count).fill(-Infinity);
 const near=cover.map((a,i)=>cover.map((b,j)=>({j,d:Math.hypot(a.x-b.x,a.z-b.z)})).filter(b=>b.j!==i&&b.d>=19&&b.d<42));
 const routes=animals.map(({id})=>{
  const route=[id===0?0:id===1?8:Math.floor(fraction(id*77+index)*cover.length)];
  for(let i=1;i<=12;i++){
   const choices=near[route[i-1]];
   route.push(choices[Math.floor(fraction(id*31+i*13)*choices.length)]?.j??(route[i-1]+5)%cover.length);
  }
  return route;
 });
 function flush(id:number,at:number){alerts[id]=Math.max(alerts[id],at)}
 function step(seconds:number,mask:number,player:Point,crouched:boolean,send?:(id:number,at:number)=>void){
  for(const p of animals){
   const id=p.id;
   p.hidden=true;
   if(mask&(1<<id)||seconds<0)continue;
   const shift=id===0?.34:id===1?1.12:fraction(id*119+41)*period;
   const leg=Math.floor((seconds+shift)/period);
   const from=cover[routes[id][leg]],to=cover[routes[id][leg+1]];
   if(!from||!to)continue;
   const t=seconds+shift-leg*period;
   const dx=to.x-from.x,dz=to.z-from.z,d=Math.hypot(dx,dz),bird=p.kind==='partridge';
   let depart=2.1+fraction(leg*71+id)*1.25;
   const alert=alerts[id]+shift-leg*period;
   if(alert>=0)depart=Math.min(depart,alert);
   if(t<depart&&Math.hypot(player.x-from.x,player.z-from.z)<(crouched?5.4:17.5)){
    depart=t;flush(id,seconds);send?.(id,seconds);
   }
   const speed=(bird?12:7.6)+fraction(leg*17+id)*3.2;
   const amble=Math.min(1.7,1.9*depart);
   const progress=t<depart?Math.min(1.7,1.9*t):amble+(t-depart)*speed;
   if(progress<.86||progress>d-.86)continue;
   const u=progress/d,bow=Math.sin(u*Math.PI),phase=2*Math.PI*u*(bird?1:2);
   const zig=bow*Math.sin(phase)*(bird?1.35:.93);
   p.x=from.x+dx*u-dz/d*zig;p.z=from.z+dz*u+dx/d*zig;
   p.y=height(p.x,p.z)+(bird?bow*(5+fraction(id+leg)*4):0);
   p.speed=t<depart?(progress<1.7?1.9:0):speed;
   p.yaw=Math.atan2(dx,dz)-.37*bow*Math.cos(phase);
   p.hidden=false;
  }
  return animals;
 }
 return {animals,step,flush};
}

type Vector=Point&{y:number};
export function aimAt(animals:readonly Prey[],origin:Vector,dir:Vector,limit:number,rise?:(x:number,z:number)=>number){
 let hit:Prey|undefined;
 for(const p of animals){
  if(p.hidden)continue;
  const x=p.x-origin.x,y=p.y+(rise?.(p.x,p.z)??0)-origin.y+(p.kind==='rabbit'?.21:.16),z=p.z-origin.z;
  const d=x*dir.x+y*dir.y+z*dir.z;
  if(d<=0||d>limit)continue;
  if(x*x+y*y+z*z-d*d<(.34+.014*d)**2){hit=p;limit=d}
 }
 return hit;
}
