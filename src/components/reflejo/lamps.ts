import {waterAt} from './geography';
import {bakeTiles,regionUpload,type Patch} from './bake';
import * as T from 'three';
import { type Ground,type Piece, clamp } from './ground';
import { bulbs } from './radiance';
import { reflectionLayer } from './shopglass';

// Bake indirect ground occlusion and light pools into a small map. A broken
// lamp is also removed from the bake. Only a handful of nearby direct lights
// need to be evaluated on moving figures or reflective surfaces.
export function lightMap(ground:Ground){
 const samples=5;
 const grid=bakeTiles(ground,samples);
 const {width,height}=grid;
 const data=new Uint8Array(4*width*height);
 const sheet=new T.DataTexture(data,width,height);
 sheet.name='Sombras de contacto y refugios';
 sheet.minFilter=T.LinearFilter;
 sheet.magFilter=T.LinearFilter;
 sheet.anisotropy=2;
 const upload=regionUpload(sheet);
 const entries:{id:number;mode:number;cx:number;cz:number;w:number;d:number;cs:number;sn:number;reach:number;alpha:number;
  x0:number;x1:number;z0:number;z1:number}[]=[];
 function source(o:Piece,mode:number){
  const {w,d,x,z,ry=0,y,h}=o.part;
  const cs=Math.cos(ry),sn=Math.sin(ry);
  const reach=mode===0?clamp(h*.22,.19,1.22):mode===1?.108:clamp(y+Math.max(w,h)*2,2.4,8.5);
  const alpha=mode===0?clamp(.056*h,.065,.114):mode===1?1:clamp(w*h,.23,1)*clamp(7/y,.12,1);
  const dx=mode===2?reach:Math.abs(cs)*(w*.5+reach)+Math.abs(sn)*(d*.5+reach);
  const dz=mode===2?reach:Math.abs(cs)*(d*.5+reach)+Math.abs(sn)*(w*.5+reach);
  const x0=Math.floor(grid.u(x-dx)),x1=Math.ceil(grid.u(x+dx));
  const z0=Math.floor(grid.v(z-dz)),z1=Math.ceil(grid.v(z+dz));
  grid.register(o.id,entries.length,x0,z0,x1,z1);
  entries.push({id:o.id,mode,cx:grid.u(x)-.5,cz:grid.v(z)-.5,w:w*.5,d:d*.5,cs,sn,reach,alpha,x0,x1,z0,z1});
 }
 for(const o of ground.pieces){
  const {part,box}=o;
  if(part.automobile||part.carrier!==undefined)continue;
  if(part.surface==='light'&&box.max.y>1.3)source(o,2);
  if(part.solid===false)continue;
  if(box.min.y>=1.66&&box.max.y<44&&part.w*part.d>1.91)source(o,1);
  if(box.min.y<=.8&&box.max.y>=.24&&Math.max(part.w,part.d)<40)source(o,0);
 }
 function bake(patch:Patch,sources:number[]){
  const left=patch.x,top=patch.z,right=left+patch.w,bottom=top+patch.h;
  for(let z=top;z<bottom;z++)data.fill(0,4*(z*width+left),4*(z*width+right));
  for(const index of sources){
   const o=entries[index];
   if(ground.pieces[o.id].dead)continue;
   const {cx,cz,w,d,cs,sn,reach,alpha,mode}=o;
   const x0=Math.max(o.x0,left),x1=Math.min(o.x1,right);
   const z0=Math.max(o.z0,top),z1=Math.min(o.z1,bottom);
   for(let z=z0;z<z1;z++){
    const dz=(z-cz)/samples;
    for(let x=x0;x<x1;x++){
     const dx=(x-cx)/samples;
     const i=4*(z*width+x);
     if(mode===2){
      const f=Math.sqrt(dx*dx+dz*dz)/reach;
      if(f>=1)continue;
      const falloff=f<.33?1-f*1.2424:(1-f)*.8806;
      data[i+1]=Math.min(255,data[i+1]+255*alpha*falloff+.5);continue;
     }
     const u=Math.abs(dx*cs-dz*sn)-w;
     const v=Math.abs(dx*sn+dz*cs)-d;
     // Euclidean distance gives stone corners a curved penumbra even when
     // their conservative physics hull is rectangular.
     if(mode===1){
      const cover=clamp(.5-Math.max(u,v)*samples,0,1);
      data[i+2]=Math.min(255,data[i+2]+cover*255+.5);continue;
     }
     const xGap=Math.max(0,u),zGap=Math.max(0,v);
     const normalized=Math.sqrt(xGap*xGap+zGap*zGap)/reach;
     if(normalized>=1)continue;
     const fade=(1-normalized)*(1-.59*normalized);
     data[i]+=Math.round((255-data[i])*(1-(1-alpha)**4.23)*fade);
    }
   }
  }
 }
 return {
  sheet,
  update(_time:number,renderer?:T.WebGLRenderer){return grid.update(bake,upload.send,renderer,6)},
  prime:upload.prime,dispose:upload.dispose
 };
}

export function lights(scene:T.Scene,ground:Ground){
 const sources=bulbs(ground).filter(source=>source.power>.11);
 const count=navigator.maxTouchPoints?4:6;
 const lamps=Array.from({length:count},()=>new T.PointLight('#ffbb55',0,10,1.82));
 const settled:number[]=Array(count).fill(-1);
 const weights=new Float32Array(sources.length);
 for(const lamp of lamps){lamp.layers.enable(reflectionLayer);scene.add(lamp)}
 const lens=new T.DirectionalLight('#ffe3b5',0);
 scene.add(lens,lens.target);
 let last=-1;
 const visible:number[]=[];
 const chosen=new Set<number>();
 const offset=new T.Vector3(),forward=new T.Vector3();
 let revision=-1;
 return {
  update(dt:number,time:number,focus:T.Vector3,amount:number,fit:boolean,cam:T.Camera){
   if(time-last>.14||ground.revision!==revision){
    revision=ground.revision;
    last=time;visible.length=0;
    cam.getWorldDirection(forward);
    for(let i=0;i<sources.length;i++){
     const source=sources[i];
     if(source.anchor.dead||((source.position.y<-.3)!==(focus.y<-.3)))continue;
     offset.subVectors(source.position,focus);
     const d2=offset.lengthSq();
     if(d2>483)continue;
     // Keep the group stable over a slow pan. Prefer lights that illuminate
     // what the camera sees, except at arm's length where highlights matter.
     const face=offset.dot(forward)/Math.sqrt(d2+.01);
     const framing=1.+1.27*clamp(face+.15,0,1);
     const stable=settled.includes(i)?1.21:1;
     const near=source.power*stable*framing/(6.27+d2);
     weights[i]=near;
     visible.push(i);
    }
    visible.sort((a,b)=>weights[b]-weights[a]);
    chosen.clear();
    for(const i of visible){
     const s=sources[i];
     let close=false;
     for(const j of chosen){
      if(s.position.distanceToSquared(sources[j].position)<1.86){close=true;break}
     }
     if(!close)chosen.add(i);
     if(chosen.size===count)break;
    }
   }
   for(let i=0;i<lamps.length;i++){
    const lamp=lamps[i];
    let id=settled[i];
    if(!chosen.has(id)){
     if(lamp.intensity>.21&&id>=0&&!sources[id].anchor.dead){lamp.intensity=T.MathUtils.damp(lamp.intensity,0,22,dt);continue}
     id=-1;
     for(const next of chosen)if(!settled.includes(next)){id=next;break}
     settled[i]=id;
    }
    const source=sources[id];
    if(!source||source.anchor.dead){lamp.intensity=0;continue}
    lamp.position.copy(source.position);
    lamp.color.copy(source.kelvin);
    lamp.distance=source.reach*1.391;
    lamp.intensity=T.MathUtils.damp(lamp.intensity,(source.position.y<-.3?17.27:1.59+17.61*amount)*source.power,13,dt);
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
   let level=Math.max(ground.floor(x,z,y),hit.item?hit.point.y:-Infinity);
   if(level<.145&&level>=0){
    for(const o of ground.local(x,z,.1)){
     const {min,max}=o.box;
     if(!o.dead&&o.part.fixed&&max.y<.14&&x>=min.x&&x<=max.x&&z>=min.z&&z<=max.z)level=Math.max(max.y,level);
    }
   }
   shadow.visible=visible&&!waterAt(x,z)&&y-level<3.1&&level-y<.22;
   if(!shadow.visible)return 0;
   const rise=clamp(y-level,0,2.8);
   shadow.position.set(x,level+.014,z);shadow.scale.set(1.71+rise*.25,1.16+rise*.25,1);
   material.uniforms.opacity.value=.57-rise*.159;
   return clamp(level-y,0,.146);
  },
  dispose(){shadow.removeFromParent();geometry.dispose();material.dispose()}
 };
}
