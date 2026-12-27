import {joint} from './rig';
import {type Pattern,type Vec,type Section,side,skin,hair,tint,fixed,cotton,slacks,brass} from './model-pattern';

const {cos,sin,PI,sqrt,max}=Math;
const jaw=tint(3,0xd39883,1),lip=tint(3,0xd78d84,1);
const ink=fixed(0x261a18,1),umber=fixed(0x4c3021,1);
const porcelain=fixed(0xcbb8a4,1),lens=fixed(0x293030,5);
const straw=fixed(0xd5b781),reed=fixed(0x835739,3);
const bone=fixed(0xd8c9a6,4);

function expression(m:Pattern,style:number,width:number,profile:Section[]){
 // Infer the front of the cheek at any altitude from the same head
 // sections. The eyelids and lip borders follow a wider or narrower jaw.
 function face(x:number,y:number){
  const at=profile.findIndex(p=>p[0]>=y);
  const a=profile[at-1],b=profile[at],t=(y-a[0])/(b[0]-a[0]);
  const w=(a[1]+(b[1]-a[1])*t)*width,d=a[2]+(b[2]-a[2])*t;
  return (a[4]??0)+((b[4]??0)-(a[4]??0))*t-d*sqrt(max(0,1-(x/w)**2));
 }
 const shade=style===0||style===7;
 const glasses=shade||style===2||style===5;
 for(const s of side){
  const center=.031*s*width;
  if(!shade){
   // Almond-shaped eye aperture with a slightly raised temple.
   const point=(u:number,v:number):Vec=>{
    const f=u*2-1;
    const x=center+.014*f,y=.119+.0012*f*s+(v-.41)*(.0004+.0081*(1-f*f));
    return [x,y,face(x,y)-.0018-.0013*(1-f*f)];
   };
   m.expression=1;
   m.panel(m.near?porcelain:umber,m.near?6:4,2,point);
   if(m.near){
    const z=face(center,.12);
    // Reserve a small range within the eyelid weight for pupils. A close
    // actor can track a target independently of the lid and sclera.
    m.expression=.96;
    m.oval(umber,[center,.1198,z-.0033],[.0057,.0045,.0029],8,3);
    m.oval(ink,[center,.12,z-.0056],[.0029,.003,.0013],6,3);
    m.oval(porcelain,[center-.0013,.1217,z-.0069],[.00091,.00084,.00062],5,2);
    m.expression=1;
    m.cord(ink,[point(.03,1),point(.36,1),point(.69,1),point(.99,1)],[.00053,.00084,.00089,.00045],4);
    // Lid rolls track the aperture when the eye closes.
    m.cord(jaw,[point(.06,0),point(.34,0),point(.62,0),point(.95,0)],[.00034,.00096,.00096,.00029],4);
    m.cord(skin,[point(.08,1.26),point(.36,1.26),point(.69,1.26),point(.96,1.26)],[.00056,.0013,.0013,.00056],4);
   }
   m.expression=0;
  }
  if(m.near){
   const brow:Vec[]=[[.014,.133],[.027,.135],[.041,.136],[.053,.132]].map(([u,y])=>{
    const x=s*u*width;
    return [x,y,face(x,y)-.0024];
   });
   m.cord(tint(4,0xbcb8b2,2),brow,[.0014,.00295,.00261,.00051]);
   const ear=s*.076*width;
   m.oval(skin,[ear,.109,-.001],[.011,.029,.016],8);
   m.oval(jaw,[ear+s*.008,.111,-.003],[.004,.016,.009],6,3);
   if(style%2)m.oval(brass,[ear+s*.008,.086,-.007],[.004,.005,.004],6,3);
  }
  if(glasses){
   const x=s*.034*width;
   const rim=style===5?brass:fixed(0x372b25,3);
   const coords=(u:number,v:number):Vec=>[x+.026*u,.119+.018*v,-.104+.008*s*u];
   if(shade)m.cut(lens,[
    [.101,.017,.0026,x,-.104],[.105,.024,.0029,x,-.104],[.131,.026,.0032,x,-.104],[.136,.022,.0026,x,-.104]
   ],m.near?8:6,.58,p=>{p[2]+=(p[0]-x)*s*.307;return 1;});
   if(m.near){
    const ring:Vec[]=[];
    for(let i=0;i<=12;i++){
     const a=i/12*PI*2;
     ring.push(coords(cos(a),sin(a)));
    }
    m.cord(rim,ring,.0019,4);
    m.cord(rim,[coords(s,.25),[s*.074,.124,-.051],[s*.079,.119,.002]],.0018,4);
   }
  }
 }
 if(glasses)m.cord(ink,[[-.009,.122,-.104],[0,.126,-.106],[.009,.122,-.104]],.0017,4);
 const nose=style%2?.92:1.04;
 m.cut(skin,[
  [.081,.005,.007,0,-.091],[.086,.014*nose,.009,0,-.098],[.092,.009,.014,0,-.101],
  [.106,.0075,.011,0,-.098],[.127,.006,.008,0,-.089],[.136,.009,.005,0,-.084]
 ],m.near?11:5,.94,(p,a,k)=>{
  if(k===1||k===2)p[1]-=.0024*max(0,cos(a));
  return k<2?.65:1;
 });
 if(!m.near){
  m.panel(tint(3,0x964f46,1),4,1,(u,v)=>{
   const x=(u-.5)*.043;
   m.expression=-4*u*(1-u)*(1-v);
   return [x,.061+.002*(x/.021)**2+(v-.5)*(.0009+.003*4*u*(1-u)),face(x,.061)-.003];
  });
  m.expression=0;
  return;
 }
 for(const s of side)m.oval(jaw,[s*.007,.085,-.106],[.0035,.0016,.002],5,2);
 const lips=(u:number,v:number):Vec=>{
  const k=2*u-1,x=(style%2?.0228:.0216)*k;
  const y=.061+.002*k*k+(v-.5)*(.0009+.009*(1-k*k))-.0013*Math.exp(-52*k*k);
  return [x,y,face(x,y)-.0027-.0013*sin(v*PI)];
 };
 // The lip edge and inside of the mouth meet at the same line. Its
 // corners stay put while the lower lip follows the speaking gesture.
 m.panel(lip,10,2,(u,v)=>lips(u,.56+.44*v));
 m.panel(tint(3,0x4c2631,1),10,1,(u,v)=>{
  m.expression=-(1-v)*4*u*(1-u);
  return lips(u,.42+.14*v);
 });
 m.panel(lip,10,2,(u,v)=>{
  m.expression=-4*u*(1-u)*(.69+.31*v);
  return lips(u,.42*v);
 });
 m.expression=0;

 if(style===0||style===4||style===6){
  const beard=tint(4,0xcac6bd,2);
  for(const s of side){
   m.cord(beard,[[s*.001,.073,-.098],[s*.016,.071,-.094],[s*.026,.066,-.086]],
    style===6?[.004,.0068,.004]:[.0029,.004,.0021],5);
  }
  if(style!==6)m.cut(beard,[
   [.011,.023,.024,0,-.041],[.021,.048,.045,0,-.037],[.046,.063,.058,0,-.025],
   [.058,.067,.067,0,-.02]
  ],16,.89,(p,a,k)=>{
   const cheek=sin(a)**2;
   p[1]+=.049*cheek*(k/3)**2;
   p[2]-=.008*max(0,cos(a));
   return .84+.13*cheek;
  });
 }
}

function coiffure(m:Pattern,style:number,width:number,croppedForHat=false){
 const cropped=style===0||style===3||style===7;
 const cap=style===2||style===4,hat=style===6;
 const curls=style===1&&!croppedForHat,bob=style===7;
 const size=width*(curls?1.13:cap||hat?.955:1.027);
 const n=m.count(24,10,6);
 const locks:Section[]=[
  [.092,.081,.099,0,.006],[.17,.085,.103,0,.006],[.21,.074,.09,0,.006],
  [.238,.048,.057,0,.007],[.246,.019,.027,0,.007]
 ];
 m.cut(hair,m.far?[locks[0],locks[2],locks[4]]:locks,n,1,(p,a,k)=>{
  p[0]*=size;
  if(k===0){
   const front=max(0,cos(a));
   p[1]+=.068*front-.039*max(0,-cos(a))+.013*sin(2*a);
   p[0]*=.966;p[2]*=.949;
  }
  if(k===1)p[1]+=.019*max(0,cos(a));
  if(k>0&&(cap||hat)){p[1]=.158+(p[1]-.158)*.66;p[2]*=.926}
  else if(m.near&&k<4){
   p[0]+=.0018*sin(10*a+k)*sin(a);
   p[2]-=.0018*sin(10*a+k)*cos(a);
  }
  if(!cap&&!hat)p[1]+=(curls?.016:cropped?.006:.009)*(k/4);
  return .73+.19*k/4+.084*sin(7*a+.5*k);
 });
 if(curls||bob){
  for(const s of side){
   const height=bob?.028:.073;
   m.cut(hair,[[height,.027,.063,s*.073,.018],[.114,.035,.092,s*.07,.02],[.179,.033,.08,s*.062,.024],
    [.218,.023,.043,s*.048,.02]],m.count(10,6,4),.84,(p,a,k)=>{
    p[1]+=(k?0:.013)*sin(3*a);
    return .94+.09*sin(4*a);
   });
   if(m.near)for(let i=0;i<5;i++){
    const dx=.074+.006*sin(4*i),depth=.065-.028*i;
    m.cord(tint(4,i%2?0xd4c0ac:0xf9eecc,2),
     [[s*.061,.187,depth*.7],[s*dx,.154,depth],[s*.097,.112,depth+.005],
      [s*.089,.073,depth-.003],[s*(.075+.008*sin(i)),height+.009*cos(i*4),depth]],
     [.003,.0056,.0048,.004,.00064],3);
   }
   if(m.near&&curls)for(let i=0;i<5;i++){
    const a=1.09+.425*i;
    m.oval(hair,[s*.086*sin(a),.171+.018*cos(7*a),-.094*cos(a)],[.026,.041,.034],6,3);
   }
  }
 }
 if(style===3||style===5){
  const high=style===3;
  const at:Vec=[0,high?.207:.124,high?.091:.104];
  m.oval(hair,at,[.046,.041,.049],m.count(10,7,5),m.near?5:3);
  if(high){
   m.cord(hair,[at,[.013,.216,.147],[.02,.148,.176],[.03,.057,.159],[.043,.011,.158]],
    [.024,.036,.03,.021,.005],m.count(9,6,4));
   if(m.near)m.oval(cotton,[.007,.215,.126],[.033,.036,.015],8);
  }
 }
 if(!cap&&!hat)return;
 const fabric=hat?straw:style===2?slacks:cotton;
 const crown:Section[]=hat?[[.166,.094,.105],[.183,.095,.105],[.239,.084,.093],[.25,.071,.08]]:
  [[.164,.087,.111],[.181,.095,.114],[.219,.081,.098],[.244,.053,.058],[.252,.012,.016]];
 m.cut(fabric,m.far?[crown[0],crown[2],crown[crown.length-1]]:crown,n,.93,(p,a,k)=>{
  if(style===2){p[1]-=.024*max(0,cos(a))*(1-k/(m.far?2:4));p[2]-=.018*max(0,cos(a))*sin(k*PI/(m.far?2:4));}
  return .89+.09*cos(a*6);
 });
 if(hat){
  m.cut(straw,[[.16,.154,.167],[.169,.154,.167]],n,.97,(p,a)=>{
   p[1]+=.012*sin(2*a);
   return 1;
  });
  if(!m.far)m.cut(reed,[[.175,.096,.106],[.191,.096,.106]],n,.93,undefined,false);
 }else{
  m.cut(fabric,[[.145,.077,.062,0,-.088],[.151,.077,.062,0,-.088]],m.count(14,8,5),.72,p=>{
   p[1]-=p[2]*.115+p[0]*p[0]*3.1+(style===2?.014:0);
   return .87;
  });
  if(m.near&&style===4)m.oval(bone,[0,.203,-.109],[.014,.011,.003],7,3);
 }
}

export function portrait(m:Pattern,style:number,croppedForHat=false){
 m.joint=joint.head;
 const width=[1,.94,1.055,.928,1.017,.962,.993,.94][style];
 const profile:Section[]=[
  [.017,.023,.021,0,-.049],[.026,.043,.039,0,-.039],[.039,.056,.052,0,-.03],
  [.061,.065,.074,0,-.013],[.084,.072,.089,0,-.002],[.101,.078,.096,0,.003],
  [.119,.077,.095,0,.005],[.136,.079,.098,0,.004],[.166,.08,.096,0,.004],
  [.195,.074,.087,0,.005],[.223,.049,.063,0,.006],[.232,.026,.036,0,.005]
 ];
 const ids=m.near?profile.map((_,i)=>i):m.far?[1,4,8,10]:[0,2,4,6,8,9,10];
 m.cut(skin,ids.map(i=>profile[i]),m.count(28,12,6),1,(p,a,k)=>{
  const front=max(0,cos(a)),x=Math.abs(p[0]),row=ids[k];
  const arch=Math.exp(-(((x-.032)/.019)**2))*front;
  const hollow=row===6?arch:0;
  const cheek=row===5?arch:0;
  p[2]+=.0023*hollow-.0026*cheek-(row===7?.0024*arch:0);
  p[0]*=width*(row<4?1+(style%2?-.048:.026):1);
  m.expression=row<3?-.79*front:0;
  return (row<2?.73:1)-.095*sin(a)**2-.31*hollow-.052*cheek;
 });
 m.expression=0;
 m.cut(tint(3,0xe9d4c7,1),[[-.067,.06,.059,0,.013],[.026,.052,.054,0,.01],[.094,.056,.054,0,.007]],m.count(12,8,5),1,(_,a,k)=>.86+.11*k-.22*max(0,cos(a)),false);
 if(!m.far)expression(m,style,width,profile);
 coiffure(m,style,width,croppedForHat);
}
