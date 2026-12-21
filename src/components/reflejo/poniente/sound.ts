import type {Ground} from '../ground';
import {baths,impact,spout} from './pozaPlan';
import {driveGroup,local,run,stations,supports} from './cableLine';
import {ease} from './routes';

type Position={x:number;y:number;z:number};
const tau=2*Math.PI;
const rate=16000;
const {sin,exp,hypot}=Math;

// Sources are synthesized once. Integer cycle counts and tapered noise
// endpoints keep the seams inaudible even during a long wait on the pier.
function timbres(context:AudioContext){
 let state=48971;
 function noise(){
  state=(Math.imul(state,1664525)+1013904223)>>>0;
  return state/2147483648-1;
 }
 function voice(seconds:number,fn:(t:number,n:number)=>number){
  const buffer=context.createBuffer(1,seconds*rate,rate);
  const channel=buffer.getChannelData(0);
  for(let i=0;i<channel.length;i++){
   const t=i/rate;
   channel[i]=fn(t,noise()*Math.min(1,t*45,(seconds-t)*45));
  }
  return buffer;
 }
 let tree=0,air=0;
 const wind=voice(7,(t,n)=>{
  tree+=(n-tree)*.067;
  air+=(n-air)*.43;
  return (tree*.98+.16*air)*(.54+.16*sin(tau*t*2/7)+.09*sin(tau*t*5/7));
 });
 let oil=0;
 const drive=voice(4,(t,n)=>{
  oil+=.18*(n-oil);
  const motor=tau*58*t+.21*sin(tau*2.5*t);
  const bearing=.86+.14*sin(tau*4*t);
  return (.16*sin(motor)+.075*sin(motor*2)+.025*sin(motor*7)+oil*.33)*bearing;
 });
 let wheel=0;
 const carriage=voice(3,(t,n)=>{
  wheel+=.245*(n-wheel);
  const seam=t*4%1;
  return wheel*.45+.09*sin(tau*86*t)+exp(-seam*14)*(.49*wheel+.17*sin(tau*212*t));
 });
 const call=voice(11,(t,n)=>{
  let v=0;
  for(const start of [.42,.68,4.3,4.57,4.79,8.94]){
   const u=t-start;
   if(u<0||u>.21)continue;
   const tone=tau*(2070*u-2340*u*u+392*sin(start)*u)+3*sin(86*u);
   v+=sin(Math.PI*u/.21)**2*(sin(tone)*.45+.096*sin(2*tone)+.04*n);
  }
  return v;
 });
 // A close stream of air bubbles and a few discrete stone reflections.
 // Bake the cavity response into the loop to avoid another live convolver.
 let flow=0;
 const water=voice(5,(t,n)=>{
  flow+=.14*(n-flow);
  return (.063*n+.16*flow)*(.83+.12*sin(4*tau*t)+.05*sin(tau*t*.6));
 });
 const drops=water.getChannelData(0);
 for(let i=0;i<127;i++){
  const start=Math.floor(rate*(noise()+1)*2.5);
  const hz=1240+noise()*650,energy=.038+.13*Math.abs(noise())**6;
  for(let j=0;j<rate*.226;j++){
   const t=j/rate;
   const amp=energy*Math.min(1,t*710)*exp(-59*t);
   const v=amp*sin(tau*hz*t*(1+t*2.7));
   drops[(start+j)%drops.length]+=v;
   drops[(start+j+718)%drops.length]+=v*.43;
   drops[(start+j+1553)%drops.length]+=v*.19;
  }
 }
 return {wind,drive,carriage,call,water};
}

export function westSound(context:AudioContext,destination:AudioNode,ground?:Ground){
 const colors=timbres(context);
 const equipment=Array.from({length:4},(_,i)=>ground?.groups.get(driveGroup+i));
 const loops:ReturnType<typeof loop>[]=[];
 function loop(buffer:AudioBuffer,where?:Position,offset=0){
  const source=context.createBufferSource(),gain=context.createGain();
  source.buffer=buffer;source.loop=true;gain.gain.value=0;
  source.connect(gain);
  const point=where&&context.createPanner();
  if(point&&where){
   point.panningModel='equalpower';point.distanceModel='inverse';
   point.refDistance=5;point.maxDistance=65;point.rolloffFactor=1.5;
   point.positionX.value=where.x;point.positionY.value=where.y;point.positionZ.value=where.z;
   gain.connect(point);point.connect(destination);
  }else gain.connect(destination);
  source.start(0,offset);
  let target=0;
  function level(value:number,smoothing=.14){
   if(Math.abs(target-value)<.0002&&value!==0||target===value)return;
   target=value;
   gain.gain.setTargetAtTime(value,context.currentTime,smoothing);
  }
  function stop(){
   source.stop();source.disconnect();gain.disconnect();point?.disconnect();
  }
  return {source,level,stop};
 }
 const wind=loop(colors.wind),wheels=loop(colors.carriage);
 const jet=ground?.groups.get(spout);
 const spring=loop(colors.water,{x:baths.x+impact,y:baths.y+.2,z:baths.z});
 const motors=stations.map(({x,y,z},i)=>loop(colors.drive,{x,y:y+4.8,z},i*.36));
 const birds=[{x:-181,y:25,z:-125},{x:-161,y:12,z:-25},{x:-197,y:39,z:56},{x:-180,y:18,z:122}]
  .map((where,i)=>({where,call:loop(colors.call,where,i*2.41)}));
 loops.push(wind,wheels,spring,...motors,...birds.map(b=>b.call));
 let disposed=false,quiet=true,last=-Infinity;
 return {
  update(position:Position,time:number,riding:boolean){
   if(disposed||time>=last&&time-last<.03)return;
   last=time;
   const {x,y,z}=position;
   if(x> -85&&!riding){
    if(!quiet)for(const voice of loops)voice.level(0);
    quiet=true;return;
   }
   quiet=false;
   const active=equipment.every(parts=>!parts||parts.every(o=>!o.dead));
   const chamber=ease(-169,-187,x)*(1-ease(6,10,Math.abs(z-baths.z)))*(1-ease(10,14,y));
   spring.level(jet?.some(o=>o.dead)?0:chamber*.31,.11);
   const cross=ease(-102,-158,x)*(1-.91*chamber);
   const gust=.8+.15*sin(.83*time)+.05*sin(time*1.7);
   wind.level(cross*gust*(.05+.13*ease(1,39,y)),.39);
   for(const {where,call} of birds){
    const d=hypot(x-where.x,y-where.y,z-where.z);
    call.level(.047*(1-chamber)*(1-ease(19,52,d)));
   }
   for(let i=0;i<stations.length;i++){
    const p=stations[i],d=hypot(x-p.x,y-p.y-4.8,z-p.z);
    motors[i].level(active?(riding?.27:.115)*(1-ease(15,49,d)):0);
   }
   if(!riding||!active){wheels.level(0,.086);return}
   const d=local(x,z).distance;
   const speed=ease(0,6,Math.min(d,run-d));
   const tower=Math.min(Math.abs(d-run*supports[0]),Math.abs(d-run*supports[1]));
   wheels.level(.046+speed*(.154+.17*(1-ease(0,2.4,tower))),.072);
   wheels.source.playbackRate.setTargetAtTime(.42+.64*speed,context.currentTime,.093);
  },
  dispose(){
   if(disposed)return;
   disposed=true;
   for(const voice of loops)voice.stop();
  }
 };
}
