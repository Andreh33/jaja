import { Frame, Q, p, sides, stairs, type Paint } from './kit';
import { blade, marquee } from './letterpress';
import { arc, stroke } from './masonry';

const id='colegio-santo-tomas';
const chalk:Paint=['lime','#e5decf'];
const stone:Paint=['stone','#ac8c75'];
const warm:Paint=['steel','#dfd9c9'];
const nickel:Paint=['stone','#858183'];
const tongue:Paint=['steel','#496052'];
const yellow:Paint=['steel','#e9b837'];
const green:Paint=['steel','#38915d'];
const ink:Paint=['slate','#555051'];

// Cast aluminium letters held clear of the white render, as on the
// entrance on the Ciudad Real campus. The acute accent is its own casting.
function castLetter(f:Frame,glyph:string){
  const line=(x:number,y:number,u:number,v:number)=>stroke(f,x,y,u,v,0,.079,.102,nickel);
  const curve=(u:number,v:number,a:number,b:number,n=12,x=0,y=0)=>arc(f.at(x,y,0),u,v,0,.079,.102,nickel,n,a,b);
  switch(glyph){
    case 'C':curve(.172,.201,.679,Math.PI*2-.713);break;
    case 'O':curve(.177,.199,0,Math.PI*2,16);break;
    case 'L':line(-.106,-.204,-.106,.215);line(-.143,-.172,.153,-.172);break;
    case 'E':line(-.132,-.197,-.132,.203);for(const y of [-.18,.009,.18])line(-.162,y,.137,y);break;
    case 'G':curve(.173,.193,.718,Math.PI*2-.49);line(.137,-.124,.137,.027);line(.167,.008,.001,.008);break;
    case 'I':line(0,-.214,0,.211);break;
    case 'S':curve(.144,.094,.314,Math.PI*1.448,9,0,.104);curve(.143,.099,-2.841,1.617,9,0,-.089);break;
    case 'A':
    case 'Á':
      line(-.159,-.211,.002,.212);line(.157,-.211,-.003,.212);line(-.128,-.072,.128,-.072);
      if(glyph==='Á')stroke(f,-.047,.25,.056,.321,0,.051,.097,nickel);
      break;
    case 'N':line(-.146,-.214,-.146,.212);line(-.151,.193,.158,-.188);line(.145,-.212,.145,.211);break;
    case 'T':line(0,-.216,0,.21);line(-.182,.18,.171,.18);break;
    case 'M':line(-.169,-.212,-.169,.211);line(.172,-.212,.172,.211);line(-.161,.188,0,-.152);line(.162,.188,0,-.152);break;
  }
}

function nameplate(f:Frame){
  const fascia=f.box(0,7.284,.113,10.919,.972,.331,chalk);
  const letters=f.trimOn(fascia);
  for(const [word,x] of [['COLEGIO',-3.569],['SANTO',.039],['TOMÁS',3.399]] as const){
    const shift=word.length===7?.457:.491;
    for(let i=0;i<word.length;i++){
      castLetter(letters.at(x+shift*(i-(word.length-1)*.5),7.143,.371),word[i]);
    }
  }
}

function windows(f:Frame,w:number,h:number,first:boolean,seed:number){
  const pane=f.box(0,0,.037,w,h,.101,first?p.mirror:p.sea);
  const frame=f.trimOn(pane);
  if(!first){
    frame.box(0,0,-.054,w+.064,h+.051,.061,p.soot);
    if(seed%3===0)frame.box(0,h*.306,-.011,w-.176,h*.332,.069,p.paper,{shape:'louver'});
  }
  for(const s of sides){
    frame.box(s*(w+.084)*.5,0,.047,.124,h+.183,.296,p.dust);
    frame.box(s*(w-.036)*.5,0,.117,.048,h+.029,.076,p.nickel);
    frame.box(0,s*(h-.012)*.5,.121,w+.041,.06,.085,nickel);
  }
  frame.box(0,.01,.101,.082,h-.042,.147,warm);
  frame.box(0,-h*.5-.072,.154,w+.274,.131,.366,p.stone);
  frame.box(0,-h*.5-.014,.185,w+.353,.044,.492,p.nickel);
  if(first){
    frame.box(0,0,.229,w,h,.043,nickel,{shape:'pickets'});
    for(const s of sides)frame.box(0,(h*.5-.079)*s,.241,w+.078,.039,.049,nickel);
  }
}

export function classroomBay(f:Frame,span:number,seed:number){
  const sill=f.box(0,.694,0,span,1.388,.437,chalk);
  const foot=f.trimOn(sill);
  foot.box(0,.428,.193,span,.856,.241,ink);
  foot.box(0,.897,.201,span,.079,.273,p.curb);
  for(const s of sides)f.box(s*(span-.766)*.5,2.284,0,.772,1.938,.427,chalk);
  windows(f.at(0,2.279,.063),span-1.534,1.832,true,seed);
  const top=f.box(0,3.892,0,span,1.486,.459,chalk);
  const trim=f.trimOn(top);
  trim.box(0,4.228,.156,span,.34,.672,ink);
  trim.box(0,4.419,.192,span,.062,.76,p.lead);
  const upper=f.box(0,6.212,0,span,3.341,.438,p.dressed);
  const ribbon=f.trimOn(upper);
  ribbon.box(0,6.147,.207,span,1.724,.139,p.ash);
  ribbon.box(0,7.746,.298,span,.133,.666,p.cornice);
  ribbon.box(0,7.851,.324,span,.087,.738,p.lead);
  windows(f.at(0,6.133,.312),span-1.543,1.526,false,seed);
}

function balloons(f:Frame,n:number,width:number,low:number,r:number){
  const stem=f.box(0,low,0,.044,.044,.043,p.nickel);
  const garland=f.trimOn(stem);
  for(let i=0;i<n;i++){
    const u=i/(n-1);
    const x=(u-.5)*width;
    const y=low+.372*Math.abs(2*u-1)+.09*Math.sin(i*1.77);
    const size=r*(.812+.241*Math.abs(Math.sin(i*1.34)));
    garland.orb(x,y,.081*Math.sin(i*1.572),size,size*1.039,size,i%3?green:yellow,{map:'esmalte'});
    if(i>0){
      const offset=garland.at(x-.018,y-.117,.139);
      offset.orb(0,0,0,size*.829,size*.851,size*.826,i%2?green:yellow,{map:'esmalte'});
    }
  }
}

function foldingDoors(f:Frame){
  for(const s of sides){
    const central=f.at(1.371*s,0,0);
    const fixed=central.box(0,1.973,.051,.604,2.951,.097,p.sea);
    const upright=central.trimOn(fixed);
    for(const u of sides)upright.box(u*.271,2.008,.111,.063,3.12,.127,warm);
    for(let i=0;i<5;i++)upright.box(0,.579+i*.566,.111,.592,.073,.127,warm);
    const open=central.at(-s*.302,0,-.519,s);
    const pane=open.box(0,1.842,0,1.166,2.639,.113,p.mirror);
    const frame=open.trimOn(pane);
    for(const u of sides)frame.box(u*.557,1.867,0,.079,2.683,.169,warm);
    for(let i=0;i<5;i++)frame.box(0,.571+i*.595,0,1.111,.083,.162,warm);
    frame.pole(s*.399,1.636,-.137,.046,.388,p.zinc);
    frame.box(0,1.596,-.079,.921,.387,.054,p.glass);
    const rail=f.at(s*1.728,0,.021);
    rail.box(0,2.047,.064,.089,3.019,.219,p.dust);
  }
  const transom=f.box(0,3.337,0,3.493,.442,.118,p.sea);
  const posts=f.trimOn(transom);
  for(const i of [-1,0,1])posts.box(i*1.073,3.322,.052,.074,.489,.137,warm);
  for(const s of sides)posts.box(0,3.349+s*.212,.051,3.477,.059,.157,warm);
  posts.box(0,3.602,-.022,3.681,.147,.366,p.dressed);
  posts.box(0,3.448,.121,.211,.091,.153,p.iron);
  posts.box(0,3.327,.095,.346,.151,.083,p.red);
}

function noticeboard(f:Frame){
  const alarm=f.box(1.743,3.735,.378,.186,.367,.117,p.coral);
  f.trimOn(alarm).box(1.746,3.732,.447,.122,.347,.04,p.red);
  const board=f.box(-2.282,2.432,.26,.891,.759,.093,p.nickel);
  const signs=f.trimOn(board);
  signs.box(-2.283,2.656,.326,.879,.354,.047,p.white);
  for(const s of sides){
    signs.box(-2.278+.231*s,2.257,.328,.408,.352,.051,p.paper);
    signs.box(-2.269+.231*s,2.233,.359,.302,.048,.019,s>0?p.coral:p.teal);
  }
  signs.box(-2.068,2.65,.365,.282,.112,.031,p.coral);
  signs.box(-2.279,1.907,.286,.381,.128,.081,tongue);
  const bell=f.box(-1.912,1.651,.324,.128,.329,.099,nickel);
  f.trimOn(bell).box(-1.916,1.65,.387,.086,.206,.025,p.iron);
}

export function campusFacade(f:Frame){
  const doorWall=f.box(0,4.071,0,4.072,1.052,.473,chalk);
  f.trimOn(doorWall).box(0,3.873,.186,4.273,.163,.377,p.limestone);
  foldingDoors(f.at(0,0,.023));
  noticeboard(f);
  stairs(f.at(0,0,2.416),3.926,.538,3,1.242,stone);
  f.box(0,.271,.446,3.945,.542,1.636,stone,{map:'losa'});
  stairs(f.at(0,0,-1.621,2),3.905,.545,3,1.253,stone);
  const fascia=f.box(0,4.268,.294,10.993,.31,1.247,p.slate);
  const gutter=f.trimOn(fascia);
  gutter.box(0,4.383,.312,11.021,.096,1.322,p.lead);
  gutter.box(0,4.456,.393,11.032,.061,1.494,ink);
  marquee(f.at(0,4.932,1.111),id,'COLEGIO SANTO TOMÁS',10.587,1.097,tongue);
  balloons(f.at(.152,0,1.286),19,4.221,3.972,.296);
  const panel=f.box(0,5.627,0,10.977,2.609,.482,chalk);
  const windowsill=f.trimOn(panel);
  windowsill.box(0,5.964,.237,10.989,1.799,.135,['lime','#b9bec5']);
  for(const i of [-1,0,1])windows(f.at(i*3.436,6.034,.382),1.348,1.487,false,i+1);
  nameplate(f);
  const cap=f.box(0,7.899,.097,11.336,.304,1.047,p.dressed);
  f.trimOn(cap).box(0,8.086,.092,11.552,.123,1.22,nickel);
  for(const s of sides){
    const wall=f.at(3.683*s,0,0);
    const bottom=wall.box(0,.786,0,3.901,1.647,.473,chalk);
    wall.trimOn(bottom).box(0,.479,.173,3.954,.956,.236,ink);
    wall.box(0,3.697,0,3.902,1.242,.468,chalk);
    for(const i of sides)wall.box(1.305*i,2.372,0,1.311,1.63,.461,chalk);
    windows(wall.at(0,2.361,.042),1.297,1.682,true,1);
    const planter=f.box(2.518*s,.768,1.211,1.133,1.536,2.014,stone,{map:'plaza'});
    const lining=f.trimOn(planter);
    lining.box(2.518*s,1.496,1.183,1.157,.143,2.079,p.dust);
    lining.box(2.518*s,1.561,1.171,1.044,.045,1.981,p.walnut);
    f.orb(2.546*s,1.724,1.278,1.015,.668,1.748,p.leaf,{foliage:'pot'});
    const vent=f.box(5.196*s,6.486,.443,.337,.278,.304,p.iron);
    const lamp=f.trimOn(vent);
    lamp.box(5.196*s,6.455,.608,.263,.146,.039,p.light);
    lamp.pole(5.196*s,5.827,.516,.361,.488,ink,{shape:'bell',rx:Q});
  }
  balloons(f.at(-2.549,0,2.289),6,1.266,1.552,.266);
  blade(f.at(-5.272,3.321,.241),id,'SANTO TOMÁS',1.246,1.135,tongue);
}

export function playYard(f:Frame){
  // The concrete court and the green felt of the table lie beyond the two
  // classrooms. An unobstructed central path runs through both pairs of doors.
  const blue:Paint=['stone','#5578a4'];
  f.pave(0,0,27.478,10.909,blue,.057).map='losa';
  for(const s of sides){
    f.pave(0,s*4.348,22.591,.063,p.ivory,.073);
    f.pave(11.282*s,0,.062,8.693,p.ivory,.073);
    f.pave(9.639*s,0,3.247,3.186,['stone','#3d608c'],.063).map='losa';
    f.pave(7.997*s,0,.062,3.202,p.ivory,.073);
    const goal=f.at(s*11.295,0,0,-s);
    const top=goal.box(0,2.029,0,3.089,.091,.089,p.ivory);
    const crown=goal.trimOn(top,'medium');
    for(const j of sides)goal.box(1.499*j,1.079,0,.079,1.919,.081,p.white);
    const cord=goal.box(0,1.074,-.581,2.916,1.948,.029,p.ivory,{shape:'pickets'});
    const net=goal.trimOn(cord,'medium');
    for(const j of sides){
      goal.pole(j*1.472,1.077,-.586,.043,1.99,p.zinc);
      crown.box(j*1.482,2.023,-.298,.047,.049,.635,p.white);
      crown.box(j*1.486,.154,-.302,.041,.046,.591,p.zinc);
      for(let i=0;i<6;i++)net.box(j*1.441,.367+i*.291,-.307,.014,.017,.552,p.linen);
    }
    for(let i=-5;i<=5;i++)net.box(i*.261,1.084,-.587,.016,1.966,.018,p.white);
    for(let j=0;j<7;j++)net.box(0,.197+j*.286,-.579,2.99,.022,.028,p.linen);
    const stand=f.box(8.617*s,.463,3.623,.879,.797,1.279,p.curb);
    const felt=f.box(8.617*s,.872,3.623,1.561,.122,2.632,tongue);
    const table=f.trimOn(felt);
    for(const i of sides)f.trimOn(stand,'near').box(8.617*s,.158,3.623+.461*i,1.311,.116,.13,p.iron);
    table.box(8.617*s,.997,3.623,1.593,.177,.042,p.paper);
    for(const j of sides)table.box(8.617*s+.74*j,.943,3.623,.027,.014,2.573,p.white);
  }
  f.pave(0,0,.063,8.69,p.ivory,.077);
  f.pole(0,.051,0,2.957,.079,p.ivory,{solid:false,shape:'disc'});
  f.pole(0,.057,0,2.812,.082,blue,{solid:false,shape:'disc'});
}
