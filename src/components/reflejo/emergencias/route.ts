import * as T from 'three';
import type {Valley} from '../vega/data';
import {guideTo} from '../vega/map-route';

type Point={x:number;z:number};
const {hypot,min,max}=Math;
const gap=(p:Point,q:Point)=>hypot(q.x-p.x,q.z-p.z);
type Node=Point&{links:Node[]};

// Build only the incident's neighbourhood. The packed survey uses decimetres.
// Follow the continuation closest to the current heading at each fork.
function town(site:Point,network:Valley['network']){
 const nodes=new Map<number,Node>();
 function node(x:number,z:number){
  const k=x*1e6+z;
  let p=nodes.get(k);if(!p)nodes.set(k,p={x:x/10,z:z/10,links:[]});
  return p;
 }
 let pick:{a:Node;b:Node;stop:Point}|undefined,limit=28;
 for(const [,,kind,xy] of network){
  if(kind===2)continue;
  for(let i=2;i<xy.length;i+=2){
   const x=xy[i],z=xy[i+1],u=xy[i-2],v=xy[i-1];
   if(Math.min(x,u)>site.x*10+1580||Math.max(x,u)<site.x*10-1580||
    Math.min(z,v)>site.z*10+1580||Math.max(z,v)<site.z*10-1580)continue;
   const a=node(u,v),b=node(x,z);if(a===b)continue;
   a.links.push(b);b.links.push(a);
   const dx=b.x-a.x,dz=b.z-a.z;
   const f=max(0,min(1,((site.x-a.x)*dx+(site.z-a.z)*dz)/(dx*dx+dz*dz)));
   const stop={x:a.x+dx*f,z:a.z+dz*f};
   const distance=gap(stop,site)+(kind===3?4:0);
   if(distance<limit){pick={a,b,stop};limit=distance}
  }
 }
 if(!pick)return;
 const {a,b,stop}=pick;
 function trace(start:Node,prev:Node){
  const out=[stop],seen=new Set<Node>([prev]);let p=start,total=0;
  while(total<110&&!seen.has(p)){
   seen.add(p);
   if(gap(out[out.length-1],p)>.7){total+=gap(out[out.length-1],p);out.push(p)}
   let next:Node|undefined,score=-.52;
   for(const q of p.links){
    if(seen.has(q))continue;
    const c=((q.x-p.x)*(p.x-prev.x)+(q.z-p.z)*(p.z-prev.z))/(gap(q,p)*gap(p,prev));
    if(c>score){score=c;next=q}
   }
   if(!next)break;
   prev=p;p=next;
  }
  return out;
 }
 return [trace(a,b),trace(b,a)];
}

function district(site:Point,raised:boolean){
 const route=guideTo(site,[],raised);
 const paths:Point[][]=[];
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;
  const r=route({x:site.x+103*Math.cos(a),z:site.z+103*Math.sin(a)});
  if(r.direct)continue;
  const line=r.line.slice(1,-1).reverse();
  if(gap(line[0],site)>26)continue;
  const out=[line[0]];
  for(const p of line)if(gap(out[out.length-1],p)>1)out.push(p);
  if(gap(out[0],out[out.length-1])<35)continue;
  paths.push(out);
 }
 let best=-1,pair:Point[][]|undefined;
 for(const a of paths)for(const b of paths){
  const ux=a[1].x-a[0].x,uz=a[1].z-a[0].z;
  const score=1-(ux*(b[1].x-b[0].x)+uz*(b[1].z-b[0].z))/(gap(a[1],a[0])*gap(b[1],b[0]));
  if(score>best){best=score;pair=[a,b]}
 }
 return pair;
}
export function approach(site:Point,network:Valley['network'],raised=false){
 const roads=site.x>350?town(site,network):district(site,raised);
 if(!roads)return;
 const curves=roads.map(line=>{
  if(line.length<2)return;
  // Limit the radius at junctions instead of cutting through corner buildings.
  const path=[new T.Vector3(line[0].x,0,line[0].z)];
  for(let i=1;i<line.length;i++){
   const p=line[i],q=line[i-1],d=gap(p,q);
   const n=Math.ceil(d/5);
   for(let j=1;j<=n;j++)path.push(new T.Vector3(q.x+(p.x-q.x)*j/n,0,q.z+(p.z-q.z)*j/n));
  }
  return new T.CatmullRomCurve3(path);
 }).filter((p):p is T.CatmullRomCurve3=>!!p&&p.getLength()>29);
 if(!curves.length)return;
 return curves;
}
