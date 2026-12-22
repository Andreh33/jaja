import type { Part } from '../city';
import type { Yard } from './puebla';
import { branchHeight } from './cabrillas-viario';

type V = [number,number,number];
const { min, max, abs, sin, cos, atan2 } = Math;
const x0=3065.75, z0=388.16, yaw=atan2(3.16,8.52), c=cos(yaw), s=sin(yaw);
const west=-7.26, east=4.696;
export const channelStart=2733.46, channelEnd=3128.5;

// The street views fix the buried mouth at Manuel Piñero and the bridge.
// In between, interpolate along the valley's existing stream alignment.
const axis=[
  [channelStart,475.85],[2792.4,440],[2827.2,423.4],[2853,419.1],
  [2985.4,406],[2998.6,404.3],[3025.87,401.38],[3033.3,398.5],[3034.8,398.2],[3049.7,391.7],[3057.9,389.3],
  [3058.2,389.2],[3072.9,388.1],[channelEnd,387.3],
];
export function streamZ(x:number){
  for(let i=1;i<axis.length;i++){
    const [u,v]=axis[i];
    if(x<=u){
      const [a,b]=axis[i-1];
      return b+(v-b)*(x-a)/(u-a);
    }
  }
  return axis[axis.length-1][1];
}
export const sections=[channelStart];
for(let i=1;i<axis.length;i++){
  const a=axis[i-1][0],b=axis[i][0],n=Math.ceil((b-a)/(a<3033?1.66:.68));
  for(let j=1;j<=n;j++)sections.push(a+j*(b-a)/n);
}

const smooth=(t:number)=>t<=0?0:t>=1?1:t*t*(3-2*t);
export function incision(x:number){
  return (2.24+.885*smooth((x-3014)/29))*smooth((channelEnd-x)/25.4);
}
export function reach(x:number,side:number){
  const narrow=side<0?smooth((x-3047)/9)*smooth((3067-x)/9):0;
  const width=4.27+.18*sin(.7*x+side)-1.44*narrow;
  // The park road turns sharply at 3025.87. Its southern verge leaves
  // less room here for the earthen bank than along the straight.
  if(side<0 && x>2878 && x<3040){
    const street=394.98-(x-3025.87)*(x<3025.87?.09445:.5536);
    return min(width,streamZ(x)-street-3.52);
  }
  return width;
}
export function bedLevel(x:number,d:number){
  const rise=max(0,min(1,(abs(d)-1.24)/(reach(x,Math.sign(d))-1.24)));
  return (.016-incision(x))*(1-rise)+.009*rise;
}

function over(x:number,z:number){
  const u=c*(x-x0)+s*(z-z0),v=c*(z-z0)-s*(x-x0);
  return u>=west && u<=east && v>=-7.5 && v<=9.62;
}
export function cabrillasLevel(x:number,z:number,y:number){
  if(y>=-.39 && x>3037 && x<3066) {
    const branch=branchHeight(x,z);
    if(branch!==undefined)return branch;
  }
  if(x<=channelStart||x>=channelEnd||z<382||z>481)return;
  const d=z-streamZ(x);
  if(abs(d)>reach(x,Math.sign(d)))return;
  if(over(x,z)&&y>=-.39){
    const u=c*(x-x0)+s*(z-z0);
    if(u< -4.59)return u< -6.77?.096:.141;
    return abs(u)>2.86?.095:.026;
  }
  return bedLevel(x,d);
}

// The slab is one thin physical ceiling. A walker on the streambed stays
// below it, even when jumping. No full-height blocker in the channel.
export function cabrillasSlab():Part{
  const u=(east+west)*.5,v=1.06;
  return {x:x0+c*u-s*v,z:z0+s*u+c*v,w:east-west,d:17.12,y:-.18,h:.36,ry:-yaw,
    surface:'stone',color:'#7e7160',fixed:true};
}

// Both the rendered walls and collision boxes stop at the oblique edges.
export function cabrillasAbutments():Part[]{
  return [-1,1].map(side=>{
    const edge=(u:number)=>{
      let x=x0+u/c;
      for(let i=0;i<5;i++)x=x0+(u-s*(streamZ(x)+side*2.013-z0))/c;
      return [x,streamZ(x)+side*2.013];
    };
    const [a,b]=edge(west+.12),[u,v]=edge(east-.12);
    return {x:(a+u)/2,z:(b+v)/2,w:Math.hypot(u-a,v-b),d:.249,y:-1.674,h:2.788,
      ry:-atan2(v-b,u-a),fixed:true,surface:'stone',color:'#5d5041'};
  });
}

// The field grid and broad default road underlays both reach across the
// banks. Carve them together, retaining only the slanted road deck.
export const streamCut=`
 if ((pattern==18. || pattern==1. || pattern==3.) &&
     vStreetWorld.x>2733.46 && vStreetWorld.x<3128.5 &&
     vStreetWorld.z>382. && vStreetWorld.z<481. &&
     distance(cameraPosition.xz,vec2(clamp(cameraPosition.x,2733.,3066.),426.))<299.) {
   float bx=vStreetWorld.x;
   float bz=475.85;
   ${axis.slice(1).map(([x,z],i)=>{
     const [a,b]=axis[i];
     return `bz+=clamp((bx-${a.toFixed(2)})/${(x-a).toFixed(2)},0.,1.)*(${(z-b).toFixed(2)});`;
   }).join('\n   ')}
   float sideZ=vStreetWorld.z-bz;
   float pinch=sideZ<0.?smoothstep(3047.,3056.,bx)*(1.-smoothstep(3058.,3067.,bx)):0.;
   vec2 bedPoint=vStreetWorld.xz-vec2(3065.75,388.16);
   float crossU=dot(bedPoint,vec2(.93759,.34775));
   float crossV=dot(bedPoint,vec2(-.34775,.93759));
   bool onDeck=crossU>=-7.26 && crossU<=4.696 && crossV>=-7.5 && crossV<=9.62;
   float bankLimit=4.21+.18*sin(.7*bx+sign(sideZ))-1.44*pinch;
   if(sideZ<0. && bx>2878. && bx<3040.){
     float street=394.98-(bx-3025.87)*(bx<3025.87?.09445:.5536);
     bankLimit=min(bankLimit,bz-street-3.58);
   }
   if((pattern==18. || !onDeck) && abs(sideZ)<bankLimit)discard;
 }`;

export function earthworks(f:Yard,mobile:boolean){
  f.place();
  // Stepped earthen cuts with an embedded gravel layer and a lip overlapping
  // the edge of the terrain grid. Contact shading survives low shadow quality.
  const steps=[0,.297,.59,.831,1,1.076];
  for(const side of [-1,1]){
    const p=(x:number,k:number):V=>{
      const t=steps[k],d=(1.24+t*(reach(x,side)-1.24))*side;
      const rough=sin(t*Math.PI)*(.06*sin(x*3.4+t*8)+.035*cos(x*8.3));
      return [x,bedLevel(x,d)+rough-(k===5?.08:0),streamZ(x)+d];
    };
    for(let i=1;i<sections.length;i++){
      const a=sections[i-1],b=sections[i];
      for(let j=1;j<steps.length;j++){
        const tint=(a<3033?[0,0x574e39,0x68653a,0x7d803e,0x7e8d46,0x747a42]:
          [0,0x635346,0x897354,0x968160,0x84704e,0x736344])[j];
        const shade=over(a,streamZ(a))?.29:.83+.15*f.random();
        f.quad(p(a,j-1),p(b,j-1),p(b,j),p(a,j),tint,8,shade);
      }
      if(over(a,streamZ(a))||f.random()<(mobile?.47:.19))continue;
      const d=side*(1.71+f.random()*(reach(a,side)-1.74));
      const z=streamZ(a)+d,y=bedLevel(a,d);
      if(f.random()<.54){
        const r=.068+.182*f.random();
        f.rod([a,y-r,z],[a+.08,y+r*.65,z+.021],r*1.25,0x9a8b74,8,r*.63,5);
      }
      const h=.263+.491*f.random();
      for(let k=0;k<(mobile?4:8);k++){
        const t=k*2.39,dx=.086*cos(t),dz=.086*sin(t);
        f.quad([a+dx-dz*.47,y-.169,z+dz+dx*.47],[a+dx+dz*.47,y-.169,z+dz-dx*.47],
          [a+dx*3+.014,y+h+.141*cos(k),z+dz*3],[a+dx*3,y+h+.141*cos(k),z+dz*3+.01],
          k%3===0?0xa9a057:k%2?0x678034:0x848647,3);
      }
    }
  }
  const slab=cabrillasSlab();
  // A low headwall disappears into the turf. The dark end of the pipe is
  // recessed so both the reveals and the projecting lintel are visible.
  f.place(channelStart,streamZ(channelStart));
  f.box(.015,-1.16,0,.26,2.38,4.21,0x161813,8);
  f.box(.36,-.16,0,.98,.46,5.48,0x928d73,8);
  f.box(.37,.073,0,.991,.031,5.49,0xa49d82,1);
  for(const s of [-1,1]){
    // Close the vertical cut at the buried end of the stream. The shader
    // clips the old road all the way to the bank, beyond the concrete cap.
    const bank=reach(channelStart,s);
    for(const [a,b] of [[1.94,2.711],[2.711,bank+.27]]){
      const edge=(t:number,y:number):V=>[-.003,y,s*t];
      f.quad(edge(a,-2.36),edge(b,-2.36),edge(b,.081),edge(a,.081),0x8c8169,8);
    }
    f.box(.034,.051,s*(bank+2.71)*.5,.165,.074,bank-2.42,0x948b75,8);
    f.box(.354,-1.215,s*1.72,.924,1.911,.47,0x787462,8);
    f.box(.339,-.56,s*1.431,.948,.303,.21,0x656354,8);
  }
  for(let i=0;i<130;i++){
    const x=-f.random()*9+.39,z=7*(f.random()-.5),h=.118+.29*f.random();
    f.quad([x-.21,-.03,z],[x+.146,-.03,z],[x+.153,h,z+.19],[x-.027,h*.77,z+.23],
      i%3===0?0x9ca050:0x798034,3);
  }
  f.place(slab.x,slab.z,yaw);
  f.box(0,-.196,0,slab.w,.328,slab.d,0x514b42,8);
  for(const u of [-slab.w*.5,slab.w*.5]){
    f.box(u,-.149,0,.146,.351,slab.d,0x8e8070,1);
    f.box(u,-.283,0,.153,.087,slab.d,0x864939,1);
  }
  // Soffit beams and vertical abutments line up with the skew of the bed.
  f.place();
  for(const {x,z,w,y,h,d,ry} of cabrillasAbutments()){
    f.place(x,z,-(ry??0));
    f.box(0,y,0,w,h,d,0x5d5041,8);
    f.box(0,-.489,0,w+.123,.372,.374,0x484039,8);
  }
  f.place();
}
