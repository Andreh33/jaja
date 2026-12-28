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
// The strap goes all the way over the shoulder, then around the back.
// The bag stays above the hip so the thigh can pass freely on each step.
function satchel(m:Pattern,small:boolean){
 const s=small?-1:1;
 const hide=small?fixed(0x362a27,3):fixed(0x854328,3);
 const cover=small?fixed(0x5a4036,3):fixed(0xaa613c,3);
 const x=s*(small?.069:.074),y=small?.038:.017;
 const w=small?.085:.099,z=small?-.137:-.118;
 if(!m.far){
  const strap:Knot[]=[
   [x,y+.027,z,.013],[s*.036,.113,-.15,.015],[-s*.016,.208,-.156,.016],
   [-s*.076,.304,-.113,.016],[-s*.106,.35,-.052,.016],[-s*.114,.369,.012,.016],
   [-s*.117,.338,.076,.015],[-s*.085,.239,.123,.015],[-s*.021,.147,.124,.015],
   [s*.078,.066,.099,.015],[s*.145,.047,.061,.009,-s*.013],
   [s*.165,.042,.001,0,-s*.014],[s*.157,.041,-.074,.009,s*.014],[x+s*.065,y,z,.015]
  ];
  band(m,hide,m.near?strap:strap.filter((_,k)=>![1,4,8].includes(k)));
  if(m.near)m.cord(hide,strap.map(([u,v,w]):Vec=>[u,v,w]),.0028,3);
 }
 const bag:Section[]=[
  [y-.08,w*.84,.029,x,z],[y-.061,w,.043,x,z],
  [y+.031,w,.041,x,z],[y+.062,w*.942,.034,x,z]
 ];
 m.cut(hide,m.far?[bag[0],bag[3]]:bag,m.count(12,7,4),.46,(p,a,k)=>{
  p[1]-=.098*s*(p[0]-x);
  return .69+.09*k+.081*Math.cos(a);
 });
 if(!m.near)return;
 m.cut(cover,[[y-.027,w*.71,.008,x,z-.044],[y-.014,w*.961,.009,x,z-.044],
   [y+.043,w*.982,.009,x,z-.04],[y+.07,w*.93,.027,x,z-.014]],12,.55,(p)=>{
  p[1]-=.098*s*(p[0]-x);
  return 1;
 });
 m.cut(brass,[[y-.033,.019,.004,x,z-.057],[y-.012,.019,.004,x,z-.057]],8,.33);
 m.oval(piping,[x,y-.022,z-.061],[.009,.005,.003],6,3);
 m.cord(brass,[[-s*.007,.164,-.16],[s*.025,.17,-.16]],.0036,6);
 m.cord(hide,[[s*.003,.126,-.156],[-s*.012,.141,-.157],[-s*.021,.186,-.154]],.006,5);
}

function camera(m:Pattern){
 const graphite=fixed(0x222020,6),alloy=fixed(0xb7ada1,4);
 if(!m.far)for(const s of side){
  const path:Knot[]=[
   [s*.071,.148,-.168,.008],[s*.086,.206,-.136,.009],
   [s*.087,.297,-.108,.009],[s*.083,.352,-.079,.009],
   [s*.079,.379,.014,.009],[s*.061,.36,.086,.009],
   [0,.332,.105,.004,.009]
  ];
  band(m,graphite,m.near?path:[path[0],path[3],path[4]]);
  if(m.near)m.cord(graphite,path.map(([u,v,w]):Vec=>[u,v,w]),.0025,3);
 }
 m.cut(graphite,[[.073,.081,.037,0,-.159],[.159,.081,.036,0,-.159]],m.count(10,6,4),.32);
 if(!m.near)return;
 m.cut(alloy,[[.149,.082,.038,0,-.157],[.169,.082,.038,0,-.157]],10,.32);
 m.cut(graphite,[[.169,.028,.021,0,-.158],[.187,.021,.017,0,-.157]],8,.41);
 m.cut(graphite,[[.085,.019,.018,-.062,-.191],[.15,.019,.018,-.062,-.191]],8,.48);
 m.cord(graphite,[[.008,.118,-.19],[.008,.118,-.243]],.043,14);
 m.cord(alloy,[[.008,.118,-.235],[.008,.118,-.239]],.046,14);
 m.cord(fixed(0x213f46,5),[[.008,.118,-.242],[.008,.118,-.245]],.034,14);
 m.cord(graphite,[[.008,.118,-.245],[.008,.118,-.246]],.022,12);
 m.oval(fixed(0x72a39f,5),[.016,.134,-.246],[.008,.006,.003],6,3);
 m.cord(alloy,[[-.062,.168,-.171],[-.062,.174,-.171]],.008,8);
}

export function accessories(m:Pattern,style:number,street=false){
 m.joint=joint.chest;
 if(style===4)backpack(m);
 if(!street)return;
 if(style===1||style===5)satchel(m,style===5);
 if(style===6&&!m.far)camera(m);
}
