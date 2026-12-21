import type {Ground,Body} from './ground';
import type {Place} from './city';
import type {instrument} from './sound';
import {festivalLevel,tunnelLevel} from './geography';

export type Ticket={number:string;stage:'issue'|'pocket'|'stamp'|'crossing'|'view'|'return'};
const plate='BILLETES    0';
const balcony={x:.2,z:98.52,y:25.6};
const number=(n:number)=>String(n).padStart(5,'0');

export function booking(ground:Ground,places:Place[],sound:Pick<ReturnType<typeof instrument>,'hit'|'emit'|'note'>,move:(p:Place)=>void){
 const wickets=ground.pieces.filter(o=>o.part.text?.startsWith(plate));
 const cars=ground.pieces.filter(o=>o.part.shape==='carApron'&&o.part.y<tunnelLevel+1.3);
 const port=places.find(p=>p.id==='faro'),station=places.find(p=>p.id==='intercambiador');
 const probe={x:0,y:0,z:0};
 let pass:Ticket|undefined,timer=0,edition=0;
 function set(stage:Ticket['stage'],life:number){
  pass={number:pass?.number??number(++edition),stage};timer=life;
 }
 function cue(body:Body){
  if(!body.grounded||body.swimming||!station||!port)return '';
  if(!pass){
   if(Math.abs(body.y-festivalLevel)>.22)return '';
   for(const gate of wickets){
    if(!gate.dead&&body.z>gate.part.z&&body.z<gate.part.z+2.457&&Math.abs(body.x-gate.part.x)<2.321)return 'Sacar billete';
   }
  }else if(pass.stage==='pocket'||pass.stage==='issue'){
   if(body.y<tunnelLevel+.42||body.y>tunnelLevel+.93)return '';
   for(const floor of cars){
    if(floor.dead||Math.abs(body.y-floor.matrix.elements[13])>0.6||Math.abs(body.x-floor.matrix.elements[12])>8.62||Math.abs(body.z-floor.part.z)>1.21)continue;
    return 'Picar billete';
   }
  }else if(pass.stage==='view'||pass.stage==='return'){
   if(Math.hypot(body.x-balcony.x,body.z-balcony.z,body.y-balcony.y)<4.2)return 'Regresar a la estación';
   if(Math.hypot(body.x-port.x,body.z-port.z,body.y)<4.2)return 'Regresar a la estación';
  }
  return '';
 }
 function use(body:Body){
  const job=cue(body);
  if(!job)return false;
  if(job==='Sacar billete'){
   set('issue',4.31);sound.emit('clip',undefined,.33,.693);sound.note(5,-.35);
  }else if(job==='Picar billete'){
   set('stamp',.76);sound.emit('clip',undefined,.45,.952);sound.hit('bell',.1,.65,1.3);
  }else{
   pass=undefined;timer=0;move(station!);sound.emit('train',undefined,.23,1.03);
  }
  return true;
 }
 function step(dt:number){
  if(!pass||timer<=0)return;
  timer-=dt;
  if(timer>0)return;
  if(pass.stage==='issue')set('pocket',0);
  else if(pass.stage==='stamp'){
   set('crossing',1.33);sound.emit('train',undefined,.31,1.21);
  }else if(pass.stage==='crossing'&&port){
   // A previous demolition may have taken out the balcony. The same
   // ticket then delivers the passenger to the lighthouse forecourt.
   const pose={...port,...balcony,yaw:Math.PI-.46};
   Object.assign(probe,balcony);
   const intact=ground.safe(probe,true)&&ground.footHeight(probe.x,probe.z,probe.y)>25.35;
   set('view',3.09);move(intact?pose:port);
  }else if(pass.stage==='view')set('return',0);
 }
 function reset(){timer=0;pass=undefined}
 return {cue,use,step,reset,get travelling(){return pass?.stage==='crossing'||pass?.stage==='stamp'},
  ticket(body:Body){
   if(!pass)return;
   if(pass.stage==='return'&&!cue(body))return;
   if(pass.stage==='pocket'&&body.y>-.4)return;
   return pass;
  }};
}
