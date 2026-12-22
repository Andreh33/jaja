import * as T from 'three';
import {assembly} from '../pistas-formas';

const {PI,sin,cos,atan2,max}=Math;
const ink=0x20232b,ivory=0xffefd6;
const brown=0x69402c,amber=0xe89023;
export const level=.195;

// Each piece is authored in its joint's own frame. Supplying the identity
// inverse bind matrices makes all the joints share a single indexed draw.
function troupe(mobile:boolean){
 const f=assembly(),bones:T.Bone[]=[],from:number[]=[];
 function joint(parent?:T.Bone,x=0,y=0,z=0){
  const bone=new T.Bone();
  bone.position.set(x,y,z);parent?.add(bone);
  bones.push(bone);from.push(f.vertices);
  return bone;
 }
 function oval(x:number,y:number,z:number,a:number,b:number,c:number,col:number,pitch=0,roll=0,large=false){
  const n=large?(mobile?9:13):(mobile?6:9);
  f.put(new T.SphereGeometry(1,n,Math.ceil(n*.59)).scale(a,b,c).rotateX(pitch).rotateZ(roll),x,y,z,col);
 }
 function build(name:string){
  const layer=f.mesh(name,.725,.018);
  const g=layer.geometry,index=new Uint16Array(f.vertices*4),weight=new Float32Array(f.vertices*4);
  for(let i=0;i<from.length;i++)for(let j=from[i];j<(from[i+1]??f.vertices);j++){
   index[4*j]=i;weight[4*j]=1;
  }
  g.setAttribute('skinIndex',new T.Uint16BufferAttribute(index,4));
  g.setAttribute('skinWeight',new T.Float32BufferAttribute(weight,4));
  const mesh=new T.SkinnedMesh(g,layer.material);
  for(const bone of bones)if(!bone.parent)mesh.add(bone);
  mesh.bind(new T.Skeleton(bones,bones.map(()=>new T.Matrix4())),new T.Matrix4());
  mesh.boundingSphere=new T.Sphere(new T.Vector3(),38);
  mesh.name=name;mesh.receiveShadow=true;mesh.castShadow=!mobile;
  return mesh;
 }
 return {joint,oval,build,bar:f.bar,ring:f.ring};
}

export function wildlife(montijo:boolean,mobile:boolean){
 const {joint,oval,build,bar,ring}=troupe(mobile);
 const motions:((t:number)=>void)[]=[];
 const wakes:T.Vector2[]=[];
 function duck(i:number,plume:number,scale:number,path:(t:number)=>[number,number]){
  const body=joint();body.scale.setScalar(scale);
  const chick=scale<.6,drake=plume===0,white=plume===2,goose=white&&!montijo;
  const breast=white?ivory:chick?0xf8d467:drake?0x823c2a:0xaa7642;
  const feather=white?0xe8e5d9:chick?0xf9d771:drake?0xb7b5ac:0x795335;
  oval(0,.092,-.008,.154,.14,.302,feather,0,0,true);
  oval(0,.134,.141,.132,.122,.141,breast);
  oval(0,.167,-.254,.075,.038,.158,drake?ink:feather,.32);
  for(const side of [-1,1]){
   oval(.114*side,.139,-.043,.05,.083,.231,goose?0x756f67:feather,.133);
   if(!chick){
    oval(.153*side,.142,-.107,.018,.036,.106,white?0xcecbbd:0x294760,.133);
    oval(.149*side,.172,-.116,.016,.018,.094,ivory,.144);
   }
  }
  if(goose)oval(0,.27,.189,.062,.194,.058,ivory,.062);
  const neck=joint(body,0,goose?.33:.159,.178),green=drake?0x105342:breast;
  oval(0,.072,.022,.066,.136,.068,green,.262);
  if(drake)ring(0,.075,.024,.065,.009,ivory,12);
  oval(0,.166,.057,.093,.092,.102,green,0,0,true);
  oval(0,.146,.185,.054,.017,.089,drake?0xffbd30:amber,.114);
  oval(0,.129,.19,.05,.011,.078,brown,.11);
  for(const side of [-1,1]){
   oval(.074*side,.177,.105,.012,.014,.013,ink);
   oval(.082*side,.183,.111,.004,.004,.004,0xffffff);
   oval(.023*side,.163,.177,.004,.002,.009,brown,.121);
  }
  const wake=new T.Vector2();wakes.push(wake);
  motions.push(t=>{
   const [x,z]=path(t),[u,v]=path(t+.046);
   const phase=2.18*i+t*(chick?8.7:4.89);
   const peck=Math.pow(max(0,cos(.741*t+i*3.1)),27);
   wake.set(x,z);
   body.position.set(x,level+.012*sin(phase)*scale,z);
   body.rotation.set(.031*cos(phase)+.187*peck,atan2(u-x,v-z)+.046*sin(phase),.044*sin(phase),'YXZ');
   neck.rotation.set(1.405*peck+.064*cos(phase),.372*sin(t*.819+i),.041*sin(phase));
  });
 }
 for(let i=0;i<3;i++)duck(i,i,i===2&&!montijo?1.373:1.07-.091*i,t=>{
  const a=.198*t+i*2.091;
  return montijo?[.09+5.312*sin(a)+1.55*cos(a),1.81+6.11*cos(a)]:
   [.052+2.617*sin(a)+.463*cos(a),.22+6.77*cos(a)];
 });
 for(let i=0;i<3;i++)duck(i+3,1,.451-i*.037,t=>{
  const a=.198*t+2.091-.134*(i+1);
  return montijo?[.091+5.312*sin(a)+1.55*cos(a)+.157*sin(3*t+i),1.81+6.11*cos(a)]:
   [.052+2.617*sin(a)+.463*cos(a)+.142*sin(3*t+i),.22+6.77*cos(a)];
 });
 // A ground bird trails a folded train of iridescent, eye-spotted feathers.
 function peacock(){
  const body=joint();
  oval(0,.471,0,.163,.197,.366,0x1e7174,.141,0,true);
  for(const d of [-1,1]){
   oval(.119*d,.468,-.013,.071,.151,.277,0x896139,.286);
   oval(.147*d,.493,-.041,.051,.098,.244,0x156866,.264);
   bar([d*.046,.094,.048],[d*.081,.349,0],.014,0x8c785a);
   for(const toe of [-1,1])bar([d*.046,.091,.048],[d*.072+toe*.05,.081,.134],.01,brown);
  }
  const tail=joint(body,0,.542,-.222);
  for(let i=-5;i<=5;i++){
   const a=i/5,w=.19*a,y=.036-.105*a*a,z=-1.426+.541*a*a;
   bar([0,0,0],[w,y,z],.027,0x197051,6,.053);
   oval(w,y+.046,z,.042,.016,.066,0xc0ad43);
   oval(w,y+.055,z+.007,.029,.012,.046,0x1497a0);
   oval(w,y+.063,z+.016,.02,.009,.03,0x183a6a);
  }
  const head=joint(body,0,.513,.201);
  oval(0,.216,.047,.085,.317,.085,0x134e98,.237,0,true);
  oval(0,.48,.123,.082,.08,.102,0x1465b1);
  for(const d of [-1,1]){
   oval(.068*d,.472,.139,.016,.031,.061,ivory,-.27);
   oval(.082*d,.481,.153,.013,.012,.013,ink);
  }
  bar([0,.467,.186],[0,.444,.301],.036,0xaa916b,6,.004);
  for(let i=-2;i<=2;i++){
   bar([0,.554,.091],[i*.032,.667,.029],.004,ink,4);
   oval(i*.032,.667,.029,.022,.026,.012,0x267d88);
  }
  motions.push(t=>{
   const p=t*.384;
   body.position.set(12.1+2.19*cos(p),.004+.013*sin(9*t),2.659+2.19*sin(p));
   body.rotation.y=-p;
   head.rotation.set(.163+.994*Math.pow(max(0,sin(.692*t)),13),.416*sin(t*.927),0);
   tail.rotation.set(-.227+.021*sin(t*4.973),.107+.136*cos(t*1.95),0);
  });
 }
 if(!montijo){
  // A second goose preens at the edge, with one dark wing extended.
  const goose=joint();
  goose.position.set(-1.016,.405,10.225);goose.rotation.y=-1.24;
  for(const s of [-1,1]){
   bar([s*.079,0,0],[s*.082,.198,0],.016,amber,5);
   oval(s*.078,.009,.048,.039,.013,.082,amber);
   oval(s*.139,.305,-.032,.073,.102,.267,0x82766c,.12);
  }
  oval(0,.277,-.024,.185,.156,.361,ivory,.082,0,true);
  const neck=joint(goose,0,.353,.229);
  oval(0,.147,.029,.064,.186,.067,ivory,.16);
  oval(0,.312,.093,.092,.093,.124,ivory);
  for(const s of [-1,1])oval(.079*s,.319,.134,.016,.016,.016,ink);
  oval(0,.297,.243,.054,.024,.094,amber);
  motions.push(t=>neck.rotation.set(.205+.641*sin(.75*t),1.668+1.281*cos(.972*t),.041));
  peacock();
  for(let i=0;i<2;i++){
   const root=joint(),fur=i===0?ivory:0xaf8a69;
   oval(0,.159,0,.118,.123,.198,fur,-.18);
   oval(0,.194,-.198,.058,.06,.062,ivory);
   const head=joint(root,0,.234,.167);
   oval(0,0,0,.091,.092,.094,fur);
   oval(0,-.024,.09,.019,.013,.012,0xd3877d);
   for(const d of [-1,1]){
    oval(.067*d,.021,.055,.012,.013,.011,ink);
    oval(.05*d,.15,-.021,.034,.113,.031,fur,-.239,-.176*d);
    oval(.05*d,.154,.002,.016,.089,.012,0xebbaa2,-.239,-.176*d);
   }
   motions.push(t=>{
    const ph=t*.621+i*3.11,k=(ph/PI)%1;
    const hop=max(0,sin(k*PI*3))*Number(k<.334);
    root.position.set(7.32+i*1.66+.78*sin(ph),.087+.183*hop,6.11+.668*i+.4*cos(ph));
    root.rotation.y=ph+PI/2;head.rotation.x=.331+.42*sin(t*3+i);
   });
  }
 }
 const mesh=build('Ánades y crías'+(montijo?'':' · pavo real y conejos'));
 return {mesh,wakes,tick(t:number){for(const move of motions)move(t)}};
}

// Only decorative bones. There are no Body, Part, traffic or combat links.
export function paseo(montijo:boolean,mobile:boolean){
 const {joint,oval,build,bar}=troupe(mobile);
 const group=new T.Group();group.name='Familias del parque';
 const motions:((t:number)=>void)[]=[];
 for(const [i,tint] of [0xe67738,0x207a8d,0xc64e65,0xeac349].entries()){
  const adult=i===3;
  const skin=[0xc8855d,0xecac7c,0x9d6242,0xdfa273][i],hair=i===1?brown:0x392c28;
  const denim=i===2?0x476487:0x293d54;
  const root=joint();
  const scale=adult?1:i===0?.717:.761;
  root.scale.setScalar(scale);
  const torso=joint(root);
  oval(0,.016,0,.158,.131,.119,denim);
  bar([0,.032,0],[0,.411,.026],.152,tint,10,.177);
  oval(0,.409,.022,.215,.105,.132,tint);
  oval(0,.492,.032,.078,.099,.074,skin);
  const head=joint(torso,0,.562,.028);
  head.scale.setScalar(adult?1:1.142);
  oval(0,.059,0,.102,.136,.105,skin,0,0,true);
  oval(0,.136,-.016,.115,.092,.117,hair);
  oval(0,.084,-.062,.108,.103,.071,hair);
  if(i===2||adult)oval(0,.116,-.162,.057,.086,.084,hair,.518);
  else{
   oval(0,.173,0,.117,.079,.127,tint);
   oval(0,.149,.111,.099,.012,.088,tint);
  }
  for(const d of [-1,1]){
   oval(.04*d,.062,.098,.009,.011,.006,ink);
   oval(.099*d,.051,.002,.017,.025,.014,skin);
  }
  oval(0,.034,.106,.017,.02,.017,skin);
  oval(0,.004,.095,.026,.004,.005,brown);
  const limbs=[-1,1].map(d=>{
   const thigh=joint(root,.08*d);
   bar([0,0,0],[0,-.404,0],.09,denim,7,.056);
   oval(0,-.404,0,.058,.062,.058,denim);
   const knee=joint(thigh,0,-.404,0);
   bar([0,0,0],[0,-.398,-.011],.058,adult?denim:skin,7,.038);
   bar([0,-.297,0],[0,-.394,-.011],.047,ivory,7,.043);
   oval(0,-.401,.048,.061,.049,.132,ivory);
   oval(0,-.384,.024,.063,.048,.113,tint);
   const arm=joint(torso,.183*d,.406,.02);
   bar([0,0,0],[0,-.292,0],.053,skin,7,.039);
   bar([0,0,0],[0,-.139,0],.073,tint,7,.061);
   const elbow=joint(arm,0,-.292,0);
   bar([0,0,0],[0,-.246,0],.044,skin,7,.031);
   oval(0,-.283,.002,.042,.069,.043,skin);
   return {d,thigh,knee,arm,elbow};
  });
  motions.push(t=>{
   const a=(adult?.162:.367)*t+[0,.753,2.994,4.41][i],phase=t*(adult?5.39:10.619)+i*2.086;
   const radius=adult?7.81:6.74+.227*i;
   root.position.set((montijo?-20:-13.55)+radius*sin(a),
    .078+scale*(.845+(adult?.018:.043)*cos(2*phase)),
    (montijo?-13.097:2.17)+radius*cos(a));
   root.rotation.y=PI/2+a;
   torso.rotation.set(adult?.043:.202,.132*cos(phase),adult?0:.083);
   head.rotation.y=.344*sin(.893*t+i);
   for(const {d,thigh,knee,arm,elbow} of limbs){
    const swing=d*sin(phase),bend=max(0,-d*cos(phase));
    thigh.rotation.x=-.14-swing*(adult?.314:.612)-(adult?.061:.405)*bend;
    knee.rotation.x=.207+(adult?.596:1.124)*bend;
    arm.rotation.x=.166+swing*(adult?.302:.724);
    arm.rotation.z=d*(.176+.066*swing);
    elbow.rotation.x=adult?-.329:-1.355+.166*swing;
   }
  });
 }
 const mesh=build('Vuelta al paseo');
 group.add(mesh);
 return {group,mesh,tick(t:number){if(group.visible)for(const move of motions)move(t)}};
}
