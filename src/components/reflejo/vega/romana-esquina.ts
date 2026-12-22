import type * as T from 'three';
import { Yard } from './puebla';
import { brick, zinc, lens } from './avenidas-acabados';
import { bake, glazing, groupAt, slats, type Pose } from './mercoguadiana-kit';

const clay=0xb36144, cream=0xefdcc1, chalk=0xeee7d9, teal=0x176653;
const dark=0x282f30, glass=0x455158, brass=0xb68b49, red=0x99392a;
const sides=[-1,1];

function recess(f:Yard, x:number, h:number, w:number, door:boolean, blind:number) {
  const high=h+2.436, low=h+(door?.061:.941);
  f.panel(x,(low+high)*.5,.161,w,high-low,0x423e38);
  for(const s of sides) {
    f.panel(x+s*w*.235,(low+high)*.5,.179,w*.447,high-low-.104,glass,glazing);
    f.box(x+s*w*.488,(low+high)*.5,.192,.053,high-low+.085,.089,chalk);
  }
  f.panel(x,(low+high)*.5,.201,.039,high-low,chalk);
  f.box(x,low,.183,w+.156,.075,.216,chalk);
  f.box(x,high,.184,w+.146,.102,.197,cream);
  if(blind>0)f.panel(x,high-.5*blind,.224,w-.051,blind,0xdfd7c5,slats);
}

function terrace(f:Yard,x:number,h:number,w:number,awning:number,mobile:boolean){
  f.box(x,h,.647,w+.094,.168,1.311,cream);
  f.box(x,h+.409,1.237,w,.651,.121,clay,brick);
  f.box(x,h+.765,1.243,w+.027,.068,.168,cream);
  f.box(x,h+1.013,1.243,w+.037,.036,.059,dark,zinc);
  const bars=Math.ceil(w/1.524);
  for(let i=0;i<=bars;i++)f.box(x+w*(i/bars-.5),h+.876,1.248,.038,.251,.044,dark,zinc);
  for(const s of sides)f.box(x+s*(w*.5-.062),h+.448,.652,.121,.762,1.167,cream);
  if(awning>0){
    const y=h+2.688;
    const edge=(u:number,t:number):[number,number,number]=>[x+u*w*.481,y-t*awning*.276,.264+t*awning];
    f.quad(edge(-1,0),edge(-1,1),edge(1,1),edge(1,0),teal);
    for(const s of sides)f.rod(edge(s,0),edge(s,1),.027,cream);
    f.box(x,y-.276*awning-.064,.264+awning,w*.964,.166,.057,teal);
    if(!mobile)for(let i=-4;i<=4;i++)f.rod(edge(i*.213,0),edge(i*.213,1),.008,0x80a56b);
    f.box(x,y+.045,.236,w,.095,.244,cream);
  }
  if(mobile)return;
  for(let j=0;j<3;j++){
    const u=x+w*(j*.162-.149);
    f.box(u,h+.878,1.063,.318,.188,.207,0x974927);
    for(let i=0;i<4;i++)f.rod([u+.067*i-.097,h+.927,1.068],[u+.104*i-.153,h+1.091+.091*f.random(),1.072],.065,i%2?0x677742:0x54612c,0,.085,5);
  }
}

// The door is centred on the surveyed face in both cadastral buildings.
// Keep the original passage open, including its stone threshold.
function front(f:Yard,w:number,entry:boolean){
  for(const d of sides){
    const end=entry?.743:0, length=w*.5-end;
    f.box(d*(length*.5+end),1.321,.037,length,2.638,.092,0x746044);
    const n=Math.floor(length/2.471);
    for(let i=0;i<n;i++){
      const span=length/n, x=d*(end+(i+.5)*span);
      f.panel(x,1.388,.092,span-.354,2.201,0x2d3034,glazing);
      f.panel(x,.331,.115,span-.342,.237,0x55452d);
      f.box(x+d*span*.458,1.349,.118,.123,2.698,.182,0x54462c);
      f.panel(x,1.507,.137,span*.547,1.277,i%2?0x633f38:0x36393e);
      f.panel(x,1.941,.148,span*.49,.141,i%2?cream:brass);
      f.panel(x,1.119,.148,span*.414,.079,cream);
    }
    if(entry)f.box(d*.807,1.281,.154,.118,2.558,.171,dark,zinc);
  }
  f.box(0,2.909,.162,w,.607,.373,0x493729);
  f.box(0,2.627,.387,w,.116,.112,red);
  f.box(0,3.239,.221,w+.063,.124,.591,cream);
  if(entry)f.panel(0,2.622,.461,.468,.033,0xeccba1,lens);
}

function side(f:Yard,w:number,mobile:boolean) {
  front(f,w,true);
  f.box(0,8.118,.041,w,9.697,.098,clay,brick);
  for(let i=0;i<3;i++) {
    const h=3.261+i*3.013;
    for(const d of sides) {
      const x=d*3.079;
      f.panel(x,h+1.365,.128,3.653,2.784,cream);
      recess(f,x,h,1.987,true,i===1?.762:.275);
      terrace(f,x,h,3.697,0,mobile);
      recess(f,d*5.574,h,1.064,false,.978);
    }
    f.box(0,h+1.609,.329,.747,.516,.481,chalk);
    f.rod([0,h+1.608,.566],[0,h+1.608,.593],.202,0x616362,0,.202,10);
    f.panel(0,h+1.608,.601,.418,.034,chalk);
  }
  f.box(0,12.631,.114,w+.148,.759,.375,cream);
}

export function corner(gate:Pose,mobile:boolean,canopy:T.Texture) {
  const groups:T.Group[]=[];
  for(const id of [17321,17322]){
    const f=new Yard(), g=groupAt('Calzada Romana · Balcones de Concepción',gate,id);
    if(id===17321) {
      f.place(-27.05,-60.48,-.0158);
      front(f,17.29,true);
      f.box(0,8.117,.044,17.29,9.704,.097,clay,brick);
      f.panel(3.043,7.757,.105,11.173,8.932,cream);
      for(let i=0;i<3;i++) {
        const h=3.261+i*3.013;
        recess(f,-6.633,h,1.436,false,i===0?1.043:1.482);
        for(let j=0;j<2;j++) {
          const x=.182+j*5.508;
          recess(f,x-.552,h,2.39,true,.341+.202*((i+j)%3));
          recess(f,x+1.461,h,1.072,false,i===0?.37:1.236);
          terrace(f,x,h,5.451,i===2?1.364:i===1&&j===0?.578:i===0&&j===1?1.659:0,mobile);
        }
      }
      f.box(0,12.648,.148,17.444,.763,.402,cream);
      f.box(3.05,12.273,.687,11.202,.185,1.371,chalk);
      f.box(3.05,12.662,1.261,11.19,.723,.158,cream);
      f.box(0,13.027,.158,17.521,.099,.465,chalk);
      f.rod([-4.917,8.339,.119],[-4.917,8.339,.279],.363,chalk,0,.275,12);
      f.place(-36.21,-66.82,1.4915);
      side(f,12.98,mobile);
    }else{
      f.place(-37.3,-79.63,1.4801);
      side(f,12.73,mobile);
    }
    bake(g,f,[],canopy,mobile);
    groups.push(g);
  }
  return groups;
}
