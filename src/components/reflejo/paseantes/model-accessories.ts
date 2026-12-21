import {joint} from './rig';
import {type Pattern,type Vec,type Pigment,type Section,fixed,side,brass,leather,thread} from './model-pattern';

const canvas=fixed(0x37534f),tape=fixed(0x243735),piping=fixed(0x997054,3);

// Lay a woven band along a series of control points around the body.
// Half width follows X over the shoulders, then turns as it meets the bag.
type Knot=[x:number,y:number,z:number,dx:number,dz?:number];
function band(m:Pattern,colour:Pigment,path:Knot[]){
 const at=(u:number,v:number):Vec=>{
  const [x,y,z,dx,dz=0]=path[Math.round(v*(path.length-1))];
  return [x+dx*(u*2-1),y,z+dz*(u*2-1)];
 };
 m.panel(colour,1,path.length-1,at);
 m.panel(colour,1,path.length-1,at,true);
}

function backpack(m:Pattern){
 const pack:Section[]=[
  [-.076,.103,.057,0,.165],[-.058,.132,.075,0,.166],[-.019,.138,.078,0,.166],
  [.183,.129,.072,0,.166],[.264,.127,.066,0,.165],[.306,.107,.051,0,.157],[.322,.068,.035,0,.151]
 ];
 const ids=m.near?[0,1,2,3,4,5,6]:m.far?[0,3,5]:[0,1,4,5];
 m.cut(canvas,ids.map(i=>pack[i]),m.count(14,8,5),.64,(p,a,k)=>{
  p[2]+=.004*Math.sin(6*a+p[1]*9);
  return .72+.27*k/(ids.length-1);
 });
 if(m.far)return;
 for(const s of side){
  const strap:Knot[]=[
   [s*.11,.293,.156,.016],[s*.121,.36,.049,.017],[s*.121,.365,.002,.018],
   [s*.116,.342,-.055,.019],[s*.107,.297,-.093,.019],[s*.101,.216,-.117,.018],
   [s*.119,.137,-.094,.017],[s*.141,.082,-.066,.012,-s*.008],[s*.162,.049,-.003,.003,-s*.012],
   [s*.153,.025,.073,.005,-s*.011],[s*.108,.008,.155,.009]
  ];
  band(m,tape,m.near?strap:strap.filter((_,k)=>[0,2,3,5,8,10].includes(k)));
  if(m.near){
   m.cord(brass,[[s*.108,.151,-.102],[s*.136,.151,-.095]],.0045,6);
   m.cord(leather,[[s*.127,.136,-.096],[s*.146,.07,-.079],[s*.136,.036,-.074]],[.007,.006,.003],5);
  }
 }
 if(!m.near)return;
 m.cut(leather,[[-.079,.104,.057,0,.166],[-.058,.136,.081,0,.166],[-.017,.144,.084,0,.166]],14,.64);
 m.cut(canvas,[[-.026,.092,.032,0,.241],[-.009,.114,.044,0,.241],[.117,.108,.041,0,.232],[.129,.098,.029,0,.23]],12,.55);
 m.cut(piping,[[.08,.114,.042,0,.239],[.098,.114,.042,0,.239]],12,.6,undefined,false);
 m.cord(brass,[[.056,.088,.281],[.056,.057,.287]],.0048,6);
 m.cord(leather,[[-.049,.298,.155],[-.031,.343,.165],[.031,.343,.165],[.049,.298,.155]],.009,6);
 m.cord(piping,[[-.111,.119,.217],[-.11,.258,.209],[-.087,.292,.207],[.087,.292,.207],[.11,.258,.209],[.111,.119,.217]],.0033,5);
 m.cut(leather,[[.172,.028,.004,0,.24],[.205,.028,.004,0,.24]],8,.3);
 m.cord(thread,[[-.014,.18,.245],[.001,.197,.245],[.014,.18,.245]],.0022,4);
}
export function accessories(m:Pattern,style:number){
 m.joint=joint.chest;
 if(style===4)backpack(m);
}
