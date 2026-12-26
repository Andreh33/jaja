import {carriageAudio,type Cabin} from './carriage-audio';
import {airBrake,diesel,engineLoop,roadVoices} from './road-audio';
import {Vector3} from 'three';
import {foley,passing,rate,tape,type Cue} from './foley';
import {belowCity,canal,basin,bounds} from './geography';
import type {Ground} from './ground';
import {westSound} from './poniente/sound';

import type {Mix} from './mix';
export type MotorNote={rpm:number;gas:number;speed:number;slip:number;car:number;bus?:boolean;exterior?:boolean};
export type Point={x:number;y:number;z:number};
const range=(x:number)=>Math.min(1,Math.max(0,x));
const sourceDirection=new Vector3(),sourcePoint=new Vector3(),sky=new Vector3(0,1,0);

export function soundscape(c:AudioContext,master:AudioNode,ground:Ground){
 const effects=c.createGain(),world=c.createGain();
 const keep=new Set<AudioScheduledSourceNode>();
 const cupboard=new Map<string,AudioBuffer>();
 const seed=tape(6512);
 const observer=new Vector3(),forward=new Vector3(0,0,-1),right=new Vector3(1,0,0);
 const fx=c.createGain(),beds=c.createGain();
 effects.connect(fx);world.connect(beds);fx.connect(master);beds.connect(master);
 const west=westSound(c,world,ground);
 const air=c.createBuffer(2,rate*4,rate);
 for(let k=0;k<2;k++){
  const a=air.getChannelData(k);
  for(let i=0;i<a.length;i++)a[i]=seed();
 }
 const slew=(param:AudioParam,target:number,s=.089)=>param.setTargetAtTime(target,c.currentTime,s);

 // Diffuse reflections from the two walls, then the platform and ceiling.
 // One impulse for all sources. Depth changes the send, never the impulse.
 const ir=c.createBuffer(2,Math.floor(c.sampleRate*1.52),c.sampleRate);
 for(let side=0;side<2;side++){
  const channel=ir.getChannelData(side);
  let dark=0;
  for(let i=0;i<channel.length;i++){
   const t=i/c.sampleRate;
   dark+=.225*(seed()-dark);
   channel[i]=dark*Math.exp(-t*4.86)*range((t-.039)*22);
  }
  for(const ms of [19,28,44,55,72,93,107])channel[Math.floor((ms+side*seed()*3)*c.sampleRate*.001)]=.64+seed()*.23;
 }
 const hall=c.createConvolver(),returnLevel=c.createGain(),send=c.createGain();
 hall.buffer=ir;send.gain.value=.028;returnLevel.gain.value=1.05;
 effects.connect(send);send.connect(hall);hall.connect(returnLevel);returnLevel.connect(fx);
 function bed(low:number,high:number,speed:number){
  const n=c.createBufferSource(),hp=c.createBiquadFilter(),lp=c.createBiquadFilter(),gain=c.createGain();
  hp.type='highpass';hp.frequency.value=low;hp.Q.value=.53;
  lp.type='lowpass';lp.frequency.value=high;lp.Q.value=.643;
  n.buffer=air;n.loop=true;n.playbackRate.value=speed;
  n.connect(hp);hp.connect(lp);lp.connect(gain);gain.gain.value=0;gain.connect(world);
  n.start(0,1.8+seed()*1.7);keep.add(n);
  return {gain:gain.gain,cut:lp.frequency,speed:n.playbackRate};
 }
 const wind=bed(85,775,.763),surf=bed(68,1761,.923),rain=bed(451,6478,1.33),tunnel=bed(46,156,.67);
 const road=bed(110,1452,1.09),tyre=bed(2270,7500,1.25);
 const coachLevel=c.createGain();coachLevel.connect(fx);
 const exteriorTrain=c.createGain();exteriorTrain.connect(effects);
 let onboard=false,worldLevel=1,coach:ReturnType<typeof carriageAudio>|undefined;
 const engine=c.createGain(),exhaust=c.createBiquadFilter();
 engine.gain.value=0;exhaust.type='lowpass';exhaust.Q.value=.66;
 let speaking=false;
 const propulsion=c.createGain(),trafficBed=c.createGain();
 propulsion.connect(effects);trafficBed.connect(world);
 engine.connect(exhaust);exhaust.connect(propulsion);
 // Fundamental follows the crank. The uneven low harmonics carry the
 // intake growl between overrun and hard acceleration.
 const harmonics=new Float32Array([0,.33,.92,.16,.51,.23,.269,.18,.135,.118,.074,.096,.073,.038,.03,.021,.014]);
 const wave=c.createPeriodicWave(new Float32Array(harmonics.length),harmonics);
 function motorVoice(){
  const o=c.createOscillator();o.setPeriodicWave(wave);o.frequency.value=21;
  o.connect(engine);o.start();keep.add(o);return o.frequency;
 }
 const crank=motorVoice(),drive=motorVoice();
 // Three quiet layers under street traffic. A low rumble from the far
 // road, a softer fountain near Puebla and a dusk chorus in the greenery.
 const street=bed(63,398,.52),water=bed(826,5918,1.31),trees=bed(330,2886,.68);
 let nextTown=0,nextBell=0;
 function chime(pan:number,base:number,amount:number){
  const at=c.currentTime+.02;
  const stereo=c.createStereoPanner();stereo.pan.value=pan;stereo.connect(world);
  const partials=[.5,1,1.188,1.499,2.008,2.64,3.027,4.173];
  let pending=partials.length
  for(const [j,hz] of partials.entries()){
   const osc=c.createOscillator(),gain=c.createGain();
   const duration=4.07/(1+.17*j);
   osc.frequency.value=base*hz;
   gain.gain.setValueAtTime(.00001,at);
   gain.gain.exponentialRampToValueAtTime(amount*[.33,.79,.27,.39,.69,.19,.12,.068][j],at+.009);
   gain.gain.exponentialRampToValueAtTime(.00001,at+duration);
   osc.connect(gain);gain.connect(stereo);
   osc.onended=()=>{keep.delete(osc);osc.disconnect();gain.disconnect();if(!--pending)stereo.disconnect()};
   keep.add(osc);osc.start(at);osc.stop(at+duration+.01);
  }
 }
 let nextTrain=0,nextBird=0,lastMix=-1,lastSound=-1;
 let voices=0,serial=0;
 function sample(type:Cue,variant:number){
  const token=type+variant;
  let clip=cupboard.get(token);
  if(!clip){
   const data=foley(type,variant);
   clip=c.createBuffer(1,data.length,rate);clip.getChannelData(0).set(data);
   cupboard.set(token,clip);
  }
  return clip;
 }
 const waiting:Cue[]=['collapse','fracture','shatter','timber','alloy','burst','rifle','impact','clip','passCar','splash','passBus','strike','sniper','train','shotgun','rocket','horn','brake','vault','leaves','door'];
 function event(type:Cue,position?:Point,amount=1,pitch=1,delay=0,ambient=false){
  if(onboard){
   if(type==='train'||type==='passBus'||type==='passCar'||type==='horn')return;
   amount*=type==='door'?.42:.155;
  }
  if(voices>=32||amount<.001)return;
  const now=c.currentTime;
  const distance=position?sourceDirection.subVectors(sourcePoint.set(position.x,position.y,position.z),observer).length():0;
  const big=type==='collapse'||type==='strike'||type==='burst'||type==='sniper'||type==='train';
  if(distance>(big?180:92))return;
  const far=distance>1;
  if(far)sourceDirection.multiplyScalar(1/distance);
  const pan=far?right.dot(sourceDirection):0;
  const rear=far?range(-forward.dot(sourceDirection)):0;
  const damp=distance>4&&ground.ray(observer,sourceDirection,distance-.75,'camera').length<distance-.751;
  const v=amount*(damp?.434:1)/(1+(distance/(big?26:14))**1.45);
  if(v<.008)return;
  const entry=c.createBufferSource(),h=c.createBiquadFilter(),g=c.createGain(),sp=c.createStereoPanner();
  const traffic=type==='passCar'||type==='passBus';
  const variation=traffic||type==='collapse'||type==='train'||type==='strike'||type==='burst'?0:serial++%3;
  entry.buffer=sample(type,variation);entry.playbackRate.value=Math.max(.15,pitch*(1+seed()*.049));
  h.type='lowpass';h.frequency.value=damp?926:Math.max(1210,13301/(1+distance*.029+rear*1.7));h.Q.value=.52;
  g.gain.value=v;sp.pan.value=range(.5+.473*pan)*2-1;
  if(traffic){
   // A stationary emitter is fixed at the approach point. Carry the
   // apparent source across the listener, narrowing on distant streets.
   const start=now+distance/343+delay;
   const mid=start+8/(passing[type].speed*entry.playbackRate.value);
   const p=sp.pan.value,travel=range((17-distance)/8);
   sp.pan.setValueAtTime(p,start);
   sp.pan.linearRampToValueAtTime(p*(1-.28*travel),mid-.24);
   sp.pan.linearRampToValueAtTime(p*(1-travel),mid);
   sp.pan.linearRampToValueAtTime(p*(1-1.6*travel),mid+.29);
   sp.pan.linearRampToValueAtTime(p*(1-1.83*travel),mid+.73);
  }
  entry.connect(h);h.connect(g);g.connect(sp);sp.connect(type==='train'&&!ambient?exteriorTrain:ambient?world:effects);
  entry.onended=()=>{voices--;entry.disconnect();h.disconnect();g.disconnect();sp.disconnect()};
  voices++;
  entry.start(now+distance/343+delay);
 }
 function birds(dusk:number,volume:number){
  const chirp=dusk<.65;
  const hz=chirp?2230+630*seed():4160+280*seed();
  const voiced=c.createOscillator(),level=c.createGain(),pan=c.createStereoPanner();
  pan.pan.value=seed()*.92;
  voiced.connect(level);level.connect(pan);pan.connect(world);
  const start=c.currentTime+.005;
  level.gain.value=0;
  const calls=chirp?3:6;
  for(let j=0;j<calls;j++){
   const at=start+j*(chirp?.157:.071),f=hz*(chirp?1+seed()*.17:1);
   const length=chirp?.101:.044;
   voiced.frequency.setValueAtTime(f,at);
   voiced.frequency.exponentialRampToValueAtTime(f*(chirp?1.321:1.027),at+length*.43);
   voiced.frequency.exponentialRampToValueAtTime(f*(chirp?.831:.99),at+length);
   level.gain.setValueAtTime(0,at);
   level.gain.linearRampToValueAtTime((chirp?.011:.005)*volume,at+.013);
   level.gain.linearRampToValueAtTime(0,at+length);
  }
  voiced.start(start);voiced.stop(start+.6);
  voiced.onended=()=>{voiced.disconnect();level.disconnect();pan.disconnect()};
 }
 const streets=roadVoices(c,trafficBed,p=>event('brake',p,.52,.985));
 const vent=airBrake(),carCabin=bed(39,246,.78);
 const dieselMotor=c.createBufferSource(),dieselGain=c.createGain(),dieselFilter=c.createBiquadFilter();
 const cycle=engineLoop(true);
 dieselMotor.buffer=c.createBuffer(1,cycle.length,rate);dieselMotor.buffer.getChannelData(0).set(cycle);
 dieselMotor.loop=true;dieselGain.gain.value=0;dieselFilter.Q.value=.54;
 dieselMotor.connect(dieselFilter).connect(dieselGain).connect(propulsion);dieselMotor.start();keep.add(dieselMotor);
 function vehicle(note?:MotorNote){
  const k=note?range(Math.abs(note.speed)/26):0;
  const gas=note?range(Math.abs(note.gas)):0;
  const rev=note?Math.max(740,note.rpm)/60:13;
  const character=note?.car===1?.94:note?.car===2?1.18:1;
  slew(crank,rev*character,.045);
  slew(drive,rev*(note?.car===2?1.502:1.005)*character,.061);
  const bus=!!note?.bus,inside=!note?.exterior;
  if(vent(bus?note!.speed:0,!bus))event('brake',undefined,inside?.36:.51,.98);
  if(bus)slew(dieselMotor.playbackRate,diesel(note!.speed,gas)/960,.092);
  slew(dieselGain.gain,bus?.086+.108*gas+.067*range(k*2):0,.08);
  slew(dieselFilter.frequency,(inside?1140:1920)+gas*1310);
  slew(carCabin.gain,note&&inside?.063+.24*Math.sqrt(k):0,.14);
  slew(carCabin.speed,.59+.48*k);
  slew(carCabin.cut,142+260*k);
  slew(engine.gain,!bus&&note?.rpm?(.046+gas*.061+rev*.00025)*(inside?.78:1):0,.061);
  slew(exhaust.frequency,(inside?126:181)+3.6*rev+(inside?198:613)*gas);
  slew(road.gain,(inside?.088:.134)*Math.sqrt(k));
  slew(road.cut,inside?540+k*527:1650);
  slew(road.speed,.67+k*.833);
  slew(tyre.gain,note?.slip?range(note.slip)*.08:0,.03);
  slew(tyre.cut,4140+k*3150);
 }
 function duck(pause:boolean){
  slew(coachLevel.gain,pause?.18:1,.056);
  slew(effects.gain,pause?.225:1,.056);
  slew(world.gain,pause?.27:1,.084);
 }
 return {
  effects,event,vehicle,duck,
  conversation(on:boolean){
   if(speaking===on)return;speaking=on;
   for(const node of [propulsion,trafficBed])slew(node.gain,on?.45:1,on?.053:.29);
  },
  road(id:number,p:Point,speed:number,bus:boolean){streets.road(id,p,speed,bus,observer,right)},
  levels(value:Mix){slew(fx.gain,(value.fx/100)**1.43,.017);worldLevel=(value.world/100)**1.43;slew(beds.gain,worldLevel*(onboard?.09:1),.017)},
  update(at:Point,dir:Point,time:number,wet:number,dusk:number,ride:boolean,flight:number,cabin?:Cabin){
   const now=c.currentTime;
   if(now-lastMix<1/48&&now>=lastMix)return;
   lastMix=now;
   if(onboard!==!!cabin){
    onboard=!!cabin;
    // Fade an arrival that began before boarding, including delayed tails.
    slew(exteriorTrain.gain,onboard?0:1,.045);
    slew(beds.gain,worldLevel*(onboard?.09:1),.16);
    if(onboard)coach??=carriageAudio(c,coachLevel,air);
   }
   coach?.update(cabin);
   const {x,y,z}=at;
   observer.set(x,y,z);forward.set(dir.x,dir.y,dir.z);right.crossVectors(forward,sky).normalize();
   const listener=c.listener;
   if(listener.positionX){
    listener.positionX.value=x;listener.positionY.value=y;listener.positionZ.value=z;
    listener.forwardX.value=dir.x;listener.forwardY.value=dir.y;listener.forwardZ.value=dir.z;
   }else{
    listener.setPosition(x,y,z);listener.setOrientation(dir.x,dir.y,dir.z,0,1,0);
   }
   west.update(at,time,ride);
   if(waiting.length&&now-lastSound>.086){
    lastSound=now;sample(waiting.shift()!,0);
   }
   const sub=belowCity(x,z)?range((-y-.06)/3):0;
   const roof=ground.ray(observer,sky,21,'camera').length<21||x>350&&y<-.5?1:0;
   const open=(1-sub)*(1-.73*roof);
   const coast=Math.min(bounds.east-x,bounds.south-z,x-bounds.west,z-bounds.north,
     Math.hypot(Math.max(0,Math.abs(x)-basin.x),Math.max(0,basin.near-z)),
     Math.hypot(Math.max(0,Math.abs(x)-canal.x),Math.max(0,Math.abs(z-canal.center)-7.5)));
   const spray=x>bounds.east?0:range(1-coast/19);
   const land=range((x-290)/65)*open;
   const bandstand=Math.hypot(x-3469.19,z+675.32);
   const fountain=Math.hypot(x-2722.25,z-876.75);
   const grove=Math.hypot(x-6174,z-3042);
   const sanPedro=Math.hypot(x-3390,z+847);
   const square=Math.min(bandstand,fountain,grove,sanPedro);
   const town=land*Math.max(range(1-square/946),range(1-Math.hypot(x-3061,z-220)/1350));
   const underTrees=land*range(1-square/67);
   slew(street.gain,.051*town*(1-.63*dusk)*(.85+.15*Math.sin(.67*time)),.31);
   slew(street.cut,390+61*Math.sin(.83*time),.34);
   slew(water.gain,.091*land*range((36-fountain)/31)**2*(.97+.16*Math.cos(1.7*time)),.19);
   slew(trees.gain,underTrees*(.013+.011*Math.cos(.92*time))*(1+wet*.72),.21);
   if(underTrees>.24&&now>nextTown){
    nextTown=now+7.13+seed()*3.2;
    const angle=Math.PI*seed();
    event('leaves',{x:x+Math.cos(angle)*9,z:z+Math.sin(angle)*9,y:3},.14*underTrees,.84+seed()*.24,.06,true);
   }
   if(town>.28&&square<74&&now>nextBell&&dusk<.6&&wet<.84){
    nextBell=now+90+seed()*22;
    const xx=square===fountain?2694:square===grove?6184:square===bandstand?3440:3390;
    const zz=square===fountain?895:square===grove?3041:square===bandstand?-666:-847;
    chime(.71*((xx-x)*right.x+(zz-z)*right.z)/Math.max(1,Math.hypot(xx-x,zz-z)),square===fountain?523:square===grove?587:392,.024*open/(1+square*.031))
   }
   const w=range(flight/22),windPower=.43+.19*Math.sin(time*.49)+w*2.7+wet*.23+range(y/45)*.41;
   const tide=.51+.24*Math.cos(time*1.056)+.06*Math.sin(time*1.844);
   slew(send.gain,onboard?.032:.027+sub*.778+(1-sub)*roof*.22);
   slew(surf.gain,.281*spray*tide*open,.29);
   slew(surf.cut,660+tide*1036,.19);
   slew(wind.gain,.09*windPower*open,.37);
   slew(wind.cut,427+454*windPower,.29);
   slew(rain.gain,wet*.123*open);
   slew(tunnel.gain,sub*(.213+.043*Math.sin(time*1.34)));
   if(now>nextBird&&open>.46&&wet<.23&&x>-135){
    nextBird=now+4.55+seed()*2.68;
    birds(dusk,open*(1-w));
   }
   if(!onboard&&now>nextTrain&&sub>.4){
    nextTrain=now+18+seed()*5;
    event('train',{x:x+seed()*9,y:-9,z:-127},.384,1,0,true);
   }
  },
  dispose(){
   for(const node of keep){node.stop();node.disconnect()}
   keep.clear();trafficBed.disconnect();propulsion.disconnect();coach?.dispose();coachLevel.disconnect();exteriorTrain.disconnect();streets.dispose();west.dispose();cupboard.clear();hall.disconnect();hall.buffer=null;fx.disconnect();beds.disconnect();
  }
 };
}
