// Original 120 BPM club loop. Only schedule the next two sixteenths,
// using the audio clock as the common transport for lights and dancers.
export function sesion(c:AudioContext,out:GainNode){
  const filter=c.createBiquadFilter(),gain=c.createGain();
  filter.type='lowpass';filter.Q.value=.47;filter.connect(gain);gain.connect(out);
  gain.gain.value=0;
  let start=c.currentTime+.04,next=0,audible=false;
  const noise=c.createBuffer(1,Math.ceil(c.sampleRate*.2),c.sampleRate),samples=noise.getChannelData(0);
  let seed=127;
  for(let i=0;i<samples.length;i++){
    seed=Math.imul(seed,16807)>>>0;
    samples[i]=(seed/2147483648-1)*.84;
  }
  function tone(t:number,hz:number,volume:number,duration:number,type:OscillatorType='sine',drop=0){
    const env=c.createGain(),o=c.createOscillator();
    o.type=type;o.frequency.setValueAtTime(hz,t);
    if(drop)o.frequency.exponentialRampToValueAtTime(drop,t+.079);
    env.gain.setValueAtTime(.0001,t);
    env.gain.linearRampToValueAtTime(volume,t+.008);
    env.gain.exponentialRampToValueAtTime(.0001,t+duration);
    o.connect(env);env.connect(filter);o.start(t);o.stop(t+duration+.01);
  }
  function hat(t:number,clap:boolean){
    const o=c.createBufferSource(),hp=c.createBiquadFilter(),env=c.createGain();
    hp.type='highpass';hp.frequency.value=clap?1320:5300;
    o.buffer=noise;o.connect(hp);hp.connect(env);env.connect(filter);
    env.gain.setValueAtTime(clap?.216:.108,t);
    env.gain.exponentialRampToValueAtTime(.0001,t+(clap?.17:.094));
    o.start(t);o.stop(t+.19);
  }
  const pitch=(n:number)=>55*2**(n/12);
  function beat(i:number,t:number){
    const p=i%16,bar=Math.floor(i/16)%8,root=[0,0,-4,-4,-7,-7,-2,-2][bar];
    if(p%4===0)tone(t,168,.85,.39,'sine',48);
    if(p%4===2||p%8===4)hat(t,p%8===4);
    if([2,5,7,10,14].includes(p))tone(t,pitch(root+(p===7?12:0)),.38,.29,'triangle');
    if(p===2||p===8||p===13){
      for(const n of [24,bar<2||bar>=4&&bar<6?27:28,31])tone(t,pitch(root+n),.091,.52,'triangle');
    }
    if(bar>1&&p%2===1&&p!==5)tone(t,pitch(36+[0,7,3,7,12,10,7,3][p>>1]),.086,.38);
  }
  return (level:number)=>{
    const now=c.currentTime;
    if(level<=0){
      if(audible)gain.gain.setTargetAtTime(0,now,.046);
      audible=false;return;
    }
    if(!audible){start=now+.04;next=0;audible=true}
    gain.gain.setTargetAtTime(level*.68,now,.063);
    filter.frequency.setTargetAtTime(316+level*10800,now,.077);
    next=Math.max(next,Math.ceil((now-start)*8));
    while(start+next/8<now+.22){beat(next,start+next/8);next++}
    return Math.max(0,now-start);
  };
}
