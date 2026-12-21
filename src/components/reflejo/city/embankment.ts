import { Frame, Q, ground, p, sides, type Paint } from './kit';

const ash:Paint=['stone','#b7ab96'];
const wet:Paint=['stone','#8b8b7b'];
const salt:Paint=['stone','#c6bdab'];
const streak:Paint=['brick','#71533b'];
const rope:Paint=['cloth','#ab8562'];
const ropePale:Paint=['cloth','#b5a080'];
const rust:Paint=['steel','#84563f'];
const forged:Paint=['steel','#423a33'];

/** A continuous dry bed supports every wet facing block. Ornamentation never
 * becomes a collider in the swimmer's approach. Even the eye and the ladder
 * stay within 15 cm of the vertical plane. */
function seawall(f:Frame,width:number,count:number,seed:number){
  const step=width/count;
  for(let i=0;i<count;i++){
    const face=f.at((i+.5-count*.5)*step,0,0);
    const index=i+seed;
    const support=face.box(0,-.624,-.229,step,1.278,.456,wet,{...ground,map:'granito'});
    const wall=face.trimOn(support,'medium');
    wall.box(0,-.649,.033,step-.003,1.087,.081,index%5===0?wet:ash,{shape:'quayAshlar',map:'losa'});
    wall.box(0,-.021,-.131,step-.004,.187,.465,index%7===0?p.stone:p.curb,{shape:'coping',map:'losa'});
    wall.box(0,-.118,.074,step-.001,.041,.045,p.ash,{map:'losa'});
    const close=face.trimOn(support,'near');
    const jitter=Math.sin(index*3.79);
    close.box(.47*jitter,-.789+.048*jitter,.076,step*(.524+.162*jitter),.124,.007,salt,
      {shape:'saltBloom',map:'losa'});
    if(index%3)close.box(-.277*step,-.929,.078,.621,.115,.004,wet,{shape:'saltBloom',map:'losa'});
    if(index%4===0){
      const x=.451*jitter;
      close.box(x,-.592,.075,.594,.986,.028,p.dark,{map:'acero'});
      for(const s of sides){
        close.box(x+s*.194,-.573,.109,.034,.932,.029,p.sun,{map:'acero'});
        close.box(x+s*.192,-.124,.113,.09,.164,.062,p.bronzeDark,{map:'bronce'});
        close.pole(x+s*.192,-.134,.136,.046,.026,p.zinc,{rx:Q});
      }
      for(let j=0;j<4;j++)close.box(x,-.213-.243*j,.105,.473,.039,.079,forged,{shape:'steps',map:'acero'});
    }else if(index%4===1||index%7===0){
      const x=.917*jitter;
      const colour=index%2?rust:forged;
      close.box(x,-.411,.077,.291,.483,.005,streak,{shape:'dripTrail',map:'losa'});
      close.box(x,-.234,.091,.192,.172,.037,colour,{map:'acero'});
      for(const s of sides)close.pole(x+s*.077,-.232,.119,.034,.027,p.lead,{rx:Q});
      close.box(x,-.388,.113,.354,.459,.067,colour,{shape:'mooringRing',map:'acero'});
    }else{
      const x=.108*jitter;
      close.box(x,-.181,.084,step*.94,.039,.032,p.ironBlue,{map:'acero'});
      for(let j=-1;j<2;j++)close.pole(x+j*step*.398,-.181,.104,.031,.023,p.zinc,{rx:Q});
      if(index%2===0)close.box(x,-.347,.075,.126,.337,.009,streak,{shape:'dripTrail',map:'losa'});
    }
  }
}

export function harbourWall(f:Frame){
  for(const s of sides){
    seawall(f.at(30.69*s,0,39.7),56.61,12,17+s);
    seawall(f.at(30.69*s,0,54.7,2),56.61,12,28+s);
    seawall(f.at(59*s,0,47.2,-s),14.87,4,43+s);
  }
  // The footbridge leaf rotates over this narrow stone lintel.
  for(const s of sides){
    const hinge=s===1?f.at(0,0,39.7):f.at(0,0,54.7,2);
    const bed=hinge.box(0,-.677,-.12,4.77,1.337,.239,p.ironBlue,{...ground,map:'acero'});
    const lintel=hinge.trimOn(bed,'near');
    lintel.box(0,-.649,.027,4.766,1.101,.062,wet,{shape:'quayAshlar',map:'losa'});
    lintel.box(0,-.091,.021,4.769,.151,.069,forged,{map:'acero'});
    for(let i=-6;i<=6;i++)lintel.pole(i*.372,-.098,.058,.056,.046,p.zinc,{rx:Q});
  }
}

export function hawser(f:Frame,variant:number,port:number){
  const fibre=variant%3?rope:ropePale;
  const dark=variant%2?forged:p.ironBlue;
  f.pole(0,.218,0,.617,.031,dark,{shape:'cylinder',map:'acero'});
  if(variant%4!==1){
    f.box(0,.395,0,.598,.223,.598,fibre,{shape:'chafe',map:'tela',ry:port*.51+variant});
    const side=variant%4===0?-1:1;
    f.box(.572*side,.219,-.097*port,.044,.714,.044,fibre,
      {shape:'hemp',map:'tela',rz:side*1.231});
    const lift=f.box(.561*side,.082,-.147*port,.117,.006,.369,p.shadow,{shape:'fissure',map:'losa',ry:Q});
    lift.detail='near';
    f.box(1.177*side,.121,-.132*port,.863,.079,.651,fibre,{shape:'ropeCoil',map:'tela',ry:variant*.91});
  }
  const wear=variant%3===0?['steel','#ad854e'] as const:['steel','#85857c'] as const;
  f.pole(0,.875,0,.728,.082,wear,{shape:'ferrule',map:'acero',ry:variant*1.72});
  f.pole(0,.132,0,.872,.063,dark,{shape:'ferrule',map:'acero',ry:variant*.71});
  for(const i of [-1,0,1]){
    const x=Math.sin(variant+1.12*i)*.247;
    const z=Math.cos(variant+1.12*i)*.247;
    f.pole(x,.916,z,.033,.011,dark,{shape:'dowel'});
  }
}
