import {joint} from './rig';
import {type Pattern,type Vec,type Section,side,skin,tint,fixed,cotton,slacks,white,thread,brass,leather} from './model-pattern';

const {sin,cos,abs,min,max,PI}=Math;
const widths=[1.043,.934,1.106,.938,.992,1.013,1.063,.938] as const;
const hem=[-.037,-.031,-.184,-.117,-.132,-.161,-.089,-.178] as const;
const lining=tint(1,0x988a81),piping=tint(1,0xcac1b6),welt=tint(2,0xb4a591);
const indigo=fixed(0x263e55),terracotta=fixed(0xb64932);

function hips(m:Pattern,style:number){
 m.joint=joint.hips;
 const waist=style%2?.162:.128,w=(style===1?.176:.155)*widths[style];
 const profile:Section[]=[
  [-.081,w*.56,.062,0,.002],[-.049,w*.851,.086,0,.007],[-.004,w*1.024,.108,0,.004],
  [.05,w*1.019,.113,0,.003],[waist-.027,w*.98,.109],[waist,w*.93,.103]
 ];
 const indices=m.near?[0,1,2,3,4,5]:m.far?[1,2,5]:[0,2,4,5];
 if(style!==0&&style!==1)for(const row of profile){row[1]*=.87;row[2]*=.79;}
 m.cut(slacks,indices.map(i=>profile[i]),m.count(14,8,5),.85,(p,a,k)=>{
  if(k===0)p[1]+=.024*(1-abs(sin(a)));
  return k?.965:.66;
 });
 if(m.far||style!==0&&style!==1)return;
 m.cut(style===0?leather:welt,[[waist-.038,w,.112],[waist-.006,w*.977,.11]],m.count(16,9,6),.855,undefined,false);
 if(!m.near)return;
 m.cut(brass,[[waist-.037,.027,.005,0,-.112],[waist-.006,.027,.005,0,-.112]],8,.32);
 m.cut(leather,[[waist-.032,.02,.004,0,-.116],[waist-.011,.02,.004,0,-.116]],4,.3);
 for(const s of side){
  m.cord(slacks,[[s*.069,waist-.05,-.105],[s*.066,waist-.023,-.109],[s*.062,waist,-.102]],.0064,4);
  m.cord(welt,[[s*.104,waist-.043,-.092],[s*.127,waist-.081,-.078],[s*.148,waist-.11,-.059]],.0026,4);
 }
 m.cord(welt,[[.016,waist-.04,-.112],[.016,.039,-.115],[.011,.012,-.11]],.0019,4);
}

export function torso(m:Pattern,style:number,uniform?:'work'|'braces'){
 hips(m,style);
 m.joint=joint.chest;
 const fitted=style%2===1&&style!==3;
 const lapels=style===2||style===7,open=lapels||style===4||style===5;
 const bottom=hem[style],w=widths[style],g=style===3?1.13:1;
 const extent=bottom<-.13?.195:bottom<-.08?.181:style===1?.162:.147;
 const center=style===6?.167:style===5?.145:fitted?.134:.151;
 const belly=style===6?.026:style===2?.016:style===5?.013:0;
 const seam:Section[]=[
  [bottom,extent*w*g,(bottom<-.08?.139:.099)*g],[bottom+.018,extent*w*g,(bottom<-.08?.134:.097)*g],
  [bottom*.4,center*w*g+(bottom<-.08?.031:.007),(bottom<-.08?.124:.103)*g],[.051,center*w*g,.1*g,0,.004],
  [.107,(center+.005)*w*g,.109*g],[.174,.158*w*g,.119*g],
  [.221,.165*w*g,fitted?.127:.12*g,0,-.007],[.266,.173*w*g,.112*g,0,-.003],
  [.306,.188*w,.094*g,0,.003],[.329,.171*w,.091,0,.004],
  [.358,.112*w,.077,0,.009],[.384,.068,.068,0,.011]
 ];
 for(const row of seam){
  const projection=belly*max(0,1-abs(row[0]-.067)*5.1);
  row[2]+=projection*.62;
  row[4]=(row[4]??0)-projection*.38;
 }
 function fold(y:number,a:number){
  const gather=max(0,1-abs(y-.041)*6);
  const shoulder=max(0,1-abs(y-.229)*7)*abs(sin(a));
  return .0023*sin(a*7+y*12)+gather*(.0047*sin(9*a+y*4)+.0038*sin(5*a-y*41))+
   shoulder*.0065*sin(4*abs(a)-y*38);
 }
 function front(x:number,y:number,raise=.003):Vec{
  let i=1;
  while(i<seam.length-1&&seam[i][0]<y)i++;
  const a=seam[i-1],b=seam[i],t=min(1,max(0,(y-a[0])/(b[0]-a[0])));
  const w=a[1]+(b[1]-a[1])*t,d=a[2]+(b[2]-a[2])*t;
  const z=(a[4]??0)+((b[4]??0)-(a[4]??0))*t;
  const r=min(1,abs(x/w)**(1/.91));
  return [x,y,z-(d+fold(y,Math.sign(x)*Math.asin(r)))*(1-r*r)**.455-raise];
 }
 const ids=m.near?seam.map((_,k)=>k):m.far?[0,5,8,11]:[0,2,3,6,8,9,11];
 const knit=style===1||style===6;
 const cloth=style===6?white:cotton;
 m.cut(cloth,ids.map(i=>seam[i]),m.count(20,11,7),.91,(p,a,k)=>{
  const pull=m.near?fold(p[1],a):0;
  p[2]-=pull*cos(a);
  if(ids[k]===0)p[1]+=.0043*sin(5*a);
  const axilla=abs(sin(a))**5;
  return (k===0?.74:.97)-.22*axilla-.077*max(0,-cos(a))+.027*sin(9*a)+pull*15;
 });
 if(m.far)return;
 function strip(x:number,bottom:number,top:number,n=7,raise=.006){
  const points:Vec[]=[];
  for(let i=0;i<=n;i++)points.push(front(x,bottom+(top-bottom)*i/n,raise));
  return points;
 }
 function button(x:number,y:number,paint=brass,r=.006){
  const [u,v,z]=front(x,y,.0056);
  m.cord(paint,[[u,v,z+.008],[u,v,z-.0028]],r,6);
 }
 if(knit){
  const palette=style===6?indigo:white;
  const rows=m.near?6:3;
  for(let i=0;i<rows;i++){
   const j=i*(m.near?1:2),k=j<3?3:4;
   const a=seam[k],b=seam[k+1];
   const band=(y:number):Section=>{
    const f=(y-a[0])/(b[0]-a[0]);
    return [y,a[1]+(b[1]-a[1])*f+.003,a[2]+(b[2]-a[2])*f+.003,0,
     (a[4]??0)*(1-f)+(b[4]??0)*f];
   };
   const y=a[0]+(j%3)*.018+.003;
   m.cut(palette,[band(y),band(y+.008)],m.near?20:11,.91,(p,angle)=>{
    const f=(p[1]-a[0])/(b[0]-a[0]);
    if(m.near)p[2]-=(fold(a[0],angle)*(1-f)+fold(b[0],angle)*f)*cos(angle);
    return 1;
   },false);
  }
  m.cut(palette,[[.35,.135,.086,0,.007],[.365,.109,.081,0,.009],[.383,.071,.071,0,.011]],m.near?16:9,.91,undefined,false);
 }
 if(open){
  const low=style===4?bottom+.014:style===5?.118:.07;
  const size=(t:number)=>lapels?.006+.066*t:.041+.029*t;
  const n=m.near?9:4;
  m.panel(style===5?indigo:white,m.near?5:3,n,(u,v)=>front((u*2-1)*size(v),low+(.354-low)*v,.007));
  if(m.near)for(const s of side){
   m.panel(piping,3,7,(u,v)=>{
    const roll=lapels?.007+.043*sin(v*2.7):.012;
    return front(s*(size(v)+u*roll),low+(.354-low)*v,.009+.003*u);
   },s<0);
   if(lapels){
    m.panel(cotton,3,2,(u,v)=>front(s*(.055+.06*u-.015*v),.304+.043*v+.017*u,.018),s<0);
   }
  }
 }
 if(style===0||style===4){
  m.panel(skin,3,3,(u,v)=>front((u*2-1)*(.005+v*.043),.281+v*.081,.011));
  for(const s of side){
   m.panel(piping,3,2,(u,v)=>front(s*(.036+.045*v*u+.018*v),.27+.067*v+.023*u,.016),s<0);
  }
 }
 if(style===3){
  // The gathered hood sits on the shoulder line and arcs down the back.
  m.cut(piping,[[.289,.123,.082,0,.062],[.312,.146,.114,0,.055],[.36,.135,.099,0,.053],[.387,.088,.076,0,.036]],
   m.count(15,9,6),.93,(p,a,k)=>{
    p[1]-=max(0,-cos(a))*(3-k)*.031;
    return .74+.068*k;
   });
  if(m.near){
   for(const s of side){
    m.cord(thread,[[s*.042,.351,-.071],front(s*.045,.307,.014),front(s*.038,.239,.014),front(s*.043,.185,.012)],.0024,4);
    button(s*.043,.183,brass,.0037);
   }
   m.panel(piping,6,3,(u,v)=>front((u*2-1)*(.114-.057*v),-.092+.112*v,.006));
  }
 }
 if(uniform==='work'){
  const tape=fixed(0xe4eeed),trim=fixed(0x293d53);
  for(const a of [.04,.111]){
   m.cut(tape,[[a,.175*w,.119],[a+.032,.176*w,.127]],m.count(20,12,8),.9);
  }
  for(const s of side){
   m.panel(tape,3,7,(u,v)=>front(s*(.063+u*.036+.014*v),.138+v*.204,.021),s<0);
   m.panel(tape,1,1,(u,v)=>[s*(.077+u*.036),.342,-.059+.131*v],s<0);
   m.panel(tape,2,6,(u,v)=>{
    const [x,y,z]=front(s*(.063+u*.036+.014*v),.138+v*.204,.018);
    return [x,y,-z];
   },s>0);
  }
  m.cord(trim,strip(0,-.013,.29,10,.02),.0042,5);
  return;
 }
 if(uniform==='braces'){
  for(const s of side){
   m.panel(leather,3,12,(u,v)=>front(s*(.096+u*.021+.02*(1-v)),bottom+.02+.399*v,.01),s<0);
   m.panel(brass,2,2,(u,v)=>front(s*(.102+u*.024),.148+v*.011,.012),s<0);
  }
  for(let i=0;i<6;i++)button(0,.01+i*.049,leather,.005);
 }
 if(!m.near)return;
 if(style===3){
  // The dropped hood sits on the shoulder seam and folds down the back.
  m.cut(lining,[[.218,.083,.061,0,.108],[.317,.147,.072,0,.065],
   [.368,.135,.091,0,.031],[.392,.103,.08,0,.018]],16,.83,(p,a,k)=>{
   p[1]-=max(0,cos(a))*.086*(k/3);
   return .85+.15*sin(3*a+k);
  });
  m.cut(cotton,[[.306,.115,.096,0,.012],[.356,.142,.112,0,.022],
   [.386,.107,.099,0,.032]],16,.88,(p,a)=>{
   p[1]-=.033*max(0,cos(a));
   return .91+.14*sin(4*a+p[1]*18);
  },false);
  for(const s of side){
   m.cord(piping,[front(s*.111,.329,.017),front(s*.056,.302,.017),
    front(s*.041,.237,.016),front(s*.042,.183,.017)],.004,5);
  }
  m.cord(lining,strip(0,-.09,.305,12,.004),.0033,5);
  m.cord(brass,[front(0,.27,.007),front(.006,.245,.012)],.0047,5);
 }
 if(style===2){
  const silk=fixed(0x75392e),edge=fixed(0xa87251);
  m.panel(silk,4,10,(u,v)=>{
   const w=.009+.013*sin(PI*v);
   return front((u*2-1)*w,.096+.229*v,.017+.003*cos(2*PI*u));
  });
  m.cut(silk,[[.303,.011,.007,0,-.118],[.334,.022,.009,0,-.11]],9,.61);
  for(let i=0;i<5;i++){
   const h=.143+i*.033;
   m.panel(edge,4,1,(u,v)=>front((u-.5)*.032,h+.013*u+.0036*v,.022));
  }
  for(const s of side){
   m.panel(white,4,3,(u,v)=>front(s*(.012+.023*u+.017*v),.292+.046*v+.014*u,.021),s<0);
   m.cord(lining,[front(s*.024,.324,.024),front(s*.046,.301,.02),front(s*.078,.349,.017)],.0024,4);
  }
  m.panel(white,4,2,(u,v)=>front(.078+.062*u,.212+.009*u+.026*v+.014*abs(u-.35),.017));
  m.panel(piping,4,1,(u,v)=>front(.074+.068*u,.207+.011*u+.019*v,.021));
 }
 if(style===0){
  for(const s of side){
   m.panel(piping,4,3,(u,v)=>front(s*(.068+.079*u),.327-.021*u+.013*v,.019),s<0);
   button(s*.083,.327,thread);
  }
 }
 if(style===7){
  button(.073,.271,brass,.012);
  m.cord(thread,[front(.061,.271,.022),front(.073,.276,.025),front(.084,.27,.021)],.0027,4);
 }
 if(style!==4){
  // A folded edge catches the light on the shoulders, the lapel roll
  // and the waist. The same cutting surface drives the top-stitching.
  for(const s of side){
   m.cord(piping,[[s*.063,.369,-.042],[s*.105,.351,-.038],
    [s*.144,.333,-.047],[s*.178,.303,-.038]],.0019,4);
   if(lapels){
    m.cord(lining,[front(s*.009,.077,.012),front(s*.05,.166,.013),front(s*.097,.265,.013),
     front(s*.111,.309,.017)],.0023,4);
   }
  }
  if(!knit)m.cord(piping,Array.from({length:13},(_,i)=>front((i-6)*extent*w*g*.148,bottom+.013,.0035)),.0018,4);
 }
 if(style===0){
  m.cord(piping,strip(.012,bottom+.01,.288),.002,4);
  for(let i=0;i<6;i++)button(0,.01+i*.049,thread,.0044);
  for(const s of side)for(let k=0;k<2;k++){
   m.cord(piping,strip(s*(.054+.009*k),bottom+.016,.27),.0014,4);
  }
 }
 if(lapels||style===5){
  const count=style===5?4:3;
  for(let i=0;i<count;i++){
   const y=bottom+.084+i*.068;
   if(style===7){button(-.036,y);button(.036,y);}
   else button(.012,y);
  }
  for(const s of side){
   m.panel(lining,4,1,(u,v)=>front(s*(.064+.073*u),bottom+.085+.007*v+.023*u,.007),s<0);
   m.panel(cotton,4,1,(u,v)=>front(s*(.064+.073*u),bottom+.09+.016*v+.023*u,.008),s<0);
  }
 }
 if(style===0||style===4){
  for(const s of side){
   const pocket=(u:number,v:number)=>front(s*(.048+.073*u),.154+.074*v-.021*(1-v)*sin(PI*u),.008);
   m.panel(piping,5,3,pocket,s<0);
   m.panel(cotton,5,1,(u,v)=>front(s*(.048+.073*u),.211+.021*v+.002*u,.013),s<0);
   button(s*.083,.202,style===0?thread:brass,.004);
  }
 }
 if(style===5||style===7){
  const silk=style===5?terracotta:fixed(0xcca34d);
  m.cut(silk,[[.322,.088,.092],[.346,.106,.101],[.372,.081,.087],[.394,.071,.069]],14,.88,(p,a,k)=>{
   p[1]+=.014*sin(a+.7*k);return .88+.084*k;
  });
  m.panel(silk,4,6,(u,v)=>front(.08-.066*v+.038*u,.117+.227*v+.013*u,.026+.0061*sin(4*u)));
  m.panel(silk,3,7,(u,v)=>front(-.062+.052*v+.034*u,.191+.168*v-.013*u,.021+.005*sin(5*u)));
 }
}
