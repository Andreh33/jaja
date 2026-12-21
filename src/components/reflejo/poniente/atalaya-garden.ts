import {p,Q,sides,type Frame} from '../city/kit';
import {throughArch} from '../city/arcades';
import {bench,orangeTree} from '../city/streets';
import {lantern} from './atalaya-paseo';
import {westHeight} from './terrain';

const {cos,sin,PI}=Math;
const tau=2*PI;
const mint=['steel','#458578'] as const;

function baluster(f:Frame,x:number,h:number,w:number){
  const column=f.pole(x,h*.5,0,w,h,p.chalk,{shape:'flutedStone'});
  const t=f.trimOn(column,'medium').at(x,0,0);
  t.box(0,.29,0,w+.28,.62,w+.25,p.sand,{shape:'cornerStone',map:'granito'});
  t.pole(0,.714,0,w+.177,.24,p.cream,{shape:'footing'});
  t.pole(0,h-.291,0,w+.09,.129,p.gold,{shape:'outerRing'});
  t.pole(0,h-.151,0,w+.219,.248,p.sand,{shape:'turning'});
  t.box(0,h-.022,0,w+.294,.206,w+.322,p.cornice,{shape:'moulding'});
}

function archway(f:Frame){
  const width=4.09;
  throughArch(f.at(0,2.77,0),width,.73,1.197,p.sand,p.gold);
  for(const s of sides){
    const x=s*2.381;
    baluster(f,x,2.815,.713);
    const block=f.box(x,3.407,0,.718,1.123,.723,p.sand,{map:'granito'});
    const t=f.trimOn(block,'medium').at(x,0,0);
    t.box(0,3.719,.361,.622,.618,.061,p.teal,{shape:'brickInlay',map:'azulejo'});
    t.pole(0,4.522,0,.744,.212,p.cream,{shape:'footing'});
    t.pole(0,4.881,0,.428,.645,p.brass,{shape:'finial'});
  }
  const header=f.box(0,4.182,0,5.693,.489,1.18,p.limestone,{shape:'moulding'});
  const edge=f.trimOn(header,'medium');
  edge.box(0,4.418,0,5.778,.102,1.284,p.brick,{shape:'moulding'});
  edge.box(0,4.509,0,5.849,.148,1.372,p.chalk,{shape:'coping'});
  f.sign(0,4.171,.61,4.094,.461,'PASEO DE LAS ESTRELLAS',p.ironBlue,p.ivory).serif=true;
  const star=f.pole(0,4.98,0,1.294,.317,p.teal,{rx:Q,shape:'disc',map:'azulejo'});
  const face=f.trimOn(star,'medium');
  face.pole(0,4.98,.074,1.341,.251,p.brass,{rx:Q,shape:'outerRing'});
  face.box(0,4.98,.181,1.125,1.125,.083,p.ivory,{shape:'rose'});
}

// Bronze model in the forecourt, projected on the green bowl below.
function armillary(f:Frame){
  const base=f.pole(0,.117,0,4.389,.291,p.sand,{shape:'disc',map:'granito'});
  const t=f.trimOn(base,'medium');
  t.pole(0,.256,0,4.251,.181,p.cornice,{shape:'outerRing'});
  t.pole(0,.491,0,3.956,.411,p.teal,{shape:'outerRing',map:'azulejo'});
  t.pole(0,.702,0,4.051,.119,p.chalk,{shape:'outerRing'});
  t.pole(0,.511,0,3.618,.034,p.sea,{shape:'disc'});
  t.pole(0,.482,0,3.626,.178,p.aqua,{shape:'disc',map:'azulejo'});
  for(let i=0;i<36;i++){
    const a=tau*i/36;
    t.box(1.944*sin(a),.512,1.944*cos(a),.296,.196,.059,i%2?p.cobalt:p.ivory,{ry:a,shape:'brickInlay'});
  }
  const support=f.pole(0,.942,0,1.113,1.419,p.limestone,{shape:'turning'});
  const mid=f.trimOn(support,'medium');
  mid.pole(0,1.586,0,.861,.192,p.gold,{shape:'footing'});
  mid.pole(0,2.78,0,2.449,.163,mint,{rx:Q,shape:'outerRing'});
  mid.pole(0,2.78,0,2.377,.129,p.brass,{rz:Q,shape:'outerRing'});
  mid.pole(0,2.78,0,2.425,.153,p.gold,{rz:.321,shape:'outerRing'});
  mid.pole(0,2.78,0,.056,3.11,p.petrol,{rz:.321});
  for(const s of sides)mid.orb(-s*.486,2.78+s*1.41,0,.145,.145,.145,p.brass);
  const orbit=f.pole(0,2.78,0,1.906,.134,p.brass,{shape:'outerRing',rx:Q});
  f.animate(orbit,0,2.78,0,'y',.387);
  f.orb(0,2.78,0,.765,.765,.765,p.light);
}

function entrance(f:Frame){
  const gate=f.at(-155,0,-89.28);
  archway(gate);
  const carpet=gate.box(0,.004,-.941,3.719,.078,6.69,p.limestone,{map:'plaza'});
  const t=gate.trimOn(carpet,'medium');
  for(const s of sides){
    t.box(s*1.718,.052,-.941,.163,.034,6.686,p.teal,{map:'azulejo'});
    t.box(s*1.573,.054,-.941,.086,.038,6.686,p.brick);
    lantern(gate,s*3.539,0,.479);
    orangeTree(gate.at(s*4.932,0,-.96));
    bench(gate.at(s*3.882,0,-3.39,-s));
  }
  armillary(f.at(-153.479,0,-102.326));
  const board=f.at(-155.812,.112,-99.917);
  board.sign(0,1.356,0,2.697,.532,'← OBSERVATORIO',p.petrol,p.ivory);
  for(const s of sides){
    const host=board.pole(s*1.211,.722,0,.094,1.735,p.ironBlue);
    board.trimOn(host,'medium').pole(s*1.211,1.692,0,.155,.264,p.gold,{shape:'finial'});
  }
  for(const z of [-96.682,-100.042]){
    bench(f.at(-150.423,0,z,-1));
  }
}

// A second skyline marker on the windy ridge. The bronze bell turns on
// its real axle and remains a separate piece for demolition and repair.
function belfry(f:Frame){
  const plinth=f.pole(0,-.931,0,5.731,1.862,p.sand,{shape:'disc',map:'granito'});
  const t=f.trimOn(plinth,'medium');
  t.pole(0,-.091,0,5.848,.214,p.cornice,{shape:'outerRing'});
  t.pole(0,.009,0,4.712,.024,p.teal,{shape:'scallop'});
  for(const s of sides){
    baluster(f,1.047*s,3.283,.566);
    const side=f.box(1.052*s,3.822,0,.576,1.147,.744,p.chalk);
    const t=f.trimOn(side,'medium');
    t.box(1.052*s,3.842,.376,.43,.714,.065,p.cobalt,{shape:'brickInlay'});
    t.pole(1.066*s,4.742,0,.313,.44,p.gold,{shape:'finial'});
  }
  throughArch(f.at(0,3.294,0),1.588,.751,1.103,p.chalk,p.brick);
  f.pole(0,3.124,0,.184,1.768,p.timber,{rz:Q});
  f.pole(0,3.075,0,.331,.197,p.bronze,{shape:'footing'});
  const bell=f.pole(0,2.486,0,1.046,1.101,p.bronze,{shape:'bell',map:'bronce'});
  const lip=f.pole(0,1.961,0,1.075,.109,p.brass,{shape:'outerRing'});
  const tongue=f.orb(0,1.847,0,.208,.242,.208,p.ironBlue);
  for(const piece of [bell,lip,tongue]){
    f.animate(piece,0,3.124,0,'x',1.63,.151);
    piece.group='meridian-bell';
  }
  const crest=f.box(0,4.411,0,3.054,.208,1.033,p.clay,{shape:'moulding'});
  const trim=f.trimOn(crest,'medium');
  trim.box(0,4.553,0,3.117,.179,1.118,p.limestone,{shape:'coping'});
  trim.pole(0,4.637,0,1.815,.228,p.limestone,{shape:'disc'});
  trim.pole(0,4.712,0,1.842,.089,p.gold,{shape:'outerRing'});
  trim.pole(0,4.997,0,1.734,.554,mint,{shape:'copperDome'});
  trim.pole(0,5.529,0,.328,.68,p.brass,{shape:'finial'});
}

function ridge(f:Frame){
  const x=-210.35,z=-106.821;
  belfry(f.at(x,29.729,z,1));
  // Compensate the abrupt eastern lip of the outcrop; sunk first step.
  for(let i=0;i<9;i++){
    const top=29.729-(8-i)*.208;
    const px=x+2.882+(7.5-i)*.294;
    f.box(px,(top+27.4)*.5,z,1.825,top-27.4,.294,p.sand,{ry:Q,tread:.208,map:'granito'});
  }
  // Small reflected flashes along the scramble guide the return at dusk.
  for(let i=0;i<11;i++){
    const z=-128.412+i*1.962;
    const x=-208.71+.559*cos(i*1.21);
    const y=westHeight(x,z);
    const anchor=f.box(x,y-.088,z,.694,.842,.733,p.stone,{shape:'westKarst',ry:i*1.28,map:'granito'});
    const t=f.trimOn(anchor,'medium');
    t.box(x,y+.425,z,.521,.264,.441,p.chalk,{shape:'westScree',ry:i*.83});
    t.box(x,y+.601,z,.311,.163,.245,p.terracotta,{shape:'westScree',ry:i*1.761});
    t.box(x,y+.492,z,.391,.052,.377,p.light,{shape:'westScree',ry:i*.83});
  }
  const trail=f.at(-205.511,19.16,-130.803,2);
  trail.sign(0,1.145,0,2.394,.46,'CUMBRE DEL VIENTO',p.petrol,p.ivory);
  trail.pole(0,.588,0,.146,1.114,p.ironBlue);
}

function terrace(f:Frame){
  bench(f.at(-9.813,0,-2.16,-1));
  bench(f.at(-9.813,0,1.94,-1));
  bench(f.at(9.475,0,2.019,1));
  bench(f.at(9.475,0,-2.019,1));
  for(const s of sides){
    orangeTree(f.at(s*8.371,0,6.262));
    orangeTree(f.at(s*8.203,0,-5.491));
    const q=f.at(11.518,0,s*2.436);
    const scope=q.pole(0,.679,0,.138,1.389,p.petrol);
    const t=q.trimOn(scope,'medium');
    t.pole(0,.182,0,.341,.373,p.gold,{shape:'footing'});
    t.pole(0,1.212,0,.276,.301,p.gold,{shape:'turning'});
    t.pole(0,1.407,0,.099,.465,p.ironBlue,{rx:Q});
    for(const n of sides){
      t.pole(0,1.488,n*.123,.182,.479,p.steel,{rz:-Q-.187});
      t.pole(.263,1.437,n*.123,.197,.133,p.ivory,{rz:-Q-.187,shape:'meridianLens'});
      t.pole(-.276,1.539,n*.123,.117,.127,p.rubber,{rz:-Q-.187});
    }
  }
}

export function fittings(f:Frame){
  entrance(f);
  terrace(f.at(-195,19.16,-138));
  ridge(f);
}
