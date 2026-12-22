import * as T from 'three';
import {assembly,recycle} from './pistas-formas';

const {PI,sin,cos,max}=Math;
const teal=0x10676b,graphite=0x26373e,steel=0xc4d3d4,copper=0xc37d45,ink=0x151f29;
const length=2.43;

function tackle(mobile:boolean){
 const f=assembly(),handle=assembly(),n=mobile?8:13;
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
  f.bar([0,0,-a],[0,0,-a-.711],.016-i*.0043,i===0?teal:graphite,n,.0117-i*.0043);
  f.bar([0,0,-a],[0,0,-a-.036],.017-i*.0043,copper,n);
 }
 let prev:[number,number,number]=[0,-.102,-.207];
 for(const z of [.635,1.081,1.441,1.758,2.025,2.251,2.43]){
  const r=.024-.007*z,y=-.016-r;
  f.put(new T.TorusGeometry(r,.0025,4,n),0,y,-z,steel);
  f.bar([0,.001,-z+.041],[0,y+r,-z],.0035,steel,4);
  f.bar([0,0,-z+.047],[0,0,-z+.017],.0182-z*.0056,teal,n);
  f.bar(prev,[0,y,-z],.00086,0xe1e7ca,4);
  prev=[0,y,-z];
 }
 // Spinning reel, knurled drag cap, bail arm and animated crank.
 f.bar([0,-.017,-.134],[0,-.104,-.098],.011,steel,7,.015);
 f.put(new T.SphereGeometry(1,n,7).scale(.048,.059,.067),0,-.111,-.103,graphite);
 f.bar([0,-.112,-.141],[0,-.112,-.213],.044,teal,n,.052);
 for(let k=0;k<8;k++){
  const z=-.159-k*.0061;
  f.bar([0,-.112,z],[0,-.112,z-.0049],.051,k===0||k===7?copper:0xc9c18c,n);
 }
 f.bar([0,-.112,-.211],[0,-.112,-.227],.027,ink,n,.021);
 f.put(new T.TorusGeometry(.064,.0028,4,18,PI).rotateX(-1.266),0,-.112,-.19,steel);
 for(const d of [-1,1])f.bar([d*.028,-.112,-.13],[d*.064,-.112,-.19],.008,graphite,6,.005);
 handle.bar([0,0,0],[.056,0,0],.0145,copper,n);
 handle.bar([.056,0,0],[.071,-.056,0],.009,steel,7);
 handle.bar([.065,-.056,0],[.108,-.056,0],.0145,ink,n,.019);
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

// The mouth is the local origin. Body depth tapers more rapidly than
// width at the caudal peduncle. A separate fin flexes when lifted clear.
function fish(mobile:boolean){
 const f=assembly(),tail=assembly(),n=mobile?9:15;
 const profile=[[0,.016,.029],[.067,.049,.093],[.15,.067,.124],[.244,.091,.149],
  [.354,.097,.164],[.471,.087,.148],[.618,.063,.112],[.766,.04,.063],[.831,.026,.046]];
 const positions:number[]=[],tints:number[]=[],index:number[]=[];
 const tint=new T.Color(),silver=new T.Color(0xe4ddae),scale=new T.Color(0x829169),olive=new T.Color(0x29433c);
 for(const [j,[y,w,d]] of profile.entries()){
  for(let k=0;k<n;k++){
   const a=2*PI*k/n,side=cos(a);
   positions.push(d*side,-y,w*sin(a));
   tint.copy(scale).lerp(side<0?silver:olive,Math.abs(side)).multiplyScalar(1+.108*sin(j*91+k*59));
   tints.push(tint.r,tint.g,tint.b);
   if(j===0)continue;
   const id=j*n+k,next=j*n+(k+1)%n;
   index.push(id-n,next,id,next,id-n,next-n);
  }
 }
 const geo=new T.BufferGeometry();
 geo.setAttribute('position',new T.Float32BufferAttribute(positions,3));
 geo.setAttribute('color',new T.Float32BufferAttribute(tints,3));
 geo.setIndex(index);geo.computeVertexNormals();
 const body=new T.Mesh(geo,new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.349,metalness:.262}));
 body.name='Captura · flancos irisados';
 // Stagger the short scale arcs, fading both ends away from fins and gills.
 // Derivative filtering suppresses the pattern during the initial lift.
 body.material.customProgramCacheKey=()=> 'ribera-escamas-1';
 body.material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec2 vFlank;\n'+shader.vertexShader.replace('#include <begin_vertex>',`
   #include <begin_vertex>
   vFlank=vec2(-position.y,position.x);
  `);
  shader.fragmentShader='varying vec2 vFlank;\n'+shader.fragmentShader.replace('#include <color_fragment>',`
   #include <color_fragment>
   vec2 row=vFlank*vec2(36.,32.);
   float strength=1.-smoothstep(.26,.65,length(fwidth(row)));
   strength*=smoothstep(.16,.255,vFlank.x)*(1.-smoothstep(.69,.806,vFlank.x));
   vec2 uvScale=fract(row+vec2(.5*mod(floor(row.y),2.),0.))-.5;
   float rim=uvScale.x+.74*uvScale.y*uvScale.y;
   float edge=1.-smoothstep(.018,.126,abs(rim-.242));
   float shine=1.-smoothstep(.052,.198,abs(rim-.09));
   float gill=1.-smoothstep(.003,.011,abs(vFlank.x+1.83*vFlank.y*vFlank.y-.176));
   diffuseColor.rgb*=(1.-gill*.23)+strength*(shine*.223-edge*.283);
  `);
 };
 f.put(new T.SphereGeometry(1,n,6).scale(.037,.013,.024),0,-.009,0,0x966948);
 for(const d of [-1,1]){
  f.put(new T.SphereGeometry(.023,n,7),.033,-.124,d*.066,0xffdb76);
  f.put(new T.SphereGeometry(.014,n,7),.033,-.124,d*.083,ink);
  f.put(new T.SphereGeometry(.005,6,4),.039,-.118,d*.094,0xffffff);
  f.put(new T.SphereGeometry(1,n,6).scale(.048,.111,.011).rotateZ(.473),-.069,-.331,.077*d,0xc9803f);
  f.put(new T.SphereGeometry(1,n,5).scale(.036,.074,.009).rotateZ(-.441),-.078,-.661,d*.043,0xb07246);
  tail.put(new T.SphereGeometry(1,n,6).scale(.057,.144,.012).rotateZ(d*.584),d*.065,-.076,0,0xd18c45);
 }
 f.put(new T.SphereGeometry(1,n,5).scale(.071,.154,.014).rotateZ(.355),.153,-.451,0,0x8c784b);
 f.put(new T.SphereGeometry(1,n,5).scale(.052,.09,.015).rotateZ(-.441),-.116,-.546,0,0xcb9059);
 const fin=tail.mesh('Aleta caudal',.464,.122);
 fin.position.y=-.792;body.add(f.mesh('Aletas y ojos',.418,.139),fin);
 return {body,fin};
}

export function equipment(mobile:boolean){
 const root=new T.Group();
 // Relative terrain rise is sampled once per endpoint in pesca.ts.
 // The rig itself must remain in the player's undistorted eye frame.
 root.name='Pesca · equipo';
 const {rod,crank,bend}=tackle(mobile),buoy=float(mobile),catching=fish(mobile);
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
 root.add(rod,line,buoy,circles,catching.body);
 const head=new T.Quaternion(),euler=new T.Euler(),tip=new T.Vector3(),end=new T.Vector3();
 const m=new T.Matrix4(),side=new T.Vector3(),temp=new T.Vector3();
 const sway=new T.Quaternion(),diving=new T.Quaternion(),held=new T.Quaternion();
 const depart=new T.Vector3(),returnTo=new T.Vector3();
 let girth=1,released=-Infinity;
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
  bend.value=.053+.37*load+.066*raise;
  crank.rotation.x=spin;
  tip.set(0,-.023-bend.value,-length+.265*bend.value*bend.value).applyQuaternion(rod.quaternion).add(rod.position);
  return tip;
 }
 function display(at:T.Vector3,time:number,slack:number,splash:number,surface:number,show:number,size:number){
  const {body,fin}=catching;
  buoy.visible=show<=.001;body.visible=!buoy.visible;
  end.copy(at);
  if(buoy.visible){
   buoy.position.copy(at);
   const far=T.MathUtils.smoothstep(at.length(),5,21);
   const width=1+far*(mobile?.976:.57),height=1+far*.214;
   buoy.scale.set(width,height,width);
   buoy.rotation.set(.051*sin(3.21*time)+.191*splash,.119*time,.149*sin(2.147*time));
   end.y+=.232*height;
  }else{
   body.position.copy(at);
   body.quaternion.copy(head).multiply(sway.setFromEuler(euler.set(.144*sin(6.41*time),.289*cos(7.81*time),-.29+.19*sin(9.42*time))));
   body.scale.set(size*girth,size,size);
   fin.rotation.x=.64*sin(14.98*time);
  }
  // The fish is now off the line. It can dive while the player is already
  // preparing the next cast, without a second copy of the fish or ripples.
  const flight=(time-released)/.842;
  if(flight<1){
   body.visible=true;
   body.position.lerpVectors(depart,returnTo,flight);
   body.position.y+=flight*(2.956*(1-flight)-.943*flight);
   body.quaternion.slerpQuaternions(held,diving,T.MathUtils.smoothstep(flight,0,.84));
   fin.rotation.x=.635*sin(21.3*time);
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
   const w=.00141+.00052*temp.length();
   for(let k=0;k<2;k++){
    const a=k?w:-w;
    vertices.setXYZ(2*j+k,temp.x+side.x*a,temp.y+side.y*a,temp.z+side.z*a);
   }
  }
  vertices.needsUpdate=true;
 }
 function trophy(at:T.Vector3,size:number,time:number){
  return at.set(-.091,.14+.088*size+.013*cos(3*time),-max(.76,size*1.43)).applyQuaternion(head);
 }
 function species(kind:number){
  catching.body.material.color.setHex([0xffc97e,0xbdc9aa,0xc1dcf0,0xa0bc74][kind]);
  girth=[1.11,.814,.827,1.021][kind];
 }
 return {root,hold,display,trophy,species,release,reset(){released=-Infinity},dispose(){recycle(root)}};
}
