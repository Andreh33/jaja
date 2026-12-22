import * as T from 'three';

type Point=[number,number,number];
const unit=new T.BoxGeometry();

/** One indexed vertex-colour draw per independently animated assembly. */
export function assembly(){
 const position:number[]=[],normal:number[]=[],color:number[]=[],index:number[]=[];
 const tint=new T.Color();
 function put(geo:T.BufferGeometry,x:number,y:number,z:number,hex:number,w=1,h=1,d=1){
  const first=position.length/3;
  const p=geo.attributes.position,n=geo.attributes.normal;
  tint.setHex(hex);
  for(let i=0;i<p.count;i++){
   position.push(x+p.getX(i)*w,y+p.getY(i)*h,z+p.getZ(i)*d);
   normal.push(n.getX(i),n.getY(i),n.getZ(i));
   color.push(tint.r,tint.g,tint.b);
  }
  if(geo.index)for(const id of geo.index.array)index.push(first+id);
  else for(let i=0;i<p.count;i++)index.push(first+i);
  if(geo!==unit)geo.dispose();
 }
 function bar(a:Point,b:Point,r:number,hex:number,n=7,tip=r){
  const axis=new T.Vector3(...b).sub(new T.Vector3(...a));
  const len=axis.length();if(len<1e-8)return;
  axis.multiplyScalar(1/len);
  const right=new T.Vector3(Math.abs(axis.y)>.9?1:0,Math.abs(axis.y)>.9?0:1,0).cross(axis).normalize();
  const forward=new T.Vector3().crossVectors(axis,right);
  const first=position.length/3,normalSlope=(r-tip)/len;
  tint.setHex(hex);
  for(let k=0;k<n;k++){
   const c=Math.cos(k*2*Math.PI/n),s=Math.sin(k*2*Math.PI/n);
   const x=c*right.x+s*forward.x,y=c*right.y+s*forward.y,z=c*right.z+s*forward.z;
   position.push(a[0]+r*x,a[1]+r*y,a[2]+r*z,b[0]+tip*x,b[1]+tip*y,b[2]+tip*z);
   for(let j=0;j<2;j++){
    normal.push(x+axis.x*normalSlope,y+axis.y*normalSlope,z+axis.z*normalSlope);
    color.push(tint.r,tint.g,tint.b);
   }
   const i=first+2*k,v=k+1===n?first:i+2;
   index.push(i,v,v+1,i,v+1,i+1);
  }
  for(let k=0;k<2;k++){
   const base=position.length/3,d=k?1:-1;
   for(let j=0;j<n;j++){
    const ptr=(first+2*j+k)*3;
    position.push(position[ptr],position[ptr+1],position[ptr+2]);normal.push(d*axis.x,d*axis.y,d*axis.z);
    color.push(tint.r,tint.g,tint.b);
    if(j>=2)index.push(base,base+j-k,base+j-1+k);
   }
  }
 }
 function box(x:number,y:number,z:number,w:number,h:number,d:number,hex:number){
  put(unit,x,y,z,hex,w,h,d);
 }
 function ring(x:number,y:number,z:number,r:number,t:number,hex:number,n=32){
  put(new T.TorusGeometry(r,t,6,n).rotateX(Math.PI/2),x,y,z,hex);
 }
 function mesh(name:string,roughness=.51,metalness=.16){
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(position,3));
  geo.setAttribute('normal',new T.Float32BufferAttribute(normal,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(index);
  const m=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,roughness,metalness}));
  m.name=name;m.receiveShadow=true;
  return m;
 }
 return {put,bar,box,ring,mesh,get vertices(){return position.length/3},get indexCount(){return index.length}};
}

export function recycle(root:T.Group){
 const geo=new Set<T.BufferGeometry>(),mats=new Set<T.Material>();
 root.traverse(o=>{
  if(!(o instanceof T.Mesh))return;
  if(o instanceof T.InstancedMesh)o.dispose();
  geo.add(o.geometry);
  for(const mat of Array.isArray(o.material)?o.material:[o.material])mats.add(mat);
 });
 geo.forEach(g=>g.dispose());
 mats.forEach(m=>m.dispose());
 root.removeFromParent();root.clear();
}
