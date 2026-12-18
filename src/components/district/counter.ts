import type { Group } from 'three';
import { Workshop, black, paper } from './studio';
import { Joinery, chrome, ivory, charcoal } from './interiors-shared';
import { randomSequence } from './street';
import { glazing, mural, plane } from './surfaces';
import { points, smooth } from './vehicles-kit';
const red='#a41c21', golden='#ffca44', blue='#133846', card='#c09864';
const {PI,sin}=Math;

function parcel(c:Joinery,x:number,y:number,z:number,r=.346){
  c.block([x,y,z],[r,r*.771,r*.791],card,c.matte,.013);
  c.block([x,y+r*.387,z],[r+.003,.019,r*.174],'#bc6434');
  c.block([x,y,z+r*.402],[r*.155,r*.766,.012],red);
  c.block([x-r*.276,y+r*.087,z+r*.409],[r*.236,r*.199,.009],paper);
  for(let i=0;i<6;i++)c.block([x-r*.364+i*r*.034,y+r*.089,z+r*.43],[.004,r*.092,.008],black);
}

function crane(s:Workshop,p:Group){
  const c=new Joinery(s,'crane');
  const box=s.group(p,-.533,0,.81);
  c.block([0,.086,0],[1.987,.148,1.281],charcoal,c.brass,.031);
  c.block([0,.458,0],[2.133,.714,1.357],red,c.matte,.041);
  c.block([0,.782,0],[2.239,.084,1.424],chrome,c.brass,.021);
  c.block([0,2.788,0],[2.232,.451,1.442],red,c.matte,.057);
  c.block([0,2.579,0],[2.244,.041,1.448],chrome,c.brass,.011);
  for(const d of [-1,1]){
    for(const z of [-.657,.657]) {
      c.block([d*1.024,1.718,z],[.105,1.842,.111],red,c.matte,.024);
      c.block([d*1.024,1.718,z+.054],[.023,1.742,.011],golden,c.lit);
    }
    c.block([d*1.042,2.247,0],[.034,.058,1.409],chrome,c.brass);
    for(let i=0;i<5;i++)c.bead([d*(.378+i*.144),2.794,.733],[.022,.022,.023],i%2?'#f9b442':'#fffbab',c.lit);
  }
  c.block([0,2.418,.347],[2.067,.103,.119],chrome,c.brass);
  c.block([0,2.39,.413],[1.971,.045,.045],'#ffefcc',c.lit);
  c.block([-.34,.403,.711],[.823,.485,.052],chrome,c.brass,.018);
  c.block([-.34,.406,.749],[.75,.419,.038],'#322a26',c.matte,.017);
  c.block([-.34,.405,.775],[.707,.332,.026],'#171c27',c.brass);
  c.block([.557,.598,.862],[.668,.128,.541],red,c.matte,.036);
  c.block([.562,.672,.861],[.629,.032,.451],charcoal,c.brass,.013);
  c.pipe([.391,.791,.893],.023,.211,chrome);
  c.bead([.391,.906,.893],[.088,.088,.088],red,c.brass);
  c.pipe([.692,.697,.854],.098,.048,golden,c.lit);
  c.block([.569,.374,.701],[.273,.229,.082],black,c.brass);
  c.block([.547,.377,.749],[.013,.115,.024],chrome,c.brass);
  const rnd=randomSequence(812);
  for(let k=0;k<4;k++){
    for(let j=0;j<3;j++){
      parcel(c,-.657+k*.437,.973,(j-1)*.369,.409);
      if((rnd()>.531||k===2)&&j<2)parcel(c,-.663+k*.437,1.289,(j-1)*.368,.381);
    }
  }
  for(const d of [-1,1]){
    const pane=plane(s,box,1.021*d,1.691,.04,1.234,1.701,glazing(s));
    pane.rotation.y=-PI/2*d;
    pane.renderOrder=1.6;
  }
  plane(s,box,0,1.698,.671,1.992,1.752,glazing(s)).renderOrder=1.73;
  s.text(box,-.341,.64,.791,.562,.098,'RECOGIDA',paper);
  mural(s,box,'/district/brands/precios-locos.webp',0,2.802,.733,.711,.361,1.9617,.971);
  c.attach(box,true);
  s.shadow(box,0,.016,.099,4.059,2.594,.927);
  const head=s.group(box);
  const cable=s.tube(head,0,0,0,.014,1,black);
  s.box(head,0,2.421,0,.213,.115,.189,chrome,.043);
  s.box(head,0,2.379,.123,.123,.037,.026,s.lamp('#ffde72'));
  const signal=s.group(box,-.342,.441,.78);
  s.light(signal,0,0,.014,1.436,.637,'#ffb644',.996);
  s.text(signal,0,0,.051,.618,.244,'PREMIO','#ffbb4e','900 103px Arial');
  s.external.add(signal);
  const hook=s.group(head);
  const grip=new Joinery(s,'claw');
  grip.block([0,0,0],[.225,.201,.232],chrome,grip.brass,.017);
  grip.pipe([0,.133,0],.065,.104,red);
  grip.attach(hook);
  const fingers=[0,1,2].map(n=>{
    const base=s.group(hook);
    base.rotation.y=2*PI*n/3;
    const clamp=s.group(base,.054,-.057,0);
    const jaw=new Joinery(s,'claw/jaw');
    jaw.line(jaw.brass,[[0,0,0],[.159,-.103,0],[.214,-.262,0],[.182,-.419,0],[.107,-.463,0]],.016,13,false,chrome);
    jaw.pipe([.156,-.105,0],.034,.058,chrome,jaw.brass,[PI/2,0,0]);
    jaw.block([.116,-.459,0],[.066,.033,.071],black,jaw.matte,.009,[0,0,.216]);
    jaw.attach(clamp);
    return clamp;
  });
  const prize=new Joinery(s,'parcel');
  parcel(prize,0,0,0,.352);
  const boxTop=prize.attach(box);
  s.external.add(head);
  let progress=0,last=0;
  s.turns.push(t=>{
    const dt=Math.max(0,Math.min(.07,t-last));
    last=t;
    progress=Math.max(0,Math.min(1,progress+dt*(s.action('precios-locos')>.467?.418:-.543)));
    const shift=smooth(progress/.257),descend=smooth((progress-.218)/.204);
    const grab=smooth((progress-.397)/.146),lift=smooth((progress-.544)/.247);
    const swing=smooth((progress-.753)/.247);
    const height=2.153-.471*descend+.479*lift;
    const px=-.122+.333*shift-.782*swing;
    head.position.set(px,0,.362);
    hook.position.y=height;
    hook.rotation.y=.328+.069*sin(t*1.711)*(1-grab);
    for(const finger of fingers)finger.rotation.z=.208-.294*grab;
    cable.position.y=(2.418+height)/2;
    cable.scale.y=2.418-height;
    boxTop.position.set(.211-.782*swing,1.259+.479*lift,.362);
    boxTop.rotation.y=lift*sin(t*1.27)*.053;
    signal.visible=progress>.829;
    signal.scale.setScalar(.85+.12*sin(t*5.61));
  });
}

function washingMachine(c:Joinery,x:number,y:number,z:number,dark=false){
  const skin=dark?'#4a5056':'#e0e5e3';
  const face=z+.418;
  c.block([x,y+.641,z],[.987,1.264,.815],skin,c.matte,.018);
  c.block([x,y+1.164,face],[.942,.175,.038],dark?'#191c1e':ivory);
  c.block([x+.243,y+1.155,face+.03],[.393,.114,.044],black,c.brass,.006);
  for(let i=0;i<4;i++)c.block([x+.159+i*.052,y+1.166,face+.055],[.039,.042,.008],'#74ceff',c.lit);
  c.pipe([x-.132,y+1.156,face+.044],.072,.069,chrome,c.brass,[PI/2,0,0]);
  c.block([x-.342,y+1.159,face+.028],[.197,.088,.014],skin);
  c.trim([x,y+.543,face],.361,.042,chrome);
  c.pipe([x,y+.543,face],.337,.047,black,c.brass,[PI/2,0,0]);
  c.pipe([x,y+.543,face+.047],.285,.056,'#26323a',c.brass,[PI/2,0,0]);
  c.trim([x,y+.543,face+.089],.257,.01,'#768088');
  c.trim([x,y+.543,face+.095],.231,.013,'#55636d');
  c.pipe([x+.381,y+.129,face+.013],.053,.012,chrome,c.brass,[PI/2,0,0]);
}

function coffeeMachine(c:Joinery,x:number,y:number,z:number,shade:string){
  const metal=c.brass;
  c.block([x,y+.326,z-.111],[.433,.643,.397],shade,c.matte,.043);
  c.block([x,y+.573,z+.034],[.478,.241,.503],shade,c.matte,.042);
  c.block([x,y+.562,z+.297],[.384,.169,.041],black,metal,.012);
  c.block([x,y+.044,z+.014],[.444,.078,.515],chrome,metal,.01);
  c.pipe([x,y+.391,z+.123],.117,.116,chrome);
  c.block([x+.137,y+.387,z+.119],[.26,.033,.059],black,metal,.015);
  c.pipe([x,y+.162,z+.128],.084,.143,ivory,c.matte,[0,0,0],1.29);
  c.pipe([x,y+.238,z+.128],.094,.008,'#563222');
  c.trim([x+.107,y+.174,z+.124],.059,.011,paper,c.matte);
  for(let i=-1;i<=1;i++)c.pipe([x+i*.121,y+.577,z+.332],.029,.023,i===0?'#84fc9d':chrome,c.lit,[PI/2,0,0]);
  c.pipe([x,y+.763,z-.064],.164,.147,blue,c.brass);
  c.pipe([x,y+.841,z-.064],.178,.026,black,c.brass);
  c.line(c.brass,points(6,n=>[x-.121-n*.137,y+.407-n*.215,z+.038+sin(n*PI)*.097]),.012,8,false,chrome);
}

export function appliances(s:Workshop,p:Group){
  const c=new Joinery(s,'appliances');
  crane(s,p);
  for(const d of [-1,1]){
    const x=-.371+d*2.675;
    const z=.477;
    c.block([x,.061,z],[2.187,.122,1.386],charcoal,c.brass);
    c.block([x,.12,z+.695],[2.096,.015,.022],golden,c.lit);
    for(const dx of [-.526,.526]){
      washingMachine(c,x+dx,.123,z,d===-1&&dx<0);
      if(d===1)coffeeMachine(c,x+dx,1.414,z,dx>0?red:ivory);
      else {
        const color=dx>0?'#282d34':red;
        c.block([x+dx,1.648,z],[.932,.46,.567],color,c.brass,.044);
        c.block([x+dx-.09,1.654,z+.291],[.688,.363,.032],black,c.matte);
        c.block([x+dx-.09,1.654,z+.322],[.624,.298,.05],blue,c.brass);
        c.block([x+dx-.066,1.843,z+.364],[.671,.034,.046],chrome,c.brass);
        for(let i=0;i<2;i++)c.pipe([x+dx+.36,1.563+i*.156,z+.313],.052,.051,chrome,c.brass,[PI/2,0,0]);
      }
    }
    s.shadow(p,x,.013,z,3.951,2.103);
  }
  c.attach(p,true);
}

