import type { Yard } from './puebla';
import { lens,zinc } from './avenidas-acabados';
import { edge,type Shell } from './data';

const {hypot}=Math;
const black=0x262625,steel=0x595c5c,red=0xc62d24,letter=0xe6291e,white=0xf5f2e7,taupe=0xb6a491;
type Pt=[number,number,number];
// Hand-drawn stroke skeletons on a 6 × 8 grid. Each stroke is a folded
// channel letter, including its returns and unlit back for oblique views.
const paths:Record<string,string>={
  A:'003860 1454', B:'0008485766554434 04445362514000',C:'671808001061',
  D:'00083857666562513000',E:'68080060 0444',F:'000868 0454',G:'6718080010616434',H:'0008 0464 6068',
  I:'183848 3830 1040',N:'00086068',O:'180701105061675818',P:'000848576655443404',
  M:'0008346860',T:'0868 3830',U:'080110506168',L:'080060',
  R:'000848576655443404 3460',S:'675818070514546361501001',Z:'08680060',
};
export function type(f:Yard,word:string,x:number,y:number,z:number,w:number,h:number,tint:number,depth:number){
  const pitch=w/word.length,thick=h*.128;
  for(let i=0;i<word.length;i++){
    const glyph=paths[word[i]];
    if(!glyph)continue;
    const dx=x+(i+.5-.5*word.length)*pitch;
    for(const run of glyph.split(' '))for(let j=2;j<run.length;j+=2){
      const a=dx+(Number(run[j-2])-3)*pitch*.101,b=y+(Number(run[j-1])-4)*h*.113;
      const u=dx+(Number(run[j])-3)*pitch*.101,v=y+(Number(run[j+1])-4)*h*.113;
      const l=hypot(u-a,v-b);
      if(l<.001)continue;
      const tx=(u-a)*thick*.5/l,ty=(v-b)*thick*.5/l;
      const corner=(s:number,t:number,d:number):Pt=>[s-t*ty,d,z];
      const p=corner(a-.69*tx,-1,b-.69*ty-tx),q=corner(u+.69*tx,-1,v+.69*ty-tx);
      const r=corner(u+.69*tx,1,v+.69*ty+tx),s=corner(a-.69*tx,1,b-.69*ty+tx);
      const front=([x,y,z]:Pt):Pt=>[x,y,z+depth];
      f.quad(front(p),front(q),front(r),front(s),tint);
      f.quad(s,r,q,p,tint,0,.49);
      for(const [a,b] of [[p,q],[q,r],[r,s],[s,p]])f.quad(a,b,front(b),front(a),tint,0,.62);
    }
  }
}

function vase(f:Yard,x:number,y:number,z:number,h:number,tint:number,shape:number,mobile:boolean){
  const p=shape===0?[.21,.43,.42,.29,.24]:shape===1?[.15,.283,.42,.139,.161]:[.278,.321,.315,.321,.344];
  const heights=[0,.248,.618,.897,1];
  for(let i=1;i<p.length;i++){
    f.rod([x,y+h*heights[i-1],z],[x,y+h*heights[i],z],p[i-1]*h,
      i===3&&shape===2?0xa9a495:tint,0,p[i]*h,mobile?5:8);
  }
  f.rod([x,y+h,z],[x,y+h+.006,z],p[4]*h*.811,black,0,p[4]*h*.811,6);
}

function display(f:Yard,panes:Yard,x:number,w:number,seed:number,mobile:boolean){
  f.box(x,1.836,.103,w,2.553,.143,0x353934);
  f.box(x,3.126,.368,w+.091,.094,.657,ivory);
  f.box(x,.562,.334,w+.093,.151,.602,taupe);
  for(const s of [-1,1])f.box(x+s*w/2,1.826,.369,.086,2.642,.664,ivory);
  const palette=[0xafa280,0xe5e2d4,0x7d948e,0x617383,0xb05d43,0xe6be72];
  for(let j=0;j<3;j++){
    const y=.732+.72*j;
    f.box(x,y,.398,w,.059,.479,0xd1cabc);
    for(let i=0;i<(mobile?6:9);i++){
      const n=mobile?6:9,t=(i+j+seed)%3;
      const u=x+w*.921*((i+.5)/n-.5),h=.221+f.random()*.286;
      const tint=palette[(i*5+j*3+seed)%palette.length];
      if(seed===4||t===2)vase(f,u,y+.031,.401,h,tint,t,mobile);
      else {
        f.box(u,y+h/2+.033,.41,.326,h,.324,tint);
        f.panel(u,y+h*.68,.577,.256,h*.153,white);
        if(!mobile)f.panel(u,y+h*.382,.578,.163,.028,0x494533);
      }
    }
  }
  f.box(x,2.971,.405,w*.857,.037,.085,white,lens);
  f.box(x,1.814,.682,.043,2.438,.023,steel,zinc);
  panes.place(f.x,f.z,Math.atan2(f.s,f.c));
  panes.panel(x,1.831,.697,w-.049,2.413,0xffffff);
}
const ivory=0xf3ebdb;
export function warehouse(f:Yard,panes:Yard,row:Shell,mobile:boolean){
  const front=edge(row,4,5),w=front.w,h=row[0]*.01;
  f.place(front.x,front.z,-front.yaw);
  // A central service door remains passable between shutter and glass.
  for(const sign of [-1,1]){
    const a=sign*(w*.25+.435),span=w*.5-.87;
    f.box(a,h*.5,.035,span,h,.084,red);
    f.box(a,.324,.108,span,.552,.111,taupe);
    f.box(a,1.251,.116,span,.028,.068,0xae3027);
    f.box(sign*.905,1.178,.121,.102,2.288,.191,ivory);
  }
  f.box(0,(h+2.291)/2,.035,1.762,h-2.291,.084,red);
  f.box(0,2.321,.147,1.871,.091,.169,ivory);
  for(const y of [3.369,4.228,h-.116]){
    f.box(0,y,.145,w+.085,.118,.251,y>4.5?0x973027:ivory);
    f.box(0,y+.078,.152,w+.116,.033,.266,y>4.5?red:white);
  }
  for(let j=0;j<7;j++){
    const x=(j-3)*w/7;
    for(const s of [-1,1]){
      f.box(x+s*1.891,5.697,.102,.069,2.038,.074,0xd03d2e);
      f.box(x,5.697+s*1.018,.102,3.844,.068,.074,0xd44236);
    }
  }
  display(f,panes,-11.009,4.803,1,mobile);
  display(f,panes,4.727,4.564,3,mobile);
  display(f,panes,11.337,4.763,4,mobile);
  f.box(-4.627,1.598,.131,4.73,3.112,.116,steel,zinc);
  for(let i=0;i<31;i++)f.box(-4.627,.118+.096*i,.197,4.564,.087,.033,i%2?0x9e9c92:0xa7a69d,zinc);
  f.box(-4.627,3.128,.221,4.776,.216,.297,ivory);
  for(const s of [-1,1])f.box(-4.627+s*2.311,1.61,.224,.069,3.09,.105,silver,zinc);
  type(f,'PRECIOS DE FABRICA',0,3.836,.142,19.594,.512,white,.069);
  for(let j=0;j<15;j++){
    const x=(j-7)*1.764;
    f.box(x,h+.458,-.158,.071,1.02,.079,steel,zinc);
    f.rod([x,h+.849,-.163],[x,h+.025,-1.164],.034,steel,zinc,.034,5);
  }
  for(const y of [.394,1.04])f.box(0,h+y,-.083,25.837,.052,.054,steel,zinc);
  type(f,'BAZAR CHINA HAO',0,h+.813,-.053,26.443,1.375,letter,.208);
}
const silver=0xaaa79f;
