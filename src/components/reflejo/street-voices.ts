import {puebloScenes,puebloLines,type TownCue} from './verbena/guion';
import {knownResidents} from './pueblo/memoria';
import {Vector3} from 'three';
import type {Ground} from './ground';
import type {Person} from './paseantes/rig';
import type {VoiceCue} from './voice-lines';
import type {PreviewTake} from './voice-preview';
import {voiceBank,voiceChannel} from './voice-bank';

export type TownMouth={speaking:boolean;opening:number};
type Speaker = {actor?:TownMouth;person?:Person;cue:VoiceCue;end:number;mouth:number};
type Reply = {person:Person;from?:Person;id?:string;other?:string;cue:'escape'|'answer';at:number};
type Signal = 'hello'|'horn'|'drift';
type PlayerEvent = 'fish'|'pursuit'|'arrest'|'garage'|'station'|'officerStop'|'officerFine'|'officerBackup';
const priority:Record<VoiceCue,number>={
  ...Object.fromEntries(Object.keys(puebloScenes).map(k=>[k,2])) as Record<TownCue,number>,
  street:0,rain:0,night:0,question:0,answer:0,
  hello:1,horn:1,drift:1,grab:2,escape:2,danger:3,impact:4,
  dog:0,cat:0,cavy:0,ivan:1,andres:1,cristian:1,luis:1,garage:1,station:0,officerStop:2,officerFine:4,officerBackup:2,
  fish:1,pursuit:2,arrest:4,
};

export function streetVoices(ground:Ground,random=Math.random) {
  const bank=voiceBank(random),channel=voiceChannel(bank);
  const listener=new Vector3(),right=new Vector3(),delta=new Vector3();
  const forward=new Vector3(),origin=new Vector3();
  const range=24,replyRange=31;
  let time=0,live=false,town=false,ambientAt=0,dialogueAt=0,spatialAt=0,nextUrgent=0;
  let speaker:Speaker|undefined,reply:Reply|undefined;
  const pending:PlayerEvent[]=[];
  let people:readonly Person[]=[];
  const cooldown=new Map<Person,number>();
  const signals:Record<Signal,number>={hello:0,horn:0,drift:0};
  let subtitle='',caption='',until=0,quiet=0;
  const last=new Map<TownCue,number>();
  let verseIndex=0,horseJoke=false,lastHorse=-500;
  const heardTopics=new Map<TownCue,number>();
  const casual=(cue:TownCue)=>/^(granny|drunk|gossip|taxiTalk|rumor)/.test(cue);
  try{
    if(typeof sessionStorage!=='undefined')for(const cue of Object.keys(puebloScenes) as TownCue[]){
      if(casual(cue))heardTopics.set(cue,Number(sessionStorage.getItem('reflejo.cue.'+cue))||0);
    }
  }catch{ /* private browsing */ }
  const queue:{actor?:TownMouth;line?:string;cue:TownCue;x?:number;z?:number;expiry:number}[]=[];
  function townLine(cue:TownCue,x?:number,z?:number,line?:string,actor?:TownMouth){
    const now=performance.now();
    if(cue==='call'){silence();queue.length=0;until=0;quiet=now+8000}
    else if(now<quiet&&!cue.startsWith('news'))return;
    if(casual(cue)&&Date.now()-(heardTopics.get(cue)??0)<93000)return;
    if(queue.some(e=>e.cue===cue))return;
    if(queue.length>=3)queue.shift();
    queue.push({cue,x,z,line,actor,expiry:now+8500});
  }
  function speakLocal(){
    const now=performance.now();
    if(!queue.length||now<until||speaker&&priority[speaker.cue]>=2)return;
    const item=queue.shift()!;
    const {cue,x,z}=item;
    if(item.expiry<now)return;
    if(speaker)end();reply=undefined;
    // Never flash a random script line while an improvised take is loading.
    // A suggested line is optional for town encounters. Use another real
    // take of the same situation if the specific line was never recorded.
    const suggested=item.line&&/^(grannyPolice|grannyGossip|family|market|haggle)$/.test(cue);
    const exact=suggested&&!bank.recorded(item.line!)?undefined:item.line;
    const selected=channel.enabled?bank.select(cue,512,exact):undefined;
    if(selected)caption=selected.line.text;
    else {
      const lines=puebloLines.filter(l=>l[1]===cue&&(!item.line||item.line===l[0]));
      if(!lines.length)return;
      const i=((last.get(cue)??Math.floor(random()*lines.length))+1)%lines.length;
      last.set(cue,i);
      caption=lines[i][2];
    }
    if(casual(cue)){
      heardTopics.set(cue,Date.now());
      try{sessionStorage.setItem('reflejo.cue.'+cue,String(Date.now()))}catch{ /* storage disabled */ }
    }
    until=now+Math.max(2600,caption.length*58);
    if(selected&&playChoice(selected,undefined,undefined,item.actor)&&x!==undefined&&z!==undefined){
      delta.set(x-listener.x,0,z-listener.z);
      const d=delta.length();
      channel.position(.9/(1+(d/14)**2),delta.dot(right)/Math.max(1,d));
    }
  }
  const grudges=new WeakMap<Person,number>();
  function end(){
    if(speaker?.actor){speaker.actor.speaking=false;speaker.actor.opening=0}
    if(speaker?.person){
      speaker.person.voicing=0;
      speaker.person.recording=false;
    }
    speaker=undefined;subtitle='';
    channel.stop();
  }
  function silence(){
    if(speaker)end();
    if(waving){waving.wave=0;waving=undefined}
    people=[];
    reply=undefined;pending.length=0;live=false;
  }
  function distance(p:Person) {
    delta.set(p.body.x,p.body.y+1.46*p.scale,p.body.z).sub(listener);
    return delta.length();
  }
  function clear(p:Person,limit:number) {
    const d=distance(p);
    if(!(d<limit))return false;
    if(d<1.6)return true;
    const reach=d-.3;
    return ground.ray(listener,delta.multiplyScalar(1/d),reach,'camera',
      o=>!o.part.automobile && o.part.carrier===undefined).length>=reach-.01;
  }
  function spatial(p:Person) {
    const d=distance(p);
    const reach=speaker?.cue==='question'||speaker?.cue==='answer'?13:8;
    channel.position(.93/(1+(d/reach)**1.68),Math.max(-1,Math.min(1,delta.dot(right)/Math.max(1,d))));
    spatialAt=time+.06;
  }
  function start(person:Person|undefined,cue:VoiceCue,id?:string,other?:string,partner?:Person){
    const choice=bank.select(cue,person?person.id+(town?256:0):512,id,other);
    return choice?playChoice(choice,person,partner):false;
  }
  function playChoice(choice:NonNullable<ReturnType<typeof bank.select>>,person?:Person,partner?:Person,actor?:TownMouth){
    if(!channel.enabled)return false;
    const cue=choice.line.cue;
    end();reply=undefined;
    // Reserve the channel during the short download window. Captions, lip
    // motion and replies wait until the browser has actually started audio.
    const speaking:Speaker={person,cue,actor,end:time+.9,mouth:0};
    speaker=speaking;
    if(person)spatial(person);
    else channel.position(.93,0);
    channel.play(choice,duration=>{
      if(speaker!==speaking)return;
      subtitle=['dog','cat','cavy'].includes(cue)?'['+choice.line.text+']':choice.line.text;
      if(cue in puebloScenes){caption=subtitle;until=performance.now()+Math.max(duration*1000,2600,subtitle.length*58)}
      const length=cue==='danger'?1.1:Math.min(1.8,Math.max(1.75,.65+subtitle.length*.059));
      const dialogue=cue==='question'||cue==='answer';
      if(person)cooldown.set(person,time+(cue===person.resident?24:priority[cue]?6:dialogue?16:23));
      ambientAt=time+duration+8+random()*5;
      dialogueAt=time+duration+(dialogue?5+random()*3:priority[cue]?5:1.75);
      speaking.mouth=time+duration;
      if(person)person.recording=true;
      if(actor)actor.speaking=true;
      speaking.end=time+Math.max(duration+.08,length);
      if(partner)reply={cue:'answer',at:time+duration+.17,person:partner,from:person,id:'L'+choice.line.id.slice(1),other:choice.clip.voice};
    });
    return true;
  }
  function react(person:Person,cue:'danger'|'impact'|'grab'|'escape'){
    if(cue==='impact'||cue==='grab')grudges.set(person,time+85);
    if(!live||!clear(person,cue==='danger'?29:23))return;
    if(cue==='escape'){
      // A real collision supersedes a successful-dodge reaction.
      if(bank.has(cue)&&(!speaker||speaker.person===person&&speaker.cue==='danger'))
        reply={cue,person,at:time+1.35};
      return;
    }
    if(cue==='impact'&&reply?.person===person&&reply.cue==='escape')reply=undefined;
    const follow=cue==='impact' && speaker?.cue==='danger' && speaker.person===person;
    if(!follow && (time<nextUrgent || (speaker && priority[speaker.cue]>=priority[cue])))return;
    if(start(person,cue))nextUrgent=time+1.6;
  }
  function neighbour(max:number,casual=false) {
    let candidate:Person|undefined;
    for(const person of people){
      if(person.stunned||person.body.swimming||
          (casual && (cooldown.get(person)??0)>time))continue;
      const d=distance(person);
      if(d<max && clear(person,max)){candidate=person;max=d}
    }
    return candidate;
  }
  // A greeting is a single physical response, even if a recording is missing.
  const friends=knownResidents();
  let waving:Person|undefined,waveAt=0;
  function acknowledge(person:Person){
    if(waving)waving.wave=0;
    waving=person;waveAt=time;
  }
  function greet(){
    const person=waving;
    if(!person)return;
    const t=time-waveAt;
    if(t<0||t>1.68||person.stunned||person.hostile||!people.includes(person)){
      person.wave=0;waving=undefined;return;
    }
    const a=Math.max(0,Math.min(1,(t-.15)/.36,(1.68-t)/.52));
    person.wave=a*a*(3-2*a);
  }
  function signal(cue:Signal){
    if((!live&&cue!=='hello')||time<signals[cue]||cue!=='hello'&&speaker&&priority[speaker.cue]>=1)return;
    signals[cue]=time+.5;
    const person=neighbour(cue==='hello'?7:14);
    if(!person)return;
    signals[cue]=time+(cue==='drift'?14:4);
    const role=person.resident;
    if(cue==='hello'&&(grudges.get(person)??0)>time){
      if(live&&!speaker&&bank.has('escape'))start(person,'escape');
      return;
    }
    if(cue==='hello'&&!person.hostile){
      if(role)friends.add(role);
      acknowledge(person);
    }
    if(live&&(!speaker||priority[speaker.cue]<1))start(person,cue==='hello'&&role&&bank.has(role)?role:cue);
    return person;
  }
  function event(cue:PlayerEvent){
    if(!live||!channel.enabled||speaker?.cue===cue)return;
    const officer=cue==='pursuit'?'officerStop':cue==='arrest'?'officerFine':undefined;
    const lines:PlayerEvent[]=officer?[officer,cue]:[cue];
    if(pending.length&&priority[cue]<priority[pending[0]])return;
    if(cue==='arrest'||lines.some(line=>bank.has(line))){
      pending.length=0;
      for(const line of lines)if(bank.has(line)&&speaker?.cue!==line)pending.push(line);
    }
    if(!speaker&&!reply&&pending.length)start(undefined,pending.shift()!);
  }
  function canTalk(p:Person){
    return !p.stunned&&!p.body.swimming&&p.body.grounded&&p.speed<2.2;
  }
  function withinEarshot(a:Person,b:Person,limit:number){
    const p=a.body,q=b.body;
    if(Math.abs(p.y-q.y)>1.24)return false;
    origin.set(p.x,p.y+1.46*a.scale,p.z);
    delta.set(q.x,q.y+1.46*b.scale,q.z).sub(origin);
    const d=delta.length();
    return d<limit&&(d<.4||ground.ray(origin,delta.multiplyScalar(1/d),d-.23,'camera',
      o=>o.part.solid!==false&&o.part.carrier===undefined).length>=d-.24);
  }
  // A passer-by at the player's elbow must not hide a conversation across
  // the square. Score nearby pairs first and ray-test only viable matches.
  function conversation(){
    dialogueAt=time+.55;
    if(!bank.has('question')||!bank.has('answer'))return false;
    const near=people.filter(p=>canTalk(p)&&(cooldown.get(p)??0)<=time&&distance(p)<range);
    let best=Infinity,first:Person|undefined,second:Person|undefined;
    for(let i=0;i<near.length;i++){
      const a=near[i],p=a.body,da=distance(a);
      const ahead=delta.dot(forward)/Math.max(1,da);
      for(let j=i+1;j<near.length;j++){
        const b=near[j],q=b.body;
        const gap=Math.hypot(p.x-q.x,p.z-q.z);
        if(gap>5.6||gap<.62)continue;
        const db=distance(b);
        const inView=Math.min(ahead,delta.dot(forward)/Math.max(1,db));
        const standing=a.speed<.18&&b.speed<.18;
        const score=Math.max(da,db)+gap*2.1+Math.max(0,.62-inView)*9-
          (standing?4:0)-(gap<2.3&&(a.talk>0||b.talk>0)?5:0);
        if(score>=best||!clear(a,range)||!clear(b,range)||!withinEarshot(a,b,5.8))continue;
        best=score;
        first=a.talk>b.talk||a.talk===b.talk&&da<=db?a:b;
        second=first===a?b:a;
      }
    }
    if(!first||!second)return false;
    if(horseJoke&&time-lastHorse>240&&bank.recorded('K05')&&bank.recorded('L05')){
      if(start(first,'question','K05',undefined,second)){lastHorse=time;return true}
    }
    return start(first,'question',undefined,undefined,second);
  }
  function chatter(rain:boolean,dark:boolean){
    ambientAt=time+1;
    const person=neighbour(11,true);
    if(!person)return;
    const special=rain&&bank.has('rain')?'rain':dark&&bank.has('night')?'night':undefined;
    const general=bank.has('street');
    if(special&&(!general||random()<.53))start(person,special);
    else if(general)start(person,'street');
  }
  function update(now:number,roster:readonly Person[],eye:Vector3,direction:Vector3,
                  inTown:boolean,rain:boolean,dark:boolean,slow:boolean){
    if(!channel.enabled){
      if(live)silence();
      time=now;people=roster;listener.copy(eye);
      greet();speakLocal();return;
    }
    if(!live || town!==inTown || listener.distanceToSquared(eye)>35**2){
      if(town!==inTown||listener.distanceToSquared(eye)>35**2)cooldown.clear();
      silence();dialogueAt=now+.8;ambientAt=now+2.5;town=inTown;
    }
    live=true;time=now;people=roster;
    greet();
    listener.copy(eye);right.set(-direction.z,0,direction.x).normalize();
    forward.set(direction.x,0,direction.z).normalize();
    if(speaker){
      const p=speaker.person;
      if(p&&(!roster.includes(p)||distance(p)>32)){end();reply=undefined}
      else if(time>=speaker.end)end();
      else if(speaker.actor?.speaking){
        const actor=speaker.actor;
        actor.speaking=time<speaker.mouth;
        actor.opening=actor.speaking?Math.max(0,Math.min(1,(channel.articulation()-.028)*1.13)):0;
      }
      else if(p){
        p.voicing=time<speaker.mouth ? channel.articulation() : 0;
        if(time>=spatialAt)spatial(p);
      }
    }
    speakLocal();
    if(speaker||performance.now()<quiet||performance.now()<until)return;
    if(reply){
      if(time<reply.at)return;
      const item=reply;reply=undefined;
      const p=item.person;
      if(!roster.includes(p))return;
      if(item.cue==='answer'){
        const a=item.from;
        if(!a||!roster.includes(a)||!canTalk(a)||!canTalk(p)||!clear(p,replyRange)||
           !withinEarshot(a,p,11))return;
      }else if(!clear(p,20))return;
      start(p,item.cue,item.id,item.other);
    }else if(pending.length){
      start(undefined,pending.shift()!);
    }else if(slow){
      if(time>=ambientAt){
        const friend=people.find(p=>p.resident&&(grudges.get(p)??0)<=time&&canTalk(p)&&(cooldown.get(p)??0)<=time&&distance(p)<8&&bank.has(p.resident)&&clear(p,8));
        if(friend?.resident&&start(friend,friend.resident)){
          if(friends.has(friend.resident)&&!friend.hostile)acknowledge(friend);
          return;
        }
      }
      if(time>=dialogueAt&&conversation())return;
      if(time>=ambientAt)chatter(rain,dark);
    }
  }
  return {
    verse(){
      const available=puebloLines.filter(([id,cue])=>cue==='karaoke'&&bank.recorded(id));
      const list=available.length?available:puebloLines.filter(([,cue])=>cue==='karaoke');
      return list[verseIndex++%list.length][0];
    },
    townLine,update,signal,event,react,silence,channel,preload:bank.preload,
    horses(near:boolean){horseJoke=near},
    get speaking(){return !!speaker&&time<speaker.mouth},
    pet(cue:'dog'|'cat'|'cavy',x:number,z:number){
      if(!live||speaker||pending.length||reply||!bank.has(cue))return;
      delta.set(x-listener.x,0,z-listener.z);
      const d=delta.length();
      if(d<9&&start(undefined,cue))channel.position(.61/(1+(d/4)**2),delta.dot(right)/Math.max(1,d));
    },
    preview(takes:readonly PreviewTake[]){silence();bank.preview(takes);channel.warm()},
    get subtitle(){return (channel.enabled&&subtitle)||(performance.now()<until?caption:'')},
  };
}
