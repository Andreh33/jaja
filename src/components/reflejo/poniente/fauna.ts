import * as T from 'three';
import type {Body,Ground} from '../ground';
import {contact} from './fauna-shadow';
import {model} from './fauna-model';
import {skeleton} from './fauna-rig';
import {colonies} from './fauna-roam';

// Fine streaks stay in the local coordinates of the coat as the legs flex.
function nap(){
 const side=128,pixels=new Uint8Array(side*side*4);
 let seed=81244;
 const sample=()=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)/4294967296);
 for(let y=0;y<side;y++){
  let last=0;
  for(let x=0;x<side;x++){
   const k=(y*side+x)*4;
   last=.59*last+.41*sample();
   pixels[k]=pixels[k+1]=pixels[k+2]=139+last*116;
   pixels[k+3]=255;
  }
 }
 const map=new T.DataTexture(pixels,side,side);
 map.wrapS=map.wrapT=T.RepeatWrapping;
 map.magFilter=T.LinearFilter;
 map.minFilter=T.LinearMipmapLinearFilter;
 map.generateMipmaps=true;
 map.needsUpdate=true;
 return map;
}

export function wildlife(scene:T.Scene,ground:Ground){
 const models={rabbit:model('rabbit'),ibex:model('ibex'),partridge:model('partridge')};
 let vertices=0,triangles=0;
 const animals=colonies(ground),pose=skeleton();
 const ranges=animals.map(animal=>{
  const mesh=models[animal.kind],offset=vertices;
  vertices+=mesh.bone.length;
  triangles+=mesh.indices.length;
  return {animal,mesh,offset,visible:false};
 });
 const vertex=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const normal=new T.BufferAttribute(new Float32Array(vertices*3),3).setUsage(T.DynamicDrawUsage);
 const index=new T.BufferAttribute(new Uint32Array(triangles),1).setUsage(T.DynamicDrawUsage);
 const colour=new T.BufferAttribute(new Float32Array(vertices*3),3);
 const uv=new T.BufferAttribute(new Float32Array(vertices*2),2);
 for(const {animal,mesh,offset} of ranges){
  const weight=.98+.11*Math.cos(animal.phase);
  for(let i=0,k=0;i<mesh.bone.length;i++,k+=3){
   const x=mesh.position[k],y=mesh.position[k+1],z=mesh.position[k+2];
   uv.setXY(offset+i,x*2.7+z*4.2+y*.65,y*6.4+x*3.1-z*.73);
   colour.setXYZ(offset+i,mesh.color[k]*weight,mesh.color[k+1]*weight,mesh.color[k+2]*weight);
  }
 }
 const geometry=new T.BufferGeometry();
 geometry.setIndex(index);
 geometry.setAttribute('position',vertex);
 geometry.setAttribute('normal',normal);
 geometry.setAttribute('color',colour);
 geometry.setAttribute('uv',uv);
 geometry.boundingSphere=new T.Sphere(new T.Vector3(-178,22,44),133);
 const map=nap();
 const mat=new T.MeshStandardMaterial({map,vertexColors:true,roughness:.89});
 const batch=new T.Mesh(geometry,mat);
 batch.name='Fauna de la sierra';
 batch.visible=false;
 batch.castShadow=batch.receiveShadow=true;
 scene.add(batch);
 const shadows=contact(scene,animals.length);
 const forward=new T.Vector3();

 // One opaque draw, including all hooves, eyes and feathers. Index changes
 // only at a visibility boundary. Upload just the moving vertex ranges.
 return {
  update(dt:number,time:number,body:Body,camera:T.PerspectiveCamera,night:number,wet:number){
   const eye=camera.position;
   camera.getWorldDirection(forward);
   vertex.clearUpdateRanges();normal.clearUpdateRanges();
   let rebuild=false,active=0;
   for(const range of ranges){
    const {animal:a,mesh,offset}=range;
    const dx=a.x-eye.x,dy=a.y-eye.y,dz=a.z-eye.z;
    const d2=dx*dx+dy*dy+dz*dz;
    const reach=a.range+(range.visible?3:0);
    if(d2<(a.range+9)**2)a.step(Math.min(dt,.1),body,ground,animals,night,wet);
    const visible=d2<reach*reach&&(d2<144||dx*forward.x+dy*forward.y+dz*forward.z> -4);
    if(range.visible!==visible){range.visible=visible;rebuild=true;}
    if(!visible)continue;
    active++;
    const bones=pose(a,time,wet);
    shadows.add(a,bones,d2);
    for(let i=0,k=0;i<mesh.bone.length;i++,k+=3){
     const m=bones[mesh.bone[i]].elements;
     const x=mesh.position[k],y=mesh.position[k+1],z=mesh.position[k+2];
     const nx=mesh.normal[k],ny=mesh.normal[k+1],nz=mesh.normal[k+2];
     vertex.setXYZ(offset+i,m[0]*x+m[4]*y+m[8]*z+m[12],
      m[1]*x+m[5]*y+m[9]*z+m[13],m[2]*x+m[6]*y+m[10]*z+m[14]);
     normal.setXYZ(offset+i,m[0]*nx+m[4]*ny+m[8]*nz,
      m[1]*nx+m[5]*ny+m[9]*nz,m[2]*nx+m[6]*ny+m[10]*nz);
    }
    vertex.addUpdateRange(offset*3,mesh.position.length);
    normal.addUpdateRange(offset*3,mesh.position.length);
   }
   if(rebuild){
    let n=0;
    for(const {visible,offset,mesh} of ranges){
     if(!visible)continue;
     for(let i=0;i<mesh.indices.length;i++)index.array[n++]=offset+mesh.indices[i];
    }
    index.clearUpdateRanges();
    if(n){index.addUpdateRange(0,n);index.needsUpdate=true;}
    geometry.setDrawRange(0,n);
   }
   shadows.finish();
   batch.visible=active>0;
   if(active)vertex.needsUpdate=normal.needsUpdate=true;
   mat.roughness=.89-.24*wet;
  },
  dispose(){
   shadows.dispose();
   batch.removeFromParent();
   geometry.dispose();map.dispose();mat.dispose();
  }
 };
}
