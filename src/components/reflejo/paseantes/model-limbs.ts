import {joint,rest} from './rig';
import {type Pattern,type Vec,type Section,type Pigment,side,skin,tint,fixed,cotton,slacks,white,thread,brass,leather,sole} from './model-pattern';

const {sin,cos}=Math;
const binding=tint(1,0xc0b8ad),cuff=tint(2,0xbfb8ab);
const darkLeather=fixed(0x302724,3),gum=fixed(0x997655,6),edge=fixed(0xd0c8b7,6);
const glass=fixed(0x152931,5),nickel=fixed(0xa6a6a2,4);

export function phone(m:Pattern){
 m.cut(darkLeather,[[-.153,.0047,.032,-.024,-.004],[-.148,.0055,.0365,-.024,-.004],
  [-.01,.0055,.0365,-.024,-.004],[-.005,.0047,.032,-.024,-.004]],m.near?8:4,.22);
 if(!m.near)return;
 m.panel(glass,1,1,(u,v)=>[-.0297,-.148+.139*v,.029-.066*u]);
 m.cord(nickel,[[-.0181,-.13,.018],[-.0156,-.13,.018]],.009,9);
 m.cord(glass,[[-.0157,-.13,.018],[-.014,-.13,.018]],.006,9);
 m.cord(nickel,[[-.023,-.113,.0326],[-.023,-.079,.0326]],.0013,4);
}

export function phoneGrip(m:Pattern,paint:Pigment){
 // Leave the display clear. Four fingers wrap around the far edge while
 // the thumb rests on the screen. The knuckle pivots stay in the palm.
 for(let i=0;i<4;i++){
  const y=-.049-i*.0185,z=.005*i;
  m.cord(paint,[[.004,y,z-.023],[.001,y-.003,-.042],[-.016,y-.006,-.049],[-.031,y-.01,-.039]],
   [.0095,.0089,.008,.006],5);
 }
 m.cord(paint,[[0,-.022,.021],[-.018,-.044,.034],[-.035,-.061,.026],[-.036,-.078,.016]],
  [.014,.013,.012,.0083],6);
}

function hand(m:Pattern,s:number,style:number){
 m.joint=s<0?joint.leftHand:joint.rightHand;
 const holding=s===1&&(style===3||style===7);
 if(holding&&!m.far)phone(m);
 if(!m.near){
  m.cut(skin,[[-.158,.017,.024,-s*.014],[-.077,.021,.04],[.018,.021,.028]],m.far?4:6,.73);
  return;
 }
 m.cut(skin,[[-.102,.015,.032,-s*.002],[-.081,.02,.039],[-.047,.021,.04],
  [-.013,.019,.032],[.019,.022,.03]],8,.84);
 if(holding){phoneGrip(m,skin);return}
 // Four knuckles fall away towards the little finger.
 for(let i=0;i<4;i++){
  const z=(i-1.5)*.0176,tip=[-.157,-.166,-.158,-.144][i];
  const finger:Vec[]=[[0,-.086,z],[-.004*s,-.113,z],[-.014*s,tip+.013,z*.96],[-.021*s,tip,z*.93]];
  m.cord(skin,finger,[.0095,.0089,.008,.006],6);
 }
 m.cord(skin,[[0,-.031,-.024],[-.015*s,-.055,-.046],[-.025*s,-.077,-.047],[-.03*s,-.095,-.038]],
  [.014,.013,.012,.0083],7);
}

function continuous(j:number,lower:Section[],upper:Section[]){
 const offset=rest[j+1][1]-rest[j][1];
 return lower.map(([y,w,d,x,z]):Section=>[y+offset,w,d,x,z]).concat(upper);
}

function arm(m:Pattern,style:number,s:number){
 const short=style===0||style===1||style===6;
 const sport=style===3,tailored=style===2||style===7;
 const r=(sport?1.13:style%2?.925:1 )*.056;
 const cloth=style===6?white:cotton;
 m.joint=s<0?joint.leftArm:joint.rightArm;
 const n=m.count(12,7,4);
 const hem=short?(style===1?-.216:-.168):-.32;
 const sleeve:Section[]=[
  [hem,r*.91,r*1.04],[hem+.024,r*.87,r],[-.106,r*1.07,r*1.16],
  [-.031,r*1.07,r*1.19,-.003*s],[.002,r*.948,r*1.06,-.015*s],
  [.024,r*.712,r*.78,-.038*s],[.036,r*.34,r*.42,-.064*s]
 ];
 const sleeveEnd=short?0:style===4?-.106:-.229;
 const w=r*(style===4?.899:.706);
 const below:Section[]=[
  [sleeveEnd,w,w*1.1],[sleeveEnd+.027,w*.98,w*1.08],[sleeveEnd+.041,w*1.08,w*1.19],
  [sleeveEnd*.41,r*.86,r*.963],[-.026,r*.948,r],[.031,r*.826,r*.891]
 ];
 const skinProfile:Section[]=[[-.264,.022,.027],[-.202,.023,.032],[-.105,.036,.04],[-.047,.041,.046],[.022,.036,.04]];
 if(!short)skinProfile.splice(style===4?3:2);
 if(!short&&m.near)sleeve.splice(0,2,
  ...continuous(m.joint,below.slice(0,5),[[-.296,r*.933,r*1.038,0,.005],[-.268,r*.886,r*.977],
   [-.252,r*.978,r*1.1],[-.229,r*.929,r*1.043]]));
 const profile=m.far?[sleeve[0],sleeve[sleeve.length-3]]:m.near?sleeve:
  [sleeve[0],sleeve[2],sleeve[4],sleeve[6]];
 m.cut(cloth,profile,n,.925,(p,a,k)=>{
  const ripple=m.near?sin(6*a+8*p[1])+.63*sin(a*3+55*p[1]+s):0;
  if(m.near){
   p[2]-=.0032*ripple*cos(a);
   p[0]+=.0024*ripple*sin(a);
   p[1]+=.0034*sin(2*a+18*p[1]);
  }
  return .96+.096*ripple-.19*Math.max(0,-sin(a)*s)-.16*(k?0:1);
 });
 if(short){
  if(m.near){
   const bare=continuous(m.joint,skinProfile.slice(0,4),
    [[-.319,.037,.04],[-.296,.036,.042,0,.005],[-.263,.043,.045],[hem+.024,.044,.045]]);
   m.cut(skin,bare,11,.96);
   m.cut(style===6?slacks:binding,[[hem-.004,r*.974,r*1.12],[hem+.011,r*.974,r*1.12]],12,.91,undefined,false);
  }else m.cut(skin,[[-.324,.036,.042],[-.263,.043,.045],[hem+.024,.044,.045]],n,.96);
 }
 m.joint=s<0?joint.leftForearm:joint.rightForearm;
 const watch=style===0||style===3||style===6;
 if(!short){
  if(!m.near)m.cut(cloth,[below[0],below[4],below[5]],n,.93);
  if(m.near){
   m.cut(binding,[[sleeveEnd-.003,w*1.055,w*1.16],[sleeveEnd+.023,w*1.055,w*1.16]],12,.93,undefined,false);
   if(tailored)for(let k=0;k<3;k++){
    const y=sleeveEnd+.019+.014*k;
    m.cord(brass,[[s*w*.86,y,.021],[s*w*1.06,y,.021]],.0043,6);
   }
  }
 }
 if(m.near?!short:!m.far||short){
  m.cut(skin,m.near?skinProfile:[skinProfile[0],skinProfile[skinProfile.length-1]],m.count(10,6,4));
 }
 if(m.near&&s<0&&watch){
  m.cut(style===3?sole:leather,[[-.242,.03,.033],[-.221,.03,.034]],10);
  m.cord(nickel,[[-.026,-.23,-.002],[-.032,-.23,-.002]],.019,10);
  m.cord(glass,[[-.032,-.23,-.002],[-.033,-.23,-.002]],.016,10);
 }
 hand(m,s,style);
}

function shoe(m:Pattern,s:number,style:number){
 m.joint=s<0?joint.leftFoot:joint.rightFoot;
 const sport=style===3||style===4||style===6;
 const thin=style===1||style===7;
 const top=sport?white:style===2||style===7?darkLeather:leather;
 const width=thin?.052:.058;
 const soleH=sport?-.057:thin?-.07:-.064;
 if(m.far){
  m.cut(top,[[-.085,width,.136,0,-.062],[-.026,width,.12,0,-.05],[.031,.041,.057]],4,.54);
  return;
 }
 m.cut(sport?edge:sole,[[-.085,width,.132,0,-.061],[soleH,width*1.027,.136,0,-.061]],m.near?14:7,.646);
 const foot:Section[]=[
  [soleH,width,.134,0,-.061],[soleH+.013,width,.13,0,-.059],[-.027,width*.96,.116,0,-.05],
  [-.013,width*.94,.094,0,-.034],[.011,width*.882,.069,0,-.009],[.024,width*.841,.056,0,.001]
 ];
 m.cut(top,m.near?foot:[foot[0],foot[3],foot[5]],m.near?14:7,.768,(p,a)=>{
  p[0]-=.004*s*maxFront(a);
  return .902+.09*sin(2*a);
 });
 if(!m.near)return;
 m.cut(sport?gum:darkLeather,[[-.085,width*1.014,.133,0,-.061],[-.079,width*1.016,.134,0,-.061]],14,.68,undefined,false);
 if(sport){
  for(let i=0;i<3;i++){
   const y=-.017+i*.01,z=-.14+i*.021;
   m.cord(thread,[[-.029,y,z+.004],[0,y+.006,z],[.029,y,z+.004]],.0028,4);
  }
  m.cord(cotton,[[s*width,-.04,-.097],[s*width,-.028,-.074],[s*width,-.039,-.034]],.007,5);
 }else{
  m.cord(style===1?brass:darkLeather,[[-.037,-.016,-.105],[0,.008,-.099],[.037,-.016,-.105]],.005,5);
 }
}
const maxFront=(a:number)=>Math.max(0,cos(a));

function leg(m:Pattern,s:number,style:number){
 const shorts=style===3||style===6,wide=style===1;
 const r=style===1?.085:style===5?.079:style===7?.072:.081;
 m.joint=s<0?joint.leftThigh:joint.rightThigh;
 const y=shorts?(style===3?-.255:-.319):-.455;
 const hem=r*(wide?1.032:shorts?.938:.747);
 const thigh:Section[]=[
  [y,hem,hem*1.13],[y+.044,hem*.964,hem*1.08],[-.194,r*.95,r*1.114],
  [-.125,r*.998,r*1.21],[-.052,r*1.06,r*1.27],[.027,r*.961,r*1.184],[.057,r*.721,r*.91]
 ];
 const n=m.count(12,7,4);
 const bottom=shorts?.028:wide?.086:.056;
 const end=shorts?-.407:wide?-.39:-.348;
 const calf:Section[]=[
  [end,bottom,bottom*1.125],[end+.024,bottom*1.049,bottom*1.15],
  [end+.053,bottom*.981,bottom*1.04],[-.213,wide?.084:shorts?.047:.059,wide?.094:.061,0,.008],
  [-.129,wide?.082:.061,wide?.094:.072,0,.012],[-.064,hem*.963,hem],[.034,hem*.87,hem]
 ];
 if(shorts){calf[5]=[-.064,.053,.06];calf[6]=[.03,.052,.059];}
 if(m.near&&!shorts){
  thigh.splice(0,2,...continuous(m.joint,calf.slice(0,6),[
   [-.454,hem*.929,hem*1.04],[-.424,hem,hem*1.127,0,-.005],
   [-.392,hem*.98,hem*1.097],[-.365,hem*1.046,hem*1.16]
  ]));
 }
 m.cut(slacks,m.near?thigh:m.far?[thigh[0],thigh[5]]:[thigh[0],thigh[2],thigh[4],thigh[5]],n,.912,(p,a,k)=>{
  const rise=Math.min(1,Math.max(0,(p[1]+.164)/.12))*Math.max(0,-sin(a)*s);
  p[0]-=.014*s*rise;
  p[2]-=.018*rise*Math.tanh(4*cos(a));
  const ripple=m.near?sin(5*a+p[1]*9)+.55*sin(a*3+p[1]*51):0;
  if(m.near){
   p[0]+=.0027*ripple;
   p[2]+=(wide?.0047:.0031)*ripple;
   p[1]+=.0048*sin(2*a+27*p[1]);
  }
  return (k===0?.8:.96)+.064*ripple-.18*Math.max(0,-s*sin(a));
 });
 if(shorts){
  const skinTop:Section[]=[[-.454,.056,.059],[-.424,.055,.063,0,-.005],[-.392,.057,.063],[y+.034,.066,.079]];
  m.cut(skin,m.near?continuous(m.joint,calf.slice(0,6),skinTop):[skinTop[0],skinTop[3]],n);
  if(m.near)m.cut(cuff,[[y-.006,hem*1.05,hem*1.18],[y+.014,hem*1.05,hem*1.18]],12,.95,undefined,false);
 }
 m.joint=s<0?joint.leftShin:joint.rightShin;
 if(!m.near)m.cut(shorts?skin:slacks,m.far?[calf[0],calf[6]]:[calf[0],calf[4],calf[6]],n,.951);
 if(shorts||!m.far){
  const top=shorts?-.298:-.323;
  m.cut(shorts?white:sole,[[-.407,.036,.041],[top,.046,.054]],m.count(9,6,4));
 }
 shoe(m,s,style);
}

export function limbs(m:Pattern,style:number){
 for(const s of side){arm(m,style,s);leg(m,s,style);}
}
