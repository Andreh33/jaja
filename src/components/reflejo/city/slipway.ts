import { Frame, Q, p, sides, stairs, type Paint } from './kit';
import { stay } from './clinker';
import { railing } from './masonry';

const limestone:Paint=['stone','#b0aa99'];
const tread:Paint=['stone','#8b8b81'];
const verdigris:Paint=['steel','#476a63'];
const hemp:Paint=['cloth','#a8804a'];
const safety:Paint=['steel','#cf9d45'];
const white:Paint=['lime','#dad2ba'];

const rise=3.17/11,run=.51;

function steps(f:Frame){
  const first=f.city.parts.length;
  stairs(f,2.72,3.17,11,5.61,limestone);
  for(let i=0;i<11;i++){
    const block=f.city.parts[first+i];
    block.map='losa';
    const h=(i+1)*rise,edge=-i*run,z=edge-run*.5;
    const stair=f.trimOn(block,'medium');
    const lip=f.trimOn(block,'near');
    stair.box(0,h-.049,edge,2.812,.096,.141,tread,{shape:'weatheredPaver',map:'granito'});
    for(const x of [-.667,.667])lip.box(x,h+.007,z,1.311,.018,.469,limestone,{map:'losa',shape:'weatheredPaver'});
    lip.box(0,h-.14,edge+.011,2.712,.181,.039,p.dust,{shape:'coping',map:'losa'});
    lip.box(0,h-.241,edge+.025,2.673,.034,.022,tread,{shape:'fissure',rx:Q});
    for(const s of sides){
      const x=1.293*s;
      const side=stair.at(s*1.364,0,z,s);
      side.box(0,(h-.114)*.5,0,.502,h-.114,.061,p.stone,{map:'cal'});
      if(i>0){
        const layers=Math.max(1,Math.round(h/1.53));
        for(let l=0;l<layers;l++)side.box(0,(h-.112)*((l+.5)/layers),.038,
          .501,(h-.135)/layers,.067,p.paving,{shape:'quayAshlar',map:'losa'});
      }
      side.box(0,h-.064,.008,.503,.093,.132,tread,{shape:'weatheredPaver',map:'losa'});
      if(i===2||i===5||i===10){
        const w=i===5?.363:.284;
        lip.at(s*1.364,0,z,s).box(0,h-.306,.081,w,.489,.013,p.stone,
          {shape:'dripTrail',map:'losa'});
      }
      if(i%2===0){
        const post=f.pole(x,h+.409,z,.069,.943,verdigris);
        const casting=f.trimOn(post,'medium');
        casting.pole(x,h+.021,z,.164,.081,p.ironBlue);
        casting.pole(x,h+.092,z,.119,.14,verdigris,{shape:'turning'});
        casting.pole(x,h+.796,z,.099,.056,p.brass);
        casting.orb(x,h+.872,z,.103,.119,.102,p.zinc);
        const close=f.trimOn(post,'near');
        for(const offset of sides)close.pole(x+.061*offset,h+.063,z,.024,.027,p.brass);
        close.pole(x,h+.636,z,.088,.086,hemp,{shape:'chafe'});
      }
      lip.box(s*1.154,h-.061,edge+.069,.183,.043,.013,safety,{map:'esmalte',shape:'seat'});
      for(const inset of [-.049,.049])lip.pole(s*1.154+inset,h-.059,edge+.077,.021,.022,p.ironBlue,{rx:Q});
      for(let j=0;j<3;j++)lip.box(s*.596,h+.018,edge-.041-j*.022,.979,.012,.009,p.lead);
    }
    if(i===0||i===10)for(let k=-4;k<=4;k++){
      lip.box(.233*k,h+.018,edge-.41,.142,.006,.066,i?safety:white,{shape:'wornPaint'});
    }
  }
  for(const s of sides){
    const x=1.293*s;
    const top=stay(f,[x,rise+.824,-.168],[x,4.057,-5.383],.079,verdigris);
    top.solid=false;
    const details=f.trimOn(top,'medium');
    // Keep loose grips on the sides. The swept area up the centre stays clear.
    for(let i=0;i<5;i++){
      const y=rise*(1+i*2),z=-(i*2+.5)*run;
      stay(details,[x,y+.626,z],[x,y+rise*2+.626,z-2*run],.032,hemp,true);
      stay(details,[x,y+.28,z],[x,y+rise*2+.28,z-2*run],.025,verdigris);
    }
    details.pole(x,4.038,-5.607,.078,.494,verdigris,{rx:Q});
  }
}

function catwalk(f:Frame){
  // Separate timber knees carry the landing so that taking out one side
  // reveals all the ironwork and the other stilts can continue to bear it.
  const span=f.box(0,3.016,0,3.19,.3,2.87,p.timber,{map:'cubierta'});
  for(const s of sides){
    const yoke=f.box(s*1.247,2.637,0,.252,.477,2.711,p.timber);
    const seam=f.trimOn(yoke,'near');
    seam.box(s*1.247,2.429,0,.297,.073,2.743,p.ironBlue);
    seam.box(s*1.247,2.788,0,.325,.167,2.722,verdigris);
    for(const k of sides){
      const x=s*1.239,z=k*1.029;
      const post=f.at(x,0,z);
      post.pole(0,.168,0,.509,.331,p.stone,{shape:'footing',map:'losa'});
      const oak=post.pole(0,1.428,0,.339,2.404,p.walnut);
      const braces=post.trimOn(oak);
      for(const y of [.329,.417,2.189,2.424])braces.pole(0,y,0,.372,.059,p.ironBlue);
      braces.pole(0,1.557,0,.401,.072,p.brass);
      for(const h of [.607,1.86])braces.pole(s*.141,h,k*.091,.052,.098,p.zinc,{rx:Q});
      for(const [x,z] of [[-s*.738,0],[0,-k*.649]]){
        stay(braces,[0,1.819,0],[x,2.627,z],.126,p.timber);
      }
    }
  }
  const floor=f.trimOn(span,'near');
  for(let i=-6;i<=6;i++){
    floor.box(i*.239,3.166,0,.234,.036,2.82,i%3?p.maple:p.oak,{map:'roble',shape:'seat'});
    for(const s of sides)floor.pole(i*.239,3.183,s*1.194,.036,.013,p.bronzeDark);
  }
  const rail=f.trimOn(span,'medium');
  railing(rail.at(1.548,3.168,0,1),2.73,.904,8);
  railing(rail.at(0,3.168,-1.364,2),3.051,.904,8);
  for(const side of sides){
    floor.box(0,3.049,side*1.411,3.214,.172,.07,p.ironBlue);
    floor.box(side*1.576,3.049,0,.081,.172,2.893,p.ironBlue);
    for(let j=-4;j<=4;j++){
      floor.pole(.337*j,3.061,side*1.454,.049,.048,p.zinc,{rx:Q});
      floor.pole(side*1.61,3.061,.314*j,.049,.045,p.zinc,{rz:Q});
    }
  }
  for(const z of [-1.372,1.372])f.pole(1.53,3.588,z,.069,.873,verdigris);
  f.pole(-1.51,3.588,-1.372,.069,.873,verdigris);
  f.box(0,3.627,-1.372,3.141,.053,.046,p.zinc);
  f.box(1.53,3.627,0,.053,.067,2.738,p.zinc);
}

export function boardingSteps(f:Frame){
  steps(f.at(4.21,0,-.43));
  catwalk(f.at(3.97,0,-7.46));
}
