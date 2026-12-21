import * as T from 'three';
import {bullwheelOffset,carFloor,hanger,lane,platform,run,saddleRadius,site,stations,supports,yaw} from './cableLine';

const vermilion=0xc8371e, bone=0xffecd0, patina=0x25615c;
const lamp=0xffd58f;
const leather=0x854433, dark=0x152628, iron=0x37484a, brass=0xe5ac65, steel=0x92a6a2;
const sides=[-1,1] as const;
type XYZ=[number,number,number];

/** Bake all ribs, turned sections and upholstery directly into one indexed
 * vertex-colour batch per moving member. Templates never enter the scene. */
class Cast {
 private points:number[]=[];
 private tint:number[]=[];
 private faces:number[]=[];
 private glow:number[]=[];
 private brightness=0;
 private colour=new T.Color();
 private scratch=new T.Vector3();
 private matrix=new T.Matrix4();
 private scale=new T.Vector3();
 private rotation=new T.Quaternion();
 private unit=new T.Vector3(0,1,0);
 constructor(private tooling:{cube:T.BufferGeometry;rod:T.BufferGeometry}){}
 private vertex(x:number,y:number,z:number){
  this.points.push(x,y,z);
  this.tint.push(this.colour.r,this.colour.g,this.colour.b);
  this.glow.push(this.brightness);
  return this.points.length/3-1;
 }
 private append(geometry:T.BufferGeometry,x:number,y:number,z:number,w:number,h:number,d:number,tint:number){
  this.colour.setHex(tint);this.brightness=tint===lamp?1:0;
  this.matrix.compose(this.scratch.set(x,y,z),this.rotation,this.scale.set(w,h,d));
  const offset=this.points.length/3;
  const points=geometry.getAttribute('position');
  for(let i=0;i<points.count;i++){
   const p=this.scratch.fromBufferAttribute(points,i).applyMatrix4(this.matrix);
   this.vertex(p.x,p.y,p.z);
  }
  const index=geometry.index!;
  for(let i=0;i<index.count;i++)this.faces.push(offset+index.getX(i));
 }
 box(x:number,y:number,z:number,w:number,h:number,d:number,tint:number,rx=0,ry=0,rz=0){
  this.rotation.setFromEuler(new T.Euler(rx,ry,rz));
  this.append(this.tooling.cube,x,y,z,w,h,d,tint);
 }
 rod([x,y,z]:XYZ,[u,v,q]:XYZ,r:number,tint:number){
  this.rotation.setFromUnitVectors(this.unit,this.scratch.set(u-x,v-y,q-z).normalize());
  this.append(this.tooling.rod,(x+u)/2,(y+v)/2,(z+q)/2,r,Math.hypot(u-x,v-y,q-z),r,tint);
 }
 /** A rolled sheet with optional turned ends and an opening on the island side. */
 skirt(rows:readonly XYZ[],tint:number,door=false,capped=false){
  this.colour.setHex(tint);this.brightness=tint===lamp?1:0;
  let edge:number[]=[];
  for(const [y,x,z] of rows){
   const outline:number[]=[];
   if(door)outline.push(this.vertex(-x,y,.64));
   const r=.49;
   for(let j=0;j<4;j++){
    const u=(j===0||j===3?-1:1)*(x-r),v=(j<2?1:-1)*(z-r);
    for(let i=0;i<=6;i++){
     const a=(j-1+i/6)*Math.PI/2;
     outline.push(this.vertex(u+r*Math.sin(a),y,v+r*Math.cos(a)));
    }
   }
   if(door)outline.push(this.vertex(-x,y,-.64));
   if(edge.length){
    for(let j=0;j<edge.length-(door?1:0);j++){
     const k=(j+1)%edge.length;
     this.faces.push(edge[j],edge[k],outline[k],edge[j],outline[k],outline[j]);
    }
   }else if(capped)for(let i=2;i<outline.length;i++)this.faces.push(outline[0],outline[i],outline[i-1]);
   edge=outline;
  }
  if(capped)for(let i=2;i<edge.length;i++)this.faces.push(edge[0],edge[i-1],edge[i]);
 }
 // A connected profile avoids the duplicate end caps of a cylinder per
 // cable segment and keeps specular highlights continuous around the rim.
 private stitch(previous:number[],row:number[]){
  for(let i=0;i<row.length;i++){
   const j=(i+1)%row.length;
   this.faces.push(previous[i],previous[j],row[j],previous[i],row[j],row[i]);
  }
 }
 cable(x:number){
  this.colour.setHex(iron);
  this.brightness=0;
  let previous:number[]=[];
  const path=[[platform+hanger,-bullwheelOffset]];
  // Concentrate samples at saddles rather than uniformly over the spans.
  const breaks=[0,...supports.flatMap(t=>[t-saddleRadius,t+saddleRadius]),1],steps=[12,5,12,5,9];
  for(let i=0;i<steps.length;i++)for(let j=0;j<steps[i];j++){
   const t=breaks[i]+(breaks[i+1]-breaks[i])*j/steps[i];
   path.push([carFloor(t)+hanger,run*t]);
  }
  path.push([platform+hanger+stations[1].y,run],[platform+hanger+stations[1].y,run+bullwheelOffset]);
  for(let i=0;i<path.length;i++){
   const [y,z]=path[i],a=path[Math.max(0,i-1)],b=path[Math.min(i+1,path.length-1)];
   const angle=Math.atan2(b[0]-a[0],b[1]-a[1]);
   const row=[];
   for(let j=0;j<6;j++){
    const u=j*Math.PI/3,r=.0375*Math.sin(u);
    row.push(this.vertex(x+.0375*Math.cos(u),y+r*Math.cos(angle),z-r*Math.sin(angle)));
   }
   if(previous.length)this.stitch(previous,row);
   previous=row;
  }
 }
 pulley(){
  this.brightness=0;
  let previous:number[]=[];
  for(const [offset,y,pigment] of [[-.096,-.138,iron],[.05,-.136,vermilion],[.063,-.092,vermilion],
      [-.021,-.035,dark],[-.021,.035,dark],[.063,.092,vermilion],[.05,.136,vermilion],[-.096,.138,iron],[-.096,-.138,iron]]){
   const row=[];
   this.colour.setHex(pigment);
   for(let i=0;i<48;i++){
    const a=i*Math.PI/24;
    row.push(this.vertex((lane+offset)*Math.sin(a),y,(lane+offset)*Math.cos(a)));
   }
   if(previous.length)this.stitch(previous,row);
   previous=row;
  }
 }
 geometry(){
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(this.points,3));
  g.setAttribute('color',new T.Float32BufferAttribute(this.tint,3));
  g.setAttribute('cabinGlow',new T.Uint8BufferAttribute(this.glow,1));
  g.setIndex(this.faces);
  g.computeVertexNormals();
  g.computeBoundingSphere();
  return g;
 }
}

function nacelle(m:Cast){
 m.skirt([[-.109,.961,1.431],[-.086,1.041,1.511],[-.03,1.084,1.555],[0,1.089,1.56]],dark,false,true);
 m.skirt([[0,1.079,1.55],[.115,1.096,1.568],[.47,1.097,1.57],[.575,1.083,1.55]],vermilion,true);
 m.skirt([[.402,1.101,1.572],[.48,1.102,1.573]],bone,true);
 m.skirt([[.503,1.099,1.569],[.517,1.099,1.569]],brass,true);
 m.skirt([[.552,1.089,1.557],[.574,1.092,1.559],[.61,1.079,1.548],[.627,1.052,1.519]],dark,true);
 m.skirt([[2.057,1.058,1.532],[2.102,1.092,1.559],[2.17,1.091,1.558]],dark);
 m.skirt([[2.135,1.094,1.561],[2.177,1.121,1.59],[2.238,1.113,1.58],[2.277,1.091,1.563]],bone,false,true);
 m.skirt([[2.27,1.098,1.569],[2.336,1.064,1.521],[2.409,.933,1.377],[2.443,.703,1.142]],vermilion,false,true);
 m.skirt([[2.262,1.115,1.576],[2.287,1.1,1.57]],brass);
 for(const s of sides){
  m.box(-1.073,1.056,s*.643,.089,2.127,.074,dark);
  m.box(-1.124,1.053,s*.656,.015,2.112,.025,brass);
  m.box(1.05,1.334,s*.634,.065,1.508,.046,dark);
  for(const j of sides){
   m.rod([s*.588,.59,j*1.537],[s*.588,2.122,j*1.537],.08,dark);
   m.rod([s*.587,.604,j*1.574],[s*.587,2.103,j*1.574],.021,steel);
  }
  m.box(0,2.466,s*.796,1.425,.068,.134,iron);
  m.rod([.52,2.48,s*.796],[.52,3.519,0],.106,iron);
  m.rod([-.502,2.481,s*.796],[.523,2.789,0],.092,steel);
 }
 m.rod([.52,3.5,0],[.52,4.105,0],.16,iron);
 m.rod([.52,3.475,0],[.52,3.583,0],.183,brass);
 m.rod([.515,4.05,0],[0,4.05,0],.155,iron);
 m.rod([-.117,4.05,0],[.159,4.05,0],.299,dark);
 m.rod([.13,4.05,0],[.21,4.05,0],.279,brass);
}

function salon(m:Cast){
 for(let i=0;i<19;i++){
  const x=(i-9)*.107;
  m.box(x,.005,0,.101,.017,Math.abs(x)>.88?2.611:2.844,i%4===0?0x674537:0x735242);
 }
 m.box(-1.04,.008,0,.197,.025,1.209,steel);
 for(let i=0;i<3;i++)m.box(-1.078+i*.038,.021,0,.014,.006,1.193,iron);
 for(const s of sides){
  const z=s*1.155;
  m.box(0,.204,z,1.394,.391,.393,patina);
  m.box(0,.407,z,1.583,.055,.525,brass);
  m.box(0,.522,s*1.385,1.471,.342,.109,leather,-s*.228);
  for(let i=0;i<15;i++){
   const x=(i-7)*.102;
   m.box(x,.473,z,.098,.08,.473,i%4?leather:0x925441);
   m.box(x,.616,s*1.324,.098,.223,.053,i%5?leather:0xa2553d,-s*.228);
  }
  m.rod([-.815,.678,z],[.815,.678,z],.043,brass);
  for(const j of sides){
   m.rod([.849*j,.2,z],[.849*j,.738,z],.044,iron);
   m.rod([.849*j,.72,z],[.849*j,.72,z-s*.269],.053,brass);
  }
  m.box(0,.198,s*1.576,.505,.105,.021,iron);
  for(const j of sides){
   m.rod([.374*j,.202,s*1.562],[.374*j,.202,s*1.594],.144,brass);
   m.rod([.374*j,.202,s*1.592],[.374*j,.202,s*1.604],.106,lamp);
  }
  for(let i=0;i<5;i++)m.box(-.182+i*.091,.2,s*1.59,.041,.087,.01,brass);
  m.box(.329,2.112,s*.684,1.173,.03,.098,bone);
  m.box(.329,2.103,s*.684,.997,.025,.048,lamp);
 }
 m.rod([.914,.941,-1.015],[.914,.941,1.015],.047,brass);
 m.rod([.851,1.988,-1.028],[.851,1.988,1.028],.041,steel);
 for(const s of sides)for(const y of [.941,1.988])m.rod([.832,y,s*.634],[1.051,y,s*.634],.039,iron);
 for(let i=0;i<8;i++)m.box(-.282+i*.073,2.114,0,.033,.049,.401,iron);
 // Enamel relief route map. Two peaks culminate at a brass sun.
 m.box(1.053,.297,0,.057,.486,1.394,patina);
 m.rod([1.019,.098,.574],[1.019,.098,-.574],.014,brass);
 for(const s of sides){
  m.rod([1.019,.134,s*.566],[1.019,.426,s*.173],.033,bone);
  m.rod([1.019,.426,s*.173],[1.019,.259,0],.033,bone);
 }
 m.rod([1.028,.432,0],[1.014,.432,0],.098,brass);
}

function slidingDoor(m:Cast,s:number){
 const middle=.313*s;
 m.box(-1.121,.29,middle,.044,.541,.609,vermilion);
 m.box(-1.122,.451,middle,.051,.068,.61,bone);
 for(const j of sides)m.box(-1.121,1.047,middle+j*.287,.059,2.09,.053,dark);
 for(const y of [.585,2.057])m.box(-1.121,y,middle,.053,.069,.613,dark);
 m.rod([-1.073,.82,s*.103],[-1.073,1.167,s*.103],.031,brass);
 for(const h of [.82,1.167])m.rod([-1.073,h,s*.103],[-1.121,h,s*.103],.027,brass);
 m.box(-1.121,1.028,middle,.043,.039,.614,steel);
}

function wheel(m:Cast){
 // Split sheave rim with an exposed throat, bronze rivets and a cast hub.
 m.pulley();
 for(let i=0;i<12;i++){
   const a=i*Math.PI/6;
   const x=Math.sin(a),z=Math.cos(a);
   m.box(1.287*x,0,1.287*z,.142,.186,2.227,iron,0,a);
   m.rod([2.267*x,-.128,2.267*z],[2.267*x,.128,2.267*z],.092,brass);
 }
 m.rod([0,-.196,0],[0,.196,0],.981,iron);
 m.rod([0,-.215,0],[0,.215,0],.72,brass);
 m.rod([0,-.269,0],[0,.269,0],.419,dark);
}

export function rollingStock(scene:T.Scene){
 const line=new T.Group();
 line.name='Teleférico de Poniente';
 const tools={cube:new T.BoxGeometry(),rod:new T.CylinderGeometry(.5,.5,1,9)};
 const enamel=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.36,metalness:.31});
 // Preserve the paint at dusk. Only the inset bulbs and strip lights emit
 // strongly. All opaque moving members still share the same draw material.
 enamel.customProgramCacheKey=()=> 'poniente-enamel-1';
 enamel.onBeforeCompile=shader=>{
  shader.vertexShader='attribute float cabinGlow;varying float vBulb;\n'+shader.vertexShader
   .replace('#include <begin_vertex>','#include <begin_vertex>\nvBulb=cabinGlow;');
  shader.fragmentShader='varying float vBulb;\n'+shader.fragmentShader
   .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\ntotalEmissiveRadiance *= diffuseColor.rgb * (.86 + 16.*vBulb);');
 };
 const glass=new T.MeshPhongMaterial({color:0xb8e0de,transparent:true,opacity:.135,side:T.DoubleSide,
  depthWrite:false,specular:0x9dbcbc,shininess:55,forceSinglePass:true});
 const shapes:T.BufferGeometry[]=[];
 function part(builder:(m:Cast)=>void){
  const m=new Cast(tools);
  builder(m);
  const g=m.geometry();
  shapes.push(g);
  return g;
 }
 function mesh(parent:T.Object3D,g:T.BufferGeometry,material:T.Material=enamel){
  const item=new T.Mesh(g,material);
  item.receiveShadow=true;
  parent.add(item);
  return item;
 }
 const body=part(nacelle),inside=part(salon),doors=sides.map(s=>part(m=>slidingDoor(m,s))),sheave=part(wheel);
 const pane=part(m=>m.skirt([[.614,1.067,1.534],[2.075,1.055,1.528]],bone,true));
 const wires=part(m=>{for(const s of sides)m.cable(s*lane)});
 const origin=site(0,0);
 line.position.set(origin.x,0,origin.z);
 line.rotation.y=yaw;
 mesh(line,wires);
 const cars=sides.map(s=>{
  const root=new T.Group();
  root.name=s>0?'Alba':'Ocaso';
  root.rotation.y=s>0?0:Math.PI;
  line.add(root);
  const shell=mesh(root,body);
  const furniture=mesh(root,inside);
  const windows=mesh(root,pane,glass);
  const panels=doors.map(d=>mesh(root,d));
  const bull=mesh(line,sheave);
  bull.position.set(0,hanger+platform+(s>0?stations[1].y:0),s>0?run+bullwheelOffset:-bullwheelOffset);
  const pos=new T.Vector3();
  return function place(t:number,opening:number,sway:number,camera:T.PerspectiveCamera){
   // The cabin rolls around the carriage axle, never around its own floor.
   root.rotation.z=sway;
   root.position.set(s*(lane+hanger*Math.sin(sway)),carFloor(t)+hanger*(1-Math.cos(sway)),run*t);
   const distance=pos.copy(root.position).applyAxisAngle(up,yaw).add(line.position).distanceToSquared(camera.position);
   furniture.visible=distance<65*65;
   shell.castShadow=distance<102*102;
   windows.visible=distance<115*115;
   for(let i=0;i<2;i++)panels[i].position.z=sides[i]*opening*.619;
   bull.rotation.y=-s*t*run/lane;
  };
 });
 const up=new T.Vector3(0,1,0);
 tools.cube.dispose();tools.rod.dispose();
 scene.add(line);
 return {
  update(progress:number,opening:number,time:number,night:number,wet:number,camera:T.PerspectiveCamera,enabled:boolean){
   line.visible=enabled;
   if(!enabled)return;
   enamel.emissive.setRGB(.009+.186*night,.008+.159*night,.006+.121*night);
   enamel.roughness=.38-.208*wet;
   glass.opacity=.115+.055*wet;
   const sway=(.011+.006*wet)*Math.sin(time*1.72)*Math.sin(Math.PI*progress);
   cars[0](1-progress,opening,-sway,camera);
   cars[1](progress,opening,sway,camera);
  },
  dispose(){
   line.removeFromParent();
   for(const g of shapes)g.dispose();
   enamel.dispose();glass.dispose();
  }
 };
}
