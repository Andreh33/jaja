import { horse } from '../vehicles';
import { Frame, Q, p, sides, type Paint } from './kit';
import { exhibit, marquee } from './letterpress';
import { ironSconce, stroke } from './masonry';
import { shed } from './arcade';
import { cypress } from './streets';

const green:Paint=['steel','#355b41'];
const pine:Paint=['wood','#724936'];
const canvas:Paint=['cloth','#a58459'];
const straw:Paint=['plant','#c29a52'];
const id='granja-orea';

function paddockRail(f:Frame,span:number,segments:number){
  const step=span/segments;
  for(let i=0;i<=segments;i++){
    const u=i*step-span*.5;
    const trunk=f.box(u,.779,0,.187,1.581,.194,pine,{breakaway:0});
    const post=f.trimOn(trunk);
    post.box(u,1.54,0,.236,.119,.243,p.ironBlue);
    post.box(u,1.62,0,.224,.069,.235,p.zinc);
    post.box(u,.28,0,.217,.551,.221,p.walnut);
    for(const y of [.613,1.228])post.pole(u,y,.161,.044,.065,p.iron,{rx:Q});
  }
  for(const s of sides){
    const bar=f.box(s*span*.25,1.228,.12,span*.5,.196,.084,p.oak,{breakaway:0});
    f.trimOn(bar).box(s*span*.25,.613,.121,span*.5,.15,.087,p.oak);
  }
}

function hay(f:Frame){
  const bale=f.pole(0,.761,0,1.416,1.383,straw,{rz:Q,shape:'disc',map:'corcho'});
  const strawLayer=f.trimOn(bale);
  for(const s of sides){
    strawLayer.pole(.432*s,.761,0,1.421,.032,p.maple,{rz:Q,shape:'disc'});
    for(let i=0;i<4;i++)strawLayer.pole((.689+i*.006)*s,.761,0,1.219-i*.314,.017,i%2?straw:canvas,{rz:Q,map:'corcho'});
  }
}

function stable(f:Frame){
  // Box stalls face the exercise yard. Each horse can be approached through
  // a half gate from the yard and through the wide central passage.
  const gate=f.box(0,.734,0,3.737,1.471,.158,p.oak);
  const a=f.trimOn(gate);
  a.box(0,.77,.081,3.618,1.327,.035,pine);
  for(let j=-5;j<=5;j++)a.box(j*.316,.763,.108,.294,1.322,.044,p.oak);
  for(const s of sides){
    a.box(0,.762+.642*s,.132,3.732,.143,.091,p.walnut);
    a.box(s*1.791,.749,.138,.152,1.426,.073,pine);
    stroke(a,-1.732,.743+s*.627,1.732,.743-s*.627,.152,.13,.083,p.maple);
    const post=f.box(s*1.943,1.931,-.01,.229,3.874,.221,pine);
    const iron=f.trimOn(post);
    iron.box(s*1.928,.232,0,.314,.466,.304,p.iron);
    iron.box(s*1.948,3.192,0,.283,.091,.26,p.iron);
    iron.box(s*1.687,3.525,.011,.957,.178,.174,p.oak,{rz:-s*.771});
    a.box(-1.542,.731+s*.419,.229,.849,.092,.057,p.ironBlue);
    for(let j=0;j<3;j++)a.pole(-1.699+j*.233,.731+s*.419,.256,.039,.037,p.nickel,{rx:Q});
  }
  a.box(1.759,1.127,.211,.548,.121,.092,p.iron);
  a.box(1.581,1.192,.243,.069,.188,.095,p.zinc);
  const grille=f.box(0,2.528,0,3.717,2.132,.081,p.ironBlue,{shape:'pickets'});
  f.trimOn(grille).box(0,3.637,0,4.117,.225,.203,pine);
}

function portico(f:Frame){
  // Timber frame expressed on both faces. Light passes through the clerestory
  // in the triangle above the door, under the ridge of the clay tile roof.
  const slope=.339,w=13.86;
  for(const s of sides){
    const bay=f.at(s*4.569,0,0);
    const wall=bay.box(0,2.148,.035,4.767,4.31,.397,p.brick);
    const frame=bay.trimOn(wall);
    frame.box(0,.516,.208,4.772,1.017,.328,pine);
    frame.box(0,1.075,.231,4.846,.154,.424,p.oak);
    frame.box(0,2.347,.226,3.125,2.314,.172,p.timber);
    frame.box(0,2.347,.314,2.984,2.134,.129,green);
    frame.box(0,2.347,.387,2.947,2.083,.095,p.walnut);
    for(const x of [-1,0,1]){
      const light=bay.box(x*.971,2.358,.466,.885,1.882,.134,p.glass);
      const mullion=bay.trimOn(light);
      mullion.box(x*.971,2.343,.551,.046,1.846,.058,p.maple);
      for(const i of sides)mullion.box(x*.971,2.337+i*.334,.551,.897,.052,.054,p.maple);
    }
    const sill=bay.box(0,1.338,.454,3.236,.221,.487,green);
    bay.trimOn(sill).box(0,1.484,.527,3.323,.112,.613,p.oak);
    bay.orb(0,1.721,.513,3.092,.794,.463,p.leaf,{foliage:'pot'});
    for(const x of sides){
      const post=bay.box(x*2.365,2.291,.164,.292,4.599,.524,pine);
      const bracket=bay.trimOn(post);
      bracket.box(x*2.371,.568,.124,.458,1.116,.712,p.rust);
      bracket.box(x*2.371,1.106,.151,.531,.128,.763,p.clay);
      bracket.box(x*2.365,3.987,.179,.326,.124,.66,green);
    }
    ironSconce(bay.at(-1.939*s,2.218,.348));
    const roof=f.box(s*w*.249,5.951,-10.217,7.595,.256,21.98,p.terracotta,{rz:-s*slope,map:'teja',roof:true});
    const rafters=f.trimOn(roof);
    rafters.box(7.021*s,4.822,-10.116,.211,.196,22.099,pine);
    rafters.box(7.117*s,4.797,-10.064,.117,.102,22.143,p.lead);
    for(const z of [.762,-20.971]){
      rafters.box(s*w*.249,5.983,z,7.756,.241,.301,pine,{rz:-s*slope});
      rafters.box(s*w*.249,6.12,z,7.828,.117,.347,p.oak,{rz:-s*slope});
      rafters.box(0,4.624,z,7.211,.266,.212,green);
    }
    for(const z of [-20.252,-15.31,-10.269,-5.284,.421]){
      const support=f.box(s*w*.248,5.751,z,7.342,.227,.261,pine,{rz:-s*slope,roof:true});
      const brace=f.trimOn(support);
      brace.box(3.43*s,4.518,z,6.973,.221,.299,p.timber);
      brace.box(3.27*s,5.047,z,.212,1.136,.174,p.oak);
      brace.box(.096*s,5.616,z,.189,2.206,.263,p.oak);
      brace.box(.76*s,5.346,z,.193,2.199,.166,p.oak,{rz:-.633*s});
    }
    for(const z of [.118,-20.524]){
      const glass=f.box(3.42*s,5.668,z,6.783,2.289,.123,p.mirror,{shape:'wedge',ry:s===1?2*Q:0});
      const bars=f.trimOn(glass);
      for(let j=0;j<8;j++){
        const span=2.197-j*.259;
        bars.box(s*(.29+.769*j),4.561+span*.5,z,.083,span,.208,pine);
      }
    }
    for(let j=0;j<4;j++)f.box(s*6.86,2.208,-2.588-5.133*j,.369,4.409,5.134,p.brick);
    const back=f.box(s*4.587,2.191,-20.623,4.718,4.392,.449,p.brick);
    f.trimOn(back).box(4.594*s,.517,-20.371,4.713,1.043,.171,pine);
  }
  f.pole(0,7.232,-10.21,.357,22.198,p.rust,{rx:Q});
  f.box(0,4.211,.118,4.416,.558,.386,p.timber);
  f.box(0,4.118,-20.61,4.618,.765,.397,p.timber);
  marquee(f.at(0,4.356,.989),id,'GRANJA OREA',8.672,1.571,green);
}

function postAndRail(f:Frame){
  const x=1.556;
  for(const s of sides){
    const gate=f.box(x*s,.881,0,.194,1.784,.204,p.white,{breakaway:0});
    const side=f.trimOn(gate);
    side.box(x*s,1.597,0,.221,.144,.217,green);
    side.box(x*s,.172,0,.301,.264,.296,green);
    side.box(x*s,.183,0,.14,.133,1.184,p.dust);
  }
  for(const y of [.534,1.113]){
    const bar=f.pole(0,y,0,.13,3.215,p.ivory,{rz:Q,breakaway:0});
    const stripe=f.trimOn(bar);
    for(let i=-2;i<=2;i++)stripe.pole(.611*i,y,0,.136,.272,i%2?p.coral:green,{rz:Q});
  }
}

/** The metal horse above the reed fence of the original farm. */
function campSign(f:Frame){
  const cream:Paint=['steel','#eee8d8'];
  const head=f.box(0,3.019,0,3.704,.112,.128,green);
  const c=f.trimOn(head);
  c.box(0,1.676,0,3.575,.086,.128,green);
  for(const s of sides){
    const support=f.box(1.668*s,1.517,0,.127,3.034,.122,green);
    f.trimOn(support).box(1.668*s,.112,0,.416,.224,.459,p.sand);
    c.box(s*1.336,2.117,0,.417,.312,.127,cream,{shape:'seat'});
    c.box(s*1.029,2.045,0,.246,.786,.118,cream,{shape:'seat',rz:.06*s});
    c.orb(s*.924,2.446,0,.214,.326,.168,cream);
    c.orb(s*.841,2.426,0,.236,.127,.106,cream);
    c.box(s*1.241,1.779,0,.073,.27,.12,cream);
    c.box(s*1.471,1.779,0,.073,.27,.12,cream);
  }
  const silhouette=f.box(.078,4.117,0,3.602,2.141,.163,cream,{shape:'orea',ry:2*Q,map:'esmalte'});
  const word=f.sign(-.006,4.254,.127,1.347,.368,'OREA',cream,green);
  word.serif=true;
  const mount=f.trimOn(silhouette);
  mount.box(0,3.108,0,2.731,.077,.113,green);
  f.sign(0,2.193,0,1.404,.501,'OREA',green,p.ivory).serif=true;
}

export function ridingSchool(f:Frame){
  f.business('semillas','Mirador','Hay un potro junto al picadero. Entra por el portón y pasa a las cuadras.',id);
  f.pave(0,-11.07,42.527,25.678,['stone','#a9946a'],.061).map='corcho';
  f.pave(0,-10.306,13.724,20.601,p.dust,.083).map='adoquin';
  f.pave(0,-9.609,4.448,22.39,p.dust,.099).map='plaza';
  portico(f);
  campSign(f.at(9.049,0,1.428));
  for(const s of sides){
    const field=f.at(s*14.173,0,-12.297);
    paddockRail(field.at(s*6.937,0,0,s),21.878,6);
    paddockRail(field.at(0,0,-10.898),13.732,4);
    paddockRail(field.at(1.629*s,0,10.899),10.549,4);
    shed(field.at(0,0,-6.855),10.352,6.959,3.55,p.timber,p.terracotta);
    for(const i of sides)stable(field.at(i*1.977,0,-3.344));
    cypress(field.at(s*5.274,0,9.341),7.981);
    cypress(field.at(s*4.371,0,7.673),5.331);
    cypress(field.at(s*5.121,0,-8.373),7.321);
    const aisle=f.at(s*6.512,0,-10.33,-s);
    for(const j of sides)stable(aisle.at(j*1.97,0,.164));
    const boards=f.at(4.478*s,2.363,-20.233);
    exhibit(boards,id,s<0?0:1,2.984,1.811,p.oak);
    exhibit(aisle.at(7.857,2.311,-.028),id,s<0?2:3,2.753,1.898,p.oak);
    f.sign(4.477*s,3.243,-.231,3.217,.759,s<0?'HÍPICA':'CAMPAMENTOS',pine,p.ivory).serif=true;
    for(const z of [-17.062,-10.223,-3.449]){
      const truss=f.at(3.979*s,0,z);
      const beam=truss.box(0,2.154,0,.294,4.273,.307,pine);
      const rail=truss.trimOn(beam);
      rail.box(0,.331,0,.439,.662,.464,p.walnut);
      rail.box(-s*.453,3.911,0,.166,1.376,.174,pine,{rz:s*.742});
      rail.box(0,3.636,0,.334,.128,.345,p.iron);
      truss.pole(-.677*s,3.944,.45,.468,.376,p.light);
    }
  }
  const plinth=f.box(-4.796,.312,1.893,3.643,.628,1.723,p.stone);
  f.trimOn(plinth).box(-4.796,.607,1.893,3.717,.117,1.803,p.cornice);
  horse(f.at(-4.796,.662,1.893));
  horse(f.at(12.224,.063,-8.277,2),true);
  postAndRail(f.at(16.831,0,-11.016));
  postAndRail(f.at(11.873,0,-5.047));
  for(let i=0;i<3;i++)hay(f.at(-13.341+1.489*i,0,-6.946));
  for(let i=0;i<2;i++)hay(f.at(-12.606+1.489*i,1.255,-6.946));
  const map=f.box(4.736,1.361,1.543,2.633,2.735,.234,pine);
  f.trimOn(map).box(4.736,2.767,1.553,2.979,.186,.813,p.terracotta,{rx:.279,map:'teja'});
  exhibit(f.at(4.736,1.581,1.774),id,4,2.286,1.765,p.walnut,false);
}
