import * as T from 'three';
import {assembly,recycle} from './pistas-formas';
import {fish} from './pesca-peces';
import {basicGear,rods,lines,lures,reels,type FishingGear} from './pesca-reglas';

const {PI,sin,cos,max}=Math;
const graphite=0x26373e,steel=0xc4d3d4,copper=0xc37d45,ink=0x151f29;
const length=2.43;

function tackle(mobile:boolean,gear:FishingGear){
 const f=assembly(),handle=assembly(),n=mobile?8:13;
 const teal=rods[gear.rod].tint,drum=reels[gear.reel].tint;
 // Grip, cork butt, threaded seat and three tapered carbon sections.
 f.bar([0,0,.187],[0,0,-.331],.022,graphite,n,.016);
 f.bar([0,0,.16],[0,0,-.069],.028,0xb68756,n,.026);
 f.bar([0,0,.189],[0,0,.151],.031,ink,n,.029);
 f.bar([0,0,-.193],[0,0,-.296],.024,0xc49052,n,.021);
 for(const z of [.154,-.062,-.074,-.163,-.181,-.196,-.294]){
  f.bar([0,0,z],[0,0,z-.009],z>0?.029:.025,z===-.163?copper:steel,n);
 }
 for(let i=0;i<3;i++){
  const a=.307+i*.707;
  f.bar([0,0,-a],[0,0,-a-.711],.016-i*.0043,i===0||gear.rod>1?teal:graphite,n,.0117-i*.0043);
  f.bar([0,0,-a],[0,0,-a-.036],.017-i*.0043,copper,n);
  for(let j=0;j<gear.rod;j++){
   const knot=-a-.043-.013*j;
   f.bar([0,0,knot],[0,0,knot-.006],.017-i*.0043,steel,n);
  }
 }
 let prev:[number,number,number]=[0,-.102,-.207];
 for(const z of [.635,1.081,1.441,1.758,2.025,2.251,2.43]){
  const r=.024-.007*z,y=-.016-r;
  f.put(new T.TorusGeometry(r,.0025,4,n),0,y,-z,steel);
  f.bar([0,.001,-z+.041],[0,y+r,-z],.0035,steel,4);
  f.bar([0,0,-z+.047],[0,0,-z+.017],.0182-z*.0056,teal,n);
  f.bar(prev,[0,y,-z],.00086+.0001*gear.line,lines[gear.line].tint,4);
  prev=[0,y,-z];
 }
 // Spinning reel, knurled drag cap, bail arm and animated crank.
 f.bar([0,-.017,-.134],[0,-.104,-.098],.011,steel,7,.015);
 const drumRadius=.046+gear.reel*.003;
 f.put(new T.SphereGeometry(1,n,7).scale(.048,.059,.067),0,-.111,-.103,drum);
 f.bar([0,-.112,-.141],[0,-.112,-.213],drumRadius-.006,drum,n,drumRadius);
 for(let k=0;k<8;k++){
  const z=-.159-k*.0061;
  f.bar([0,-.112,z],[0,-.112,z-.0049],drumRadius+.002,k===0||k===7?drum:lines[gear.line].tint,n);
 }
 f.bar([0,-.112,-.211],[0,-.112,-.227],.027,ink,n,.021);
 f.put(new T.TorusGeometry(.064,.0028,4,18,PI).rotateX(-1.266),0,-.112,-.19,steel);
 for(const d of [-1,1])f.bar([d*.028,-.112,-.13],[d*.064,-.112,-.19],.008,graphite,6,.005);
 handle.bar([0,0,0],[.056,0,0],.0145,copper,n);
 handle.bar([.056,0,0],[.071,-.056,0],.009,steel,7);
 handle.bar([.065,-.056,0],[.108,-.056,0],.0145,ink,n,.019+.002*gear.reel);
 // A soft glove wraps the cork. Keep the thumb clear of the winding bail.
 f.put(new T.SphereGeometry(1,n,8).scale(.054,.061,.084),.043,-.004,.022,0x324952);
 f.bar([.051,-.018,.071],[.137,-.09,.224],.05,ink,n,.069);
 f.bar([.131,-.085,.211],[.243,-.201,.365],.069,0x263e49,n,.085);
 f.bar([.079,-.04,.121],[.094,-.052,.144],.063,teal,n,.062);
 for(let j=0;j<4;j++){
  const z=.076-.032*j;
  f.put(new T.CapsuleGeometry(.016,.039,3,7).rotateZ(-1.362),-.003,-.032,z,graphite);
  f.put(new T.CapsuleGeometry(.016,.027,3,7).rotateZ(-.171),-.031,-.018,z,ink);
 }
 f.put(new T.CapsuleGeometry(.021,.071,3,8).rotateX(1.11).rotateY(-.51),.012,.037,-.009,0x3e555b);
 const rod=f.mesh('Caña · fibra de carbono y corcho',.384,.279),crank=handle.mesh('Manivela',.318,.524);
 rod.name='Caña · '+rods[gear.rod].name+' · '+reels[gear.reel].name;
 crank.position.set(0,-.111,-.093);rod.add(crank);
 const bend={value:0};
 rod.material.customProgramCacheKey=()=> 'ribera-caña-1';
 rod.material.onBeforeCompile=shader=>{
  shader.uniforms.uBend=bend;
  shader.vertexShader='uniform float uBend;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   float t=max(0.,-position.z-.33)/2.1;
   transformed.y-=uBend*t*t;
   transformed.z+=uBend*uBend*.265*t*t*t;
  `);
 };
 return {rod,crank,bend};
}

function float(mobile:boolean){
 const f=assembly(),n=mobile?9:16;
 f.put(new T.SphereGeometry(1,n,8).scale(.057,.104,.057),0,0,0,0xffedcb);
 f.put(new T.SphereGeometry(1,n,6,0,2*PI,0,PI/2).scale(.058,.107,.058),0,.005,0,0xfb3d0c);
 f.bar([0,-.161,0],[0,.247,0],.01,ink,n);
 f.bar([0,.171,0],[0,.245,0],.018,0xf5ff34,n);
 f.bar([0,.224,0],[0,.262,0],.019,0xff5320,n);
 f.ring(0,.009,0,.057,.003,graphite,n);
 const mesh=f.mesh('Boya de dos tonos',.287,.081);
 mesh.material.emissive.setHex(0x371706);
 return mesh;
}

function bait(gear:FishingGear,mobile:boolean){
 const f=assembly(),n=mobile?8:14;
 const bead=(x:number,y:number,z:number,w:number,h:number,d:number,tint:number)=>{
  f.put(new T.SphereGeometry(1,n,7).scale(w,h,d),x,y,z,tint);
 };
 if(gear.method===3){
  bead(0,.067,0,.026,.043,.026,0x44484a);
  f.bar([0,.034,0],[0,-.035,0],.0025,steel,5);
 }
 if(gear.lure===0)bead(0,0,0,.026,.026,.026,0xd58424);
 if(gear.lure===1){
  for(let i=0;i<11;i++)bead(.014*sin(i*.68),.022-i*.009,0,.009,.012,.008,i%2?0xa9402b:0xc86046);
 }
 if(gear.lure===2){
  bead(0,-.033,0,.024,.059,.019,0x88aa44);
  bead(.008,-.099,0,.012,.035,.01,0xd6e957);
  bead(.016,-.126,0,.022,.012,.019,0xe7ee7f);
  for(const s of [-1,1])bead(.011,-.008,.014*s,.006,.007,.005,ink);
 }
 if(gear.lure===3){
  bead(0,-.036,0,.023,.058,.007,0xf6c159);
  for(let i=0;i<3;i++)bead(0,-.011-.022*i,.006,.007,.007,.004,i===1?0xce5426:steel);
 }
 const y=gear.lure>=2?-.096:-.042;
 f.bar([0,.009,0],[0,y,0],.003,steel,6);
 f.put(new T.TorusGeometry(.015,.0027,5,n,PI).rotateZ(PI),.015,y,0,steel);
 f.bar([.03,y,0],[.025,y+.018,0],.0035,steel,6,.0001);
 return f.mesh('Aparejo · '+lures[gear.lure].name+(gear.method===3?' con plomo':''),.32,gear.lure===3?.8:.21);
}

// Left hand seen from the angler's eyes. The thumb and index finger meet at
// the origin, with the remaining fingers folded clear of the hook.
function baitHand(mobile:boolean){
 const f=assembly(),n=mobile?7:11;
 const pad=(x:number,y:number,z:number,r:number,color:number)=>{
  f.put(new T.SphereGeometry(r,n,6),x,y,z,color);
 };
 f.bar([-.278,-.284,.243],[-.136,-.092,.074],.083,0x263e49,n,.054);
 f.bar([-.149,-.109,.088],[-.085,-.046,.026],.051,graphite,n,.038);
 f.bar([-.155,-.116,.096],[-.129,-.081,.066],.058,ink,n,.056);
 f.bar([-.142,-.099,.082],[-.136,-.091,.074],.059,0x327677,n);
 f.bar([-.133,-.085,.07],[-.131,-.082,.067],.057,0x4d7375,n);
 f.put(new T.SphereGeometry(1,n,8).scale(.048,.058,.039).rotateZ(-.36),-.092,-.053,.018,0x324952);
 for(let i=0;i<3;i++){
  const y=-.034-i*.023,x=-.038-i*.01;
  f.bar([-.083,y,-.007],[x,y,-.021],.0145,graphite,n,.012);
  pad(x,y,-.021,.012,ink);
  f.bar([x,y,-.021],[x-.009,y-.003,.016],.012,ink,n,.013);
  pad(x-.009,y-.003,.016,.013,ink);
 }
 for(const d of [-1,1]){
  const thumb=d===1,color=thumb?0x3e555b:graphite;
  const x=thumb?-.035:-.045,y=thumb?-.012:.012,z=d*(thumb?.042:.022);
  f.bar([-.085,thumb?-.036:-.016,thumb?.046:-.015],[x,y,z],thumb?.024:.016,color,n,.016);
  pad(x,y,z,.016,color);
  f.bar([x,y,z],[-.006,0,d*.012],.016,color,n,.012);
  pad(-.006,0,d*.012,.013,ink);
 }
 return f.mesh('Guante · recoger cebo',.66,.08);
}

export function equipment(mobile:boolean){
 const root=new T.Group();
 // Relative terrain rise is sampled once per endpoint in pesca.ts.
 // The rig itself must remain in the player's undistorted eye frame.
 root.name='Pesca · equipo';
 let gear=basicGear,{rod,crank,bend}=tackle(mobile,gear),lure=bait(gear,mobile);
 const buoy=float(mobile),catching=fish(mobile),glove=baitHand(mobile);
 glove.visible=false;
 const count=mobile?14:22,vertices=new T.BufferAttribute(new Float32Array((count+1)*6),3);
 vertices.setUsage(T.DynamicDrawUsage);
 const indices:number[]=[];
 for(let j=0;j<count*2;j+=2)indices.push(j,j+1,j+2,j+2,j+1,j+3);
 const silk=new T.BufferGeometry();silk.setAttribute('position',vertices);silk.setIndex(indices);
 const line=new T.Mesh(silk,new T.MeshBasicMaterial({color:0xe6f8e0,transparent:true,opacity:.81,
  side:T.DoubleSide,forceSinglePass:true,depthWrite:false}));
 line.name='Sedal';line.frustumCulled=false;
 const circles=new T.InstancedMesh(new T.RingGeometry(.948,1,mobile?23:38).rotateX(-PI/2),
  new T.MeshBasicMaterial({color:0xd9fbff,transparent:true,opacity:.39,depthWrite:false}),3);
 circles.name='Ondas de picada';circles.instanceMatrix.setUsage(T.DynamicDrawUsage);circles.frustumCulled=false;
 root.add(rod,line,buoy,circles,catching.body,lure,glove);
 function configure(next:FishingGear){
  if(gear.rod!==next.rod||gear.reel!==next.reel||gear.line!==next.line){
   rod.removeFromParent();
   for(const mesh of [rod,crank]){mesh.geometry.dispose();mesh.material.dispose()}
   ({rod,crank,bend}=tackle(mobile,next));
   root.add(rod);
   line.material.color.setHex(lines[next.line].tint);
  }
  if(gear.lure!==next.lure||gear.method!==next.method){
   lure.removeFromParent();lure.geometry.dispose();lure.material.dispose();
   lure=bait(next,mobile);root.add(lure);
  }
  gear=next;
 }
 const head=new T.Quaternion(),euler=new T.Euler(),tip=new T.Vector3(),end=new T.Vector3();
 const m=new T.Matrix4(),side=new T.Vector3(),temp=new T.Vector3();
 const sway=new T.Quaternion(),diving=new T.Quaternion(),held=new T.Quaternion();
 const depart=new T.Vector3(),returnTo=new T.Vector3();
 let released=-Infinity;
 function release(time:number,x:number,y:number,z:number,yaw:number){
  released=time;
  depart.copy(catching.body.position);
  returnTo.set(x,y,z);
  held.copy(catching.body.quaternion);
  diving.setFromEuler(euler.set(-2.85,yaw,0,'YXZ'));
 }
 function hold(yaw:number,pitch:number,time:number,raise:number,load:number,spin:number){
  head.setFromEuler(euler.set(pitch,yaw,0,'YXZ'));
  rod.position.set((mobile?.155:.192)+.013*sin(1.24*time),-.137+.028*raise+.009*sin(2.42*time),-.486+.054*raise)
   .applyQuaternion(head);
  rod.rotation.set(.113+.718*raise+.015*sin(2.2*time)+.105*load,yaw-.092+.019*sin(1.47*time),-.117,'YXZ');
  bend.value=.053+.37*load*(1-rods[gear.rod].power)+.066*raise;
  crank.rotation.x=spin;
  tip.set(0,-.023-bend.value,-length+.265*bend.value*bend.value).applyQuaternion(rod.quaternion).add(rod.position);
  return tip;
 }
 function display(at:T.Vector3,time:number,slack:number,splash:number,surface:number,show:number,size:number,grip=0){
  const {body}=catching;
  buoy.visible=show<=.001&&gear.method===2;body.visible=show>.001;
  lure.visible=!body.visible;
  glove.visible=grip>.001&&lure.visible;
  end.copy(at);
  if(!body.visible){
   buoy.position.copy(at);
   lure.position.copy(at);
   lure.rotation.set(.19*sin(time*4.11),time*(gear.lure===3?9:2),.23*cos(time*5.26));
   if(buoy.visible)lure.position.y-=.213;
   const far=T.MathUtils.smoothstep(at.length(),5,21);
   const width=1+far*(mobile?.976:.57),height=1+far*.214;
   buoy.scale.set(width,height,width);
   buoy.rotation.set(.051*sin(3.21*time)+.191*splash,.119*time,.149*sin(2.147*time));
   end.y+=buoy.visible?.232*height:gear.method===3?.105:0;
   if(glove.visible){
    // Pull the existing tackle towards the fingers. Both follow camera pitch
    // and yaw while walking or paddling. A quick cast reverses this motion.
    const loose=1-grip,weight=gear.method===3;
    glove.quaternion.copy(head);
    glove.position.set((mobile?-.046:-.089)-.17*loose,-.021+.006*sin(2.42*time)-.31*loose,-.46-.18*loose).applyQuaternion(head);
    temp.set(0,weight?-.111:-.031,0).applyQuaternion(head).add(glove.position);
    lure.position.lerp(temp,grip);
    lure.quaternion.slerp(head,grip);
    end.lerp(glove.position,grip);
    if(buoy.visible){
     temp.lerpVectors(glove.position,tip,.24);
     temp.add(side.set(0,.15,0).applyQuaternion(head));
     buoy.position.lerp(temp,grip);
     buoy.quaternion.slerp(head,grip);
    }
   }
  }else{
   body.position.copy(at);
   body.quaternion.copy(head).multiply(sway.setFromEuler(euler.set(.144*sin(6.41*time),.289*cos(7.81*time),-.18+.117*sin(9.42*time))));
   body.scale.setScalar(size);
   catching.flex(14.98*time);
  }
  // The fish is now off the line. It can dive while the player is already
  // preparing the next cast, without a second copy of the fish or ripples.
  const flight=(time-released)/.842;
  if(flight<1){
   body.visible=true;
   body.position.lerpVectors(depart,returnTo,flight);
   body.position.y+=flight*(2.956*(1-flight)-.943*flight);
   body.quaternion.slerpQuaternions(held,diving,T.MathUtils.smoothstep(flight,0,.84));
   catching.flex(21.3*time);
  }
  const wake=flight>=.793&&flight<1.6&&!splash;
  if(wake){surface=returnTo.y;splash=1-T.MathUtils.smoothstep(flight,.796,1.6)}
  circles.visible=splash>0;
  if(circles.visible){
   circles.material.opacity=.211+.433*splash;
   for(let j=0;j<3;j++){
    const phase=(time*.812+j/3)%1;
    const r=(.112+.507*phase)*(1+splash*.852);
    const center=wake?returnTo:at;
    circles.setMatrixAt(j,m.makeScale(r,1,r).setPosition(center.x,surface+.014,center.z));
   }
   circles.instanceMatrix.needsUpdate=true;
  }
  side.crossVectors(tip,end);
  if(side.lengthSq()<1e-8)side.set(1,0,0);
  side.normalize();
  for(let j=0;j<=count;j++){
   const t=j/count;
   temp.lerpVectors(tip,end,t);
   temp.y-=slack*4*t*(1-t);
   const w=.00141+.00052*temp.length()+gear.line*.00017;
   for(let k=0;k<2;k++){
    const a=k?w:-w;
    vertices.setXYZ(2*j+k,temp.x+side.x*a,temp.y+side.y*a,temp.z+side.z*a);
   }
  }
  vertices.needsUpdate=true;
 }
 function trophy(at:T.Vector3,size:number,time:number){
  return at.set(.035,.12+.35*size+.013*cos(3*time),-max(.76,size*1.45)).applyQuaternion(head);
 }
 const species=catching.choose;
 return {root,hold,display,trophy,species,release,configure,reset(){released=-Infinity},dispose(){recycle(root)}};
}
