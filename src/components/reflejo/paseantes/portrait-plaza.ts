import {joint, type Person} from './rig';
import {fixed,side,type Pattern,type Section,type Vec} from './model-pattern';
import {haircut,hood} from './portrait-hair';

export type Resident=NonNullable<Person['resident']>;
export const neighbours:Resident[]=['ivan','andres','cristian','luis'];
const warm=fixed(0xce936f,1),ear=fixed(0xb47259,1),silver=fixed(0xd5d3c8,4);
const {abs,PI,exp,sin,cos,max}=Math;
const fall=(x:number)=>exp(-x*x);
const ridge=(x:number,y:number,a:number,b:number,w:number,h:number)=>fall((abs(x)-a)/w)*fall((y-b)/h);

// Cross sections in mm, before the rig's head scaling. The lens of the
// close-up should not determine jaw width or the depth of the nasal bridge.
const slices=[
 [13,11,14,-56],[17,22,22,-52],[23,32,31,-46],[31,41,41,-38],
 [38,51,50,-30],[43,55,55,-24],[48,58,60,-21],[52,60,63,-19],
 [55,61,64,-17],[58,62,66,-16],[62,63,69,-14],[67,65,72,-12],
 [72,66,76,-9],[76,68,79,-6],[79,69,81,-4],[82,69,82,-3],
 [86,70,85,-1],[91,71,87,1],[96,72,89,2],[102,73,91,3],
 [108,74,92,4],[114,74,93,4],[120,74,93,4],[126,74,94,4],
 [132,75,95,4],[139,76,96,4],[146,76,96,4],[155,76,95,4],
 [169,75,94,5],[183,73,90,6],[199,66,80,6],[213,55,67,6],[225,36,45,7],[231,15,20,7]
];
function sculpture(m:Pattern,who:Resident){
 const ivan=who==='ivan',andres=who==='andres',luis=who==='luis';
 // Keep the eye, lip and nasal rings in exactly the same place at street distance.
 const select=m.streetPortrait?slices.filter((_,k)=>![1,3,5,11,14,16,19,23,26,29,31].includes(k)):
  m.near?slices:slices.filter((_,k)=>(m.far?[1,7,15,22,28,31]:[0,3,7,11,13,15,17,20,22,25,27,29,31,33]).includes(k));
 const profile:Section[]=select.map(([y,w,d,z])=>{
  const chin=fall((y-39)/38);
  const width=ivan?1-.016*chin:andres?.962-.093*chin:luis?1.015+.054*chin:1.027;
  return [y*.001,w*.001*width,d*.001,0,(z+(andres?1.65:luis?-1.35:0)*chin)*.001];
 });
 m.cut(fixed(0xce936f,7),profile,m.streetPortrait?42:m.count(84,32,10),.972,(p,a)=>{
  const x=p[0]*1000,y=p[1]*1000,f=max(0,cos(a)),front=f*f;
  const orbital=ridge(x,y,31,121,22,13);
  const brow=ridge(x,y,30,137,23,9);
  const cheek=ridge(x,y,42,99,23,17);
  const bridge=ridge(x,y,0,103,andres?8.7:10,26);
  const tip=ridge(x,y,0,83,ivan?12:10,9);
  const wing=ridge(x,y,12,80,6,6);
  const lip=ridge(x,y,0,55,25,10);
  const eyelid=ridge(x,y,31,121,13,5.4);
  const furrow=ridge(x,y,22+(78-y)*.34,68,4,14);
  const cupid=ridge(x,y,0,68,3,7);
  const sculpt=5.1*orbital-2.6*eyelid-3.2*brow-4.1*cheek-8.6*bridge-(luis?21:andres?19:17)*tip-8*wing-
    4.1*lip+1.05*furrow+1.18*cupid+1.2*ridge(x,y,0,55,23,1.8)-4.5*ridge(x,y,0,30,31,10);
  p[2]+=front*sculpt*.001;
  // Leave the upper lip anchored. Lower lip and chin follow the syllable.
  m.expression=-Math.min(1,max(0,(55-y)/6))*fall(x/44)*front;
  const earShade=ridge(x,y,70,102,12,42);
  return .99-.056*orbital*front-.25*fall((y-14)/12)-.12*earShade;
 });
 m.expression=0;
}

function hoop(m:Pattern,x:number,y:number,z:number,r:number,tilt:number,black=false){
 const n=m.near?16:8;
 const arc:Vec[]=Array.from({length:n+1},(_,i)=>{
  const a=i*PI*2/n;
  return [x+r*sin(a)*cos(tilt),y+r*cos(a),z+r*sin(a)*sin(tilt)];
 });
 m.cord(black?fixed(0x302924,4):silver,arc,black?.00148:.00089,m.near?5:3);
}

export function plazaHead(m:Pattern,who:Resident){
 m.joint=joint.head;
 sculpture(m,who);
 if(who==='cristian'){hood(m);return}
 for(const s of side){
  const w=(who==='andres'?.072:.075)*s;
  m.oval(warm,[w,.097,.003],[.012,.03,.017],m.count(12,7,5),m.count(7,4,2));
  if(!m.far){
   m.oval(ear,[w+s*.007,.1,.001],[.0056,.019,.011],8,5);
   m.cord(warm,[[w+s*.007,.081,-.003],[w+s*.01,.092,.008],[w+s*.012,.113,.013],
    [w+s*.011,.123,.006],[w+s*.01,.121,-.007],[w+s*.009,.11,-.012]],.0026,4);
  }
  if(s<0&&!m.far)hoop(m,w-.003,.066,-.002,who==='ivan'?.0075:.0059,.9,who==='ivan');
  if(s<0&&m.near&&who==='ivan')m.cord(fixed(0x35312b,4),[[w-.003,.06,-.002],[w-.003,.038,-.003]],.001,5);
 }
 if(who==='andres'&&m.near)hoop(m,-.015,.079,-.105,.0057,.75);
 haircut(m,who);
}
