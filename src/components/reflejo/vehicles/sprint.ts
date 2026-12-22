import type {VehiclePose} from '../network/types';
import type {Lane,Valley} from '../vega/data';

type Point={x:number;z:number};
type Node=Point&{links:Node[]};
type Marker=Point&{at:number;yaw:number};
type Grid=Map<string,Node>;
const {abs,cos,sin,atan2,hypot,min,max,ceil}=Math;
const distance=(a:Point,b:Point)=>hypot(a.x-b.x,a.z-b.z);
const networks=new WeakMap<Valley,Grid>();

// Use the very same centrelines as the pavement. Roundabouts, alleys and
// pedestrian plazas are deliberately not turned into starting grids.
export function grid(lanes:Iterable<Lane>){
 const roads:Grid=new Map();
 function corner(x:number,z:number){
  const key=x+'/'+z;
  let p=roads.get(key);
  if(!p){p={x:x/100,z:z/100,links:[]};roads.set(key,p)}
  return p;
 }
 for(const [x,z,u,v,width,kind,,,quiet] of lanes){
  if(kind>1||width<480||quiet||hypot(u-x,v-z)<10)continue;
  const a=corner(x,z),b=corner(u,v);
  if(!a.links.includes(b)){a.links.push(b);b.links.push(a)}
 }
 return roads;
}
function roads(data:Valley){
 let cached=networks.get(data);
 if(!cached){
  function* lanes(){for(const [,lines] of Object.values(data.tiles))yield* lines}
  cached=grid(lanes());networks.set(data,cached);
 }
 return cached;
}
const downtown=grid([
 [-13000,1200,13000,1200,680,0,0,0,0],
 [13000,1200,13000,-3100,680,0,0,0,0],
 [13000,-3100,-13000,-3100,680,0,0,0,0],
 [-13000,-3100,-13000,1200,680,0,0,0,0],
]);
export type SprintCourse={line:Marker[];gates:Marker[];length:number};
type Start=Pick<VehiclePose,'x'|'z'|'yaw'>;

export function traceCourse(player:Start,network:Grid):SprintCourse|undefined{
 let best=Infinity,first:Point|undefined,end:Node|undefined;
 let sx=sin(player.yaw),sz=cos(player.yaw);
 for(const a of network.values()){
  for(const b of a.links){
   if(player.x<min(a.x,b.x)-5||player.x>max(a.x,b.x)+5||player.z<min(a.z,b.z)-5||player.z>max(a.z,b.z)+5)continue;
   const d=distance(a,b),u=(b.x-a.x)/d,v=(b.z-a.z)/d;
   const alignment=u*sx+v*sz;
   if(alignment<.54)continue;
   const s=max(0,min(d,(player.x-a.x)*u+(player.z-a.z)*v));
   const projection={x:a.x+s*u,z:a.z+s*v};
   const gap=distance(player,projection),score=gap+4*(1-alignment);
   if(gap>4.5||score>=best)continue;
   best=score;first=projection;end=b;
  }
 }
 if(!first||!end)return;
 const path=[first],visited=new Set<Node>();
 let total=0;
 while(end&&!visited.has(end)&&total<210){
  visited.add(end);
  const a:Point=path[path.length-1],len=distance(a,end);
  if(len>.05){
   sx=(end.x-a.x)/len;sz=(end.z-a.z)/len;
   if(total+len>=210){path.push({x:a.x+sx*(210-total),z:a.z+sz*(210-total)});break}
   total+=len;path.push(end);
  }
  let ahead=-.33,next:Node|undefined;
  for(const other of end.links){
   if(visited.has(other))continue;
   const dot=((other.x-end.x)*sx+(other.z-end.z)*sz)/distance(other,end);
   if(dot>ahead){ahead=dot;next=other}
  }
  end=next;
 }
 const line:Marker[]=[];
 function append(p:Point){
  const last=line.at(-1),d=last?distance(p,last):0;
  if(last&&d<.001)return;
  if(last)last.yaw=atan2(p.x-last.x,p.z-last.z);
  line.push({x:p.x,z:p.z,at:(last?.at??0)+d,yaw:last?.yaw??0});
 }
 append(first);
 // Round off junctions, keeping the apex within the paved intersection.
 for(let i=1;i<path.length-1;i++){
  const a=path[i-1],b=path[i],c=path[i+1];
  const r=min(4,distance(a,b)*.4,distance(b,c)*.4);
  for(let j=0;j<=6;j++){
   const t=j/6,u=r*(1-t)**2/distance(a,b),v=r*t*t/distance(b,c);
   append({x:b.x+(a.x-b.x)*u+(c.x-b.x)*v,z:b.z+(a.z-b.z)*u+(c.z-b.z)*v});
  }
 }
 append(path[path.length-1]);
 const length=line.at(-1)!.at;
 if(length<84)return;
 const count=ceil(length/32);
 return {line,length,gates:Array.from({length:count},(_,i)=>along(line,length*(i+1)/count))};
}
export function courseAt(p:Start,data?:Valley){
 if(p.x>350&&!data)return;
 return traceCourse(p,p.x>350?roads(data!):downtown);
}
export function along(line:Marker[],at:number):Marker{
 let i=1;while(i<line.length-1&&line[i].at<at)i++;
 const a=line[i-1],b=line[i],t=(at-a.at)/(b.at-a.at);
 return {x:a.x+(b.x-a.x)*t,z:a.z+(b.z-a.z)*t,yaw:a.yaw,at};
}

// One pace curve for quick races, headlight duels and night routes.
// Cap the progression at nitro unlock and keep the opening race within
// reach of the city car under full throttle, without rubber-banding.
export function racePace(wins:number,index:number,night=false){
 const level=min(10,max(0,wins));
 return {
  top:(night?20.25:19.2)+level*.36-index*.86,
  launch:(night?5.85:5.12)+level*(night?.107:.147)-index*.18,
 };
}
export function sprint(course:SprintCourse,player:VehiclePose,wins:number,challenger?:VehiclePose){
 let remaining=3,index=0,elapsed=0;
 const {gates,line,length}=course;
 const rivals=(challenger?[0]:[0,1]).map(i=>({
  at:i?-6:0,velocity:0,...racePace(wins,i),
  pose:{id:-1-i,x:0,y:player.y,z:0,yaw:player.yaw,speed:0,steer:0,lights:1} as VehiclePose,
 }));
 const first=line[0];
 const offset=(player.x-first.x)*cos(first.yaw)-(player.z-first.z)*sin(first.yaw);
 const side=offset>0?-1:1;
 // Leave the player's side clear on the grid, even when they miss the
 // green light. A centred player needs extra clearance until overtaken.
 const stagger=1.24+abs(offset)<2.13;
 if(stagger){rivals[0].at=-5;if(rivals[1])rivals[1].at=-12}
 if(challenger){
  rivals[0].pose.tuning=challenger.tuning;
  rivals[0].at=stagger?-5:0;
 }
 function place(){
  for(const [i,r] of rivals.entries()){
   const p=along(line,r.at);
   const opening=max(0,min(1,(r.at-6)/12));
   const passing=side*max(1.24,2.14-abs(offset));
   const lateral=passing+(side*(i?-1:1)*1.24-passing)*opening;
   const blend=challenger?max(0,1-(3-remaining)/1.25):0;
   const x=p.x+cos(p.yaw)*lateral,z=p.z-sin(p.yaw)*lateral;
   Object.assign(r.pose,{x:x+((challenger?.x??x)-x)*blend,z:z+((challenger?.z??z)-z)*blend,yaw:p.yaw,speed:r.velocity});
  }
 }
 place();
 function step(dt:number,car:VehiclePose){
  if(car.id!==player.id)return 'lost';
  if(remaining>0){
   remaining=max(0,remaining-dt);
   if(challenger)place();
   if(distance(car,first)>5)return 'lost';
   return;
  }
  elapsed+=dt;
  for(const r of rivals){
   const ahead=along(line,r.at+9);
   const bend=1-cos(r.pose.yaw-ahead.yaw);
   const target=r.top/(1+1.18*bend);
   r.velocity=max(0,min(r.velocity+r.launch*dt,max(r.velocity-10*dt,target)));
   r.at+=r.velocity*dt;
  }
  place();
  const gate=gates[index];
  // Require ordered gates. Getting near the end via a shortcut cannot pay.
  if(distance(car,gate)<(index===gates.length-1?3.4:5.5)){
   index++;
   if(index===gates.length)return 'won';
  }
  if(rivals.some(r=>r.at>=length-3.4)||elapsed>60)return 'lost';
 }
 function status(car:VehiclePose){
  const gate=gates[index]??gates[gates.length-1],gap=distance(car,gate);
  return {countdown:ceil(remaining),gate:index+1,count:gates.length,metres:Math.round(gap),
   rank:1+rivals.filter(r=>r.at>gate.at-gap+1).length,
   turn:car.yaw-atan2(gate.x-car.x,gate.z-car.z),elapsed};
 }
 return {id:player.id,rivals,step,status,get atStart(){return remaining>0},get next(){return gates[index]},get final(){return index===gates.length-1}};
}
