import {joint, type Person} from './rig';
import {fixed,side,type Pattern,type Section,type Vec} from './model-pattern';
import {haircut,hood,trimScalp} from './portrait-hair';

export type Resident=NonNullable<Person['resident']>;
export const neighbours:Resident[]=['ivan','andres','cristian','luis'];
const warm=fixed(0xce936f,1),ear=fixed(0xb47259,1),silver=fixed(0xd5d3c8,4);
const {abs,PI,exp,sin,cos,max,min}=Math;
const fall=(x:number)=>exp(-x*x);
const ridge=(x:number,y:number,a:number,b:number,w:number,h:number)=>fall((abs(x)-a)/w)*fall((y-b)/h);

// Cross sections in mm, before the rig's head scaling. The lens of the
// close-up should not determine jaw width or the depth of the nasal bridge.
const slices=[
 [14,16,15,-55],[17,25,24,-50],[23,35,32,-45],[31,45,43,-36],
 [38,53,52,-28],[43,56,56,-23],[48,59,61,-20],[52,61,64,-18],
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
 if(m.near&&!m.streetPortrait){
  // Sample the lower lid and corneal arc separately from the socket.
  const at=profile.findIndex(p=>p[0]>=.12);
  profile.splice(at,1,[.116,.074,.093,0,.004],[.12,.074,.093,0,.004],[.124,.074,.093,0,.004]);
  const tip=profile.findIndex(p=>p[0]>=.086);
  profile.splice(tip,1,[.084,.07,.084],[.087,.07,.085],[.089,.071,.086]);
 }
 // Unevenly spaced rings resolve the lids and lips. Fair the underlying
 // skull before sculpting so changes of row density don't stripe the cheek.
 if(m.near)for(let pass=0;pass<4;pass++){
  const prev=profile.map(([y,w,d,,z])=>[y,w,d,0,z??0]);
  for(let i=1;i<profile.length-1;i++){
   const [a,b,c]=[prev[i-1],prev[i],prev[i+1]];
   const t=(b[0]-a[0])/(c[0]-a[0]);
   for(const j of [1,2,4])profile[i][j]=.47*b[j]+.53*(a[j]*(1-t)+c[j]*t);
  }
 }
 m.cut(fixed(0xce936f,7),profile,m.streetPortrait?44:m.count(80,32,10),1,(p,angle,k)=>{
  // Distribute extra meridians over the face without adding a second
  // shell. They continue smoothly around the temples to the nape.
  const a=angle-(m.far?0:.32)*sin(angle);
  const [,w,d,,z=0]=profile[k];
  p[0]=w*sin(a);p[2]=z-d*cos(a);
  const x=p[0]*1000,y=p[1]*1000,f=max(0,cos(a)),front=f*f;
  const orbital=ridge(x,y,32,121,22,13);
  const brow=ridge(x,y,31,136,24,9);
  const cheek=ridge(x,y,42,98,24,19);
  // A continuous dorsum falls away from the rounded tip towards the
  // brow. The columella and alae turn under it above the philtrum.
  const base=min(1,max(0,(y-69)/10));
  const bridge=ridge(x,y,0,98,andres?9.5:ivan?12:11,20.5);
  const tip=ridge(x,y,0,86,ivan?13:11,9.3);
  const wing=ridge(x,y,12,81,6.8,6.3);
  const lip=ridge(x,y,0,55,25,11);
  const eyelid=ridge(x,y,33,120,14,6.2);
  const furrow=ridge(x,y,22+(78-y)*.34,68,4,14);
  const cupid=ridge(x,y,0,68,3,7);
  const sculpt=6*orbital-4.2*eyelid-4*brow-4.6*cheek-(luis?14:andres?13:12)*bridge*base*base*(3-2*base)
    -14*tip-8*wing-5.3*lip+1.05*furrow+1.18*cupid+2.3*ridge(x,y,0,55,23,2.4)-4*ridge(x,y,0,30,31,10);
  p[2]+=(front*sculpt-6*sin(a)**2*f*fall((y-105)/44))*.001;
  p[1]+=.003*sin(a)**2*fall((y-28)/21);
  trimScalp(p,who,a);
  // Leave the upper lip anchored. Lower lip and chin follow the syllable.
  m.expression=-Math.min(1,max(0,(55-y)/6))*fall(x/44)*front;
  const earShade=ridge(x,y,70,102,12,42);
  return .99-.12*orbital*front-.25*fall((y-14)/12)-.17*earShade-.15*wing;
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
  m.oval(warm,[w,.098,.005],[.011,.03,.017],m.count(12,7,5),m.count(7,4,2));
  if(!m.far){
   m.oval(ear,[w+s*.007,.101,.006],[.0044,.02,.012],8,5);
   m.cord(warm,[[w+s*.006,.08,-.003],[w+s*.009,.084,.009],[w+s*.011,.095,.017],
    [w+s*.012,.113,.019],[w+s*.011,.122,.014],[w+s*.01,.126,.005],[w+s*.009,.122,-.005],
    [w+s*.008,.113,-.009],[w+s*.007,.106,-.004]],.0027,5);
   if(m.near){
    m.oval(fixed(0x905240,1),[w+s*.009,.098,0],[.003,.009,.006],7,4);
    m.cord(warm,[[w+s*.008,.087,.001],[w+s*.012,.094,.009],[w+s*.013,.106,.011],
     [w+s*.012,.114,.004],[w+s*.011,.116,0]],[.0014,.0025,.0022,.002,.001],4);
   }
  }
  if(s<0&&!m.far)hoop(m,w-.003,.067,-.002,who==='ivan'?.0075:.0059,.9,who==='ivan');
  if(s<0&&m.near&&who==='ivan')m.cord(fixed(0x35312b,4),[[w-.003,.06,-.002],[w-.003,.038,-.003]],.001,5);
 }
 if(who==='andres'&&m.near)hoop(m,-.016,.087,-.094,.0058,.72);
 haircut(m,who);
}
