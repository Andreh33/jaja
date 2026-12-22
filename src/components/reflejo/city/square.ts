import { drainage, fissure, seasonal, utilityCover, wetjoint } from './weathering';
import { Frame, Q, ground, p, sides, type Paint } from './kit';

// A rose of the winds in pink granite, dark slate and pale marble. A pair
// of wedge inserts makes each point. Everything is flush with the paving.
export function compass(f:Frame,r:number){
  const slab=f.pole(0,.088,0,2*r,.044,p.curb,{...ground,map:'granito',shape:'disc'});
  const t=f.trimOn(slab);
  for(const [w,top,paint] of [[1.966,.113,p.limestone],[1.92,.116,p.slate],[1.877,.12,p.salt],[1.655,.123,p.curb],[1.637,.126,p.limestone]] as const){
    t.pole(0,top-.011,0,r*w,.022,paint,{map:'losa',shape:'disc'});
  }
  for(let i=0;i<16;i++){
    const a=Q*.25*i;
    const c=Math.cos(a),s=Math.sin(a);
    const len=r*(i%2?.449:i%4?.638:.804);
    const w=r*(i%2?.048:.091);
    const y=i%2?.128:.133;
    for(const dir of sides){
      const offset=dir*w*.5;
      const paint=i%2?dir===1?p.ash:p.plaster:i%4?dir===1?p.brickDark:p.pink:dir===1?p.ironBlue:p.curb;
      t.box(len*.5*s+offset*c,y-.009,len*.5*c-offset*s,w,len,.018,paint,
        {shape:'wedge',map:'granito',rx:dir<0?Q:-Q,rz:dir<0?-a:a+2*Q});
    }
    const edge=a+Q*.125;
    t.box(.887*r*Math.sin(edge),.119,.887*r*Math.cos(edge),.087*r,.023,.081*r,i%2?p.curb:p.brickDark,
      {ry:edge+Q*.5,map:'granito'});
  }
  for(const [w,y,paint] of [[.285,.138,p.curb],[.243,.141,p.cornice],[.167,.145,p.ironBlue],[.069,.148,p.bronze]] as const){
    t.pole(0,y-.017,0,w*r,.034,paint,{map:'losa',shape:'disc'});
  }
}

function bollard(f:Frame){
  const post=f.pole(0,.513,0,.276,.903,p.iron,{shape:'turning',breakaway:0});
  const a=f.trimOn(post,'near');
  a.pole(0,.763,0,.158,.037,p.bronze);
  a.pole(0,.881,0,.151,.033,p.ironBlue);
  a.pole(0,.121,0,.292,.061,p.ironBlue);
}

// The two shallow steps and the cobbled gutter meet the carriageway just
// behind the players. The kerb is outside the north–south pedestrian axis.
export function square(f:Frame){
  for(const s of sides){
    const t=f.at(s*13.571,0,0);
    const flags=t.pave(0,3.131,15.433,10.629,p.paving,.073);
    flags.map='plaza';
    const a=t.trimOn(flags);
    const top=(x:number,z:number,w:number,d:number,paint:Paint,y=.078)=>{
      const part=a.pave(x,z,w,d,paint,y);
      part.map='losa';
    };
    for(let i=0;i<3;i++)top(0,-2.083+i*.279,15.417,.256,i===2?p.dust:p.limestone,.09-i*.006);
    for(let i=0;i<11;i++)top(s*7.522,-1.691+i*.955,.302,.943,p.curb);
    for(let i=0;i<16;i++){
      const x=(i-7.5)*.961;
      top(x,8.243,.946,.391,p.curb);
      if(i%4===0)top(x,3.093,.146,9.78,p.curb);
    }
    for (const z of [.922,4.538,7.357])top(0,z,15.283,.116,p.curb);
    for (const z of [.274,7.29])drainage(a.at(s*7.153,0,z),.081,.429,.716);
    utilityCover(a.at(s*2.275,0,2.833),.079,.376);
    utilityCover(a.at(-s*5.96,0,3.013),.081,.257);
    for(const [x,z,r] of [[-2.477,-.67,.981],[-3.869,.044,1.034],[-4.016,6.771,.728],[5.811,1.127,.661]]){
      seasonal(a,s*x,.082,z,r);
      fissure(a,s*x+s*.413,.081,z+.571,x+z,1.141);
    }
    wetjoint(a,s*3.614,.082,.863);
    wetjoint(a,s*4.238,.082,7.38);
    for(const x of [6.369,11.284,16.217,20.23])bollard(f.at(s*x,0,7.985));
    for(const z of [-1.776,2.944])bollard(f.at(s*20.827,0,z));
    const steps=f.at(s*1.236,0,-2.277);
    for (const z of [-.447,-.123,.204]){
      const paver=steps.pave(0,z,2.466,.323,p.limestone,.132-z*.053);
      paver.map='losa';
    }
    const frame=f.at(s*5.51,0,3.242);
    const border=frame.pave(0,0,.686,10.941,p.curb,.108);
    const stone=frame.trimOn(border);
    for(const x of sides)stone.pave(x*.294,0,.051,10.938,p.slate,.115);
    for(let i=0;i<18;i++){
      const z=10.939*((i+.5)/18-.5);
      stone.pave(0,z,.483,.598,p.limestone,.119);
      stone.pave(0,z,.228,.228,i%2?p.ironBlue:p.brickDark,.127,Q*.5);
    }
  }
}
