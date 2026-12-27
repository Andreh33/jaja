import { Box3, Frustum, Matrix4, type Mesh, type InstancedMesh, type PerspectiveCamera, type Vector3 } from 'three';
import { field, sector, segments, type Valley } from './data';
import { walls, landmarks } from './access';
import { casaPozoquebrao } from './casa-pozoquebrao';
import type { Masking } from './masking';

type Sector = {body:Mesh; dist:number; trees?:InstancedMesh; foliageInRange?:boolean};
type Wall = {x:number; z:number; u:number; v:number; low:number; top:number; key:number; id:number};
type Rise = (x:number,z:number)=>number;

// Intersect all rays to the eight box corners with ONE intact wall panel.
// The volume hidden by a convex quad is convex, so any failed corner test
// keeps the entire sector. Never stitch two occluders across a doorway.
export function behindPanel(eye:Vector3,box:Box3,p:Wall,low:number,high:number){
  const dx=p.u-p.x,dz=p.v-p.z;
  const ax=eye.x-p.x,az=eye.z-p.z;
  const len=dx*dx+dz*dz;
  const origin=ax*dz-az*dx;
  if(origin*origin<len*.09 || len<1)return false;
  const side=origin<0?-1:1;
  const dist=origin*side;
  const at=ax*dx+az*dz;
  const margin=.005*len+.03;
  for(let i=0;i<4;i++){
    const x=(i&1?box.max.x:box.min.x)-eye.x;
    const z=(i&2?box.max.z:box.min.z)-eye.z;
    const depth=(z*dx-x*dz)*side;
    if(depth<=dist+.06)return false;
    const t=dist/depth;
    const along=at+t*(x*dx+z*dz);
    if(along<=margin||along>=len-margin)return false;
    if(eye.y+t*(box.min.y-eye.y)<=low || eye.y+t*(box.max.y-eye.y)>=high)return false;
  }
  return true;
}

export function streetVisibility(data:Valley,visible:ReadonlyMap<number,Sector>,masks:Masking,rise:Rise,
  terrainRange:(box:Box3,key?:object)=>void){
  const clip=new Frustum(),pv=new Matrix4(),box=new Box3();
  const candidates:Wall[]=[],panels:Wall[]=[];
  let lastX=Infinity,lastZ=Infinity;
  // Only short-range walls can subtend an entire 80 m block. Build once
  // per camera neighbourhood, retaining nothing from unloaded tiles.
  function gather(x:number,z:number){
    candidates.length=0;lastX=x;lastZ=z;
    for(let i=field(x)-1;i<=field(x)+1;i++)for(let j=field(z)-1;j<=field(z)+1;j++){
      const key=sector(i,j),rows=data.tiles[key]?.[0];
      if(!rows)continue;
      for(const row of rows){
        const id=row[4],xy=row[6];
        if(row[1]>=4||landmarks.has(id)||casaPozoquebrao(id)||row[0]<230)continue;
        segments(row,(a,b)=>{
          const x0=xy[2*a]*.01,x1=xy[2*b]*.01,z0=xy[2*a+1]*.01,z1=xy[2*b+1]*.01;
          if(Math.min(x0,x1)>x+32||Math.max(x0,x1)<x-32||
             Math.min(z0,z1)>z+32||Math.max(z0,z1)<z-32)return;
          walls(row,a,b,(x,z,u,v,low,top)=>{
            if(low===0&&(u-x)**2+(v-z)**2>5)candidates.push({key,id,x,z,u,v,low,top});
          });
        });
      }
    }
  }
  const spans=new Float32Array(24*2);
  return function occlusion(camera:PerspectiveCamera){
    if(!visible.size)return;
    const eye=camera.position;
    const onTerrain=eye.y>-.72&&(eye.x>350||eye.x< -500||Math.abs(eye.z)>1000);
    const active=onTerrain&&eye.x>900&&eye.y>.28&&eye.y<14;
    panels.length=0;
    clip.setFromProjectionMatrix(pv.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
    if(active){
      if((eye.x-lastX)**2+(eye.z-lastZ)**2>36)gather(eye.x,eye.z);
      for(const p of candidates){
        const dx=p.u-p.x,dz=p.v-p.z,ax=eye.x-p.x,az=eye.z-p.z;
        const length=dx*dx+dz*dz;
        const t=Math.max(0,Math.min(1,(ax*dx+az*dz)/length));
        const d2=(ax-dx*t)**2+(az-dz*t)**2;
        if(d2>400||d2>length*2||d2<.09||masks.has(p.id))continue;
        const sector=visible.get(p.key);
        if(!sector?.body.visible||!sector.body.castShadow)continue;
        // The shader offsets both ends of a wall by the local terrain.
        // Inscribe a rectangle in the slanted panel, with a seam guard.
        const h0=rise(p.x,p.z),h1=rise(p.u,p.v);
        const lo=Math.max(h0,h1)+p.low+.055,hi=Math.min(h0,h1)+p.top-.065;
        if(eye.y<lo||eye.y>hi)continue;
        spans[panels.length*2]=lo;spans[panels.length*2+1]=hi;
        panels.push(p);
        if(panels.length===24)break;
      }
    }
    for(const patch of visible.values()){
      const mesh=patch.body;
      // Trees share a unit crown but each sector has independent instances.
      // Reserve the gust envelope and lift the batch by the actual terrain.
      // Only change frustum rejection, keeping the quality distance in charge.
      const trees=patch.trees;
      if(trees){
        trees.visible=patch.foliageInRange!==false;
        trees.frustumCulled=!onTerrain;
        if(onTerrain&&!trees.castShadow&&trees.visible){
          if(!trees.boundingBox)trees.computeBoundingBox();
          box.copy(trees.boundingBox!).expandByScalar(.7);
          terrainRange(box,trees);
          trees.visible=clip.intersectsBox(box);
        }
      }
      // Near and shadow-casting geometry stays available to every pass.
      mesh.visible=true;
      // Three's flat bounding sphere ignores the terrain vertex offset.
      // Keep neighbouring blocks for shadows, test the rest in terrain space.
      mesh.frustumCulled=!onTerrain;
      if(mesh.castShadow||!onTerrain||patch.dist<125)continue;
      const geometry=mesh.geometry;
      if(!geometry.boundingBox)geometry.computeBoundingBox();
      if(geometry.boundingBox!.isEmpty())continue;
      box.copy(geometry.boundingBox!).expandByScalar(.24);
      terrainRange(box,mesh.geometry);
      if(!clip.intersectsBox(box)){mesh.visible=false;continue}
      for(let j=0;j<panels.length;j++){
        if(behindPanel(eye,box,panels[j],spans[j*2],spans[j*2+1])){
          mesh.visible=false;
          break;
        }
      }
    }
  };
}
