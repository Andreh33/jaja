import {belowCity} from './geography';
import type { Ground, Piece } from './ground';

function gap(a:Piece,b:Piece){
 const s=a.box.min,t=a.box.max,u=b.box.min,v=b.box.max;
 return Math.max(0,Math.max(s.x-v.x,u.x-t.x,s.y-v.y,u.y-t.y,s.z-v.z,u.z-t.z));
}
const contact=.068;

/** Map the original load paths once. Trim, aerials and shop signs may be
 * carried by a beam, but never hold up a heavier piece of masonry. */
export class Support{
 private readonly parts:Piece[];
 private readonly roots:number[]=[];
 private readonly edges:number[][];
 private readonly parent:Int32Array;
 private readonly strength:Uint8Array;
 private readonly queue:Int32Array;
 private readonly reached:Uint8Array;
 private readonly loose:Uint8Array;
 constructor(ground:Ground){
  const parts=this.parts=ground.pieces;
  const n=parts.length;
  this.parent=new Int32Array(n).fill(-1);
  this.queue=new Int32Array(n);
  this.reached=new Uint8Array(n);
  this.loose=new Uint8Array(n);
  this.edges=Array.from({length:n},()=>[]);
  this.strength=Uint8Array.from(parts,p=>Number(p.part.solid!==false&&!p.part.motion));
  const pivots=new Map(parts.filter(p=>p.part.crane&&!p.part.motion).map(p=>[p.part.crane,p.id]));
  for(const p of parts){
   const {x,y,z,automobile,carrier,fixed}=p.part;
   // An underground shelf needs brackets just like one at street level.
   // Keep the car assembly out of the building graph, even while parked.
   const vehicle=automobile!==undefined||carrier!==undefined;
   const buried=y<-.26&&belowCity(x,z);
   const soil=buried?ground.floor(x,z,y):x < -135.2?ground.floor(x,z,y):0;
   if(fixed||vehicle||p.box.min.y<soil+.153||buried&&p.box.max.y>-.58)this.roots.push(p.id);
   if(fixed||vehicle)continue;
   // Animated crane pieces only depend on the stationary turntable, never
   // on a neighbouring rooftop or a cargo container passing below them.
   if(p.part.crane&&p.part.motion){
    const fixed=pivots.get(p.part.crane);
    if(fixed!==undefined){this.edges[fixed].push(p.id);continue}
   }
   const box=p.box;
   const r=Math.max(p.part.x-box.min.x,p.part.z-box.min.z,box.max.x-p.part.x,box.max.z-p.part.z);
   let nearest=.79,attachment=-1;
   let carrying=0;
   for(const q of ground.local(p.part.x,p.part.z,r+.8)){
    if(q.id===p.id||q.part.carrier!==undefined||q.part.automobile)continue;
    const d=gap(p,q);
    if(q.part.fixed){
     if(buried&&d<contact&&q.part.solid!==false){
      this.edges[q.id].push(p.id);carrying++;
     }
     continue;
    }
    if(buried!==(q.part.y<-.26&&belowCity(q.part.x,q.part.z)))continue;
    if(this.strength[q.id]&&d<nearest){
     nearest=d;attachment=q.id;
    }
    if(d>contact||!this.strength[q.id])continue;
    // A solid wall can carry adjacent trim, braces and floors.
    this.edges[q.id].push(p.id);carrying++;
   }
   if(!carrying&&attachment>=0)this.edges[attachment].push(p.id);
  }
  for(const all of ground.groups.values()){
   if(all.length<2)continue;
   const host=all.find(p=>this.strength[p.id])??all[0];
   for(const o of all)if(o!==host)this.edges[host.id].push(o.id);
  }
  this.flood(true);
  for(let i=0;i<n;i++)if(!this.reached[i])this.loose[i]=1;
 }
 private flood(first:boolean){
  this.reached.fill(0);
  let length=0;
  for(const id of this.roots){
   if(this.parts[id].dead)continue;
   this.reached[id]=1;
   this.queue[length++]=id;
  }
  for(let i=0;i<length;i++){
   const current=this.queue[i];
   for(const other of this.edges[current]){
    if(this.reached[other]||this.parts[other].dead)continue;
    if(first)this.parent[other]=current;
    this.reached[other]=1;
    this.queue[length++]=other;
   }
  }
 }
 /** Existing detached details and other players' old damage are left alone.
  * Only collect components disconnected by the current break. */
 unstable(after:number[]){
  if(!after.length)return [];
  this.flood(false);
  const added:number[]=[];
  const touched=new Set<number>();
  const add=(id:number)=>{
   if(this.loose[id]||this.reached[id]||this.parts[id].dead||touched.has(id))return;
   touched.add(id);added.push(id);
  };
  for(const id of after)for(const child of this.edges[id])add(child);
  for(let i=0;i<added.length;i++){
   for(const child of this.edges[added[i]])add(child);
  }
  return added;
 }
 connected(ids:number[]){
  const set=new Set(ids);
  for(const id of ids){
   let current=this.parent[id];
   while(current>=0){
    if(this.parts[current].dead)set.add(current);
    current=this.parent[current];
   }
  }
  return [...set];
 }
}
