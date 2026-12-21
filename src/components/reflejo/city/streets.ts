import { seasonal, wetjoint } from './weathering';
import { harbourWall, hawser } from './embankment';
import { Frame, Q, p, sides, trim, type Paint } from './kit';
export function lamp(f:Frame){
  const pair='lantern-'+f.city.parts.length;
  const foot=f.pole(0,.587,0,.511,1.129,p.iron,{shape:'footing'});
  const base=f.trimOn(foot,'near');
  base.pole(0,.127,0,.532,.114,p.dark,{shape:'disc'});
  base.pole(0,.276,0,.322,.036,p.bronzeDark);
  for(let i=0;i<6;i++){
    const a=Q*2*i/3,s=Math.sin(a),c=Math.cos(a);
    base.pole(.218*s,.187,.218*c,.038,.057,p.nickel);
    base.box(.137*s,.552,.137*c,.025,.59,.019,p.ironBlue,{ry:a});
  }
  base.box(0,.624,.126,.118,.217,.024,p.bronzeDark,{shape:'pod',rx:-.167});
  base.pole(0,.67,.144,.021,.027,p.nickel,{rx:Q});
  const shaft=f.pole(0,2.4,0,.119,3.291,p.ironBlue);
  const neck=f.trimOn(shaft,'medium');
  neck.pole(0,1.478,0,.133,.963,p.iron,{shape:'fluteNeck'});
  neck.pole(0,3.727,0,.244,.589,p.iron,{shape:'casting'});
  neck.pole(0,3.719,0,.168,.044,p.bronze);
  const collar=f.pole(0,3.994,0,.319,.121,p.iron,{group:pair});
  const body=f.trimOn(collar,'medium');
  body.pole(0,4.352,0,.526,.634,p.mirror,{shape:'glassHouse'});
  for(let i=0;i<6;i++){
    const a=Q*2*i/3;
    body.box(Math.sin(a)*.231,4.339,Math.cos(a)*.231,.025,.652,.022,p.iron,{ry:a,rz:-.126});
  }
  body.pole(0,4.036,0,.421,.043,p.bronzeDark);
  f.orb(0,4.283,0,.201,.291,.201,p.light,{group:pair});
  body.pole(0,4.506,0,.093,.233,p.bronzeDark);
  body.pole(0,4.399,0,.112,.091,p.gold);
  const cap=f.box(0,4.815,0,.679,.37,.679,p.ironBlue,{shape:'cloche',group:pair});
  const crest=f.trimOn(cap,'medium');
  crest.pole(0,4.647,0,.683,.064,p.iron);
  crest.pole(0,5.041,0,.153,.211,p.bronzeDark,{shape:'turning'});
}

export function bench(f:Frame){
  const timber:Paint=['wood','#946039'];
  const w=2.341;
  // The seat planks each break at the end frames. Their layer of wrought
  // ironwork consists of circular profiles, attached to a single collision leg.
  const seat=f.box(0,.424,0,w,.063,.149,timber,{shape:'backSlat'});
  const slats=f.trimOn(seat,'medium');
  for(const i of [-2,-1,1,2]){
    const z=.128*i,y=.425+.0053*i*i;
    slats.box(0,y,z,w,.071,.121,i===1?p.oak:timber,{shape:'backSlat',rx:-.063*i});
  }
  const spine=f.box(0,.771,-.312,w,.066,.136,timber,{rx:Q-.188,shape:'backSlat'});
  const back=f.trimOn(spine,'medium');
  for(const i of [-1,1])back.box(0,.771+.137*i,-.313-.026*i,w,.067,.129,timber,{rx:Q-.188,shape:'backSlat'});
  for(const i of sides){
    const c=f.at(.92*i,0,0);
    const stand=c.box(0,.52,-.031,.127,.931,.688,p.iron,{shape:'castEnd'});
    const foot=c.trimOn(stand,'near');
    for(const j of sides){
      foot.box(0,.116,.258*j-.013,.132,.093,.216,p.iron,{shape:'pod'});
      for(const s of sides)foot.pole(0,.152,.257*j-.019+.064*s,.031,.04,p.nickel);
    }
    for(let k=-2;k<=2;k++)foot.pole(0,.46+.0054*k*k,.128*k,.022,.021,p.bronzeDark);
    for(let k=-1;k<=1;k++)foot.pole(0,.771+.137*k,-.277-.026*k,.023,.024,p.bronzeDark,{rx:Q-.188});
  }
}

export function orangeTree(f:Frame,fruit=true){
  const clay:Paint=['brick','#ac6949'];
  const urn=f.pole(0,.453,0,1.341,.797,clay,{shape:'clayPot',map:'losa'});
  const a=f.trimOn(urn,'near');
  a.pole(0,.746,0,1.107,.018,p.walnut,{shape:'disc',map:'corcho'});
  a.pole(0,.712,0,1.242,.023,p.rust,{shape:'disc',map:'losa'});
  a.pole(0,.173,0,1.004,.041,p.brickDark,{shape:'disc',map:'losa'});
  for(let i=0;i<3;i++){
    const theta=i*2.094+.273;
    a.box(Math.sin(theta)*.614,.63,Math.cos(theta)*.614,.226,.167,.159,clay,{shape:'seat',map:'losa',ry:theta});
  }
  const wood=f.pole(0,1.58,0,.193,1.72,p.timber,{rz:-.067});
  const tree=f.trimOn(wood);
  for(const s of sides){
    tree.pole(.255*s,2.23,-.074,.136,1.21,p.walnut,{rz:-.597*s});
    tree.pole(.505*s,2.64,.263,.083,.871,p.timber,{rx:.733});
    tree.pole(.554*s,2.463,-.302,.083,.792,p.timber,{rx:-.529,rz:-1.013*s});
  }
  const h=fruit?2.49:2.08;
  const canopy=f.orb(0,2.965,0,2.82,h,2.78,p.leaf,{foliage:'orange'});
  const oranges=f.trimOn(canopy,'near');
  if(fruit)for(let i=0;i<6;i++)oranges.orb(1.235*Math.sin(i),2.88+(i%3)*.291,1.23*Math.cos(i),.14,.14,.14,p.sun,trim);
}

export function cypress(f:Frame,h:number){
  const tree=f.pole(0,.87,0,.258,1.74,p.timber,{map:'corteza'});
  const grate=f.trimOn(tree,'near');
  grate.pole(0,.047,0,1.176,.092,p.stone,{map:'losa',shape:'disc'});
  grate.pole(0,.082,0,1.083,.043,p.iron,{shape:'castCover'});
  grate.pole(0,.111,0,.482,.017,p.walnut,{map:'corcho'});
  seasonal(grate,.35,.098,-.137,.529);
  wetjoint(grate,-.111,.108,.13);
  f.orb(0,.562*h,0,1.893,.884*h,1.791,p.pine,{foliage:'cypress'});
}

export function umbrella(f:Frame,paint:Paint=p.redAwning){
  f.pole(0,1.31,0,.067,2.622,p.oak);
  const shade=f.box(0,2.691,0,3.51,.876,3.51,paint,{shape:'fanShade'});
  const seams=f.trimOn(shade);
  seams.pole(0,2.409,0,3.247,.037,paint);
  for(let i=0;i<8;i++){
    const a=Q*.5*i;
    const c=Math.cos(a),s=Math.sin(a);
    // Each seam follows a radial rib. The canopy is rotationally symmetric.
    const rib=seams.pole(s*.859,2.692,c*.859,.022,1.946,p.linen);
    rib.rx=Math.atan2(Math.cos(a+f.yaw)*.884,-.434);
    rib.ry=0;
    rib.rz=-Math.asin(.884*Math.sin(a+f.yaw));
  }
  f.pole(0,2.928,0,.112,.489,p.bronzeDark);
  const table=f.pole(0,.832,0,1.172,.092,p.limestone);
  const rim=f.trimOn(table);
  rim.pole(0,.764,0,1.185,.063,p.iron);
  rim.pole(0,.429,0,.162,.703,p.iron);
  rim.pole(0,.095,0,.684,.111,p.iron);
  for(const i of sides){
    const t=f.at(1.063*i,0,0,-i);
    t.pole(0,.279,0,.063,.511,p.iron);
    const seat=t.pole(0,.532,0,.486,.057,p.walnut);
    const chair=t.trimOn(seat);
    chair.pole(0,.583,0,.498,.054,p.oak);
    chair.pole(0,.106,0,.363,.091,p.iron);
    chair.box(0,.724,-.193,.472,.512,.132,p.iron,{shape:'bentwood'});
    chair.box(0,.918,-.229,.363,.087,.036,p.timber);

    const cup=rim.at(i*.289,0,i*.104);
    cup.pole(0,.898,0,.189,.026,p.ivory);
    cup.pole(0,.954,0,.096,.119,p.white);
    cup.pole(0,1.015,0,.087,.013,p.walnut);
  }
}

export function planter(f:Frame,w:number,paint:Paint=p.teal){
  const urn=f.box(0,.38,0,w,.76,1.34,paint,{shape:'stoneUrn',map:'losa'});
  const rim=f.trimOn(urn,'near');
  rim.box(0,.696,0,w*.81,.981e-1,1.063,p.walnut,{shape:'disc',map:'corcho'});
  f.box(0,1.14,0,w-.18,.89,1.1,p.weed,{foliage:'bush'});
}

export function quay(f:Frame){
  harbourWall(f);
  let variant=0;
  for(const z of [39,55.32])for(const s of sides)for(const x of [3.7,12.6,27.2,44,57.5]){
    const at=f.at(s*x,0,z);
    const cap=at.pole(0,.487,0,.88,.848,['steel','#434541'],{shape:'wale',map:'acero'});
    const edge=at.trimOn(cap,'near');
    hawser(edge,variant++,z<47.2?1:-1);
    edge.pole(0,.896,0,.64,.04,['steel','#6e695e'],{shape:'disc',map:'acero'});
    for(let j=0;j<6;j++)edge.pole(.378*Math.sin(j*Q*2/3),.172,.378*Math.cos(j*Q*2/3),.068,.089,p.zinc);
  }
  for (const z of [30.4,57.3])for(const s of sides){
    lamp(f.at(s*6.5,0,z));
    f.box(9.6*s,.52,z,4.3,1.04,1.2,p.sand);
    f.box(9.6*s,1.07,z,4.44,.14,1.26,p.teal);
    for(const i of sides)f.pole(9.6*s+i*1.77,.68,z,.45,1.36,p.salt);
  }
}
