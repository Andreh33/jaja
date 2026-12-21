import { downpipe, rainHopper, workshopStone } from './repair';
import { villaModel, floorPlan } from './maquette';
import { exhibit } from './letterpress';
import { Frame, Q, p, sides, trim } from './kit';
import { arc, cornice, ironSconce, pilaster, plinth, railing, stroke } from './masonry';

function workshopBay(f:Frame,glazed:boolean,index:number,side:number){
  const plinth=f.box(0,1.235,0,3.519,2.47,.66,p.brick);
  const a=f.trimOn(plinth);
  a.box(0,.35,-.056,3.519,.677,.866,p.curb);
  a.box(0,2.506,0,3.519,.138,.957,p.limestone);
  a.box(0,2.586,0,3.516,.085,.834,p.dressed);
  const wall=f.box(0,4.412,0,3.519,3.623,glazed?.147:.622,glazed?p.sea:p.brick);
  const m=f.trimOn(wall);
  if(glazed){
    for(let i=-1;i<=1;i++)m.box(i*1.092,4.423,0,.066,3.602,.235,p.ironBlue);
    for(const y of [2.651,3.833,5.044,6.182])m.box(0,y,0,3.519,.086,.229,p.ironBlue);
    m.box(0,4.42,.02,.165,3.639,.379,p.iron);
  }else{
    m.box(0,4.437,.315,2.881,3.049,.126,p.brickDark);
    m.box(0,4.437,.377,2.732,2.891,.135,p.dressed);
    m.box(0,4.437,.444,2.477,2.668,.057,p.brick);
    m.pole(0,4.437,.479,1.488,.112,p.limestone,{rx:Q});
    m.pole(0,4.437,.526,1.264,.131,p.ironBlue,{rx:Q});
    m.pole(0,4.437,.581,1.129,.097,p.sea,{rx:Q,opaque:true});
    for(let i=0;i<4;i++)m.box(0,4.437,.647,.036,1.189,.068,p.ironBlue,{rz:Q*i*.5});
  }
  const pier=f.box(-1.754,3.453,.047,.294,6.902,.886,p.brickDark);
  workshopStone(f,plinth,pier,index,side);
  const c=f.trimOn(pier);
  c.box(-1.754,.532,.07,.456,1.064,.987,p.curb);
  c.box(-1.754,1.058,.067,.527,.124,1.034,p.dust);
  c.box(-1.754,6.07,.103,.461,.269,.957,p.cornice);
  const lintel=f.box(0,6.604,0,3.519,.87,.728,p.brickDark);
  cornice(f.trimOn(lintel).at(0,6.812,.379),3.388,.476);
}

export function portico(f:Frame) {
  const rear=f.at(0,0,-14.58,2);
  rear.pave(0,2.456,24.301,5.599,p.paving,.073).map='plaza';
  rear.box(0,5.257,-.307,4.107,3.432,.568,p.brick);
  rear.sign(0,5.527,.1,6.815,.924,'PLAZA DEL MOLDE',p.ivory,p.cobalt).serif=true;
  const lintel=rear.box(0,4.773,.027,23.89,.153,.713,p.limestone);
  const dressing=rear.trimOn(lintel);
  dressing.box(0,4.66,.102,23.893,.072,.647,p.dressed);
  dressing.box(0,4.89,.109,23.887,.089,.784,p.cornice);
  dressing.box(0,6.271,.086,23.89,.11,.286,p.cornice);
  cornice(dressing.at(0,6.785,.073),23.934,.48);
  for(const s of sides){
    if(s===1){
      rainHopper(f.at(11.643,6.998,-7.172,1).at(0,0,.777),14.248);
      for(const z of [-2.633,-11.754])downpipe(f.at(12.125,0,z,1),6.793,1);
    }
    const support=rear.at(2.278*s,0,.157);
    const pil=support.box(0,2.28,0,.634,4.571,.757,p.brickDark);
    const c=support.trimOn(pil);
    pilaster(c.at(0,.91,.346),.564,3.655,p.limestone,true);
    plinth(c.at(0,0,.367),.678,.954,p.curb);
    ironSconce(support.at(0,2.419,.631));
    for(let i=0;i<4;i++){
      const side=f.at(s*11.643,0,-1.87-3.52*i,s);
      workshopBay(side,i===1||i===2,i,s);
      const bay=rear.at(s*(3.25+2.42*i),0,-.331);
      const wall=bay.box(0,2.247,0,2.419,4.49,i===1?.176:.576,i===1?p.glass:p.brick);
      const surround=bay.trimOn(wall);
      if(i===1){
        for(let j=-1;j<=1;j++)surround.box(j*1.126,2.244,0,.093,4.486,.315,p.ironBlue);
        for(let j=0;j<=4;j++)surround.box(0,.048+j*1.091,0,2.42,.091,.272,p.ironBlue);
        surround.box(0,2.216,0,2.392,.183,.365,p.iron);
      }else{
        surround.box(0,.437,0,2.421,.862,.736,p.curb);
        surround.box(0,.869,0,2.42,.152,.839,p.dust);
        surround.box(0,3.927,.304,2.417,.077,.134,p.brickDark);
      }
    }
    const corn=rear.box(s*6.953,5.739,-.338,9.832,2.584,.543,p.brick);
    const channel=rear.trimOn(corn);
    channel.box(7.561*s,5.557,-.015,7.383,.804,.17,p.brickDark);
    channel.box(7.561*s,5.557,.047,7.19,.637,.156,p.dressed);
    for(let j=0;j<20;j++)channel.box(s*(4.241+j*.351),5.557,.151,.291,.447,.066,p.terracotta);
    const planter=rear.box(5.62*s,.61,.41,3.09,1.2,1.24,p.limestone);
    const rim=rear.trimOn(planter);
    rim.box(5.62*s,.13,.442,3.187,.228,1.36,p.stone);
    rim.box(5.62*s,1.155,.451,3.16,.183,1.317,p.cornice);
    rim.box(5.62*s,1.237,.426,2.894,.045,1.025,p.walnut);
    rear.orb(5.62*s,1.5,.41,2.93,1.077,1.17,p.weed,{foliage:'bush'});
    const hood=rear.box(5.62*s,4.176,.45,3.03,.099,1.496,p.verdigris,{rx:.14});
    const frame=rear.trimOn(hood);
    for(const d of sides){
      frame.box(5.62*s+d*1.255,3.833,.307,.077,.098,1.113,p.iron,{rx:-.574});
      frame.box(5.62*s+d*1.255,3.765,.023,.183,.864,.142,p.iron);
    }
    const vent=rear.box(9.59*s,2.441,.099,2.162,2.273,.354,p.limestone);
    const grille=rear.trimOn(vent).at(9.59*s,2.441,.224);
    grille.box(0,0,.1,1.849,1.991,.159,p.iron);
    for(let i=-7;i<=7;i++)grille.box(0,.124*i,.206,1.779,.117,.127,p.verdigris,{rx:-.371});
    grille.box(0,0,.284,.107,1.995,.078,p.ironBlue);
    const cover=rear.box(s*11.759,3.405,-.177,.594,6.81,.589,p.brickDark);
    pilaster(rear.trimOn(cover).at(s*11.759,.683,.152),.551,5.997,p.brick);
  }
  const front=f.at(0,0,-13.952);
  const plate=front.sign(0,5.209,.19,4.742,1.013,'F5 ARQUITECTOS',p.ironBlue,p.ivory);
  plate.brand='f5-arquitectos';
  const arch=front.trimOn(plate);
  arch.box(0,3.566,.026,4.03,.199,.49,p.dressed);
  arch.box(0,3.454,.03,4.038,.106,.603,p.limestone);
  arch.box(0,4.007,.036,3.847,.715,.142,p.ironBlue);
  arch.box(0,4.007,.121,3.694,.558,.109,p.sea);
  for(let i=-4;i<=4;i++)arch.box(i*.371,4.007,.181,.042,.584,.072,p.patina);
  for(const i of sides){
    const frame=front.box(i*2.159,1.732,.041,.294,3.477,.28,p.timber);
    const trim=front.trimOn(frame);
    trim.box(i*2.159,1.707,.223,.118,3.409,.158,p.walnut);
    trim.box(i*2.159,3.305,.136,.398,.245,.512,p.oak);
  }
}

// On a sheet of indigo paper, the technical elevation that inspired the
// clock tower. Linework and brass clips belong to the same breakable sheet.
function print(f:Frame,belfry:boolean){
  const panel=f.box(0,0,0,1.716,2.298,.122,p.walnut);
  const m=f.trimOn(panel);
  m.box(0,0,.081,1.59,2.175,.072,p.blue);
  const line=(u:number,v:number,x:number,y:number,width=.016)=>stroke(m,u,v,x,y,.124,width,.009,p.ivory);
  const lo=-.731,hi=belfry?.184:.511;
  for(const i of sides){
    line(.697*i,-.98,.697*i,.98);
    line(-.697,i*.98,.697,i*.98);
    line(i*.423,lo,i*.423,hi);
    line(i*.423,hi,0,hi+.245);
    for(const y of [lo,hi-.039,hi])line(i*.476,y,0,y,.026);
    line(i*.204,lo,i*.204,-.276);
    line(i*.551,-.691,i*.551,.491,.007);
    for(const y of [lo,hi])line(i*.524,y-.017,i*.58,y+.017);
  }
  arc(m.at(0,-.276,0),.203,.203,.124,.021,.009,p.ivory);
  if(belfry){
    line(-.16,hi+.142,-.16,.704);
    line(.16,hi+.142,.16,.704);
    arc(m.at(0,.689,0),.162,.151,.124,.012,.009,p.ivory);
    arc(m.at(0,.479,0),.101,.101,.124,.012,.009,p.ivory,16,0,4*Q);
  }else{
    arc(m.at(0,.254,0),.146,.146,.124,.019,.009,p.ivory,16,0,4*Q);
  }
}

function flatFiles(f:Frame){
  const casework=f.box(0,1.052,0,4.188,2.097,.736,p.walnut);
  const base=f.trimOn(casework);
  base.box(0,.181,0,4.25,.236,.84,p.walnut);
  base.box(0,2.1,0,4.27,.079,.812,p.oak);
  base.box(0,1.161,0,.101,1.786,.846,p.walnut);
  for(const s of sides){
    for(let j=0;j<6;j++){
      const drawer=f.at(s*1.024,.452+j*.291,.393);
      const face=drawer.box(0,0,0,1.91,.261,.069,j%2?p.oak:p.timber);
      const d=drawer.trimOn(face);
      d.box(0,.036,.059,.258,.108,.073,p.bronzeDark);
      d.box(0,.036,.093,.203,.061,.018,p.paper);
      for(const i of sides)d.box(i*.621,-.021,.067,.213,.043,.144,p.bronze);
    }
  }
}

function readingLamp(f:Frame){
  const shoe=f.pole(0,.062,0,.356,.108,p.iron);
  const bronze=f.trimOn(shoe);
  bronze.pole(0,.142,0,.222,.063,p.verdigris);
  bronze.pole(0,.223,0,.072,.149,p.iron);
  const arm=f.box(-.179,.47,0,.062,.676,.053,p.iron,{rz:.578});
  const elbow=f.trimOn(arm);
  elbow.box(-.099,.47,0,.031,.669,.052,p.verdigris,{rz:.578});
  elbow.pole(-.319,.746,.011,.147,.117,p.bronzeDark,{rx:Q});
  elbow.pole(-.319,.746,.069,.069,.062,p.bronze,{rx:Q});
  f.box(-.035,.887,0,.663,.061,.063,p.iron,{rz:.48});
  const lamp=f.box(.297,.991,0,.582,.39,.582,p.verdigris,{shape:'bell',rz:.246});
  const shade=f.trimOn(lamp);
  shade.pole(.233,1.208,0,.246,.191,p.ironBlue,{rz:.246});
  shade.pole(.348,.821,0,.551,.045,p.light,{rz:.246});
  shade.pole(.349,.828,0,.604,.042,p.bronzeDark,{rz:.246});
}

function draftingTable(f:Frame,model:boolean){
  const top=f.box(0,.99,0,5.46,.17,2.4,p.oak);
  const m=f.trimOn(top);
  m.box(0,.883,0,5.231,.107,2.178,p.timber);
  for(const i of sides){
    const support=f.box(i*2,.52,0,.147,.85,1.813,p.ironBlue);
    const bolts=f.trimOn(support);
    bolts.box(i*2,.161,0,.289,.106,2.065,p.iron);
    bolts.box(i*2,.818,0,.221,.102,2.017,p.iron);
    f.box(i*1.33,1.083,0,2.25,.04,1.94,p.paper,trim);
    const scroll=f.pole(i*1.33,1.171,-.87,.143,2.35,p.ivory,{rz:Q});
    const paper=f.trimOn(scroll);
    for(const end of sides){
      paper.pole(i*1.33+end*1.178,1.171,-.87,.086,.024,p.timber,{rz:Q});
      paper.pole(i*1.33+end*.714,1.171,-.87,.154,.034,p.bronzeDark,{rz:Q});
    }
  }
  readingLamp(f.at(-2.362,1.064,.592));
  if(model){
    villaModel(f.at(.727,1.102,.092));
    floorPlan(f.at(-1.532,1.107,.11));
    f.box(-1.039,1.131,.109,.062,.041,1.379,p.ironBlue,{ry:.193});
    f.box(-1.28,1.123,.059,.113,.047,1.589,p.maple,{ry:.193});
  }else{
    for(let j=0;j<5;j++)f.box(j*.712-1.621,1.136,j*.123-.311,.488,.07,1.224,[p.terracotta,p.gold,p.teal,p.glass,p.clay][j],{ry:.26});
    f.pole(1.93,1.277,-.247,.257,.368,p.aqua);
    for(let j=0;j<4;j++)f.pole(1.95+(j-1)*.056,1.577,-.247,.033,.531,j===1?p.iron:p.sun,{rz:(1-j)*.16});
    f.box(1.938,1.128,.421,.472,.062,.657,p.timber,{ry:-.135});
  }
}

function truss(f:Frame){
  const beam=f.box(0,6.642,0,23.24,.47,.39,p.timber);
  const a=f.trimOn(beam);
  a.box(0,6.429,0,23.107,.12,.537,p.walnut);
  a.box(0,6.816,0,23.106,.102,.492,p.oak);
  for(const s of sides){
    a.box(10.633*s,5.866,0,2.088,.173,.181,p.walnut,{rz:-s*.674});
    for(const k of [3.15,9.862]){
      a.box(s*k,6.619,0,.199,.574,.553,p.iron);
      for(const z of sides)a.pole(s*k,6.587,z*.282,.101,.027,p.bronzeDark,{rx:Q});
    }
  }
  f.box(0,7.166,0,22.26,.092,.146,p.curb);
}

function pendant(f:Frame){
  const cord=f.pole(0,5.511,0,.035,2.826,p.iron);
  const top=f.trimOn(cord);
  top.pole(0,6.776,0,.414,.173,p.iron);
  top.pole(0,4.259,0,.17,.427,p.ironBlue);
  top.pole(0,4.427,0,.267,.099,p.bronze);
  const cap=f.box(0,3.994,0,1.016,.677,1.016,p.verdigris,{shape:'bell'});
  const body=f.trimOn(cap);
  body.pole(0,3.651,0,1.059,.063,p.ironBlue);
  body.pole(0,4.163,0,.557,.097,p.ironBlue);
  body.pole(0,4.241,0,.408,.092,p.verdigris);
  f.pole(0,3.628,0,.934,.062,p.light);
}

export function draftingRoom(f:Frame){
  for(const s of sides){
    const t=f.at(s*6.2,0,-6.8,-s);
    draftingTable(t,s===1);
    for(const z of [-4,-10.5])pendant(f.at(s*6,0,z));
    for(const z of [-4.3,-9.6])flatFiles(f.at(s*10.938,0,z,-s));
    print(f.at(s*10.386,2.403,-13.859),s<0);
    exhibit(f.at(s*7.962,2.415,-13.839),'f5-arquitectos',s<0?0:1,2.56,1.56,p.walnut);
    exhibit(f.at(s*11.206,3.535,-1.87,-s),'f5-arquitectos',s<0?2:3,2.486,1.701,p.iron);
  }
  for(const z of [-3.6,-7.2,-10.8])truss(f.at(0,0,z));
}

export function roofStairs(f:Frame){
  const t=f.at(-13.68,0,.51);
  const rise=7.12,run=11.98;
  for(let i=0;i<25;i++){
    const h=(i+1)*rise/25;
    const z=-(i+.5)*run/25;
    const step=t.box(0,h/2,z,3.14,h,run/25,p.limestone,{tread:rise/25});
    const coping=t.trimOn(step);
    coping.box(0,h-.049,z+.205,3.167,.098,.112,p.curb);
    coping.box(1.515,h+.133,z,.155,.249,run/25,p.dust);
    if(i%2===0)coping.box(-1.32,h+.488,z,.051,.994,.052,p.ironBlue);
  }
  const support=t.box(-1.32,4.58,-5.992,.114,.084,14.064,p.ironBlue,{rx:.538,...trim});
  t.trimOn(support).box(-1.321,4.227,-5.99,.062,.047,13.933,p.ironBlue,{rx:.538});
  t.box(0,3.555,-13.602,3.144,7.102,3.243,p.brick);
  const terrace=t.box(0,7.053,-13.601,3.157,.134,3.24,p.limestone);
  railing(t.trimOn(terrace).at(0,7.12,-15.149),3.037,.988,14);
  railing(t.trimOn(terrace).at(-1.371,7.121,-13.489,1),3.055,.986,14);
  const down=t.at(0,0,-15.344,2);
  down.sign(0,3.095,0,2.22,.622,'TERRAZA',p.ivory,p.cobalt).serif=true;
  const front=t.at(-1.387,0,-.224);
  const plate=front.sign(0,2.481,.101,1.654,.517,'AZOTEA  ↑',p.iron,p.brass);
  const post=front.box(0,1.244,.009,.092,2.488,.104,p.iron);
  front.trimOn(plate).box(0,2.481,.04,1.705,.567,.076,p.bronzeDark);
  front.trimOn(post).box(0,.172,.022,.251,.274,.261,p.curb);
}
