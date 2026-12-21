import {type Frame,p,type Paint,sides} from '../city/kit';
import {lowerTrail,ridgeTrail,road} from './routes';
import {westHeight} from './terrain';

const enamel:Paint=['steel','#22524f'];
const umber:Paint=['steel','#482f25'];
const reflector:Paint=['light','#ffc45c'];
const bolt:Paint=['steel','#aca58d'];
const iron:Paint=['steel','#344341'];
type Spot=ReturnType<typeof road.at>;
function post(frame:Frame,{x,z}:Spot,height:number){
 const y=westHeight(x,z);
 const stem=frame.pole(x,y+height*.5-.09,z,.108,height+.18,iron);
 const f=frame.trimOn(stem,'medium');
 f.pole(x,y+.13,z,.216,.39,iron);
 f.pole(x,y+.35,z,.182,.065,p.brass);
 f.pole(x,y+.42,z,.14,.08,p.steel);
 f.pole(x,y+height-.09,z,.151,.078,p.brass);
 return {x,y,z,f,stem};
}

function lamp(frame:Frame,point:Spot,height=3.35){
 const {x,y,z,f,stem}=post(frame,point,height);
 const h=y+height;
 f.pole(x,h,z,.29,.12,iron);
 f.pole(x,h+.1,z,.401,.09,p.patina);
 f.pole(x,h+.14,z,.413,.023,p.brass);
 // A separately addressable lantern lets the district light bake respond
 // immediately to a broken mast, including above the city roofs.
 const group='poniente-farol-'+frame.city.parts.length;
 stem.group=group;
 frame.orb(x,h+.415,z,.427,.58,.427,p.light,{solid:false,group});
 for(let k=0;k<6;k++){
  const a=k*Math.PI/3;
  f.pole(x+.224*Math.cos(a),h+.414,z+.224*Math.sin(a),.024,.558,iron);
 }
 f.pole(x,h+.69,z,.554,.061,iron);
 f.pole(x,h+.737,z,.561,.032,p.brass);
 f.box(x,h+.86,z,.584,.222,.584,p.patina,{shape:'cone'});
 f.orb(x,h+.968,z,.116,.15,.116,p.brass);
}

// A pair of ribbed steel folds, bolts and enamelled stone abutments.
// Both pitch and yaw follow the measured verge, including on the bends.
function parapet(frame:Frame,side:number,start:number,end:number){
 const count=Math.ceil((end-start)/2.54);
 const point=(i:number)=>road.at(start+(end-start)*i/count,side*3.86);
 for(let i=0;i<=count;i++){
  const a=point(i),y=westHeight(a.x,a.z),angle=Math.atan2(-a.dz,a.dx);
  const x=a.x,z=a.z;
  if(i===0||i===count){
   const pier=frame.box(x,y+.33,z,.48,1.05,.47,p.stone,{ry:angle,map:'granito'});
   const f=frame.trimOn(pier,'medium');
   f.box(x,y+.81,z,.54,.116,.55,p.limestone,{ry:angle});
   f.box(x,y+.905,z,.425,.076,.438,p.terracotta,{ry:angle});
   f.box(x,y+.665,z,.503,.107,.481,enamel,{ry:angle});
  }else{
   const support=frame.box(x,y+.321,z,.106,.97,.134,iron,{ry:angle});
   const f=frame.trimOn(support,'near');
   f.box(x,y+.085,z,.25,.24,.221,p.stone,{ry:angle});
   f.box(x,y+.827,z,.144,.069,.153,p.cream,{ry:angle});
   if(i%2===0)f.box(x,y+.882,z,.075,.052,.11,reflector,{ry:angle});
  }
  if(i===count)continue;
  const b=point(i+1),dy=westHeight(b.x,b.z)-y;
  const dx=b.x-x,dz=b.z-z,run=Math.hypot(dx,dz),w=Math.hypot(run,dy)+.056;
  const rot={ry:Math.atan2(-dz,dx),rz:Math.atan2(dy,run)};
  const cx=x+.5*dx+side*dz/run*.095,cz=z+.5*dz-side*dx/run*.095,cy=y+.5*dy+.622;
  const rail=frame.box(cx,cy,cz,w,.266,.055,p.zinc,rot);
  const f=frame.trimOn(rail,'medium');
  for(const s of sides)f.box(cx,cy+.102*s,cz,w,.05,.106,bolt,rot);
  f.box(cx,cy,cz,w,.045,.086,iron,rot);
  f.orb(cx+dx*.42,cy+dy*.42,cz+dz*.42,.116,.052,.116,bolt);
 }
}

function waymark(frame:Frame,point:Spot,text:string,colour:Paint=enamel){
 const {x,y,z,f,stem}=post(frame,point,2);
 const ry=Math.atan2(-point.dx,-point.dz),h=y+1.79,w=.182*text.length+.44;
 const group='poniente-hito-'+frame.city.parts.length;
 stem.group=group;
 frame.box(x,y+1.79,z,w,.568,.138,colour,{text,ink:'#fff1d2',ry,group,solid:false});
 for(const s of sides){
  f.box(x,h+s*.266,z,w+.04,.035,.157,p.cream,{ry});
  f.box(x+s*w*.5*Math.cos(ry),h,z-s*w*.5*Math.sin(ry),.034,.54,.159,p.cream,{ry});
 }
 f.orb(x,y+2.142,z,.118,.145,.118,p.brass);
}

function bend(frame:Frame,at:number,side:number){
 const point=road.at(at,side*4.05);
 const {x,z,y,f}=post(frame,point,1.6);
 const ry=Math.atan2(-point.dx,-point.dz)+side*.38;
 const sx=Math.sin(ry),cz=Math.cos(ry);
 f.box(x,y+1.426,z,1.43,.57,.084,p.ivory,{ry});
 for(const k of [-.48,0,.48])for(const s of sides){
  f.box(x+cz*k+.05*sx,y+1.426+.104*s,z-sx*k+.05*cz,.367,.115,.023,umber,{ry,rz:side*s*.755});
 }
}

export function mountainPass(frame:Frame){
 for(const [side,a,b] of [[-1,29,44],[-1,56,101],[-1,108,124],[1,164,203],[-1,181,213],[-1,241,264]]){
  parapet(frame,side,a,b);
 }
 for(const [at,side] of [[21,1],[78,-1],[91,-1],[118,-1],[184,1],[194,1],[206,-1],[241,-1],[251,-1]])bend(frame,at,side);
 for(const [at,s] of [[10,1],[51,-1],[83,-1],[114,-1],[147,1],[176,1],[200,1],[219,-1],[250,-1],[270,-1]])lamp(frame,road.at(at,s*4.16));
 for(const at of [6,21,36,51])lamp(frame,ridgeTrail.at(at,2.4),2.29);
 for(const at of [10,23,37,48])lamp(frame,lowerTrail.at(at,-2.27),2.29);
 waymark(frame,road.at(6,5.32),'PUERTO DE PONIENTE');
 waymark(frame,road.at(158,4.58),'CIMA · 125 m');
 waymark(frame,road.at(272,4.95),'TELEFÉRICO',p.red);
 waymark(frame,ridgeTrail.at(4,-2.48),'SENDA ALTA');
 waymark(frame,lowerTrail.at(8,2.8),'TELEFÉRICO',p.red);
}
