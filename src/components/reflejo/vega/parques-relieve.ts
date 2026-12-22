import * as T from 'three';
import type {Pair} from './parques-plano';

const {ceil,floor,min,max,hypot}=Math;
// contours.ts interpolates a 10 m texture in world coordinates. Put
// matching sections into every course of the same fence or balustrade.
export function sections(origin:Pair,a:Pair,b:Pair){
 const length=hypot(b[0]-a[0],b[1]-a[1]);
 const marks=[0,1];
 for(const axis of [0,1]){
  const u=origin[axis]+a[axis],v=origin[axis]+b[axis];
  for(let k=10*(floor(min(u,v)/10)+1);k<max(u,v);k+=10)marks.push((k-u)/(v-u));
 }
 marks.sort((a,b)=>a-b);
 const out=[0];
 for(const end of marks){
  const start=out[out.length-1],run=length*(end-start);
  if(run<.001)continue;
  const n=ceil(run/3.6);
  for(let j=1;j<=n;j++)out.push(start+(end-start)*j/n);
 }
 out[out.length-1]=1;
 return out;
}

// Clip convex pieces of a triangulated lawn or pond on the same lattice.
// In particular no diagonal of Montijo's grass can span an entire park.
export function surface(points:Pair[],origin:Pair,step=5){
 const vertices:number[]=[],normals:number[]=[],index:number[]=[];
 const ids=new Map<string,number>();
 const node=([x,z]:Pair)=>{
  const key=Math.round(x*1e5)+','+Math.round(z*1e5);
  const known=ids.get(key);
  if(known!==undefined)return known;
  const id=vertices.length/3;
  ids.set(key,id);vertices.push(x,0,z);normals.push(0,1,0);return id;
 };
 function emit(polygon:Pair[]){
  const [a,...rest]=polygon;
  for(let i=1;i<rest.length;i++){
   const b=rest[i-1],c=rest[i];
   const area=(b[0]-a[0])*(c[1]-a[1])-(c[0]-a[0])*(b[1]-a[1]);
   if(Math.abs(area)<1e-6)continue;
   if(area<0)index.push(node(a),node(b),node(c));
   else index.push(node(a),node(c),node(b));
  }
 }
 function strips(polygon:Pair[],axis:number,draw:(p:Pair[])=>void){
  const values=polygon.map(p=>p[axis]);
  const hi=max(...values)+origin[axis];
  for(let grid=step*(floor((min(...values)+origin[axis])/step)+1);grid<hi;grid+=step){
   const cut=grid-origin[axis],left:Pair[]=[],right:Pair[]=[];
   let a=polygon[polygon.length-1];
   for(const b of polygon){
    if((a[axis]<cut)!==(b[axis]<cut)){
     const t=(cut-a[axis])/(b[axis]-a[axis]);
     const p:Pair=[a[0]+t*(b[0]-a[0]),a[1]+t*(b[1]-a[1])];
     p[axis]=cut;
     left.push(p);right.push(p);
    }
    (b[axis]<cut?left:right).push(b);a=b;
   }
   if(left.length>2)draw(left);
   polygon=right;
  }
  if(polygon.length>2)draw(polygon);
 }
 const faces=T.ShapeUtils.triangulateShape(points.map(([x,z])=>new T.Vector2(x,z)),[]);
 for(const face of faces)strips(face.map(i=>points[i]),0,row=>strips(row,1,emit));
 const g=new T.BufferGeometry();
 g.setAttribute('position',new T.Float32BufferAttribute(vertices,3));
 g.setAttribute('normal',new T.Float32BufferAttribute(normals,3));
 g.setIndex(index);
 return g;
}
