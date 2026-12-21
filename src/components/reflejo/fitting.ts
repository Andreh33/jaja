import * as T from 'three';
import type {figure} from './figures';

const linen='#ead6b0',ocean='#163741',iron='#1b2b30';

/** Fitting is intentionally staged away from the avatar's location in the world.
 * A cramped stairwell or a broken floor must not affect framing in this view. */
export function fittingRoom(world:T.Scene){
 const set=new T.Scene();
 const cam=new T.PerspectiveCamera(28,1,.1,20);
 const objects:T.Mesh[]=[];
 function item<G extends T.BufferGeometry,M extends T.Material>(geo:G,m:M,x=0,y=0,z=0){
  const mesh=new T.Mesh(geo,m);
  mesh.position.set(x,y,z);
  objects.push(mesh);set.add(mesh);return mesh;
 }
 function paint(color:string,metalness=.1,roughness=.42){
  return new T.MeshStandardMaterial({color,metalness,roughness});
 }
 set.background=new T.Color(ocean);
 set.environment=world.environment;
 set.environmentIntensity=.17;
 const outline=new T.Shape();
 outline.moveTo(6,0);outline.lineTo(-1.5,0);
 outline.absarc(-1.5,1.8,1.8,-Math.PI/2,-Math.PI,true);
 outline.lineTo(-3.3,9);
 const sweep=outline.getPoints(20);
 const seamless=new T.PlaneGeometry(24,14,1,sweep.length-1);
 const pos=seamless.getAttribute('position');
 for(let i=0;i<sweep.length;i++){
  const p=sweep[sweep.length-1-i];
  for(let j=0;j<2;j++)pos.setXYZ(2*i+j,j?12:-12,p.y-.047,-p.x)
 }
 seamless.scale(-1,1,1);
 seamless.computeVertexNormals();
 const back=item(seamless,paint('#234047',0,.77));
 back.receiveShadow=true;
 const base=item(new T.CylinderGeometry(.76,.8,.046,112),paint(iron,.36),0,-.025);
 base.receiveShadow=true;
 const rim=item(new T.CylinderGeometry(.772,.772,.006,112),paint('#bf8448',.59),0,-.016);
 rim.receiveShadow=true;
 const ring=item(new T.RingGeometry(.69,.694,128),paint(linen,.48),0,-.0009);
 ring.rotation.x=-Math.PI*.5;
 const chart=new T.InstancedMesh(new T.PlaneGeometry(1,1),paint('#786856',.33),72);
 const mark=new T.Object3D();
 for(let i=0;i<72;i++){
  const a=i/72*2*Math.PI;
  const length=i%6===0?.049:.015;
  mark.rotation.set(-Math.PI*.5,a,0,'YXZ');
  mark.scale.set(i%6===0?.007:.003,length,1);
  mark.position.set(Math.sin(a)*.657,-.0007,Math.cos(a)*.657);
  mark.updateMatrix();chart.setMatrixAt(i,mark.matrix);
 }
 set.add(chart);objects.push(chart);
 const key=new T.DirectionalLight('#ffecd2',3.31);
 key.position.set(-2.87,4,-3.15);
 key.castShadow=true;
 key.shadow.mapSize.set(1024,1024);key.shadow.radius=3;
 key.shadow.bias=-.0002;key.shadow.normalBias=.007;
 Object.assign(key.shadow.camera,{left:-1.55,right:1.55,top:2.6,bottom:-.55,near:.5,far:10});
 key.shadow.camera.updateProjectionMatrix();
 const edge=new T.DirectionalLight('#bce8ff',3.63);edge.position.set(1.7,1.22,2.1);
 const fill=new T.HemisphereLight('#fff0da','#a7aaab',.87);
 const spot=new T.PointLight('#82cdcd',15.8,5.3,2);
 spot.position.set(.13,1.5,1.54);
 set.add(key,key.target,edge,fill,spot);
 let theta=0;
 return {
  render(renderer:T.WebGLRenderer,unit:ReturnType<typeof figure>,spin:number,time:number,dt:number){
   const canvas=renderer.domElement;
   const width=canvas.clientWidth,height=canvas.clientHeight;
   const vertical=width<=700&&width<=height;
   const reserved=vertical?Math.min(.52,264/height):0;
   const coverage=vertical?(.91*(1-reserved)):.803;
   const lens=2*Math.tan(cam.fov*Math.PI/360);
   const length=1.84/(coverage*lens);
   cam.position.set(0,1.145,-length);
   cam.lookAt(0,.866,0);
   cam.clearViewOffset();
   cam.setViewOffset(width,height,vertical?0:-width*.204,vertical?height*reserved*.49:0,width,height);
   unit.root.position.set(0,.003,0);
   theta=T.MathUtils.damp(theta,spin,17,dt);
   unit.root.rotation.y=theta+.31+Math.sin(time*.49)*.107;
   set.add(unit.root);
   renderer.render(set,cam);
   world.add(unit.root);
  },
  dispose(){
   for(const mesh of objects){
    mesh.geometry.dispose();(mesh.material as T.Material).dispose();
   }
   chart.dispose();key.shadow.dispose();set.clear();set.environment=null;
  }
 }
}
