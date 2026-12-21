import { Frame, Q, p, sides, type Paint } from './kit';
import { arc, cornice, ironSconce, pilaster } from './masonry';
import { casement } from './houses';
import { wetjoint, seasonal } from './weathering';

const sand:Paint=['stone','#d7c6a9'];
const ashlar:Paint=['stone','#a99674'];
const verdigris:Paint=['steel','#27544d'];
const glaze:Paint=['tile','#307978'];
const gold:Paint=['gold','#bb9a5d'];
const tile:Paint=['tile','#a25b3c'];

function pavement(f:Frame,w:number,d:number){
  const centre=f.pave(0,0,w,d,p.cornice,.109);
  centre.map='plaza';
  const lines=f.trimOn(centre,'medium');
  for(const s of sides){
    lines.pave(0,(d*.5-.289)*s,w,.182,p.terracotta,.116).map='losa';
    lines.pave((w*.5-.289)*s,0,.182,d,p.terracotta,.116).map='losa';
    lines.pave(0,(d*.5-.442)*s,w-.677,.22,p.curb,.12).map='granito';
    lines.pave((w*.5-.442)*s,0,.22,d-.677,p.curb,.12).map='granito';
    for(let i=-5;i<=5;i++){
      lines.pave(i*.931,(d*.5-.46)*s,.15,.15,glaze,.126,Q*.5);
      lines.pave((w*.5-.46)*s,i*.931,.15,.15,glaze,.126,Q*.5);
    }
    wetjoint(lines,3.291*s, .117,-4.063);
    seasonal(lines,3.771*s,.119,3.919,.791);
  }
}

/** Concentric octagonal bowl. Wedge-shaped coping is real stone, while the
 * blue-green tank and tarnished brass spouts are independent fragments. */
export function fountain(f:Frame,large:boolean){
  const r=large?2.611:1.961;
  const bowl=f.pole(0,.224,0,2*r+.591,.352,sand,{shape:'disc',map:'losa'});
  const plinth=f.trimOn(bowl,'medium');
  plinth.pole(0,.313,0,2*r+.694,.076,ashlar,{shape:'disc',map:'granito'});
  plinth.pole(0,.389,0,2*r+.475,.079,p.limestone,{shape:'disc',map:'losa'});
  const floor=f.pole(0,.462,0,2*r-.013,.231,glaze,{shape:'disc',map:'azulejo'});
  const glazeWork=f.trimOn(floor,'medium');
  glazeWork.pole(0,.598,0,2*r-.209,.021,['tile','#225654'],{shape:'disc'});
  const basin=f.pole(0,.681,0,2*r-.304,.151,['glass','#78aca9'],{shape:'disc',solid:false});
  const water=f.trimOn(basin,'near');
  for(let i=0;i<16;i++){
    const a=Q*.25*i,s=Math.sin(a),c=Math.cos(a);
    const pivot=f.at(r*s,0,r*c);
    const width=2*r*Math.tan(Q*.125);
    const stone=pivot.box(0,.594,0,width-.016,.354,.334,i%3?sand:ashlar,{ry:a,map:'losa'});
    const inner=pivot.trimOn(stone,'medium');
    inner.box(0,.755,0,width+.039,.126,.418,p.cornice,{ry:a,map:'losa'});
    inner.box(0,.672,0,width-.011,.058,.375,ashlar,{ry:a,map:'granito'});
    inner.box(.177*s,.546,.177*c,width-.027,.206,.104,i%2?glaze:tile,{ry:a});
    inner.box(.237*s,.536,.237*c,.112,.118,.043,p.ivory,{ry:a,rz:Q*.5});
    if(i%2!==0)continue;
    const rx=(r-.437)*s,rz=(r-.437)*c;
    water.box(rx,.77,rz,.428,.016,.028,p.mirror,{ry:a,opaque:true});
    water.box(rx-.09*s,.77,rz-.09*c,.381,.016,.024,p.mirror,{ry:a+.28,opaque:true});
  }
  f.pole(0,.957,0,1.241,1.192,sand,{shape:'casting',map:'losa'});
  f.pole(0,1.437,0,.733,1.757,verdigris,{shape:'turning'});
  const upper=f.pole(0,2.067,0,r*.87,.481,ashlar,{shape:'basin',map:'losa'});
  const rim=f.trimOn(upper,'near');
  rim.pole(0,2.218,0,r*.803,.053,p.mirror,{shape:'disc',opaque:true});
  for(let i=0;i<8;i++){
    const a=i*Q*.5,s=Math.sin(a),c=Math.cos(a),r0=r*.449;
    rim.box(r0*s,2.213,r0*c,.081,.083,.349,p.bronze,{ry:a});
    const x=(r0+.164)*s,z=(r0+.164)*c;
    rim.pole(x,2.157,z,.088,.12,p.bronze);
    rim.pole(x,1.448,z,.031,1.342,p.mirror);
    rim.orb(x,.768,z,.177,.058,.214,p.mirror);
  }
  f.pole(0,2.594,0,.506,.819,p.bronze,{shape:'turning'});
  f.pole(0,3.032,0,.632,.644,glaze,{shape:'vessel'});
  f.pole(0,3.39,0,.311,.221,p.brass,{shape:'cloche'});
  f.orb(0,3.498,0,.113,.121,.113,p.gold);
}

function arbor(f:Frame,x:number,z:number){
  const column=f.at(x,0,z);
  const base=column.pole(0,.308,0,.729,.473,ashlar,{shape:'footing',map:'losa'});
  const moulding=column.trimOn(base,'medium');
  moulding.pole(0,.188,0,.773,.182,p.dust,{shape:'disc'});
  moulding.pole(0,.469,0,.593,.137,p.cornice,{shape:'disc'});
  const pier=column.pole(0,2.043,0,.36,3.273,verdigris);
  const shaft=column.trimOn(pier,'medium');
  shaft.pole(0,.786,0,.461,.638,verdigris,{shape:'casting'});
  shaft.pole(0,1.088,0,.48,.06,gold);
  shaft.pole(0,3.461,0,.533,.527,verdigris,{shape:'casting'});
  shaft.pole(0,3.686,0,.653,.103,gold);
  shaft.pole(0,3.748,0,.701,.11,verdigris);
  for(const t of sides){
    for(const a of [0,1]){
      const arm=shaft.at(0,0,0,a);
      // Omit braces on the outward ends of perimeter beams.
      if(a===0&&x*t>=0||a===1&&z!==.014&&z*t<=0)continue;
      arm.box(.532*t,3.413,0,.111,1.432,.112,verdigris,{rz:-.801*t});
      arc(arm.at(.271*t,3.617,0),.132,.141,0,.034,.063,gold,9,0,4*Q);
    }
  }
}

function urn(f:Frame){
  const clay=f.pole(0,.592,0,.939,1.049,p.terracotta,{shape:'stoneUrn',map:'losa'});
  const rim=f.trimOn(clay,'near');
  rim.pole(0,1.012,0,.706,.107,p.walnut,{shape:'disc',map:'corcho'});
  rim.pole(0,.438,0,.786,.06,tile,{shape:'disc',map:'losa'});
  f.orb(0,1.32,0,1.273,1.316,1.071,p.leaf,{foliage:'pot'});
}

export function colonnade(f:Frame,central:boolean){
  pavement(f,11.459,11.437);
  for(const s of sides){
    for(const z of [-4.3,.014,4.27])arbor(f,4.486*s,z);
    const capital=f.box(4.485*s,3.921,0,.449,.348,10.452,verdigris);
    const cornice=f.trimOn(capital,'medium');
    cornice.box(4.484*s,4.119,0,.598,.103,10.676,p.dark);
    cornice.box(4.482*s,3.821,0,.491,.049,10.559,gold);
    cornice.box(4.484*s,4.078,0,.594,.04,10.563,glaze);
    for(const z of [-4.275,4.275])cornice.pole(4.491*s,4.384,z,.423,.621,verdigris,{shape:'turning'});
    if(central){
      urn(f.at(s*3.096,0,4.199));
      const chair=f.at(s*3.278,0,-2.681);
      chair.pole(0,.221,0,.852,.316,p.cream,{shape:'stoneUrn'});
      chair.pole(0,.426,0,.751,.164,p.teal,{shape:'disc'});
    }
  }
  for(const z of [-4.282,0,4.282]){
    const girder=f.box(0,3.921,z,9.755,.344,.328,verdigris);
    const detail=f.trimOn(girder,'medium');
    detail.box(0,3.807,z,9.952,.064,.423,gold);
    detail.box(0,4.042,z,9.987,.091,.506,verdigris);
    for(let i=-5;i<=5;i++)detail.box(i*.848,4.089,z,.168,.126,.437,p.bronzeDark);
  }
  for(let i=-7;i<=7;i++){
    const beam=f.box(i*.557,4.166,0,.103,.154,10.036,p.timber);
    const edge=f.trimOn(beam,'medium');
    for(const s of sides)edge.box(i*.557,4.135,4.766*s,.126,.129,.484,p.oak,{rx:.384*s});
    if(i===7)continue;
    const canopy=f.box((i+.5)*.557,4.221,0,.548,.074,9.709,i%2?p.linen:p.sage);
    const trim=f.trimOn(canopy,'medium');
    for(const s of sides){
      trim.box((i+.5)*.557,4.061,4.856*s,.541,.334,.059,i%2?p.linen:p.sage);
      trim.box((i+.5)*.557,3.875,4.857*s,.546,.092,.057,i%2?p.paper:p.sage,{shape:'seat'});
    }
  }
  if(central)fountain(f.at(0,0,-.478),true);
  else f.sign(0,3.817,4.558,4.538,.65,'PÉRGOLA',p.ivory,p.cobalt).serif=true;
}

export function printShop(f:Frame){
  const front=f.at(0,0,4.879);
  const beam=front.box(0,4.502,0,10.731,.563,.491,p.brickDark);
  const decorative=front.trimOn(beam,'medium');
  cornice(decorative.at(0,4.641,.188),10.524,.413,p.cornice);
  decorative.box(0,4.223,.191,10.377,.119,.351,sand);
  for(let j=0;j<2;j++){
    const wall=f.at(0,0,j===0?4.915:-4.921,j===0?0:2);
    for(const s of sides){
      const pier=wall.at(4.479*s,0,0);
      const support=pier.box(0,2.142,0,1.267,4.277,.396,p.brick);
      const edge=pier.trimOn(support,'medium');
      pilaster(edge.at(0,.373,.172),.598,3.784,p.cream,true);
      edge.box(0,.314,.058,1.278,.628,.674,p.stone);
      edge.box(0,.688,.102,1.293,.134,.658,p.limestone);
      if(!j)ironSconce(pier.at(0,2.277,.416));
      const side=wall.at(s*2.868,0,0);
      const glass=side.box(0,2.082,0,2.18,4.17,.179,p.glass);
      const muntin=side.trimOn(glass,'medium');
      for(const i of [-1,0,1])muntin.box(i*1.042,2.095,0,.082,4.101,.261,p.ironBlue);
      for(let i=0;i<5;i++)muntin.box(0,.706+i*.829,0,2.146,.053,.172,p.ironBlue);
      side.box(0,.346,0,2.16,.692,.307,p.brickDark);
      side.box(0,.695,.012,2.201,.104,.421,p.cornice);
    }
    wall.box(0,3.854,0,3.61,.71,.18,p.ironBlue);
    wall.box(0,3.864,.111,3.359,.491,.079,p.sea);
  }
  for(const s of sides){
    const street=f.at(s*5.157,0,0,s);
    const corn=street.box(0,4.358,0,9.861,.269,.493,p.cornice);
    const detail=street.trimOn(corn,'medium');
    detail.box(0,4.566,0,10.069,.169,.691,p.dust);
    const sill=street.box(0,.44,.073,9.872,.762,.467,ashlar);
    street.trimOn(sill).box(0,.873,.143,9.884,.054,.462,p.cornice);
    for(let i=-1;i<=1;i++)casement(street.at(i*2.924,2.321,.081),1.688,1.997,p.verdigris,i+1,false);
  }
  const print=front.sign(0,4.355,.632,6.45,.939,'IMPRENTA DE MAR',p.ivory,p.cobalt);
  print.serif=true;
  const surround=front.trimOn(print);
  surround.box(0,4.355,.476,6.622,1.046,.204,verdigris);
  for(const s of sides){
    surround.box(0,4.357+.511*s,.588,6.703,.084,.162,p.bronze);
    const side=front.box(1.742*s,1.76,.051,.172,3.504,.239,p.ironBlue);
    front.trimOn(side).box(1.739*s,1.76,.179,.077,3.462,.063,p.patina);
  }
  const lintel=front.box(0,3.518,.381,4.337,.172,1.294,p.ironBlue);
  const cladding=front.trimOn(lintel,'near');
  cladding.box(0,3.529,1.011,4.494,.154,.181,verdigris);
  cladding.box(0,3.52,1.102,4.532,.052,.057,gold);
  for(const s of sides)cladding.box(1.72*s,3.204,.344,.086,.093,1.286,verdigris,{rx:-.519});
}
