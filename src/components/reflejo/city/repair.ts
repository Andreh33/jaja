import type {Part} from './types';
import {Frame,Q,p,sides,type Paint} from './kit';
import {drainage, fissure, seasonal, wetjoint} from './weathering';

const binder:Paint=['stone','#b2a488'];
const mortar:Paint=['stone','#897963'];
const copper:Paint=['steel','#896042'];
const zinc:Paint=['steel','#75766d'];
const bronze:Paint=['gold','#8a633c'];
const rust:Paint=['stone','#946046'];
const salt:Paint=['stone','#c6bdab'];
const dirt:Paint=['stone','#746c5d'];
const lichen:Paint=['stone','#7c8060'];
const iron:Paint=['steel','#373c3b'];

export function scar(c:Frame,w:number,h:number,paint:Paint=rust){
  c.box(0,0,.0036,w,h,.0051,paint,{shape:'mortarLoss',map:'losa',detail:'near'});
}

function rose(c:Frame,d:number,depth:number,paint:Paint){
  c.box(0,0,.48*depth,d,d,depth,paint,{shape:'brassRose',map:'bronce'});
  c.pole(0,0,depth,.197*d,.622*depth,p.bronzeDark,{rx:Q});
  c.pole(0,0,1.31*depth,.162*d,.161*depth,p.brass,{rx:Q});
}

export function oxidation(f:Frame,x:number,y:number,z:number,w:number,h:number,paint:Paint=rust){
  f.box(x,y-h*.5,z+.004,w,h,.006,paint,{shape:'dripTrail',map:'losa',detail:'near'});
}

export function patched(f:Frame,w:number,h:number,index:number){
  const n=Math.max(1,Math.round(w/2.698));
  for(let i=0;i<n;i++){
    const c=f.at((i+.5-n*.5)*w/n,h*.5,0);
    c.box(0,0,.002,w/n-.013,h,.046,index%2?p.paving:p.dust,{shape:'courseFront',map:'losa'});
    if((i+index)%2===1){
      c.box(-w/n*.337,h*.308,.023,w/n*.17,h*.513,.005,dirt,{shape:'dripTrail',map:'losa'});
    }
    if(i===n-1)c.box(.099,-h*.372,.028,w/n*.433,h*.226,.006,salt,{shape:'saltBloom',map:'losa'});
    if(i%2!==index%2)scar(c.at(-.287,h*.121,.026),.313,.113,binder);
  }
}

/** Rebated iron angles protect both faces of exposed stone. Place the origin
 * on the front right arris and the flat of the stone on the local -X side. */
export function angleGuard(f:Frame,base:number,h:number,paint:Paint=iron){
  const c=f.at(0,base,0);
  c.box(-.127,h*.5,-.076,.308,h,.217,paint,{shape:'ironQuoin'});
  for(const height of [.121,.568,.852]){
    const y=h*height;
    c.pole(-.177,y,.017,.041,.016,p.bronzeDark,{rx:Q});
    c.pole(-.177,y,.029,.026,.014,p.zinc,{rx:Q});
    c.pole(.015,y,-.101,.039,.026,p.bronzeDark,{rz:Q});
  }
  c.box(-.113,h*.406,.021,.185,h*.091,.0043,copper,{shape:'oldPaint',map:'losa'});
  c.box(.018,h*.694,-.081,.095,h*.053,.0033,zinc,{shape:'oldPaint',map:'losa',ry:Q});
  oxidation(c,-.177,h*.805,.019,.067,.117,copper);
  c.box(-.132,h-.032,.029,.243,.012,.007,bronze);
}

function castSkirt(f:Frame,paint:Paint){
  const heel=f.box(0,.326,.113,.443,.431,.309,paint,{shape:'heel'});
  const close=f.trimOn(heel,'near');
  close.box(0,.111,.144,.497,.07,.372,p.curb,{shape:'weatheredPaver',map:'losa'});
  close.box(0,.181,.227,.303,.028,.045,p.bronzeDark,{shape:'seat'});
  for(const s of sides)close.pole(.166*s,.127,.283,.031,.061,p.bronze);
  rose(close.at(0,.249,.253),.094,.031,p.bronze);
  close.box(0,.535,.129,.229,.047,.234,bronze,{shape:'seat'});
  close.pole(0,.482,.149,.153,.127,paint,{shape:'turning'});
  close.box(-.036,.197,.283,.092,.089,.009,copper,{shape:'oldPaint',rx:-.173});
}

export function stonePier(f:Frame,base:Part,s:number,inside:boolean){
  const c=f.trimOn(base,'near');
  const foot=inside?.107:.063;
  c.box(0,.169,.689,1.115,.133,.107,p.stone,{map:'losa',shape:'sett'});
  c.box(0,.622,.662,1.071,.558,.094,p.paving,{map:'losa',shape:'ragstone'});
  c.box(0,.929,.651,1.129,.065,.19,p.dust,{map:'losa',shape:'sett'});
  for(const side of sides){
    const t=c.at(side*.456,0,.019,side);
    t.box(0,.615,0,1.209,.713,.082,p.curb,{shape:'ragstone',map:'losa'});
    t.box(0,.154,-.01,1.22,.209,.179,p.paving,{shape:'sett',map:'losa'});
    scar(t.at(.109,.309,.043),.219,.143,mortar);
  }
  if(!inside||s===1){
    castSkirt(f.at(0,0,.705),p.ironBlue);
    for(const dir of sides)oxidation(c,dir*.157,.965,.711,.189,.254,dir>s?rust:dirt);
  }
  if(!inside){
    const outer=s>0?c.at(.525,0,.713):c.at(-.531,0,.711,-1);
    angleGuard(outer,.217,.694,p.bronzeDark);
  }
  scar(c.at(.32*s,.37,.711),.124,.197,mortar);
  rose(c.at(0,.789,.71),.127,.041,zinc);
  c.box(0,.276,.756,.866,.106,.007,binder,{shape:'saltBloom',map:'losa'});
  c.box(-.336*s,.517,.717,.162,.399,.007,p.stone,{shape:'fissure',rx:Q});
  wetjoint(c,.339*s,foot+.011,.823);
}

export function revealGuard(f:Frame,base:Part,s:number){
  const c=f.trimOn(base,'near');
  const side=c.at(-.184*s,0,0,-s);
  side.box(0,.616,0,1.084,.751,.049,p.limestone,{shape:'ragstone',map:'losa'});
  side.box(0,1.577,0,1.084,.822,.052,p.cornice,{shape:'ragstone',map:'losa'});
  side.box(0,2.503,0,1.084,.887,.052,p.limestone,{shape:'ragstone',map:'losa'});
  side.box(0,2.037,.005,1.12,.064,.071,p.dust,{shape:'sett',map:'losa'});
  const edge=s<0?c.at(.204,0,.687):c.at(-.208,0,.687,-1);
  angleGuard(edge,.193,.831,iron);
  scar(side.at(.115,.311,.026),.122,.087);
  side.box(.057*s,.308,.03,.619,.121,.005,salt,{shape:'saltBloom',map:'losa'});
  oxidation(side,.351*s,1.979,.029,.172,.177,dirt);
  rose(side.at(0,1.56,.024),.209,.046,bronze);
  side.box(.294*s,2.65,.029,.131,.446,.007,p.curb,{shape:'fissure',rx:Q});
}

export function dressing(f:Frame,base:Part,index:number){
  const c=f.trimOn(base,'near');
  patched(c.at(0,.093,.449),2.564,.374,index);
  c.box(0,.51,.451,2.56,.062,.047,p.paving,{shape:'sett',map:'losa'});
  const w=index===1?.36:.243;
  if(index!==2)oxidation(c,.717*(index===1?1:-1),.931,.347,w,.212,rust);
  if(index===1){
    c.box(-.686,.177,.48,.831,.081,.008,salt,{shape:'saltBloom',map:'cal'});
  }else if(index===0){
    c.box(.1,.803,.351,.173,.244,.004,p.brickDark,{shape:'fissure',rx:Q});
  }
  const sill=c.at(0,.819,.352);
  for(const x of [-.899,.899]){
    sill.box(x,.146,.069,.13,.166,.236,p.bronzeDark,{shape:'gusset',ry:x>0?Q:-Q,rx:0,rz:Math.PI});
    sill.pole(x,.064,.047,.034,.077,p.bronze,{rx:Q});
  }
}

function clamp(c:Frame,height:number,w:number,radius:number,paint:Paint){
  c.pole(0,height,0,radius,.038,paint);
  c.pole(0,height-.032,0,radius-.019,.028,paint);
  c.box(0,height,-.139,w,.111,.051,paint,{shape:'seat'});
  for(const side of sides){
    c.box(side*radius*.63,height,-.011,.074,.061,.084,paint);
    c.pole(side*radius*.68,height,.031,.032,.027,bronze,{rx:Q});
    c.pole((w*.5-.041)*side,height,-.104,.042,.044,p.nickel,{rx:Q});
  }
}

export function shoe(f:Frame,host:Part,offset:number,s:number,paint:Paint=p.ironBlue){
  const c=f.trimOn(host,'near').at(0,0,offset);
  c.box(0,.274,.05,.158,.361,.247,paint,{shape:'bentPipe'});
  c.pole(0,.769,0,.149,.761,paint);
  c.pole(0,.461,0,.171,.061,p.bronzeDark);
  c.pole(0,1.104,0,.188,.14,paint,{shape:'ferrule'});
  c.box(0,.792,.064,.059,.438,.033,p.bronzeDark,{shape:'seat'});
  c.pole(0,.82,.078,.042,.057,p.brass,{rx:Q});
  for(const y of [.523,1.033])clamp(c,y,.265,.182,paint);
  const grate=c.at(0,0,.334);
  drainage(grate,.094,.293,.471);
  seasonal(grate,s*.379,.094,.36,.514);
  const notch=c.at(s*.226,.116,.213);
  notch.box(0,0,.153,.127,.007,.229,lichen,{shape:'fissure',ry:s*.922});
  wetjoint(c,-.145*s,.089,.144);
  fissure(c,-.443*s,.098,.456,-.517*s,.537,dirt);
}

export function downpipe(f:Frame,height:number,s:number){
  f.box(0,1.083,-.028,.149,.106,.412,p.bronzeDark);
  const down=f.pole(0,height*.5+.246,.167,.12,height-.492,copper);
  const coat=f.trimOn(down,'medium');
  const straps=f.trimOn(down,'near');
  shoe(f,down,.167,s);
  const pipe=coat.at(0,0,.167);
  const barrel=straps.at(0,0,.167);
  pipe.pole(0,height-.069,0,.186,.176,p.bronzeDark);
  pipe.pole(0,height+.113,.012,.336,.239,p.verdigris,{shape:'stoneUrn'});
  pipe.pole(0,height+.206,0,.354,.058,p.verdigris,{shape:'ferrule'});
  pipe.box(0,height+.209,-.19,.137,.063,.331,p.verdigris,{rx:.113});
  pipe.box(0,height+.18,-.176,.196,.035,.376,p.ironBlue,{rx:.113});
  for(let k=1;k<5;k++){
    const y=1.168+(height-1.228)*k/4;
    pipe.pole(0,y-.197,0,.143,.163,iron);
    pipe.pole(0,y-.123,0,.152,.04,p.patina);
    clamp(barrel,y-.301,.303,.169,p.verdigris);
    if(k%2===1)oxidation(straps,.082*s,y-.372,.004,.117,.459,copper);
  }
  oxidation(straps,.127*s,1.079,0,.118,.377,rust);
  straps.box(.083*s,.311,.001,.346,.123,.007,dirt,{shape:'saltBloom',map:'losa'});
}

export function rainHopper(f:Frame,length:number){
  const gutter=f.pole(0,0,0,.171,length,p.verdigris,{rz:Q});
  const pipe=f.trimOn(gutter,'near');
  const count=Math.floor(length/.849);
  for(let i=0;i<count;i++){
    const x=(i+.5-count*.5)*length/count;
    pipe.pole(x,0,0,.193,.042,p.bronzeDark,{rz:Q});
    pipe.box(x,-.067,-.084,.061,.092,.155,p.ironBlue,{rx:.233});
  }
  for(const side of sides){
    const x=(length*.5-.014)*side;
    pipe.pole(x,0,0,.188,.038,zinc,{rz:Q});
    pipe.pole(x+.019*side,0,0,.103,.036,bronze,{rz:Q});
  }
}

/** A small cast service door with a ceramic number tile and two locks.
 * These are flush with the plaster. Only heavy cases have independent collision. */
export function utility(f:Frame,x:number,y:number,z:number,metal:boolean){
  const c=f.at(x,y,z);
  const joinery=metal?zinc:p.patina;
  c.box(0,0,.026,.356,.477,.076,p.slate,{shape:'seat'});
  c.box(0,0,.061,.332,.447,.041,joinery,{shape:'seat'});
  c.box(0,.154,.087,.134,.045,.009,p.ivory,{shape:'seat'});
  c.box(0,-.139,.091,.229,.077,.022,p.ironBlue);
  c.box(0,-.14,.097,.209,.061,.022,iron,{shape:'louver'});
  for(const s of sides){
    c.box(-.157,.101*s,.078,.031,.083,.036,p.bronzeDark,{shape:'seat'});
    c.pole(.113,s*.094,.091,.031,.032,p.nickel,{rx:Q});
  }
  c.box(.131,.058,.099,.009,.052,.016,p.ironBlue);
  c.box(-.056,.073,.085,.131,.042,.006,p.dust,{shape:'oldPaint'});
  oxidation(c,-.077,-.201,.003,.121,.133,metal?dirt:lichen);
}

export function storeEdge(f:Frame,s:number,outer:boolean,modern:boolean,classic:boolean,body:Part){
  const near=f.trimOn(body,'near');
  const w=.562;
  const z=modern?.611:.485;
  const side=outer?s:-s;
  if(!modern){
    near.box(0,.357,z,w,.491,.049,p.paving,{shape:'ragstone',map:'losa'});
    near.box(0,.147,z+.01,w+.064,.083,.083,p.curb,{shape:'sett',map:'losa'});
    near.box(0,.617,z+.01,w+.019,.057,.071,p.limestone,{shape:'sett',map:'losa'});
  }else{
    for(const dir of sides)near.box(dir*.216,.38,z,.014,.581,.021,p.ironBlue);
    near.box(0,.699,z,.507,.035,.019,zinc);
  }
  if(outer||modern){
    const mount=side<0?-1:0;
    const edge=near.at(side*(modern?.278:.285),.156,z+(modern?.003:.027),mount);
    angleGuard(edge,0,modern?.51:.433,modern?p.lead:classic?p.bronzeDark:p.verdigris);
  }
  if(classic){
    rose(near.at(0,.391,z+.028),.161,.031,p.bronze);
  }else{
    scar(near.at(.079*s,.208,z+(modern?.001:.027)),.112,.044,modern?p.ash:mortar);
    if(outer&&s>0)utility(near,-.038,.469,z+(modern?.009:.042),modern);
  }
  if(!outer||s<0)near.box(-.096*s,.172,z+.042,.23,.062,.007,salt,{shape:'saltBloom'});
}

export function workshopStone(f:Frame,base:Part,support:Part,index:number,side:number){
  const c=f.trimOn(base,'near');
  const foot=f.trimOn(support,'near').at(-1.754,0,0);
  patched(c.at(0,.079,.376),3.486,.571,index);
  c.box(0,.702,.355,3.54,.103,.124,p.paving,{shape:'sett',map:'losa'});
  foot.box(0,.508,.546,.435,.813,.078,p.dust,{shape:'ragstone',map:'losa'});
  angleGuard(foot.at(.21,.141,.581),0,.831,p.bronzeDark);
  if(index%2===0){
    c.box(-1.166,1.067,.334,.27,.546,.006,p.brickDark,{shape:'fissure',rx:Q});
    oxidation(c,.492,2.428,.333,.279,.264,rust);
    wetjoint(c,.171,.082,.513);
  }
  if(index===1&&side===1)utility(c,-.294,1.333,.332,false);
  if(index===2)scar(c.at(-.341,.907,.338),.194,.153,p.brickDark);
  if(side===1){
    const x=(index%2?1:-1)*.719;
    c.box(x,.217,.429,.559,.217,.036,p.ironBlue);
    c.box(x,.216,.448,.516,.187,.041,p.lead,{shape:'louver'});
    c.box(x,.217,.468,.043,.19,.012,p.verdigris);
    for(const s of sides)c.box(x+.204*s,.211,.463,.029,.181,.019,iron);
    oxidation(c,x-.113,.122,.427,.167,.041,dirt);
    if(index===2||index===0)seasonal(c,.663,.083,.644,.447);
  }
}
