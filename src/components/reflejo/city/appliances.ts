import { Frame, Q, p, sides, type Paint } from './kit';
import { marquee } from './letterpress';
import { arc, stroke } from './masonry';

const red:Paint=['steel','#c41a29'];
const black:Paint=['steel','#151921'];
const paper:Paint=['steel','#e0e0d8'];
const steel:Paint=['steel','#90979c'];

function drum(f:Frame,steelTrim:boolean){
  const body=f.box(0,.638,-.032,.919,1.253,.859,steelTrim?steel:paper,{map:'esmalte'});
  const c=f.trimOn(body,'near');
  c.box(0,.067,0,.834,.108,.744,black);
  c.box(0,1.271,0,.927,.037,.903,paper);
  c.box(0,1.143,.401,.919,.201,.078,steelTrim?p.steel:paper);
  c.box(.239,1.152,.456,.299,.112,.033,black);
  c.box(.241,1.161,.478,.144,.036,.027,p.cobalt);
  c.pole(-.057,1.146,.453,.126,.069,p.nickel,{rx:Q});
  c.pole(-.058,1.146,.488,.087,.039,p.iron,{rx:Q});
  c.box(-.276,1.146,.447,.253,.086,.049,p.dressed);
  const door=f.pole(0,.582,.401,.707,.077,p.nickel,{rx:Q,shape:'disc'});
  const seal=f.trimOn(door,'near');
  seal.pole(0,.582,.463,.633,.096,black,{rx:Q,shape:'disc'});
  seal.pole(0,.582,.522,.492,.053,p.mirror,{rx:Q,shape:'disc',opaque:true});
  seal.pole(0,.582,.548,.444,.051,p.sea,{rx:Q,shape:'disc'});
  seal.box(.301,.588,.536,.034,.133,.029,p.nickel);
}

function fridge(f:Frame,colour:Paint){
  const c=f.box(0,1.236,0,1.016,2.453,.831,p.steel);
  const a=f.trimOn(c,'near');
  a.box(0,1.29,-.03,1.029,2.352,.797,colour,{map:'esmalte'});
  a.box(0,.091,.368,.94,.11,.182,p.iron,{shape:'louver'});
  const freezer=f.box(0,.594,.438,1.027,.864,.154,colour,{map:'esmalte'});
  f.trimOn(freezer,'near').box(-.314,.716,.531,.036,.497,.056,p.nickel);
  const door=f.box(0,1.76,.438,1.026,1.396,.152,colour,{map:'esmalte'});
  const handle=f.trimOn(door,'near');
  handle.box(-.313,1.609,.549,.036,.763,.067,p.nickel);
  handle.box(.189,2.164,.524,.338,.144,.027,p.rubber);
  handle.box(.179,2.167,.539,.247,.057,.018,p.blue);
  const card=f.box(.29,1.323,.533,.223,.326,.032,p.white);
  const label=f.trimOn(card,'near');
  for(let i=0;i<5;i++)label.box(.234+i*.013,1.396-i*.036,.557,.068+.027*i,.027,.014,[p.teal,p.sage,p.light,p.sun,red][i]);
}

function sideBySide(f:Frame){
  const cabinet=f.box(0,1.203,0,1.309,2.369,.774,p.iron,{map:'esmalte'});
  const feet=f.trimOn(cabinet,'near');
  for(const s of sides){
    feet.pole(.53*s,.068,.201,.102,.107,black);
    const panel=f.box(.322*s,1.238,.424,.631,2.276,.126,steel,{map:'esmalte'});
    const door=f.trimOn(panel,'near');
    door.box(.617*s,1.236,.476,.017,2.141,.053,p.nickel);
    door.box(.022*s,1.233,.451,.023,2.193,.028,p.ironBlue);
    door.box(.069*s,1.149,.501,.032,.88,.042,p.lead);
    if(s===1){
      door.box(.356,1.411,.494,.344,.447,.072,p.iron);
      door.box(.356,1.399,.531,.239,.251,.056,p.steel);
      door.box(.356,1.252,.569,.269,.017,.089,p.nickel);
      door.box(.356,1.581,.542,.173,.027,.018,p.blue);
      door.box(.451,2.255,.499,.229,.034,.014,p.white);
    }else{
      door.box(-.289,1.946,.497,.267,.372,.042,p.white);
      for(let i=0;i<5;i++)door.box(-.34+i*.014,2.046-i*.041,.527,.096+.031*i,.026,.016,[p.teal,p.sage,p.light,p.sun,red][i]);
    }
  }
}

function builtIn(f:Frame){
  const casing=f.box(0,1.071,0,.977,2.142,.846,p.chalk);
  const card=f.trimOn(casing,'near');
  card.box(0,.334,.416,.911,.556,.086,steel);
  card.box(0,.521,.482,.806,.051,.081,p.nickel);
  const oven=f.box(0,1.101,.451,.953,.937,.091,black,{map:'esmalte'});
  const glass=f.trimOn(oven,'near');
  glass.box(0,1.033,.509,.641,.352,.039,p.sea,{opaque:true});
  glass.box(0,1.334,.568,.741,.064,.089,p.nickel);
  for(let i=-1;i<=1;i++){
    glass.pole(i*.241,1.481,.518,.074,.072,p.nickel,{rx:Q});
    glass.box(i*.241,1.489,.563,.011,.029,.012,p.iron);
  }
  const microwave=f.box(0,1.846,.453,.952,.516,.083,black,{map:'esmalte'});
  const controls=f.trimOn(microwave,'near');
  controls.box(-.097,1.829,.496,.603,.317,.044,p.sea,{opaque:true});
  controls.box(.334,1.979,.512,.163,.074,.029,p.blue);
  controls.pole(.334,1.767,.529,.081,.055,p.nickel,{rx:Q});
  for(let i=-1;i<=1;i++)controls.box(.334+.043*i,1.859,.527,.027,.019,.016,p.nickel);
}

function oven(f:Frame){
  const casing=f.box(0,.616,0,.889,1.228,.911,p.nickel,{map:'esmalte'});
  const frame=f.trimOn(casing,'near');
  frame.box(0,1.237,0,.901,.051,.906,black);
  frame.box(0,1.065,.449,.885,.216,.093,black);
  for(let i=-2;i<=2;i++)frame.pole(.143*i,1.067,.498,.087,.078,p.nickel,{rx:Q});
  for(const x of sides)for(const z of sides)frame.pole(.217*x,1.267,.216*z,.323,.012,p.zinc);
  const glass=f.box(0,.51,.464,.88,.821,.056,p.iron);
  const g=f.trimOn(glass,'near');
  g.box(0,.536,.492,.739,.553,.036,p.sea,{opaque:true});
  g.box(0,.882,.551,.784,.041,.087,p.nickel);
}

function parcel(f:Frame,size:number,highlight=false){
  const box=f.box(0,0,0,size,size,size,['cloth','#ae6a37']);
  const print=f.trimOn(box,'near');
  print.box(0,size*.491,0,size,size*.034,size*.153,['cloth','#cd9151']);
  print.box(0,0,size*.502,size*.103,size,.013,['cloth','#c48143']);
  print.pole(0,0,size*.529,size*.653,.019,black,{rx:Q,shape:'disc'});
  const mark=print.at(0,size*.096,size*.577);
  arc(mark,size*.114,size*.112,0,size*.061,.014,p.paper,6,-.622,Math.PI);
  stroke(mark,size*.094,-size*.063,0,-size*.181,0,size*.061,.014,p.paper);
  mark.pole(0,-size*.252,0,size*.062,.017,p.paper,{rx:Q});
  if(highlight){
    print.box(0,.147,.147,size*.976,.018,.052,p.paper);
    print.box(-.157,.143,0,.019,.043,size*.97,p.paper);
  }
}

function claw(f:Frame){
  const cabinet=f.box(0,.532,0,1.952,1.064,1.422,red,{map:'esmalte'});
  const m=f.trimOn(cabinet,'near');
  m.box(0,.146,0,1.993,.178,1.482,black);
  m.box(0,.997,0,2.037,.137,1.517,p.sun);
  m.box(0,.514,.714,.911,.416,.047,black);
  m.box(0,.584,.754,.697,.17,.043,p.iron);
  const ledge=f.box(0,1.134,.771,1.943,.172,.51,p.sun);
  const input=f.trimOn(ledge,'near');
  input.box(0,1.136,1.033,1.89,.111,.011,p.light);
  input.pole(-.461,1.269,.887,.052,.223,p.nickel);
  input.orb(-.461,1.397,.889,.143,.137,.139,black);
  input.pole(.449,1.224,.881,.238,.082,black);
  input.pole(.449,1.265,.881,.194,.079,red);
  for(const s of sides){
    const edge=f.box(.938*s,1.945,0,.129,1.831,1.389,red);
    const stripes=f.trimOn(edge,'near');
    stripes.box(.937*s,1.956,.696,.08,1.676,.042,p.gold);
    for(let i=0;i<7;i++)stripes.orb(.937*s,1.306+.221*i,.74,.072,.077,.069,p.light);
    stripes.box(.938*s,1.953,.004,.191,1.852,.149,red);
    for(let i=0;i<6;i++)stripes.box(.994*s,.59+.041*i,-.202,.021,.022,.482,black);
    stripes.box(.937*s,1.953,.016,.149,1.32,.951,p.mirror);
  }
  f.box(0,1.936,-.652,1.861,1.817,.126,['steel','#b93725']);
  const front=f.box(0,1.932,.651,1.836,1.818,.065,p.mirror);
  f.trimOn(front,'near').box(0,2.773,.632,1.899,.097,.241,p.light);
  const cabinetTop=f.box(0,2.959,0,1.973,.367,1.412,red);
  const lights=f.trimOn(cabinetTop,'near');
  for(const s of sides){
    lights.box(.943*s,3.012,.817,.091,.693,.159,p.gold);
    for(let j=0;j<3;j++)lights.orb(.943*s,2.788+.216*j,.922,.091,.087,.079,p.light);
    lights.box(0,.561+s*.261,.771,.977,.049,.093,p.brass);
    lights.box(.474*s,.555,.766,.046,.592,.121,p.brass);
  }
  marquee(f.at(0,3.027,.847),'precios-locos','PRECIOS LOCOS',1.597,.721,black,false);
  const carrier=f.box(-.183,2.689,.005,.362,.312,.362,p.zinc);
  const hook=f.trimOn(carrier,'near');
  hook.pole(-.184,2.391,.005,.077,.399,p.iron);
  hook.pole(-.184,2.218,.005,.172,.18,p.nickel);
  for(const s of sides){
    stroke(hook,-.183,2.27,-.183+s*.208,2.061,.012,.057,.087,p.nickel);
    stroke(hook,-.183+s*.211,2.054,-.183+s*.1,1.889,.012,.049,.093,p.nickel);
  }
  for(let i=-2;i<=2;i++)for(const j of sides)parcel(f.at(i*.334,1.236,j*.271),.328);
  for(const i of [-2,0,1,2])parcel(f.at(i*.33,1.554,.121),.307);
  parcel(f.at(-.182,1.966,.044),.323,true);
  parcel(f.at(0,.567,.796),.318);
}

export function appliances(f:Frame,span:number,side:number){
  const base=f.box(0,.331,-.873,span-.474,.598,1.339,red);
  const lines=f.trimOn(base,'near');
  lines.box(0,.592,-.874,span-.411,.107,1.451,p.sun);
  lines.box(0,.656,-.884,span-.409,.059,1.472,p.ivory);
  drum(f.at(1.913*side,.681,-.886),side>0);
  oven(f.at(.655*side,.681,-.886));
  if(side<0)fridge(f.at(-.706*side,.681,-.88),paper);
  else builtIn(f.at(-.706*side,.681,-.88));
  fridge(f.at(-1.851*side,.681,-.88),side>0?paper:steel);
}

export function domestic(f:Frame){
  f.pave(0,-7.437,14.934,14.81,p.paving,.106).map='plaza';
  claw(f.at(-3.693,.123,-3.93));
  for(const s of sides){
    const plinth=f.box(s*4.38,.226,-10.696,3.717,.453,1.581,red);
    const a=f.trimOn(plinth,'near');
    a.box(s*4.38,.421,-10.697,3.791,.077,1.651,p.sun);
    for(let i=-1;i<=1;i++)drum(f.at(4.38*s+i*1.171,.456,-10.617),i===s);
    const panel=f.box(s*4.583,3.176,-10.451,2.628,.443,.156,red);
    f.trimOn(panel,'near').box(s*4.583,3.182,-10.362,2.649,.367,.061,p.ironBlue);
    f.sign(s*4.582,3.178,-10.283,2.421,.328,s===-1?'LAVADORAS':'SECADORAS',red,p.ivory);
    for(const i of sides)f.pole(s*4.583+i*1.198,3.92,-10.457,.028,1.421,p.zinc);
  }
  sideBySide(f.at(4.271,.112,-4.108));
  builtIn(f.at(5.636,.119,-4.108));
  fridge(f.at(2.917,.115,-4.103),paper);
}
