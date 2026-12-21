import { Frame, Q, p, sides, type Paint } from './kit';
import { arc, stroke } from './masonry';

const rose:Paint=['cloth','#ab2535'];
const blush:Paint=['cloth','#dfc3ad'];
const moss:Paint=['cloth','#337761'];
const claret:Paint=['cloth','#571a2d'];
const ink:Paint=['cloth','#1b2028'];
const indigo:Paint=['cloth','#2f3960'];
const satin:Paint=['cloth','#efdfbb'];
const trim:Paint=['cloth','#40322b'];
const tie:Paint=['cloth','#562b42'];
const palette=[rose,blush,moss,claret,p.sage,satin,p.linen,indigo];
const suits=[indigo,p.sage,p.blue,ink,claret,p.linen];

function mannequin(f:Frame,width:number){
  const disc=f.pole(0,.134,0,width,.237,p.limestone,{shape:'disc'});
  const m=f.trimOn(disc,'near');
  m.pole(0,.232,0,width+.014,.049,p.brass,{shape:'disc'});
  m.pole(0,.268,0,width-.026,.068,p.ivory,{shape:'disc'});
  m.pole(0,.045,0,width+.08,.042,p.bronzeDark,{shape:'disc'});
  f.pole(0,.337,0,width*.377,.217,p.gold);
  f.pole(0,.518,0,.071,.377,p.bronze);
}

function gown(f:Frame,index:number,train=true){
  const paint=palette[index%palette.length];
  const body=f.box(0,1.33,0,train?.984:.711,1.746,train?.829:.563,paint,{shape:train?'gown':'dress'});
  const t=f.trimOn(body,'near');
  t.box(0,1.789,.049,.339,.183,.217,p.linen,{shape:'seat'});
  t.pole(0,2.24,.088,.167,.189,blush,{shape:'flute'});
  t.pole(0,2.339,.088,.164,.027,p.gold);
  t.orb(0,2.368,.083,.101,.082,.107,p.bronze);
  const waist=1.829;
  t.box(0,waist,.059,.36,.069,.271,index%2?p.brass:p.linen,{shape:'disc'});
  t.orb(.161,waist,.18,.086,.084,.085,p.brass);
  for(const s of sides){
    stroke(t,0,1.968,s*.159,2.155,.199,.055,.041,index%2?paint:blush);
    stroke(t,s*.124,2.172,s*.162,2.212,.163,.032,.048,paint);
    t.box(s*.084,1.947,.197,.025,.291,.027,paint,{rz:-s*.22});
    if(!train){
      const sleeve=f.box(.252*s,1.861,.049,.119,.665,.134,paint,{shape:'revers',rz:s*.142});
      f.trimOn(sleeve,'near').pole(.294*s,1.567,.043,.115,.041,p.brass);
    }
  }
  for(let i=0;i<5;i++){
    const u=(i-2)*.036;
    t.orb(u,2.183+u*u*7,.177,.024,.021,.022,p.brass);
  }
  if(index%2===0){
    t.pole(0,1.272,.089,.059,.75,p.timber);
    t.box(.137,1.581,.209,.055,.464,.047,p.paper,{rz:.111});
  }
}

function jacket(f:Frame,index:number,casual:boolean){
  const fabric=suits[index%suits.length];
  const shirt=casual?blush:p.linen;
  const lapel=casual?fabric:ink;
  const trunk=f.box(0,1.554,0,.601,.803,.351,fabric,{shape:'coat'});
  const t=f.trimOn(trunk,'near');
  t.pole(0,1.986,.02,.146,.119,shirt);
  t.pole(0,2.047,.02,.167,.032,p.bronze);
  t.orb(0,2.091,.02,.098,.097,.097,p.gold);
  t.box(0,1.785,.135,.18,.372,.088,shirt,{shape:'pod'});
  t.box(0,1.659,.193,.054,.464,.04,casual?trim:tie,{rz:.017});
  for(const s of sides){
    const arm=f.box(.313*s,1.552,-.019,.156,.717,.196,fabric,{rz:s*.183,shape:'revers'});
    const cuff=f.trimOn(arm,'near');
    cuff.box(.377*s,1.191,-.052,.124,.061,.141,shirt,{shape:'disc',rz:s*.183});
    for(let i=0;i<3;i++)cuff.pole(.408*s,1.257+i*.037,.011,.019,.016,p.bronze,{rx:Q});
    stroke(t,s*.011,1.504,s*.187,1.861,.169,.069,.057,lapel);
    stroke(t,s*.079,1.938,s*.187,1.881,.169,.072,.054,lapel);
    t.box(.179*s,1.369,.137,.144,.036,.049,fabric,{rz:s*.053});
    if(!casual)t.box(.089*s,1.941,.158,.121,.071,.036,p.linen,{rz:s*.358});
  }
  t.box(.142,1.764,.173,.153,.036,.024,p.paper,{rz:-.067});
  t.box(.142,1.739,.179,.172,.028,.043,fabric);
  for(let i=0;i<2;i++)t.pole(0,1.491-i*.103,.154,.027,.039,p.bronze,{rx:Q});
  if(!casual)for(const s of sides)t.orb(.041*s,1.918,.194,.073,.058,.044,tie);
}

function suit(f:Frame,index:number,casual:boolean){
  for(const s of sides){
    const leg=f.box(.129*s,.853,0,.222,.899,.24,casual&&index===0?p.sage:suits[index%suits.length],{shape:'revers',rz:s*.018});
    const crease=f.trimOn(leg,'near');
    crease.box(.129*s,.842,.091,.022,.697,.029,p.walnut);
    crease.box(.129*s,.354,.047,.165,.099,.321,p.walnut,{shape:'pod'});
    crease.box(.129*s,.316,.044,.171,.033,.357,p.iron,{shape:'seat'});
  }
  jacket(f,index,casual);
}

export function atelierWindow(f:Frame,span:number,side:number,wedding:boolean){
  const base=f.box(0,.312,-.878,span-.529,.471,1.337,wedding?p.walnut:p.limestone);
  const m=f.trimOn(base,'near');
  m.box(0,.522,-.879,span-.489,.084,1.347,wedding?p.timber:p.cornice);
  m.box(0,.419,-.224,span-.524,.036,.04,p.brass);
  for(let i=-1;i<=1;i++){
    const stand=f.at(span*.292*i,.558,-.892);
    mannequin(stand,1.221);
    if(wedding)suit(stand,i+1+(side===1?3:0),side===-1);
    else gown(stand,i+1+(side===1?3:0),i===0||i===side);
    const spot=stand.box(0,2.769,.301,.157,.171,.154,p.gold,{shape:'disc',rx:.461});
    const lamps=stand.trimOn(spot,'near');
    lamps.pole(0,2.904,.373,.039,.159,p.iron);
    lamps.pole(0,2.707,.271,.133,.043,p.light,{rx:.461});
  }
}

function clothesRail(f:Frame,offset:number,wedding:boolean){
  for(const s of sides){
    const leg=f.pole(1.742*s,1.159,0,.052,2.147,p.brass);
    const iron=f.trimOn(leg,'near');
    iron.box(1.742*s,.178,0,.071,.081,.773,p.gold);
    for(const z of sides)iron.pole(1.742*s,.137,.311*z,.107,.041,p.ironBlue,{rz:Q});
  }
  const rail=f.pole(0,2.227,0,.061,3.664,p.brass,{rz:Q});
  const bar=f.trimOn(rail,'near');
  bar.pole(0,.194,0,.063,3.493,p.bronzeDark,{rz:Q});
  for(let j=0;j<10;j++){
    const x=(j-4.5)*.303;
    const h=wedding?.836:1.209+(j%3)*.214;
    const paletteIndex=(j+offset)%8;
    const paint=wedding?suits[paletteIndex%6]:palette[paletteIndex];
    const turn=(j===0||j===9?1.063:1.452);
    const coat=f.box(x,2.021-h*.5,0,wedding?.474:.543,h,wedding?.157:.196,paint,{shape:wedding?'coat':'dress',ry:turn});
    const close=f.trimOn(coat,'near');
    f.box(x,2.129,0,.02,.217,.024,p.gold);
    close.box(x,2.216,.026,.057,.044,.083,p.bronzeDark);
    close.box(x,2.063,0,.493,.033,.043,p.oak,{ry:turn});
    if(wedding){
      for(const s of sides)close.box(x+s*.018,1.715,s*.236,.092,.601,.11,paint,{shape:'revers',rz:.13*s});
    }
  }
}

function chandelier(f:Frame,crystal:boolean){
  const paint=crystal?p.brass:p.ironBlue;
  const hanger=f.pole(0,4.323,0,.039,.512,paint);
  const head=f.trimOn(hanger,'near');
  head.pole(0,4.49,0,.381,.13,paint,{shape:'bell'});
  const column=f.pole(0,3.678,0,.12,.868,paint);
  const detail=f.trimOn(column,'near');
  detail.pole(0,3.997,0,.188,.243,p.bronze,{shape:'vessel'});
  detail.pole(0,3.56,0,.367,.536,paint,{shape:'vessel'});
  detail.pole(0,3.237,0,.461,.125,paint,{shape:'bell'});
  detail.pole(0,3.034,0,.166,.314,p.brass,{shape:'drop'});
  for(let i=0;i<8;i++){
    const theta=i*Q*.5,x=.717*Math.cos(theta),z=.717*Math.sin(theta);
    const cup=f.pole(x,3.313,z,.183,.092,paint,{shape:'vessel'});
    const lamp=f.trimOn(cup,'near');
    lamp.box(x,3.488,z,.077,.289,.077,p.ivory,{shape:'disc'});
    lamp.pole(x,3.664,z,.088,.173,p.light,{shape:'drop'});
    lamp.pole(x,3.214,z,.113,.141,paint);
    f.box(x*.54,3.218,z*.54,.047,.153,.697,paint,{ry:Q-theta});
    // The thin upper ties are sloped in two axes. The local +Y vector,
    // first rolled away from the stem, points along the actual arm.
    const wire=Math.hypot(.717,.899);
    const tie=Math.atan(.717/.899);
    lamp.box(x*.5,3.768,z*.5,.019,wire,.019,paint,{ry:-theta,rz:tie});
    lamp.pole(x,3.224,z,.173,.038,p.brass);
    lamp.pole(x,3.364,z,.149,.032,p.brass);
    if(crystal){
      lamp.pole(x*.781,2.997,z*.781,.11,.286,p.mirror,{shape:'drop',opaque:true});
      lamp.pole(x*.718,3.106,z*.718,.088,.176,p.gold,{shape:'drop'});
    }
  }
}

function jewelryTable(f:Frame){
  const top=f.box(0,1.007,0,2.561,.069,1.031,p.timber);
  const edge=f.trimOn(top,'near');
  edge.box(0,1.055,0,2.612,.057,1.077,p.mirror);
  for(const s of sides){
    for(const i of sides){
      const leg=f.pole(1.139*s,.563,.426*i,.052,.937,p.brass);
      f.trimOn(leg,'near').pole(1.139*s,.129,.426*i,.068,.071,p.bronzeDark);
    }
    const bust=f.pole(.789*s,1.37,.019,.451,.539,ink,{shape:'vessel'});
    const chain=f.trimOn(bust,'near');
    for(let j=-4;j<=4;j++)chain.orb(.789*s+j*.029,1.31+j*j*.012,.187-j*j*.005,.037,.036,.041,p.brass);
    chain.pole(s*.789,1.288,.216,.063,.071,p.gold,{shape:'drop'});
    const drawer=f.box(.489*s,.867,.042,.955,.212,.857,p.maple);
    f.trimOn(drawer,'near').pole(.489*s,.863,.487,.061,.083,p.brass,{rx:Q});
  }
  f.box(0,1.164,.036,.606,.151,.616,p.linen);
  f.box(.03,1.284,.029,.572,.103,.515,rose);
  f.box(-.017,1.386,.014,.512,.091,.492,ink);
}

function script(f:Frame){
  const panel=f.box(0,3.459,.188,4.84,1.739,.22,p.white);
  const sign=f.trimOn(panel,'near').at(.022,3.561,.345);
  const reveal=f.trimOn(panel,'near');
  reveal.box(0,2.597,.241,4.987,.084,.307,p.dressed);
  reveal.box(0,2.686,.256,4.966,.067,.298,p.putty);
  reveal.box(0,4.32,.25,5.083,.095,.361,p.dressed);
  for(const s of sides){
    reveal.box(2.429*s,3.458,.222,.078,1.733,.193,p.cornice);
    reveal.box(1.602*s,1.287,.208,.107,2.613,.157,p.timber);
    reveal.box(1.66*s,1.295,.237,.048,2.61,.137,p.maple);
  }
  reveal.box(0,2.598,.223,3.398,.138,.182,p.timber);
  const colour:Paint=['wood','#72422d'];
  stroke(sign,-1.17,.449,-1.289,-.216,0,.068,.114,colour);
  arc(sign.at(-1.531,-.201,0),.239,.211,0,.063,.12,colour,9,Math.PI,2*Math.PI);
  stroke(sign,-.334,.488,-.337,-.426,0,.059,.125,colour);
  arc(sign.at(-.287,.008,0),.576,.478,0,.067,.129,colour,14,-Q,Q);
  arc(sign.at(1.348,.042,0),.439,.494,0,.061,.134,colour,14,.792,Math.PI*2-.771);
  for(let i=0;i<3;i++){
    sign.box(-1.414+i*1.387,.646,.184,.288,.027,.308,p.dust);
    sign.box(-1.414+i*1.387,.62,.282,.192,.032,.051,p.light);
  }
}

function seat(f:Frame){
  const base=f.box(0,.397,0,2.913,.503,1.054,p.linen,{shape:'seat'});
  const fabric=f.trimOn(base,'near');
  fabric.box(0,.171,0,2.729,.147,.891,p.walnut);
  fabric.box(0,.792,-.394,2.913,.816,.319,blush,{shape:'seat',rx:-.096});
  for(const i of sides){
    fabric.box(1.374*i,.641,0,.289,.462,1.051,blush,{shape:'seat'});
    fabric.box(.836*i,.819,-.117,.536,.493,.228,i===-1?rose:claret,{shape:'seat',rx:-.236,rz:.164*i});
  }
}

export function showroom(f:Frame,wedding:boolean){
  for(const s of sides){
    for(const i of sides){
      const rack=f.at(s*6.489,0,-8.746+i*3.822,-s);
      clothesRail(rack,3+s+2*i,wedding);
      chandelier(f.at(3.964*s,0,-8.711+i*3.727),wedding||i===-1);
    }
    const island=f.at(s*4.097,0,-8.287);
    if(wedding){
      mannequin(island,1.244);
      suit(island,s<0?2:4,s<0);
      const screen=f.at(7.429*s,0,-15.474,-s);
      screen.box(0,1.906,0,2.068,3.784,.237,p.walnut);
      screen.box(0,1.979,.137,1.932,3.474,.136,p.mirror,{opaque:true});
      for(const i of sides)screen.box(.928*i,1.87,.178,.057,3.598,.079,p.gold);
      seat(f.at(s*4.213,0,-11.806));
    }else{
      jewelryTable(f.at(s*3.773,0,-5.478));
      seat(f.at(s*3.343,0,-11.281));
      const mirror=f.at(s*3.724,0,-15.978);
      mirror.box(0,1.639,0,1.732,3.129,.218,p.brass);
      mirror.box(0,1.663,.117,1.632,2.964,.127,p.mirror,{opaque:true});
    }
    const brand=f.at(s*3.592,0,-13.962);
    if(wedding){
      const colours=s<0?p.gold:tie;
      const panel=brand.box(0,3.236,0,3.695,.884,.143,colours);
      brand.trimOn(panel,'near').box(0,3.227,.072,3.597,.783,.09,p.walnut);
      brand.sign(0,3.238,.134,3.386,.603,s<0?'LOS LEONES':'NUPTIAE',p.walnut,p.ivory).serif=true;
      for(const i of sides)brand.pole(i*1.774,1.563,0,.068,3.107,p.bronze);
    }
  }
  if(!wedding){
    script(f.at(0,0,-16.313));
    for(const s of sides){
      const cornice=f.box(9.03*s,4.441,-8.091,.251,.201,16.179,p.putty);
      const reveal=f.trimOn(cornice,'near');
      reveal.box(8.934*s,4.474,-8.089,.172,.143,16.216,p.white);
      reveal.box(9.02*s,4.365,-8.089,.229,.074,16.194,p.cornice);
      const gifts=f.at(s*3.679,.12,-13.679);
      const plinth=gifts.box(0,.141,0,1.139,.269,.774,p.dust);
      const vase=gifts.trimOn(plinth,'near');
      vase.box(0,.284,0,1.209,.067,.842,p.cornice);
      vase.pole(0,.56,0,.427,.552,p.bronzeDark,{shape:'vessel'});
      for(let j=0;j<7;j++){
        const angle=j*(2*Math.PI/7);
        const x=.173*Math.cos(angle),z=.193*Math.sin(angle);
        const h=.23+.542*Math.abs(Math.sin(j*.612+.132));
        vase.box(x*.5,.783+h*.5,z*.5,.015,Math.hypot(h,.187),.019,p.weed,{ry:-angle,rz:-Math.atan(.181/h)});
        vase.orb(x,.782+h,z,.169,.161,.173,j%3?rose:p.paper);
        vase.orb(x*.819,.823+h,z*.833,.121,.113,.116,blush);
      }
    }
  }
  else{
    const carpet=f.pave(0,-8.001,2.974,15.997,claret,.117);
    const border=f.trimOn(carpet,'near');
    for(const s of sides)border.pave(1.386*s,-8.001,.032,15.922,p.brass,.121);
  }
}
