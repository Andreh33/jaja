import {streetVoices} from './street-voices';
import type {Cabin} from './carriage-audio';
import {sesion} from './sesion';
import {carRadio} from './vehicles/radio';
import {patrolSiren} from './vehicles/siren';
import {defaultMix,type Mix} from './mix';
import {soundscape,type Point,type MotorNote} from './soundscape';
import {fracture,type Cue} from './foley';
import type {Ground} from './ground';
import {footfall,soleRate,type Floor} from './footfall';
import type {Surface} from './city';

type Sound=Surface|'brass'|'restore'|'water'|'bell'|'foot'|'lift'|'swoop'|'jump'|'air';
type Recipe=[number,number,number,number];
const voices:Record<Sound,Recipe>={
 brass:[393,.27,.005,1.254],glass:[930,.17,.07,2.7],gold:[576,.44,.03,1.51],steel:[312,.38,.07,2.62],slate:[146,.13,.11,1.64],
 lime:[96,.29,.12,1.88],stone:[74,.26,.12,2.5],wood:[168,.115,.06,2.13],light:[1210,.24,.02,1.52],
 cloth:[83,.33,.06,1.4],tile:[520,.19,.075,2.64],plant:[92,.18,.09,.7],rubber:[94,.16,.05,1.4],
 brick:[118,.22,.11,1.25],restore:[391,.34,.01,1.5],water:[210,.205,.07,1.38],
 bell:[523,.315,.005,1.5],foot:[112,.063,.029,1.52],lift:[63,.7,.061,2.16],swoop:[132,.2,.08,1.72],
 jump:[183,.13,.02,1.32],air:[161,.52,.011,1.12]
};
export function instrument(ground:Ground){
 let orchestra:ReturnType<typeof soundscape>|undefined,master:GainNode;
 const dialogue=streetVoices(ground);
 let values=defaultMix,paused=false;
 let music:ReturnType<typeof sesion>|undefined;
 let radio:ReturnType<typeof carRadio>|undefined;
 let patrol:ReturnType<typeof patrolSiren>|undefined,rotor:ReturnType<typeof patrolSiren>|undefined;
 let lastDrive=0,driving=false,onboard=false;
 function levels(){
  if(!active||muted||paused){patrol?.stop();rotor?.stop()}
  if(!context||!orchestra)return;
  master.gain.setTargetAtTime(active&&!muted?.86*(values.main/100)**1.43:0,context.currentTime,.018);
  dialogue.channel.level(active&&!muted&&!paused&&values.main?(values.voice/100)**1.43:0);
  orchestra.levels(values);
 }
 let context:AudioContext|undefined,bus:GainNode,grain:AudioBuffer;
 let active=false,muted=false;
 let welcome:Promise<AudioBuffer|undefined>|undefined,cheering:AudioBufferSourceNode|undefined;
 let generation=0;
 function stopBalcony(){generation++;cheering?.stop();cheering=undefined}
 function balcony(){
  if(!context||muted||!active||paused)return;
  stopBalcony();
  const ticket=generation,c=context;
  welcome??=fetch('/district/reflejo/plaza.mp3').then(r=>r.arrayBuffer()).then(a=>c.decodeAudioData(a)).catch(()=>{welcome=undefined;return undefined});
  void welcome.then(buffer=>{
   if(!buffer||!active||!context||ticket!==generation||paused||muted)return;
   const source=c.createBufferSource(),gain=c.createGain();
   gain.gain.value=.62;
   source.buffer=buffer;source.connect(gain);gain.connect(bus);
   cheering=source;source.start();
   source.onended=()=>{source.disconnect();gain.disconnect();if(cheering===source)cheering=undefined};
  });
 }
 let last=0;
 let stepCount=0;
 const soles=new Map<string,AudioBuffer>();
 function set(on:boolean){
  if(on&&!context){
   if(!window.AudioContext)return false;
   try{
   context=new AudioContext({latencyHint:'interactive'});
   const limiter=context.createDynamicsCompressor();
   limiter.threshold.value=-14;limiter.knee.value=12;
   limiter.ratio.value=8;limiter.attack.value=.004;limiter.release.value=.13;
   limiter.connect(context.destination);
   master=context.createGain();master.gain.value=0;master.connect(limiter);
   orchestra=soundscape(context,master,ground);
   dialogue.channel.connect(context,master);
   orchestra.duck(paused);
   bus=orchestra.effects;
   grain=context.createBuffer(1,context.sampleRate,context.sampleRate);
   const buffer=grain.getChannelData(0);
   for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()*2-1;
   }catch{
    if(context)void context.close().catch(()=>{});
    context=undefined;orchestra=undefined;
    return false;
   }
  }
  active=on;
  if(context){
   if(on)void context.resume().catch(()=>{});
   levels();
  }
  return active;
 }
 function hit(sound:Sound,pan=0,volume=1,pitch=1){
  if(!active||!context||muted)return;
  const c=context;
  const now=c.currentTime;
  const [hz,length,rough,multiple]=voices[sound];
  if(now-last<.03&&sound==='foot')return;
  last=now;
  const out=c.createStereoPanner();
  out.pan.value=Math.min(1,Math.max(-1,pan));out.connect(bus);
  const melodic=sound==='bell'||sound==='restore';
  const up=melodic||sound==='jump';
  const freq=hz*pitch*(melodic?1:.92+Math.random()*.16);
  const high=sound==='glass'||melodic||sound==='tile';
  function grainVolume(amount:number,t:number,duration:number){
   const g=c.createGain();g.gain.setValueAtTime(.0001,t);
   g.gain.linearRampToValueAtTime(amount*volume+.0001,t+.005);
   g.gain.exponentialRampToValueAtTime(.0001,t+duration);
   g.connect(out);
   return g;
  }
  for(const [ratio,i] of [[1,0],[multiple,1],[melodic?2:2.81,2]]){
   const osc=c.createOscillator();
   osc.type=high?'sine':'triangle';
   const at=now+(melodic?i*.08:i*.01);
   const f=freq*ratio;
   osc.frequency.setValueAtTime(f,at);
   osc.frequency.exponentialRampToValueAtTime(f*(melodic?1:up?1.69:high?.96:.32),at+length);
   const level=sound==='air'?.017:sound==='foot'?.043:high?.086:.141;
   osc.connect(grainVolume(level/(i+1),at,length));osc.start(at);osc.stop(at+length+.02);
  }
  const noise=c.createBufferSource(),filter=c.createBiquadFilter();
  noise.buffer=grain;
  filter.type='bandpass';filter.frequency.value=Math.min(5800,500+freq*4);filter.Q.value=.58;
  noise.connect(filter);filter.connect(grainVolume(rough*1.52,now,length));
  noise.start(now,Math.random()*.18,length);
 }
 return {
  set,hit,balcony,stopBalcony,voices:dialogue,
  rotor(distance?:number){
   if(!active||!context||muted||paused||distance===undefined){rotor?.stop();return}
   (rotor??=patrolSiren(context,bus,true)).update(distance);
  },
  siren(distance?:number){
   if(!active||!context||muted||paused||distance===undefined){patrol?.stop();return}
   (patrol??=patrolSiren(context,bus)).update(distance);
  },
  radio(channel:number){
   if(channel<0||paused||!context||!active||muted){radio?.tune(-1);return}
   (radio??=carRadio(context,bus)).tune(channel);
  },
  dance(level:number){
   if(!context||!active||muted||paused||!level){music?.(0);return}
   return (music??=sesion(context,bus))(level);
  },
  mix(value:Mix){values=value;levels()},
  pause(value:boolean){
   paused=value;
   if(value)dialogue.silence();
   else if(active&&!muted&&context&&context.state!=='running')void context.resume().catch(()=>{});
   orchestra?.duck(value);levels()
  },
  update(at:Point,dir:Point,time:number,wet:number,dusk:number,ride:boolean,flight:number,cabin?:Cabin){
   onboard=!!cabin;
   if(active&&!muted)orchestra?.conversation(dialogue.speaking);
   if(active&&!muted)orchestra?.update(at,dir,time,wet,dusk,ride,flight,cabin);
  },
  road(id:number,p:Point,speed:number,bus:boolean){
   if(active&&!muted&&!paused)orchestra?.road(id,p,speed,bus);
  },
  motor(note?:MotorNote){
   if(!orchestra||!context||!active||muted)return;
   if(!note&&!driving)return;
   if(note&&context.currentTime-lastDrive<.023)return;
   lastDrive=context.currentTime;driving=!!note;orchestra.vehicle(note);
  },
  emit(type:Cue,position?:Point,amount=1,pitch=1,delay=0){
   if(active&&!muted)orchestra?.event(type,position,amount,pitch,delay);
  },
  breakAt(surface:Surface,point:Point,power:number,count:number){
   if(!active||muted||!orchestra)return;
   orchestra.event(fracture(surface),point,.37+power*.22,1.08-power*.22);
   if(power>.56||count>15)orchestra.event('burst',point,.284+power*.47,1.15-power*.198);
   if(count>6)orchestra.event('fracture',point,.16+Math.min(.2,count*.003),1.16,.135);
  },
  get enabled(){return active&&!muted},
  step(floor:Floor,weight:number,side:number,pan:number,distance:number,wet:boolean,blocked=false){
   if(!active||!context||muted||onboard||distance>21)return;
   const c=context;
   // Alternate takes per shoe so a straight run doesn't loop a heel click.
   const take=(stepCount++%5)+(side<0?5:0);
   const id=floor+'-'+take+'-'+(wet?'r':'s');
   let sole=soles.get(id);
   if(!sole){
    const sample=footfall(floor,take,wet);
    sole=c.createBuffer(1,sample.length,soleRate);
    sole.getChannelData(0).set(sample);soles.set(id,sole);
   }
   const at=c.currentTime+distance/340;
   const source=c.createBufferSource(),filter=c.createBiquadFilter(),gain=c.createGain(),stereo=c.createStereoPanner();
   source.buffer=sole;
   source.playbackRate.value=.961+.047*weight+(take%5)*.019;
   source.connect(filter);filter.connect(gain);gain.connect(stereo);stereo.connect(bus);
   const attenuation=distance?.93/(1+distance*.21+distance**2*.017):1;
   gain.gain.value=(.29+weight*.172)*attenuation*(blocked?.35:1);
   filter.type='lowpass';filter.frequency.value=blocked?685:Math.max(1260,10400/(1+distance*.19));filter.Q.value=.49;
   stereo.pan.value=Math.min(1,Math.max(-1,pan));
   source.start(at);
   source.onended=()=>{source.disconnect();filter.disconnect();gain.disconnect();stereo.disconnect()};
  },
  note(index:number,pan:number){const notes=[-12,-10,-8,-5,-3,0,2,4,7];hit('bell',pan,.93,2**(notes[index]/12))},
  hush(hidden:boolean){
   muted=hidden;
   if(hidden)dialogue.silence();
   else if(active&&context&&context.state!=='running')void context.resume().catch(()=>{});
   levels()
  },
  dispose(){rotor?.stop();patrol?.stop();dialogue.channel.dispose();radio?.dispose();stopBalcony();orchestra?.dispose();orchestra=undefined;soles.clear();if(context)void context.close().catch(()=>{});context=undefined}
 };
}
