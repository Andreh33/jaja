import type {Resident} from './portrait-plaza';
import {fixed,type Pattern,type Section,type Vec} from './model-pattern';
const {sin,cos,PI,max,sqrt}=Math;
const black=fixed(0x17181c),inner=fixed(0x0e0e11),trim=fixed(0x343338);

export function hood(m:Pattern){
 // The neck warmer is pulled up. Keep two fitted rolls below the eyes.
 const scarf:Section[]=[
  [-.063,.045,.051,0,-.045],[-.045,.066,.071,0,-.03],[.008,.072,.077,0,-.026],
  [.022,.074,.083,0,-.025],[.026,.072,.081,0,-.019],[.046,.072,.089,0,-.013],
  [.059,.076,.094,0,-.013],[.07,.076,.092,0,-.011],[.091,.077,.101,0,-.009],[.103,.078,.099,0,-.009]
 ];
 m.cut(fixed(0x292a30),scarf,m.count(44,20,8),.88,(p,a,k)=>{
  p[1]+=k>6?.006*cos(4*a)*max(0,cos(a)):.005*sin(a*3+k*.8);
  p[2]+=k>6?-.007*max(0,cos(a))**8:.003*sin(5*a+k);
  return .84+.11*sin(k*1.65+a*2)+.09*sin(11*a+k*.92);
 });
 // A visor with an underside, bent into a shallow arch.
 const brim=(u:number,v:number):Vec=>{
  const x=2*u-1;
  return [.083*x,.173-.021*x*x+.009*v,-.069+.038*x*x-v*(.035+.053*sqrt(1-x*x))];
 };
 const n=m.count(28,14,7);
 m.panel(black,n,3,brim,true);
 m.panel(inner,n,3,(u,v)=>{const a=brim(u,v);a[1]-=.003;return a});
 m.cord(trim,Array.from({length:n+1},(_,i)=>brim(i/n,1)),.0023,4);
 if(m.near)for(const side of [-1,1]){m.cord(trim,Array.from({length:13},(_,i)=>brim(i/12,.92)),.0005,3);m.cord(trim,[[side*.037,.173,-.089],[side*.031,.191,-.093],[side*.019,.212,-.08],[0,.228,-.052]],.0009,4)}
 m.cut(black,[[.146,.083,.101],[.179,.084,.103],[.209,.067,.089],[.23,.04,.05]],n);
 // Open rings go all the way around the nape. The last ring closes
 // over the brim and doubles as the first section of the crown.
 const rows=[
  [-.059,.028,-.081,.089,.092],[-.037,.048,-.084,.097,.115],[-.018,.059,-.085,.102,.107],
  [.001,.073,-.086,.1,.132],[.034,.083,-.085,.106,.129],[.075,.094,-.093,.109,.137],
  [.121,.096,-.102,.108,.13],[.168,.092,-.114,.106,.127],[.205,.078,-.119,.101,.117],
  [.229,.058,-.118,.091,.108],[.244,.033,-.112,.083,.103],[.25,0,-.106,.076,.094],
 ];
 const rings=m.near?rows:(m.far?[0,5,8,11]:[0,2,4,6,8,9,10,11]).map(i=>rows[i]);
 const last=rings.length-1,cols=m.count(28,16,8);
 const frame=(u:number,v:number,lining=false):Vec=>{
  const [y,edge,front,w,back]=rings[Math.round(v*last)];
  const t=(u*2-1)*(PI-Math.asin(edge/w));
  const d=(back-front)/(1+sqrt(1-(edge/w)**2));
  const fold=(.0037*sin(t*5+v*5)+.003*cos(t*3-7*v))*(1-v);
  const offset=fold-(lining?.003:0);
  return [sin(t)*(w+offset),y+fold*(1-v)*1.6,back-d+(d+offset)*cos(t)];
 };
 m.panel(black,cols,last,frame,true);
 if(!m.far)m.panel(inner,cols,last,(u,v)=>frame(u,v,true));
 m.cut(black,[[.25,.076,.1,0,-.006],[.263,.059,.074,0,-.017],[.269,.032,.046,0,-.027],
  [.27,.004,.009,0,-.025]],cols);
 const edge=Array.from({length:2*last+1},(_,i)=>frame(i<=last?0:1,1-Math.abs(i-last)/last));
 m.cord(trim,edge,.0046,m.near?5:3);
 if(m.near){
  m.cord(trim,Array.from({length:last+1},(_,i)=>frame(.5,i/last)),.0016,4);
  for(const s of [-1,1]){
   const seam=edge.slice(s<0?0:last,s<0?last+1:undefined);
   m.cord(black,seam.map(([x,y,z])=>[x+s*.003,y,z+.006]),.0028,4);
  }
 }
}

// Where hair covers the head, taper the scalp inside it. The same
// hairline drives the fade, so the temples remain joined at every LOD.
function hairline(who:Resident,a:number){
 const front=max(0,cos(a)),back=max(0,-cos(a));
 const fringe=who==='ivan'?.152+.008*sin(3*a-.7):who==='luis'?.183+.009*sin(2*a+.83):.175+.004*sin(3*a);
 return .132+(fringe-.132)*front**.72-back*(who==='luis'?.045:who==='ivan'?.038:.026)+
  .003*sin(a*2)+front*.002*sin(17*a);
}

export function trimScalp(p:Vec,who:Resident,a:number){
 const h=who==='cristian'?.15:hairline(who,a);
 const t=Math.min(1,max(0,(p[1]-h-.002)/.066));
 const taper=1-.29*t*t*(3-2*t);
 p[0]*=taper;
 p[2]*=taper;
}

export function haircut(m:Pattern,who:Resident){
 const ivan=who==='ivan',luis=who==='luis';
 const base=fixed(ivan?0x463a32:luis?0x302722:0x281e1b,2);
 const crown=ivan?.246:luis?.252:.239;
 const lock=(a:number,v:number,lift=0):Vec=>{
  const f=max(0,cos(a)),start=hairline(who,a);
  const theta=v*1.515;
  const fullness=cos(theta)*(1+(.043+.071*max(0,-cos(a)))*sin(v*PI));
  const sweep=(luis?-.019:ivan?.006:.012)*v;
  const wave=(.0023*sin(13*a-4*v)+.0012*sin(23*a+5*v))*sin(PI*v);
  const depth=.103+(.003+(luis?.006:0))*f*f-.006*f*f*f*(1-v)-.014*max(0,-cos(a))*(1-v)**3;
  return [sweep+sin(a)*((luis?.082:ivan?.081:.078)+wave+lift)*fullness,
   start+(crown-start)*sin(theta)+lift*sin(theta)+wave,
   .004-cos(a)*(depth+lift+wave)*fullness];
 };
 const rows=m.streetPortrait?9:m.count(14,7,4),n=m.streetPortrait?32:m.count(66,24,10);
 const slices:Section[]=Array.from({length:rows+1},(_,i)=>[i,.01,.01]);
 const fade:Section[]=[[0,.01,.01],[1,.01,.01],[2,.01,.01]];
 m.cut(fixed(ivan?0x645146:0x584134,2),fade,n,1,(p,a,k)=>{
  const [x,y,z]=lock(a,0);
  const back=max(0,-cos(a)),front=max(0,cos(a));
  const taper=k===0?.876-.27*back:k===1?.967-.095*back:1;
  p[0]=x*taper;p[1]=y-(.021-.018*front+.003*sin(4*a))*(1-k/2);p[2]=z*taper;
  return 1.08-k*.29;
 },false);
 m.cut(base,slices,n,1,(p,a,k)=>{
  const v=k/rows;
  const [x,y,z]=lock(a,v);
  p[0]=x;p[1]=y;p[2]=z;
  return .68+.08*sin(13*a+v*5)+v*.18;
 });
 if(m.far)return;
 // Swept layered strands, graduated down the temples. The quiff on Luis
 // has a higher arc, Andrés wears a neat side part, Iván a lighter fringe.
 const strands=m.streetPortrait?60:m.near?164:27;
 for(let i=0;i<strands;i++){
  const t=(i+.5)/strands,a=(2*t-1)*PI+.028*sin(41.8*i);
  const f=max(0,cos(a)),w=sin(i*36.7);
  const shade=ivan?[0x42332a,0x524033,0x382a23,0x594638]:luis?[0x46362d,0x382a23,0x4f3c30,0x31261f]:[0x33231c,0x47352c,0x382b22,0x251916];
  const count=m.streetPortrait?6:m.near?10:5;
  const path:Vec[]=[],width:number[]=[];
  for(let k=0;k<count;k++){
   const h=k/(count-1),v=(.63+.18*w+.14*sin(i*1.6))*h;
   const comb=f*(luis?-.53:ivan?-.19:.54);
   const phi=a-comb*(sin(h*2.7)+.42*h)+.026*sin(h*7+i)+.08*h+.075*w*h;
   const p=lock(phi,v,(m.streetPortrait?.0022:.0011)+.001*w+.0019*sin(h*PI+i*3.1));
   const frill=luis?.009*sin(h*PI*2+.45)+.006*sin(7*a)+.005*w:ivan?-.004+.005*w:-.005+.005*sin(a*2)+.005*w;
   p[1]+=f*frill*(1-h)**2;
   p[2]-=f*((luis?.009:.0035)*sin(h*PI)+.0025*sin(h*5+i));
   path.push(p);
   width.push(.00011+(m.streetPortrait?.00193:m.near?.00156:.0033)*sin(PI*h)**.52*(1+.48*w));
  }
  m.cord(fixed(shade[i%4],2),path,width,3);
 }
}
