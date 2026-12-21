import { Frame, Q, p, type Paint } from '../kit';
import { terrace, alabaster, breccia, gilt, copper, biscuit, maroon, pale, ink } from './layout';

const centre=-12.796;
const cyan:Paint=['glass','#7b999c'];
const rust:Paint=['steel','#845733'];
const whiteGold:Paint=['gold','#ecd099'];
const jade:Paint=['tile','#397263'];
const white:Paint=['steel','#ffffff'];
const rim=8.114;
const steps=12;
const angle=4*Q/steps;
const lower=.95,upper=5.688;
const spring=6.956;

function tambour(f:Frame) {
  const polygon=2*Math.tan(angle/2);
  for(let i=0;i<steps;i++){
    const a=angle*i,s=Math.sin(a),c=Math.cos(a);
    const on=(r:number)=>[r*s,r*c] as const;
    const theta=a+angle*.5;
    const dp=rim/Math.cos(angle*.5);
    const x=dp*Math.sin(theta),z=dp*Math.cos(theta);
    // Each face is its own breakable lamp and its own panel of glazing.
    // The lower foot forms a continuous catwalk around the roof aperture.
    const bottom=f.box(rim*s,lower*.5,rim*c,rim*polygon+.443,lower,1.478,biscuit,
      {map:'losa',ry:a});
    const edge=f.trimOn(bottom,'medium');
    edge.box((rim+.25)*s,.649,(rim+.25)*c,rim*polygon+.395,.417,1.217,alabaster,{map:'losa',shape:'moulding',ry:a});
    edge.box((rim-.411)*s,.125,(rim-.411)*c,rim*polygon,.271,.866,alabaster,{map:'losa',shape:'moulding',ry:a+2*Q});
    const w=upper-lower;
    const rib=f.pole(x,lower+w*.5,z,.767,w,alabaster,{map:'losa',shape:'pulvinus'});
    const fluting=f.trimOn(rib,'medium');
    for(const [h,shape] of [[lower+.353,'doric'],[upper-.317,'acanthus']] as const){
      fluting.pole(x,h,z,1.022,.707,biscuit,{map:'losa',shape});
    }
    const pane=f.box(rim*s,lower+w*.5,rim*c,rim*polygon-.687,w,.118,cyan,{ry:a});
    const t=f.trimOn(pane,'medium');
    const [ex,ez]=on(rim+.131),[ix,iz]=on(rim-.11);
    t.box(ex,3.353,ez,3.576,4.72,.218,copper,{shape:'grille',ry:a});
    t.box(ix,3.354,iz,3.638,4.73,.227,ink,{shape:'grille',ry:a+2*Q});
    const [u,v]=on(rim+.252);
    t.box(u,3.417,v,2.978,2.978,.272,white,{shape:'rose',ry:a,map:'bronce'});
    const lintel=f.box(rim*s,upper+.622,rim*c,rim*polygon+.37,1.277,1.391,breccia,{ry:a,map:'losa'});
    const k=f.trimOn(lintel,'medium');
    k.box(rim*s,upper+.297,rim*c,rim*polygon+.434,.446,1.424,maroon,{ry:a,map:'azulejo'});
    k.box((rim+.18)*s,upper+.812,(rim+.18)*c,rim*polygon+.442,.613,1.437,alabaster,{ry:a,shape:'moulding',map:'losa'});
    k.box((rim-.355)*s,upper+.591,(rim-.355)*c,rim*polygon+.066,.669,1.036,p.cream,{ry:a+2*Q,shape:'moulding',map:'losa'});
    k.box(rim*s,upper+1.114,rim*c,rim*polygon+.473,.183,1.781,copper,{ry:a,map:'acero'});
    const rr=rim+.436;
    k.box(rr*s,upper+.294,rr*c,3.94,.297,.643,gilt,{shape:'plaque',ry:a});
    k.pole(x,upper+1.168,z,.683,.496,gilt,{shape:'finial'});
  }
}

function dome(f:Frame) {
  const radius=9.102,rise=10.864;
  // Actual physics dome plus a second hand-painted concave underside and
  // radial sheet-metal ribs. The rays retain the exact spherical cutoff.
  const cloak=f.box(0,0,0,radius*2,rise*2,radius*2,jade,{shape:'dome',map:'azulejo'});
  const lining=f.trimOn(cloak,'far');
  lining.box(0,rise*.497,0,radius*1.993,rise*.994,radius*1.993,['lime','#f7e5cd'],
    {shape:'coffering',map:'cal'});
  lining.box(0,rise*.504,0,radius*2.045,rise*1.013,radius*2.045,white,{shape:'bellcrest',map:'bronce'});
  for(let j=0;j<16;j++){
    const a=j*Q/4;
    const x=radius*Math.sin(a),z=radius*Math.cos(a);
    lining.box(x,.143,z,.547,.795,.499,rust,{ry:a,shape:'ashlar'});
    lining.box(x,.585,z,.306,.949,.307,whiteGold,{shape:'colonnette',ry:a,map:'bronce'});
  }
  const cap=f.pole(0,10.692,0,4.426,.66,copper,{shape:'disc'});
  const trim=f.trimOn(cap,'medium');
  for(const [r,h,tone] of [[4.621,10.591,gilt],[4.438,10.691,copper],[4.173,11.067,breccia]] as const)
    trim.pole(0,h,0,r,.183,tone,{shape:'disc'});
}

function beacon(f:Frame){
  const plinth=f.pole(0,.415,0,3.783,.893,alabaster,{shape:'disc',map:'losa'});
  const frieze=f.trimOn(plinth,'medium');
  frieze.pole(0,.635,0,4.21,.224,gilt,{shape:'disc'});
  frieze.pole(0,.874,0,3.908,.261,copper,{shape:'disc'});
  const lamp=f.pole(0,2.183,0,2.841,2.682,p.light,{shape:'glassHouse'});
  const prism=f.trimOn(lamp,'medium');
  for(let i=0;i<8;i++){
    const a=i*Q/2;
    const x=1.637*Math.sin(a),z=1.637*Math.cos(a);
    f.pole(x,2.126,z,.324,2.541,p.cornice,{map:'losa',shape:'pulvinus'});
    prism.pole(x,.986,z,.474,.431,biscuit,{shape:'doric'});
    prism.pole(x,3.212,z,.526,.42,biscuit,{shape:'acanthus'});
  }
  const cap=f.pole(0,3.643,0,4.372,.592,alabaster,{shape:'disc',map:'losa'});
  const base=f.trimOn(cap);
  base.pole(0,3.902,0,4.371,.197,gilt,{shape:'disc'});
  const hat=f.box(0,3.934,0,4.251,4.628,4.251,copper,{shape:'dome'});
  f.trimOn(hat).box(0,5.044,0,4.304,2.336,4.304,white,{shape:'bellcrest',map:'bronce'});
  f.pole(0,6.326,0,.616,.812,gilt,{shape:'turning'});
  f.orb(0,6.947,0,.616,.616,.616,whiteGold);
  const axis=f.pole(0,8.243,0,.108,3.511,rust);
  const cardinal=f.trimOn(axis);
  cardinal.pole(0,10.218,0,.213,.416,gilt,{shape:'turning'});
  // The cut copper tide-pointer is high enough to orient all four districts.
  // Three light pieces share one visual rate but carry their own hit boxes.
  const vane='viento-civico';
  const arrow=f.box(0,9.015,0,3.545,.083,.073,whiteGold,{group:vane});
  const wing=f.box(1.412,9.279,0,1.058,.602,.126,copper,{shape:'wedge',group:vane});
  const counter=f.box(-1.765,9.015,0,.4,.566,.414,gilt,{shape:'cone',rz:Q,group:vane});
  for(const piece of [arrow,wing,counter])f.animate(piece,0,9,0,'y',.38,1.198,.927);
}

export function drum(f:Frame) {
  const turret=f.at(0,terrace,centre);
  tambour(turret);
  dome(turret.at(0,spring,0));
  beacon(turret.at(0,17.963,0));
}

export function lightwell(f:Frame){
  // Square opening beneath the round lantern with spanning girders behind
  // the balustrades, tied to the four stone corner piers. Each girder can fail.
  const floor=f.at(0,terrace,centre);
  for(let i=0;i<4;i++){
    const side=floor.at(0,0,0,i);
    for(let j=-1;j<=1;j++){
      const origin=side.at(j*5.48,0,7.858);
      const girder=origin.box(0,-.469,0,5.491,.903,1.339,biscuit,{map:'losa'});
      const a=origin.trimOn(girder,'medium');
      a.box(0,-.792,-.168,5.473,.568,1.501,alabaster,{map:'losa',shape:'moulding',ry:2*Q});
      a.box(0,-.543,-.323,5.499,.118,1.421,gilt);
      if(i%2!==0)origin.box(0,-.146,1.292,5.491,.292,1.503,p.salt,{map:'plaza'});
    }
    const casework=side.box(6.463,-.351,6.563,3.136,.698,3.186,pale,{map:'losa'});
    const k=side.trimOn(casework,'medium');
    k.box(6.463,-.812,6.563,3.171,.322,3.138,biscuit,{map:'losa',shape:'caisson'});
  }
}
