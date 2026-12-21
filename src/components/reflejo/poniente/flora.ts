import type {Frame} from '../city/kit';
import {westHeight,wild} from './terrain';
import {noise} from './relief';

const {sin,cos,hypot}=Math;
const golden=Math.PI*(3-Math.sqrt(5));
const stone=['#938777','#a29785','#857b6a','#968976','#807769'];
const bark=['#674434','#775241','#694738','#684b36'];
const sage=['#91aca1','#85a593','#709690','#739998'];
const straw=['#baa65c','#c0965a','#c8ae76','#989548','#8c924e','#98a461'];

function slope(x:number,z:number){
 const dx=westHeight(x+.5,z)-westHeight(x-.5,z);
 const dz=westHeight(x,z+.5)-westHeight(x,z-.5);
 return {grade:hypot(dx,dz),azimuth:Math.atan2(dx,dz)};
}

export function flora(frame:Frame){
 // The same layout feeds physics, network IDs and both render profiles.
 let state=0x46534c41;
 const rand=()=>((state=(Math.imul(state,1664525)+1013904223)>>>0)/4294967296);
 const range=(a:number,b:number)=>a+(b-a)*rand();
 const choose=(palette:string[])=>palette[Math.floor(rand()*palette.length)];
 const spin=()=>rand()*Math.PI*2;
 const occupied:{x:number;z:number;r:number}[]=[];
 function claim(x:number,z:number,r:number,clearance:number){
  if(!wild(x,z,clearance))return false;
  for(const p of occupied){
   if((x-p.x)**2+(z-p.z)**2<(r+p.r)**2)return false;
  }
  occupied.push({x,z,r});
  return true;
 }

 // The bole is the only collider. All forked branches and wind-driven
 // foliage follow it through demolition, movement and repair.
 function tree(x:number,z:number){
  const y=westHeight(x,z),grade=slope(x,z).grade;
  const cypress=x>-175&&z<60&&rand()<.21;
  const h=Math.min(52.9-y,range(4.5,9.9));
  if(h<4.2||grade>2.1||!claim(x,z,h*(cypress?.16:.225),h*(cypress?.19:.61)))return false;
  const trunk=h*(cypress?.72:range(.64,.77));
  const diameter=h*range(.061,.083);
  const buried=diameter*(.68+grade*.54);
  const timber=choose(bark),yaw=spin();
  const host=frame.box(x,y+(trunk-buried)/2,z,diameter,trunk+buried,diameter,['wood',timber],
   {shape:'westPine',map:'corteza',ry:yaw,detail:'far'});
  const trim=frame.trimOn(host);
  if(grade<1.6){
   const side=yaw+1.05,px=x+cos(side)*diameter,pz=z+sin(side)*diameter;
   const sz=.84+diameter*.84;
   if(wild(px,pz,sz*.74))trim.box(px,westHeight(px,pz)+sz*.17,pz,sz,sz*.68,sz,
    ['plant','#60713e'],{foliage:'jara',ry:side,solid:false});
  }
  function crown(x:number,y:number,z:number,w:number,h:number,d:number,far=false){
   trim.box(x,y,z,w,h,d,['plant','#3b563e'],
    {foliage:cypress?'cypress':'pinar',solid:false,ry:spin(),detail:far?'far':undefined});
  }
  if(cypress){
   const w=h*range(.175,.256);
   crown(x,y+h*.54,z,w,h*.924,w*.93,true);
   return true;
  }
  const span=h*range(.7,.82);
  crown(x,y+h*.793,z,span,h*.41,span*.88,true);
  const arms=rand()<.55?3:4;
  for(let i=0;i<arms;i++){
   const angle=yaw+i*golden+range(-.17,.17);
   const length=h*range(.18,.274),foot=trunk*range(.55,.74);
   const rise=h*range(.685,.805)-foot;
   const w=length/.876,dy=rise/.837;
   trim.box(x+cos(angle)*w*.456,y+foot+dy*.427,z-sin(angle)*w*.456,w,dy,w*.61,
    ['wood',timber],{shape:'westBough',map:'corteza',ry:angle,solid:false});
   crown(x+cos(angle)*length,y+foot+rise+h*.02,z-sin(angle)*length,
    h*range(.41,.5),h*range(.245,.321),h*range(.33,.46));
  }
  return true;
 }

 // Trace a bed along its contour instead of sprinkling isolated rocks.
 // The tangent predicts the next sample, then two short Newton steps
 // project it back onto the same (slightly dipping) seam.
 function bed(x:number,z:number){
  const first=slope(x,z);
  if(first.grade<1.09||noise(x*.084,z*.096)<-.31)return 0;
  const w=range(3.9,7.3),color=choose(stone),dip=range(-.16,.16);
  function ledge(x:number,z:number,w:number,angle:number){
   const d=w*range(.44,.67);
   if(!claim(x,z,w*.17,hypot(w,d)*.51))return 0;
   const y=westHeight(x,z),dx=cos(angle),dz=sin(angle);
   const base=y-w*range(.26,.49),high=y+w*range(.106,.214);
   const shape=rand()<.48?'westKarst':'westFault';
   const host=frame.box(x,(base+high)/2,z,w,high-base,d*.83,['stone',color],
    {shape,ry:angle+(sin(x+z)>0?Math.PI:0),map:shape==='westFault'?'corcho':'losa'});
   const chips=frame.trimOn(host,'near');
   // A diagonal spall bridges the foot of the projecting lip and the
   // slope. Its high end stays below the physical cap of the host.
   const u=range(-.27,.27)*w,v=range(-.25,-.13)*d;
   chips.box(x+dx*u+dz*v,base+(high-base)*.46,z-dz*u+dx*v,
    w*range(.51,.81),(high-base)*range(.57,.84),d*.58,['stone',color],
    {shape:'westScree',solid:false,ry:angle+range(-.29,.29),rz:range(-.21,.21),map:'corcho',detail:'medium'});
   for(let i=0;i<4;i++){
    const a=spin(),r=range(.43,.88);
    const u=cos(a)*r*w,v=sin(a)*r*d;
    const px=x+dx*u+dz*v,pz=z-dz*u+dx*v,sz=w*range(.052,.198);
    if(!wild(px,pz,sz*.68)||slope(px,pz).grade>1.16)continue;
    const h=sz*range(.45,.94);
    chips.box(px,westHeight(px,pz)+h*.13,pz,sz,h,sz*.69,['stone',choose(stone)],
     {shape:'westScree',solid:false,ry:spin(),map:'corcho'});
   }
   return 1;
  }
  let made=ledge(x,z,w,first.azimuth);
  if(!made)return 0;
  for(const sign of [-1,1]){
   let px=x,pz=z,angle=first.azimuth,last=w;
   const count=range(2,5);
   for(let i=0;i<count;i++){
    const width=w*range(.56,1.1),step=sign*(width+last)*range(.23,.305);
    const target=westHeight(px,pz)+dip*step;
    px+=step*cos(angle);pz-=step*sin(angle);
    for(let n=0;n<2;n++){
     const {grade,azimuth}=slope(px,pz);
     const shift=Math.max(-1.3,Math.min(1.3,(target-westHeight(px,pz))/Math.max(.5,grade)));
     px+=sin(azimuth)*shift;pz+=cos(azimuth)*shift;
    }
    const next=slope(px,pz);
    if(next.grade<.69||cos(next.azimuth-angle)<.5)break;
    if(!ledge(px,pz,width,next.azimuth+range(-.19,.19)))break;
    made++;
    angle=next.azimuth;last=width;
   }
  }
  return made;
 }

 // Local drifts of esparto and flowering lavender break up the bare
 // gravel. Agaves favour the low, sun-exposed side of the escarpment.
 function scrub(x:number,z:number){
  const y=westHeight(x,z);
  if(slope(x,z).grade>2.67||!claim(x,z,.73,1.18))return false;
  const hedge=rand()<.48;
  const agave=!hedge&&y<22&&rand()<.36;
  const lavender=!agave&&noise(x*.036,z*.036)>.17;
  const hostWidth=hedge?range(1.02,1.69):agave?range(.84,1.6):range(.56,1.1);
  function tuft(f:Frame,x:number,z:number,width:number,rosette:boolean,flower:boolean,bush:boolean){
   if(bush){
    const h=width*range(.64,1.09);
    return f.box(x,westHeight(x,z)+h*.27,z,width,h,width,['plant','#60713e'],
     {foliage:'jara',ry:spin(),solid:false});
   }
   const height=width*(rosette?.83:range(.69,1.01));
   const shape=rosette?'westAgave':flower?'westLavender':'westGarrigue';
   const pigment=rosette?choose(sage):flower?'#d8dfdf':choose(straw);
   return f.box(x,westHeight(x,z)+height*.28,z,width,height,width,['plant',pigment],
    {shape,ry:spin(),solid:false});
  }
  const host=tuft(frame,x,z,hostWidth,agave,lavender,hedge);
  const trim=frame.trimOn(host,'near');
  const angle=spin();
  for(let i=0;i<6;i++){
   const a=angle+i*golden+range(-.29,.29);
   const r=hostWidth*range(.45,1.5);
   const px=x+r*cos(a),pz=z+r*sin(a),width=hostWidth*range(.21,.72);
   if(!wild(px,pz,width*.76)||slope(px,pz).grade>2.47)continue;
   tuft(trim,px,pz,width,agave&&i<2,lavender&&i<4,hedge&&i<3);
  }
  return true;
 }

 function scatter(count:number,place:(x:number,z:number)=>number|boolean){
  for(let attempt=0;count>0&&attempt<3500;attempt++){
   const x=range(-220,-137),z=range(-65,159);
   count-=Number(place(x,z));
  }
 }
 scatter(396,bed);
 scatter(226,tree);
 scatter(365,scrub);
}
