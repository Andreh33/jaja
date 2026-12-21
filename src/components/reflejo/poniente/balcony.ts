import {type Frame,p,type Paint,sides} from '../city/kit';
import {westHeight} from './terrain';

const {PI,sin,cos,hypot}=Math;
const x=-178.75,z=37.42,y=32.14;
const patina:Paint=['steel','#27544e'],honey:Paint=['gold','#bb8245'];
// Match the direction of the coastal sun. The aperture and the brass
// pavement stud are surveyed from one sightline, not a camera override.
const bearing=Math.atan2(.72,.52);
const sx=sin(bearing),sz=cos(bearing);
const mark=2.31;
export const solarEye={
 x:x-sx*mark,y,z:z-sz*mark,
 target:{x:x+sx*mark,y:y+1.578+2*mark*.389/hypot(.72,.52),z:z+sz*mark}
};

function sundial(frame:Frame){
 const {target:t}=solarEye;
 const pole=frame.pole(t.x,(t.y+y-.74)*.5,t.z,.149,t.y-y-.74,patina,{group:'poniente-oculo'});
 const f=frame.trimOn(pole,'far');
 f.pole(t.x,y+.109,t.z,.665,.218,p.limestone);
 f.pole(t.x,y+.35,t.z,.464,.32,p.terracotta);
 f.pole(t.x,y+.518,t.z,.527,.095,honey);
 f.pole(t.x,y+.705,t.z,.336,.284,p.iron);
 f.pole(t.x,y+.891,t.z,.363,.102,honey);
 for(let i=0;i<5;i++)f.pole(t.x,y+1.16+i*.33,t.z,.185,.021,honey);
 // The local Y axis of the moulding points at the horizon.
 for(const [d,finish] of [[1.63,honey],[1.414,patina],[.48,honey],[.388,p.iron]] as const){
  f.pole(t.x,t.y,t.z,d,.123,finish,{shape:'outerRing',rx:PI*.5,rz:-bearing});
 }
 for(let i=0;i<32;i++){
  const a=i*PI/16,c=cos(a),s=sin(a);
  const long=i%4===0,r=long?.438:.56;
  f.box(t.x+c*sz*r,t.y+s*r,t.z-c*sx*r,long?.452:.267,long?.048:.017,.052,
   long?honey:patina,{ry:bearing,rz:a});
  if(!(i%2)){
   f.orb(t.x+c*sz*.88,t.y+s*.88,t.z-c*sx*.88,.105,.105,.105,i%4?p.brass:p.light);
   f.box(t.x+c*sz*.837,t.y+s*.837,t.z-c*sx*.837,.096,.042,.063,honey,{ry:bearing,rz:a});
  }
 }
}

export function balcony(frame:Frame){
 const base=frame.pole(x,y-.22,z,8.2,.44,p.sand,{shape:'disc'});
 const f=frame.trimOn(base,'far');
 f.pole(x,y-.364,z,8.43,.134,p.cornice,{shape:'outerRing'});
 f.pole(x,y-.243,z,8.33,.107,patina,{shape:'outerRing'});
 f.pole(x,y-.15,z,8.31,.069,honey,{shape:'outerRing'});
 f.pole(x,y+.008,z,7.99,.022,p.terracotta,{shape:'outerRing'});
 f.pole(x,y+.009,z,6.91,.026,p.ivory,{shape:'outerRing'});
 for(const d of [5.82,5.67,1.35])f.pole(x,y+.008,z,d,.023,d===5.67?patina:honey,{shape:'outerRing'});
 f.pole(solarEye.x,y+.016,solarEye.z,.918,.036,patina,{shape:'disc'});
 f.pole(solarEye.x,y+.036,solarEye.z,.754,.02,p.brass,{shape:'outerRing'});
 f.pole(solarEye.x,y+.04,solarEye.z,.35,.027,p.gold,{shape:'disc'});
 for(let i=0;i<48;i++){
  const a=i*PI/24,r=i%3?3.29:2.96;
  f.box(x+r*sin(a),y+.025,z+r*cos(a),.044,.012,i%3?.18:.468,i%3?p.gold:patina,{ry:a});
 }
 // Cantilever with a deep tapered drum where the shelf falls away.
 const below=westHeight(x+2.55,z);
 const drop=y-below;
 frame.pole(x+2.55,below+drop*.5-.22,z,2.18,drop+.2,p.stone,{map:'granito'});
 for(const s of sides){
  const u=x+2.33,v=z+s*1.93,h=y-westHeight(u,v);
  frame.pole(u,y-h*.5-.29,v,.55,h+.17,p.iron);
  f.pole(u,y-.535,v,.73,.208,p.brass);
 }
 for(let i=-3;i<15;i++){
  const a=i*PI/12,b=a+PI/24;
  const u=x+3.89*sin(a),v=z+3.89*cos(a);
  const pier=frame.pole(u,y+.504,v,.142,1.029,patina);
  const rail=frame.trimOn(pier,'medium');
  rail.pole(u,y+.086,v,.266,.172,p.stone);
  rail.pole(u,y+.979,v,.213,.093,honey);
  rail.orb(u,y+1.088,v,.143,.163,.143,i%5?p.brass:p.light);
  if(i===14)continue;
  const panel=frame.box(x+3.856*sin(b),y+.92,z+3.856*cos(b),1.04,.094,.108,p.oak,{ry:b});
  const grille=frame.trimOn(panel,'medium');
  grille.box(panel.x,y+.237,panel.z,1.04,.056,.073,patina,{ry:b});
  for(const s of sides){
   grille.box(panel.x,y+.59,panel.z,1.112,.033,.031,patina,{ry:b,rz:s*.59});
  }
  grille.orb(panel.x,y+.59,panel.z,.118,.123,.119,honey);
 }
 sundial(frame);
 frame.city.places.push({
  id:'oculo-poniente',name:'Óculo del Sol',zone:'Sierra de Poniente',hint:'Mira al cielo desde el punto de latón. El sol encaja en el aro.',
  x:solarEye.x,y,z:solarEye.z,yaw:bearing+PI
 });
}
