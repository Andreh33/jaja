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
export function instrument(){
 let context:AudioContext|undefined,bus:GainNode,grain:AudioBuffer;
 let active=false,muted=false;
 let last=0;
 let stepCount=0;
 const soles=new Map<string,AudioBuffer>();
 function set(on:boolean){
  if(on&&!context){
   if(!window.AudioContext)return false;
   context=new AudioContext();
   const limiter=context.createDynamicsCompressor();
   limiter.connect(context.destination);
   bus=context.createGain();bus.connect(limiter);
   grain=context.createBuffer(1,context.sampleRate,context.sampleRate);
   const buffer=grain.getChannelData(0);
   for(let i=0;i<buffer.length;i++)buffer[i]=Math.random()*2-1;
  }
  active=on;
  if(context){
   if(on)void context.resume().catch(()=>{});
   bus.gain.setTargetAtTime(on&&!muted?.54:0,context.currentTime,.018);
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
  set,hit,
  get enabled(){return active&&!muted},
  step(floor:Floor,weight:number,side:number,pan:number,distance:number,wet:boolean,blocked=false){
   if(!active||!context||muted||distance>21)return;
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
  hush(hidden:boolean){muted=hidden;if(context)bus.gain.setTargetAtTime(active&&!hidden?.54:0,context.currentTime,.02)},
  dispose(){soles.clear();if(context)void context.close().catch(()=>{});context=undefined}
 };
}
