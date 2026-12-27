import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {assembly,recycle} from '../pistas-formas';
import {apoyo} from '../pueblo/apoyo';
import {unidad,responder} from './unidad';
import {pitch,desk,beds,van} from './hospital';

const {PI,sin,cos,max}=Math;
const white=0xf0f0e2,steel=0xa9b8ba,teal=0x187679,nightBlue=0x12354b,orange=0xff722c,ink=0x1d2b37;
type Batch=ReturnType<typeof assembly>;

// A single atlas keeps distant lettering sharp without requesting webfonts.
function signs(){
 const rows:[string,number,number,number,number,number,number,number][]=[];
 function add(text:string,x:number,y:number,z:number,w:number,h:number,angle=PI,bg=nightBlue){
  rows.push([text,x,y,z,w,h,angle,bg]);
 }
 function mesh(){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=1024;canvas.height=rows.length*96;
  const ctx=canvas.getContext('2d');if(!ctx)return;
  ctx.textAlign='center';ctx.textBaseline='middle';
  const position:number[]=[],uv:number[]=[],index:number[]=[];
  rows.forEach(([text,x,y,z,w,h,angle,bg],k)=>{
   const top=k*96;
   ctx.fillStyle='#'+bg.toString(16).padStart(6,'0');ctx.fillRect(0,top,1024,96);
   ctx.font='900 62px Arial';
   const scale=1024/(96*w/h);
   ctx.save();ctx.scale(scale,1);
   ctx.fillStyle=bg===0xf9ba32?'#183145':'#fffefa';
   ctx.fillText(text,512/scale,top+51,940/scale);ctx.restore();
   for(const [a,b] of [[-1,-1],[1,-1],[1,1],[-1,1]]){
    position.push(x+a*w*.5*cos(angle),y+b*h*.5,z-a*w*.5*sin(angle));
    uv.push(a>0?.996:.004,1-(k+(b>0?.027:.973))/rows.length);
   }
   const i=k*4;index.push(i,i+1,i+2,i,i+2,i+3);
  });
  const g=new T.BufferGeometry();
  g.setAttribute('position',new T.Float32BufferAttribute(position,3));
  g.setAttribute('uv',new T.Float32BufferAttribute(uv,2));g.setIndex(index);
  const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
  const board=new T.Mesh(g,new T.MeshBasicMaterial({map:texture}));
  board.name='Señalización · 112';return board;
 }
 return {add,mesh};
}
type Signs=ReturnType<typeof signs>;
function lifeStar(a:Batch,x:number,y:number,z:number,r:number,direction:number){
 for(let j=0;j<3;j++){
  a.put(new T.BoxGeometry(r*.56,r*2,.031).rotateZ(j*PI/3),x,y,z,0x126396);
 }
 a.bar([x,y-.62*r,z+direction*.026],[x,y+.63*r,z+direction*.026],.032,white);
 for(let i=0;i<15;i++){
  const arc=(k:number):[number,number,number]=>[x+.149*r*sin(k*.58),y+(.038*k-.27)*r,z+direction*.054];
  a.bar(arc(i),arc(i+1),.019,white,5);
 }
}
function canopy(a:Batch,lights:Batch,label:Signs){
 // Creased roof sections and a double ridge, with canvas suspended between ribs.
 function height(x:number){return 4.82-.102*x-.038*x*x}
 const sag=(z:number)=>.072*Math.sin(PI*z/2.8)**2;
 for(const s of [-1,1]){
  const dir=s<0?PI:0;
  for(let i=0;i<7;i++){
   const x=i*.89,right=x+.89,dh=height(right)-height(x);
   for(let j=0;j<16;j++){
    const z=-5.66+.7075*j;
    const g=new T.BoxGeometry(.892,.044,.712);
    const p=g.attributes.position;
    for(let k=0;k<p.count;k++)p.setY(k,p.getY(k)+p.getX(k)*s*dh/.892-sag(z+p.getZ(k)+.356));
    g.computeVertexNormals();
    a.put(g,(x+.445)*s,height(x)+dh*.5,z+.35375,i===6?teal:i%3===0?0xe8eadf:0xf9f7f1);
   }
   for(let j=-2;j<=2;j++){
    a.bar([s*x,height(x)-.096,j*2.8],[s*right,height(right)-.096,j*2.8],.066,steel);
   }
  }
  for(let j=-2;j<=2;j++){
   const x=6*s,z=j*2.8;
   if(s>0&&j===0)continue;
   a.bar([x,0,z],[x,2.88,z],.081,steel,9);
   a.bar([x,1.88,z],[x-s*1.41,3.41,z],.039,steel,6);
   a.box(x,.104,z,.404,.205,.317,ink);
  }
  for(let j=0;j<4;j++){
   const z=-4.2+j*2.8,x=6*s;
   if(s>0&&(j===1||j===2)){
    a.box(x,1.4,z+(j===1?-.7:.7),.08,2.8,1.4,white);continue;
   }
   a.box(x,.644,z,.075,1.29,2.8,white);
   a.box(x,2.51,z,.077,.69,2.8,white);
   a.box(x,1.734,z,.035,.914,2.8,0x83a6ae);
   for(let k=-2;k<=2;k++)a.box(x,1.736,z+k*.58,.078,.933,.035,white);
   for(const u of [-1,1])a.box(x,1.73,z+1.314*u,.08,.91,.2,white);
   a.box(x,.415,z,.083,.32,2.8,teal);
  }
  for(let j=-1;j<=1;j++){
   const shade=new T.CylinderGeometry(.062,.062,1.62,8).rotateX(PI/2);
   a.box(s*2.94,3.66,j*3,.273,.095,1.72,nightBlue);
   lights.put(shade,s*2.94,3.592,j*3,0xeafffb);
   for(const u of [-1,1])a.bar([s*2.94,3.64,j*3+u*.58],[s*2.94,4.21,j*3+u*.58],.012,ink,4);
  }
  // Flat gables close the ridge above two roll-up entrances.
  const z=s*5.6;
  for(let i=-21;i<=21;i++){
   const x=i*.277,h=height(Math.abs(x))-.014;
   a.box(x,(h+2.69)*.5,z,.28,h-2.69,.041,white);
  }
  for(const u of [-1,1]){
   a.box(u*3.96,1.35,z,4.12,2.7,.068,white);
   a.box(u*3.96,.476,z,4.12,.442,.081,teal);
   a.box(u*3.96,.804,z,4.12,.091,.092,orange);
   a.box(u*1.9,1.407,z,.143,2.814,.155,teal);
   a.bar([u*1.82,.05,z],[u*1.82,2.74,z],.046,steel);
   lifeStar(a,u*3.97,1.8,z+s*.068,.635,s);
   for(let j=0;j<4;j++)a.box(u*(2.14+j*.272),1.673,z,.049,1.63,.092,0xe4e5da);
   a.box(u*1.76,.308,z,.23,.616,.22,orange);
  }
  a.bar([-1.85,2.697,z],[1.85,2.697,z],.131,teal,14);
  a.box(0,3.22,z,6.69,.798,.154,nightBlue);
  a.box(0,3.612,z,6.72,.053,.166,orange);
  label.add('HOSPITAL DE CAMPAÑA',0,3.225,z+s*.081,6.504,.694,dir);
  label.add('112   /   MONTIJO',0,4.13,z+s*.066,3.14,.466,dir,teal);
  label.add(s>0?'SALIDA     ↑':'SALIDA     /     FERIA',0,3.225,z-s*.081,3.92,.516,dir+PI,teal);
  for(const end of [-1,1]){
   const x=end*4.014;
   a.box(x,2.911,z+s*.158,1.161,.114,.362,nightBlue);
   lights.box(x,2.849,z+s*.206,.844,.046,.265,white);
   for(let j=0;j<3;j++){
    const u=end*(1.85+j*.208);
    a.box(u,.059,s*5.87,.135,.022,.402,0xf5bd48);
   }
  }
 }
 a.box(0,.01,0,12.12,.078,11.38,0x829396);
 for(let i=-5;i<=5;i++)a.box(i,.051,0,.009,.003,11.28,0x5b797c);
 for(let j=-5;j<=5;j++)a.box(0,.051,j,12.08,.003,.009,0x5b797c);
 for(const side of [-1,1])a.box(1.33*side,.052,0,.055,.005,11.27,0xd1dad0);
 for(let j=-1;j<=1;j++){
  const z=j*3.12;
  for(const s of [-1,1])a.bar([s*.245,.056,z-.172],[0,.056,z+.1],.033,white,4);
 }
}
function stretcher(a:Batch,lights:Batch,label:Signs,i:number){
 const {x,z,color,name}=beds[i],s=x>0?1:-1;
 for(const end of [-1,1]){
  for(const edge of [-1,1]){
   const u=x+end*.819,v=z+edge*.306;
   a.bar([u,.137,v-.036],[u,.137,v+.036],.092,ink,10);
   a.bar([u,.137,v-.039],[u,.137,v+.039],.036,steel,10);
   a.bar([u,.137,v],[u,.249,v],.025,steel,6);
   a.bar([u,.208,v],[x-end*.55,.726,v],.031,steel,6);
   a.bar([x+end*.69,.781,v],[x+end*.69,.987,v],.018,steel);
  }
  a.bar([x-.69,.987,z+.309*end],[x+.69,.987,z+.309*end],.019,steel);
 }
 a.put(new RoundedBoxGeometry(2.18,.136,.801,1,.057),x,.724,z,nightBlue);
 a.put(new RoundedBoxGeometry(2.08,.123,.764,1,.05),x,.849,z,0xdce9e7);
 a.put(new RoundedBoxGeometry(.424,.106,.603,2,.048),x+.743*s,.946,z,white);
 a.put(new RoundedBoxGeometry(.969,.051,.725,1,.021),x-.25*s,.914,z,color);
 a.bar([x+.885*s,.23,z+.42],[x+.885*s,2.37,z+.42],.018,steel);
 a.bar([x+.885*s,2.37,z+.42],[x+.624*s,2.37,z+.42],.017,steel);
 a.put(new RoundedBoxGeometry(.151,.236,.065,1,.024),x+.655*s,2.201,z+.42,0xc1ddd7);
 a.box(x+.655*s,2.24,z+.42,.16,.064,.078,white);
 const angle=-s*PI/2;
 a.box(x-1.09*s,.711,z,.083,.302,.795,color);
 label.add(name,x-1.136*s,.713,z,.77,.186,angle,color);
 a.box(x+.935*s,1.557,z,.122,.428,.578,ink);
 lights.box(x+.869*s,1.561,z,.012,.357,.486,0x122336);
 for(let j=0;j<21;j++){
  const p=(j:number):[number,number,number]=>[x+.859*s,1.561+(.016*sin(j*.7)+(j===10?.116:j===11?-.06:0)),z+.019*(j-10)];
  lights.bar(p(j),p(j+1),.005,0x67d9ad,4);
 }
}

function reception(a:Batch,lights:Batch,label:Signs){
 const {x,z}=desk;
 a.box(x,.467,z,2.25,.84,.654,teal);
 a.box(x,.931,z,2.32,.083,.73,white);
 a.box(x,.238,z,2.274,.064,.677,orange);
 label.add('TRIAJE',x,.574,z-.338,1.67,.384);
 label.add('TRIAJE',x+1.141,.674,z,.59,.167,PI/2);
 a.box(x-.646,1.171,z,.487,.305,.066,ink);
 a.box(x-.646,1.056,z,.079,.173,.069,ink);
 a.box(x-.646,.995,z,.431,.031,.128,ink);
 lights.box(x-.646,1.183,z+.037,.447,.253,.007,0x268493);
 for(let i=0;i<3;i++){
  const u=x+.026+i*.292;
  a.box(u,.986,z,.25,.043,.37,beds[i].color);
  for(let j=0;j<3;j++)a.box(u+j*.004,1.014+.009*j,z,.23,.008,.288,white);
 }
 for(let j=-1;j<=1;j++){
  const z=-2.971+j*.94;
  a.put(new RoundedBoxGeometry(.963,1.109,.913,1,.04),4.94,.598,z,white);
  a.box(4.94,1.177,z,1.051,.045,.93,teal);
  for(let k=0;k<4;k++){
   a.box(4.449,.329+k*.226,z,.02,.216,.827,0xc0d4d7);
   a.box(4.429,.378+k*.226,z,.041,.045,.231,ironGrey);
  }
  for(let i=0;i<3;i++){
   const h=i%2?.19:.227,u=z-.29+i*.269;
   a.bar([4.94,1.202,u],[4.94,1.202+h,u],.064,0xbccfca,8);
   a.bar([4.94,1.202+h,u],[4.94,1.26+h,u],.041,teal,8);
   a.bar([4.94,1.242,u],[4.94,1.311,u],.066,white,8);
  }
 }
 for(const i of [-1,1])a.bar([-4.42+i*1.41,.054,2.04],[-4.42+i*1.41,2.12,2.04],.029,steel);
 a.bar([-5.83,2.127,2.04],[-3.01,2.127,2.04],.017,steel);
 for(let i=0;i<18;i++){
  const x=-5.74+i*.154;
  a.box(x,1.157,2.04+(i%2?.01:-.01),.166,1.783,.046,i%2?0x619ba0:0x49878f);
  if(i%2)a.put(new T.TorusGeometry(.051,.009,5,9).rotateY(PI/2),x,2.075,2.04,steel);
 }
}
const ironGrey=0x5b727b;
export function carpa(scene:T.Scene,mobile:boolean,y:number){
 const root=new T.Group();root.name='Hospital de campaña · Montijo';
 root.position.set(pitch.x,y,pitch.z);
 const a=assembly(),lights=assembly(),label=signs();
 canopy(a,lights,label);reception(a,lights,label);
 for(let j=0;j<beds.length;j++)stretcher(a,lights,label,j);
 const signsMesh=label.mesh();
 if(signsMesh)root.add(signsMesh);
 const shell=a.mesh('Carpa sanitaria y camillas',.752,.062);
 const light=lights.mesh('Monitores y fluorescentes',.51,.14);
 const shadows=apoyo([-4.38,.32,1.56,.68],[-4.38,3.71,1.56,.68],[4.38,3.71,1.56,.68],
  [desk.x,desk.z,1.71,.713],[4.94,-2.971,.97,2.06],[-2.65,-2.85,.29,.298],[3.3,-2.95,.32,.38]);
 shadows.position.y=.049;
 const rim=apoyo([-3.98,-5.56,3.71,.91],[3.98,-5.56,3.71,.91],
   [-3.98,5.56,3.71,.91],[3.98,5.56,3.71,.91],
   [-5.98,0,1.03,8.52],[5.98,0,1.03,8.52]);
 root.add(shell,light,shadows,rim);
 const ambulance=unidad(false,mobile);
 ambulance.root.position.set(van.x,.004,van.z);root.add(ambulance.root);
 // This vehicle is on reserve, not another siren incident.
 const siren=ambulance.root.getObjectByName('Puente azul') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
 siren.material.emissiveIntensity=.093;
 const nurse=responder(false,mobile,'nurse'),doctor=responder(false,mobile,'doctor');
 // The duty doctor checks a compact electronic chart.
 const tablet=assembly();
 tablet.put(new RoundedBoxGeometry(.16,.026,.228,1,.008),-.061,-.065,.033,ink);
 tablet.box(-.061,-.048,.033,.143,.011,.207,0x68b3b7);
 for(let i=0;i<5;i++)tablet.box(-.069,-.041,-.045+i*.03,i===0?.096:.116,.005,.014,white);
 const slate=tablet.mesh('Parte de asistencia',.29,.15);
 slate.rotation.x=-1.24;doctor.m.skeleton.bones[8].add(slate);
 nurse.m.name='Enfermería · Triaje';doctor.m.name='Personal de guardia';
 nurse.m.position.set(desk.x,.06,desk.z+.812);nurse.m.rotation.y=-.396;
 doctor.m.position.set(3.311,.06,-2.953);doctor.m.rotation.y=-PI/2;
 root.add(doctor.m,nurse.m);
 const pointer=assembly();
 pointer.bar([0,.063,0],[0,.292,0],.02,white,8,.164);
 pointer.ring(0,.334,0,.197,.025,white);
 const arrow=pointer.mesh('Destino de la pulsera');root.add(arrow);
 const tags=beds.map(({x,z,color})=>{
  const band=assembly();band.ring(x-Math.sign(x)*.24,.963,z,.142,.019,color);
  band.bar([x-Math.sign(x)*.24,.943,z],[x-Math.sign(x)*.24,.957,z],.085,white,12);
  const piece=band.mesh('Pulsera entregada');
  root.add(piece);return piece;
 });
 scene.add(root);
 function update(t:number,night:boolean,selected:number,delivered:number){
  const n=nurse.m.skeleton.bones,d=doctor.m.skeleton.bones;
  const scan=sin(.924*t+.372),look=.53+.47*sin(1.47*t);
  n[1].rotation.x=-.097+.049*scan;
  n[2].rotation.set(-.139+look*.21,.161+.194*scan,.031*sin(t*.4));
  n[3].rotation.x=.569;n[4].rotation.x=.91;
  n[6].rotation.x=.33+.248*look;n[7].rotation.x=.782+.336*look;
  n[6].rotation.z=-.42;
  d[1].rotation.set(-.114+.047*scan,.446*cos(t*.523)-.202,.013*sin(t*.875));
  d[2].rotation.set(-.31+.118*sin(2*t),.482*cos(t*.523)-.25,.027);
  d[3].rotation.x=.354+.18*scan;d[4].rotation.x=1.28+.218*scan;
  d[6].rotation.x=.397;d[7].rotation.x=1.307;d[6].rotation.z=-.21;
  light.material.emissive.setHex(0xc0f4ee).multiplyScalar(night?.763:.21);
  shell.material.emissive.setRGB(.041,.064,.072).multiplyScalar(night?1:.09);
  for(let i=0;i<3;i++)tags[i].visible=(delivered&(1<<i))!==0;
  arrow.visible=selected>=0||delivered===7;
  if(arrow.visible){
   const b=selected>=0?beds[selected]:desk;
   arrow.position.set(selected>=0?b.x-Math.sign(b.x)*.64:b.x,1.266+.092*sin(t*4.04),b.z);
   arrow.material.color.setHex(selected>=0?beds[selected].color:0x45d9ca);
   arrow.material.emissive.copy(arrow.material.color).multiplyScalar(.64+.46*max(0,sin(t*4.04)));
  }
 }
 return {update,root,dispose(){
  nurse.m.skeleton.dispose();doctor.m.skeleton.dispose();
  ambulance.dispose();signsMesh?.material.map?.dispose();recycle(root);
 }};
}
