import * as T from 'three';
type Spot=[x:number,z:number,radiusX:number,radiusZ:number];

// One translucent draw for all contact shadows in a small arrangement.
// Fade out before the rim to avoid a hard black disk on pale paving.
export function apoyo(...points:Spot[]){
 const positions:number[]=[],colors:number[]=[],faces:number[]=[];
 const steps=16;
 for(const [x,z,rx,rz] of points){
  const center=positions.length/3;
  positions.push(x,.011,z);colors.push(.039,.025,.017,.41);
  for(let k=0;k<steps;k++){
   const a=k*Math.PI*2/steps;
   positions.push(x+rx*Math.sin(a),.011,z+rz*Math.cos(a));colors.push(.039,.025,.017,0);
   faces.push(center,center+1+k,center+1+(k+1)%steps);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(colors,4));
 geo.setIndex(faces);
 const m=new T.MeshBasicMaterial({transparent:true,vertexColors:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
 return new T.Mesh(geo,m);
}
