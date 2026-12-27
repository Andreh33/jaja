import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {assembly,recycle} from '../pistas-formas';
import {model} from '../paseantes/model';
import {rest} from '../paseantes/rig';

const black=0x20232b,glass=0x173040,silver=0xced0c8,white=0xfafffb,amber=0xffcc37,lime=0xefee23,red=0xcd2531;
const {PI,cos,sin}=Math;
function letters(fire:boolean,width:number){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle=fire?'#a21d23':'#145292';ctx.fillRect(0,0,512,96);
 ctx.fillStyle='#fffeec';ctx.font='900 57px Arial';ctx.textAlign='center';
 ctx.fillText(fire?'BOMBEROS   112':'AMBULANCIA   112',256,69,485);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;map.anisotropy=4;
 const mat=new T.MeshBasicMaterial({map});
 const geom=new T.PlaneGeometry(3.21,.49),left=new T.Mesh(geom,mat),right=left.clone();
 right.rotation.y=PI/2;left.rotation.y=-PI/2;
 left.position.set(-width-.02,2.52,1.119);right.position.set(width+.02,2.52,1.119);
 return {left,right,map};
}
export function responder(fire:boolean,mobile:boolean,staff?:'nurse'|'doctor'){
 const g=model(staff?(staff==='nurse'?1:0):fire?2:0,mobile?2:staff?0:1);
 const palette=[white,fire?0x303443:0xffe251,0x184062,fire?0xca8965:0xecaf88,0x211c18].map(c=>new T.Color(c));
 if(staff){
  palette[1].setHex(staff==='doctor'?0x218687:0xe9f3ed);
  palette[2].setHex(staff==='doctor'?0x123947:0x168386);
  palette[3].setHex(staff==='doctor'?0xc58a6a:0xe0aa84);
  palette[4].setHex(staff==='doctor'?0x544238:0x703d2b);
 }
 const {position,color,dye,joint}=g.attributes;
 for(let i=0;i<position.count;i++){
  const p=rest[joint.getX(i)],y=position.getY(i)+p[1],x=position.getX(i)+p[0],z=position.getZ(i)+p[2];
  position.setXYZ(i,x,y,z);
  const c=palette[dye.getX(i)];
  if(!staff&&((y>1.143&&y<1.277)||(y>.186&&y<.31)))color.setXYZ(i,.93,.97,.22);
  else color.setXYZ(i,color.getX(i)*c.r,color.getY(i)*c.g,color.getZ(i)*c.b);
 }
 g.computeBoundingSphere();
 // Bind the existing citizen geometry once. All subsequent gait updates
 // are skeletal, with no geometry upload during an intervention.
 const indices=new Uint16Array(joint.count*4),weights=new Float32Array(joint.count*4);
 for(let i=0;i<joint.count;i++){indices[i*4]=joint.getX(i);weights[i*4]=1}
 g.setAttribute('skinIndex',new T.Uint16BufferAttribute(indices,4));
 g.setAttribute('skinWeight',new T.Float32BufferAttribute(weights,4));
 const m=new T.SkinnedMesh(g,new T.MeshStandardMaterial({vertexColors:true,roughness:.72}));
 const parent=[-1,0,1,1,3,4,1,6,7,0,9,10,0,12,13];
 const bones=rest.map(()=>new T.Bone());
 for(const [i,b] of bones.entries()){
  const [x,y,z]=rest[i],p=parent[i],origin=p<0?[0,0,0]:rest[p];
  b.position.set(x-origin[0],y-origin[1],z-origin[2]);
  (p<0?m:bones[p]).add(b);
 }
 m.bind(new T.Skeleton(bones));
 const gear=assembly();
 if(staff){
  // Lanyard and ID badge, tucked in front of the scrub top.
  for(const s of [-1,1])gear.bar([s*.066,1.446,-.067],[0,1.249,-.147],.007,0x114965,5);
  gear.box(0,1.196,-.139,.085,.109,.012,0xf6f5e6);
  gear.box(0,1.232,-.147,.086,.029,.006,0x0e6575);
  gear.box(.016,1.201,-.147,.034,.029,.006,0x608492);
  gear.box(-.017,1.169,-.147,.029,.008,.006,0x348e7d);
 }else if(fire){
  gear.put(new T.SphereGeometry(.144,10,6,0,PI*2,0,1.76).scale(1,1.05,1.15),0,1.663,0,amber);
  gear.bar([0,1.631,0],[0,1.651,0],.166,amber,12);
 }else{
  gear.put(new RoundedBoxGeometry(.224,.244,.325,1,.04),.26,.741,0,red);
  gear.box(.373,.741,0,.009,.038,.128,white);
  gear.box(.373,.741,0,.009,.128,.038,white);
 }
 const radio=assembly();
 radio.put(new RoundedBoxGeometry(.067,.141,.064,1,.011),0,-.074,-.028,black);
 radio.bar([0,-.144,-.028],[0,-.216,-.028],.008,black,5);
 radio.box(.033,-.11,-.028,.009,.023,.047,amber);
 if(!staff)bones[5].add(radio.mesh('Radio'));
 const ix=staff?1:fire?2:8;
 const prop=gear.mesh('Equipo de intervención');
 const offset=rest[ix];
 prop.position.set(-offset[0],-offset[1],-offset[2]);bones[ix].add(prop);
 function gait(t:number,parked:number){
  const running=sin(parked*5*PI),stride=sin(parked*PI)**.31;
  const hand=running*stride,lean=T.MathUtils.smoothstep(parked,.84,1);
  bones[9].rotation.x=hand*.529; bones[12].rotation.x=-hand*.529;
  bones[10].rotation.x=-.481*stride*Math.max(0,cos(parked*5*PI));
  bones[13].rotation.x=-.481*stride*Math.max(0,-cos(parked*5*PI));
  bones[3].rotation.x=-hand*.474+.128;
  bones[6].rotation.x=hand*.213+.117;
  bones[4].rotation.x=.296+lean*2.169;
  bones[3].rotation.z=-.064-.317*lean;
  bones[4].rotation.z=.085+.61*lean;
  bones[1].rotation.x=-.098*stride-.041*lean;
  bones[2].rotation.y=.24*cos(t*1.431)*lean;
  bones[2].rotation.x=-.218*lean;
 }
 return {m,gait};
}
export function unidad(fire:boolean,mobile:boolean){
 const root=new T.Group();
 root.name=fire?'Vegas Bajas · Bomberos':'Vegas Bajas · Ambulancia';
 const f=assembly(),lights=assembly(),bar=assembly(),rims=assembly();
 const w=fire?1.172:1.027,paint=fire?red:lime,roof=fire?3.13:2.86,front=fire?-3.347:-3.039;
 const r=fire?.468:.39;
 const details=assembly();
 function panel(x:number,y:number,z:number,a:number,b:number,d:number,col:number,radius=.076){
  f.put(new RoundedBoxGeometry(a,b,d,1,radius),x,y,z,col);
 }
 // Cab with inset front glazing, cant rails, side mirrors and running boards.
 const cab=front+.985;
 panel(0,.583,.04,1.77,.403,5.78,black);
 panel(0,1.028,cab,2*w,1.017,1.97,paint,.148);
 panel(0,1.904,cab+.112,2*w-.101,1.107,1.73,glass,.111);
 panel(0,2.478,cab+.133,2*w-.018,.24,1.843,white,.102);
 f.box(0,.615,front,2*w-.083,.245,.144,fire?white:black);
 f.box(0,1.007,front-.021,1.116,.591,.114,black);
 for(let i=0;i<5;i++)f.box(0,.784+i*.106,front-.081,1.06,.023,.014,silver);
 f.box(0,.612,front-.075,.523,.119,.034,white);
 panel(0,1.37,front+.176,2*w-.076,.186,.482,paint);
 f.box(0,2.231,front+.224,.175,.094,.064,black);
 f.box(0,1.947,front+.217,.017,.813,.016,black);
 f.box(0,1.52,front+.212,w*1.72,.071,.029,black);
 for(let i=0;i<2;i++){
  const u=(i-.5)*w*.867;
  f.bar([u+.296,1.499,front+.201],[u-.018,1.638,front+.201],.018,black,4);
  f.bar([u-.391,1.663,front+.196],[u+.278,1.605,front+.196],.024,black,4);
 }
 f.box(0,1.356,front-.062,.563,.151,.02,white);
 for(const side of [-1,1]){
  f.box(side*.178,1.356,front-.073,.037,.102,.017,0x12508c);
  f.box(side*.178,1.356,front-.073,.104,.037,.017,0x12508c);
 }
 f.box(0,1.356,front-.071,.036,.113,.017,0x12508c);
 f.box(0,1.356,front-.071,.113,.036,.017,0x12508c);
 for(const side of [-1,1]){
  const x=w*side;
  f.bar([x*.944,1.038,cab-.703],[x*.944,2.452,cab-.683],.081,paint,6);
  f.box(x*.945,1.977,cab+.613,.138,1.065,.468,paint);
  f.bar([x*.947,1.729,cab-.577],[x*1.206,1.919,cab-.58],.026,black);
  panel(x*1.175,1.969,cab-.58,.169,.374,.112,black,.039);
  f.box(x,1.303,cab+.346,.034,.059,.239,black);
  f.box(x,.467,cab+.72,.264,.098,.644,silver);
  f.box(x*.68,1.047,front-.029,.341,.226,.103,black);
  lights.box(x*.68,1.073,front-.081,.284,.154,.031,0xfff5df);
  lights.box(x*.858,1.056,front-.057,.074,.134,.053,amber);
  f.box(x*.971,1.32,-.786,.07,1.777,.29,paint);
  f.box(x*.961,1.88,-.786,.115,1.13,.073,black);
  bar.box(x*.56,2.67,cab-.376,.59,.131,.229,0x007aff);
  bar.box(x*.321,1.118,front-.092,.147,.067,.039,0x006af5);
  f.box(x*.964,1.953,cab+.167,.049,.991,.039,black);
  panel(x*.981,1.222,cab+.407,.047,.263,.257,white,.019);
  f.box(x,1.222,cab+.407,.025,.146,.038,fire?amber:0x1558ae);
  f.box(x,1.222,cab+.407,.025,.039,.146,fire?amber:0x1558ae);
  f.box(x,1.196,cab-.244,.021,.129,.892,fire?white:0x135998);
  f.box(x,1.124,cab-.244,.022,.032,.892,fire?amber:0x92be4d);
  f.box(x*.97,1.003,cab+.732,.039,.031,.164,black);
  for(let j=0;j<3;j++)lights.box(x*.981,.755,j*.811-.12,.105,.068,.168,amber);
  for(const z of [1.907,cab-.094]){
   for(let i=0;i<10;i++){
    const a=PI*i/10,b=PI*(i+1)/10,radius=r+.004;
    f.bar([x*1.005,r+sin(a)*radius,z+cos(a)*radius],
     [x*1.005,r+sin(b)*radius,z+cos(b)*radius],.047,black,5);
   }
  }
 }
 f.box(0,2.609,cab-.376,w*1.843,.066,.213,black);
 f.box(0,2.661,cab-.376,w*.574,.095,.189,white);
 // Body, shutters, reflective livery, dual rear doors and roof equipment.
 panel(0,(roof+.674)/2,1.07,2*w,roof-.674,3.994,paint,.093);
 for(const side of [-1,1]){
  const x=w*side;
  f.box(x,1.121,1.089,.018,.213,3.8,fire?white:0x165ca2);
  if(fire){
   for(let j=0;j<3;j++){
    const z=-.21+j*1.278;
    f.box(x,1.723,z,.02,.964,1.167,silver);
    for(let k=0;k<8;k++)f.box(x+side*.013,1.311+k*.111,z,.014,.017,1.167,0x898c92);
    f.box(x+side*.03,1.418,z,.021,.054,.352,black);
   }
   for(let j=0;j<2;j++)f.box(side*(.3+j*.546),roof+.135,.192,.076,.124,5.442,silver);
   for(let j=0;j<16;j++)f.box(side*.57,roof+.135,-2.323+j*.327,.546,.069,.069,silver);
   f.box(.57*side,roof+.051,.239,.088,.153,2.993,black);
  }else{
   for(let j=0;j<10;j++)f.box(x,1.386,-.624+.378*j,.021,.237,.378,j%2?0x1457a0:0xc2ec5a);
   for(let j=0;j<3;j++)f.put(new T.BoxGeometry(.036,.16,.736).rotateX(j*PI/3),x,1.916,1.2,0x17538e);
   f.box(x+side*.031,1.916,1.2,.03,.529,.074,white);
  }
  panel(side*w*.445,1.926,3.071,w*.863,1.791,.051,fire?silver:lime,.017);
  panel(side*w*.445,2.156,3.106,w*.656,.625,.041,glass,.019);
  for(let k=0;k<4;k++)f.put(new T.BoxGeometry(w*.91,.118,.023).rotateZ(.292*side),side*w*.427,1.019+k*.194,3.123,k%2?lime:red);
  lights.box(x*.932,1.019,3.086,.084,.359,.079,0xfa230e);
  bar.box(x*.764,roof-.105,3.083,.217,.138,.047,0x157fff);
 }
 f.box(0,.619,3.115,1.99,.148,.22,silver);
 if(!fire){
  panel(0,roof+.14,1.38,1.08,.284,1.344,white);
  for(let i=0;i<9;i++)f.box(0,roof+.287,.984+i*.106,.849,.023,.039,black);
 }else{
  for(const s of [-1,1])f.bar([s*.435,2.821,-1.62],[s*.435,3.266,-1.62],.036,black,5);
  f.box(0,2.754,-1.631,1.1,.139,.223,black);
 }
 for(const side of [-1,1])for(const z of [1.907,cab-.094]){
  const x=w*side;
  f.bar([x*.722,r,z],[x*1.014,r,z],r,0x181a1b,16);
  f.bar([x*1.014,r,z],[x*1.023,r,z],r*.662,0xb7b9ba,16);
  f.bar([x*1.023,r,z],[x*1.038,r,z],r*.251,silver,10);
  f.bar([x*1.039,r,z],[x*1.041,r,z],r*.094,black,10);
 }
 for(let k=0;k<8;k++){
  const h=r*.471*sin(k*PI/4),v=r*.471*cos(k*PI/4);
  details.bar([0,h,v],[.006,h,v],.042,black,6);
 }
 const hubs=details.mesh('Llantas',.31,.54);
 const wheels=new T.InstancedMesh(hubs.geometry,hubs.material,4),matrix=new T.Matrix4(),rotation=new T.Matrix4();
 wheels.instanceMatrix.setUsage(T.DynamicDrawUsage);
 root.add(wheels);
 function roll(s:number){
  rotation.makeRotationX(-s/r);
  let i=0;
  for(const side of [-1,1])for(const z of [1.907,cab-.094]){
   matrix.makeRotationY(side===1?0:PI).premultiply(rotation).setPosition(side*w*1.025,r,z);
   wheels.setMatrixAt(i++,matrix);
  }
  wheels.instanceMatrix.needsUpdate=true;
 }
 // Folding cones stay on the shoulder once the crew has dismounted.
 for(const side of [-1,1])for(let i=0;i<2;i++){
  const u=side*1.29,v=i?3.934:-4.084;
  rims.box(u,.031,v,.31,.06,.31,black);
  rims.bar([u,.062,v],[u,.551,v],.126,0xff491a,8,.029);
  rims.bar([u,.263,v],[u,.342,v],.092,white,8,.078);
 }
 const cones=rims.mesh('Conos'),beacons=bar.mesh('Puente azul'),headlights=lights.mesh('Luces de posición');
 headlights.material.emissive.setHex(0xfedea3);headlights.material.emissiveIntensity=.33;
 beacons.material.emissive.setHex(0x179bff);
 const {m:person,gait}=responder(fire,mobile);
 const shell=f.mesh('Unidad 112',.38,.29);
 const sign=letters(fire,w);
 if(sign)root.add(sign.left,sign.right);
 root.add(shell,headlights,beacons,person,cones);
 const shadow=new T.Mesh(new T.PlaneGeometry(w*2.013,5.59),new T.MeshBasicMaterial({color:0x282527,transparent:true,opacity:.38,depthWrite:false}));
 shadow.position.y=.056;shadow.rotation.x=-PI/2;
 root.add(shadow);
 function animate(t:number,parked:number,side:number,metres=0){
  roll(metres);
  beacons.material.emissiveIntensity=.15+2.67*Math.max(0,cos(t*10+(fire?0:PI)))**4;
  person.visible=parked>.01;
  cones.visible=parked>.638;
  if(person.visible){
   gait(t,parked);
   person.position.set(side*(w+.575),.026+.034*sin(parked*PI*10),-1.11-parked*2.348);
   person.rotation.y=side*parked*.517;
  }
 }
 animate(0,0,1);
 return {root,animate,dispose(){person.skeleton.dispose();sign?.map.dispose();recycle(root)}};
}