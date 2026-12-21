// The road, its verges and the grade cut all share the same chainage in metres.
export const clamp01=(a:number)=>Math.max(0,Math.min(a,1));
export function ease(lo:number,hi:number,v:number){
 const t=clamp01((v-lo)/(hi-lo));
 return t*t*(3-2*t);
}
export const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
type Point=readonly [number,number];
type Span={x:number;z:number;dx:number;dz:number;len:number;at:number};
const bin=(x:number)=>Math.floor(x/10);
function trail(knots:Point[],margin:number){
 const bins=new Map<number,Span[]>(),spans:Span[]=[];
 let [x,z]=knots[0],length=0;
 for(let i=0;i<knots.length-1;i++){
  const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(knots.length-1,i+2)];
  const count=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1]));
  for(let j=1;j<=count;j++){
   const t=j/count;
   const curve=(k:number)=>mix(b[k],c[k],t*t*(3-2*t))+.5*t*(1-t)*((1-t)*(c[k]-a[k])-t*(d[k]-b[k]));
   const u=curve(0),v=curve(1),len=Math.hypot(u-x,v-z);
   const span={x,z,dx:(u-x)/len,dz:(v-z)/len,len,at:length};
   for(let p=bin(Math.min(u,x)-margin);p<=bin(Math.max(u,x)+margin);p++){
    for(let q=bin(Math.min(v,z)-margin);q<=bin(Math.max(v,z)+margin);q++){
     const key=p*256+q;
     if(!bins.has(key))bins.set(key,[]);
     bins.get(key)!.push(span);
    }
   }
   length+=len;spans.push(span);x=u;z=v;
  }
 }
 function at(distance:number,lateral=0){
  const s=spans.find(s=>s.at+s.len>=distance)??spans[spans.length-1];
  const d=Math.min(s.len,Math.max(0,distance-s.at));
  return {x:s.x+d*s.dx-lateral*s.dz,z:s.z+d*s.dz+lateral*s.dx,dx:s.dx,dz:s.dz};
 }
 function near(x:number,z:number){
  let square=margin*margin,at=0,sign=1;
  const spans=bins.get(bin(x)*256+bin(z));
  if(spans)for(const s of spans){
   const u=x-s.x,v=z-s.z;
   const d=Math.min(s.len,Math.max(0,s.dx*u+s.dz*v));
   const dist=(u-d*s.dx)**2+(v-d*s.dz)**2;
   if(dist<square){
    square=dist;at=s.at+d;sign=s.dx*v-s.dz*u<0?-1:1;
   }
  }
  return {distance:Math.sqrt(square),sign,at};
 }
 return {near,at,length};
}

// Start on the axis of the last city street. A long coastal bend precedes
// the two tighter switchbacks, with braking room before each apex.
export const road=trail([
 [-135.5,87],[-146,87],[-155,93],[-159,116],[-170,139],[-188,146],
 [-204,139],[-208,126],[-199,113],[-181,102],[-168,79],
 [-173,67],[-184,68],[-197,79],[-209,72],[-209,58],[-198,50],[-187,49]
],14);

export const turnout={x:-187.9,z:49.35,radius:6.25} as const;

// The summit road flattens where it fans into the cable terminus.
export function grade(at:number){
 // Reduce grade on the inside of the two tight bends. Keep the outside
 // tyre of a car clear of a step across the camber, even at full lock.
 const shorten=(d:number)=>d-7.2*ease(186,214,d)-6.4*ease(218,240,d)-3.4*ease(236,256,d);
 const run=shorten(road.length)-16,dist=Math.max(0,Math.min(run,shorten(at)-6));
 const shoulder=12;
 const ramp=(s:number)=>s*s/(2*shoulder);
 return 32*(dist<shoulder?ramp(dist):dist>run-shoulder?run-shoulder-ramp(run-dist):dist-shoulder/2)/(run-shoulder);
}

export const ridgeTrail=trail([
 [-135.5,12],[-145,12],[-155,20],[-162,37],[-167,49],[-177,50],[-184,46],[-187,40]
],8);
export const quarryPath=trail([
 [-164,-67.5],[-167,-61],[-170,-55],[-175,-52],[-181,-52]
],7);

export const lowerTrail=trail([
 [-155,-76],[-152,-69],[-147.2,-64.7],[-140.3,-59],[-139.3,-47],[-142,-36],[-135.5,-31]
],7);
