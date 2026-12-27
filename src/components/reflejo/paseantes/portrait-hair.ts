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
 // The hood wraps around the skull. The continuous rolled border frames the cap.
 const shell=(u:number,v:number):Vec=>{
  const t=(.23+.72*u)*PI*2;
  const x=sin(t),y=-cos(t);
  const a=(v-1)*1.45,w=1-.97*(1-cos(a)),d=sin(a);
  return [.112*x*w*(1+.035*cos(7*t+3*v)),.112+(.15*y-.007)*w+.024*d,
    -.093-.023*y-.23*d+.005*sin(4*t)];
 };
 // Opening spans cheeks to crown and closes in front under the jaw.
 const frame=(u:number,v:number)=>shell((u-.59)/.72+.5,v);
 m.panel(black,m.count(28,16,8),m.count(10,6,4),frame,true);
 m.panel(inner,m.count(28,16,8),5,(u,v)=>{const [x,y,z]=frame(u,v);return [x*.965,.107+(y-.107)*.96,z+.003]});
 m.panel(black,m.count(28,16,8),1,(u,v)=>{
  const [x,y,z]=frame(u,1);
  return [x*(1-.035*v),y+(.107-y)*.04*v,z+.003*v];
 },true);
 m.oval(black,[0,.111,.128],[.03,.04,.016],9,5);
 m.cord(trim,Array.from({length:n*2+1},(_,i)=>frame(i/(n*2),1)),.0046,5);
 if(m.near)m.cord(black,Array.from({length:13},(_,i)=>frame(.49,i/12)),.0023,4);
}

export function haircut(m:Pattern,who:Resident){
 const ivan=who==='ivan',luis=who==='luis';
 const base=fixed(ivan?0x463a32:luis?0x302722:0x281e1b,2);
 const crown=ivan?.246:luis?.252:.239;
 const outline=(a:number)=>{
  const front=max(0,cos(a)),back=max(0,-cos(a));
  const hairline=ivan?.152+.008*sin(3*a-.7):luis?.183+.009*sin(2*a+.83):.175+.004*sin(3*a);
  return .132+(hairline-.132)*front**.72-back*(luis?.058*back:ivan?.043:.025)+.003*sin(a*2)+front*.002*sin(17*a);
 };
 const lock=(a:number,v:number,lift=0):Vec=>{
  const f=max(0,cos(a)),start=outline(a);
  const theta=v*1.515;
  const fullness=cos(theta)*(1+.038*sin(v*PI));
  const sweep=(luis?-.019:ivan?.006:.012)*v;
  const wave=(.0023*sin(13*a-4*v)+.0012*sin(23*a+5*v))*sin(PI*v);
  const depth=.103+(.003+(luis?.006:0))*f*f-.006*f*f*f*(1-v);
  return [sweep+sin(a)*(.0815+wave+lift)*fullness,
   start+(crown-start)*sin(theta)+lift*sin(theta)+wave,
   .004-cos(a)*(depth+lift+wave)*fullness];
 };
 const rows=m.streetPortrait?9:m.count(14,7,4),n=m.streetPortrait?32:m.count(66,24,10);
 const slices:Section[]=Array.from({length:rows+1},(_,i)=>[i,.01,.01]);
 const fade:Section[]=[[0,.01,.01],[1,.01,.01],[2,.01,.01]];
 m.cut(fixed(ivan?0x645146:0x584134,2),fade,n,1,(p,a,k)=>{
  const [x,y,z]=lock(a,0);
  p[0]=x*(.88+k*.06);p[1]=y-(.027-.023*max(0,cos(a))) * (1-k/2);p[2]=z*(.84+k*.08);
  return 1.44-k*.38;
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
 const strands=m.streetPortrait?64:m.near?174:27;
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
