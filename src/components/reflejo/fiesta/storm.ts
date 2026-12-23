import * as T from 'three';
import type {instrument} from '../sound';

const {cos,sin,abs}=Math;
// Match the broad cloud pulse in coast.ts. One discharge, no strobing.
export function weatherCell(time:number){
 const n=Math.floor(time/19),angle=n*2.39996+.87;
 const age=time-n*19-7.4-3.1*sin(n*13.71);
 const distance=206+59*sin(n*.74+.72);
 return {n,age,angle,distance};
}
export function storm(scene:T.Scene,sound:Pick<ReturnType<typeof instrument>,'emit'>){
 let discharge=-1,delay=-1,bolt:T.Mesh<T.BufferGeometry,T.MeshBasicMaterial>|undefined;
 let cut=0,zoneX=0,zoneZ=0;
 const east=()=>Math.hypot(zoneX-4476.63,zoneZ+911.37);
 function fork(angle:number,x:number,z:number){
  bolt?.geometry.dispose();
  const pos:number[]=[];
  const u=cos(angle),v=-sin(angle);
  const point=(t:number,y:number)=>pos.push(t*u,y,t*v);
  function stroke(x0:number,y0:number,x1:number,y1:number,w:number){
   point(x0-w,y0);point(x0+w,y0);point(x1+w*.74,y1);
   point(x1+w*.74,y1);point(x1-w*.74,y1);point(x0-w,y0);
  }
  let s=0,h=83;
  for(let i=0;i<30;i++){
   const h1=h-2.37-1.42*cos((i+angle)*12.11);
   const p=s+sin((i+1)*1.71+angle*5.9)*5.31+.246;
   stroke(s,h,p,h1,.41-i*.008);
   if(i%5===1){
    const sign=i%2?-1:1;
    let a=s,b=h;
    for(let j=0;j<7;j++){
     const next=a+sign*(2+3.46*sin(i+j*2.2));
     stroke(a,b,next,b-2.3,.14-.018*j);a=next;b-=2.3;
    }
   }
   h=h1;s=p;
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  if(!bolt){
   bolt=new T.Mesh(geo,new T.MeshBasicMaterial({color:0xcbdcff,side:T.DoubleSide,transparent:true,
     depthWrite:false,fog:false,blending:T.AdditiveBlending}));
   bolt.material.forceSinglePass=true;bolt.name='Descarga entre nubes';scene.add(bolt);
  }else bolt.geometry=geo;
  bolt.position.set(x,0,z);
 }
 function weather(dt:number,camera:T.Camera,rain:boolean,dusk:number,playing:boolean,elapsed:number,wet:number){
  if(bolt)bolt.visible=false;
  if(!playing||!rain||wet<.57||camera.position.y<-.9){cut=0;delay=-1;return 1}
  const {age,n,angle,distance}=weatherCell(elapsed);
  if(discharge!==n&&age>=0&&age<.6){
   discharge=n;
   const {x,z}=camera.position;
   fork(angle,x+distance*sin(angle),z+distance*cos(angle));
   delay=distance/343;
   if(dusk>.61&&n%3===1){
    // A single local feeder goes dark. Emergency and vehicle lights keep running.
    zoneX=Math.round(x/150)*150;zoneZ=Math.round(z/150)*150;cut=4.5;
   }
  }
  if(discharge===n&&bolt&&age>=0&&age<.58){
   bolt.visible=true;
   bolt.material.opacity=.85*T.MathUtils.smoothstep(age,0,.12)*(1-T.MathUtils.smoothstep(age,.12,.58));
  }
  if(delay>=0){
   delay-=dt;
   if(delay<0){
    sound.emit('strike',undefined,.19,.52);
    sound.emit('collapse',undefined,.21,.37,.09);
    sound.emit('collapse',undefined,.136,.286,.63);
   }
  }
  if(cut<=0)return 1;
  cut=Math.max(0,cut-dt);
  const voltage=.06+.94*(1-T.MathUtils.smoothstep(cut,0,1.15));
  for(const light of scene.children){
   if(light instanceof T.PointLight&&light.distance===10&&light.position.y>=0&&
     abs(light.position.x-zoneX)<90&&abs(light.position.z-zoneZ)<90)light.intensity*=voltage;
  }
  return east()<138?voltage:1;
 }
 return {weather,dispose(){bolt?.removeFromParent();bolt?.geometry.dispose();bolt?.material.dispose();bolt=undefined}};
}