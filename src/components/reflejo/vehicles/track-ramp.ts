import {BufferGeometry, Color, Float32BufferAttribute, Mesh, MeshStandardMaterial, type Scene} from 'three';
import {strip,practiceSurface} from './practice';

// Baked markings use the surface profile itself. No decals suspended
// above the transition and no per-frame material/geometry allocations.
export function practiceTrack(scene:Scene){
 const positions:number[]=[],colors:number[]=[],indices:number[]=[];
 const c=new Color();
 function point(u:number,v:number,h:number,tint:number){
  const y=practiceSurface(strip.x+u,strip.z+v);
  positions.push(u,y+h,v);c.setHex(tint);colors.push(c.r,c.g,c.b);
 }
 function patch(x0:number,x1:number,a:number,b:number,h:number,tint:number){
  const base=positions.length/3;
  point(x0,a,h,tint);point(x0,b,h,tint);point(x1,b,h,tint);point(x1,a,h,tint);
  indices.push(base,base+1,base+2,base,base+2,base+3);
 }
 const cols=[-4.799,-3.4,3.4,4.799];
 for(let z=-85;z<85;z++){
  for(let k=0;k<3;k++)patch(cols[k],cols[k+1],z,z+1,0,k===1?0x474a4a:0x626664);
  for(const s of [-1,1]){
   const x=s*3.2;
   patch(x-.11,x+.11,z,z+1,.014,Math.floor(z/2)%2?0xf3eadd:0xb94625);
   if(Math.abs(z)<14&&Math.abs(z)>3&&Math.abs(z)%4===0){
    for(let i=0;i<9;i++){
     const a=Math.min(s*.25*i,s*.25*(i+1)),v=z+Math.sign(z)*i*.11;
     patch(a,a+.26,v,v+.34,.028,0xffbb39);
    }
   }
   if(Math.abs(z)>15&&z%5===0)patch(s*2.7-.41,s*2.7+.41,z,z+.10,.01,0xdedacc);
  }
  if(Math.abs(z)>15&&z%6===0)patch(-.052,.052,z,z+2,.014,0xeeece5);
 }
 const geo=new BufferGeometry();
 geo.setAttribute('position',new Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new Float32BufferAttribute(colors,3));geo.setIndex(indices);geo.computeVertexNormals();
 const mat=new MeshStandardMaterial({roughness:.89,vertexColors:true});
 const mesh=new Mesh(geo,mat);mesh.name='Vegas Bajas · Pista de saltos';
 mesh.position.set(strip.x,0,strip.z);mesh.receiveShadow=true;scene.add(mesh);
 return ()=>{mesh.removeFromParent();geo.dispose();mat.dispose()};
}
