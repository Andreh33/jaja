import type {Persona} from './sitios';
import type {TownMouth} from '../street-voices';
import {fixation} from '../paseantes/expression';

const {sin,cos,min,max,exp,abs}=Math;
const smooth=(t:number)=>{
 const a=min(1,max(0,t));
 return a*a*(3-2*a);
};
const hold=(t:number,start:number,end:number,fade:number)=>smooth((t-start)/fade)*smooth((end-t)/fade);
export type Gesture={
 head:number;torso:number;eyes:number;wave:number;opening:number;stress:number;
 nod:number;lean:number;reach:number;weight:number;blink:number;
};

// One state per visible actor. The eyes acquire a target first. The neck
// and shoulders follow with different time constants, independent of FPS.
export function gestures(n:Persona){
 const seed=sin(n.x*.19+n.z*2.7),offset=19+seed*12;
 const granny=n.role==='abuela',elder=n.role==='pregunton';
 const vendor=n.role==='pescadera'||n.role==='carnicero';
 const bag=n.role==='viajera';
 const s:Gesture={head:0,torso:0,eyes:0,wave:0,opening:0,stress:0,nod:0,lean:0,reach:0,weight:0,blink:0};
 let arrived=-100,departed=-100,noticed=false,last=-1,reply=-100,listening=false,focus=0;
 let nextBlink=0;
 function step(t:number,angle:number,distance:number,car:boolean,night:boolean,free:boolean,known:boolean,
               mouth?:TownMouth,partner?:number){
  const dt=min(.25,max(0,t-last));
  if(last<0||t-last>2){noticed=false;departed=t-10;nextBlink=t+1.6+.94*seed}
  last=t;
  const radius=granny?14:vendor?4.7:elder?5.4:car?15:4;
  const near=free&&abs(angle)<(noticed?1.99:1.55)&&distance<radius+(noticed?1.7:0);
  if(!near&&noticed){departed=t;noticed=false}
  if(near&&!noticed&&t-departed>2.3){noticed=true;arrived=t+.17+.066*seed}
  const elapsed=t-arrived;
  const speaking=!!mouth?.speaking;
  if(partner!==undefined&&!listening)reply=t+.25+.08*seed;
  listening=partner!==undefined;
  const answer=free?hold(t-reply,0,2.1,.42):0;
  const period=night?13.8+1.91*seed:10.4+1.22*seed;
  const phase=(t+offset)%period;
  const routine=free&&!speaking&&!noticed?hold(phase,1.3,4.2,.77):0;
  const greeting=noticed&&elapsed>0?hold(elapsed,0,known?2:1.57,.48):0;
  const ask=bag?car:!elder&&!vendor&&!granny?car:false;
  const watching=near&&elapsed>0&&(elapsed<3.6||speaking||distance<3.9);
  const target=free?(watching||speaking?angle:(vendor?.43:granny?.72:.51)*seed*routine+.08*sin(.81*t+offset)):angle;
  const turn=target*(1-answer)+(partner??0)*answer;
  focus+=(min(1.05,max(-1.05,turn))-focus)*(1-exp(-dt*27));
  s.head+=(focus-s.head)*(1-exp(-dt*(granny?6:9.1)));
  s.torso+=(s.head*(vendor?.18:.26)-s.torso)*(1-exp(-dt*4.8));
  // Hold a fixation between saccades. Eye travel is smaller while
  // addressing someone directly than when browsing the street.
  const glance=fixation(t,offset)*(noticed?smooth((elapsed-.24)/.28):1);
  s.eyes=min(1,max(-1,(focus-s.head)*2+focus*.26+glance*(watching||speaking?.097:.26)));
  s.wave=greeting*(ask?.97:elder?(known?.83:.44):vendor&&known?.38:0);
  s.opening=speaking?mouth.opening:0;
  s.stress+=(s.opening-s.stress)*(1-exp(-dt*9.6));
  const dip=hold(elapsed,.13,.8,.29);
  const response=t-reply;
  const assent=hold(response,.18,.89,.29)+.5*hold(response,.9,1.52,.25);
  s.nod=-.12*dip*(near?1:0)-.107*answer*assent+.047*s.stress*cos(7.5*t+offset);
  s.lean+=(Number(near&&granny||speaking&&vendor)-s.lean)*(1-exp(-dt*4.1));
  s.reach+=(routine*(vendor?1:elder?.47:granny?.34:0)-s.reach)*(1-exp(-dt*5.2));
  s.weight=free?.023*sin(t*(.67+seed*.12)+offset)+.026*routine*seed-.025*s.wave+.017*s.stress*seed:0;
  if(t>nextBlink+.2)nextBlink=t+2.6+1.1*(1+sin(t*.72+offset));
  s.blink=smooth((t-nextBlink)/.064)*smooth((nextBlink+.2-t)/.12);
  return s;
 }
 return step;
}
