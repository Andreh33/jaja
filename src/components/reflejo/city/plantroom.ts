import { Frame, Q, p, sides } from './kit';
import { railing } from './masonry';

function exhaust(f:Frame,x:number,z:number){
  const duct=f.at(x,0,z);
  const stack=duct.box(0,1.668,0,1.223,3.349,1.245,p.zinc);
  const edges=duct.trimOn(stack);
  for(const s of sides)edges.box(.571*s,1.67,.614,.083,3.364,.086,p.lead);
  for(const y of [.113,1.799,3.174])edges.box(0,y,0,1.334,.094,1.366,p.lead);
  const housing=duct.box(0,3.386,0,1.472,.347,1.487,p.ironBlue);
  const rim=duct.trimOn(housing);
  rim.box(0,3.501,0,1.603,.087,1.677,p.lead);
  const flue=duct.pole(0,4.192,0,.603,1.391,p.zinc);
  const hood=duct.trimOn(flue);
  hood.pole(0,4.114,0,.676,.142,p.lead);
  hood.pole(0,4.823,0,.684,.116,p.iron);
  hood.pole(0,4.921,0,.568,.099,p.ironBlue);
  hood.box(0,5.163,0,.882,.249,.882,p.zinc,{shape:'cone'});
  for(const s of sides)hood.box(0,4.982,.274*s,.039,.368,.043,p.lead);
}

function compressor(f:Frame){
  const body=f.box(0,.583,0,2.139,1.048,1.283,p.dressed);
  const casing=f.trimOn(body);
  for(const s of sides){
    casing.box(.79*s,.103,0,.137,.199,1.298,p.iron);
    casing.box(1.039*s,.616,.633,.041,.849,.076,p.lead);
  }
  casing.box(0,1.109,0,2.208,.034,1.329,p.lead);
  const grille=f.pole(-.519,.619,.636,.838,.12,p.soot,{rx:Q});
  const m=f.trimOn(grille);
  for(let i=0;i<5;i++){
    const a=Q*.8*i;
    m.orb(-.519+.187*Math.cos(a),.619+.187*Math.sin(a),.718,.451,.125,.061,p.lead,{rz:a+.296});
  }
  m.pole(-.519,.619,.743,.162,.085,p.nickel,{rx:Q});
  for(let i=-5;i<=5;i++)m.box(-.519,.619+.073*i,.778,.824,.017,.024,p.lead);
  casing.box(.507,.584,.643,.872,.831,.051,p.iron);
  for(let i=-4;i<=4;i++)casing.box(.507,.584+.09*i,.687,.841,.084,.093,p.zinc,{rx:-.246});
}

function serviceDoor(f:Frame){
  const shelter=f.box(0,1.337,0,4.154,2.694,3.242,p.brick);
  const lock=f.trimOn(shelter);
  lock.box(0,.212,.021,4.254,.413,3.362,p.curb);
  lock.box(0,2.671,.011,4.273,.143,3.378,p.limestone);
  lock.box(0,2.741,.021,4.331,.077,3.466,p.lead);
  const panel=f.box(-.814,1.073,1.634,1.341,2.149,.161,p.ironBlue);
  const door=f.trimOn(panel);
  door.box(-.814,1.063,1.716,1.239,2.075,.072,p.blue);
  door.box(-.365,1.059,1.808,.218,.048,.101,p.nickel);
  for(let i=0;i<4;i++)door.box(-.814,.293+i*.072,1.776,.809,.061,.092,p.steel,{rx:-.343});
  lock.box(.988,1.538,1.653,1.143,.717,.162,p.limestone);
  lock.box(.988,1.538,1.764,1.002,.569,.121,p.glass,{opaque:true});
  for(let i=-2;i<=2;i++)lock.box(.988+i*.178,1.538,1.848,.031,.607,.031,p.ironBlue);
  f.pole(-.819,2.362,1.687,.271,.131,p.light,{rx:Q});
}

export function warehouseRoof(f:Frame,kind:'storage'|'bar'|'school'|'garage'){
  const long=kind==='bar'||kind==='storage';
  const w=kind==='bar'?18.431:15.237;
  const d=kind==='bar'?13.597:kind==='storage'?17.96:12.07;
  for(const s of sides){
    const parapet=f.at(w*.5*s,0,0,s);
    if(kind==='storage'&&s>0)continue;
    const coping=parapet.box(0,.144,0,d-.461,.289,.214,p.curb);
    const m=parapet.trimOn(coping);
    m.box(0,.296,0,d-.44,.071,.328,p.lead);
    for(const j of [-1,0,1]){
      parapet.box(j*(d*.5-.337),.661,0,.068,.984,.067,p.ironBlue);
    }
    const bar=parapet.box(0,1.133,0,d-.659,.077,.081,p.ironBlue);
    railing(parapet.trimOn(bar).at(0,.296,0),d-.682,.889,Math.ceil(d*2.7));
  }
  if(kind==='bar'){
    exhaust(f,-5.7,-3.246);
    exhaust(f,-3.953,-3.246);
    f.box(-4.846,1.536,0,2.919,1.067,5.44,p.zinc);
    compressor(f.at(3.789,0,-1.364));
    compressor(f.at(6.103,0,-1.364));
  }else if(kind==='storage'){
    const sign=f.at(-4.261,0,6.391);
    const key=sign.sign(0,1.627,.101,4.333,1.21,'FERRETERÍA',p.ivory,p.cobalt);
    key.serif=true;
    sign.box(0,1.621,-.021,4.565,1.44,.137,p.ironBlue);
    for(const i of sides){
      sign.box(1.781*i,.679,0,.171,1.371,.136,p.ironBlue);
      sign.box(1.781*i,.569,-.854,.132,.136,2.119,p.lead,{rx:-.522});
    }
    const storage=f.at(-4.699,0,-4.839);
    const crate=storage.box(0,.921,0,2.624,1.843,2.617,p.walnut);
    const stacks=storage.trimOn(crate);
    for(let i=0;i<10;i++)stacks.box(0,.181+i*.164,1.329,2.476,.127,.121,p.oak);
  }else{
    compressor(f.at(4.767,0,-3.091));
    const shed=f.at(-3.961,0,-1.591);
    exhaust(shed,0,-1.747);
    if(kind==='school')compressor(f.at(2.449,0,-3.091));
  }
  if(long)serviceDoor(f.at(.321,0,-3.215));
}
