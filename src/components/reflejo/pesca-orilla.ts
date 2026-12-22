import {riversReady,type Rivers} from './vega/cauces';
import {aguaDePesca} from './vega/ribera';

export type Bank={x:number;z:number;y:number};
export type Shore={lake:boolean;yaw:number;gap:number};
type Edge={x:number;z:number;u:number;v:number;length:number;radius:number};
const {floor,ceil,min,max,hypot,sin,cos,atan2}=Math;
const cell=(n:number)=>floor(n/32);
const key=(i:number,j:number)=>2048*i+j;
const reach=6.7;
let cached:{source:Rivers;grid:Map<number,Edge[]>}|undefined;

// Index just the two playable shores. A 32 m bin covers the nearest point
// on each segment plus the walkable strip on either side. A map cell away
// from a bank never invokes the polygon-with-islands water test.
function shores(source:Rivers){
 if(cached?.source===source)return cached.grid;
 const grid=new Map<number,Edge[]>();
 function line(points:number[],radius:number){
  for(let k=0;k<points.length-(radius?2:0);k+=2){
   const j=(k+2)%points.length;
   const x=points[k]*.1,z=points[k+1]*.1,dx=points[j]*.1-x,dz=points[j+1]*.1-z;
   const length=hypot(dx,dz);if(length<.01)continue;
   const section:Edge={x,z,u:dx/length,v:dz/length,length,radius};
   const count=ceil(length/36),pad=radius+reach;
   for(let q=0;q<count;q++){
    const a=x+dx*q/count,b=z+dz*q/count;
    for(let i=cell(a+min(0,dx/count)-pad);i<=cell(a+max(0,dx/count)+pad);i++)
     for(let j=cell(b+min(0,dz/count)-pad);j<=cell(b+max(0,dz/count)+pad);j++){
      const id=key(i,j),bin=grid.get(id);
      if(!bin)grid.set(id,[section]);
      else if(bin[bin.length-1]!==section)bin.push(section);
     }
   }
  }
 }
 for(const [name,kind,width,outline,holes] of source.rows){
  if(kind===1&&source.names[name]==='Río Guadiana')line(outline,width*.037);
  if(kind===4&&source.names[name]==='Embalse de los Canchales'){
   line(outline,0);
   for(const island of holes??[])line(island,0);
  }
 }
 cached={source,grid};
 return grid;
}

function find(x:number,z:number,edges:Edge[]|undefined):Shore|undefined{
 if(!edges)return;
 let gap=reach,yaw=0,found=false,lake=false;
 for(const e of edges){
  const a=x-e.x,b=z-e.z,t=min(e.length,max(0,a*e.u+b*e.v));
  const dx=a-e.u*t,dz=b-e.v*t,dist=hypot(dx,dz)-e.radius;
  if(dist<0||dist>=gap)continue;
  gap=dist;yaw=atan2(dx,dz);lake=!e.radius;found=true;
 }
 if(!found||aguaDePesca(x,z))return;
 // At mouths and tight bends the geometric normal may hit a spit.
 for(const turn of [0,.49,-.49,1.08,-1.08,Math.PI]){
  const a=yaw+turn,u=sin(a),v=cos(a);
  if(aguaDePesca(x-u*(gap+1.45),z-v*(gap+1.45))&&aguaDePesca(x-u*(gap+5.33),z-v*(gap+5.33)))
   return {lake,yaw:a,gap};
 }
}

export function landing(){
 let x=Infinity,z=Infinity,spot:Shore|undefined;
 return (b:Bank,force=false)=>{
  const data=riversReady();
  if(!data||b.y<-.12||b.y>.421)return;
  if(!force&&(x-b.x)**2+(z-b.z)**2<.35**2)return spot;
  x=b.x;z=b.z;
  spot=find(x,z,shores(data).get(key(cell(x),cell(z))));
  return spot;
 };
}

// Only run on release. The fly must touch down on a continuous stretch
// of water leading back to shore. Clamp lateral aim before clipping range.
export function castAt(b:Bank,s:Shore,yaw:number,power:number,range=1){
 const offset=atan2(sin(yaw-s.yaw),cos(yaw-s.yaw));
 const aim=s.yaw+min(.635,max(-.635,offset));
 for(const a of [aim,s.yaw]){
  const u=sin(a),v=cos(a);
  const wet=(r:number)=>aguaDePesca(b.x-r*u,b.z-r*v);
  let lip=s.gap+.18;
  while(lip<s.gap+3.1&&!wet(lip))lip+=.375;
  if(lip>=s.gap+3.1)continue;
  const goal=lip+4.49+power*range*(s.lake?16.84:8.51);
  let far=lip;
  while(far<goal){
   const next=min(goal,far+.78);
   if(!wet(next))break;
   far=next;
  }
  if(far>=lip+3.57)return {yaw:a,far,lip:lip+.518};
 }
 return;
}
