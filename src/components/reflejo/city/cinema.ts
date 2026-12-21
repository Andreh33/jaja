import { Frame, Q, p, sides } from './kit';

// A two-colour screen print is left on the wall while the projector is off.
// Everything in the image stays behind the live projection at local Z -3.66.
function poster(f:Frame){
  const sun=f.pole(3.21,6.83,-4.119,3.546,.148,p.terracotta,{rx:Q,shape:'disc'});
  const rays=f.trimOn(sun);
  for(let i=0;i<14;i++){
    const a=Q*4*i/14;
    rays.box(3.21+1.958*Math.cos(a),6.83+1.958*Math.sin(a),-4.138,.274,.061,.041,p.ochre,{rz:a});
  }
  const sea=f.box(0,3.09,-4.149,22.657,2.184,.113,p.teal);
  const stripes=f.trimOn(sea);
  for(let j=0;j<7;j++){
    const y=2.274+.262*j;
    const center=3.246+.317*Math.sin(j*3.481);
    stripes.box(center,y,-4.069,1.473+j*.427,.087,.033,p.sun);
    for(const s of sides)stripes.box(s*8.351,y+.056,-4.065,2.719+j*.166,.061,.034,p.aqua);
  }
  for(const s of sides){
    const town=f.trimOn(sea);
    for(let i=0;i<8;i++){
      const h=.376+.193*(i%4);
      const x=s*(6.246+i*.664);
      town.box(x,4.114+h*.5,-4.147,.667,h,.114,p.blue);
      town.box(x-.126,4.092+h,-4.137,.417,.311,.103,p.blue,{shape:'wedge'});
      town.box(x+.172,4.092+h,-4.137,.305,.302,.103,p.blue,{shape:'wedge',ry:Q*2});
      town.box(x,4.097+h*.5,-4.061,.144,.171,.033,p.ochre);
    }
  }
  const start=f.city.parts.length;
  f.box(-2.51,4.265,-3.941,5.483,.616,.14,p.ironBlue);
  f.box(-5.601,4.295,-3.941,.712,.669,.131,p.ironBlue,{shape:'wedge',rz:Math.PI,ry:Math.PI});
  f.box(.562,4.295,-3.94,.718,.669,.131,p.ironBlue,{shape:'wedge',rz:Math.PI});
  f.box(-2.57,6.29,-3.939,.077,4.094,.128,p.bronzeDark);
  f.box(-3.886,6.488,-3.919,2.287,3.478,.114,p.ivory,{shape:'wedge'});
  f.box(-1.228,6.174,-3.919,2.273,2.876,.114,p.ochre,{shape:'wedge',ry:Math.PI});
  f.box(-2.898,8.314,-3.919,.814,.339,.09,p.redAwning,{shape:'wedge'});
  for(const part of f.city.parts.slice(start))f.animate(part,-2.51,4.43,-3.96,'z',1.12,.071);
  f.sign(-7.442,7.383,-3.959,5.97,.91,'SESIÓN  •  21 h',p.iron,p.brass);
}

function seating(f:Frame){
  const stand=f.box(0,.273,0,9.697,.277,.181,p.iron);
  const steel=f.trimOn(stand);
  for(let j=-4;j<=4;j++)steel.box(j*1.094,.17,0,.127,.317,.56,p.ironBlue);
  const row=f.box(0,.461,0,9.834,.14,.575,p.timber);
  const pads=f.trimOn(row);
  const spine=f.box(0,.781,.315,9.779,.52,.082,p.walnut,{rx:.053});
  const backs=f.trimOn(spine);
  for(let j=-5;j<=5;j++){
    const x=j*.893;
    pads.box(x,.534,0,.789,.138,.583,p.redAwning);
    backs.box(x,.833,.261,.797,.622,.161,p.red);
    backs.box(x,.862,.181,.738,.539,.106,p.redAwning);
    backs.box(x,.961,.362,.162,.062,.047,p.bronze);
    pads.box(x+.413,.597,.06,.073,.416,.39,p.ironBlue);
    pads.box(x+.418,.799,.037,.089,.056,.465,p.walnut);
  }
}

function marquee(f:Frame){
  const roof=f.box(0,9.817,-4.527,25.211,.401,1.179,p.ironBlue);
  const top=f.trimOn(roof);
  top.box(0,10.031,-4.506,25.394,.096,1.279,p.bronzeDark);
  const sign=f.sign(0,10.521,-4.125,12.473,1.061,'CINE DE LA DÁRSENA',p.iron,p.ivory);
  const panel=f.trimOn(sign);
  panel.box(0,10.519,-4.478,12.781,1.267,.677,p.red);
  for(const s of sides){
    panel.box(0,10.523+s*.585,-4.028,12.944,.074,.11,p.bronze);
    for(let j=0;j<19;j++)panel.orb((j-9)*.666,10.524+s*.594,-3.96,.102,.107,.099,p.light);
    const brace=f.at(11.98*s,0,-4.64);
    const mast=brace.box(0,4.82,0,.71,9.64,.87,p.steel);
    const ribs=brace.trimOn(mast);
    for(const i of [-1,0,1]){
      ribs.box(i*.214,5.491,.493,.111,8.319,.148,i===0?p.bronze:p.red);
      ribs.box(i*.231,9.772,.209,.198,.686-.213*Math.abs(i),.822,p.ironBlue);
    }
    ribs.box(0,.69,0,1.211,1.378,1.211,p.curb);
    ribs.box(0,1.407,0,1.278,.113,1.268,p.dust);
    brace.pole(0,10.144,0,.332,.443,p.light);
    brace.box(0,10.393,0,.458,.113,.458,p.iron);
    const wing=f.at(s*14.448,0,-4.597);
    const post=wing.box(0,4.018,0,3.972,8.028,.617,p.brick);
    const detail=wing.trimOn(post);
    detail.box(0,.474,0,4.099,.943,.686,p.curb);
    detail.box(0,8.054,0,4.147,.142,.829,p.dust);
    detail.box(0,8.182,0,4.211,.125,.869,p.iron);
    detail.box(0,3.126,.297,2.476,3.189,.251,p.dressed);
    detail.box(0,3.126,.378,2.297,3.017,.184,p.ironBlue);
    detail.box(0,3.126,.494,1.943,2.629,.061,p.redAwning);
    detail.pole(0,3.417,.548,1.151,.06,p.ochre,{rx:Q,shape:'disc'});
    for(let j=0;j<4;j++)detail.box(0,2.216+j*.13,.532,1.475-j*.102,.036,.048,p.linen);
    const lamp=wing.pole(0,5.463,.501,.419,.611,p.light);
    const casing=wing.trimOn(lamp);
    for(const d of sides)casing.pole(0,5.469+d*.341,.501,.557,.093,p.ironBlue);
  }
}

export function theatre(f:Frame){
  f.visit('cine','Cine de la Dársena','Naves','Una pequeña sala al aire libre se esconde detrás del taller de patinetes.',undefined,0,6.57);
  f.pave(0,0,39.61,10.35,p.curb,.072).map='plaza';
  for(const s of sides)for(let j=0;j<3;j++)seating(f.at(6.76*s,0,-.413+j*1.833));
  f.box(0,5.45,-4.64,23.96,8.31,.45,p.iron);
  f.box(0,5.58,-4.32,22.94,7.43,.21,p.salt).screen=true;
  const foundation=f.box(0,.743,-4.644,23.82,1.481,.606,p.brick);
  const base=f.trimOn(foundation);
  base.box(0,1.517,-4.54,23.919,.135,.837,p.limestone);
  base.box(0,.313,-4.578,23.829,.622,.837,p.stone);
  poster(f);
  marquee(f);
}
