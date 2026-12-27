import * as T from 'three';
import type {Ground} from '../ground';
import {horse} from '../farm/horse';
import {site} from '../fiesta/site';
import {gap,sites} from './sitios';

// Synchronized to room time. The shower uses a single buffer, including the fading tails.
function rockets(scene:T.Scene,small:boolean,boom:()=>void){
 const n=small?65:118,trails=small?5:9,batch=n*trails,vertices=new Float32Array(batch*3*3),rgb=new Float32Array(vertices.length);
 const geometry=new T.BufferGeometry(),pos=new T.BufferAttribute(vertices,3).setUsage(T.DynamicDrawUsage),colors=new T.BufferAttribute(rgb,3).setUsage(T.DynamicDrawUsage);
 geometry.setAttribute('position',pos);geometry.setAttribute('color',colors);
 const material=new T.PointsMaterial({vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,size:.36,toneMapped:false});
 const show=new T.Points(geometry,material);
 show.name='Feria · Castillo de fuegos';show.frustumCulled=false;show.position.set(site.x,0,site.z-39);
 scene.add(show);
 let heard=0;
 const inks=[[1,.56,.14],[.17,.77,1],[.98,.14,.12],[.78,1,.65],[.85,.29,1],[1,.87,.61]];
 function animate(now:number){
  const cycle=now%19.5;
  for(let i=0;i<3;i++){
   const age=cycle-.86*i,phase=age<0?age+19.5:age,round=Math.floor(phase/4.55),time=phase%4.55-.82;
   const band=inks[(i+2*round)%inks.length],offset=i*batch;
   if(cycle>15.5||phase>=15.5||time>3.32){
    rgb.fill(0,offset*3,(offset+batch)*3);continue;
   }
   if(time>=.15&&time<.36&&now-heard>.52){boom();heard=now}
   const x=(i-1)*23+Math.sin(round*4+i)*7,y=33+Math.cos(i+round)*7,z=i*4;
   if(time<0){
    rgb.fill(0,offset*3,(offset+batch)*3);
    for(let k=0;k<14;k++){
     const a=1+(time-k*.006)/.82;
     pos.setXYZ(offset+k,x+a*.4,8+a*(y-8),z);
     colors.setXYZ(offset+k,1-k/14,.7-k*.05,.2);
    }
    continue;
   }
   for(let j=0;j<n;j++){
    const u=j*2/n-1,r=Math.sqrt(1-u*u),theta=j*2.39996+i+round;
    const dx=Math.cos(theta)*r,dz=Math.sin(theta)*r;
    for(let k=0;k<trails;k++){
     const a=Math.max(0,time-k*.023),d=(1-Math.exp(-a*1.65))*(12+3*Math.sin(j*37)),
       part=offset+j*trails+k,alpha=Math.max(0,1-time/(2.2+Math.sin(j)*.83))*(1-k/trails)*(.91+.25*Math.sin(a*21+j));
     pos.setXYZ(part,x+dx*d+1.12*a,y+u*d-2.8*a*a,z+dz*d);
     colors.setXYZ(part,alpha*(band[0]+k*.06),alpha*(band[1]+k*.06),alpha*(band[2]+k*.05));
    }
   }
  }
  pos.needsUpdate=colors.needsUpdate=true;
 }
 return {show,animate,dispose(){show.removeFromParent();geometry.dispose();material.dispose()}};
}
export function festivales(scene:T.Scene,ground:Ground,small:boolean,boom:()=>void){
 let cast:ReturnType<typeof rockets>|undefined;
 const runners:ReturnType<typeof horse>[]=[];
 let live=false;
 function update(body:{x:number;z:number},seconds:number,dt:number,night:boolean,visible:boolean){
  const active=visible&&night&&gap(site,body)<(small?158:295);
  if(active){cast??=rockets(scene,small,boom);cast.animate(seconds)}
  if(cast)cast.show.visible=active;
  const near=visible&&gap(sites.roman,body)<(small?32:50);
  if(near){
   if(!runners.length)for(let i=0;i<2;i++){
    const h=horse({name:i?'Viriato':'Augusta',breed:i,blanket:i,brushed:true},small);
    runners.push(h);scene.add(h.root);
   }
   const a=.343,c=Math.cos(a),s=Math.sin(a);
   runners.forEach((h,i)=>{
    const phase=(seconds%10000)*.69+(i?Math.PI:0);
    const x=5.1*Math.sin(phase),z=3.12*Math.cos(phase);
    const dx=3.519*Math.cos(phase),dz=-2.153*Math.sin(phase);
    const wx=6172+x*c-z*s,wz=3040+x*s+z*c;
    h.root.visible=true;
    h.update(ground,{x:wx,y:ground.surfaceHeight(wx,wz,0),z:wz,yaw:Math.atan2(-dx,-dz)-a,speed:Math.hypot(dx,dz),turn:.39,mounted:false,graze:0},dt,seconds);
   });
  }else if(live)for(const h of runners)h.root.visible=false;
  live=near;
 }
 return {update,dispose(){cast?.dispose();runners.forEach(h=>h.dispose())}};
}
