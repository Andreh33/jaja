import { Frame, Q, p, sides, trim, type Paint } from './kit';
export function lamp(f:Frame){
  const pair='lantern-'+f.city.parts.length;
  const foot=f.pole(0,.465,0,.226,.92,p.iron);
  const base=f.trimOn(foot);
  for(const [w,y,h] of [[.539,.106,.114],[.421,.207,.106],[.329,.291,.082],[.274,.528,.471],[.308,.77,.073],[.345,.833,.084],[.234,.986,.299]]){
    base.pole(0,y,0,w,h,p.iron);
  }
  const shaft=f.pole(0,2.4,0,.119,3.291,p.ironBlue);
  const neck=f.trimOn(shaft);
  for(const [w,y,h] of [[.188,1.161,.108],[.168,1.262,.073],[.148,3.495,.056],[.16,3.747,.114],[.213,3.874,.153]]){
    neck.pole(0,y,0,w,h,p.iron);
  }
  neck.pole(0,3.719,0,.168,.044,p.bronze);
  const collar=f.pole(0,3.994,0,.424,.133,p.iron,{group:pair});
  const body=f.trimOn(collar);
  body.pole(0,4.352,0,.471,.626,p.mirror);
  for(const i of sides)for(const j of sides)body.box(i*.165,4.352,j*.165,.029,.662,.029,p.iron);
  body.pole(0,4.036,0,.561,.039,p.bronzeDark);
  f.orb(0,4.282,0,.227,.403,.227,p.light,{group:pair});
  const cap=f.box(0,4.687,0,.643,.46,.643,p.ironBlue,{shape:'dome',group:pair});
  const crest=f.trimOn(cap);
  crest.pole(0,4.657,0,.703,.087,p.iron);
  crest.pole(0,4.919,0,.136,.152,p.iron);
  crest.orb(0,5.041,0,.127,.144,.127,p.bronze);
}

export function bench(f:Frame){
  const seat=f.box(0,.466,0,2.27,.096,.597,p.walnut);
  const slats=f.trimOn(seat);
  for(let i=-2;i<=2;i++)slats.box(0,.536,.129*i,2.407,.077,.113,p.oak);
  const spine=f.box(0,.81,-.297,2.231,.447,.072,p.walnut,{rx:-.139});
  const back=f.trimOn(spine);
  for(let i=-1;i<=1;i++)back.box(0,.818+.149*i,-.24-.021*i,2.408,.077,.127,p.oak,{rx:Q-.139});
  for(const i of sides){
    const c=f.at(.895*i,0,0);
    const stand=c.box(0,.288,0,.101,.478,.176,p.iron);
    const foot=c.trimOn(stand);
    foot.box(0,.099,0,.171,.089,.568,p.iron);
    foot.box(0,.358,0,.119,.086,.546,p.iron);
    foot.box(0,.695,-.369,.08,.696,.074,p.iron,{rx:-.139});
    foot.box(0,.574,.201,.066,.379,.078,p.iron);
    foot.box(0,.759,-.044,.096,.074,.572,p.iron);
    for(const j of [-1,1])foot.pole(0,.582,.263*j,.042,.024,p.bronzeDark);
  }
}

export function orangeTree(f:Frame,fruit=true){
  const urn=f.pole(0,.39,0,1.08,.72,p.terracotta);
  const a=f.trimOn(urn);
  a.pole(0,.119,0,.94,.18,p.brickDark);
  for(const [y,w,h] of [[.28,1.119,.12],[.453,1.161,.23],[.625,1.227,.19],[.77,1.306,.092]]){
    a.pole(0,y,0,w,h,p.terracotta);
  }
  a.pole(0,.825,0,1.14,.026,p.walnut);
  const wood=f.pole(0,1.58,0,.193,1.72,p.timber,{rz:-.067});
  const tree=f.trimOn(wood);
  for(const s of sides){
    tree.pole(.255*s,2.23,-.074,.136,1.21,p.walnut,{rz:-.597*s});
    tree.pole(.505*s,2.64,.263,.083,.871,p.timber,{rx:.733});
    tree.pole(.554*s,2.463,-.302,.083,.792,p.timber,{rx:-.529,rz:-1.013*s});
  }
  const h=fruit?2.49:2.08;
  f.orb(0,2.965,0,2.82,h,2.78,p.leaf,{foliage:'orange'});
  if(fruit)for(let i=0;i<6;i++)f.orb(1.235*Math.sin(i),2.88+(i%3)*.291,1.23*Math.cos(i),.14,.14,.14,p.sun,trim);
}

export function cypress(f:Frame,h:number){
  f.pole(0,.87,0,.258,1.74,p.timber);
  f.orb(0,.562*h,0,1.893,.884*h,1.791,p.pine,{foliage:'cypress'});
}

export function umbrella(f:Frame,paint:Paint=p.redAwning){
  f.pole(0,1.31,0,.067,2.622,p.oak);
  const shade=f.box(0,2.691,0,3.51,.833,3.51,paint,{shape:'cone'});
  const seams=f.trimOn(shade);
  seams.pole(0,2.241,0,3.504,.133,paint);
  seams.pole(0,2.181,0,3.51,.024,p.linen);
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
    chair.box(0,.919,-.184,.432,.145,.072,p.oak);
    for(const s of sides)chair.pole(s*.168,.706,-.173,.038,.432,p.iron);
    const cup=rim.at(i*.289,0,i*.104);
    cup.pole(0,.898,0,.189,.026,p.ivory);
    cup.pole(0,.954,0,.096,.119,p.white);
    cup.pole(0,1.015,0,.087,.013,p.walnut);
  }
}

export function planter(f:Frame,w:number,paint:Paint=p.teal){
  f.box(0,.38,0,w,.76,1.34,paint);
  f.box(0,1.14,0,w-.18,.89,1.1,p.weed,{foliage:'bush'});
}

export function quay(f:Frame){
  for(const z of [39,55.32])for(const s of sides)for(const x of [3.7,12.6,27.2,44,57.5]){
    const at=f.at(s*x,0,z);
    at.pole(0,.39,0,.48,.78,p.iron);
    at.pole(0,.79,0,.68,.15,p.sun);
  }
  for (const z of [30.4,57.3])for(const s of sides){
    lamp(f.at(s*6.5,0,z));
    f.box(9.6*s,.52,z,4.3,1.04,1.2,p.sand);
    f.box(9.6*s,1.07,z,4.44,.14,1.26,p.teal);
    for(const i of sides)f.pole(9.6*s+i*1.77,.68,z,.45,1.36,p.salt);
  }
}
