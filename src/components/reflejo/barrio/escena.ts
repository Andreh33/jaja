import * as T from 'three';
import {assembly,recycle} from '../pistas-formas';
import type {Ground} from '../ground';
import {figura} from '../pueblo/figura';
import {gestures} from '../pueblo/gestos';
import {sites,gap} from './sitios';
import {seats} from '../terrazas-mesas';
type Point={x:number;y:number;z:number};
const brass=0xb98346, steel=0x9ca6a3, green=0x186156, pine=0x123930, linen=0xffecc9, ink=0x202530;
function sign(root:T.Group,str:string,w:number,y:number,x=0,z=.07){
 if(typeof document==='undefined')return;
 const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;
 const ctx=canvas.getContext('2d');if(!ctx)return;
 ctx.fillStyle='#153734';ctx.fillRect(0,0,512,96);ctx.strokeStyle='#eebb71';ctx.lineWidth=4;ctx.strokeRect(5,5,502,86);
 ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='900 48px Georgia';ctx.fillStyle='#fff2c7';ctx.fillText(str,256,50,456);
 const map=new T.CanvasTexture(canvas);map.colorSpace=T.SRGBColorSpace;
 const face=new T.Mesh(new T.PlaneGeometry(w,w*.1875),new T.MeshStandardMaterial({map,side:T.DoubleSide}));
 face.position.set(x,y,z);
 root.add(face);
}
function display(key:string,root:T.Group){
 const a=assembly();
 if(key==='itv'){
  for(const s of [-1,1]){
   a.box(s*2.83,1.98,0,.24,4,.65,0x214657);
   a.box(s*2.83,.24,0,.41,.5,.75,0x2a292c);
   for(let i=0;i<5;i++)a.box(s*2.83,.69+.26*i,0,.25,.123,.68,0xffac20);
   for(let i=-1;i<=1;i++)a.box(s*2.7,3.02+i*.19,.361,.11,.14,.08,[0x2aebc4,0xffb11e,0xee6655][i+1]);
   a.box(s*.84,.034,0,.49,.05,4.2,0x383c41);
   for(let j=0;j<21;j++)a.box(s*.84,.065,-2+j*.2,.48,.012,.035,steel);
  }
  a.box(0,4.22,0,5.94,.5,.66,0x174d60);
  sign(root,'ITV    •    LÍNEA  1',2.52,4.22,0,.34);
 }else if(key==='night'){
  for(let i=0;i<=3;i++){
   const x=i*.99;
   a.bar([x,0,0],[x,1.04,0],.033,brass);
   a.bar([x,0,0],[x,.073,0],.151,brass,12,.06);
   if(i===3)continue;
   for(let j=0;j<8;j++){
    const knot=(t:number):[number,number,number]=>[x+t*.99,.97-.21*Math.sin(Math.PI*t),0];
    a.bar(knot(j/8),knot((j+1)/8),.036,0x862539);
   }
  }
  sign(root,'LISTA  •  27',1,.67,.5);
 }else if(key==='mayor'){
  for(let i=-1;i<=1;i++)a.box(0,.52+i*.098,0,1.54,.08,.063,brass);
  for(const s of [-1,1])a.box(.67*s,.28,0,.083,.56,.11,ink);
  sign(root,'DE PIE DESDE HOY',1.22,.93);
 }else{
  const roof=key==='rescue'?0xb63232:key==='stall'?0xcd5b39:green;
  for(const s of [-1,1]){
    a.bar([s*1.25,0,0],[s*1.25,2.4,0],.041,steel);
    a.box(s*1.25,.042,0,.31,.084,.33,ink);
  }
  for(let i=-6;i<=6;i++){
   const c=i%2===0?roof:linen;
   a.box(i*.234,2.34,0,.234,.075,1.8,c);a.box(i*.234,2.202,.87,.234,.253,.057,c);
  }
  a.box(0,.434,.15,2.47,.847,.72,pine);a.box(0,.88,.15,2.59,.097,.9,brass);
  sign(root,key==='stall'?'BOCATAS DE LA VEGA':key==='super'?'CAJA  •  EXPRESS':'PUESTO SANITARIO',2.26,.515,0,.52);
  if(key==='rescue'){
   for(const s of [-1,1]){a.box(s*.68,1.14,0,.59,.42,.29,linen);a.box(s*.68,1.14,.146,.27,.078,.01,0xaa2929);a.box(s*.68,1.14,.15,.078,.27,.01,0xaa2929)}
  }else{
   a.box(.95,1.06,0,.28,.266,.21,ink);a.box(.95,1.095,.11,.242,.112,.02,0xc0e2c1);
   for(let i=0;i<3;i++){
    a.box(-.804+i*.585,.986,.21,.56,.124,.455,0x906345);
    for(let k=0;k<8;k++)a.put(new T.SphereGeometry(.067,7,5),-.996+i*.585+k%4*.127,1.076,.119+.152*(k>>2),[0xe57b2f,0x87a846,0xb63a28][i]);
   }
  }
 }
 const mesh=a.mesh('Vega · '+key);mesh.castShadow=true;root.add(mesh);
}
function trolley(){
 const root=new T.Group(),a=assembly();
 for(const x of [-.27,.27]){
  a.bar([x,.27,-.48],[x,1.04,.45],.018,steel);
  a.bar([x,.16,-.49],[x,.16,.34],.024,steel);
  for(const z of [-.41,.295])a.bar([x-.036,.09,z],[x+.036,.09,z],.086,ink,10);
  for(let i=0;i<12;i++)a.bar([x*.83,.438,-.383+.06*i],[x,.887,-.457+.072*i],.008,steel);
 }
 for(let i=0;i<5;i++){
  const y=.44+.112*i,w=.224+i*.011,d=.38+i*.02;
  for(const s of [-1,1]){
   a.bar([s*w,y,-d],[s*w,y,.29+i*.012],.011,steel);
   const z=s===1?.29+i*.012:-d;a.bar([-w,y,z],[w,y,z],.01,steel);
  }
 }
 a.box(0,.443,-.06,.45,.04,.68,green);a.bar([-.301,1.04,.45],[.301,1.04,.45],.038,green);
 root.add(a.mesh('Carro · Inox',.3,.72));
 const groceries=new T.Group();
 for(let i=0;i<8;i++){
   const b=assembly();
   b.box(i%2*.2-.1,.574+Math.floor(i/6)*.23,-.27+.185*(Math.floor(i/2)%3),.172,.237,.148,[0xe29954,0x9c3d26,0xf5dfb2,0x4c883a][i%4]);
   groceries.add(b.mesh('Cesta'));
 }
 root.add(groceries);return {root,groceries};
}
function dinner(){
 const a=assembly();
 a.bar([0,0,0],[0,.015,0],.118,linen,24,.147);
 a.ring(0,.018,0,.142,.006,0x426576);
 for(let i=0;i<32;i++){
   const r=.021+.073*(i%9)/9;
   a.put(new T.IcosahedronGeometry(.021,0),Math.cos(i*2.39)*r,.026+.011*(i%3),Math.sin(i*2.39)*r,[0xab5625,0xe2b561,0xa43d1c,0x6a872c][i%4]);
 }
 a.bar([.036,.051,0],[.036,.063,0],.042,linen,12);
 a.put(new T.SphereGeometry(.02,12,8),.042,.066,0,0xf5a123);
 return a.mesh('Menú del día');
}
export function escenas(scene:T.Scene,ground:Ground,mobile:boolean){
 const root=new T.Group();
 scene.add(root);
 const made=new Map<string,T.Group>(),actors=new Map<string,ReturnType<typeof figura>&{step:ReturnType<typeof gestures>}>();
 let cart:ReturnType<typeof trolley>|undefined,plate:ReturnType<typeof dinner>|undefined;
 const keys=['super','stall','itv','mayor','night','rescue'];
 function show(body:Point,t:number,yaw:number,night:boolean,carry:number,meal:boolean,open:boolean,inaugurated:boolean){
  for(const key of keys){
   const place=sites[key];
   const d=gap(place,body);
   let g=made.get(key);
   const nearby=d<(mobile?41:72)&&Math.abs(body.y)<12&&(key!=='mayor'||inaugurated);
   if(!nearby){if(g)g.visible=false;continue}
   if(!g){
    g=new T.Group();
    g.rotation.y=place.yaw;
    const distance=key==='itv'?5:key==='super'?2.9:key==='stall'?2.83:2.16;
    const x=place.x-distance*Math.sin(place.yaw),z=place.z-distance*Math.cos(place.yaw);
    g.position.set(x,ground.surfaceHeight(x,z,place.y??0),z);
    display(key,g);made.set(key,g);root.add(g);
   }
   g.visible=true;
   if(key==='mayor')continue;
   let actor=actors.get(key);
   if(!actor&&d<23){
    const who={...place,y:g.position.y,role:key==='night'?'pregunton' as const:key==='itv'?'carnicero' as const:'pescadera' as const};
    actor={...figura(who,mobile,key==='itv'?'mason':undefined),step:gestures(who)};actors.set(key,actor);
    actor.root.position.set(key==='itv'?3.57:key==='night'?-1:0,0,key==='itv'?1.1:-.59);
    actor.root.rotation.y=Math.PI;g.add(actor.root);
   }
   if(actor){
    actor.root.visible=d<25&&(key!=='stall'||open);
    if(actor.root.visible){
      const look=Math.atan2(body.x-g.position.x,body.z-g.position.z)-place.yaw;
      actor.pose(t,actor.step(t,Math.atan2(Math.sin(look),Math.cos(look)),d,false,night,true,open),0);
    }
   }
  }
  if(carry>=0&&gap(body,sites.super)<15){
    if(!cart){cart=trolley();root.add(cart.root)}
    const x=body.x-Math.sin(yaw)*1.17,z=body.z-Math.cos(yaw)*1.17;
    cart.root.visible=true;cart.root.position.set(x,ground.surfaceHeight(x,z,body.y),z);
    cart.root.rotation.y=yaw;
    cart.groceries.children.forEach((g,i)=>g.visible=i<carry);
  }else if(cart)cart.root.visible=false;
  if(meal&&gap(body,sites.cafe)<3){
    if(!plate){plate=dinner();root.add(plate)}
    const s=seats[2];plate.position.set(s.cx+Math.sin(s.yaw)*.218,.868,s.cz+Math.cos(s.yaw)*.218);plate.visible=true;
  }else if(plate)plate.visible=false;
 }
 return {show,dispose(){
  for(const a of actors.values())a.skeleton.dispose();
  root.traverse(o=>{if(o instanceof T.Mesh)o.material.map?.dispose()});
  recycle(root);
 }};
}
