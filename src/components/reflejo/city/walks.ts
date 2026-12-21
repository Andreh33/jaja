import { Frame, p, sides, stairs, trim } from './kit';

// The promenade is a second way through two blocks. Its steps and landings
// belong to the same break/repair system as the surrounding façades.
function steps(f:Frame,width:number,rise:number,count:number,run:number,edge:number){
  stairs(f,width,rise,count,run,p.salt);
  const x=edge*(width*.5-.06);
  const angle=Math.atan(rise/run);
  f.box(x,rise/2+.92,-run/2,.095,.113,Math.hypot(run,rise),p.gold,{rx:angle,...trim});
  const posts=Math.ceil(run/2.5);
  for(let i=0;i<=posts;i++){
    f.pole(x,.51+rise*i/posts,-run*i/posts,.113,1.08,p.petrol);
  }
  const post=f.at((width*.5+.14)*edge,0,.39);
  const panel=post.sign(0,2.534,.118,2.14,.6,'MIRADOR  ↑',p.iron,p.brass);
  const plate=post.trimOn(panel,'near');
  for(const s of sides)plate.box(0,2.534+s*.294,.198,2.153,.024,.027,p.gold);
  const stem=post.pole(0,1.339,0,.148,2.678,p.iron);
  const footing=post.trimOn(stem,'near');
  footing.pole(0,.162,0,.242,.272,p.ironBlue);
  footing.pole(0,.289,0,.186,.067,p.bronze);
}

function terraceWalk(city:Frame){
  const west=city.at(28.839,0,-39.92);
  steps(west,2.12,12.27,41,17.92,-1);
  west.box(0,12.11,-19,2.14,.32,2.27,p.sand);
  const east=city.at(62.31,0,-39.92);
  steps(east,2.16,8.58,29,14.46,1);
  east.box(0,8.42,-15.58,2.19,.32,2.31,p.sand);
  const passage=city.at(45.57,8.58,-42.35);
  passage.box(.19,-.16,.842,2.1,.32,1.78,p.petrol);
  stairs(passage,1.67,3.69,12,5.76,p.sand);
  passage.box(-.25,3.53,-6.84,2.22,.32,2.21,p.petrol);
  // Off-white treads are picked out in ochre from the street below.
  for(const s of sides){
    const x=s>0?47.2:43.71;
    city.box(x,9.42,-59.23,.32,2.31,.53,p.ivory);
    city.box(x,10.43,-59.23,.49,.21,.64,p.gold);
  }
}

function silkWalk(city:Frame){
  steps(city.at(-69.57,0,1.55),2.06,4.89,17,8.33,1);
  city.box(-69.57,4.73,-7.95,2.16,.32,2.41,p.sand);
  const passage=city.at(-89.11,4.89,-8.04,1);
  // Thin stone slabs leave the old service street open underneath.
  for(let i=0;i<12;i++){
    passage.box(0,.3075*i+.165,-(i+.5)*.454,2.59,.285,.454,p.dust,{tread:.3075});
  }
  const angle=Math.atan(3.69/(12*.454));
  for(const i of sides){
    passage.box(i*1.14,2.66,-2.71,.12,.13,6.53,p.gold,{rx:angle,...trim});
    for(const j of [0,4,8,11])passage.pole(i*1.14,.66+j*.3075,-(j+.5)*.454,.14,1.04,p.petrol);
  }
  const roof=city.at(-104,8.58,-6.25);
  for(const s of sides){
    roof.box(s*4.68,.67,0,4.91,1.35,2.39,p.teal);
    roof.box(s*4.68,1.36,0,5.14,.16,2.47,p.salt);
    for(let i=-1;i<=1;i++)roof.orb(s*4.68+i*1.57,1.69,0,1.92,.83,1.92,i===0?p.olive:p.leaf,{foliage:'bush'});
  }
}

export function walks(city:Frame){
  terraceWalk(city);
  silkWalk(city);
}
