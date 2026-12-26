import {voicePacks,unpackVoices} from './voice-packs';
import {puebloScenes} from './verbena/guion';
import manifest from '../../../public/district/reflejo/voces/index.json';
import {sharedLines,voiceLines, type VoiceCue, type VoiceLine} from './voice-lines';
import type {PreviewTake} from './voice-preview';
import {voiceGain} from './voice-gain';

type Clip = {line:string; voice:string; file:string; subtitle?:string; bytes?:Uint8Array<ArrayBuffer>};
type Choice = {line:VoiceLine; clip:Clip};
const library:Clip[] = manifest.clips;
const byId = new Map(voiceLines.map(line=>[line.id,line]));
const base = '/district/reflejo/voces/';

// One cast per session. A local preview never leaves memory or changes the public cast.
export function voiceBank(random = Math.random) {
  let clips = library;
  let cast = [...new Set(clips.map(c=>c.voice))];
  const heard = new Map<string,Set<string>>();
  const last = new Map<VoiceCue,string>(), take = new Map<string,string>();
  const playedTakes = new Map<string,Set<string>>();
  const speakers = new Map<string,{person:number;voice:string}>();
  const cache = new Map<string,Promise<AudioBuffer|undefined>>();
  let loading = new AbortController();
  const pick = <T>(items:T[])=>items[Math.floor(random()*items.length)];
  // Only public take ids persist, never local audition bytes, nicknames or audio.
  const keyHistory='reflejo.escuchadas.1';
  const recent:string[]=[];
  try{
    if(typeof sessionStorage!=='undefined'){
      const items=JSON.parse(sessionStorage.getItem(keyHistory)??'[]');
      if(Array.isArray(items))for(const id of items.slice(-28)){
        const clip=library.find(c=>c.file===id);if(!clip)continue;
        recent.push(clip.file);playedTakes.set(clip.line+'-'+clip.voice,new Set([clip.file]));
      }
    }
  }catch{ /* blocked storage */ }
  function remember(clip:Clip){
    if(clips!==library||typeof window==='undefined')return;
    recent.push(clip.file);if(recent.length>28)recent.shift();
    try{sessionStorage.setItem(keyHistory,JSON.stringify(recent))}catch{ /* private tabs */ }
  }
  function select(cue:VoiceCue, person:number, exact?:string, other?:string):Choice|undefined {
    let available = clips.filter(clip=>byId.get(clip.line)?.cue===cue && (!exact||clip.line===exact));
    if(!available.length)return;
    // Never start a conversation unless both halves have been recorded.
    let preferredPairs:Clip[]=[];
    if(cue==='question'){
      const answers=clips.filter(c=>byId.get(c.line)?.cue==='answer');
      const pairs=available.filter(c=>answers.some(a=>a.line==='L'+c.line.slice(1)));
      if(!pairs.length)return;
      const duets=pairs.filter(c=>answers.some(a=>a.line==='L'+c.line.slice(1)&&a.voice!==c.voice));
      available=pairs;
      preferredPairs=duets;
    }
    // A named resident has a dedicated script. Keep the same performer for ordinary pedestrians.
    if(!(cue in puebloScenes)&&!['ivan','andres','cristian','luis','question','answer','garage','officerStop','officerFine','officerBackup','station'].includes(cue)&&cast.length){
      const actor=cast[person%cast.length];
      const personal=available.filter(c=>c.voice===actor);
      if(personal.length)available=personal;
    }
    // Cycle through eligible lines before favouring a particular actor or take.
    let cycle:Set<string>|undefined;
    if(!exact){
      const key=cue+":"+[...new Set(available.map(c=>c.voice))].join(",");
      const seen=heard.get(key)??new Set<string>();
      heard.set(key,seen);cycle=seen;
      const fresh=available.filter(c=>!seen.has(c.line));
      if(fresh.length)available=fresh;
      else {
        seen.clear();
        const different=available.filter(c=>c.line!==last.get(cue));
        if(different.length)available=different;
      }
    }
    if(!exact&&clips===library){
      const topics=new Set(recent.slice(-12).map(file=>library.find(c=>c.file===file)?.line));
      const unheard=available.filter(c=>!topics.has(c.line));
      if(unheard.length)available=unheard;
    }
    const duet=available.filter(c=>preferredPairs.includes(c));
    if(duet.length)available=duet;
    const distinct = available.filter(c=>c.voice!==other);
    if(distinct.length)available=distinct;
    // Keep an actor across events for the same pedestrian when their takes exist.
    const preferred = cast.length ? cast[person % cast.length] : undefined;
    const own = available.filter(c=>c.voice===preferred);
    if(own.length)available=own;
    const options = voiceLines.filter(line=>available.some(clip=>clip.line===line.id));
    const line = pick(options.length>1 ? options.filter(l=>l.id!==last.get(cue)) : options);
    last.set(cue,line.id);cycle?.add(line.id);
    let variants = available.filter(c=>c.line===line.id);
    if(sharedLines.has(line.id)){
      const previous=speakers.get(line.id);
      if(previous){
        const same=person===previous.person;
        const choices=clips.filter(c=>c.line===line.id&&(c.voice===previous.voice)===same);
        if(choices.length&&(same||variants.every(c=>c.voice===previous.voice)))variants=choices;
      }
    }
    // Give each friend the same chance, regardless of how many takes they kept.
    const voices=[...new Set(variants.map(c=>c.voice))];
    const voice=voices.length===1?voices[0]:pick(voices);
    const tracks=variants.filter(c=>c.voice===voice);
    const key=line.id+'-'+voice;
    // Each performer gets a complete cycle, including on an exact line request.
    const played=playedTakes.get(key)??new Set<string>();
    let pool=tracks.filter(c=>!played.has(c.file));
    if(!pool.length){
      played.clear();
      pool=tracks.length>1?tracks.filter(c=>c.file!==take.get(key)):tracks;
    }
    const clip=pick(pool);
    played.add(clip.file);
    playedTakes.set(key,played);
    speakers.set(line.id,{person,voice});
    take.set(key,clip.file);
    // A take can be improvised. Keep the booth script and private previews intact.
    const spoken = !clip.bytes && clip.subtitle ? {...line,text:clip.subtitle} : line;
    return {line:spoken,clip};
  }
  // Keep compressed public takes (about 9 MB for this cast). Decoding transfers
  // its input buffer, so always hand Web Audio a copy. Never fetch preview files.
  const encoded = new Map<string,Promise<ArrayBuffer|undefined>>();
  function request(file:string, signal:AbortSignal, low=false) {
    const present=encoded.get(file);
    if(present)return present;
    const job=fetch(base+file,{signal,priority:low?'low':'auto'})
      .then(r=>r.ok?r.arrayBuffer():undefined).catch(()=>undefined);
    encoded.set(file,job);
    void job.then(data=>{if(!data?.byteLength&&encoded.get(file)===job)encoded.delete(file)});
    return job;
  }
  async function preload(onProgress:(fraction:number)=>void, parallel=4) {
    const {signal}=loading;
    if(clips!==library||!library.length){onProgress(1);return}
    const packs=voicePacks(library);
    let next=0,done=0;
    async function worker(){
      while(!signal.aborted&&next<packs.length){
        const {name,files}=packs[next++];
        try{
          const r=await fetch(base+'batches/'+name,{signal,priority:'low'});
          if(!r.ok)throw Error();
          const parts=unpackVoices(await r.arrayBuffer(),files);
          if(signal.aborted)return;
          files.forEach((file,i)=>encoded.set(file,Promise.resolve(parts[i])));
          done+=files.length;
          onProgress(done/library.length);
        }catch{
          // A single missing pack must not disable voice playback.
          for(const file of files){
            if(signal.aborted)return;
            if(/^[a-z0-9_-]+\.mp3$/.test(file))await request(file,signal,true);
            if(!signal.aborted)onProgress(++done/library.length);
          }
        }
      }
    }
    await Promise.all(Array.from({length:parallel},worker));
  }
  function load(ctx:AudioContext, clip:Clip) {
    const existing = cache.get(clip.file);
    if(existing)return existing;
    const {signal} = loading;
    const job = (async()=>{
      try {
        let data:ArrayBuffer;
        if(clip.bytes)data = clip.bytes.slice().buffer;
        else {
          if(!/^[a-z0-9_-]+\.mp3$/.test(clip.file))return;
          const bytes=await request(clip.file,signal);
          if(!bytes||signal.aborted)return;
          data=bytes.slice(0);
        }
        if(signal.aborted)return;
        const buffer=await ctx.decodeAudioData(data);
        if(!signal.aborted && buffer.duration>0 && buffer.duration<=8.15)return buffer;
      } catch { /* Unsupported or unavailable clips stay silent. */ }
    })();
    // Cap the decoded working set, including failed lookups, on long mobile sessions.
    if(cache.size>=12)cache.delete(cache.keys().next().value!);
    cache.set(clip.file,job);
    void job.then(value=>{if(!value&&cache.get(clip.file)===job)cache.delete(clip.file)});
    return job;
  }
  function reset() {
    loading.abort();loading=new AbortController();
    encoded.clear();cache.clear();heard.clear();last.clear();take.clear();playedTakes.clear();speakers.clear();
  }
  return {
    select,load,reset,preload,remember,
    recorded(id:string){return clips.some(clip=>clip.line===id)},
    has(cue:VoiceCue){return clips.some(c=>byId.get(c.line)?.cue===cue)},
    preview(takes:readonly PreviewTake[]) {
      reset();
      clips=takes.length ? [...takes] : library;
      cast=[...new Set(clips.map(c=>c.voice))];
    },
    warm(ctx:AudioContext) {
      // The first cry has less than a second to start. Don't preload the whole script.
      for(const clip of clips.filter(c=>byId.get(c.line)?.cue==='danger').slice(0,4))void load(ctx,clip);
    },
  };
}

export function voiceChannel(bank:ReturnType<typeof voiceBank>){
  let ctx:AudioContext|undefined, bus:GainNode|undefined;
  let volume=0, serial=0;
  let source:AudioBufferSourceNode|undefined;
  let pan:StereoPannerNode|undefined, distance:GainNode|undefined;
  let publishedFile:string|undefined;
  let sample:Float32Array|undefined,rate=0,begin=0;
  let gain=0, balance=0;
  function stop(){
    serial++;
    if(source){source.stop();source.disconnect()}
    distance?.disconnect();pan?.disconnect();
    source=distance=pan=undefined;sample=undefined;
    publishedFile=undefined;
  }
  function position(level:number,stereo:number){
    gain=level;balance=stereo;
    if(ctx && pan && distance){
      distance.gain.setTargetAtTime(voiceGain(publishedFile,gain),ctx.currentTime,.055);
      pan.pan.setTargetAtTime(balance,ctx.currentTime,.055);
    }
  }
  return {
    stop,position,
    articulation(){
      if(!ctx||!source||!sample||!rate)return .91;
      const i=Math.max(0,Math.floor((ctx.currentTime-begin)*rate));
      const end=Math.min(sample.length,i+Math.ceil(rate*.034));
      let energy=0;
      for(let j=i;j<end;j+=5)energy+=sample[j]*sample[j];
      return Math.min(1,Math.sqrt(energy*5/Math.max(1,end-i))*6.8);
    },
    get enabled(){return !!volume && ctx?.state==='running'},
    connect(context:AudioContext, output:AudioNode) {
      ctx=context;bus=ctx.createGain();bus.gain.value=volume;bus.connect(output);
      if(volume)bank.warm(ctx);
    },
    level(value:number) {
      if(!value)stop();
      if(!volume && value && ctx)bank.warm(ctx);
      volume=value;
      if(ctx && bus)bus.gain.setTargetAtTime(volume,ctx.currentTime,.015);
    },
    warm(){if(ctx && volume)bank.warm(ctx)},
    play(choice:Choice, started:(duration:number)=>void) {
      if(!ctx || !volume || !bus)return;
      const token=serial, c=ctx, out=bus, time=performance.now();
      void bank.load(c,choice.clip).then(buffer=>{
        if(!buffer || token!==serial || c.state!=='running' ||
            performance.now()-time>(choice.line.cue==='danger'?300:850))return;
        const player=c.createBufferSource(), level=c.createGain(), stereo=c.createStereoPanner();
        player.buffer=buffer;
        publishedFile=choice.clip.bytes?undefined:choice.clip.file;
        level.gain.value=voiceGain(publishedFile,gain);stereo.pan.value=balance;
        player.connect(level);level.connect(stereo);stereo.connect(out);
        player.onended=()=>{
          player.disconnect();level.disconnect();stereo.disconnect();
          if(source===player){source=distance=pan=undefined;publishedFile=undefined}
        };
        source=player;distance=level;pan=stereo;
        begin=c.currentTime;rate=buffer.sampleRate;
        sample=buffer.getChannelData?.(0);
        player.start();bank.remember(choice.clip);started(buffer.duration);
      }).catch(()=>{ /* The game can keep going if the browser suspends audio. */ });
    },
    dispose(){stop();bus?.disconnect();ctx=bus=undefined;bank.reset()},
  };
}
