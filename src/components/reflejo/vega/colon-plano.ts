import type { Part } from '../city';
import { barrierBase } from './barriers';

// Existing avenue centreline in metres, north to south. A positive offset
// denotes the eastern pavement, even after the bend at Calle Sevilla.
export const spine=[
  [3266.5,-314.34],[3257.25,-293.22],[3241.7,-267.16],[3223.99,-234.38],
  [3219.44,-225.82],[3201.95,-184.16],[3200.1,-178.67],[3182.05,-125.22],
  [3175.87,-109.62],[3167.09,-80.29],[3155.04,-42.99],[3151.67,-32.35],
  [3145.46,-11.09],[3141.69,4.12],[3137.23,26.22],[3133.01,47.33],
  [3130.38,59.61],[3126.36,78.6],
];
const {atan2,cos,sin,abs,hypot}=Math;
export type Pose={x:number;z:number;a:number};
export function move(p:Pose,d:number,t:number):Pose{
  return {x:p.x+d*cos(p.a)-t*sin(p.a),z:p.z+d*sin(p.a)+t*cos(p.a),a:p.a};
}
export function line(z:number,d=0):Pose{
  let i=1;
  while(i<spine.length-1 && spine[i][1]<z)i++;
  const [x0,z0]=spine[i-1],[x1,z1]=spine[i];
  const a=atan2(x0-x1,z1-z0),x=x0+(z-z0)*(x1-x0)/(z1-z0);
  return move({x,z,a},d,0);
}
export const crossings=[-276,-206,-134,-91,-26,13,51];
export const raised=(z:number)=>z<=-134;
export function colonPaving(x:number,z:number){
  if(x<3118||x>3274||z< -309||z>73)return;
  for(const u of crossings){
    if(!raised(u)||abs(u-z)>5)continue;
    const p=line(u);
    const v=abs((x-p.x)*cos(p.a)+(z-u)*sin(p.a)),t=abs((z-u)*cos(p.a)-(x-p.x)*sin(p.a));
    if(v<2.87 && t<2.83)return .022+.114*Math.min(1,(2.83-t)/1.07);
  }
}
export function replacesFurniture(x:number,z:number){
  if(x<3110||x>3276||z< -309||z>73)return false;
  const p=line(z),side=(x-p.x)*cos(p.a);
  // Retain the breakable wall and lamp by the shops opposite the CEPA.
  if(z> -172 && z< -162)return false;
  return abs(side)<(side>0&&z> -107?14.1:8.2);
}

export const gaps=[
  [-267.16,-1],[-234.38,1],[-184.16,1],[-178.67,-1],[-125.22,1],
  [-109.62,-1],[-70.1,1],[-42.99,1],[26.22,1],[47.33,-1],[59.61,1],
];
export const sideRoad=(z:number,side:number)=>gaps.some(([t,s])=>s===side&&abs(z-t)<4.83);
const nearCrossing=(z:number)=>crossings.some(t=>abs(t-z)<2.78);
export const trees:Pose[]=[],seats:Pose[]=[],lights:Pose[]=[],bollards:Pose[]=[];
for(const s of [-1,1]){
  for(let z=-302;z<74;z+=10.42){
    const t=z+.81*s+.42*cos(z);
    if(sideRoad(t,s)||nearCrossing(t)||s>0&&t> -32&&t<24||s<0&&t> -174&&t< -157)continue;
    if(s>0&&t> -176&&t< -162)continue;
    // Keep the sight line from the map arrival to González del Viejo clear.
    const at=s<0 && t> -127 && t< -124 ? t-1.6 : t;
    trees.push(line(at,s*(t< -190?4.08:5.09)));
  }
  for(const t of [-302,-269,-237,-201,-176,-151,-108,-80,-49,-29,10,42,68]){
    const z=t+4.62*s;
    if(sideRoad(z,s)||nearCrossing(z)||s>0&&z> -28&&z<21)continue;
    lights.push(line(z,3.54*s));
  }
  for(let z=-305;z< -188;z+=3.58){
    if(sideRoad(z,s)||nearCrossing(z))continue;
    const p=line(z,3.146*s);
    if(s>0&&abs(p.z+281.9)<1.17)continue; // Front door of no. 7071.
    if(lights.some(q=>hypot(q.x-p.x,q.z-p.z)<1))continue;
    bollards.push(p);
  }
}
// The custom promenade is excluded from the generated street furniture.
// Pairs flank its lower crossings on the pedestrian side of the yellow kerb.
// Leave the CEPA gate, the eastern parking bays and the two pump aisles open.
for (const [side, stations] of [
  [-1, [-97.75, -87.75, -32.5, -22.75, 6.75, 16.25, 54.25]],
  [ 1, [-139.25, -38.25, 42.5]],
] as const) {
  for (const z of stations) for (const t of [z,z+2]) bollards.push(line(t,side*3.35));
}
for(const [z,d] of [[-255,-5.95],[-230,5.45],[-199,-5.64],[-148,6.42],[-97,7.37],
  [-80,6.983],[-56,-7.41],[-33,6.288],[2,-7.28],[37,7.743],[55,-6.42]]){
  const p=line(z,d);
  if(!trees.some(q=>hypot(q.x-p.x,q.z-p.z)<1.17))seats.push({...p,a:p.a+Math.sign(d)*Math.PI*.5});
}
export const hedges:Pose[]=[];
for(let z=-100;z<72;z+=2.72)if(!sideRoad(z,-1)&&!nearCrossing(z))hedges.push(line(z,-9.426));
// The first bay starts on the chamfer of residence 6014. The short third
// corner is a return, not another gate. Keep the public entrance to the south.
const northCorner=line(-156,4.598),returnCorner=line(-156,7.71);
export const schoolFence=[
  [{x:3201.495,z:-166.404},northCorner],
  [northCorner,returnCorner],
  [returnCorner,line(-144.44,7.71)],
  [line(-140.1,7.71),line(-130.31,7.71)],
] as const;
export const railings=[[-112,-101.28,12.41],[-94.365,-78.18,12.41]];
export const fuel=line(-3.78,8.48),monolith=line(13.886,5.41),speed=line(31.479,-3.93);
// The kiosk opens onto the promenade. Tables are inside the low railing,
// with the gate aligned on the residential entrance of 6011.
function across(z:number,d:number){
  const p=line(z,d);
  return {...p,a:p.a+Math.PI/2};
}
export const kiosk=across(-88.03,9.78);
export const islands=[-7.617,0,7.617].map(t=>move(fuel,0,t));
export const redPosts=Array.from({length:5},(_,i)=>line(-130.831,3.64+i*1.737));
export const patios:Pose[]=[
  {x:3148.69,z:30.81,a:.15},{x:3148.18,z:34.21,a:.15},
  {x:3146.84,z:43.34,a:.19},{x:3146.17,z:46.88,a:.19},
  {x:3166.72,z:-42.26,a:.30},{x:3167.85,z:-45.98,a:.30},
  across(-93.1,14.01),across(-90.3,14.01),across(-87.5,14.01),
];
export function colonSolids():Part[]{
  const parts:Part[]=[];
  const place=(p:Pose,w:number,d:number,h:number,surface:Part['surface']='steel',round=false)=>{
    parts.push({x:p.x,z:p.z,y:h/2,w,d,h,ry:-p.a,surface,fixed:true,color:'#777572',
      ...(round?{shape:'cylinder' as const}:{})});
  };
  for(const p of trees)place(p,.444,.444,2.7,'wood',true);
  for(const p of seats)place(p,1.94,.628,1.042);
  for(const p of [...lights,speed])place(p,.214,.214,5.15,'steel',true);
  for(const [i,p] of [...bollards,...redPosts].entries()){
    place(p,.116,.116,.826,'steel',true);
    parts[parts.length-1].breakaway=barrierBase.colon+i;
  }
  for(const p of islands)place(p,.913,2.714,2.206);
  place(monolith,.64,1.47,6.38);
  place(kiosk,2.37,1.845,2.67);
  for(const p of patios)place(p,1.76,1.36,.975,'wood');
  for(const p of hedges)place(p,1.02,2.884,1.699,'plant');
  for(const [p,q] of schoolFence){
    place({x:(p.x+q.x)/2,z:(p.z+q.z)/2,a:atan2(p.x-q.x,q.z-p.z)},.288,hypot(p.x-q.x,q.z-p.z)+.094,2.176,'stone');
  }
  for(const [a,b,x] of railings){
    const p=line(a,x),q=line(b,x);
    place({x:(p.x+q.x)/2,z:(p.z+q.z)/2,a:atan2(p.x-q.x,q.z-p.z)},.289,hypot(p.x-q.x,q.z-p.z),1.826,'stone');
  }
  for(const z of crossings) for(const s of [-1,1])place(move(line(z),3.369*s,2.54*s),.125,.125,3.681,'steel',true);
  return parts;
}
