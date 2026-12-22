import { roadStripe } from '../road-wear';
import {drainage, fissure, kerb, radius, seasonal, utilityCover} from './weathering';
import { Frame, p, sides, type Paint } from './kit';
import { compass, square } from './square';
import type { SurfaceMap } from './types';

const lanes=[
  {x:-65,w:7.8},{x:-25,w:6.6},{x:25,w:6.6},{x:66.65,w:5.58},
];
const cross=[
  {z:-31,w:7},{z:12,w:7},{z:35,w:5.8},{z:62,w:7},{z:87,w:7},
];
type Cut=readonly [number,number];

/** Return the intact sections of a line after streets have crossed it. */
function intervals(start:number,end:number,cuts:Cut[]){
  const spans:Cut[]=[];
  let lo=start;
  for(const [a,b] of cuts){
    if(b<=lo||a>=end)continue;
    if(lo<a)spans.push([lo,a]);
    lo=Math.max(lo,b);
  }
  if(lo<end)spans.push([lo,end]);
  return spans;
}

function blocks(f:Frame,x0:number,z0:number,x1:number,z1:number,paint:Paint,map:SurfaceMap,top:number){
  f.pave((x0+x1)/2,(z0+z1)/2,x1-x0,z1-z0,paint,top).map=map;
}

// Low cobbled flats join the canal edge without bleeding into the water.
// Different coursing in the old centre, operating quay and factory terraces.
function beds(f:Frame){
  const blocksX=[-117.98,-69.106,-60.892,-28.503,-21.497,21.497,28.503,63.655,69.643,117.98];
  const blocksZ=[-70.78,-34.708,-27.292,8.292,15.708,31.902,38.098,39.697,54.704,58.292,65.708,83.292,90.708,117.98];
  for(let i=0;i<blocksX.length-1;i++)for(let j=0;j<blocksZ.length-1;j++){
    const x0=blocksX[i],x1=blocksX[i+1],z0=blocksZ[j],z1=blocksZ[j+1];
    if(z0===39.697&&x1>-59&&x0<59)continue;
    const river=z1>90||x0>=69;
    const old=x1<=-28&&z0<31;
    const plaza=x0===-21.497;
    const paint=river?p.curb:old?p.paving:plaza?p.salt:p.paving;
    const map=river?'losa':old?'adoquin':plaza?'plaza':'adoquin';
    blocks(f,x0,z0,x1,z1,paint,map,.018);
  }
  // The east carriageway bends around the canal slightly farther out.
  // Stop each towpath at the road slab on its own side.
  blocks(f,-60.892,39.697,-59,54.704,p.paving,'plaza',.021);
  blocks(f,59,39.697,63.655,54.704,p.paving,'plaza',.021);
}

function lane(f:Frame,start:number,end:number,w:number,vertical:boolean){
  const half=w*.5,mid=(start+end)/2,length=end-start;
  const top=vertical?.047:.046;
  const base=f.pave(0,mid,w,length,p.asphalt,top);
  base.map='calzada';
  const road=f.trimOn(base,'medium');
  const endCap=(v:number)=>{
    const rows=vertical?cross.map(({z,w})=>[z,w]):lanes.map(({x,w})=>[x,w]);
    return rows.some(([u,wide])=>Math.abs(Math.abs(v-u)-wide*.5-.246)<.012)?.858:0;
  };
  const lower=endCap(start),upper=endCap(end);
  const span=length-lower-upper;
  if(length>11){
    const count=Math.floor(length/5.5);
    for(let i=0;i<count;i++){
      const z=mid+(i-(count-1)*.5)*5.5;
      road.box(0,top+.004,z,.097,.003,2.073,p.cornice,{map:'losa',shape:'wornPaint'});
    }
    const a=road.at(.98,0,mid+length*.161);
    utilityCover(a,top,.298);
  }
  for(const i of sides){
    const strip=road.at(half*i,0,mid);
    roadStripe(strip.pave(-i*.396,(lower-upper)*.5,.084,Math.max(.291,span-.52),p.dressed,top+.003)).map='losa';
    strip.pave(-i*.135,(lower-upper)*.5,.227,span-.054,p.slate,.052).map='granito';
    const walkway=!vertical&&Math.abs(f.z-35)<.01&&i===-1?1.479:1.99;
    strip.pave(i*(walkway*.5+.092),(lower-upper)*.5,walkway,span,p.paving,.044).map='plaza';
    kerb(strip.at(0,0,(lower-upper)*.5),i,span,top,Math.floor(mid*2.7));
    if(length>9){
      const grill=strip.at(-i*.156,0,i*length*.275);
      drainage(grill,.056,.274,.687);
      if(length>13 && (vertical||Math.abs(f.z-35)>.5)){
        seasonal(grill,.741*i,.067,1.116,.637);
        fissure(grill,-.648*i,.062,-.676,1.141*i,1.16,['slate','#292928']);
      }
    }
  }
}

function zebra(f:Frame,w:number,signal:boolean){
  const paint=signal?.051:.05;
  const centre=f.box(0,paint,0,.461,.003,2.18,p.cornice,{shape:'wornPaint',fixed:true,solid:false});
  centre.map='losa';
  const crossing=f.trimOn(centre);
  for(let i=1;i<=3;i++)for(const s of sides){
    crossing.box(i*s*.794,paint,0,.461,.003,2.18,p.cornice,{shape:'wornPaint',map:'losa',ry:i%2?Math.PI:0});
  }
  for(const s of sides){
    const x=s*(w*.5+.685);
    crossing.pave(x,0,1.269,2.243,p.dust,.087).map='adoquin';
    crossing.pave(x,0,.431,2.137,p.terracotta,.095).map='losa';
    for(const i of sides)crossing.box(x,.104,i*.536,.423,.017,1.042,p.clay,{shape:'tactile',map:'losa',detail:'near'});
    fissure(crossing,s*w*.362,paint+.002,.433,-.618*s,1.403,['slate','#292a29']);
    if(signal)roadStripe(crossing.pave(s*w*.235,s*1.612,w*.326,.238,p.dressed,.053)).map='losa';
  }
}

function junction(f:Frame,w:number,d:number){
  f.pave(0,0,w+.494,d+.494,p.asphalt,.045).map='calzada';
  radius(f,w,d);
}

export function paving(f:Frame){
  beds(f);
  for(const {x,w} of lanes){
    const cuts:Cut[]=cross.map(({z,w})=>[z-w*.5-.246,z+w*.5+.246]);
    if(Math.abs(x)<59)cuts.splice(3,0,[39.579,54.811]);
    const segment=f.at(x,0,0);
    for(const [lo,hi] of intervals(-70.7,117.883,cuts))lane(segment,lo,hi,w,true);
    for(const {z,w:depth} of cross)junction(f.at(x,0,z),w,depth);
    for(const z of [-31,12,62]){
      const crossing=f.at(x,0,z===62?z-5.416:z-5.69);
      zebra(crossing,w,true);
    }
  }
  for(const {z,w} of cross){
    // Local +Z follows world +X for horizontal streets.
    const cuts:Cut[]=lanes.map(({x,w})=>[x-w*.5-.247,x+w*.5+.247]);
    if(z>0)cuts.splice(2,0,z===87?[-8.26,8.26]:[-5.863,5.863]);
    const segment=f.at(0,0,z,1);
    const extent=z===35?69.696:117.894;
    for(const [lo,hi] of intervals(-extent,extent,cuts))if(hi-lo>1.3)lane(segment,lo,hi,w,false);
    if(z===12||z===62)for(const s of sides)zebra(f.at(7.573*s,0,z,1),w,false);
  }
  for(const z of [38.9,55.55])for(const s of sides){
    const pavement=f.pave(31*s,z,57,1.421,p.curb,.077);
    pavement.map='losa';
    const border=f.trimOn(pavement);
    border.pave(31*s,z,57,.091,p.ochre,.086).map='losa';
    for(let i=0;i<24;i++)border.pave(s*(3.682+2.375*i),z,.027,1.403,p.slate,.088).map='losa';
  }
  for(const [z,d] of [[18.2,42.6],[70.35,31.2]]){
    f.pave(0,z,11.8,d,p.salt,.08).map='plaza';
    for(const s of sides){
      f.pave(s*5.5,z,.52,d,p.curb,.099).map='adoquin';
      f.pave(s*4.92,z,.083,d,p.slate,.099).map='losa';
    }
  }
  square(f);
  for(const z of [4,23.8,64.7,79.8])compass(f.at(0,0,z),z===4?4.6:2.9);
}
