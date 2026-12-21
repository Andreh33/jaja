import {clamp} from './ground';

type Command={at:number;key:string;value:number;side:number};
const keyCodes=new Set(['KeyW','KeyS','KeyA','KeyD','ArrowLeft','ArrowRight','ArrowDown','ArrowUp','ShiftLeft','ShiftRight','Space']);
const initial=()=>({forward:0,side:0,analogue:0,pan:0,tilt:0,waitingYaw:0,waitingPitch:0,sprint:false,up:false});

// Buffer transitions rather than polling the current keyboard state. The
// fixed-step integrator sees each key at the instant a physics sample covers.
export function controlsClock(){
 const state=initial();
 const down=new Set<string>();
 const held=new Set<string>();
 const events:Command[]=[];
 let forward=0,side=0,cursor=0;
 let last=-Infinity,simulated=-Infinity;
 function queue(key:string,value:number,side:number,at:number){
  const time=Math.max(last,at);
  const old=events.at(-1);
  // Lossless for keys. Multiple thumb reports within a millisecond can be
  // collapsed before the next 120 Hz sample, keeping the final lift event.
  if(key==='stick'&&old?.key===key&&old.at>time-1){
   old.at=time;old.value=value;old.side=side;
  }else events.push({at:time,key,value,side});
  last=time;
 }
 function key(code:string,pressed:boolean,time:number){
  if(!keyCodes.has(code)||held.has(code)===pressed)return;
  if(pressed)held.add(code);else held.delete(code);
  queue(code,Number(pressed),0,time);
 }
 function thumb(up:number,right:number,time:number){
  queue('stick',clamp(up,-1,1),clamp(right,-1,1),time);
 }
 // Look changes are rendered immediately. The movement integrator removes
 // the portion of a mouse or touch turn that has not happened at its sample.
 function turn(yaw:number,pitch:number,time:number){
  if(!yaw&&!pitch)return;
  state.waitingYaw+=yaw;
  state.waitingPitch+=pitch;
  queue('turn',yaw,pitch,time);
 }
 function button(code:string){return Number(down.has(code))}
 function read(at:number){
  if(!events.length)return state;
  const time=Math.max(at,simulated);
  simulated=time;
  let changed=false;
  while(cursor<events.length&&events[cursor].at<=time){
   const event=events[cursor++];
   changed=true;
   if(event.key==='stick'){forward=event.value;side=event.side}
   else if(event.key==='turn'){
    state.waitingYaw-=event.value;
    state.waitingPitch-=event.side;
   }
   else if(event.value)down.add(event.key);
   else down.delete(event.key);
  }
  if(cursor===events.length){cursor=0;events.length=0;state.waitingYaw=state.waitingPitch=0}
  if(!changed)return state;
  const walk=button('KeyW')-button('KeyS'),strafe=button('KeyD')-button('KeyA');
  state.forward=walk+forward;
  state.side=strafe+side;
  state.analogue=walk||strafe?0:Math.hypot(forward,side);
  state.pan=button('ArrowLeft')-button('ArrowRight');
  state.tilt=button('ArrowUp')-button('ArrowDown');
  state.sprint=down.has('ShiftLeft')||down.has('ShiftRight');
  state.up=down.has('Space');
  return state;
 }
 function reset(){
  forward=side=cursor=events.length=0;
  down.clear();held.clear();
  last=simulated=-Infinity;
  Object.assign(state,initial());
 }
 return {key,thumb,turn,read,reset};
}