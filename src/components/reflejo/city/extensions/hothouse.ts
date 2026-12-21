import { Frame, Q, p, sides, type Paint } from '../kit';
import { tablet, alabaster, breccia, gilt, copper, biscuit, maroon } from '../town/layout';
import { bench, cypress, orangeTree } from '../streets';
import { palm } from '../boulevard';
import { climb } from '../alto-kit';
import { avenueLight } from './roads';

const tau=4*Q;
const white:Paint=['steel','#ffffff'];
const ceramic:Paint=['tile','#fff7e2'];
const grey:Paint=['steel','#758580'];
const glazing:Paint=['glass','#baccc5'];
const green:Paint=['steel','#34574d'];
const bronze:Paint=['steel','#835932'];
const height=7.121, rise=3.838;
const half=6.112, length=11.741;
const panelWidth=half*.5, division=length/4;

function pylon(f:Frame,grand=false){
  const base=f.pole(0,.541,0,grand?.964:.568,1.058,biscuit,{map:'losa',shape:'doric'});
  const plinth=f.trimOn(base,'medium');
  plinth.pole(0,.164,0,grand?.98:.692,.126,breccia,{map:'granito'});
  plinth.pole(0,.978,0,grand?.732:.387,.128,copper,{shape:'casting'});
  const stem=f.pole(0,height*.5+.413,0,grand?.422:.213,height-.813,green,{shape:'pulvinus',map:'acero'});
  const t=f.trimOn(stem,'medium');
  t.pole(0,1.536,0,grand?.516:.278,.997,copper,{shape:'casting'});
  t.pole(0,2.117,0,grand?.461:.262,.068,gilt);
  t.pole(0,height-.56,0,grand?.442:.228,.413,grey);
  const capital=f.pole(0,height-.218,0,grand?.931:.583,.661,copper,{shape:'acanthus'});
  const bead=f.trimOn(capital,'medium');
  bead.pole(0,height-.456,0,grand?.611:.426,.087,gilt);
  bead.box(0,height+.117,0,.649,.142,.641,grey,{shape:'ashlar'});
}

function frieze(f:Frame,w:number,door:boolean){
  if(door){
    for(const s of sides){
      const arch=f.box(w*.25*s,3.713,0,w*.5,1.214,.196,bronze,{shape:'spandrel',ry:s>0?0:Math.PI});
      const t=f.trimOn(arch,'medium');
      t.box(w*.245*s,3.652,.085,w*.48,1.212,.19,green,{shape:'voussoir',ry:s>0?0:Math.PI});
    }
  }else{
    const seat=f.box(0,.574,0,w,1.129,.536,maroon,{map:'ladrillo'});
    const t=f.trimOn(seat,'medium');
    t.box(0,.179,0,w,.298,.606,breccia,{map:'granito'});
    t.box(0,.99,0,w,.186,.689,alabaster,{shape:'moulding',map:'losa'});
    for(const s of sides)t.box(0,.614,s*.281,w-.123,.438,.019,ceramic,
      {shape:'cenefa',ry:s===1?0:2*Q,map:'esmalte'});
    for(const s of sides){
      const window=f.box(w*.249*s,2.727,0,w*.496,3.322,.062,glazing);
      const grill=f.trimOn(window,'medium');
      grill.box(0,2.723,0,.064,3.326,.092,green);
      grill.box(w*.25*s,2.002,0,.041,1.837,.067,grey);
      grill.box(w*.25*s,2.921,0,w*.494,.033,.072,copper);
      grill.box(w*.25*s,3.676,0,w*.497,1.396,.138,white,{shape:'tracery'});
    }
  }
  const sill=f.box(0,4.432,0,w,.226,.261,copper);
  const bands=f.trimOn(sill,'medium');
  bands.box(0,4.369,0,w,.11,.322,green);
  bands.box(0,4.482,0,w,.029,.347,gilt);
  const lunette=f.box(0,5.641,0,w,2.293,.061,p.mirror);
  f.trimOn(lunette,'medium').box(0,5.621,0,w-.055,2.204,.129,white,{shape:'tracery'});
  const lintel=f.box(0,6.927,0,w,.359,.363,green);
  const cornice=f.trimOn(lintel,'medium');
  cornice.box(0,7.011,0,w,.133,.512,grey);
  cornice.box(0,6.864,.178,w,.126,.034,gilt);
}

function glassRoof(f:Frame,run:number) {
  // Cast iron ribs describe a parabola. Glass facets are individually
  // breakable; their actual inclined planes are also the walking surface.
  const span=8,dx=2*half/span;
  const section=(x:number)=>rise*(1-(x/half)**2);
  for(let i=0;i<span;i++){
    const x0=-half+dx*i,x1=x0+dx;
    const h0=section(x0),h1=section(x1);
    const rz=Math.atan2(h1-h0,dx),w=Math.hypot(dx,h1-h0);
    const at=f.at((x0+x1)*.5,height+(h0+h1)*.5,0);
    const pane=at.box(0,0,0,w,.081,run,i%3?glazing:p.glass,{roof:true,rz});
    const trim=at.trimOn(pane,'medium');
    trim.box(0,0,0,w,.143,.069,grey,{rz});
    trim.box(0,0,0,.041,.117,run,green,{rz});
  }
  const tie=f.box(0,height+.056,0,half*2,.213,.16,green);
  const rot=f.trimOn(tie,'medium');
  for(const s of sides)rot.box(s*half*.426,height-.145,0,half*.866,.051,.056,bronze,{rz:s*.085});
  const lacing=f.box(0,height+rise*.5,0,2*half+.318,rise+.276,run,white,{shape:'lacing',solid:false});
  f.trimOn(lacing,'medium').box(0,height+rise,0,.132,.179,run,gilt);
}

function terminal(f:Frame){
  const lintel=f.box(0,height+.114,0,half*2,.374,.624,copper);
  const trim=f.trimOn(lintel,'medium');
  trim.box(0,height+.063,.312,half*2,.215,.084,ceramic,{shape:'cenefa',map:'esmalte'});
  for(let i=-6;i<=6;i++){
    const gap=2*half/13,u=gap*i;
    const high=rise*(1-(u/half)**2);
    const t=f.box(u,height+high*.5,0,gap+.004,high,.076,p.mirror);
    f.trimOn(t,'medium').box(u+gap*.5,height+high*.5,0,.046,high,.126,copper);
  }
  const flower=f.box(0,height+1.926,.154,3.595,3.595,.302,white,{shape:'rose',map:'bronce'});
  f.trimOn(flower,'medium').pole(0,height+1.918,.121,3.283,.017,['glass','#a7c7b2'],{rx:Q,shape:'disc'});
  const mast=f.pole(0,height+rise+.353,0,.615,1.189,copper,{shape:'turning'});
  f.trimOn(mast,'medium').orb(0,height+rise+.954,0,.352,.39,.353,gilt);
}

function nave(f:Frame,axis:number){
  // Origin of each wing is the edge of the central crossing. Neither
  // glazing nor ribs cross the four clear entries to the garden.
  for(let j=0;j<4;j++){
    const at=f.at(0,0,(j+.5)*division);
    glassRoof(at,division);
    for(const s of sides)frieze(at.at(half*s,0,0,s),division,false);
    for(const s of sides)pylon(f.at(s*half,0,(j+1)*division));
  }
  const face=f.at(0,0,length);
  for(let i=0;i<4;i++)frieze(face.at((i-1.5)*panelWidth,0,0),panelWidth,i===1||i===2);
  for(const x of [-panelWidth,0,panelWidth])pylon(face.at(x,0,0));
  terminal(face);
  if(axis%2===0)tablet(face.at(0,4.647,.349),5.87,.69,'UMBRÁCULO');
  else tablet(face.at(0,4.647,.349),6.027,.69,'JARDÍN BOTÁNICO');
  for(const s of sides){
    const plants=f.at(s*4.29,0,0);
    const box=plants.box(0,.423,5.81,2.617,.789,10.746,biscuit,{shape:'parterre',map:'losa'});
    const soil=plants.trimOn(box,'medium');
    soil.box(0,.512,5.81,2.291,.361,10.271,p.timber,{shape:'ashlar',map:'corcho'});
    for(let i=0;i<6;i++){
      const z=1.69+i*1.656;
      const offset=.276*Math.cos(i*2.114+axis);
      const tree=plants.at(offset,0,z);
      if(i===1||i===4){
        const h=i===4?4.042:3.331;
        tree.pole(0,h*.5+.631,0,.118,h,p.timber,{map:'corteza',rz:.077*s});
        tree.orb(0,h+.596,0,3.181,2.351,2.477,p.olive,{foliage:'palm'});
      }else if(i===2){
        tree.orb(0,1.323,0,2.181,1.5,1.846,p.leaf,{foliage:'pot'});
        soil.box(-s*.517,1.112,z,1.293,1.346,1.27,white,{shape:'wilding'});
      }else{
        const fern=plants.box(offset,1.022,z,1.992,.947,1.702,white,{shape:'fern',ry:i*1.379,solid:false,detail:'medium'});
        plants.trimOn(fern,'near').box(offset-s*.372,1.109,z+.371,1.076,.798,.964,white,{shape:'fern',ry:i*2.36});
      }
    }
    const label=plants.at(-s*1.206,1.036,4.64,-s);
    const names=['CYCAS REVOLUTA','CAMELLIA JAPONICA','FICUS AURICULATA','PHOENIX CANARIENSIS'];
    const plaque=label.sign(0,0,0,1.814,.294,names[(axis+(s<0?1:0))%4],green,p.ivory);
    label.trimOn(plaque,'near').pole(0,-.183,0,.068,.431,bronze);
    bench(f.at(s*2.65,.093,6.427,-s));
  }
}

function lantern(f:Frame) {
  const high=height+rise+.064;
  const levels=high-height;
  for(let i=0;i<4;i++){
    const edge=f.at(0,height,0,i);
    pylon(f.at(0,0,0,i).at(half,0,half),true);
    const sash=edge.at(0,0,half);
    const lintel=sash.box(0,levels-.019,0,half*2+.697,.483,.451,green);
    const rib=sash.trimOn(lintel,'medium');
    rib.box(0,levels-.177,.263,half*2+.473,.215,.082,ceramic,{shape:'cenefa',map:'esmalte'});
    for(const s of sides){
      const offset=s*half;
      sash.pole(offset,levels*.492,0,.386,levels,copper,{shape:'pulvinus'});
      const crest=sash.pole(offset,levels+.52,0,.724,1.31,green,{shape:'turning'});
      sash.trimOn(crest,'medium').orb(offset,levels+1.191,0,.327,.343,.332,gilt);
      const rib=sash.box(s*half*.5,levels*.415,0,half,levels*.856,.176,p.glass,
        {shape:'spandrel',ry:s===1?0:Math.PI});
      sash.trimOn(rib,'medium').box(s*half*.5,levels*.396,0,half,levels*.804,.223,copper,
        {shape:'voussoir',ry:s===1?0:Math.PI});
    }
  }
  const plinth=f.pole(0,high+.498,0,2*half,.984,ceramic,{shape:'bandedDrum',map:'acero'});
  plinth.solid=false;
  const ornate=f.trimOn(plinth,'medium');
  ornate.box(0,high+.741,0,2*half+.518,2*half+.518,.231,copper,{shape:'meridian',rx:-Q});
  ornate.pole(0,high+.413,0,2*half+.381,.293,ceramic,{shape:'bandedDrum'});
  const dome=f.box(0,high+.988,0,2*half+.347,10.681,2*half+.347,glazing,{shape:'dome'});
  const brass=f.trimOn(dome,'medium');
  brass.box(0,high+3.681,0,2*half+.674,5.479,2*half+.674,white,{shape:'bellcrest'});
  for(let i=1;i<5;i++){
    const u=i*.192,r=(half+.188)*Math.sqrt(1-u*u),h=high+.988+u*5.341;
    brass.box(0,h,0,2*r+.133,2*r+.133,.11,copper,{shape:'meridian',rx:-Q});
  }
  const cupola=f.pole(0,high+6.657,0,2.733,1.276,green,{shape:'bandedDrum'});
  const shaft=f.trimOn(cupola,'medium');
  shaft.pole(0,high+6.857,0,2.811,.351,copper,{shape:'disc'});
  shaft.box(0,high+7.343,0,3.126,.943,3.126,green,{shape:'pantheon'});
  const spike=f.pole(0,high+8.291,0,.478,2.223,bronze,{shape:'turning'});
  f.trimOn(spike,'medium').orb(0,high+8.717,0,.413,.489,.411,gilt);
}

function oak(f:Frame){
  const flags=f.pole(0,.224,0,7.144,.448,biscuit,{shape:'disc',map:'granito'});
  const soil=f.trimOn(flags,'medium');
  soil.pole(0,.433,0,7.254,.111,green,{shape:'disc',map:'esmalte'});
  soil.pole(0,.476,0,6.759,.103,p.walnut,{shape:'disc',map:'corcho'});
  for(let j=0;j<20;j++){
    const a=tau*j/20;
    const at=f.at(3.393*Math.sin(a),0,3.393*Math.cos(a));
    const coping=at.box(0,.627,0,1.064,.447,.444,alabaster,{shape:'ashlar',map:'losa',ry:a});
    const edge=at.trimOn(coping,'medium');
    edge.box(.231*Math.sin(a),.602,.231*Math.cos(a),.897,.273,.024,ceramic,{shape:'cenefa',map:'esmalte',ry:a});
    if(j%2===0)edge.box(-.643*Math.sin(a),.91,-.643*Math.cos(a),1.389,.921,1.062,white,{shape:'wilding',ry:a});
  }
  // The axis is the walkable contact for the tree. The broad, hollow wood
  // silhouette is an attachment: feet can skirt the low hanging branches.
  const core=f.pole(-.16,2.144,.08,1.426,3.56,['wood','#f1e8dc'],{shape:'taproot',map:'corteza',rz:-.064});
  const grain=f.trimOn(core);
  grain.box(.282,5.297,-.091,9.573,9.892,8.468,['wood','#efdfcb'],{shape:'knotted',map:'corteza'});
  const stem=f.pole(.421,4.754,.043,.762,3.661,['wood','#e6dacb'],{shape:'limb',map:'corteza',rz:-.427});
  f.trimOn(stem,'near').pole(-.041,3.686,.177,.691,2.401,['wood','#f2dabe'],{shape:'limb',map:'corteza',rz:.299});
  const branches=[
    [-2.341,6.921,1.82,4.415,3.471,4.467],
    [-2.798,7.146,-1.936,4.76,3.72,4.598],
    [2.26,7.941,-2.163,4.948,4.592,4.517],
    [3.243,7.103,1.819,5.116,3.967,4.952],
    [-.629,8.981,.148,5.222,3.865,5.922],
    [.422,7.261,2.977,4.223,3.652,3.463],
  ];
  for(const [i,[x,y,z,w,h,d]] of branches.entries()){
    const group='herbario-'+i;
    const boss=f.pole(x*.5,y*.5+1.685,z*.5,.589,Math.hypot(x,y-3.37,z),['wood','#e5d6c3'],{shape:'limb',rx:Math.atan2(z,y-3.37),rz:-Math.atan2(x,Math.hypot(y-3.37,z)),map:'corteza',group,solid:false});
    f.trimOn(boss,'near').orb(x*.763,y*.876,z*.708,.468,.721,.413,p.timber,{map:'corteza'});
    f.orb(x,y,z,w,h,d,p.leaf,{foliage:'orange',group});
  }
}

function yard(f:Frame,sign:number){
  const east=sign>0;
  const x=east?23.911: -24.679;
  const strip=f.at(x,0,0,sign);
  const flags=strip.pave(0,0,40.112,9.69,p.dust,.039);
  flags.map='adoquin';
  const lines=strip.trimOn(flags,'medium');
  for(const s of sides){
    lines.pave(7.84*s,0,12.681,.098,biscuit,.043).map='losa';
    for(let i=0;i<3;i++){
      const u=(8.621+4.659*i)*s;
      if(east||i!==0)cypress(strip.at(u,0,3.238),5.008+.413*i+s*.342);
      if(i===1)bench(strip.at(u-.838,0,-1.613,1));
    }
    const offset=f.at(sign*12.361,0,s*12.361);
    palm(offset,7.863-.437*s);
    const h=.375;
    const pad=offset.pole(0,.177,0,7.338,h,alabaster,{shape:'disc',map:'losa'});
    const trim=offset.trimOn(pad,'medium');
    trim.pole(0,.372,0,7.428,.085,breccia,{shape:'disc',map:'granito'});
    trim.pole(0,.399,0,6.824,.092,p.timber,{shape:'disc',map:'corcho'});
    for(let j=0;j<8;j++){
      const a=j*Q*.5,x=2.187*Math.sin(a),z=2.187*Math.cos(a);
      trim.box(x,.934,z,1.617,1.223,1.633,white,{shape:j%2?'wilding':'fern',ry:a});
    }
    for(const z of [-1,1])orangeTree(offset.at(4.182*sign,0,z*3.294),z===1);
    avenueLight(offset.at(-3.321*sign,0,-3.077*s,-sign),5.411);
  }
  if(east)for(const d of sides){
    const unit=strip.at(d*2.236,0,-3.011);
    const stand=unit.pole(0,.542,0,1.011,1.058,p.salt,{map:'losa',shape:'doric'});
    unit.trimOn(stand,'near').pole(0,.917,0,1.012,.202,breccia,{map:'losa'});
    unit.box(0,1.918,0,1.262,1.984,1.262,glazing,{shape:'gardenGlass'});
    unit.box(0,1.504,0,1.051,1.157,1.034,white,{shape:'fern',solid:false});
  }
}

export function hothouse(city:Frame){
  const f=city.at(176,0,61.5);
  const pavement=f.pave(0,0,44.38,41.887,p.salt,.066);
  pavement.map='plaza';
  const marks=f.trimOn(pavement,'medium');
  for(const s of sides){
    marks.pave(2.571*s,0,.149,41.722,copper,.071).map='granito';
    marks.pave(0,2.571*s,44.314,.149,copper,.072).map='granito';
  }
  for(const turn of [0,1,2,3]){
    const cross=f.at(0,0,0,turn);
    const axis=cross.at(0,0,half);
    nave(axis,turn);
    const apron=cross.at(0,0,half+length);
    if(turn===1||turn===3)climb(apron.at(-4.627,0,.059),height+rise*.428);
    marks.at(0,0,0,turn).pave(0,half+length,3.847,.516,maroon,.078).map='losa';
  }
  lantern(f);
  oak(f);
  yard(f,1); yard(f,-1);
  f.at(-1.579,0,20.676).visit('botanico','Jardín Botánico','Levante',
    'Rodea la encina del umbráculo y trepa por la cuerda lateral hasta el techo de cristal.',undefined,0,0);
}
