import {joint} from './rig';
import {type Pattern,type Vec,type Section,side,skin,hair,tint,fixed,cotton,slacks,brass} from './model-pattern';

const {cos,sin,PI,sqrt,max,min,exp,abs}=Math;
const jaw=tint(3,0xd39883,1),lip=tint(3,0xd78d84,1);
const ink=fixed(0x261a18,1),umber=fixed(0x4c3021,1);
const porcelain=fixed(0xb8a797,1),lens=fixed(0x293030,5);
const straw=fixed(0xd5b781),reed=fixed(0x835739,3);
const bone=fixed(0xd8c9a6,4);

const soft=(v:number)=>exp(-v*v);
const widths=[1,.94,1.055,.928,1.017,.962,.993,.94];
export const eyeSpacing=(style:number)=>.031*widths[style];

function relief(x:number,y:number,style:number){
 const u=abs(x)*1000,v=y*1000;
 const nose=soft(u/(style%2?9.8:12.1));
 const bridge=13*soft((v-102)/24)+(style===2||style===6?16:13)*soft((v-87)/8.6);
 const alar=soft((u-12)/6.7)*soft((v-83)/6.1);
 const socket=soft((u-31)/17)*soft((v-119)/10);
 const brow=soft((u-32)/24)*soft((v-135)/9);
 const cheek=soft((u-40)/22)*soft((v-99)/17);
 const hollow=soft((u-47)/18)*soft((v-72)/17);
 const mouth=soft(u/27)*soft((v-61)/9);
 const chin=soft(u/25)*soft((v-31)/11);
 return (5.6*socket-3.6*brow-6.1*cheek+(style===5?4.1:1.9)*hollow-
   nose*bridge-8.3*alar-5*mouth-4*chin)*.001;
}

// Five rings run from the concha to the helix and roll back into the
// temple. Keep the lobe soft and the upper ear slightly swept back.
function ear(m:Pattern,s:number,width:number,stud:boolean){
 const root=s*.077*width;
 const profile:Section[]=[
  [.003,.064,.001],[.008,.41,.002],[.005,.68,.009],[.01,.84,.011],[-.009,1,.001]
 ];
 m.cut(skin,profile,11,1,(p,a,k)=>{
  const [offset,r]=profile[k];
  const up=sin(a)*r,back=-s*cos(a)*r;
  const t=up*.027+.0037*back;
  const ridge=k===1?.0037*max(0,up)-.002*max(0,-back):0;
  p[0]=root+s*(offset+.003*up+.0043*back+ridge);
  p[1]=.106+t;
  p[2]=-.003+.016*back*(1+.23*up)+.0053*up;
  return [.36,.86,.54,.97,.64][k]-.079*back;
 });
 if(stud)m.oval(brass,[root+s*.006,.085,-.009],[.0035,.004,.0033],5,3);
}

function expression(m:Pattern,style:number,width:number,profile:Section[],close:boolean){
 // Infer the front of the cheek at any altitude from the same head
 // sections. The eyelids and lip borders follow a wider or narrower jaw.
 function bounds(y:number){
  const at=profile.findIndex(p=>p[0]>=y);
  const a=profile[at-1],b=profile[at],t=(y-a[0])/(b[0]-a[0]);
  const w=a[1]+(b[1]-a[1])*t,d=a[2]+(b[2]-a[2])*t;
  return {w,d,z:(a[4]??0)+((b[4]??0)-(a[4]??0))*t};
 }
 function face(x:number,y:number){
  const {w,d,z}=bounds(y);
  const f=sqrt(max(0,1-(x/w)**2));
  return z-d*f+f*f*relief(x,y,style);
 }
 const shade=style===0||style===7;
 const glasses=shade||style===2||style===5;
 for(const s of side){
  const center=eyeSpacing(style)*s;
  if(!shade){
   // Almond-shaped eye aperture with a slightly raised temple.
   const point=(u:number,v:number):Vec=>{
    const f=u*2-1;
    const x=center+.0141*f,y=.119+.00116*f*s+(v-.414)*(.00059+.0092*(1-f*f));
    const roll=.0026*(1-f*f)*(1-.31*(2*v-1)**2);
    return [x,y,face(x,y)-.0016-roll];
   };
   m.expression=close?.9:1;
   m.panel(m.near?porcelain:umber,close?9:m.near?6:4,close?3:2,point);
   if(m.near){
    if(!close){
     // Rigs without the crowd shader still need a physical iris.
     const z=face(center,.12);
     m.expression=.96;
     m.oval(umber,[center,.1198,z-.0047],[.0057,.0047,.0028],7,3);
     m.oval(ink,[center,.12,z-.0072],[.003,.003,.0013],6,3);
     m.oval(fixed(0xede6d7,1),[center-.0013,.1217,z-.0084],[.00085,.0008,.0006],5,2);
    }
    m.expression=1;
    m.panel(ink,8,1,(u,v)=>point(u,1+.12*v));
    m.panel(jaw,8,1,(u,v)=>point(u,.14*v-.14));
    m.panel(skin,8,2,(u,v)=>point(u,1.12+.31*v));
   }
   m.expression=0;
  }
  if(m.near){
   m.expression=close?.71:0;
   m.panel(tint(4,0xcac1b2,2),8,2,(u,v)=>{
    const x=s*width*(.013+.041*u);
    const rise=(style%2?.0054:.0033)*sin(2.81*u)-.0047*u**5;
    const thickness=(style%2?.0043:.0063)*(.17+.86*sin(PI*(.231+.769*u)));
    const y=.1327+rise+(v-.41)*thickness+.0007*s;
    return [x,y,face(x,y)-.0022-.0012*sin(PI*v)];
   },s<0);
   m.expression=0;
   if(style!==1&&style!==7)ear(m,s,width,style%2===1);
  }
  if(glasses){
   const x=s*.034*width;
   const rim=style===5||style===7?brass:fixed(0x372b25,3);
   const power=style===0?.73:style===7?.86:1;
   const coords=(u:number,v:number):Vec=>{
    const r=Math.sign(u)*abs(u)**power,t=Math.sign(v)*abs(v)**power;
    return [x+.026*r*(1+(shade?.1:0)*t),.119+.018*t+(style===7?.004:.001)*s*r,
      -.102+.009*s*r+.003*abs(r)**2];
   };
   if(shade)m.cut(lens,[[0,1,1],[0,1,1]],m.near?15:7,1,(p,a,k)=>{
    const f=k?.26:1;
    [p[0],p[1],p[2]]=coords(f*cos(a),f*sin(a));
    p[2]-=.0032*k;
    return 1;
   });
   if(m.near){
    const ring:Vec[]=[];
    const n=shade?15:16;
    for(let i=0;i<=n;i++){
     const a=i/n*PI*2;
     ring.push(coords(cos(a),sin(a)));
    }
    m.cord(rim,ring,shade?.0021:.00144,4);
    m.cord(rim,[coords(s,.16),[s*.074,.124,-.051],[s*.081,.121,.001]],.00174,4);
   }
  }
 }
 if(glasses)m.cord(ink,[[-.009,.122,-.108],[0,.126,-.11],[.009,.122,-.108]],.0016,4);
 if(!m.near){
  m.panel(tint(3,0x964f46,1),4,1,(u,v)=>{
   const x=(u-.5)*.043;
   m.expression=-4*u*(1-u)*(1-v);
   return [x,.061+.002*(x/.021)**2+(v-.5)*(.0009+.003*4*u*(1-u)),face(x,.061)-.003];
  });
  m.expression=0;
  return;
 }
 for(const s of side){
  m.panel(tint(3,0x704442,1),4,1,(u,v)=>{
   const x=s*(.005+.008*u),y=.081+.002*u+.0019*(v-.5)*(.16+4*u*(1-u));
   return [x,y,face(x,y)-.0022];
  },s<0);
 }
 const lips=(u:number,v:number):Vec=>{
  const k=2*u-1,x=(style%2?.0238:.0226)*k;
  const bow=.00137*soft((abs(k)-.27)/.19)-.00091*soft(k/.17);
  const y=.0606+(.0015+.0014*sin(style*2))*k*k+(v-.46)*(.0008+.0106*(1-k*k))+bow*v;
  return [x,y,face(x,y)-.0029-.0024*sin(v*PI)*(1-k*k)];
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
   const line:Vec[]=[[.0007,.073],[.013,.071],[.022,.067],[.027,.059]].map(([x,y])=>[s*x,y,face(x,y)-.0031]);
   m.cord(beard,line,style===6?[.004,.0068,.005,.002]:[.0037,.0047,.004,.0018],5);
  }
  if(style!==6)m.panel(beard,18,5,(u,v)=>{
   const a=(u-.5)*PI;
   const edge=.047+.062*sin(a)**2+.008*soft((abs(a)-.49)/.19)-.009*sin(2*a)**2+.0014*sin(27*a);
   const y=.0171+(edge-.0171)*v,{w}=bounds(y);
   const r=.0013+.0043*(1-v)+.0012*sin(23*a+v);
   const x=w*sin(a);
   m.expression=-.79*cos(a)*min(1,max(0,1-(y-.043)/.012));
   return [x+r*sin(a),y-.0065*(1-v),face(x,y)-r*cos(a)];
  });
  m.expression=0;
 }
}

function coiffure(m:Pattern,style:number,width:number,croppedForHat=false){
 const cap=style===2||style===4,hat=style===6;
 const curls=style===1&&!croppedForHat,bob=style===7;
 const size=width*(curls?1.09:cap||hat?1.007:1.027);
 const n=m.count(24,10,6);
 const locks:Section[]=[
  [.092,.081,.099,0,.006],[.17,.085,.103,0,.006],[.21,.074,.09,0,.006],
  [.238,.048,.057,0,.007],[.246,.019,.027,0,.007]
 ];
 const tight=cap||hat;
 const wave=curls?.0058:bob?.0033:.0016;
 const part=style===5?-.56:curls?.17:bob?.49:-.45;
 function crownPoint(a:number,k:number):Vec{
  const [height,w,d]=locks[k];
  const co=cos(a),si=sin(a),front=max(0,co),back=max(0,-co);
  const bend=wave*sin(a*9+1.35*k)*(k===4?0:1);
  const volume=style===0?.002:style===5?.008:curls?.017:.006;
  const flow=(style===5?-.011:curls?.012:.004)*k*.25;
  let x=w*size*si+flow,z=.006-d*co,y=height;
  if(k===0){
   const arch=style===0?.083:style===5?.078:bob?.067:.071;
   const dip=(style===3?.005:.012)*soft((si-part)/.21)*front;
   y+=arch*front-.02*back+.017*soft(co/.22)+.008*sin(3*a)-dip;
   if(style===3)y+=.005*front+.007*back;
   x*=.956-.036*back;
   z*=.968-.091*back;
  }
  if(k===1)y+=.022*front+.01*si;
  if(k>0&&tight){y=.158+(y-.158)*.66;z*=.973}
  if(!tight)y+=volume*k*.25;
  return [x+bend*si,y+bend*.55,z-bend*co];
 }
 m.cut(hair,m.far?[locks[0],locks[2],locks[4]]:locks,n,1,(p,a,k)=>{
  [p[0],p[1],p[2]]=crownPoint(a,m.far?k*2:k);
  return .71+.21*k/4+.12*sin(7*a+.5*k)+.08*cos(11*a+k);
 });
 if(m.near&&!cap&&!hat){
  // Directional locks lie over the same curved surface as the roots.
  // The part pulls them to opposite sides instead of a uniform fringe.
  for(let i=0;i<13;i++){
   const a0=(i-6)*.17+.035*sin(5*i);
   const turn=(part-a0)*(style===3?.28:.49)+.042*cos(5*i);
   const sweep=style===3?.001:style===0?.003:curls?.006:.004;
   m.panel(tint(4,i%3===0?0xc4b7aa:i%3===1?0xf7eddc:0xe9ded2,2),2,5,(u,v)=>{
    const a=a0+turn*v+(u-.5)*(.031+.248*sin(PI*v)**.54);
    const t=v*3.44,k=Math.floor(t),p=crownPoint(a,k),q=crownPoint(a,k+1);
    const raise=.001+.0031*sin(PI*u)*sin(PI*v);
    return [p[0]+(q[0]-p[0])*(t-k)+raise*sin(a),
     p[1]+(q[1]-p[1])*(t-k)-sweep*(1-v)**6*(.7+.61*sin(i*2))+.002*v,
     p[2]+(q[2]-p[2])*(t-k)-raise*cos(a)];
   });
  }
 }
 if(curls||bob){
  for(const s of side){
   const h=bob?.027:.069;
   const fall:Section[]=[
    [h,.012,.056,s*.077,.026],[h+.024,.023,.072,s*.074,.027],
    [h+.047,.028,.08,s*.072,.024],[.137,.033,.09,s*.069,.026],
    [.174,.034,.084,s*.062,.023],[.207,.035,.062,s*.054,.019],[.228,.021,.029,s*.04,.013]
   ];
   function lock(a:number,k:number):Vec{
    const [y,w,d,x=0,z=0]=fall[k];
    const curl=curls?.0073*sin(6*a+1.77*k+s):.0024*sin(3*a+.76*k);
    return [x+(w+curl)*sin(a),y+curl*.77+(k===0?.009*sin(4*a+s):0),z-(d+curl)*cos(a)];
   }
   const rings=m.near?[0,1,2,3,4,5,6]:[0,3,4,6];
   m.cut(hair,rings.map(i=>fall[i]),m.count(curls?15:11,6,4),1,(p,a,k)=>{
    [p[0],p[1],p[2]]=lock(a,rings[k]);
    return .81+.135*sin(5*a+.95*k)+.055*cos(7*a-1.11*k);
   });
   if(m.near)for(let i=0;i<(curls?10:6);i++){
    const angle=(.26+i*(curls?.276:.455))*s;
    m.panel(tint(4,i%2?0xcdbdae:0xfff3dd,2),2,6,(u,v)=>{
     const a=angle+(u-.5)*(.027+.44*sin(PI*v))+.14*cos(i+v*5);
     const p=lock(a,Math.round(v*6));
     const r=.002+.0032*sin(PI*u);
     return [p[0]+r*sin(a),p[1]-.004*(1-v)**4,p[2]-r*cos(a)];
    });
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
  if(style===2){p[1]-=.015*max(0,cos(a))*(1-k/(m.far?2:4));p[2]-=.018*max(0,cos(a))*sin(k*PI/(m.far?2:4));}
  if(style===4&&k===0)p[1]-=.011*max(0,cos(a));
  return .89+.09*cos(a*6);
 });
 if(hat){
  m.cut(straw,[[.16,.154,.167],[.169,.154,.167]],n,.97,(p,a)=>{
   p[1]+=.012*sin(2*a);
   return 1;
  });
  if(!m.far)m.cut(reed,[[.175,.096,.106],[.191,.096,.106]],n,.93,undefined,false);
 }else{
  m.cut(fabric,[[.157,.079,.062,0,-.088],[.164,.079,.062,0,-.088]],m.count(14,8,5),.72,p=>{
   p[1]+=(p[2]+.1)*.12-p[0]*p[0]*2.33-(style===2?.009:0);
   return .87;
  });
  if(m.near&&style===4)m.oval(bone,[0,.201,-.11],[.014,.011,.003],7,3);
 }
}

export function portrait(m:Pattern,style:number,croppedForHat=false,close=false){
 m.joint=joint.head;
 const width=widths[style];
 const profile:Section[]=[
  [.017,.023,.021,0,-.049],[.026,.043,.039,0,-.039],[.04,.056,.052,0,-.029],
  [.061,.065,.074,0,-.012],[.074,.069,.081,0,-.005],[.081,.071,.085,0,-.002],
  [.087,.073,.089,0,.001],[.094,.075,.092,0,.002],[.105,.077,.094,0,.004],
  [.119,.077,.095,0,.005],[.135,.079,.098,0,.004],[.166,.08,.096,0,.004],
  [.195,.074,.087,0,.005],[.223,.049,.063,0,.006],[.232,.026,.036,0,.005]
 ];
 const jawWidth=[1.046,.978,1.06,.917,1.02,.939,.99,.922][style];
 const cheek=[1,1.039,1.04,.982,.979,.955,1.028,.993][style];
 profile.forEach((row,i)=>{
  const jaw=max(0,1-i*.19);
  row[1]*=width*(1+(jawWidth-1)*jaw+(cheek-1)*soft((i-5)/2.3));
  if(i<3)row[0]+=jaw*(style===1?.004:style===2||style===5?-.0025:0);
 });
 const ids=m.near?profile.map((_,i)=>i):m.far?[1,6,11,13]:[0,2,3,4,6,8,9,10,11,13];
 const head=ids.map(i=>profile[i]);
 m.cut(skin,head,m.count(26,11,6),1,(p,angle,k)=>{
  const a=angle-(m.near?.48:m.far?0:.32)*sin(angle);
  const [y,w,d,,z=0]=head[k];
  p[0]=w*sin(a);p[2]=z-d*cos(a);
  const front=max(0,cos(a)),x=Math.abs(p[0]),row=ids[k];
  const arch=soft((x-.032)/.019)*front;
  const hollow=row===9?arch:0;
  const cheek=row===8?arch:0;
  if(front>0)p[2]+=front*front*relief(x,y,style);
  if(row>6){
   const t=min(1,max(0,(y-.147+.068*(1-front))/.065));
   p[0]*=1-.29*t*t;p[2]*=1-.29*t*t;
  }
  m.expression=row<3?-.79*front:0;
  const shade=soft(x/.018)*front;
  return (row<2?.73:1)-.12*sin(a)**2-.31*hollow-.052*cheek-(row===5?.27*shade:0);
 });
 m.expression=0;
 const n=style%2?.91:style===2||style===6?1.09:1;
 m.cut(tint(3,0xe9d4c7,1),[[-.067,.064*n,.061,0,.014],[.022,.048*n,.051,0,.011],[.094,.057*n,.054,0,.009]],m.count(12,8,5),1,(_,a,k)=>.76+.11*k-.23*max(0,cos(a)),false);
 if(!m.far)expression(m,style,width,profile,close);
 coiffure(m,style,width,croppedForHat);
}
