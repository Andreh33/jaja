export const stations=['Radio Montijo','Radio Le','Los 40 secundarios','Piss FM','Ondauno','Cadena 99','Chope'] as const;
// Optional same-origin programmes. Until recordings arrive each dial position
// plays an original instrumental loop, never an external broadcast.
const programmes:Partial<Record<typeof stations[number],string>>={};

export function carRadio(ctx:AudioContext,destination:AudioNode){
 let index=-1,source:AudioBufferSourceNode|undefined,generation=0;
 const gain=ctx.createGain();gain.gain.value=.105;gain.connect(destination);
 function track(i:number){
  const tempo=[98,111,125,133,91,117,84][i],beat=60/tempo;
  const rate=16000,n=Math.round(beat*16*rate);
  const buffer=ctx.createBuffer(1,n,rate),out=buffer.getChannelData(0);
  const scale=[0,3,5,7,10,12,15,17];
  for(let k=0;k<32;k++){
   const start=Math.floor(k*n/32),end=Math.floor((k+1)*n/32);
   const chord=[0,5,3,7][Math.floor(k/8)];
   const root=55*2**((i+chord)/12),tone=root*4*2**(scale[(k*3+i*5+Math.floor(k/4))%8]/12);
   for(let j=start;j<end;j++){
    const t=(j-start)/rate,u=(j-start)/(end-start),env=Math.min(1,t*120)*Math.min(1,(1-u)*10);
    const bass=Math.sin(6.283*root*t)*Math.exp(-t*6);
    const pluck=(Math.sin(6.283*tone*t)+.21*Math.sin(12.566*tone*t))*Math.exp(-t*(8+i));
    const kick=k%2?0:Math.sin(6.283*(53*t+3.1*(1-Math.exp(-45*t))))*Math.exp(-t*17);
    const hat=Math.sin(j*2.479)*Math.sin(j*.778)*Math.exp(-t*69);
    out[j]=env*(.39*bass+.28*pluck+.39*kick+.18*hat);
   }
  }
  return buffer;
 }
 function tune(next:number){
  if(index===next)return;
  index=next;const token=++generation;
  source?.stop();source?.disconnect();source=undefined;
  if(next<0||!stations[next])return;
  function play(buffer:AudioBuffer){
   if(token!==generation)return;
   source=ctx.createBufferSource();source.buffer=buffer;source.loop=true;source.connect(gain);source.start();
  }
  const url=programmes[stations[next]];
  if(!url){play(track(next));return}
  void fetch(url).then(r=>r.arrayBuffer()).then(b=>ctx.decodeAudioData(b)).then(play)
   .catch(()=>{if(token===generation)play(track(next))});
 }
 return {tune,dispose(){tune(-1);gain.disconnect()}};
}
