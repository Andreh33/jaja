import {p,Q,sides,type Detail,type Frame,type Paint} from '../city/kit';
import type {Part} from '../city/types';
import {bullwheelOffset,carFloor,driveGroup,hanger,lane,platform,run,site,stations,supports,yaw,type Stop} from './cableLine';
import {westHeight} from './terrain';

const ink=['steel','#1f4140'] as const, enamel=['steel','#b03c22'] as const;
const cream=['lime','#ead9ba'] as const, brass=['gold','#bb8146'] as const;
const ochre=['tile','#df9140'] as const, jade=['tile','#39837b'] as const;
type XYZ=[number,number,number];

/** Frame.at is limited to quarter turns. Resolve the tramway's arbitrary
 * bearing here and keep trim in the same world coordinates as its host. */
class Bay {
 private c:number;
 private s:number;
 constructor(private frame:Frame,readonly x:number,readonly y:number,readonly z:number,readonly angle:number){
  this.c=Math.cos(angle);this.s=Math.sin(angle);
 }
 trim(part:Part,detail:Part['detail']='medium'){
  return new Bay(this.frame.trimOn(part,detail),this.x,this.y,this.z,this.angle);
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,paint:Paint,options:Detail={}){
  return this.frame.box(this.x+this.c*x+this.s*z,this.y+y,this.z-this.s*x+this.c*z,w,h,d,paint,
   {...options,ry:this.angle+(options.ry??0)});
 }
 post(x:number,y:number,z:number,w:number,h:number,paint:Paint,options:Detail={}){
  return this.box(x,y,z,w,h,w,paint,{shape:w<.12?'dowel':'cylinder',...options});
 }
 rod([x,y,z]:XYZ,[u,v,q]:XYZ,r:number,paint:Paint){
  const turn=-Math.atan2(q-z,u-x);
  return this.post((x+u)/2,(y+v)/2,(z+q)/2,r,Math.hypot(u-x,v-y,q-z),paint,
   {ry:turn,rz:-Math.atan2(Math.hypot(u-x,q-z),v-y)});
 }
}

function passengerIsland(b:Bay,stop:Stop){
 // A continuous strip from the forecourt to both boarding marks. Even
 // after losing one slab, each remaining lip is still a walkable step.
 for(let i=0;i<5;i++){
  const z=-5.4+i*1.6;
  const tile=b.box(0,platform/2,z,2.25,platform,1.598,p.limestone,{shape:'saltSlab'});
  const t=b.trim(tile);
  for(const s of sides){
   t.box(s*.986,platform+.008,z,.159,.02,1.58,ochre,{shape:'tactile'});
   t.box(s*.873,platform+.006,z,.028,.017,1.58,ink);
  }
  if(i<3)for(const s of sides)t.box(s*.145,platform+.011,z,.324,.011,.078,jade,{ry:s*.45});
 }
 const end=b.box(0,.71,2.47,2.26,1.04,.115,ink,{shape:'pickets'});
 const e=b.trim(end);
 for(const y of [.29,1.198])e.post(0,y,2.47,.077,2.32,brass,{rz:Q});
 for(const s of sides){
  const x=s*lane;
  const base=b.box(x,.042,.15,2.52,.118,5.25,p.road);
  const t=b.trim(base);
  for(const j of sides){
   t.box(x+j*.68,.117,.15,.092,.044,5.18,p.zinc);
   t.box(x+j*.68,.144,.15,.048,.014,5.18,p.rubber);
  }
  for(let i=0;i<12;i++)t.box(x,.105,-2.16+i*.416,1.88,.027,.154,p.steel);
  // Side screens overlook the cabins, while the central island stays open.
  const gate=b.box(x,.688,-2.54,2.61,1.255,.055,p.glass);
  const f=b.trim(gate);
  for(const y of [.125,1.323])f.post(x,y,-2.54,.085,2.71,ink,{rz:Q});
  for(const j of sides){
   f.post(x+j*1.277,.724,-2.54,.102,1.382,brass);
   f.post(x+j*1.277,1.434,-2.54,.129,.072,ink);
  }
  for(let i=0;i<9;i++)f.box(x+i*.269-1.076,.948,-2.573,.09,.09,.015,i%2?p.ivory:jade,{rz:Q*.5});
  for(const j of sides){
   const glass=b.box(s*3.87,1.045,j*1.28,.042,1.89,2.53,p.glass);
   const screen=b.trim(glass);
   for(const y of [.17,1.903])screen.box(s*3.87,y,j*1.28,.09,.08,2.58,ink);
   for(const z of [-1.25,1.25])screen.post(s*3.87,1.04,j*1.28+z,.092,1.87,p.brass);
   for(let i=0;i<7;i++)screen.box(s*3.87,1.13,j*1.28+i*.35-1.05,.065,.09,.09,p.ivory,{ry:Q,rz:Q*.5});
  }
  for(const z of [-1.72,1.65]){
   const rail=b.box(s*1.074,.744,z,.082,1.064,1.54,ink);
   const t=b.trim(rail);
   t.post(s*1.074,1.304,z,.084,1.57,brass,{ry:Q,rz:Q});
   t.box(s*1.074,.78,z,.093,.074,1.54,enamel);
  }
  const lamp=b.post(s*1.067,.928,-.965,.167,1.396,ink);
  const button=b.trim(lamp);
  button.post(s*1.067,1.645,-.965,.186,.113,p.light);
  button.post(s*1.067,1.741,-.965,.187,.079,p.brass,{shape:'ferrule'});
  button.box(s*1.067,1.225,-1.053,.212,.314,.087,brass);
  button.post(s*1.067,1.225,-1.122,.126,.069,p.light,{ry:Q,rz:Q});
 }
 const plaque=b.box(0,2.962,2.53,2.06,.43,.105,ink,{ry:Math.PI,text:stop?'VALLE':'CIMA',ink:p.ivory[1],solid:false});
 const name=b.trim(plaque);
 for(const s of sides)name.post(s*.9,5.229,2.53,.036,4.37,p.brass);
 name.box(0,3.19,2.53,2.16,.045,.15,brass);
}

function portal(b:Bay,stop:Stop){
 const red=stop?jade:enamel;
 for(const s of sides){
  for(const z of [-5.55,-1.6,2.32]){
   const x=s*5.16;
   const sole=b.box(x,.36,z,.917,.72,.926,p.sand,{shape:'quayAshlar'});
   const foot=b.trim(sole);
   foot.box(x,.754,z,.975,.155,.977,p.salt,{shape:'saltSlab'});
   foot.box(x,.87,z,.607,.109,.607,p.steel);
   const upright=b.post(x,2.878,z,.402,4.025,ink,{shape:'outerRing'});
   const t=b.trim(upright);
   for(const h of [1.01,1.18,3.91,4.45,4.56])t.post(x,h,z,.428,.079,brass);
   for(const j of sides){
    t.rod([x,3.842,z],[x+j*.742,5.189,z],.112,p.patina);
    for(const k of sides)t.post(x+j*.239,.947,z+k*.239,.08,.096,p.brass);
   }
   t.post(x,4.875,z,.577,.245,red,{shape:'clayCrown'});
   t.box(x,5.064,z,.753,.178,.735,p.gold);
  }
  const bench=b.box(s*2.85,.424,-3.157,2.604,.123,.735,p.oak,{shape:'saltSlab'});
  const wood=b.trim(bench,'near');
  for(const j of sides)wood.box(s*2.85+j*.936,.2,-3.157,.195,.409,.595,ink);
  for(let i=0;i<7;i++)wood.box(s*2.85,.499,-3.441+i*.095,2.512,.024,.083,i===4?p.oak:p.maple);
  // Azulejo course. The lozenges continue up the two entrance piers.
  const x=s*4.584;
  const plinth=b.box(x,1.348,-5.616,1.064,2.696,.716,cream);
  const mosaic=b.trim(plinth);
  for(let i=0;i<10;i++)for(let j=0;j<4;j++){
   const h=.163+i*.26,u=x+(j-1.5)*.26;
   mosaic.box(u,h,-5.98,.253,.251,.024,(i+j)%2?jade:p.teal);
   mosaic.box(u,h,-6,.152,.152,.022,i%3?p.ivory:ochre,{rz:Q*.5});
  }
  mosaic.box(x,2.697,-5.616,1.18,.143,.805,p.salt,{shape:'saltSlab'});
  const light=b.post(x,3.215,-5.616,.314,1.036,p.light,{shape:'outerRing'});
  const lantern=b.trim(light);
  for(const h of [2.786,3.699])lantern.post(x,h,-5.616,.461,.09,ink);
  for(const j of sides)lantern.post(x+j*.157,3.232,-5.755,.026,.897,p.gold);
  lantern.post(x,3.771,-5.616,.444,.157,red,{shape:'copperDome'});
 }
 const sign=b.box(0,3.244,-4.491,4.86,.753,.192,ink,
  {ry:Math.PI,text:stop?'TELEFÉRICO · CIMA':'TELEFÉRICO · VALLE',ink:'#ffedc5'});
 const rim=b.trim(sign);
 for(const s of sides){
  rim.box(0,3.244+s*.379,-4.491,4.964,.066,.235,brass);
  rim.box(s*2.44,3.244,-4.491,.079,.758,.229,brass);
  rim.post(s*2.317,5.423,-4.491,.057,3.656,ink);
  rim.box(s*1.115,2.816,-4.491,2.072,.046,.078,p.light);
 }
}

/** Barrel roof, open to the line. An exposed extrados and bronze seams on
 * each tile course hold a highlight as the player comes around the bend. */
function canopy(b:Bay,stop:Stop){
 const count=18,span=5.96,base=5.047,rise=2.477;
 const profile=(i:number)=>{
  const a=(i/count-.5)*Math.PI;
  return {x:Math.sin(a)*span,y:base+Math.cos(a)*rise};
 };
 for(let i=0;i<count;i++){
  const a=profile(i),v=profile(i+1),x=(a.x+v.x)/2,y=(a.y+v.y)/2;
  const length=Math.hypot(v.x-a.x,v.y-a.y),rz=Math.atan2(v.y-a.y,v.x-a.x);
  const sine=Math.sin(rz),cosine=Math.cos(rz);
  const body=b.box(x,y,-1.739,length+.028,.136,9.43,p.oak,{roof:true,rz});
  const t=b.trim(body);
  const pigment=stop?i%5===1?p.teal:p.patina:i%3===0?p.brick:p.terracotta;
  for(const s of sides){
   t.box(x-.109*sine,y+.109*cosine,-1.74+s*2.365,length,.096,4.729,pigment,{rz,shape:'barrelTile'});
   t.box(x,y,-1.74+s*4.73,length+.045,.304,.154,ink,{rz});
   t.box(x,y,-1.74+s*4.815,length+.033,.079,.03,brass,{rz});
  }
  t.post(a.x,a.y,-1.74,.111,9.59,i%3?brass:p.patina,{ry:Q,rz:Q});
  if(i===2||i===15)t.box(x+.103*sine,y-.103*cosine,-1.74,.073,.06,8.48,p.light,{rz});
 }
 for(const z of [-5.55,-3.35,-1.6,.38,2.32]){
  const frame=b.box(0,6.155,z,11.727,2.468,.182,ink,{shape:'vaultRib',solid:false});
  const t=b.trim(frame);
  t.box(0,6.084,z,11.28,2.452,.094,p.patina,{shape:'vaultRib'});
  for(const s of sides)for(let i=0;i<5;i++){
   const k=i===0?0:i*.174;
   t.post(s*5.715*Math.cos(k),4.929+2.408*Math.sin(k),z,.123,.23,p.brass,{ry:Q,rz:Q});
  }
 }
 for(const s of sides){
  const beam=b.box(s*5.158,5.193,-1.734,.35,.386,9.284,ink,{shape:'broadFlange'});
  const t=b.trim(beam);
  t.box(s*5.85,4.95,-1.74,.274,.158,9.598,brass,{shape:'coping'});
  for(let i=0;i<7;i++){
   const z=-5.374+i*1.241;
   t.rod([s*5.158,5.189,z],[s*5.158,6.194,z+.51],.089,p.patina);
   t.rod([s*5.158,6.194,z+.51],[s*5.158,5.189,z+1.241],.089,p.patina);
  }
  t.box(s*5.158,6.194,-1.64,.139,.152,8.917,p.patina);
 }
}


function drive(b:Bay,stop:Stop){
 const z=-bullwheelOffset;
 const axle=b.post(0,5.802,z,.396,3.187,p.iron,{group:driveGroup+stop});
 const t=b.trim(axle);
 for(const y of [4.57,5.32,6.823]){
  t.post(0,y,z,.77,.13,brass,{shape:'outerRing'});
  t.post(0,y+.116,z,.581,.112,p.steel);
 }
 t.post(0,5.866,z,1.128,1.222,ink,{shape:'outerRing'});
 t.post(0,5.884,z,1.009,1.246,p.patina);
 for(let i=0;i<20;i++){
  const a=Math.PI*i/10;
  t.box(.594*Math.sin(a),5.87,z+.594*Math.cos(a),.067,.852,.075,p.patina,{ry:a});
 }
 for(const s of sides){
  t.box(0,6.8,z+s*.739,.185,.295,7.26,p.steel,{shape:'broadFlange',ry:Q});
  t.rod([0,5.252,z],[s*3.585,6.8,z+.729],.141,enamel);
  t.rod([0,5.252,z],[s*3.585,6.8,z-.729],.141,enamel);
 }
}

function tower(f:Frame,index:number){
 const at=supports[index],center=site(0,run*at);
 const y=westHeight(center.x,center.z),h=carFloor(at)+hanger-y;
 const b=new Bay(f,center.x,y,center.z,yaw);
 const group=driveGroup+(index+2);
 const foot=b.post(0,-.415,0,2.205,2.778,p.stone,{shape:'terraDrum',group});
 const pad=b.trim(foot);
 pad.post(0,.969,0,2.188,.192,p.salt,{shape:'outerRing'});
 pad.post(0,1.119,0,1.92,.152,p.steel);
 for(let i=0;i<10;i++){
  const a=i*Math.PI*.2;
  pad.post(.851*Math.cos(a),1.239,.851*Math.sin(a),.112,.134,p.brass);
 }
 const rows=Math.ceil((h-.7)/2.33),step=(h-.12)/rows;
 // Keep each support within the five-piece demolition packet. The finer
 // lattice courses follow their common structural section when it breaks.
 const courses=Math.ceil(rows/3);
 const sections=Array.from({length:Math.ceil(rows/courses)},(_,i)=>{
  const length=Math.min(courses,rows-i*courses)*step;
  const r=.71-.333*i*courses/rows;
  const upright=b.post(0,1.179+step*i*courses+length*.5,0,r*.798,length+.009,ink,{group});
  return b.trim(upright);
 });
 for(let i=0;i<rows;i++){
  const k=1.179+step*i,r=.71-.333*i/rows,r1=r-.333/rows;
  const t=sections[Math.floor(i/courses)];
  t.post(0,k+.079,0,r*.938,.112,p.patina);
  for(const s of sides){
   for(const j of sides){
    const from:XYZ=[s*r,k,j*r],to:XYZ=[s*r1,k+step,j*r1];
    t.rod(from,to,.128,p.patina);
    t.rod(from,[s*r,k,-j*r],.083,ink);
    t.rod(from,[s*r1,k+step,-j*r1],.066,(i+j)%3===0?enamel:p.zinc);
    t.rod(from,[-s*r1,k+step,j*r1],.057,p.zinc);
    t.rod([s*r,k,j*r],[-s*r,k,j*r],.075,ink);
    t.post(s*r,k,j*r,.168,.135,brass);
   }
  }
  // Narrow service ladder on the downhill face.
  for(const s of sides)t.rod([s*.214,k,-r-.066],[s*.214,k+step,-r1-.066],.042,p.iron);
  for(let j=0;j<7;j++)t.post(0,k+step*j/7,-r+(r-r1)*j/7-.066,.028,.468,p.zinc,{rz:Q});
 }
 const cross=b.box(0,h+1.178,0,.736,.378,6.64,ink,{group,shape:'broadFlange',ry:Q});
 const t=b.trim(cross);
 t.box(0,h+1.397,0,6.75,.084,.833,p.patina);
 for(const s of sides){
  t.rod([s*.302,h-1.833,0],[s*1.614,h+1.074,0],.153,p.patina);
  t.rod([s*1.614,h+1.074,0],[s*2.713,h+1.1,0],.115,brass);
  t.post(s*3.14,h+1.506,0,.255,.136,enamel);
  t.post(s*3.14,h+1.648,0,.194,.166,p.light,{shape:'copperDome'});
  t.box(s*(lane-.38),h+.529,0,.112,1.09,.246,ink);
  for(let j=-2;j<=2;j++){
   const z=j*.579,v=carFloor(at+z/run)+hanger-y-.225;
   t.rod([s*(lane-.38),h+.56,0],[s*(lane-.38),v,z],.081,p.patina);
   t.post(s*lane,v,z,.449,.209,p.rubber,{rz:Q});
   t.post(s*(lane-.146),v,z,.382,.087,enamel,{rz:Q});
   t.post(s*(lane-.129),v,z,.142,.573,brass,{rz:Q});
  }
 }
}

export function cableStations(frame:Frame){
 for(const stop of [0,1] as const){
  const {x,y,z,id,name}=stations[stop],angle=stop?yaw+Math.PI:yaw;
  const bay=new Bay(frame,x,y,z,angle);
  paving(bay);
  passengerIsland(bay,stop);
  portal(bay,stop);
  canopy(bay,stop);
  drive(bay,stop);
  const arrival=site(0,stop?run+9.2:-9.2);
  frame.city.places.push({...arrival,y,id,name,zone:'Poniente',yaw:angle+Math.PI,
   hint:stop?'Entra en el andén central para bajar al valle.':'Entra en el andén central para subir a la cima.'});
 }
 tower(frame,0);
 tower(frame,1);
}

// Travertine apron. A broken block exposes the original gravel, while the
// inlaid diamond border stays bound to each surviving half of the threshold.
function paving(b:Bay){
 const stone=[p.paving,p.dust,p.salt,p.sand] as const;
 b.box(0,.043,-6.404,2.247,.137,.411,p.paving,{shape:'saltSlab'});
 for(const s of sides){
  for(let j=0;j<6;j++){
   const z=-5.825+j*1.547;
   const cols=j<3?3:1;
   for(let i=0;i<cols;i++){
    const x=s*(4.957-i*1.54);
    const slab=b.box(x,.026,z,1.538,.099,1.545,stone[(j*3+i)%4],{shape:'weatheredPaver'});
    const t=b.trim(slab,'near');
    if(i===0)for(const d of sides)t.box(x+d*.586,.079,z,.037,.016,1.514,p.teal);
    if(i===2)t.box(x-s*.655,.079,z,.066,.016,1.509,brass);
   }
  }
  for(let row=0;row<2;row++){
   const z=-7.057-row*.898;
   const block=b.box(1.217*s,.015,z,2.433,.088,.897,p.sand,{shape:'saltSlab'});
   const t=b.trim(block);
   t.box(1.217*s,.068,z,2.42,.022,.354,p.teal);
   for(let i=0;i<11;i++)t.box(s*(i+.5)*.22,.084,z,.146,.014,.146,i%3?p.ivory:ochre,{ry:Q*.5});
  }
 }
}
