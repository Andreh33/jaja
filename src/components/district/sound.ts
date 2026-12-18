import type { Time } from './street';
import { randomSequence } from './street';

// All audio is made locally. The listener stays on the pavement and the traffic crosses the stereo field.
export type SoundCue = 'cat'|'courier'|'photo'|'action'|'navigate'|'enter'|'map';

export class StreetSound {
  private readonly ctx:AudioContext;
  private readonly bus:GainNode;
  private readonly fog:GainNode;
  private readonly traffic:GainNode;
  private readonly trafficPan:StereoPannerNode;
  private readonly engine:OscillatorNode;
  private readonly shuffle=randomSequence(8291);
  private running=false;
  private lastTick=-1;
  private nextBird=5;
  private lastNav=-1;
  private prevAudioTime=0;
  private static readonly scale = [261.63,293.66,329.63,392,440,523.25,587.33,659.26];

  constructor() {
    const ctx=this.ctx=new AudioContext();
    const limiter=ctx.createDynamicsCompressor();
    limiter.threshold.value=-17;
    limiter.knee.value=12;
    limiter.ratio.value=5;
    limiter.attack.value=.012;
    limiter.release.value=.31;
    limiter.connect(ctx.destination);
    this.bus=ctx.createGain();
    this.bus.gain.value=0;
    this.bus.connect(limiter);
    this.fog=ctx.createGain();
    this.fog.gain.value=.18;
    this.fog.connect(this.bus);

    const tape=ctx.createBuffer(1,Math.floor(ctx.sampleRate*3.436),ctx.sampleRate);
    const wave=tape.getChannelData(0);
    for(let i=0;i<wave.length;i++)wave[i]=this.shuffle()*2-1;
    const wind=(level:number,cutoff:number,pan:number,destination:AudioNode)=>{
      const source=ctx.createBufferSource(), gain=ctx.createGain(),filter=ctx.createBiquadFilter(),position=ctx.createStereoPanner();
      source.buffer=tape;
      source.loop=true;
      filter.type='lowpass';filter.frequency.value=cutoff;filter.Q.value=.243;
      gain.gain.value=level;
      position.pan.value=pan;
      source.connect(filter).connect(gain).connect(position).connect(destination);
      source.start(0,this.shuffle()*2);
    };
    wind(.594,490,-.54,this.fog);
    wind(.312,660,.625,this.fog);

    this.traffic=ctx.createGain();
    this.traffic.gain.value=0;
    this.trafficPan=ctx.createStereoPanner();
    this.traffic.connect(this.trafficPan).connect(this.bus);
    wind(.63,1940,0,this.traffic);
    const hum=this.engine=ctx.createOscillator(),lowpass=ctx.createBiquadFilter(), idle=ctx.createGain();
    hum.type='triangle';hum.frequency.value=111;
    lowpass.type='lowpass';lowpass.frequency.value=348;
    idle.gain.value=.165;
    hum.connect(lowpass).connect(idle).connect(this.traffic);
    hum.start();
  }

  private tone(hz:number,end:number,span:number,level:number,pan:number,delay=0,attack=.017,shape:OscillatorType='sine'){
    const ctx=this.ctx;
    const at=ctx.currentTime+delay;
    const oscillator=ctx.createOscillator(),gain=ctx.createGain(),panner=ctx.createStereoPanner();
    panner.pan.value=Math.max(-1,Math.min(1,pan));
    oscillator.type=shape;
    oscillator.frequency.setValueAtTime(hz,at);
    oscillator.frequency.exponentialRampToValueAtTime(end,at+span);
    gain.gain.setValueAtTime(.00001,at);
    gain.gain.linearRampToValueAtTime(level,at+attack);
    gain.gain.exponentialRampToValueAtTime(.00001,at+span);
    oscillator.connect(gain).connect(panner).connect(this.bus);
    oscillator.onended=()=>{oscillator.disconnect();gain.disconnect();panner.disconnect()};
    oscillator.start(at);
    oscillator.stop(at+span+.032);
  }

  async resume(playing:boolean){
    const ctx=this.ctx;
    if(ctx.state==='closed'||playing===this.running)return;
    this.running=playing;
    if(!playing) {
      this.bus.gain.cancelScheduledValues(ctx.currentTime);
      this.bus.gain.value=0;
      if(ctx.state!=='suspended')await ctx.suspend();
      return;
    }
    await ctx.resume();
    if(!this.running||ctx.state!=='running')return;
    this.bus.gain.setTargetAtTime(.45,ctx.currentTime,.061);
  }

  feedback(cue:SoundCue, index=0, pan=0){
    if(!this.running)return;
    const scale=StreetSound.scale, root=scale[index%4];
    switch(cue) {
      case 'navigate': {
        const now=this.ctx.currentTime;
        if(now-this.lastNav<.105)return;
        this.lastNav=now;
        this.tone(root,root*.998,.87,.064,pan);
        this.tone(root*2,root*2,.52,.017,pan,.009);
        break;
      }
      case 'enter':this.tone(root,root,1.12,.071,-.247);this.tone(root*1.5,root*1.5,1.298,.058,.28,.119);break;
      case 'action':
        for(let i=0;i<3;i++) {
          const note=scale[index%4+i*2];
          this.tone(note,note,1.093,.055,pan+.22*(i-1),i*.088);
        }
        break;
      case 'cat':
        this.tone(457,690,.153,.106,pan,0,.098,'triangle');
        this.tone(688,429,.454,.095,pan,.125,.031,'triangle');
        break;
      case 'courier':
        for(const [i,n] of [2,5,7].entries())this.tone(scale[n],scale[n],.932,.072,-.42+.311*i,.121*i);
        break;
      case 'photo':
        this.tone(676,116,.078,.164,0,0,.001,'triangle');
        this.tone(927,118,.071,.113,.121,.089,.001,'triangle');
        break;
      case 'map':
        this.tone(160,545,.779,.056,-.46,0,.311);
        this.tone(409,612,.736,.043,.436,.098,.253);
        break;
    }
  }

  sample(t:number,phase:Time,aerial:number,trafficX:number){
    if(!this.running)return;
    // Control automation at 30 Hz, independent of the screen refresh rate.
    const now=this.ctx.currentTime;
    if(now-this.prevAudioTime<.033)return;
    this.prevAudioTime=now;
    const pan=Math.tanh(trafficX*.119);
    const distance=Math.min(1,15/(trafficX*trafficX+15));
    this.trafficPan.pan.setTargetAtTime(pan,now,.029);
    this.engine.frequency.setTargetAtTime(98-pan*11+Math.sin(t*7.1)*1.57,now,.038);
    this.traffic.gain.setTargetAtTime((distance*.48+Math.sqrt(distance)*.132)*(1-aerial*.705),now,.039);
    this.fog.gain.setTargetAtTime(.148+.083*aerial+.037*Math.sin(t*.483),now,.23);
    const night=phase==='Noche'||phase==='Atardecer';
    const beat=Math.floor(t/2.95);
    if(beat!==this.lastTick){
      this.lastTick=beat;
      const note=StreetSound.scale[[0,4,3,1,2,4,3,5][beat%8]];
      this.tone(note*.5,note*.498,6.53,.036,-.465,0,1.816);
      if(night)this.tone(note,note*1.002,4.994,.019,.584,.414,1.389);
    }
    if(!night&&t>this.nextBird) {
      this.nextBird=t+8+this.shuffle()*15;
      const branch=(this.shuffle()-.5)*1.6;
      for(let i=0;i<3;i++)this.tone(1390+i*151,2317-i*87,.189,.018,branch,i*.183,.061);
    }
  }

  destroy(){
    this.running=false;
    const ctx=this.ctx;
    if(ctx.state!=='closed') {
      this.bus.gain.cancelScheduledValues(ctx.currentTime);
      this.bus.disconnect();
      void ctx.close().catch(()=>{});
    }
  }
}

