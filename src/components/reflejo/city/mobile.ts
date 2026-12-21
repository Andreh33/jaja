import { Frame, Q, p, trim, type Paint } from './kit';

// A brass plumb bob behind the clock. Only the shoe and its pivot are rigid.
// Every enamel vane, bead, pin and link can be handled independently.
export function mobile(f:Frame){
  f.pole(0,.144,0,2.838,.179,p.petrol,{annulus:.217,tread:.149});
  f.pole(0,.299,0,2.404,.143,p.brass,{annulus:.222,tread:.137});
  f.pole(0,.436,0,1.96,.148,p.salt,{annulus:.247,tread:.1395});
  f.pole(-.79,.68,0,.39,.39,p.gold);
  f.pole(-.79,1.43,0,.19,1.41,p.petrol);
  f.box(-1.295,2.889,0,.19,2.02,.22,p.gold,{rz:.536});
  f.box(-.684,3.994,0,2.36,.19,.23,p.petrol,{rz:.277});
  for(const [x,y] of [[-.797,2.06],[-1.81,3.707],[.39,4.29]]){
    f.pole(x,y,0,.377,.32,p.brass,{rx:Q});
    f.pole(x,y,.18,.174,.065,p.iron,{rx:Q});
  }
  f.pole(.39,3.68,0,.062,1.18,p.gold);
  f.box(.314,3.04,-.094,2.77,.061,.079,p.gold,{rz:.165});
  const beam=f.box(.314,3.04,0,2.75,.093,.119,p.iron,{rz:.165});
  f.animate(beam,.39,3.04,0,'z',1.18,.065);
  f.pole(0,2.134,0,.077,1.71,p.gold);
  f.orb(0,1.55,0,1.19,1.19,1.19,p.coral);
  f.pole(0,1.55,.465,.76,.197,p.brass,{rx:Q});
  f.pole(0,1.55,.562,.544,.157,p.petrol,{rx:Q});
  f.pole(0,1.55,.66,.29,.098,p.light,{rx:Q});

  // Six separate counterweights describe the arc of a tide around the bob.
  function vane(a:number,r:number,side:number,paint:Paint){
    const x=Math.sin(a)*r,y=1.86+Math.cos(a)*r,z=side*.28;
    const h=3.04+x*.166-y;
    f.pole(x,y+h/2,z,.039,h,p.gold,trim);
    f.pole(x,3.04+x*.166,z*.5,.087,.367,p.iron,{rx:Q,...trim});
    const plate=f.box(x,y,z,.32,.719,.141,paint,{rz:-a-.51,ry:.26*side});
    const pin=f.pole(x,y,z+.09,.129,.135,p.brass,{rx:Q});
    for(const ornament of [plate,pin])f.animate(ornament,x,y,z,'z',1.32+a*.15,.38,a);
  }
  vane(-1.93,1.01,1,p.teal);
  vane(-1.23,.944,-1,p.aqua);
  vane(-.65,.73,1,p.sun);
  vane(.525,.86,-1,p.red);
  vane(1.09,1.087,1,p.cobalt);
  vane(1.62,1.4,-1,p.sun);
  const leaf=f.box(1.61,3.25,0,.72,.72,.12,p.aqua,{rz:Q/2});
  f.animate(leaf,1.61,3.25,0,'z',-.47);
  f.orb(1.61,3.257,.16,.29,.29,.25,p.brass);
}
