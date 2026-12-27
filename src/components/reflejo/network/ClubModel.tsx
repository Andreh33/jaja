import {useEffect,useRef,useState} from 'react';
import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {grain} from '../casa/finishes';
import type {Shape} from '../casa/duplex';
import {colors,venues,souvenirs,type Club,type ClubDesign} from './club';
import s from './ClubPanel.module.css';

type Piece={matrix:T.Matrix4;color:string};
const pi=Math.PI;
const wood='#ac754c',iron='#253c41',sand='#f8deb4',gold='#ecb452';
function build(look:ClubDesign,collection:number[],party:boolean) {
  const root=new T.Group();
  const [trim,paint]=colors[look.colors];
  const lamp=look.lighting===1?'#ff8b67':look.lighting===2?'#ffffda':'#ffce87';
  const materials:T.Material[]=[],maps:T.Texture[]=[];
  const shapes={
    timber:new T.BoxGeometry(),tile:new T.BoxGeometry(),brick:new T.BoxGeometry(),marble:new T.BoxGeometry(),
    round:new T.CylinderGeometry(.5,.5,1,24),soft:new RoundedBoxGeometry(1,1,1,2,.12),
    linen:new RoundedBoxGeometry(1,1,1,2,.14),ball:new T.SphereGeometry(.5,16,10),box:new T.BoxGeometry(),
    bulb:new T.SphereGeometry(.5,12,8),leaf:new T.SphereGeometry(.5,10,6),
    cup:new T.CylinderGeometry(.5,.32,1,24),shine:new T.TorusGeometry(.44,.06,8,24),
  };
  type Form=keyof typeof shapes;
  const items=new Map<Form,Piece[]>();
  const axes=new T.Object3D();
  function add(shape:Form,x:number,y:number,z:number,w:number,h:number,d:number,color:string,yaw=0,lean=0,tip=0){
    axes.position.set(x,y,z);axes.rotation.set(tip,yaw,lean);axes.scale.set(w,h,d);axes.updateMatrix();
    if(!items.has(shape))items.set(shape,[]);
    items.get(shape)!.push({matrix:axes.matrix.clone(),color});
  }
  function plant(x:number,z:number,height:number){
    add('cup',x,.26,z,.55,.52,.55,'#ac5935');
    add('round',x,.93,z,.065,height,.065,'#765139');
    for(let i=0;i<16;i++){
      const a=i*2.3999,r=(i%3)*.07+.22;
      add('leaf',x+Math.cos(a)*r,.47+height*i/17,z+Math.sin(a)*r,.19,.77,.24,i%2?'#5c965e':'#2f694f',-a,-.99);
    }
  }
  function table(x:number,z:number){
    add('round',x,.72,z,1.32,.08,1.32,wood);
    add('round',x,.36,z,.14,.67,.14,iron);
    add('round',x,.06,z,.55,.105,.55,iron);
    for(const dir of [-1,1]){
      add('cup',x+.27*dir,.86,z,.115,.2,.115,sand);
      add('round',x+.27*dir,.968,z,.1,.005,.1,'#774426');
      add('linen',x,.49,z+.92*dir,.51,.14,.5,trim);
      add('soft',x,.78,z+1.14*dir,.51,.59,.08,paint);
      for(const dx of [-.18,.18])for(const dz of [-.17,.17])
        add('round',x+dx,.23,z+.92*dir+dz,.04,.47,.04,iron);
    }
  }
  // Common spine, a wall sign and five individually identifiable display plinths.
  add('soft',0,-.24,0,8.35,.4,5.92,paint);
  add('box',0,-.02,0,8.11,.044,5.68,wood);
  const surface=(['timber','tile','marble'] as const)[look.floor??0];
  for(let i=-2;i<=2;i++)add(surface,i*1.6,.01,0,1.595,.05,5.6,[wood,'#cf9866','#efdfc3'][look.floor??0]);
  add(look.venue===2?'brick':'box',0,1.54,-2.74,8.14,3.09,.18,look.venue===2?'#c86d50':paint);
  add('timber',0,3.1,-2.74,8.33,.16,.28,wood);
  for(let i=-16;i<=16;i++) add('timber',i*.244,.49,-2.59,.23,.92,.09,i%2?wood:'#8c5734');
  add('timber',0,1,-2.38,7.87,.11,.62,sand);
  for(let i=0;i<5;i++){
    const x=(i-2)*.81;
    add('soft',x,1.12,-2.36,.6,.13,.36,iron);
    if(!collection.includes(i))continue;
    add('box',x,1.125,-2.16,.41,.065,.028,gold);
    add('round',x,1.23,-2.36,.21,.065,.21,gold);
    if(i===2){
      add('cup',x,1.48,-2.36,.35,.32,.35,gold);
      add('round',x,1.32,-2.36,.07,.17,.07,gold);
      for(const dir of [-1,1])add('shine',x+dir*.16,1.51,-2.36,.19,.21,.17,gold);
    }else if(i===4){
      add('ball',x,1.44,-2.36,.4,.4,.4,'#ff912a');
      add('leaf',x+.08,1.65,-2.36,.12,.19,.076,'#5aa261',0,-.7);
    }else if(i===3){
      add('bulb',x,1.43,-2.36,.21,.29,.21,lamp);
      for(const h of [1.29,1.59])add('round',x,h,-2.36,.27,.055,.27,gold);
      for(const dir of [-1,1])add('round',x+.105*dir,1.42,-2.36,.023,.31,.023,iron);
    }else{
      add('round',x,1.36,-2.36,.046,.25,.046,gold);
      add(i===0?'shine':'round',x,1.55,-2.36,.29,i===0?.29:.06,.29,gold,0,0,i===0?0:pi/2);
      if(!i)add('box',x+.05,1.33,-2.36,.15,.051,.041,gold);
    }
  }
  const sign=document.createElement('canvas');
  sign.width=768;sign.height=128;
  const label=sign.getContext('2d')!;
  label.fillStyle=paint;label.fillRect(0,0,768,128);
  label.fillStyle=trim;label.font='bold 68px Arial';label.textAlign='center';label.textBaseline='middle';
  label.fillText(look.name||'Tu cuadrilla',384,65,712);
  const signTex=new T.CanvasTexture(sign);signTex.colorSpace=T.SRGBColorSpace;maps.push(signTex);
  const lettering=new T.MeshBasicMaterial({map:signTex});materials.push(lettering);
  const signFace=new T.Mesh(new T.PlaneGeometry(4.3,.72),lettering);
  signFace.position.set(0,2.26,-2.61);root.add(signFace);
  add('soft',0,2.26,-2.64,4.43,.88,.05,trim);
  if(look.venue===0||look.venue===2){
    add(look.venue===0?'brick':'timber',-4,1.4,0,.15,2.87,5.52,look.venue===0?'#ab5a3f':'#a97a58');
    for(let i=0;i<3;i++){
      add('soft',-3.9,1.82,i*1.48-1.42,.09,1.22,1.07,iron);
      add('box',-3.83,1.82,i*1.48-1.42,.053,1,.85,look.venue===2?paint:sand);
      add('round',-3.79,1.82,i*1.48-1.42,.59,.07,.59,look.venue===2?iron:'#d18150',0,pi/2);
    }
  }else{
    for(let i=0;i<13;i++)add('round',-3.96,.5,2.68-i*.44,.054,1,.054,iron);
    add('timber',-3.96,1.05,0,.14,.1,5.53,wood);
    if(look.venue===1){
      for(const z of [-2.7,2.66])add('timber',-3.96,1.61,z,.18,3.25,.18,wood);
      for(let i=0;i<9;i++)add('timber',-3.24,3.18,2.66-i*.66,1.81,.15,.13,wood);
    }
    plant(-3.38,-1.7,1.65);
  }
  plant(-3.34,2,1.27);
  if(look.seating===2||party){
    for(let u=-2;u<=2;u++)for(let v=-2;v<=2;v++)
      add('box',u*.73-1,.057,v*.73+.18,.69,.038,.69,(v+u)%2?paint:trim);
    for(const side of [-1,1]){
      add('soft',side*2.8,.65,-1.67,.66,1.34,.51,iron);
      for(const h of [.4,.97])add('round',side*2.8,h,-1.39,.45,.07,.45,'#0c1218',0,0,pi/2);
    }
  }else if(look.seating===1){
    for(const x of [-2.46,-.59,1.28])table(x,.44);
  }else{
    add('linen',-.95,.07,.58,4.45,.052,3.51,sand);
    add('linen',-.95,.105,.58,4.21,.021,3.34,paint);
    for(const side of [-1,1]){
      const x=-1.05+side*1.77;
      add('soft',x,.33,.41,1.12,.46,2.91,wood);
      add('linen',x+side*.42,.73,.41,.31,.93,2.91,trim);
      for(const dir of [-1,1])add('linen',x,.68,.41+dir*1.32,1.12,.65,.23,trim);
      for(let i=0;i<3;i++){
        add('linen',x-side*.096,.61,.41+(i-1)*.79,.93,.22,.774,trim);
        add('linen',x+side*.21,.92,.41+(i-1)*.788,.24,.63,.77,i===1?sand:trim,0,-.17*side);
      }
    }
    add('soft',-1.05,.51,.42,1.43,.13,1.72,wood);
    for(const x of [-1.52,-.58])for(const z of [-.14,.98])add('round',x,.28,z,.09,.46,.09,iron);
    add('round',-1.05,.6,.4,.49,.07,.49,sand);
    for(let i=0;i<5;i++)add('ball',-1.05+.122*Math.sin(i*1.26),.69,.4+.122*Math.cos(i*1.26),.149,.148,.154,'#f98b2f');
  }
  add('timber',3.31,.53,.1,1.04,1.05,3.98,wood);
  add('marble',3.31,1.11,.1,1.26,.14,4.11,sand);
  for(let i=-1;i<=1;i++){
    add('round',2.24,.39,.05+i*.88,.09,.73,.09,iron);
    add('round',2.24,.09,.05+i*.88,.47,.13,.47,iron);
    add('round',2.24,.78,.05+i*.88,.49,.13,.49,trim);
    add('round',3.21,1.32,.05+i*.88,.099,.31,.099,'#3e7959');
    add('round',3.21,1.52,.05+i*.88,.053,.12,.053,'#355144');
  }
  for(const x of [-3.27,3.27]){
    add('round',x,2.18,-2.41,.039,1.84,.039,iron);
    add('cup',x,2.58,-2.41,.35,.23,.35,gold);
    add('bulb',x,2.37,-2.41,.23,.31,.23,lamp);
  }
  for(const [shape,list] of items){
    let map:T.CanvasTexture|undefined;
    if(['timber','brick','linen','tile','marble'].includes(shape)){
      map=new T.CanvasTexture(grain(shape as Shape));map.colorSpace=T.SRGBColorSpace;maps.push(map);
    }
    const mat=shape==='bulb'?new T.MeshBasicMaterial():new T.MeshStandardMaterial({map:map??null,roughness:.65});
    materials.push(mat);
    const mesh=new T.InstancedMesh(shapes[shape],mat,list.length);
    mesh.castShadow=mesh.receiveShadow=shape!=='bulb';
    list.forEach(({matrix,color},i)=>{mesh.setMatrixAt(i,matrix);mesh.setColorAt(i,new T.Color(color))});
    root.add(mesh);
  }
  return {root,dispose(){
    for(const obj of root.children)if(obj instanceof T.InstancedMesh)obj.dispose();
    for(const geo of Object.values(shapes))geo.dispose();
    signFace.geometry.dispose();materials.forEach(m=>m.dispose());maps.forEach(m=>m.dispose());
  }};
}
export default function ClubModel({look,club}:{look:ClubDesign;club?:Club}){
  const ref=useRef<HTMLCanvasElement>(null);
  const camera=useRef({yaw:.29,tilt:.46,zoom:1});
  const pointer=useRef<{x:number;y:number}>(undefined);
  const sync=useRef<()=>void>(()=>{});
  const [error,setError]=useState(false);
  const scene=useRef<{set:(look:ClubDesign,items:number[],party:boolean)=>void}>(undefined);
  const collection=club?.members.flatMap(m=>m.trophies).sort().join(',')??'0';
  const party=!!club?.party&&!club.party.closed;
  useEffect(()=>{
    const canvas=ref.current!;
    const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'});
    if(!gl){queueMicrotask(()=>setError(true));return}
    const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true});
    renderer.setPixelRatio(Math.min(1.75,devicePixelRatio));renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.13;
    const lens=new T.OrthographicCamera(-1,1,1,-1,.1,80);
    const world=new T.Scene();
    const sun=new T.DirectionalLight('#fff0d6',2.45),fill=new T.HemisphereLight('#fff9ec','#c4d2ec',1.68);
    sun.position.set(4,8,5);sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-6,right:6,top:6,bottom:-6,near:.1,far:23});
    sun.shadow.camera.updateProjectionMatrix();sun.shadow.mapSize.set(768,768);sun.shadow.normalBias=.023;
    const pub=new T.PointLight('#ff8c49',0,8);
    pub.position.set(1.3,2.4,-1.4);
    world.add(sun,sun.target,fill,pub);
    let frame=0,model:ReturnType<typeof build>|undefined;
    function draw(){
      if(frame)return;
      frame=requestAnimationFrame(()=>{
        frame=0;
        if(!model||!canvas.clientWidth)return;
        const {yaw,tilt,zoom}=camera.current;
        const w=canvas.clientWidth,h=canvas.clientHeight,aspect=w/h;
        const size=Math.max(3.8,5.3/aspect)/zoom;
        Object.assign(lens,{left:-size*aspect,right:size*aspect,top:size,bottom:-size});
        lens.position.set(14*Math.sin(yaw)*Math.cos(tilt),1.42+14*Math.sin(tilt),14*Math.cos(yaw)*Math.cos(tilt));
        lens.lookAt(0,1.42,0);lens.updateProjectionMatrix();
        renderer.render(world,lens);
      });
    }
    sync.current=draw;
    scene.current={set(design,items,celebrating){
      if(model){world.remove(model.root);model.dispose()}
      model=build(design,items,celebrating);
      world.add(model.root);
      const n=design.lighting??0;
      sun.color.set(['#ffdcac','#96b6ff','#fff8ee'][n]);sun.intensity=[2.6,.98,2.3][n];
      fill.intensity=n===1?.93:1.75;pub.intensity=n===1?10:1.3;
      draw();
    }};
    const obs=new ResizeObserver(()=>{
      if(canvas.clientWidth&&canvas.clientHeight)renderer.setSize(canvas.clientWidth,canvas.clientHeight,false);
      draw();
    });
    obs.observe(canvas);
    return ()=>{
      obs.disconnect();cancelAnimationFrame(frame);model?.dispose();scene.current=undefined;
      sync.current=()=>{};sun.shadow.dispose();renderer.dispose();
    };
  },[]);
  const {name,colors:palette,crest,venue,floor,lighting,seating}=look;
  useEffect(()=>{
    const task=setTimeout(()=>scene.current?.set({name,colors:palette,crest,venue,floor,lighting,seating},collection?collection.split(',').map(Number):[],party),100);
    return ()=>clearTimeout(task);
  },[name,palette,crest,venue,floor,lighting,seating,collection,party]);
  const zoom=(delta:number)=>{
    camera.current.zoom=T.MathUtils.clamp(camera.current.zoom+delta,.85,2);
    sync.current();
  };
  return <div className={s.model}>
    {error?<p>La vista 3D no está disponible en este dispositivo.</p>:
      <canvas ref={ref} aria-label={'Maqueta interactiva · '+venues[look.venue]}
        onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);pointer.current={x:e.clientX,y:e.clientY}}}
        onLostPointerCapture={()=>{pointer.current=undefined}}
        onPointerMove={e=>{
          const p=pointer.current;if(!p)return;
          const state=camera.current;
          state.yaw=T.MathUtils.clamp(state.yaw-(e.clientX-p.x)*.008,-.69,1.4);
          state.tilt=T.MathUtils.clamp(state.tilt+(e.clientY-p.y)*.009,.12,1.45);
          sync.current();p.x=e.clientX;p.y=e.clientY;
        }}/>}
    <div><span>Arrastra para girar</span><button aria-label="Alejar local" onClick={()=>zoom(-.2)}>−</button>
    <button aria-label="Acercar local" onClick={()=>zoom(.2)}>+</button></div>
    {club&&<p>{club.members.map(m=>m.trophies.length?m.name+' · '+m.trophies.map(id=>souvenirs[id]).join(', '):'').filter(Boolean).join(' / ')}</p>}
  </div>;
}
