import { Frame, Q, p, sides, type Paint } from '../kit';
import { escutcheon, stroke } from '../masonry';
import { first, storey, terrace, outer, south, bay, span, portal, tablet, alabaster, breccia,
  balusters, copper, biscuit, maroon, pale, ink, stucco, porcelain, gilt } from './layout';
import { band, cornice, shaft } from './order';

const brass:Paint=['gold','#bb9653'];
const azure:Paint=['tile','#335f78'];
const dark:Paint=['steel','#343028'];
const satin:Paint=['cloth','#8a3132'];
const smoke:Paint=['glass','#687e80'];

function lowerLoggia(f:Frame) {
  // Dressed keystones spring from masonry at the two ends of the portico.
  // The double return is deep enough to occupy, with three clear entrances.
  for(let i=0;i<6;i++) {
    const x=(i-2.5)*5.6;
    const support=f.at(x,0,-1);
    const pier=support.box(0,1.357,0,1.022,2.714,1.151,biscuit,{map:'losa'});
    const t=support.trimOn(pier,'medium');
    t.box(0,.35,.059,1.179,.726,1.311,breccia,{map:'granito',shape:'ashlar'});
    t.box(0,.776,.061,1.243,.167,1.35,alabaster,{map:'losa',shape:'moulding'});
    for(let n=0;n<4;n++)t.box(0,1.042+n*.383,.012,1.085,.372,1.205,biscuit,{shape:'ashlar',map:'losa'});
    t.box(0,2.466,.023,1.195,.132,1.293,p.limestone,{map:'losa'});
    t.box(0,2.601,.037,1.27,.241,1.385,alabaster,{shape:'moulding',map:'losa'});
    if(i>0&&i<5) {
      const wall=support.at(0,0,.62);
      const lantern=wall.box(0,2.118,.278,.301,.516,.301,p.light,{shape:'glassHouse'});
      const light=wall.trimOn(lantern,'medium');
      light.box(0,1.901,.166,.127,.057,.408,ink);
      light.box(0,1.789,.119,.054,.336,.067,gilt,{rx:.735});
      light.pole(0,2.404,.278,.448,.17,ink,{shape:'cloche'});
      light.pole(0,1.902,.278,.348,.09,p.ironBlue);
      light.pole(0,2.53,.278,.07,.174,gilt,{shape:'turning'});
      for(let j=0;j<6;j++){
        const a=Q*j*2/3;
        light.pole(.139*Math.cos(a),2.134,.278+.139*Math.sin(a),.019,.447,ink);
      }
    }
  }
  for(let i=-2;i<=2;i++){
    const c=f.at(5.6*i,0,-1);
    portal(c.at(0,2.704,0),4.588,2.558,1.084,biscuit);
    const frieze=c.box(0,5.396,.152,5.598,.36,1.454,alabaster,{map:'losa'});
    const t=c.trimOn(frieze,'medium');
    for(const s of sides){
      t.box(2.545*s,3.966,.018,.667,2.586,1.134,biscuit,{map:'losa'});
      t.box(2.609*s,4.089,.591,.454,2.362,.143,breccia,{map:'losa',shape:'plaque'});
      t.pole(2.538*s,4.798,.827,.531,.164,gilt,{rx:Q});
      t.pole(2.538*s,4.798,.917,.441,.047,copper,{rx:Q});
      t.box(2.538*s,4.798,.959,.204,.204,.067,porcelain,{rz:.785});
    }
    t.box(0,5.201,.789,5.597,.311,.499,p.cornice,{map:'losa',shape:'moulding'});
    // A deeply coffered soffit makes the portico readable from the street.
    for(const j of [-1,0,1]) {
      t.box(j*1.799,5.036,-1.543,1.731,.244,1.71,alabaster,{map:'losa',shape:'caisson'});
    }
  }
}

function upperWindow(f:Frame,i:number){
  const foot=Math.abs(i)===1?2.978:0;
  const h=6.136-foot;
  const light=f.box(0,foot+h*.5,-.074,4.519,h,.122,i===0?p.sea:smoke);
  const a=f.trimOn(light,'medium');
  a.box(0,foot+h*.5,-.043,4.516,h+.021,.192,dark,{shape:'grille'});
  a.box(0,4.674,.031,4.426,.188,.139,gilt);
  for(const s of sides) {
    a.box(2.225*s,3.067,.153,.177,6.244,.284,alabaster,{map:'losa',shape:'ashlar'});
    a.pole(2.19*s,3.066,.342,.096,6.175,brass);
    if(foot){
      const door=f.box(s*1.854,foot*.5,-.078,.88,foot,.16,dark,{map:'roble'});
      const jamb=f.trimOn(door,'near');
      for(const y of [.51,1.874])jamb.box(s*1.854,y,.017,.747,y<1?.706:1.757,.123,p.oak,{map:'roble',shape:'plaque'});
      jamb.pole(s*1.552,.897,.162,.076,.102,brass,{rx:Q});
    }
  }
  // Upper clerestory has actual depth behind the springing line, and a
  // second leaded fanlight above the transom.
  const transom=f.box(0,7.364,-.118,4.607,2.489,.102,p.glass);
  const m=f.trimOn(transom,'medium').at(0,6.102,0);
  m.box(0,0,.081,4.695,.176,.307,dark);
  m.box(0,.016,.241,4.618,.048,.077,gilt);
  for(let j=1;j<=9;j++){
    const theta=Math.PI*j/10;
    const x=2.31*Math.cos(theta),y=2.248*Math.sin(theta);
    stroke(m,x*.172,y*.172,x,y,.048,.087,.107,ink);
    stroke(m,x*.246,y*.246,x*.897,y*.897,.094,.035,.071,gilt);
  }
  m.pole(0,.191,.111,.996,.188,ink,{rx:Q,shape:'disc'});
  escutcheon(m.at(0,.191,.219),.342,copper);
  portal(f.at(0,6.132,.057),4.608,2.509,.871,stucco);
}

function portico(f:Frame) {
  const high=first+storey;
  const h=storey*2;
  for(let i=0;i<=5;i++){
    const origin=f.at((i-2.5)*5.6,high,-1);
    const pile=origin.box(0,h*.5,0,1,h,.917,pale,{map:'losa'});
    const t=origin.trimOn(pile,'medium');
    t.box(0,1.011,.353,1.221,2.023,.789,breccia,{map:'losa',shape:'ashlar'});
    t.box(0,1.161,.763,.78,1.051,.174,alabaster,{map:'losa',shape:'plaque'});
    t.box(0,1.932,.363,1.244,.233,.899,p.cornice,{map:'losa',shape:'moulding'});
    shaft(origin.at(0,0,.927),.929,h-1.071,true);
  }
  for(let i=-2;i<=2;i++){
    const origin=f.at(5.6*i,high,-1);
    upperWindow(origin,i);
    const attic=origin.box(0,9.801,0,4.603,2.343,.884,biscuit,{map:'losa'});
    const crest=origin.trimOn(attic,'medium');
    crest.box(0,9.295,.429,4.371,1.1,.125,alabaster,{map:'losa',shape:'plaque'});
    crest.box(0,9.277,.487,3.824,.557,.081,maroon,{map:'azulejo',shape:'ashlar'});
    band(origin.at(0,9.895,.344),5.606);
    cornice(origin.at(0,11.354,.92),5.608,1.251);
    const balcony=origin.at(0,0,1.955);
    const slab=balcony.box(0,-.191,-.317,5.601,.403,1.779,alabaster,{map:'plaza'});
    const edge=balcony.trimOn(slab,'medium');
    edge.box(0,-.352,.426,5.616,.343,.524,biscuit,{map:'losa',shape:'moulding'});
    edge.box(0,-.095,.537,5.601,.157,.357,p.cornice,{map:'losa',shape:'ashlar'});
    for(const s of sides){
      edge.box(2.447*s,-.654,-.023,.344,.764,.957,alabaster,{map:'losa',shape:'ashlar'});
      edge.box(2.447*s,-.958,-.031,.453,.139,.725,biscuit,{map:'losa',shape:'moulding'});
    }
    balusters(balcony.at(0,0,.537),5.604);
  }
  for(const s of sides)balusters(f.at(13.822*s,high,.231,s),2.524);
  // A crest and a single line of text, readable from the far edge of the
  // square. Its physical sign is separate from the stone support beneath it.
  tablet(f.at(0,high+10.446,.512),15.451,1.221,'AYUNTAMIENTO LATECH');
  for(const s of sides){
    const c=f.at(11.234*s,high+10.39,.481);
    const emblem=c.pole(0,0,0,1.441,.278,breccia,{rx:Q});
    escutcheon(c.trimOn(emblem,'medium').at(0,0,.151),.599,ink);
  }
}

function finial(f:Frame,scale=1){
  const h=scale*2.15,w=scale*.826;
  const piece=f.box(0,h*.5,0,w,h,w,biscuit,{shape:'colonnette',map:'losa'});
  const t=f.trimOn(piece,'medium');
  t.orb(0,h+.183*scale,0,.425*scale,.448*scale,.425*scale,gilt);
  t.pole(0,h+.467*scale,0,.074*scale,.252*scale,brass);
}

function pediment(f:Frame) {
  const crown=f.at(0,terrace+.27,-.791);
  for(const s of sides){
    const gable=crown.box(s*3.94,1.583,0,7.887,3.194,1.101,stucco,{shape:'wedge',ry:s===1?2*Q:0});
    const frame=crown.trimOn(gable,'medium');
    const slope=-s*Math.atan2(3.181,7.887);
    frame.box(s*3.946,1.581,.397,8.562,.512,1.274,p.cornice,{map:'losa',rz:slope,shape:'moulding'});
    frame.box(s*3.937,1.868,.274,8.607,.192,1.459,copper,{rz:slope,shape:'ashlar'});
    for(let j=0;j<8;j++){
      frame.box(s*(.754+j*.871),2.455-j*.351,.691,.292,.433,.407,biscuit,{rz:slope,shape:'ashlar'});
    }
    frame.box(s*4.076,.224,.651,7.987,.404,.502,p.cornice,{map:'losa',shape:'moulding'});
    frame.box(s*2.424,1.261,.547,4.138,1.161,.231,alabaster,{map:'losa',shape:'plaque'});
    for(const x of [8.294,13.858]){
      finial(crown.at(s*x,.094,.018),x>10?1.438:1.074);
    }
    balusters(crown.at(s*11.063,.052,.025),5.516);
  }
  const arms=crown.pole(0,1.491,.752,3.139,.619,alabaster,{shape:'disc',rx:Q,map:'losa'});
  const trim=crown.trimOn(arms,'medium');
  trim.pole(0,1.499,1.112,2.736,.214,gilt,{shape:'disc',rx:Q});
  trim.pole(0,1.498,1.263,2.491,.138,azure,{shape:'disc',map:'azulejo',rx:Q});
  // A stylised L integrated into the civic monogram, cut from raised brass.
  trim.box(-.383,1.504,1.366,.344,1.496,.104,brass,{shape:'ashlar'});
  trim.box(.081,.935,1.369,1.269,.328,.109,brass,{shape:'ashlar'});
  trim.box(.266,1.972,1.368,.657,.315,.107,brass,{shape:'ashlar'});
  trim.box(.419,1.569,1.369,.338,.612,.11,brass,{shape:'ashlar'});
  for(let i=0;i<24;i++){
    const a=Q*i/6;
    trim.orb(Math.sin(a)*1.354,1.499+Math.cos(a)*1.354,1.227,.079,.084,.085,p.brass);
  }
  finial(crown.at(0,3.418,.025),1.147);
}

function banners(f:Frame){
  for(const s of sides){
    const banner=f.at(5.592*s,first+storey,1.632);
    const post=banner.pole(0,3.037,0,.102,5.976,brass);
    const t=banner.trimOn(post,'medium');
    t.pole(0,6.151,0,.225,.408,gilt,{shape:'turning'});
    t.pole(0,.31,0,.264,.587,ink,{shape:'casting'});
    // Three permanently connected flying colours share a pivot and phase.
    // They never touch either the terrace or the street when animated.
    const group='estandarte-'+s;
    for(const [h,paint] of [[5.612,s<0?copper:satin],[5.06,s<0?p.linen:p.yellow],[4.51,s<0?ink:satin]] as const){
      const cloth=banner.box(1.035*s,h,0,2.069,.556,.071,paint,{group,map:'tela',shape:'hemmedFlag'});
      banner.animate(cloth,0,h,0,'y',1.862,.243,s*.465);
    }
  }
}

export function porticoFront(f:Frame){
  lowerLoggia(f.at(0,first,0));
  portico(f);
  pediment(f);
  banners(f);
}

export function cupolaCorners(f:Frame){
  for(const s of sides){
    const tower=f.at(s*(outer-bay*.5),terrace,south-span*.5);
    // Square drum, clipped corners and cooling louvers are pierced by four
    // short passages. The interior can be reached directly from the terrace.
    for(const x of sides)for(const z of sides){
      const base=tower.at(2.182*x,0,2.182*z);
      shaft(base,.767,3.748);
    }
    for(let i=0;i<4;i++){
      const side=tower.at(0,0,0,i).at(0,0,2.182);
      portal(side.at(0,2.258,0),3.762,1.197,.759,pale);
      const drum=side.box(0,3.963,0,5.361,1.024,.751,p.cream,{map:'losa'});
      const t=side.trimOn(drum,'medium');
      t.box(0,4.081,.149,5.413,.601,.846,alabaster,{shape:'moulding',map:'losa'});
      t.box(0,3.691,.238,5.349,.311,.344,maroon,{map:'azulejo'});
      for(const x of sides)t.box(x*2.186,2.921,0,.739,1.132,.763,biscuit,{map:'losa'});
    }
    const skirt=tower.pole(0,4.531,0,5.908,.36,breccia,{shape:'disc'});
    const rim=tower.trimOn(skirt,'medium');
    rim.pole(0,4.72,0,5.571,.186,copper,{shape:'disc'});
    const bell=tower.box(0,4.736,0,5.459,6.584,5.459,azure,{shape:'dome',map:'azulejo'});
    const rib=tower.trimOn(bell,'medium');
    for(let i=0;i<8;i++){
      const a=i*Q/2;
      for(let j=0;j<6;j++){
        const c=(j+.5)*Q/6;
        const x=2.751*Math.cos(c),y=3.302*Math.sin(c);
        const angle=Math.atan2(3.302*Math.cos(c),-2.751*Math.sin(c));
        const l=Math.hypot(3.302*Math.cos(c),2.751*Math.sin(c))*Q/6;
        rib.box(x*Math.cos(a),4.741+y,-x*Math.sin(a),l+.048,.124,.136,gilt,{rz:angle,ry:a,shape:'ashlar'});
      }
    }
    tower.pole(0,8.057,0,.961,.426,biscuit,{map:'losa',shape:'doric'});
    finial(tower.at(0,8.264,0),1.011);
  }
}
