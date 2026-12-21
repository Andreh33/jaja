import { Frame, p, sides } from '../kit';
import { first, storey, wing, outer, north, south, alabaster, breccia, ashlars, landing, gilt, balusters, biscuit } from './layout';

const split=3.6, run=6.2, mid=2.78;
const bronze=['steel','#3e3a32'] as const;

function pier(f:Frame,h:number,wide:number){
  const head=f.pole(0,h*.5,0,wide,h,p.limestone,{shape:'pulvinus',map:'losa'});
  const t=f.trimOn(head,'medium');
  t.pole(0,h-.178,0,wide*1.651,.363,p.cornice,{map:'losa',shape:'acanthus'});
  t.pole(0,.224,0,wide*1.53,.47,p.cornice,{map:'losa',shape:'doric'});
}

// Single stone treads with a short tail below the one above, never a solid
// prism to the ground. This leaves real headroom for the cross passage.
function flight(f:Frame,w:number,ornate=false){
  const n=15, rise=mid/n, going=run/n;
  for(let i=0;i<n;i++){
    const y=rise*(i+1),z=-(i+.5)*going;
    const block=f.box(0,y-.172,z,w,.344,going,alabaster,{map:'losa',tread:rise});
    const trim=f.trimOn(block,'medium');
    trim.box(0,y-.05,z+going*.488,w+.02,.089,.073,biscuit,{map:'losa',shape:'ashlar'});
    trim.box(0,y-.089,z+going*.535,w-.125,.017,.024,gilt);
    if(ornate){
      trim.box(0,y-.001,z,w*.54,.008,going,p.redAwning,{map:'tela'});
      trim.box(0,y-rise*.5,z+going*.616,w*.54,rise,.008,p.redAwning,{map:'tela'});
      for(const s of sides)trim.box(w*.252*s,y+.003,z,.036,.007,going,p.yellow);
    }
    for(const s of sides){
      const x=w*.5*s;
      trim.box(x,y-.182,z,.162,.384,going,p.cream,{map:'losa',shape:'weatheredPaver'});
      if(i%2===0)trim.pole(x,y+.448,z,.135,.862,ornate?biscuit:bronze,{shape:ornate?'stile':'dowel'});
      if(ornate){
        trim.pole(x,y+.09,z,.196,.185,breccia,{map:'losa'});
        trim.pole(x,y+.799,z,.148,.108,p.cornice,{map:'losa'});
      }
    }
  }
  for(const s of sides){
    const x=w*.5*s;
    // Divide the contact rail: a single pitched AABB would obstruct walkers
    // using the passage beneath, or leave a handrail in the air after a break.
    for(let i=0;i<5;i++){
      const t=(i+.5)/5;
      const rail=f.at(x,mid*t+.92,-run*t,1);
      const hand=rail.box(0,0,0,Math.hypot(run,mid)/5,.122,.114,ornate?gilt:p.oak,
        {shape:'ashlar',rz:Math.atan2(mid,run),roof:true});
      const support=rail.trimOn(hand,'medium');
      support.box(0,-.077,0,Math.hypot(run,mid)/5,.067,.101,bronze,{rz:Math.atan2(mid,run)});
      for(const dx of [-.446,.446])support.pole(dx,.448*dx-.468,0,.048,.854,bronze);
    }
    for(const end of [0,1]){
      const pillar=f.at(x,mid*end,-run*end);
      const post=pillar.pole(0,.533,0,.191,1.076,ornate?breccia:bronze);
      const cap=pillar.trimOn(post,'medium');
      cap.pole(0,.103,0,.273,.214,biscuit);
      cap.pole(0,1.061,0,.286,.106,gilt);
      cap.orb(0,1.213,0,.241,.248,.241,gilt);
    }
  }
}

export function marbleStairs(f:Frame){
  const a=f.at(0,first,0);
  flight(a.at(0,0,-7.9),5.63,true);
  landing(a.at(0,mid,-16.1),split*2,4,.361);
  balusters(a.at(0,mid,-17.949),split*2);
  for(const s of sides){
    flight(a.at(s*split,mid,-16.1,-s),3.7,true);
    for(const z of [-14.45,-17.75])pier(a.at(s*3.235,0,z),mid-.36,.433);
  }
  // Visitors arriving from either stair can traverse the front belvedere or
  // walk the longer, sheltered return past the council chamber to the north.
}

export function grounds(f:Frame){
  ashlars(f.at(0,first,(north-1)*.5),28,-north-1,5,8,first,p.salt);
  for(const s of sides)ashlars(f.at(s*(outer+wing)*.5,first,(north+south)*.5),outer-wing,south-north,4,8,first,p.salt);
  for(let level=1;level<=3;level++){
    const floor=f.at(0,first+level*storey,0);
    const z=level===1?.44:level===2?-.336:-.658;
    const depth=4.675+z;
    ashlars(floor.at(0,0,z-depth*.5),28,depth,5,1,.294);
    ashlars(floor.at(0,0,north+2.7),28,5.4,5,1,.294);
    for(const s of sides){
      // A clear strip to the sides of the grand stair. Three landings run
      // along the back of the chamber with a clear opening overhead.
      ashlars(floor.at(s*11.9,0,(-4.675+north+5.4)*.5),4.202,-4.675-north-5.4,1,7,.294);
      const west=floor.at(s*(outer+wing)*.5,0,(north+south)*.5);
      const dy=-31.92;
      ashlars(west.at(0,0,(dy-north)*.5),outer-wing,south-dy,4,5,.294);
      ashlars(floor.at(s*(outer+wing)*.5,0,(north-42)*.5),outer-wing,-42-north,4,1,.294);
      for(const [x0,x1] of [[wing,21.32],[27.16,outer]]){
        ashlars(floor.at(s*(x0+x1)*.5,0,(dy-42)*.5),x1-x0,dy+42,2,2,.294);
      }
      // 5.84m x 10.08m stair well. The two flights run over the previous
      // pair without solid fill, leaving an uninterrupted descent route.
      ashlars(floor.at(24.24*s,0,(-34+dy)*.5),5.84,dy+34,1,1,.294);
      if(level===3)balusters(floor.at(24.24*s,0,-42.108),5.84);
    }
  }
  for(const s of sides){
    for(let level=0;level<3;level++){
      const start=f.at(0,first+level*storey,0);
      flight(start.at(22.78*s,0,-34),2.755);
      const half=start.at(24.24*s,mid,-41.1);
      landing(half,5.84,1.8,.312);
      balusters(half.at(0,0,-.74),5.804,false);
      flight(start.at(25.70*s,mid,-40.2,2),2.755);
      for(const x of [21.148,27.327]){
        balusters(start.at(x*s,0,-37.94,1),7.889,false);
        if(level===2)balusters(start.at(x*s,storey,-37.94,1),7.889,false);
      }
    }
  }
}

// A stepped principal entrance and two continuous carriage ramps. The local
// +X of each ramp points north, so supportTop follows the incline precisely.
export function threshold(f:Frame,w:number,n:number,depth:number,ramps=false){
  const step=first/n;
  for(let i=0;i<n;i++){
    const y=first-i*step,z=(i+.5)*depth/n;
    const stone=f.box(0,y*.5,z,w,y,depth/n,biscuit,{tread:step,map:'losa'});
    const fillet=f.trimOn(stone,'medium');
    fillet.box(0,y-.053,z+depth/(2*n),w+.017,.104,.089,alabaster,{shape:'ashlar',map:'losa'});
    fillet.box(0,y-.086,z+depth/(2*n)+.04,w-.141,.016,.018,breccia);
  }
  if(!ramps)return;
  for(const s of sides){
    const x=(w*.5+1.67)*s,d=5.28,rise=first-.051;
    const a=f.at(x,0,d*.5,1);
    const angle=Math.atan2(rise,d);
    const slab=a.box(0,.424,0,Math.hypot(rise,d),.162,3.291,biscuit,{map:'plaza',rz:angle,roof:true});
    const tr=a.trimOn(slab,'medium');
    for(const z of [-1.6,1.6]){
      tr.box(0,.539,z,5.384,.18,.141,breccia,{rz:angle});
      tr.box(0,1.399,z,5.399,.061,.061,p.bronzeDark,{rz:angle,shape:'ashlar'});
      for(let j=-2;j<=2;j++)tr.pole(j*1.25,.913+j*.215,z,.071,.949,p.ironBlue);
    }
    // Bleed the cheek wall under the ramp; it cannot trip the foot above.
    for(const z of [-1.557,1.557])
      tr.box(0,.477,z,d,.911,.142,p.stone,{shape:'wedge'});
  }
}

export function gallery(f:Frame){
  for(const s of sides){
    for(let level=1;level<=3;level++){
      const floor=f.at(0,first+level*storey,0);
      for(const [z0,z1] of [[-13.89,-4.777],[-41.938,-18.284],...(level===1?[]:[[-18.284,-13.89]])]){
        const count=Math.ceil((z1-z0)/5.52);
        for(let i=0;i<count;i++){
          const dz=(z1-z0)/count;
          balusters(floor.at(s*9.944,0,z0+(i+.5)*dz,1),dz,level===1);
        }
      }
    }
  }
  for(let level=1;level<=3;level++){
    const floor=f.at(0,first+level*storey,0);
    for(const z of [-4.56,-42.132]){
      for(let i=-1;i<=1;i++)balusters(floor.at(i*6.568,0,z),6.568);
    }
  }
}

export function vaultPosts(f:Frame){
  for(const s of sides){
    for(let i=0;i<7;i++){
      const z=-4.936-i*6.125;
      for(let j=0;j<3;j++){
        const a=f.at(10.378*s,first+storey*j,z);
        pier(a,storey-.294,j===0?.767:.597);
      }
    }
  }
}
