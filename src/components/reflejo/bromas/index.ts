import {Vector3,type Camera,type Scene} from 'three';
import type { Body,Ground } from '../ground';
import type {RoomClient,Player} from '../network/types';
import type {cruise} from '../vehicles/cruise';
import {distance,reach,isPrank,type Point,type Prank} from './protocol';
import {townHall,pos,hideSpot,wall,flight} from './space';
import {stage} from './stage';
import {retos,type Game} from './retos';

type Voice='grannyGossip'|'chair'|'keysHide'|'keysFound'|'trunk'|'trunkOut'|'wedding'|'married'|'fridge'|'fridgeRecord'|'egg'|'bellPrank';
type Options={
  scene:Scene; ground:Ground; body:Body; camera:Camera;
  driver:Pick<ReturnType<typeof cruise>,'hideKeys'|'prankCar'|'inTrunk'|'driving'|'vehicle'|'boardTrunk'|'exit'>;
  room:()=>RoomClient|null;
  notify:(message:string)=>void;
  talk:(cue:Voice,x?:number,z?:number)=>void;
};
type Score={player:string;best:number};
type Offer={id:number;target:string;seat:number;expires:number};
export type PrankAction=Game|'egg'|'bell'|'fridge'|'keys'|'trunk'|'ask'|'yes'|'no';
export type PrankState={
  message:string; inRoom:boolean; location:string; candidate?:number; incoming?:number; proposed?:number; partner?:number;
  challenge?:Game; best?:Record<Game,number>;
  keys:boolean; trunk:boolean; riding:boolean; foot:boolean; records:Score[]; seconds:number;
};
const who=(seat:number)=>'J'+(seat+1);
const time=(session:RoomClient|null)=>Math.round(session?.serverTime()??Date.now());
const round=(t:number)=>Math.floor(t/120000);
const near=(body:Point,p:Player)=>p.online&&distance(body,p.pose)<6&&townHall(p.pose)===townHall(body);

export function bromas({scene,ground,body,camera,driver,room,notify,talk}:Options){
  const art=stage(scene,ground);
  const local=retos(scene,ground,body,notify,talk);
  const direction=new Vector3();
  const scores=new Map<string,Score>();
  const flying:{id:string;player:string;score:number;due:number;round:number}[]=[];
  const throttle=new Map<string,number>();
  let session=room(),currentRound=round(time(session));
  let proposal:Offer|undefined,request:Offer|undefined,partner:number|undefined,spouse:string|undefined;
  let hidden:{point:Point;car:number;by:string;until:number}|undefined;
  let escape:{start:Point;until:number}|undefined;
  let note='',noteUntil=0,immune=0,trunk=false;
  let keyRequest:{owner:string;car:number;until:number}|undefined;
  const foot=()=>!driver.driving&&body.grounded&&!body.swimming;
  function message(text:string,seconds=4){
    note=text;noteUntil=time(session)+seconds*1000;
    notify(text);
  }
  function cooldown(id:string,now:number,period:number){
    if((throttle.get(id)??0)>now)return true;
    throttle.set(id,now+period);return false;
  }
  function reset(){
    local.cancel();scores.clear();throttle.clear();flying.length=0;art.clear();
    if(hidden)driver.hideKeys();
    request=proposal=partner=spouse=hidden=escape=keyRequest=undefined;
    trunk=false;note='';noteUntil=immune=0;
  }
  function refresh(){
    if(room()!==session){reset();session=room()}
    const now=time(session);
    if(round(now)!==currentRound){currentRound=round(now);scores.clear()}
    if(request&&request.expires<now)request=undefined;
    if(proposal&&proposal.expires<now)proposal=undefined;
    return now;
  }
  function friends(){
    return session?.sample(performance.now()).filter(p=>p.online)??[];
  }
  function candidate(){
    if(!foot()||!townHall(body))return;
    return friends().filter(p=>near(body,p)).sort((a,b)=>distance(body,a.pose)-distance(body,b.pose))[0];
  }
  function marry(a:Point,b:Point){
    art.ceremony({x:(a.x+b.x)/2,y:(a.y+b.y)/2,z:(a.z+b.z)/2});
    talk('married',a.x,a.z);
  }
  function animate(e:Extract<Prank,{end:Point}>,id:string,label:string){
    const spectator=distance(body,e.start)<100;
    if(e.action==='fridge'){
      if(spectator){art.fridge(e);talk('fridge',e.start.x,e.start.z)}
      const metres=Math.round(reach(e.start,e.end)*10)/10;
      flying.push({id,player:label,score:metres,due:e.at+e.duration*1000,round:round(e.at)});
    }else if(spectator&&e.action==='egg'){
      art.egg(e);talk('egg',e.end.x,e.end.z);
    }else if(e.action==='bell'&&spectator){
      art.bell(e.end,e.angle);talk('bellPrank',e.end.x,e.end.z);
      if(id!=='self'&&distance(body,e.end)<22)notify(label+' ha tocado el timbre');
    }
  }
  function receive(from:string,seat:number,e:Prank){
    const now=refresh();
    if(!session||!isPrank(e)||Math.abs(now-e.at)>5500||session.playerId===from)return;
    const people=friends();
    const peer=people.find(p=>p.id===from&&p.seat===seat);
    if(!peer||distance(peer.pose,e.start)>18||cooldown(from+e.action,now,e.action==='egg'?320:650))return;
    if((e.action==='hide'||e.action==='ask')&&distance(peer.pose,body)>7)return;
    if('end' in e){animate(e,from,who(seat));return}
    if(e.target!==session.playerId){
      if(e.action==='yes'&&townHall(e.start)&&distance(body,e.start)<26){
        const other=people.find(p=>p.id===e.target);
        if(other&&near(e.start,other))marry(e.start,other.pose);
      }
      return;
    }
    if(e.action==='hide'){
      const car=driver.vehicle;
      if(hidden||immune>now||!car||car.id!==e.id||distance(car,e.start)>5.2||!driver.hideKeys(e.id))return;
      const point=hideSpot(ground,car,e.id);
      if(!point){driver.hideKeys();return}
      hidden={point,by:from,car:car.id,until:now+20000};immune=now+60000;
      art.reveal(point);
      session.play({kind:'broma',action:'hidden',at:now,start:pos(car),target:from,id:e.id});
      message(who(seat)+' ha escondido tus llaves. Baja y busca el llavero dorado.');
    }else if(e.action==='hidden'){
      if(keyRequest?.owner===from&&keyRequest.car===e.id){
        keyRequest=undefined;talk('keysHide');
        message('¡Llaves escondidas! '+who(seat)+' tiene 20 segundos para encontrarlas.');
      }
    }else if(e.action==='found'){
      notify(who(seat)+' ha recuperado las llaves');
    }else if(e.action==='ask'){
      if(partner!==undefined||request||!foot()||!townHall(body)||!near(body,peer))return;
      // Simultaneous proposals pick the same initiator on both screens.
      if(proposal){
        if(proposal.target!==from||session.playerId<from)return;
        proposal=undefined;
      }
      request={id:e.id,target:from,seat,expires:now+30000};
      talk('wedding');message(who(seat)+' te propone matrimonio. Responde en Cosas de pueblo.');
    }else if(proposal?.target===from&&proposal.id===e.id){
      proposal=undefined;
      if(e.action==='no'){message(who(seat)+' ha dicho que no');return}
      if(!townHall(body)||!near(body,peer)||!foot())return;
      request=undefined;partner=seat;spouse=from;marry(body,e.start);
      message('¡Sí, quiero! · Boda con '+who(seat));
    }
  }
  function act(action:PrankAction){
    const now=refresh();
    if(action==='trunk'&&driver.inTrunk){driver.exit();return}
    if(action==='puppy'||action==='chairs'){
      if(session){notify('Reto disponible en solitario');return}
      if(local.mode){local.cancel();return}
      if(!foot()){notify('Ponte de pie en tierra firme');return}
      const dir=camera.getWorldDirection(direction);
      escape=undefined;
      void local.start(action,Math.atan2(dir.x,dir.z));return;
    }
    if(local.mode)local.cancel();
    if(!foot()&&action!=='no'){notify('Ponte de pie en tierra firme');return}
    if(cooldown('self'+action,now,action==='fridge'?4500:action==='bell'?9000:action==='egg'?750:1400)){
      notify('Espera un momento antes de repetir');return;
    }
    const dir=camera.getWorldDirection(direction);
    if(action==='fridge'||action==='egg'||action==='bell'){
      let event:Prank;
      if(action==='fridge'){
        if(now%120000>=115000){notify('La nueva ronda empieza en unos segundos');throttle.delete('self'+action);return}
        const path=flight(ground,body,dir,1);
        if(!path){notify('Busca espacio delante de ti');return}
        event={kind:'broma',action,...path,at:now};
      }else{
        const hit=wall(ground,body,dir,action==='bell');
        if(!hit){
          throttle.delete('self'+action);
          notify(action==='bell'?'Ponte frente a una fachada a menos de 3 m':'Apunta a una fachada a menos de 26 m');
          return;
        }
        event={kind:'broma',action,...hit,at:now,duration:action==='bell'?0:Math.max(.05,distance(hit.start,hit.end)/21)};
      }
      if(!isPrank(event)){notify('Prueba en una calle más despejada');return}
      if(action==='bell'){
        escape={start:pos(body),until:now+5500};
        message('¡Corre! Aléjate 12 metros en 5,5 segundos');
      }
      animate(event,'self','Tú');session?.play(event);return;
    }
    if(!session){notify('Invita a alguien a tu sala');return}
    if(action==='trunk'){
      if(!driver.boardTrunk())notify('Acércate al coche parado y abierto de un amigo');
      return;
    }
    if(action==='keys'){
      const car=driver.prankCar();
      if(!car){notify('Acércate al coche parado y abierto de un amigo');return}
      if(keyRequest){notify('Espera a que responda el conductor');return}
      keyRequest={owner:car.owner,car:car.id,until:now+5200};
      session.play({kind:'broma',action:'hide',at:now,start:pos(body),target:car.owner,id:car.id});
      notify('Intentando esconder las llaves');return;
    }
    if(action==='ask'){
      const guest=candidate();
      if(!guest||partner!==undefined||proposal||request){notify('Reuníos junto al ayuntamiento');return}
      const id=now%32768;
      proposal={id,target:guest.id,seat:guest.seat,expires:now+30000};
      session.play({kind:'broma',action:'ask',at:now,start:pos(body),id,target:guest.id});
      talk('wedding');message('Propuesta enviada a '+who(guest.seat));return;
    }
    if(!request){notify('La propuesta caducó');return}
    const other=friends().find(p=>p.id===request?.target);
    if(action==='yes'&&(!other||!townHall(body)||!near(body,other))){notify('Volved juntos al ayuntamiento');return}
    session.play({kind:'broma',action,at:now,start:pos(body),id:request.id,target:request.target});
    if(action==='yes'&&other){
      partner=request.seat;spouse=request.target;marry(body,other.pose);message('¡Sí, quiero! · Boda con '+who(partner));
    }else message('Propuesta rechazada');
    request=proposal=undefined;
  }
  function score(now:number){
    for(let i=flying.length-1;i>=0;i--){
      const shot=flying[i];
      if(shot.due>now)continue;
      flying.splice(i,1);
      const old=scores.get(shot.id)?.best??0;
      const best=Math.max(0,...Array.from(scores.values(),v=>v.best));
      if(shot.round!==currentRound)continue;
      if(shot.score>old){
        scores.set(shot.id,{player:shot.player,best:shot.score});
        if(shot.score>best)talk('fridgeRecord');
      }
      const suffix=shot.score>best?' · Récord':'';
      message(shot.player+' · '+shot.score.toFixed(1).replace('.',',')+' m'+suffix);
    }
  }
  function step(dt:number,playing:boolean){
    const now=refresh();art.step(dt);local.step(dt,playing,driver.driving);
    if(keyRequest&&now>keyRequest.until){
      keyRequest=undefined;notify('No has podido esconder las llaves. Prueba más tarde.');
    }
    if(trunk!==driver.inTrunk){
      trunk=driver.inTrunk;
      talk(trunk?'trunk':'trunkOut');
    }
    if(hidden){
      const car=driver.vehicle;
      const found=foot()&&distance(body,hidden.point)<1.76;
      if(found||now>=hidden.until||car&&car.id!==hidden.car||distance(body,hidden.point)>50){
        driver.hideKeys();art.reveal();
        session?.play({kind:'broma',action:'found',at:now,target:hidden.by,start:pos(body),id:hidden.car});
        hidden=undefined;talk('keysFound');message(found?'¡Llaves recuperadas!':'El coche vuelve a estar disponible');
      }
    }
    if(escape){
      const escaped=reach(body,escape.start)>=12;
      if(escaped||now>=escape.until||driver.driving){
        message(escaped&&playing&&!driver.driving&&now<=escape.until?'¡Te has escapado!':'Te han pillado en el portal');
        escape=undefined;
      }
    }
    score(now);
  }
  function panel():PrankState{
    const now=refresh(),location=townHall(body);
    if(spouse&&!friends().some(p=>p.id===spouse)){
      spouse=undefined;partner=undefined;
    }
    const nearby=session&&foot()?driver.prankCar():undefined;
    const records=Array.from(scores.values()).sort((a,b)=>b.best-a.best);
    let status=noteUntil>now?note:'';
    if(request)status=who(request.seat)+' quiere casarse · Cosas de pueblo · '+Math.ceil((request.expires-now)/1000)+' s';
    if(hidden)status=(driver.driving?'Baja y busca las llaves':'Llavero dorado')+' · '+Math.ceil(distance(body,hidden.point))+' m · '+Math.ceil((hidden.until-now)/1000)+' s';
    if(escape)status='¡Corre! · '+Math.max(0,12-Math.floor(reach(body,escape.start)))+' m · '+Math.max(0,(escape.until-now)/1000).toFixed(1)+' s';
    return {message:local.status()||status,challenge:local.mode,best:session?undefined:local.best,inRoom:!!session,foot:foot(),location,candidate:candidate()?.seat,incoming:request?.seat,proposed:proposal?.seat,partner,
      keys:!!nearby,trunk:!!nearby?.trunk,riding:driver.inTrunk,records,seconds:Math.ceil((120000-now%120000)/1000)};
  }
  return {act,receive,panel,step,dispose(){reset();art.dispose()}};
}