import { Frame, Q, p, sides, type Paint } from './kit';
import { crate } from './arcade';
import { stroke } from './masonry';

const orange:Paint=['lime','#e18c23'];
const tomato:Paint=['lime','#c53d26'];
const peach:Paint=['lime','#d38b54'];
const green:Paint=['steel','#1b5435'];
const lime:Paint=['lime','#a8b14d'];
const fruitPaint=[orange,tomato,p.leaf,peach,lime,p.olive];

function scales(f:Frame){
  const plinth=f.box(0,.66,0,1.716,1.323,1.343,p.timber);
  const a=f.trimOn(plinth,'near');
  for(const s of sides)a.box(0,.641+.514*s,0,1.825,.121,1.431,p.oak);
  f.box(0,1.324,0,1.863,.151,1.576,p.limestone);
  const base=f.box(0,1.54,0,1.086,.278,.724,green,{shape:'pod'});
  const bracket=f.trimOn(base,'near');
  bracket.box(0,1.64,0,.543,.089,.389,p.iron);
  f.box(0,1.702,0,1.207,.13,.913,p.nickel,{shape:'seat'});
  bracket.pole(.002,1.906,-.459,.114,1.109,p.nickel);
  const dial=f.pole(0,2.489,-.473,.941,.24,green,{rx:Q,shape:'disc'});
  const m=f.trimOn(dial,'near');
  m.pole(0,2.489,-.338,.851,.101,p.brass,{rx:Q,shape:'disc'});
  m.pole(0,2.489,-.271,.784,.057,p.paper,{rx:Q,shape:'disc'});
  for(let i=0;i<32;i++){
    const theta=i*Q/8,r=.334;
    m.box(Math.sin(theta)*r,2.489+Math.cos(theta)*r,-.231,.013,i%4?.049:.085,.017,p.iron,{rz:-theta});
  }
  m.box(.084,2.595,-.224,.022,.394,.021,p.red,{rz:-.691});
  m.pole(0,2.489,-.191,.061,.041,p.gold,{rx:Q});
  for(let i=-1;i<=1;i++)f.orb(i*.248,1.863,i%2?.11:-.088,.242,.222,.213,orange);
}

function vegetable(f:Frame,idx:number){
  const paint=fruitPaint[idx%fruitPaint.length];
  const melon=idx===2;
  const w=melon?.344:.267,d=melon?.329:.257;
  const fruit=f.orb(0,w*.5,0,w,w*.886,d,paint);
  const tip=f.trimOn(fruit,'near');
  if(melon){
    tip.orb(.017,.168,.119,.205,.283,.138,p.olive);
    tip.orb(-.097,.151,.093,.162,.287,.155,p.weed);
  }else if(idx===1) {
    for(let i=0;i<3;i++)tip.box(0,.258,.011,.133,.024,.044,p.leaf,{ry:i*Q*.667});
  }else if(idx%2===0){
    tip.pole(0,.252,0,.032,.065,p.walnut,{rz:-.396});
    tip.orb(.073,.259,.009,.139,.043,.073,p.weed,{rz:.196});
  }
}

function bin(f:Frame,index:number){
  const board=f.box(0,1.115,-.02,2.11,.162,1.147,p.timber,{rx:.138});
  const bars=f.trimOn(board,'near');
  for(const j of sides){
    bars.box(j*1.013,1.269,-.022,.127,.263,1.24,p.maple,{rx:.138});
    bars.box(0,1.287-j*.088,j*.551,2.057,.267,.098,p.oak);
    bars.box(0,1.381-j*.09,j*.612,.571,.093,.071,p.walnut);
  }
  const melon=index===2;
  const count=melon?5:7;
  for(let i=0;i<count;i++){
    const x=(i-(count-1)*.5)*(melon?.329:.247);
    for(let j=0;j<3;j++){
      const t=f.at(x+.017*Math.sin(i*1.375+j),1.209+(1-j)*.041,(j-1)*.292);
      vegetable(t,index);
    }
  }
  for(let i=-1;i<=1;i++){
    const t=f.at(i*.393-.111,melon?1.456:1.425,-.128);
    vegetable(t,index);
  }
}

function shelf(f:Frame){
  const beam=f.box(0,.992,0,6.878,.218,1.208,p.timber);
  const cases=f.trimOn(beam,'near');
  for(const i of [-1,0,1]){
    const trunk=f.box(i*2.186,.525,0,1.821,.878,.984,p.oak);
    const m=f.trimOn(trunk,'near');
    for(let k=0;k<4;k++)m.box(i*2.186,.24+k*.192,.513,1.844,.164,.051,p.maple);
    for(const s of sides)m.box(i*2.186+.791*s,.557,.554,.136,.942,.074,p.timber);
  }
  cases.box(0,.843,.317,6.869,.074,.783,green);
  cases.box(0,.979,.612,6.944,.127,.144,p.oak);
}

function trolley(f:Frame){
  const platform=f.box(0,.327,0,1.847,.147,1.319,green);
  const frame=f.trimOn(platform,'near');
  for(const s of sides){
    frame.box(-.853,.841,.538*s,.071,1.061,.079,p.ironBlue);
    for(const i of sides){
      const wheel=f.pole(i*.691,.182,.593*s,.31,.162,p.rubber,{rx:Q});
      f.trimOn(wheel,'near').pole(i*.691,.183,.653*s,.184,.131,p.nickel,{rx:Q});
    }
  }
  frame.pole(-.853,1.344,0,.081,1.163,p.ironBlue,{rx:Q});
  for(const j of sides)crate(f.at(j*.431,.402,0),.778,p.oak);
  crate(f.at(-.143,1.101,0),.691,p.oak);
}

export function fruitHall(f:Frame){
  f.pave(0,-6.76,18.181,13.489,p.paving,.113).map='plaza';
  for(const s of sides){
    const t=f.at(4.898*s,0,-6.872,-s);
    shelf(t);
    for(let i=0;i<3;i++)bin(t.at((i-1)*2.179,0,0),s>0?i:i+3);
    const canopy=t.box(0,3.319,-.63,6.751,.164,.114,green);
    const iron=t.trimOn(canopy,'near');
    for(const i of sides){
      const pole=t.pole(3.229*i,1.738,-.635,.121,3.345,green);
      stroke(t.trimOn(pole,'near'),3.207*i,2.679,2.523*i,3.323,-.633,.093,.147,green);
    }
    for(const i of [-1,0,1]){
      iron.pole(i*2.119,3.214,-.434,.054,.375,p.gold);
      const shade=t.pole(i*2.119,2.934,-.345,.491,.38,green,{shape:'bell'});
      t.trimOn(shade,'near').pole(i*2.119,2.747,-.345,.451,.023,p.light);
    }
    const display=t.sign(0,3.363,-.419,4.027,.61,s>0?'NARANJAS':'TOMATES',green,p.ivory);
    display.serif=true;
    for(const j of [0,1])crate(f.at(s*7.413,0,-10.433-j*1.285),1.171);
  }
  scales(f.at(3.49,0,-11.331));
  trolley(f.at(-3.599,0,-11.847));
}
