import type {City,Place} from './city';

type ShopPlace=Place&{project:string};
type Entry={point:ShopPlace;x:number;z:number;cos:number;sin:number;width:number;depth:number;};
const limits:Record<string,[number,number]>={
 'monopatinmonkey':[20.8,29],'zonasport':[20.9,29],panelex:[20.8,24],
 'granja-orea':[19.6,24],'colegio-santo-tomas':[14.6,23]
};

// The sightline is tested against the shop front in its *own* frame.
// Two businesses on opposite sides of the street can share a spawn.
export function addresses(city:City){
 const doors:Entry[]=[];
 const byId=new Map(city.places.filter((p):p is ShopPlace=>!!p.project).map(p=>[p.project,p]));
 for(const part of city.parts){
  if(!part.entrance||!part.brand)continue;
  const point=byId.get(part.brand);
  if(!point)continue;
  const cos=Math.cos(point.yaw),sin=Math.sin(point.yaw);
  const [width,depth]=limits[point.project]??[8.95,16];
  // Blade signs can stand at one end of a broad forecourt. Use the door
  // plane for depth and the arrival axis for the aisle centre.
  const side=(part.x-point.x)*cos-(part.z-point.z)*sin;
  const offset=Math.abs(side)>width*.34?side:0;
  doors.push({point,x:part.x-cos*offset,z:part.z+sin*offset,cos,sin,width,depth});
 }
 return {
  doors,
  facing({x,y,z}:{x:number;y:number;z:number},yaw:number){
   if(y>4.65||y<-.5)return;
   let selected:ShopPlace|undefined;
   let best=Infinity;
   for(const door of doors){
    const dx=x-door.x,dz=z-door.z;
    const ahead=dx*door.sin+dz*door.cos;
    const side=dx*door.cos-dz*door.sin;
    if(ahead>14||ahead< -door.depth||Math.abs(side)>door.width+2.6)continue;
    const angle=yaw-door.point.yaw;
    const aim=Math.cos(angle);
    const inside=ahead<.25&&Math.abs(side)<door.width;
    if(!inside&&(aim<.35||Math.abs(side-ahead*Math.tan(angle))>door.width+.3))continue;
    const score=(inside?0:4)+Math.abs(side)/door.width+(1-aim)*1.5+Math.abs(ahead)*.049;
    if(score<best){best=score;selected=door.point}
   }
   return selected;
  }
 };
}
