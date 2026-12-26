import { useEffect, useRef } from 'react';
import * as T from 'three';
import { Ground } from '../ground';
import { initial } from '../casa/plan';
import { homestead, plants } from './yard';
import { horse } from './horse';
import type { Crop } from './protocol';
import type { Tab } from './types';
import type { FarmSave } from './state';

type Props={tab:Tab;plot:number;breed:number;blanket:number;farm?:FarmSave;stages:Crop[]};

// A small, independent orthographic preview. No map data, collisions or
// network events are created when turning the model or changing a blanket.
export default function Preview({tab,plot,breed,blanket,farm,stages}:Props) {
  const ref=useRef<HTMLCanvasElement>(null),turn=useRef({x:0,y:0});
  const data=useRef({farm,stages});
  useEffect(()=>{data.current={farm,stages};},[farm,stages]);
  const plantsKey=stages.join(','),revision=farm?.revision;
  useEffect(()=>{
    const canvas=ref.current!;
    const scene=new T.Scene(),camera=new T.OrthographicCamera(-1,1,1,-1,.1,320);
    let renderer:T.WebGLRenderer;
    try{renderer=new T.WebGLRenderer({canvas,alpha:true,antialias:true,powerPreference:'low-power'});}
    catch{return;}
    renderer.setPixelRatio(Math.min(1.48,window.devicePixelRatio));
    renderer.shadowMap.enabled=true;
    renderer.shadowMap.type=T.PCFShadowMap;
    const sun=new T.DirectionalLight('#ffe3b5',2.97);
    const spot=new T.Vector3(),ground=new Ground([]);
    const current=data.current;
    const equine=tab==='horses',garden=tab==='garden';
    const model=equine?horse({name:'',breed,brushed:true,blanket},false):undefined;
    const plan=current.farm?.plot===plot?current.farm.design:initial();
    const roof=current.farm?.roof;
    const site=equine?undefined:homestead({x:0,z:0},plot,plan,roof==='shed'||roof==='stables'?roof:'none');
    const crop=equine?undefined:plants({x:0,z:0},current.stages);
    if(model)scene.add(model.root);
    if(site&&crop)scene.add(site.root,crop.root);
    if(garden)spot.set(30.9,.35,-8.5);
    else if(equine)spot.set(0,1.13,-.13);
    const radius=equine?1.39:garden?8.2:50;
    const angle=equine?-2.07:garden?.49:-.58;
    const pitch=equine?.116:garden?.79:.65;
    turn.current={x:0,y:0};
    const island=new T.Mesh(new T.BoxGeometry(equine?3.9:88,.13,equine?4.5:58),new T.MeshStandardMaterial({color:equine?'#846043':'#8c904e'}));
    island.position.y=-.068;
    island.receiveShadow=true;
    sun.position.copy(spot).add(new T.Vector3(-radius*1.28,radius*1.9,radius*1.27));
    sun.target.position.copy(spot);
    sun.castShadow=true;
    Object.assign(sun.shadow.camera,{left:-radius*1.25,right:radius*1.25,top:radius*1.25,bottom:-radius*1.25,near:.1,far:radius*5});
    sun.shadow.mapSize.set(1024,1024);sun.shadow.normalBias=radius*.0012;
    scene.add(sun,sun.target,new T.HemisphereLight('#fff8e9','#acac97',1.73),island);
    let dirty=true,frame=0,last=0;
    function resize(){
      const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight),aspect=w/h;
      const r=radius*Math.max(equine?1.04:.75,(equine?1.16:1.13)/aspect);
      Object.assign(camera,{top:r,bottom:-r,left:-r*aspect,right:r*aspect});
      camera.updateProjectionMatrix();renderer.setSize(w,h,false);dirty=true;
    }
    const observer=new ResizeObserver(resize);
    observer.observe(canvas);resize();
    let ax=0,ay=0;
    const still=window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    function draw(t:number) {
      frame=requestAnimationFrame(draw);
      const moving=!still&&equine;
      const changed=ax!==turn.current.x||ay!==turn.current.y;
      if(!dirty&&!changed&&(!moving||t-last<48))return;
      ax=turn.current.x;ay=turn.current.y;dirty=false;
      const a=angle+ax,el=T.MathUtils.clamp(pitch+ay,.018,1.38),r=radius*2.9;
      camera.position.set(Math.sin(a)*r*Math.cos(el),Math.sin(el)*r,Math.cos(a)*r*Math.cos(el)).add(spot);
      camera.lookAt(spot);
      model?.update(ground,{x:0,y:0,z:0,yaw:0,speed:0,mounted:false,graze:0,turn:0},Math.min(.08,(t-last)/1000),t/1000);
      renderer.render(scene,camera);last=t;
    }
    draw(0);
    return ()=>{
      cancelAnimationFrame(frame);observer.disconnect();
      model?.dispose();site?.dispose();crop?.dispose();
      island.geometry.dispose();island.material.dispose();sun.shadow.dispose();renderer.dispose();
    };
  },[tab,plot,breed,blanket,plantsKey,revision]);
  return <canvas ref={ref} aria-label="Vista en tres dimensiones. Arrastra para girar."
    onPointerDown={(e)=>e.currentTarget.setPointerCapture(e.pointerId)}
    onPointerMove={(e)=>{
      if(e.currentTarget.hasPointerCapture(e.pointerId)){
        turn.current.x-=e.movementX*.01;turn.current.y+=e.movementY*.008;
      }
    }} />;
}
