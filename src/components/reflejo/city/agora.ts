import { Frame, Q, p, sides, type Paint } from './kit';
import { marquee, railLight } from './letterpress';
import { casement, eave } from './houses';
import { portfolio } from './shopfront';
import { car } from './vehicles';
import { merchandise } from '../vehicles';

const granite:Paint=['stone','#7f7b7f'];
const apricot:Paint=['lime','#d49c7c'];
const peach:Paint=['lime','#e1b095'];
const chalk:Paint=['lime','#ece9df'];
const steel:Paint=['steel','#b3b1b2'];
const learner:Paint=['steel','#173981'];
const purple:Paint=['steel','#502161'];
const id='autoescuela-agora';

// The inset is local to the Montijo shop: large window on the left, its
// projecting learner plate on the mullion and a rolled blind over the door.
function landing(f:Frame){
  const pavement=f.pave(0,1.411,15.389,2.822,p.curb,.075);
  pavement.map='adoquin';
  const lines=f.trimOn(pavement);
  for(let i=-14;i<=14;i++)lines.pave(i*.529,1.419,.013,2.773,p.slate,.081);
  for(let j=0;j<5;j++)lines.pave(0,.224+j*.543,15.367,.012,p.slate,.081);
  const c=f.at(1.666,0,0);
  c.pave(0,0,4.272,1.977,granite,.123).map='granito';
  const sill=c.pave(0,.893,4.323,.276,granite,.143);
  sill.map='granito';
  c.trimOn(sill).box(0,.147,.907,4.315,.019,.097,p.lead);
  for(const s of sides){
    const glass=c.box(2.156*s,1.686,-.652,.078,3.012,1.445,p.mirror);
    const frame=c.trimOn(glass);
    frame.box(2.156*s,1.329,-.646,.097,1.157,1.434,['glass','#c4c6c7']);
    frame.box(2.152*s,2.049,-.661,.112,.103,1.443,steel);
    frame.box(2.155*s,.202,-.673,.129,.135,1.493,p.nickel);
    frame.pole(2.093*s,1.582,-1.061,.049,.845,p.nickel);
    c.box(2.156*s,1.772,.136,.152,3.231,.451,steel);
    c.box(2.137*s,1.756,-1.353,.117,3.145,.102,p.zinc);
  }
  const awning=c.box(0,3.608,.078,4.421,.579,.522,chalk);
  const shutter=c.trimOn(awning);
  shutter.box(0,3.358,.367,4.425,.064,.094,p.nickel);
  shutter.box(0,3.229,.253,4.39,.159,.219,p.ironBlue);
  shutter.box(0,3.616,-.463,4.392,.443,.615,p.iron,{shape:'louver'});
  shutter.box(0,3.583,.361,4.382,.437,.078,chalk);
  shutter.box(0,3.809,.369,4.4,.039,.079,p.nickel);
  shutter.box(0,3.119,.287,4.411,.075,.143,p.nickel);
}

function glass(f:Frame){
  const w=5.417,h=3.12;
  const pane=f.box(0,0,.196,w,h,.088,p.mirror);
  const margin=f.trimOn(pane);
  for(const s of sides){
    margin.box((w*.5-.024)*s,0,.205,.117,h+.137,.252,steel);
    margin.box(0,h*.5*s,.201,w+.066,.102,.267,steel);
  }
  const group='blinds-'+f.city.parts.length;
  const blinds=f.box(0,h*.5-.079,-.106,w-.119,.118,.181,steel,{group});
  const hem=f.box(0,-1.485,-.069,w-.39,.016,.017,p.nickel,{group,solid:false});
  const chain=f.trimOn(hem,'near');
  const cord=f.trimOn(blinds);
  const slats=37;
  for(let i=0;i<slats;i++){
    const u=(i-(slats-1)*.5)*.139;
    const angle=i<18?-.883:-.297-.055*Math.sin(i*.461);
    cord.box(u,-.033,-.074,.133,2.931,.025,p.linen,{ry:angle});
    if(i%4===0)chain.box(u,-1.479,-.074,.109,.066,.037,p.nickel,{ry:angle});
  }
  cord.box(0,-.076,.042,4.112,.788,.052,p.mirror);
  const vinyl=f.box(0,.021,.252,3.422,.832,.002,steel,{brand:id,text:'ÁGORA',decal:true,solid:false});
  f.trimOn(vinyl).box(0,-.426,.248,3.358,.017,.024,steel);
  const card=f.box(2.431,.025,.253,.312,.438,.019,p.paper);
  f.trimOn(card).box(2.426,.021,.269,.265,.133,.01,purple);
}

function learnerPlate(f:Frame){
  const bracket=f.box(0,0,.643,.172,.143,1.118,p.nickel);
  const a=f.trimOn(bracket);
  a.box(0,.101,.114,.213,.313,.125,p.nickel);
  a.box(0,.023,.658,.211,.085,1.225,p.dressed);
  const column=f.box(0,.662,1.163,.223,1.479,1.082,p.dressed);
  const plate=f.trimOn(column);
  for(const s of sides){
    plate.box(0,.667+s*.686,1.159,.251,.084,1.132,p.nickel);
    plate.box(0,.671,1.152+s*.493,.252,1.354,.081,p.nickel);
    const side=f.at(.101*s,.663,1.163,s);

    const face=side.trimOn(column);
    face.box(0,.102,.088,.823,.997,.062,learner,{map:'esmalte'});
    face.box(-.173,.151,.117,.11,.633,.041,p.white);
    face.box(.034,-.131,.117,.501,.11,.041,p.white);
    side.sign(0,-.512,0,.897,.222,'ÁGORA',chalk,purple).brand=id;
  }
}

function services(f:Frame){
  const vent=f.box(2.784,4.325,.226,1.883,.812,.248,p.nickel);
  const sheet=f.trimOn(vent);
  sheet.box(2.784,4.326,.358,1.777,.714,.089,p.iron);
  sheet.box(2.784,4.326,.417,1.734,.673,.126,p.lead,{shape:'louver'});
  const alarm=f.box(4.527,4.391,.339,.461,.461,.411,chalk,{rz:Q*.5});
  const beacon=f.trimOn(alarm);
  beacon.box(4.527,4.478,.581,.197,.197,.072,p.coral,{rz:Q*.5});
  beacon.box(4.52,4.263,.568,.246,.049,.048,p.zinc);
  const junction=f.box(-6.421,4.356,.32,.249,.379,.163,p.ivory);
  f.trimOn(junction).box(-6.44,4.579,.329,.024,.274,.021,p.nickel);
  const festoon=f.box(-.771,4.686,.326,11.342,.021,.022,p.zinc,{solid:false});
  const wire=f.trimOn(festoon,'near');
  // A string of miniature bulbs remains visible from the street.
  for(let i=-14;i<=14;i++){
    const length=.089+.156*Math.abs(Math.sin(i*2.293));
    wire.box(i*.371-.616,4.694-length*.5,.356,.012,length,.014,p.zinc);
    wire.orb(i*.371-.616,4.682-length,.363,.041,.067,.041,p.light);
  }
}

function facade(f:Frame){
  const c=f.box(-.721,4.081,.029,12.137,1.427,.571,granite,{map:'granito'});
  const frames=f.trimOn(c);
  frames.box(-.731,3.472,.284,12.183,.044,.097,p.nickel);
  for(const [x,w] of [[-6.386,.866],[4.606,1.429]]){
    const stone=f.box(x,1.742,.013,w,3.464,.567,granite,{map:'granito'});
    const side=f.trimOn(stone);
    side.box(x,.169,.028,w+.036,.347,.633,p.slate);
    for(let i=1;i<=5;i++)side.box(x,.573*i,.301,w,.016,.024,p.lead);
  }
  f.box(-3.223,.118,.082,5.462,.236,.439,granite,{map:'granito'});
  f.box(-7.215,2.327,-.166,.958,4.668,.537,p.brick);
  f.box(6.519,2.339,-.162,2.381,4.692,.549,['brick','#c99376']);
  f.box(6.519,.388,.133,2.378,.781,.336,p.dust);
  const side=f.box(6.511,2.456,.121,1.694,3.216,.364,p.walnut);
  const door=f.trimOn(side);
  door.box(6.511,2.47,.294,1.449,3.03,.176,p.timber);
  for(let j=0;j<16;j++)door.box(6.511,1.016+j*.197,.389,1.431,.036,.056,p.oak);
  door.box(5.945,2.245,.488,.083,.446,.14,p.ironBlue);
  const canopy=f.box(6.496,4.483,.256,2.446,.261,.943,p.limestone);
  f.trimOn(canopy).box(6.496,4.636,.226,2.589,.126,1.018,p.cornice);
  glass(f.at(-3.228,1.822,0));
  landing(f);
  services(f);
  marquee(f.at(-3.321,3.948,.495),id,'AUTOESCUELA ÁGORA',4.843,1.061,p.nickel);
  learnerPlate(f.at(-.962,3.592,.264));
}

function attic(f:Frame){
  for(const s of sides){
    const side=f.at(s*3.843,0,-6);
    const wall=side.box(0,1.56,0,7.683,3.174,12.171,apricot);
    const eave=side.box(0,.149,6.113,7.712,.336,1.646,peach);
    const moulding=side.trimOn(eave);
    moulding.box(0,.293,6.707,7.731,.107,.722,apricot);
    side.trimOn(wall).box(0,3.13,6.258,7.758,.144,1.097,p.limestone);
    const bay=side.box(0,1.606,6.669,4.716,3.129,.993,peach);
    const rim=side.trimOn(bay);
    rim.box(0,2.979,7.176,4.833,.132,.264,p.cornice);
    rim.box(0,.067,7.019,4.781,.146,.414,p.limestone);
    for(const i of sides)casement(side.at(i*1.117,1.462,7.172),1.264,1.728,p.walnut,s+i+4);
    casement(side.at(0,1.473,-6.105,2),1.798,1.884,p.walnut,s+2);
  }
  f.box(0,3.211,-5.631,15.371,.225,13.877,p.limestone);
  eave(f.at(0,3.284,-5.653),15.54,13.988,6.994,.173);
}

export function agora(f:Frame){
  f.business('pedal','Naves','Mira la L de la puerta, el coche de prácticas y las señales del aula.',id,.437);
  facade(f);
  f.pave(0,-6.047,15.361,12.093,p.paving,.092).map='plaza';
  for(const s of sides){
    f.box(s*7.439,2.277,-6.051,.473,4.572,12.119,chalk);
    const end=f.box(s*4.596,2.307,-12.018,6.078,4.618,.416,p.chalk);
    f.trimOn(end).box(s*4.596,.657,-11.766,6.066,1.338,.171,p.ash);
    f.box(s*3.841,4.711,-6.11,7.688,.354,12.431,p.dressed);
    f.pave(s*2.882,-3.84,.086,8.12,p.ivory,.111);
  }
  f.box(0,3.919,-12.027,3.237,1.422,.39,p.ash);
  attic(f.at(0,4.849,0));
  portfolio(f,id,12.11,15.4,p.zinc);
  railLight(f.at(0,4.369,-1.947),11.873,5);
  merchandise(f,id);
  car(f.at(2.463,0,-.081),'school');
  for(let i=-2;i<=2;i++){
    const cone=f.at(-2.39-i*.798,0,1.951+i*.302);
    cone.box(0,.107,0,.499,.077,.494,p.iron);
    const base=cone.box(0,.487,0,.432,.709,.436,p.coral,{shape:'cone'});
    const ring=cone.trimOn(base);
    ring.pole(0,.439,0,.268,.103,p.ivory);
    ring.pole(0,.598,0,.173,.074,p.ivory);
  }
  const marker=f.at(4.741,0,2.631);
  marker.pole(0,1.259,0,.079,2.516,p.zinc);
  marker.pole(0,2.481,.014,.783,.057,p.red,{rx:Q,shape:'disc'});
  marker.pole(0,2.481,.046,.64,.046,p.putty,{rx:Q,shape:'disc'});
  marker.sign(0,2.48,.031,.439,.308,'30',p.putty,p.iron);
}
