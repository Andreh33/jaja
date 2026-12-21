import * as T from 'three';
import { reflectionLayer } from './shopglass';
import { canal, liftAngle, desk, dist, type Body } from './ground';
import type { Place } from './city';

export function controlAt(body:Body){
 if(body.y>3)return '';
 if(dist(body,desk)<3.6)return 'maqueta';
 if(Math.abs(body.x)<5.4&&Math.min(Math.abs(body.z-canal.near),Math.abs(body.z-canal.far))<4.2)return 'muelle';
 return '';
}
export function lock(scene:T.Scene,places:Place[]){
 const frame=new T.Group();
 scene.add(frame);
 const box=new T.BoxGeometry(),round=new T.CylinderGeometry(.5,.5,1,16);
 const all:T.InstancedMesh[]=[];
 const palette=new T.MeshStandardMaterial({metalness:.26,roughness:.48});
 const enamel=new T.MeshStandardMaterial({color:'#ffbd34',emissive:'#ff6814',emissiveIntensity:1.75});
 const iron='#17515c', brass='#e3a34b',ivory='#fff4c9',tar='#142c37';
 // The miniatures and both leaves share hinge transforms.
 type Unit=[number,number,number,number,number,number,string,number?];
 function pack(parent:T.Group,rows:Unit[],cylinder=false,glow=false){
  const mesh=new T.InstancedMesh(cylinder?round:box,glow?enamel:palette,rows.length);
  const local=new T.Object3D();
  rows.forEach(([x,y,z,w,h,d,color,angle],i)=>{
   local.position.set(x,y,z);
   local.scale.set(w,h,d);
   local.rotation.z=angle??0;
   local.updateMatrix();
   mesh.setMatrixAt(i,local.matrix);
   mesh.setColorAt(i,new T.Color(color));
  });
  mesh.castShadow=mesh.receiveShadow=true;
  all.push(mesh);parent.add(mesh);
 }
 function draw(scale:number,parent:T.Group){
 const root=new T.Group();
 root.scale.setScalar(scale);parent.add(root);
 const leaves:T.Group[]=[];
 for(const sign of [1,-1]){
  const pivot=new T.Group();
  pivot.position.z=-sign*7.5;
  root.add(pivot);leaves.push(pivot);
  const rows:Unit[]=[];
  for(let i=0;i<15;i++){
   rows.push([0,-.077,(i+.5)*.5*sign,4.4,.155,.48,i%2?'#a5643f':'#bd8055']);
   if(i%2===0)rows.push([0,.004,(i+.5)*.5*sign,.093,.01,.41,ivory]);
  }
  for(const s of [-1,1]){
   const x=s*2.08;
   rows.push([x,-.21,sign*3.74,.22,.46,7.48,iron],[x,.045,sign*3.74,.23,.062,7.48,brass]);
   for(const y of [.36,.68,1])rows.push([x,y,sign*3.74,.074,.069,7.46,y===1?ivory:iron]);
   for(let j=0;j<6;j++)rows.push([x,.53,sign*(.09+1.443*j),.096,1.04,.115,iron]);
  }
  rows.push([0,-.105,sign*7.42,4.36,.213,.14,brass]);
  pack(pivot,rows);
  pack(pivot,[-1,1].map(s=>[s*2.08,1.09,sign*7.32,.128,.16,.128,'#ffffff'] as Unit),true,true);
 }
 const pylons:Unit[]=[];
 for(const s of [1,-1])for(const x of [-2.26,2.26]){
  pylons.push([x,-.82,s*7.45,.42,1.98,.42,tar],[x,.084,s*7.45,.52,.31,.52,brass]);
 }
 pack(root,pylons,true);
 return leaves;
 }
 const quays=new T.Group();
 quays.position.z=canal.center;frame.add(quays);
 const leaves=draw(1,quays);
 quays.traverse(o=>o.layers.enable(reflectionLayer));
 const model=new T.Group();
 model.position.set(desk.x,.95,desk.z+.08);frame.add(model);
 const small=draw(.036,model);
 const blocks:Unit[]=[];
 for(const p of places){
  if(p.id==='puente'||p.id==='maqueta')continue;
  const h=p.id==='faro'?.26:.05+.043*Math.abs(Math.sin(p.x));
  blocks.push([p.x*.006,h/2,(p.z-47.2)*.0053,.062,h,.053,ivory]);
 }
 if(blocks.length)pack(model,blocks);
 for(const side of [-1,1]){
  pack(model,[[side*.932,.05,-.08,.11,.14,.11,iron],[side*.932,.122,-.08,.108,.042,.108,brass]],true);
 }
 const lever=new T.Group();model.add(lever);lever.position.set(.932,.123,-.08);
 pack(lever,[[0,0,.065,.028,.03,.17,brass],[0,0,.15,.07,.07,.056,'#ea4d24']]);
 const pointer=new T.Mesh(new T.TorusGeometry(.92,.032,5,56),enamel);
 pointer.rotation.x=Math.PI/2;pointer.position.set(desk.x,1.02,desk.z);frame.add(pointer);
 return {
  update(open:number,time:number,close:boolean){
   const angle=open*liftAngle;
   for(const pair of [leaves,small]){pair[0].rotation.x=-angle;pair[1].rotation.x=angle}
   lever.rotation.y=angle*3.4;
   pointer.visible=close;
   pointer.position.y=1+.025*Math.sin(time*3);
  },
  dispose(){
   frame.removeFromParent();box.dispose();round.dispose();
   pointer.geometry.dispose();enamel.dispose();palette.dispose();
   for(const m of all)m.dispose();
  }
 };
}
