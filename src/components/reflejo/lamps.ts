import * as T from 'three';
import { type Ground, clamp } from './ground';

// Bake indirect ground occlusion and light pools into a small map. A broken
// lamp is also removed from the bake. Only a handful of nearby direct lights
// need to be evaluated on moving figures or reflective surfaces.
export function lightMap(ground:Ground){
 const c=document.createElement('canvas');
 c.width=1180;c.height=944;
 const g=c.getContext('2d',{alpha:false})!;
 const sheet=new T.CanvasTexture(c);
 sheet.flipY=false;
 sheet.anisotropy=2;
 const lamps=ground.pieces.filter(o=>o.part.surface==='light'&&o.box.max.y>1.3);
 const shade=ground.pieces.filter(({part,box})=>part.solid!==false&&box.min.y>=1.66&&box.max.y<44&&part.w*part.d>1.91&&!part.automobile&&part.carrier===undefined);
 const supports=ground.pieces.filter(({part,box})=>part.solid!==false&&box.min.y<=.8&&box.max.y>=.24&&Math.max(part.w,part.d)<40);
 let revision=-1,bakeTime=-1;
 function bake(){
  g.setTransform(1,0,0,1,0,0);g.fillStyle='black';g.fillRect(0,0,c.width,c.height);
  g.setTransform(5,0,0,5,590,354);
  for(const o of supports){
   if(o.dead)continue;
   const {x,z,w,d,h,ry=0}=o.part;
   g.save();g.translate(x,z);g.rotate(-ry);
   const length=clamp(h*.22,.19,1.22);
   const alpha=clamp(.056*h,.065,.114);
   for(let j=1;j<=6;j++){
    const r=length*j/6;
    g.fillStyle='rgba(255,0,0,'+(alpha*(1.15-j*.14))+')';
    g.fillRect(-w*.5-r,-d*.5-r,w+2*r,d+2*r);
   }
   g.restore();
  }
  g.globalCompositeOperation='lighter';
  // Blue stores the rain shadow of roofs. Re-bake together with lamp
  // spill whenever a roof is detached, destroyed or restored.
  g.fillStyle='rgb(0,0,255)';
  for(const o of shade){
   if(o.dead)continue;
   const {x,z,w,d,ry=0}=o.part;
   g.save();g.translate(x,z);g.rotate(-ry);
   g.fillRect(-w*.5,-d*.5,w,d);
   g.restore();
  }
  for(const o of lamps){
   if(o.dead)continue;
   const {x,z,w,h,y}=o.part;
   const r=clamp(y+Math.max(w,h)*2,2.4,8.5);
   const a=clamp(w*h,.23,1)*clamp(7/y,.12,1);
   const beam=g.createRadialGradient(x,z,0,x,z,r);
   beam.addColorStop(0,'rgba(0,255,0,'+a+')');
   beam.addColorStop(.33,'rgba(0,255,0,'+a*.59+')');
   beam.addColorStop(1,'rgba(0,255,0,0)');
   g.fillStyle=beam;g.fillRect(x-r,z-r,r*2,r*2);
  }
  g.globalCompositeOperation='source-over';sheet.needsUpdate=true;
 }
 return {
  sheet,
  update(time:number){
   if(revision!==ground.revision&&time-bakeTime>.24){
    bake();revision=ground.revision;bakeTime=time;
   }
  },
  dispose(){sheet.dispose();c.width=1;c.height=1}
 };
}

export function lights(scene:T.Scene,ground:Ground){
 const sources=ground.pieces.filter(({part})=>part.surface==='light'&&part.y>.88);
 const lamps=Array.from({length:3},()=>new T.PointLight('#ffbb55',0,10,1.82));
 const settled:number[]=[-1,-1,-1];
 for(const lamp of lamps)scene.add(lamp);
 const lens=new T.DirectionalLight('#ffe3b5',0);
 scene.add(lens,lens.target);
 let last=-1;
 const visible:Array<{id:number;distance:number}>=[];
 return {
  update(dt:number,time:number,focus:T.Vector3,amount:number,fit:boolean,cam:T.Camera){
   if(time-last>.14){
    last=time;visible.length=0;
    for(const o of sources){
     if(o.dead)continue;
     const p=o.part,distance=(p.x-focus.x)**2+(p.y-focus.y)**2+(p.z-focus.z)**2;
     if(distance<280)visible.push({id:o.id,distance:distance/(.5+clamp(p.w*p.h,.03,.91))});
    }
    visible.sort((a,b)=>a.distance-b.distance);
   }
   for(let i=0;i<lamps.length;i++){
    const lamp=lamps[i];
    const id=visible[i]?.id??-1;
    const o=ground.pieces[id];
    const changed=id!==settled[i];
    if(changed&&lamp.intensity>.24){lamp.intensity=T.MathUtils.damp(lamp.intensity,0,18,dt);continue}
    settled[i]=id;
    if(!o||o.dead){lamp.intensity=0;continue}
    const {x,y,z,w,h}=o.part;
    lamp.position.set(x,y-.33,z);
    lamp.intensity=T.MathUtils.damp(lamp.intensity,(1.6+43*amount)*clamp(w*h*1.35,.17,1),12,dt);
   }
   lens.intensity=fit?.98:0;
   lens.position.copy(cam.position);lens.position.y+=2;lens.position.x+=1.38;
   lens.target.position.copy(focus);
  },
  dispose(){lens.removeFromParent();lens.target.removeFromParent();for(const lamp of lamps)lamp.removeFromParent()}
 };
}

export function footprints(scene:T.Scene,ground:Ground){
 const geometry=new T.PlaneGeometry(1,1);
 const material=new T.ShaderMaterial({
  uniforms:{opacity:{value:.56}},transparent:true,depthWrite:false,
  vertexShader:`varying vec2 v;void main(){v=uv*2.-1.;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}`,
  fragmentShader:`varying vec2 v;uniform float opacity;void main(){float a=1.-smoothstep(.0,1.,dot(v,v));gl_FragColor=vec4(.02,.031,.047,opacity*a*a);}`
 });
 const shadow=new T.Mesh(geometry,material);
 shadow.rotation.x=-Math.PI*.5;scene.add(shadow);
 const pos=new T.Vector3(),down=new T.Vector3(0,-1,0);
 return {
  update(x:number,y:number,z:number,visible:boolean){
   pos.set(x,y+.28,z);
   const hit=ground.ray(pos,down,4.4,'camera');
   let level=Math.max(ground.floor(x,z),hit.item?hit.point.y:0);
   if(level<.145&&level>=0){
    for(const o of ground.local(x,z,.1)){
     const {min,max}=o.box;
     if(!o.dead&&o.part.fixed&&max.y<.14&&x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)level=Math.max(max.y,level);
    }
   }
   shadow.visible=visible&&y>-.65&&y-level<3.1&&level-y<.22;
   if(!shadow.visible)return 0;
   const rise=clamp(y-level,0,2.8);
   shadow.position.set(x,level+.014,z);shadow.scale.set(1.71+rise*.25,1.16+rise*.25,1);
   material.uniforms.opacity.value=.57-rise*.159;
   return clamp(level-y,0,.146);
  },
  dispose(){shadow.removeFromParent();geometry.dispose();material.dispose()}
 };
}
