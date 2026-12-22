import { roadStripe } from '../../road-wear';
import { yards } from './backlots';
import { Frame, Q, p, sides, ground, type Paint } from '../kit';
import { drainage, seasonal, wetjoint, radius, utilityCover } from '../weathering';
import { cypress } from '../streets';
import { palm } from '../boulevard';
import { fountain } from '../courts';

const white:Paint=['stone','#d4cbb4'];
const soot:Paint=['slate','#414346'];
const bronze:Paint=['steel','#746550'];
const night:Paint=['steel','#2e3534'];
const granite:Paint=['stone','#a6a296'];
const grey:Paint=['stone','#888482'];
const creme:Paint=['stone','#c6bdab'];
const black:Paint=['steel','#282c2e'];
const main=7.7;
const eastWidth=7;
const height=.084;
const rings=[-31,12,35,62,87] as const;
const runs=[[-65,7.8],[-25,6.6],[25,6.6],[66.65,5.58]] as const;

export function avenueLight(f:Frame,h=6.028,broad=false){
  const plinth=f.pole(0,.63,0,.393,1.19,night,{shape:'footing'});
  const foot=f.trimOn(plinth,'near');
  foot.pole(0,.191,0,.462,.093,bronze);
  foot.pole(0,.299,0,.212,.031,bronze);
  const post=f.pole(0,h*.5+.417,0,.134,h-.869,black);
  const lamp=f.trimOn(post,'medium');
  for(const z of broad?[-1,1]:[1]){
    f.box(0,h-.257,.728*z,.086,.099,1.541,night,{rx:-.29*z,shape:'ashlar'});
    lamp.box(0,h-.415,.581*z,.061,.071,1.297,bronze,{rx:-.532*z});
    lamp.box(0,h-.066,1.368*z,.503,.171,.899,black,{shape:'seat'});
    lamp.box(0,h-.084,1.368*z,.571,.116,.918,night,{shape:'ashlar'});
    f.box(0,h-.158,1.348*z,.457,.053,.784,p.light,{shape:'ashlar'});
  }
  lamp.pole(0,h-.102,0,.205,.645,night,{shape:'casting'});
  lamp.pole(0,h-.284,0,.211,.045,bronze);
}

function verge(f:Frame,s:number,d:number,lo:boolean,hi:boolean,walk:number){
  const dx=1.073;
  const length=d-(lo?dx:0)-(hi?dx:0);
  if(length<=0)return;
  const edge=f.at(0,0,((lo?1:0)-(hi?1:0))*dx*.5);
  edge.pave(.143*s,0,.286,length,granite,.126).map='losa';
  if(walk>.1)edge.pave((.257+walk*.5)*s,0,walk,length,granite,.109).map='plaza';
  edge.pave(-.112*s,0,.219,length,grey,.088).map='granito';
  roadStripe(edge.pave(-.407*s,0,.083,length,white,.091)).map='losa';
  const n=Math.max(1,Math.ceil(length/8.1)),step=length/n;
  for(let i=0;i<n;i++) {
    const z=(i+.5-n*.5)*step;
    edge.box(.133*s,.079,z,.284,.118,step,creme,{map:'losa',shape:'kerb',detail:'near',ry:i%2?Math.PI:0});
  }
  if(length>13){
    drainage(edge.at(-.126*s,0,.221*d*s),.096,.239,.61);
    if(walk>.62)seasonal(edge,s*.723,.122,.182*d*s,.672);
    wetjoint(edge,-s*.705,.089,-d*.325*s);
  }
}

// Local +Z follows the road. Junctions cut both sidewalks, including the
// lightly raised curb mesh, so entering from a side street never clips one.
function lane(f:Frame,a:number,b:number,w:number,options:{start?:boolean;end?:boolean;walk?:number;dashes?:boolean}={}){
  const d=b-a;
  if(d<.087)return;
  const m=f.at(0,0,(a+b)*.5);
  const base=m.pave(0,0,w,d,soot,height);
  base.map='calzada';
  const t=m.trimOn(base,'medium');
  for(const s of sides)verge(t.at(s*w*.5,0,0),s,d,options.start!==false,options.end!==false,options.walk??1.578);
  if(d<3.51||options.dashes===false)return;
  const n=Math.max(1,Math.floor(d/5.642)),step=d/n;
  for(let i=0;i<n;i++)t.box(0,height+.006,(i+.5-n*.5)*step,.113,.005,step*.394,white,
    {shape:'wornPaint',map:'losa',ry:i%2?Math.PI:0});
  if(d>22)utilityCover(t.at(.827,0,-.116*d),.091,.337);
}

function crossing(f:Frame,w:number,signal=false){
  const line=f.box(0,height+.009,0,.434,.007,2.351,white,{...ground,map:'losa',shape:'wornPaint'});
  const m=f.trimOn(line,'medium');
  for(const s of sides){
    for(let i=1;i<=4;i++)m.box(i*.736*s,height+.011,0,.437,.006,2.367,white,{map:'losa',shape:'wornPaint',ry:i%2?Math.PI:0});
    m.pave((w*.5+.609)*s,0,.779,2.517,p.dust,.127).map='granito';
    m.box((w*.5+.572)*s,.134,0,.429,.017,2.472,p.terracotta,{shape:'tactile',map:'losa'});
    if(signal)roadStripe(m.pave(.248*w*s,-1.764*s,w*.332,.187,white,.096)).map='losa';
  }
}

function junction(f:Frame,w:number,d:number){
  f.pave(0,0,w+.011,d+.007,p.asphalt,height+.001).map='calzada';
  radius(f,w,d);
}

function island(f:Frame,big:boolean,globe:boolean){
  const radius=big?10.792:7.96;
  const inner=big?3.649:2.182;
  const deck=f.pole(0,.059,0,radius*2,.056,p.asphalt,{...ground,shape:'disc',map:'calzada'});
  const road=f.trimOn(deck,'medium');
  const n=32;
  for(let i=0;i<n;i++){
    const a=4*Q*i/n;
    const c=Math.cos(a),s=Math.sin(a);
    const mid=(radius+inner)*.5;
    const half=2*mid*Math.tan(2*Q/n);
    if(i%2===0)road.box(mid*s,.094,mid*c,half*.911,.008,.102,white,{ry:a,map:'losa',shape:'wornPaint'});
    const r=inner+.248;
    roadStripe(road.box(r*s,.094,r*c,2*r*Math.tan(2*Q/n),.009,.122,white,{ry:a,map:'losa'}));
  }
  const plinth=f.pole(0,.152,0,2*inner,.187,granite,{shape:'disc',map:'losa'});
  const trim=f.trimOn(plinth,'medium');
  trim.pole(0,.251,0,2*inner-.284,.044,grey,{shape:'disc',map:'adoquin'});
  trim.pole(0,.288,0,2*inner-.621,.064,p.dust,{shape:'disc',map:'losa'});
  if(globe){
    const base=f.at(0,.278,0);
    const stand=base.pole(0,1.387,0,2.461,2.747,creme,{map:'granito',shape:'turning'});
    const apron=base.trimOn(stand,'medium');
    apron.pole(0,.161,0,3.624,.311,p.slate,{shape:'disc',map:'losa'});
    apron.pole(0,.377,0,3.193,.218,white,{shape:'disc',map:'losa'});
    const bracket=base.pole(0,2.629,0,1.521,.657,p.bronzeDark,{shape:'casting'});
    base.trimOn(bracket).pole(0,2.886,0,1.332,.211,p.bronze);
    const rod=base.pole(0,4.691,0,.143,4.097,p.bronzeDark,{rz:.265});
    base.trimOn(rod).orb(-.551,6.762,0,.351,.353,.349,p.brass);
    const planet=base.orb(0,4.687,0,2.751,2.725,2.751,['tile','#34706a'],{map:'azulejo'});
    const sphere=base.trimOn(planet,'medium');
    for(let i=0;i<5;i++){
      const lat=(i-2)*.503;
      sphere.pole(0,4.687+lat,0,Math.sqrt(1.381**2-lat**2)*2,.053,p.brass,{shape:'disc'});
    }
    const group='esfera-'+Math.round(f.x);
    for(let i=0;i<4;i++){
      const hoop=base.box(0,4.687,0,3.62+i*.15,3.62+i*.15,.127,i%2?p.brass:p.patina,
        {shape:'meridian',ry:Q*i*.486,rz:i*.113,group});
      base.animate(hoop,0,4.687,0,'y',.412);
    }
    for(let i=0;i<4;i++){
      const a=i*Q;
      base.orb(2.423*Math.sin(a),.832,2.423*Math.cos(a),1.558,1.585,1.558,p.pine,{foliage:'pot'});
    }
  }else if(big)fountain(f.at(0,.177,0),true);
  else palm(f.at(0,.222,0),7.321);
}

function northernBoulevard(f:Frame){
  const north=f.at(0,0,-76,1);
  const roads=[[-155,9.5],[-130,eastWidth],[-65,7.8],[-50.5,7.5],[-25,6.6],[25,6.6],[50.5,7.5],[66.65,5.58],[130,eastWidth]] as const;
  let previous=-167;
  for(const [x,w] of roads){
    lane(north,previous,x-w*.5,main,{walk:Math.abs(x)<=50.5?.916:1.571});
    junction(f.at(x,0,-76),w,main);
    previous=x+w*.5;
  }
  lane(north,previous,164.288,main,{walk:.788});
  // A low flush turning head at the cliff, a larger moving armillary in
  // front of the east roof park. The sculpture fits within the reserved area.
  island(f.at(-170.463,0,-76),false,false);
  island(f.at(174,0,-76),true,true);
  for(const [x,w] of runs)lane(f.at(x,0,0),-72.151,-70.69,w,{walk:.756,end:false});
  for(const x of [0,-39.584,39.584,-88.111,88.111,144.276])crossing(f.at(x,0,-76,1),main,true);
  const rear=f.at(0,0,-160,1);
  for(const [a,b] of [[-126.5,-54.25],[-46.75,46.75],[54.25,126.5]])lane(rear,a,b,6.8);
  for(const s of sides){
    junction(f.at(50.5*s,0,-160),7.5,6.8);
    lane(f.at(50.5*s,0,0),-156.601,-79.849,7.5,{walk:1.1});
    for(const z of [-97.814,-125.537,-148.911])crossing(f.at(50.5*s,0,z),7.5);
    for(const z of [-89,-107,-136,-153])avenueLight(f.at(45.775*s,0,z,s));
    for(const x of [21.678,67.148,107.32])avenueLight(f.at(s*x,0,-164.542));
    for(const x of [20.473,36.996,74.62,107.56])avenueLight(f.at(x*s,0,-81.078,0));
    avenueLight(f.at(122.754*s,0,-81.218,2));
  }
}

function picnic(f:Frame) {
  // The riding school and the cinema occupy the existing east block. The
  // local collector turns into the wide side lane, not through the stands.
  const path=f.at(116.617,0,0);
  const w=5.8;
  lane(path,15.486,32.101,w,{walk:.881});
  lane(path,37.899,58.516,w,{walk:.881});
  junction(path.at(0,0,35),w,5.8);
  lane(f.at(0,0,35,1),119.502,126.501,5.8,{walk:.731});
  for(const z of [21.811,43.621,56.527])avenueLight(f.at(120.639,0,z,-1),4.724);
  for(const z of [16.384,28.719,48.248,57.746])cypress(f.at(112.411,0,z),5.41+Math.sin(z));
  for(const z of [12,62]){
    const keep=f.pave(116.617,z,5.812,9.058,p.asphalt,height+.002);
    keep.map='calzada';
  }
}

function outbound(f:Frame) {
  for(const s of sides){
    const axis=f.at(s*130,0,0);
    const roadWidth=7;
    junction(axis.at(0,0,-160),roadWidth,6.8);
    lane(axis,-156.6,-79.85,roadWidth);
    let z=-72.15;
    for(const fixed of rings) {
      const w=fixed===35?5.8:7;
      lane(axis,z,fixed-w*.5,roadWidth);
      junction(axis.at(0,0,fixed),roadWidth,w);
      z=fixed+w*.5;
      const road=f.at(0,0,fixed,s);
      if(fixed===35){
        if(s<0)lane(road,69.69,126.515,w,{walk:1.016});
      }else lane(road,117.883,126.51,w,{walk:1.216,start:false});
      if(s<0&&(fixed===87||fixed===12||fixed===-31))lane(road,133.496,135.505,fixed===87?6.4:6.088,{dashes:false,end:false,walk:.646});
    }
    lane(axis,z,135.555,roadWidth,{end:false});
    island(axis.at(0,0,143),true,false);
    for(const z of [-136,-113,-87,-64,-43,-19,-4,24,49,74,103,124]){
      avenueLight(f.at(s*125.469,0,z,s));
      if(z===49||z===24)continue;
      cypress(f.at(s*122.378,0,z+2.333),5.866+Math.sin(z)*1.063);
    }
    for(const z of [-117,-53,-13,70.621,109.842])crossing(axis.at(0,0,z),7,true);
  }
}

export function extendedRoads(f:Frame) {
  f.pave(-117.67,143,5.36,4,p.salt,.07).map='plaza';
  northernBoulevard(f);
  outbound(f);
  picnic(f);
  passage(f);
  yards(f);
}

// A 22 m radius is wide enough to link the road ends at cruise speed.
// Small overlapping chords follow the two ninety-degree bends. The paint
// follows the same radii, while the curb lies beyond the driveable width.
function curve(f:Frame,sign:number,r:number,width:number){
  const n=14,step=Q/n,crown=.087;
  for(let i=0;i<n;i++){
    const a=step*(i+.5),c=Math.cos(a),s=Math.sin(a);
    const yaw=sign*a;
    const chord=(radius:number)=>2*radius*Math.tan(.5*step);
    const point=f.at(s*r,0,sign*c*r);
    const w=chord(r+.5*width)+.037;
    const pavement=point.pave(0,0,w,width,p.asphalt,height+.0009*(i%2));
    pavement.ry=yaw;
    pavement.map='calzada';
    const strip=point.trimOn(pavement,'medium');
    if(i%2===0)strip.box(0,crown+.004,0,.745*chord(r),.007,.122,white,{shape:'wornPaint',map:'losa',ry:yaw});
    for(const dir of sides){
      const offset=dir*width*.5;
      const paint=offset-dir*.407;
      roadStripe(strip.box(s*paint,crown+.003,sign*c*paint,chord(r+paint)-.021,.006,.079,white,{ry:yaw,map:'losa'}));
      const lip=offset+dir*.138;
      strip.box(s*lip,.079,sign*c*lip,.271,.116,chord(r+lip),creme,{ry:yaw+Q,map:'losa',shape:'kerb'});
      const walk=offset+dir*.786;
      strip.pave(s*walk,sign*c*walk,chord(r+walk+.51),1.031,granite,.109+(i%2)*.001,yaw).map='plaza';
    }
  }
}

function passage(f:Frame) {
  // The park to the north opens directly onto the entrance of the tropical
  // garden. The two outward roads reunite around the shell-shaped bandstand.
  const spur=f.at(0,0,35,1);
  lane(spur,133.496,190.003,5.8,{walk:.856,end:false});
  crossing(spur.at(0,0,176),5.8);
  curve(f.at(190,0,57),-1,22,5.8);
  const shore=f.at(212,0,0);
  lane(shore,56.99,83.5,5.8,{walk:.97,start:false});
  junction(shore.at(0,0,87),5.8,7);
  lane(shore,90.5,122.001,5.8,{walk:.97,end:false});
  curve(f.at(191,0,122),1,21,5.8);
  const returnLane=f.at(0,0,143,1);
  lane(returnLane,137.381,191.001,5.8,{walk:1.591,start:false,end:false});
  crossing(returnLane.at(0,0,176),5.8,true);
  const avenue=f.at(0,0,87,1);
  lane(avenue,133.496,209.101,7,{walk:1.311});
  crossing(avenue.at(0,0,189.337),7,true);
  crossing(avenue.at(0,0,159.115),7,true);
  const access=f.at(0,0,62,1);
  lane(access,133.496,140.663,7,{walk:.881});
  // A low granite cartwheel on the dead end is flush with the road.
  const pad=access.at(0,0,147.118);
  const base=pad.pole(0,.051,0,15.137,.076,soot,{...ground,shape:'disc',map:'calzada'});
  const t=pad.trimOn(base,'medium');
  for(const [w,h,colour] of [[5.125,.094,grey],[4.922,.099,p.salt],[4.721,.102,p.dust],[4.49,.106,p.paving]] as const)
    t.pole(0,h-.021,0,w,.042,colour,{shape:'disc',map:'granito'});
  t.box(0,.117,0,4.087,4.087,.018,['tile','#efe9da'],{shape:'rose',rx:-Q,map:'esmalte'});
  for(const z of [55.122,72.842,96.276,113.652,127.947]){
    const x=z>122?215.17:z<57?215.814:216.409;
    avenueLight(f.at(x,0,z,-1),5.117);
  }
  for(const x of [142.883,157.844,192.211]){
    avenueLight(f.at(x,0,39.817,2),5.184);
    avenueLight(f.at(x,0,146.866,2),5.512);
  }
  for(const x of [145.876,166.141,184.854,199.63]){
    avenueLight(f.at(x,0,91.669,2),5.683);
  }
}
