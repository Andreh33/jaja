import {Vector3} from 'three';
import type {Ground} from './ground';
import type {Person} from './paseantes/rig';
import type {VoiceCue} from './voice-lines';
import type {PreviewTake} from './voice-preview';
import {voiceBank,voiceChannel} from './voice-bank';

type Speaker = {person:Person;cue:VoiceCue;end:number;mouth:number};
type Reply = {person:Person;id?:string;other?:string;cue:'escape'|'answer';at:number};
type Signal = 'hello'|'horn'|'drift';
const priority:Record<VoiceCue,number>={
  street:0,rain:0,night:0,question:0,answer:0,
  hello:1,horn:1,drift:1,grab:2,escape:2,danger:3,impact:4,
};

export function streetVoices(ground:Ground,random=Math.random) {
  const bank=voiceBank(random),channel=voiceChannel(bank);
  const listener=new Vector3(),right=new Vector3(),delta=new Vector3();
  let time=0,live=false,town=false,ambientAt=0,spatialAt=0,nextUrgent=0;
  let speaker:Speaker|undefined,reply:Reply|undefined;
  let people:readonly Person[]=[];
  const cooldown=new Map<Person,number>();
  const signals:Record<Signal,number>={hello:0,horn:0,drift:0};
  let subtitle='';
  function end(){
    if(speaker)speaker.person.voicing=0;
    speaker=undefined;subtitle='';
    channel.stop();
  }
  function silence(){
    if(speaker)end();
    reply=undefined;live=false;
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
    channel.position(.93/(1+(d/8)**1.68),Math.max(-1,Math.min(1,delta.dot(right)/Math.max(1,d))));
    spatialAt=time+.06;
  }
  function start(person:Person,cue:VoiceCue,id?:string,other?:string,partner?:Person){
    const choice=bank.select(cue,person.id+(town?256:0),id,other);
    if(!choice||!channel.enabled)return false;
    end();reply=undefined;
    // Reserve the channel during the short download window. Captions, lip
    // motion and replies wait until the browser has actually started audio.
    const speaking:Speaker={person,cue,end:time+.9,mouth:0};
    speaker=speaking;
    spatial(person);
    channel.play(choice,duration=>{
      if(speaker!==speaking)return;
      subtitle=choice.line.text;
      const length=cue==='danger'?1.1:Math.min(1.8,Math.max(1.75,.65+subtitle.length*.059));
      cooldown.set(person,time+(priority[cue]?6:32));
      ambientAt=time+12+random()*11;
      speaking.mouth=time+duration;
      speaking.end=time+Math.max(duration+.08,length);
      if(partner)reply={cue:'answer',at:time+.4,person:partner,id:'L'+choice.line.id.slice(1),other:choice.clip.voice};
    });
    return true;
  }
  function react(person:Person,cue:'danger'|'impact'|'grab'|'escape'){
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
  function neighbour(max:number,aside?:Person,casual=false) {
    let candidate:Person|undefined;
    for(const person of people){
      if(person===aside||person.stunned||person.body.swimming||
          (casual && (cooldown.get(person)??0)>time))continue;
      if(aside && Math.hypot(person.body.x-aside.body.x,person.body.z-aside.body.z)>4.4)continue;
      const d=distance(person);
      if(d<max && clear(person,max)){candidate=person;max=d}
    }
    return candidate;
  }
  function signal(cue:Signal){
    if(!live||time<signals[cue]||(speaker && priority[speaker.cue]>=1)||!bank.has(cue))return;
    signals[cue]=time+.5;
    const person=neighbour(cue==='hello'?7:14);
    if(!person)return;
    signals[cue]=time+(cue==='drift'?14:4);
    start(person,cue);
  }
  function chatter(rain:boolean,dark:boolean){
    ambientAt=time+1;
    const person=neighbour(8,undefined,true);
    if(!person)return;
    const partner=neighbour(8,person,true);
    const special=rain&&bank.has('rain')?'rain':dark&&bank.has('night')?'night':undefined;
    const general=bank.has('street');
    if(partner && bank.has('question') && ((!general&&!special)||random()<.38) &&
       start(person,'question',undefined,undefined,partner))return;
    if(special&&(!general||random()<.53))start(person,special);
    else if(general)start(person,'street');
  }
  function update(now:number,roster:readonly Person[],eye:Vector3,direction:Vector3,
                  inTown:boolean,rain:boolean,dark:boolean,slow:boolean){
    if(!channel.enabled){if(live)silence();return}
    if(!live || town!==inTown || listener.distanceToSquared(eye)>35**2){
      silence();ambientAt=now+3;town=inTown;
    }
    live=true;time=now;people=roster;
    listener.copy(eye);right.set(-direction.z,0,direction.x).normalize();
    if(speaker){
      const p=speaker.person;
      if(!roster.includes(p)||distance(p)>32){end();reply=undefined}
      else if(time>=speaker.end)end();
      else {
        p.voicing=time<speaker.mouth ? .91 : 0;
        if(time>=spatialAt)spatial(p);
      }
    }
    if(speaker)return;
    if(reply){
      if(time<reply.at)return;
      const item=reply;reply=undefined;
      const p=item.person;
      if(roster.includes(p)&&clear(p,item.cue==='answer'?10:20)&&
        (item.cue==='escape'||!p.stunned))start(p,item.cue,item.id,item.other);
    }else if(slow && time>=ambientAt)chatter(rain,dark);
  }
  return {
    update,signal,react,silence,channel,
    preview(takes:readonly PreviewTake[]){silence();bank.preview(takes);channel.warm()},
    get subtitle(){return channel.enabled?subtitle:''},
  };
}
