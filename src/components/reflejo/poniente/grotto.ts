import {type Frame,p,type Paint,Q,sides} from '../city/kit';
import {westHeight} from './terrain';
import {noise} from './relief';

const marl:Paint=['stone','#79695c'],silt:Paint=['stone','#5a5143'];
const iron:Paint=['steel','#3e3a32'],rust:Paint=['brick','#743e2e'];
const teal:Paint=['tile','#24635d'];
const {cos,sin,PI}=Math;

// The player can stand on the extrados. Each half uses the live city's
// actual quarter-ellipse for jumping, flying and rays under the vault.
function gallery(f:Frame,x0:number,x1:number,width:number,spring:number,rise:number,count:number){
 const span=(x1-x0)/count;
 for(let i=0;i<count;i++){
  const x=x0+(i+.5)*span;
  for(const s of sides){
   const ry=-s*Q,z=-52+s*width*.5;
   const stone=f.box(x,spring+rise*.5,z,width,rise,span+.031,i%2?marl:silt,
    {shape:'spandrel',ry,fixed:true,map:'ladrillo'});
   const ribs=f.trimOn(stone,'medium');
   const ribX=x+span*.5-.087;
   ribs.box(ribX,spring+rise*.488,z-.012*s,width-.024,rise*.976,.294,p.dust,{shape:'voussoir',ry});
   const lateral=width>8?7.638:width-.28,sz=-52+s*lateral;
   const pier=f.box(ribX,(spring+3.46)*.5,sz,.627,spring-3.46,.795,marl,{map:'ladrillo'});
   if(width>8){
    f.box(ribX,spring+1.958,sz,.75,3.966,.911,silt,{map:'ladrillo'});
    ribs.box(ribX,spring+2.601,sz,.828,.212,1.17,p.ash);
   }
   const trim=f.trimOn(pier,'medium');
   trim.box(ribX,spring-.164,sz,.872,.346,1.02,p.ash);
   trim.box(ribX,spring-.39,sz,.745,.125,.918,rust);
   trim.box(ribX,spring-.518,sz,.766,.125,.944,p.ash);
   trim.box(ribX,4.111,sz,.817,.527,.949,p.stone);
   trim.box(ribX,4.442,sz,.742,.143,.871,teal);
   if(width<8){
    f.box(x,(spring+3.5)*.5,-52+s*(width+.04),span+.02,spring-3.41,.51,silt,{map:'ladrillo',fixed:true});
    const curb=f.box(x,4.163,-52+s*(width-.261),span,.375,.31,p.stone,{map:'corcho'});
    const line=f.trimOn(curb,'near');
    line.box(x,4.362,curb.z,span,.06,.36,teal);
    line.box(x,4.43,curb.z,span,.078,.35,p.ash);
   }
   for(let j=0;j<7;j++){
    const a=PI*(j+.5)/14;
    const radial=width*.882;
    const u=-52+s*radial*sin(a),h=spring+rise*.869*cos(a);
    const tangent=Math.atan2(-rise*.87*sin(a),radial*cos(a));
    ribs.box(ribX+.003,h,u,PI/14*Math.hypot(radial*cos(a),rise*.869*sin(a))-.021,.19,.329,
     (i+j)%3?p.stone:p.ash,{ry,rz:tangent});
   }
   // The unhewn cover breaks up the profile on the exposed hillside.
   if(width>8)continue;
   if(i===0)f.box(x0,spring+rise*.496,z,width+.015,rise*.968,.624,marl,{shape:'spandrel',ry,fixed:true,map:'ladrillo'});
   for(let k=0;k<4;k++){
    const u=x+noise(x+k,z)*.4,v=-52+s*width*(k+.46)/4;
    const d=width*.45+.36;
    const h=(.67+.34*noise(u,v))*.76;
    f.box(u,spring+rise+.12*h,v,span*1.41,h,d,k%2?p.stone:marl,
     {shape:k%2?'westKarst':'westFault',map:'corcho',ry:noise(v,u)*.56,solid:false});
   }
  }
 }
}

function sconce(frame:Frame,x:number,z:number,side:number){
 const y=5.81;
 const group='poniente-aceite-'+frame.city.parts.length;
 const arm=frame.box(x,y-.22,z+side*.213,.13,.084,.626,iron,{group});
 const t=frame.trimOn(arm,'medium');
 t.box(x,y,z+side*.472,.192,.72,.097,p.bronzeDark);
 t.pole(x,y-.18,z,.342,.122,p.verdigris);
 t.pole(x,y+.248,z,.364,.084,p.brass);
 t.box(x,y+.355,z,.389,.15,.389,p.bronzeDark,{shape:'cone'});
 for(const s of sides)for(const d of sides)t.pole(x+.11*s,y+.047,z+.11*d,.026,.376,iron);
 frame.orb(x,y+.039,z,.279,.398,.279,['light','#ffae52'],{group,solid:false});
}

export function grotto(f:Frame){
 gallery(f,-208.5,-189,9.19,7.36,7.01,5);
 gallery(f,-189,-184.5,5.23,6.45,5.31,2);
 gallery(f,-184.5,-174.45,3.26,6.109,3.74,4);
 // The two drops in vault height are closed above the lower arch.
 // Otherwise the quarry would admit a horizontal sliver of sky at each joint.
 for(const [x,w,low,high] of [[-189,18.28,11.76,14.37],[-184.5,10.36,9.849,11.76]]){
  f.box(x-.129,(low+high)*.5,-52,.597,high-low+.048,w,silt,{fixed:true,map:'ladrillo'});
 }
 for(const s of sides){
  for(const [x,z] of [[-182.1,2.1],[-174.61,2.1],[-187,4.1]])sconce(f,x,-52+s*z,s);
  const pier=f.box(-174.58,5.21,-52+s*3.13,.97,2.74,.94,p.ash,{map:'ladrillo'});
  const plinth=f.trimOn(pier,'medium');
  plinth.box(-174.5,4.217,pier.z,1.24,.451,1.12,p.sand);
  plinth.box(-174.5,6.41,pier.z,1.196,.28,1.114,p.sand);
  for(let i=0;i<5;i++){
   plinth.box(-174.07,5.16+(i-2)*.272,pier.z,.076,.187,.187,i%2?teal:p.brass,{rx:PI*.25});
  }
 }
 for(let i=0;i<22;i++){
  const x=-188.68+13.2*((i*.61803398875)%1),z=-52+noise(i,5)*2.65;
  const h=x< -184.5?11.76:9.849;
  f.box(x,h+.23,z,1.95,1.28+.58*noise(x,i),1.81,['plant',i%3?'#596336':'#6a703b'],{foliage:'jara',ry:i});
 }
 for(const s of sides){
  for(let j=0;j<12;j++){
   const x=-188.72+noise(j,s)*.79,z=-52+s*(j*.78+.35);
   f.box(x,14.16+.63*noise(x,j),z,1.65+.71*sin(j*9),1.29+.48*s,1.968+.76*cos(j*6.9),['plant','#526334'],{foliage:'jara',ry:j});
  }
 }
 // Bedrock breaking through the vault and the two ruined abutments.
 for(let i=0;i<36;i++){
  const x=-207.8+17.6*((i*.61803398875)%1),z=-61+18*((i*.41421356)%1);
  const h=westHeight(x,z,24);
  if(i%3===0)f.box(x,h+.22,z,1.93,1.25,1.81,['plant','#566733'],{foliage:'jara',ry:i});
  else f.box(x,h-.087,z,2.18,.88,1.88,marl,{shape:'westFault',map:'corcho',ry:i,solid:false});
 }
 for(const s of sides){
  for(let i=0;i<18;i++){
   const x=-206.45+i*.915,z=-52+s*(7.81+.38*noise(i,s));
   if(Math.abs(x+204.69+Math.round((-204.69-x)/3.9)*3.9)<.58)continue;
   f.box(x,4.42,z,1.63,1.96+.96*noise(x,z),1.69,i%2?marl:silt,
    {shape:i%2?'westKarst':'westFault',map:'corcho',ry:noise(i,s),solid:false});
  }
 }
 // Broken breccia at the portal hides the artificial ends of the courses.
 for(let i=0;i<49;i++){
  const a=i/48*PI;
  const x=-174.95+noise(i*.72,-53)*.48,z=-52+cos(a)*(3.92+.83*noise(i*.4,12));
  const y=5.1+sin(a)*5.285+.67*noise(x,i*.3);
  const scale=1.1+.44*noise(17,i*.37);
  f.box(x,y,z,1.95*scale,.94*scale,1.27*scale,i%3?marl:p.stone,
   {shape:i%2?'westFault':'westKarst',map:'corcho',solid:false,rx:noise(z,i)*.6,ry:noise(i,x)*.8});
 }
 // The rear fault and the blind side galleries continue past the ribs.
 f.box(-208.24,8.85,-52,.68,11.02,18.72,silt,{fixed:true,map:'corcho'});
 for(const s of sides){
  f.box(-198.6,6.21,-52+s*9.13,19.77,5.67,.66,silt,{fixed:true,map:'corcho'});
  f.box(-188.86,7.48,-52+s*7.02,.52,8.74,4.62,silt,{fixed:true,map:'ladrillo'});
  f.box(-184.56,6.791,-52+s*4.23,.74,6.73,2.431,silt,{fixed:true,map:'ladrillo'});
 }
 for(let i=0;i<28;i++){
  const z=-60+16*((i*.61803398875)%1),h=5.1+7.86*((i*.41421356)%1);
  f.box(-207.39+.31*noise(z,h),h,z,2.61,1.42+noise(h,z),3.12,i%3?silt:marl,
   {shape:i%2?'westKarst':'westFault',map:'corcho',ry:noise(i,h)*.47,solid:false});
 }
 // Dripping calcite roots above the old baths, kept well above headroom.
 for(let i=0;i<46;i++){
  const x=-206.2+15.7*((i*.61803398875)%1),z=-52+6.6*noise(i*.29,17);
  const level=7.36+7.01/1.117*Math.sqrt(1-((z+52)/9.12)**2);
  const length=.41+1.53*Math.abs(noise(x,i*.51));
  const root=f.box(x,level+.169,z,.91,.973,.817,p.dust,
   {shape:'westKarst',map:'corcho',solid:false});
  const t=f.trimOn(root,'medium');
  for(let k=0;k<4;k++){
   const h=length*(1-k*.19);
   t.box(x+.26*cos(k*2),level+.23-h*.47,z+.26*sin(k*2),.21+h*.117,h,.23+h*.163,
    k%2?p.dust:p.stone,{shape:'cone',rx:PI,rz:.114*noise(i,k)});
  }
 }
 // A half-buried mosaic traces the branch off the avenue.
 for(let i=0;i<26;i++){
  const x=-171-.87*i,z=-52+.065*sin(i);
  if(westHeight(x,z-1.6)<3.97||x< -191)continue;
  const tile=f.box(x,4.018,z,.829,.064,2.91,i%3?p.stone:p.dust,{map:'losa',solid:false});
  const trim=f.trimOn(tile,'near');
  for(const s of sides){
   trim.box(x,4.061,z+s*1.312,.841,.031,.127,teal);
   trim.box(x,4.078,z+s*1.312,.106,.019,.106,p.ivory,{ry:PI*.25});
  }
 }
}
