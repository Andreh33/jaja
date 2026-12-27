import * as T from 'three';
import type { Part } from '../city';
import { build } from '../casa/model';
import type { Design } from '../casa/plan';
import { at, houseOrigin, plots, stable, vegetable, type Point } from './land';
import type { Crop, Estate } from './protocol';
import type { Vegetable } from './produce';

type Shape = 'box'|'stone'|'pole'|'leaf'|'light'|'shadow';
const wood='#875434', cream='#f3dfb2', trim='#482d21', steel='#355148', pine='#a97648', dark='#242e2b';
const tile='#ac4f32', straw='#d59c48', tea='#65513b';
const { PI,cos,sin }=Math;

// One draw per geometry family. Raised beds are a separate batch so crop
// growth never replaces door collisions, appliances or moving pets.
export function batch(origin:Point) {
  const root=new T.Group(), parts:Part[]=[], transform=new T.Object3D();
  root.name='Vegas Bajas · Campo';
  const sets=new Map<Shape,{m:T.Matrix4;c:string}[]>(), dispose:(()=>void)[]=[];
  root.position.set(origin.x,0,origin.z);
  function put(x:number,y:number,z:number,w:number,h:number,d:number,c:string,kind:Shape='box',yaw=0,pitch=0,roll=0) {
    transform.position.set(x,y,z);
    transform.scale.set(w,h,d);
    transform.rotation.set(pitch,yaw,roll,'YXZ');
    transform.updateMatrix();
    if (!sets.has(kind)) sets.set(kind,[]);
    sets.get(kind)!.push({m:transform.matrix.clone(),c});
  }
  function block(x:number,y:number,z:number,w:number,h:number,d:number,c:string,kind:Shape='box',yaw=0) {
    put(x,y,z,w,h,d,c,kind,yaw);
    parts.push({x:origin.x+x,z:origin.z+z,y,w,h,d,color:c,ry:yaw,surface:'wood',group:'finca',fixed:true});
  }
  function finish() {
    for (const [k,pieces] of sets) {
      const geo=k==='pole'?new T.CylinderGeometry(.475,.5,1,10):k==='stone'?new T.DodecahedronGeometry(.5,0):
        k==='leaf'||k==='shadow'?new T.SphereGeometry(.5,8,6):new T.BoxGeometry();
      const mat=k==='light'?new T.MeshBasicMaterial({toneMapped:false}):k==='shadow'?
        new T.MeshBasicMaterial({transparent:true,opacity:.2,depthWrite:false}):
        new T.MeshStandardMaterial({roughness:.86,metalness:.015});
      const mesh=new T.InstancedMesh(geo,mat,pieces.length);
      pieces.forEach(({m,c},i)=>{mesh.setMatrixAt(i,m);mesh.setColorAt(i,new T.Color(c));});
      mesh.castShadow=k!=='light'&&k!=='shadow';
      mesh.receiveShadow=k!=='shadow';
      root.add(mesh);
      dispose.push(()=>{mesh.dispose();geo.dispose();mat.dispose();});
    }
    return {root,parts,dispose(){root.removeFromParent();dispose.forEach(fn=>fn());}};
  }
  return {put,block,finish};
}

export function label(root:T.Group,text:string,x:number,y:number,z:number,width:number,back='#284d3d') {
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas'),g=canvas.getContext('2d');
  if(!g)return;
  canvas.width=768;canvas.height=156;
  g.fillStyle=back;g.fillRect(0,0,768,156);
  g.strokeStyle='#e7c89b';g.lineWidth=4;g.strokeRect(9,9,750,138);
  g.fillStyle='#ffedcd';g.textAlign='center';g.textBaseline='middle';
  g.font='600 92px Georgia, serif';g.fillText(text,384,81,698);
  const texture=new T.CanvasTexture(canvas);
  texture.colorSpace=T.SRGBColorSpace;
  const material=new T.MeshBasicMaterial({map:texture});
  const board=new T.Mesh(new T.PlaneGeometry(width,width*156/768),material);
  board.position.set(x,y,z);
  root.add(board);
  return ()=>{texture.dispose();material.dispose();board.geometry.dispose();};
}

export function homestead(p:Point,plot:number,design:Design,roof:Estate['roof'],dusk?:{value:number}) {
  const origin=houseOrigin(p);
  const home=build(design,false,origin,false,dusk);
  home.root.position.set(origin.x-p.x,0,origin.z-p.z);
  const {put,block,finish}=batch(p);
  const zero={x:0,z:0};
  const green=plot===2?'#325f56':plot===1?'#75432d':'#31543e';
  const roofColor=plot===2?'#73483c':plot===1?'#6a7470':tile;
  let seed=217+plot;
  const rand=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  function rail(ax:number,az:number,bx:number,bz:number) {
    const length=Math.hypot(ax-bx,az-bz),count=Math.ceil(length/3.2);
    for(let i=0;i<=count;i++) {
      const x=ax+(bx-ax)*i/count,z=az+(bz-az)*i/count;
      put(x,.76,z,.19,1.52,.19,wood);
      put(x,1.53,z,.23,.09,.23,cream);
      put(x,.19,z,.22,.38,.22,trim);
    }
    const w=az===bz?length:.13,d=ax===bx?length:.13;
    for(const y of [.57,1.17]) block((ax+bx)/2,y,(az+bz)/2,w,.15,d,y>1?pine:wood);
  }
  function post(x:number,z:number,h=3.45) {
    block(x,h/2,z,.24,h,.24,wood);
    put(x,.23,z,.32,.46,.32,trim);
    put(x,h-.31,z,.29,.12,.29,dark);
    put(x,h-.84,z+.16,.17,.29,.13,'#ffde88','light');
  }
  function canopy(x:number,z:number,w:number,d:number,covered:boolean) {
    const y=3.55;
    for(const s of [-1,1]) {
      put(x,y+.31,z+s*d/4,w+.5,.14,d*.53,covered?'#465e56':roofColor,'box',0,s*.175);
      put(x,y-.04,z+s*d*.5,w+.52,.16,.12,trim);
      const n=Math.floor(w/.36);
      for(let j=0;j<=n;j++) put(x+(j/n-.5)*w,y+.39,z+s*d/4,.08,.063,d*.53,covered?'#98a493':tile,'box',0,s*.175);
    }
    block(x,y,z,w,.16,d,trim);
    put(x,y+.66,z,w+.62,.17,.24,covered?steel:roofColor);
    put(x,.023,z,w+.93,.018,d+.5,'#402916','shadow');
    for (let j=0;j<2;j++) {
      const b=z+(j-.5)*(d-.36);
      for (const s of [-1,1]) post(x+s*(w/2-.16),b);
      put(x,y-.15,b,w,.25,.23,wood);
    }
  }
  function tree(x:number,z:number,size:number) {
    block(x,1.55,z,.38,3.1,.38,wood,'pole');
    put(x,.024,z,size*1.05,.015,size,'#172a19','shadow');
    const colors=plot===2?['#637936','#556823','#7f9849']:['#53662d','#495b2b','#768736'];
    for(let i=0;i<8;i++) {
      const a=i*2.39,r=i===7?0:size*.26,h=3+rand()*.97+(i===7?.9:0);
      const dx=x+cos(a)*r,dz=z+sin(a)*r;
      put(dx,h,dz,size*.64,size*(plot===2?1.12:.59),size*.61,colors[i%3],'stone',a,.15);
      if (plot!==0) continue;
      for(let k=0;k<4;k++) put(dx+cos(a+k)*.93,h-.7-rand()*.33,dz+sin(a+k)*.82,.16,.16,.16,k%2?'#de8f31':'#e7b42a','stone');
    }
  }
  // The driving lane runs down the east side. An independent six-metre
  // opening at the corral lets two riders leave side by side.
  rail(-44,-29,44,-29);
  for (const x of [-44,44]) rail(x,-29,x,29);
  rail(-44,29,-29,29);rail(-20,29,10,29);rail(24,29,44,29);
  rail(-40,-20,-40,14);rail(-40,-20,-8,-20);
  rail(-8,-20,-8,-4);rail(-8,2,-8,14);
  rail(-40,14,-27,14);rail(-20,14,-8,14);
  put(-23.5,.008,-3,31.83,.012,33.85,'#b9915b');
  put(-23.5,.011,21.5,6.85,.013,16.3,'#b79a6f');
  put(17,.012,14,10.3,.018,32,'#c7ab80');
  put(5.5,.017,.24,26,.012,3.48,'#bc9d76');
  put(29,.011,11,14,.019,8.35,'#b39770');
  for(const s of [-1,1]) {
    put(17+s*.98,.025,14,.37,.012,31.7,'#ad8d65');
    if(roof!=='none')put(25+s*.87,.032,11,.34,.016,9.3,'#92755a','box',Math.PI/2);
  }
  for(const x of [-29,-20,10,24]) {
    block(x,1.22,29,.78,2.44,.78,'#dec698');
    put(x,2.46,29,.94,.18,.94,tile);
    put(x,2.69,29,.29,.33,.29,'#ffe19f','light');
    put(x,2.87,29,.41,.13,.41,trim);
  }
  for (const x of [3.3,9.4]) post(x,27,2.1);
  block(6.35,1.57,27,6.79,1.39,.17,green);
  canopy(-23.5,-13.1,10.4,7.23,roof==='stables');
  block(-23.5,1.55,-16.39,10.1,3.1,.16,pine);
  for(const x of [-28.5,-23.5,-18.5]) {
    block(x,.72,-13.05,.18,1.44,6.78,wood);
    for(let i=0;i<14;i++)put(x,2.35,-16.13+i*.477,.044,1.89,.044,dark,'pole');
    put(x,1.43,-13,.25,.11,6.86,trim);
  }
  for (let i=0;i<2;i++) {
    const {x,z}=stable(zero,i);
    put(x,.041,z-.9,4.76,.04,6.58,straw);
    for(let j=0;j<27;j++)put(x+(rand()-.5)*4.56,.073,z+rand()*5.96-3.8,.028,.021,.42,j%2?'#dfb469':'#b37f3d','box',rand()*PI);
    block(x+1.79,.44,z-1.42,.74,.89,1.46,steel);
    put(x+1.79,.894,z-1.42,.56,.035,1.27,'#6698a2');
    put(x,2.96,-9.41,2.39,.51,.14,green);
  }
  for (let i=0;i<4;i++) {
    const {x,z}=vegetable(zero,i);
    for(const s of [-1,1]) {
      put(x+s*2.07,.15,z,.14,.3,5.25,pine);
      put(x,.15,z+s*2.56,4.08,.3,.13,wood);
    }
    put(x,.104,z,4.04,.2,5.07,'#674431');
    put(x+1.65,.53,z+2.35,.082,1.06,.07,wood);
    put(x+1.65,.79,z+2.37,1.06,.27,.11,green);
  }
  canopy(30.4,3.83,6.92,5.21,roof==='shed');
  block(30.4,1.46,1.47,6.78,2.92,.17,green);
  for(let i=0;i<4;i++) {
    const x=28.1+i*1.4;
    block(x,.43,2.29,1.21,.86,1.18,wood);
    for(let j=0;j<4;j++)put(x,.12+j*.208,2.89,1.28,.157,.055,pine);
    put(x,.91,2.29,1.13,.14,1.12,i===2?'#d57f22':straw,'leaf');
  }
  // Protected porch with a clear 3.25 m beam over the bridle path.
  canopy(7.93,-3.49,9.5,4.6,false);
  for(let i=0;i<5;i++) {
    tree(-39+rand()*2,17.4+i*2.29,4.1);
    tree(-36+i*12,-24.3,4.85);
  }
  for(let i=0;i<4;i++)tree(40,-13+i*9.85,4.3);
  if(plot===1) {
    canopy(-10,21,6.9,5.1,false);
    block(-10,.49,20.2,4.3,.97,.81,pine);
    put(-10,.98,20.2,4.3,.11,.86,trim);
  }
  for (let i=0;i<265;i++) {
    const x=rand()*86-43,z=rand()*56-28;
    if (Math.abs(x)<40&&Math.abs(z)<24)continue;
    put(x,.08,z,.27,.39,.39,i%3?'#798744':'#9b9844','stone',rand()*PI,.25);
  }
  const yard=finish();
  yard.root.name='Vegas Bajas · '+plots[plot].name;
  yard.root.add(home.root);
  const tags=[label(yard.root,plots[plot].name,6.35,1.57,27.1,6.49,green)];
  for(let i=0;i<2;i++)tags.push(label(yard.root,'Box '+(i+1),stable(zero,i).x,2.96,-9.32,2.26,green));
  for(let i=0;i<4;i++){
    const q=vegetable(zero,i);
    tags.push(label(yard.root,'Nº '+(i+1),q.x+1.65,.79,q.z+2.44,1.03,green));
  }
  return {
    root:yard.root,parts:[...yard.parts,...home.parts],
    tick(dt:number,time:number) { home.tick(dt);for(const pet of home.pets)pet.tick(time); },
    dispose(){home.dispose();tags.forEach(fn=>fn?.());yard.dispose();},
  };
}

export function plants(p:Point,stages:Crop[],varieties?:Vegetable[]) {
  const {put,finish}=batch(p);
  stages.forEach((stage,i)=>{
    const {x,z}=vegetable({x:0,z:0},i);
    if(stage==='bare')return;
    const wet=stage!=='furrow'&&stage!=='sown';
    for(let j=0;j<3;j++) {
      const px=x+(j-1)*1.21;
      put(px,.22,z,.83,.135,4.78,wet?'#462d23':'#94613e','leaf');
      if(stage==='furrow')continue;
      for(let k=0;k<2;k++){
        const pz=z+(k-.5)*2.12;
        put(px,.294,pz,.138,.059,.127,wet?tea:cream,'stone');
        const r=stage==='ready'?1:stage==='leaves'?.71:stage==='sprout'?.28:0;
        if(!r)continue;
        const variety=varieties?.[i]??'carrot';
        if(variety==='tomato'){
          put(px,.98,pz,.045,1.43,.045,pine,'pole');
          put(px+.045,.29+.64*r,pz,.038,1.31*r,.041,'#446632','pole');
          for(let l=0;l<10;l++){
            const a=l*2.4,x=px+cos(a)*r*.18,z=pz+sin(a)*r*.18,y=.28+(.32+l*.105)*r;
            put(x,y,z,.47*r,.17*r,.23*r,l%2?'#376634':'#6c942b','leaf',-a,.18,.38);
            if(l%2&&r>.3)put(x,y-.1,z,.19*r,.17*r,.19*r,r===1?'#dd4025':'#849332','leaf');
          }
          continue;
        }
        if(variety==='pumpkin'){
          if(r>.3)for(let l=0;l<9;l++){
            const a=l*Math.PI*2/9;
            put(px+cos(a)*r*.19,.28+.21*r,pz+sin(a)*r*.19,.36*r,.49*r,.212*r,r===1?'#f49320':'#78953a','leaf',-a);
          }
          put(px,.28+.55*r,pz,.082*r,.177*r,.094*r,'#466237','pole',0,.19);
        }
        if(variety!=='carrot'){
          for(let l=0;l<12;l++){
            const a=l*2.4,pumpkin=variety==='pumpkin',spread=pumpkin?.35:l*.021;
            put(px+cos(a)*r*spread,.27+r*(pumpkin?.09:.31-l*.009),pz+sin(a)*r*spread,.21*r,.45*r,.39*r,
              pumpkin?'#507338':l<4?'#c3d66b':l<8?'#97ba42':'#72a336','leaf',-a,.09,pumpkin?1.31:.33+l*.057);
          }
          continue;
        }
        if(r===1)put(px,.32,pz,.34,.42,.33,'#f77c27','leaf');
        for(let l=0;l<9;l++) {
          const a=l*2.4;
          put(px+cos(a)*r*.151,.28+r*.365,pz+sin(a)*r*.151,.132*r,.773*r,.084*r,l%2?'#3f7b38':'#789434','leaf',-a,.12,.53+l*.035);
        }
      }
    }
  });
  return finish();
}

export function marketBox(variety:Vegetable='carrot') {
  const {put,finish}=batch(at({x:3239.63,z:-958.29},1.6,.18));
  for(const s of [-1,1]) {
    put(s*.62,.44,0,.1,.86,.72,pine);
    put(0,.66,s*.32,1.27,.31,.05,wood);
  }
  put(0,.47,0,1.27,.094,.72,trim);
  for(let i=0;i<6;i++) {
    if(variety!=='carrot'){
      const x=(i%3-1)*.368,z=i<3?-.139:.139;
      const pumpkin=variety==='pumpkin',lettuce=variety==='lettuce';
      put(x,.782,z,.302,.277,.266,pumpkin?'#df7918':lettuce?'#adc759':'#d63720','leaf');
      if(!lettuce)put(x,.918,z,.058,.086,.055,'#3b5f25','pole');
      for(let j=0;j<7;j++){
        const a=j*PI*2/7;
        put(x+cos(a)*(pumpkin||lettuce?.098:.052),lettuce?.819:pumpkin?.771:.903,
          z+sin(a)*(pumpkin||lettuce?.087:.052),pumpkin?.156:.118,lettuce?.296:pumpkin?.271:.029,.116,
          pumpkin?'#e68417':lettuce?'#76a441':'#49813c','leaf',-a,0,lettuce?.377:0);
      }
      continue;
    }
    put((i-2.5)*.186,.82,0,.14,.5,.136,'#ef7a25','leaf',0,-.52);
    put((i-2.5)*.186,1.12,-.14,.11,.32,.19,'#638033','leaf',0,-.38);
  }
  const box=finish();
  box.root.rotation.y=1.044;
  return {...box,variety};
}

// After the optional Correos delivery the same woven stripe can be seen
// at the school and on the rack by the player's two stalls.
export function blanketRack(p:Point) {
  const {put,finish}=batch(p);
  for(const s of [-1,1]) {
    put(s*.79,.79,0,.114,1.58,.11,wood);
    put(s*.79,.087,0,.316,.172,.51,trim);
    put(s*.79,1.51,0,.15,.13,.157,cream);
  }
  put(0,1.35,0,1.66,.102,.107,trim);
  for(let i=0;i<17;i++) {
    const x=(i-8)*.076;
    const z=.127+.024*Math.cos(i*1.7);
    const c=i===1||i===15?cream:i%3===0?'#874240':'#9f4f43';
    put(x,.989,z,.079,.823,.104,c);
    put(x,1.377,.028,.079,.074,.28,c);
    put(x,.725,z+.059,.079,.051,.035,cream);
    put(x,.662,z+.059,.079,.022,.035,cream);
    put(x,.552,z,.033,.098,.039,cream);
  }
  return finish();
}
