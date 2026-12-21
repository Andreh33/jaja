import { Frame, p, sides, type Paint } from './kit';
import { compass, square } from './square';
import type { SurfaceMap } from './types';

const lanes=[
  {x:-65,w:7.8},{x:-25,w:6.6},{x:25,w:6.6},{x:65,w:7.8},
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
  const blocksX=[-117.98,-69.106,-60.892,-28.503,-21.497,21.497,28.503,60.892,69.106,117.98];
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
  for(const s of sides)f.pave(s*59.95,47.2,1.898,15.02,p.paving,.021).map='plaza';
}

function utility(f:Frame,r:number){
  f.pole(0,.044,0,r,.051,p.ironBlue);
  f.pole(0,.059,0,r*.847,.029,p.lead);
  for(let i=-1;i<=1;i++)f.box(i*r*.173,.074,0,.041,.013,r*.584,p.iron);
}

function lane(f:Frame,start:number,end:number,w:number,vertical:boolean){
  const half=w*.5,mid=(start+end)/2,length=end-start;
  const base=f.pave(0,mid,w,length,p.asphalt,vertical?.051:.041);
  base.map='calzada';
  const road=f.trimOn(base);
  if(length>11){
    const count=Math.floor(length/5.5);
    for(let i=0;i<count;i++){
      const z=mid+(i-(count-1)*.5)*5.5;
      road.pave(0,z,.092,2.073,p.cornice,.06).map='losa';
    }
    const a=road.at(.98,0,mid+length*.161);
    utility(a,.438);
  }
  for(const i of sides){
    const strip=road.at(half*i,0,mid);
    strip.pave(-i*.396,0,.084,length-.669,p.dressed,.066).map='losa';
    strip.pave(-i*.135,0,.227,length-.077,p.slate,.056).map='granito';
    const walkway=!vertical&&Math.abs(f.z-35)<.01&&i===-1?1.479:1.99;
    strip.pave(i*(walkway*.5+.092),0,walkway,length,p.paving,.044).map='plaza';
    strip.pave(i*.136,0,.271,length,p.curb,.091).map='losa';
    const segments=Math.max(1,Math.round(length/16.8));
    for(let j=0;j<segments;j++){
      strip.box(i*.136,.071,((j+.5)/segments-.5)*length,.267,.043,length*.879/segments,p.slate,
        {shape:'joints',map:'losa'});
    }
    if(length>9){
      const grill=strip.at(-i*.156,0,i*length*.275);
      grill.pave(0,0,.269,.537,p.iron,.065).map='acero';
      grill.box(0,.056,0,.231,.028,.425,p.lead,{shape:'comb',map:'acero'});
    }
  }
}

function zebra(f:Frame,w:number,signal:boolean){
  const centre=f.pave(0,0,.441,2.18,p.cornice,.067);
  centre.map='losa';
  const crossing=f.trimOn(centre);
  for(let i=1;i<=3;i++)for(const s of sides){
    crossing.pave(i*s*.794,0,.441,2.18,p.cornice,.067).map='losa';
  }
  for(const s of sides){
    const x=s*(w*.5+.685);
    crossing.pave(x,0,1.269,2.243,p.dust,.087).map='adoquin';
    crossing.pave(x,0,.431,2.137,p.terracotta,.095).map='losa';
    if(signal)crossing.pave(s*w*.235,s*1.612,w*.326,.238,p.dressed,.068).map='losa';
  }
}

function junction(f:Frame,w:number,d:number){
  f.pave(0,0,w+.494,d+.494,p.asphalt,.046).map='calzada';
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
    const extent=z===35?69.146:117.894;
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
