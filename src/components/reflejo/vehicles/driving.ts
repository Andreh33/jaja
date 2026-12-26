import { Vector3,type CubeTexture,type Scene } from 'three';
import type { Body,Ground } from '../ground';
import type { VehiclePose } from '../network/types';
import type { instrument } from '../sound';
import { valleyReady } from '../vega/data';
import type { cruise } from './cruise';
import { racePrize,stakes,trunkCapacity,type account } from './account';
import { motorsport } from './motorsport';
import { ignition } from './pursuit';
import { dispatch,offences } from './dispatch';
import { courseAt,sprint } from './sprint';
import { oficinas } from '../vega/oficinas';
import { airPatrol } from './air-patrol';
import { bail, inspection } from './inspection';
import { checkpoints } from './checkpoints';
import { stations } from './radio';
import { highBeams,rivalAt } from './challenge';
import { nightSprint,driftRun,driftMarkers } from './night-events';
import { nightRoutes,driftZones } from './night-routes';

export type DriveAction='race'|'nitro'|'startEngine'|'radio'|'stow'|'retrieve'|'flash'|'papers'|'bail'|'crawl'|'winch';
export type NightStart={kind:'route'|'drift';index:number;stake:number};
export const driveKeys:Record<string,DriveAction>={Digit1:'crawl',Digit2:'winch',KeyJ:'race',KeyN:'nitro',KeyK:'startEngine',KeyO:'radio',KeyU:'stow',KeyZ:'retrieve'};
type Host={
 custody?:(office:typeof oficinas.policiaMontijo)=>boolean;
 withdraw:(id:number)=>Omit<VehiclePose,'id'>|undefined;
 focus:(x:number,z:number)=>void;
 ambient:()=>Iterable<import('./force-impact').Target>;scene:Scene;ground:Ground;mobile:boolean;body:Body;driver:ReturnType<typeof cruise>;
 wallet:ReturnType<typeof account>;sound:ReturnType<typeof instrument>;notify:(text:string)=>void;probe?:CubeTexture;
};
export function driving({scene,ground,mobile,body,driver,wallet,sound,notify,probe,ambient,withdraw,focus,custody}:Host){
 const police=checkpoints(scene,ground,mobile,probe,ambient);
 const aircraft=airPatrol(scene,ground,mobile);
 const papers=inspection((reason,speed)=>{
  if(reason!=='clear'){wallet.fine();sound.voices?.event('officerFine')}
  sound.hit(reason==='clear'?'bell':'steel',0,.46);
  notify(reason==='clear'?'Documentación en orden · Buen viaje':
   (reason==='speed'?speed+' km/h en zona de 50':reason==='unlicensed'?'Sin carnet':'Control omitido')+' · Multa de 100 €');
 });
 let office='',receipt='';
 const display=motorsport(scene,ground,mobile,probe),ign=ignition();
 const start=new Vector3(),ray=new Vector3();
 const others:VehiclePose[]=[];
 let race:ReturnType<typeof sprint>|undefined;
 const street={
  height:(p:Pick<VehiclePose,'x'|'y'|'z'>)=>ground.footHeight(p.x,p.z,p.y),
  walkable:(p:Pick<VehiclePose,'x'|'y'|'z'>)=>!ground.inWater(p.x,p.z,p.y)&&ground.safe(p,true),
 };
 const reports=offences();
 const guards=dispatch(visible,street,function*(){
  yield* ambient();
  yield* driver.patrolTraffic();
 },speed=>sound.hit('steel',0,Math.min(.78,speed*.038)));
 let drift:ReturnType<typeof driftRun>|undefined;
 const beams=highBeams(),markers=driftMarkers(scene,ground);
 let lampTime=-Infinity,eventName='',stake=0;
 let settle:ReturnType<typeof wallet.enterEvent>;
 let driftId:number|undefined;
 let bulletin=0,nextNews=0;
 let channel=-1,cooldown=0,time=0,arrest=0;
 function visible(a:Pick<VehiclePose,'x'|'y'|'z'>,b:Pick<VehiclePose,'x'|'y'|'z'>){
  start.set(a.x,a.y+1,a.z);ray.set(b.x-a.x,b.y-a.y,b.z-a.z);
  const length=ray.length();
  if(length<.001)return true;
  return ground.ray(start,ray.normalize(),length,'aim',o=>o.part.solid!==false&&!o.part.automobile&&o.part.traffic===undefined&&o.part.carrier===undefined&&!o.part.motion).length>=length-.025;
 }
 function endRace(){
  settle?.(false);settle=undefined;eventName='';stake=0;
  drift=undefined;driftId=undefined;markers.show(undefined);
  race=undefined;driver.setRacing(false);driver.setStalled(ign.stalled);
 }
 function reset(){
  beams.clear();lampTime=-Infinity;
  papers.clear();aircraft.reset();office='';
  police.reset();guards.reset();reports.reset();ign.clear();arrest=0;endRace();sound.radio(-1);sound.siren();sound.rotor?.();
  driver.opponents([]);display.draw([],undefined,body,0,0);
 }
 function launch({kind,index,stake:amount}:NightStart){
  if(guards.wanted||arrest>0)return 'Espera a que termine la persecución.';
  if(race||drift)return 'Ya hay una prueba activa. Pulsa J para abandonarla.';
  const car=driver.vehicle;
  if(!car||!driver.carOnly)return 'Sube a un coche para participar.';
  if(ign.stalled)return 'Enciende el motor con K.';
  if(driver.panel()?.fuel===0)return 'Reposta antes de empezar la carrera.';
  if((car.damage??0)>=1||driver.panel()?.broken)return 'Repara el coche antes de salir.';
  if(!stakes.includes(amount)||amount>wallet.balance)return 'Saldo insuficiente para esa apuesta.';
  const event=kind==='drift'?driftZones[index]:nightRoutes[index];
  if(!event||!Number.isInteger(index))return 'Elige una prueba.';
  beams.clear();
  focus(event.start.x,event.start.z);
  if(!driver.stage(event.start)){
   focus(body.x,body.z);
   return 'Salida ocupada o vehículo en reparación. Vuelve a intentarlo en unos segundos.';
  }
  settle=wallet.enterEvent(amount,kind==='drift');
  if(!settle)return 'No se ha podido reservar la apuesta.';
  eventName=event.name;stake=amount;
  if(kind==='drift'){
   drift=driftRun(driftZones[index]);driftId=car.id;markers.show(driftZones[index]);
   notify('Derrapa en las curvas · Mantente dentro de la zona');
  }else{
   race=nightSprint(nightRoutes[index],car,wallet.wins,ambient);
   driver.setRacing(true);driver.setStalled(true);
   notify('Ruta libre · Cruza los controles en orden');
  }
  sound.hit('bell',0,.55);
 }
 function lamp(){
  if(!driver.carOnly||race||drift||guards.wanted)return;
  if(time-lampTime<.42){lampTime=-Infinity;command('flash')}
  else lampTime=time;
 }
 function result(won:boolean){
  const paid=settle?.(won);
  if(won){
   if(paid===undefined)wallet.win();
   const label=drift?'¡Tanda superada!':wallet.wins===10?'¡Nitro desbloqueado!':'¡Victoria! · '+wallet.wins+' ganadas';
   sound.hit('restore',0,.83);
   notify(label+' · +'+(paid??racePrize).toLocaleString('es-ES')+' €');
  }else notify((drift?'Tanda terminada':'Carrera perdida')+(stake?' · −'+stake+' €':''));
  endRace();
 }
 function command(name:DriveAction){
  if(name==='bail'){
   if(!office||arrest<=0)return;
   if(!wallet.payBail(bail)){notify('Saldo insuficiente. Espera la puesta en libertad.');return}
   office='';arrest=0;notify('Fianza abonada · En libertad');return;
  }
  const car=driver.vehicle;
  if(!car||driver.taking||arrest>0)return;
  if(name==='crawl'||name==='winch'){driver.offroad(name);return}
  if(name==='papers'){papers.show(car,wallet.licensed);return}
  if(name==='radio'){
   channel=channel===stations.length-1?-1:channel+1;
   sound.radio(channel);notify(stations[channel]??'Radio apagada');return;
  }
  if(name==='startEngine'){
   if(ign.start()){
    driver.setStalled(!!race?.atStart);sound.hit('lift',0,.67);notify('Motor en marcha');
   }
   return;
  }
  if(!driver.carOnly)return;
  if(name==='stow'||name==='retrieve'){
   if(driver.speed>.4){notify('Detente para abrir el maletero');return}
   const stored=name==='stow'?wallet.store(car.id,trunkCapacity(driver.model)):wallet.retrieve(car.id);
   notify(stored?(name==='stow'?'Al maletero':'A la mochila')+' · '+stored+' piezas':name==='retrieve'?'Maletero vacío':wallet.bag?'Maletero lleno':'Mochila vacía');
   return;
  }
  if(name==='race'&&(race||drift)){result(false);return}
  if(name==='race'&&guards.wanted){notify('Espera a que termine la persecución.');return}
  if(ign.stalled){notify('Enciende el motor');return}
  if(driver.panel()?.fuel===0){notify('Sin gasóleo · Reposta para continuar');return}
  if((car.damage??0)>=1){notify('Repara el coche antes de continuar');return}
  if(name==='flash'){
   if(race||drift||guards.wanted)return;
   beams.start(car);
   const target=rivalAt(car,ambient());
   if(!target||!visible(car,target)){notify('Acércate a otro coche que circule en tu sentido');return}
   const course=courseAt(car,valleyReady());
   if(!course){notify('Reta al rival desde una avenida recta');return}
   const challenger=withdraw(target.id);
   if(!challenger){notify('Rival no disponible');return}
   race=sprint(course,car,wallet.wins,{...challenger,id:-1});
   eventName='Duelo de ráfagas';
   driver.setRacing(true);driver.setStalled(true);
   sound.hit('bell',0,.6);notify('Reto aceptado · Uno contra uno');return;
  }
  if(name==='nitro'){
   if(wallet.wins<10){notify('Nitro · Gana 10 carreras contra rivales ('+wallet.wins+'/10)');return}
   if(cooldown>0||race?.atStart)return;
   if(driver.triggerNitro()){cooldown=18;sound.hit('air',0,.8);notify('Nitro · 3 s')}
   return;
  }
  if(name==='race'){
   if(driver.speed>.75){notify('Frena en una calle para iniciar la carrera');return}
   const course=courseAt(car,valleyReady());
   if(!course){notify('Busca una avenida y alinea el coche con la calzada');return}
   race=sprint(course,car,wallet.wins);
   driver.setRacing(true);driver.setStalled(true);
   sound.hit('bell',0,.48);notify('Pasa los controles en orden y cruza la meta primero');
  }
 }
 function update(dt:number,playing:boolean,epoch:number,raining=false,dark=false){
  sound.radio(playing&&driver.driving?channel:-1);
  if(playing&&channel>=0&&driver.driving){
   const signal=guards.wanted?4:race||drift?3:raining?2:dark?1:0;
   if(signal!==bulletin&&time>=nextNews){
    bulletin=signal;nextNews=time+17;
    if(signal){
     sound.hit('bell',0,.14,1.42);
     notify(stations[channel]+' · '+['','Encuentro nocturno en Autos RS','Lluvia en la comarca. Modera la velocidad','Motor en directo. Carrera en curso','Aviso de tráfico. Patrullas en la zona'][signal]);
    }
   }
  }
  if(!playing){sound.siren();sound.rotor?.();return}
  time+=dt;cooldown=Math.max(0,cooldown-dt);
  arrest=Math.max(0,arrest-dt);
  if(office&&!arrest){office='';notify('Fin de la detención · En libertad')}
  let car=driver.taking?undefined:driver.vehicle;
  beams.tick(dt,car);
  const duty=driver.duty;
  if(ign.step(dt,car?.id,!!duty||wallet.licensed||(car?.damage??0)>=1)){
   sound.hit('rubber',0,.65);notify('Sin carnet · Motor parado');
  }
  others.length=0;
  if(drift){
   const outcome=car&&car.id===driftId?drift.step(dt,car,driver.panel()?.drift??0):'lost';
   if(outcome)result(outcome==='won');
  }
  if(race){
   const held=race.atStart;
   const outcome=car?race.step(dt,car):'lost';
   if(outcome){
    result(outcome==='won');
   }else{
    if(held&&!race.atStart)sound.hit('bell',0,.85,1.56);
    for(const r of race.rivals)others.push(r.pose);
   }
  }
  const stop=ign.stalled||!!race?.atStart;
  if(car&&driver.stalled!==stop)driver.setStalled(stop);
  if(!driver.taking&&!duty){
   const reason=reports.inspect(car,wallet.licensed,driver,guards.wanted);
   if(reason&&car&&!arrest){
    guards.begin(car,police.patrol(car));
    sound.voices?.event('pursuit');
    notify('Guardia Civil de Tráfico · '+reason);
   }
   const outcome=guards.step(dt,body,car,driver.vehicleLength,driver.vehicleWidth,(amount,patrol)=>{
    driver.damageFromPatrol(amount,patrol);
    if((car?.damage??0)>=1)notify('Motor averiado · La patrulla se ha detenido');
   });
   if(outcome?.type==='caught'){
    ign.clear();endRace();others.length=0;
    const owner=wallet.title(outcome.id);
    receipt=outcome.id===-14992?'Fiesta sin licencia':owner?'Persecución · '+(owner.plate||'N.º '+owner.id)+' · Depósito de Montijo':'Persecución · Coche sin registrar';
    if(outcome.id===-14992)wallet.fine();
    else {driver.impound(outcome.id,outcome.officer);wallet.fine(outcome.id);car=undefined;}
    const distance=(p:typeof oficinas.policiaMontijo)=>Math.hypot(body.x-p.x,body.z-p.z);
    const station=distance(oficinas.policiaMontijo)<distance(oficinas.policiaPuebla)?oficinas.policiaMontijo:oficinas.policiaPuebla;
    office=custody?.(station)?station.name:'';
    arrest=office?20:2.2;
    sound.radio(-1);sound.hit('steel',0,.8);
    sound.voices?.event('arrest');
    notify(outcome.id===-14992?'Fiesta sin licencia · 100 € de multa':'Detención · Vehículo inmovilizado y 100 € de multa');
   }else if(outcome?.type==='lost')notify('Has despistado a la Guardia Civil');
   else if(outcome?.type==='backup'){sound.voices?.event('officerBackup');notify('Llegan refuerzos · '+guards.count+' patrullas')}
  }
  sound.siren(duty==='guardia'||duty==='local'?3:guards.sirenDistance(car??body));
  const idle=!guards.wanted&&!guards.units.length;
  const helicopterDistance=aircraft.update(dt,car??body,guards.wanted,!!guards.nearest(car??body)?.hidden);
  sound.rotor?.(helicopterDistance);
  police.update(epoch,car??body,idle&&!race&&!drift&&!arrest&&!driver.dutyPosition,papers.active);
  const inspecting=papers.active;
  papers.update(dt,police.near(),duty?undefined:car);
  if(!inspecting&&papers.active)sound.voices?.event('officerStop');
  for(const p of others)p.y=ground.surfaceHeight(p.x,p.z,0);
  others.push(...guards.units);
  if(others.length||race||displayed)display.draw(others,race,body,dt,time,guards.officers);
  displayed=others.length>0;
  // The roaming car has its own mesh. Only include its pose in collisions.
  const patrol=car&&idle&&!race?police.patrol(car):undefined;
  if(patrol)others.push(patrol);
  driver.opponents(race?.atStart?guards.units:others,guards.wanted);
 }
 let displayed=false;
 function panel(){
  const car=driver.vehicle;
  const guard=guards.nearest(car??body);
  const patrol=guard?.officer??guard?.patrol;
  return {
   balance:wallet.balance,licensed:wallet.licensed,wins:wallet.wins,bag:wallet.bag,
   eventName,stake,drift:drift?.status(),field:race?race.rivals.length+1:0,
   gate:race?.next?{x:race.next.x,z:race.next.z,final:race.final}:undefined,
   rival:!!(car&&driver.carOnly&&!guard&&!race&&!drift&&rivalAt(car,ambient())),
   capacity:car&&driver.carOnly?trunkCapacity(driver.model):0,cargo:car?wallet.cargo(car.id):0,
   station:stations[channel] as string|undefined,engine:ign.seconds,stopped:ign.stalled,car:driver.carOnly,
   cooldown:Math.ceil(cooldown),race:car?race?.status(car):undefined,arrest,
   allTerrain:driver.allTerrain,office,receipt:arrest?receipt:'',inspection:papers.status(),checkpoint:car&&!driver.duty?police.near():undefined,
   pursuit:guard?{air:aircraft.active,count:guards.count,hidden:guard.hidden,distance:patrol&&guard.deployed?Math.round(Math.hypot(body.x-patrol.x,body.z-patrol.z)):undefined,
    foot:!!guard.officer,returning:guard.returning,arrest:guard.arrest}:undefined,
  };
 }
 return {stealRadar:police.stealRadar,
  noise(){if(!guards.wanted&&!arrest&&!driver.duty&&!driver.driving)guards.begin({id:-14992,x:body.x,y:body.y,z:body.z,yaw:0,steer:0,lights:0,speed:0})},
  get checking(){return papers.active},get detained(){return arrest>0},get wanted(){return guards.wanted},command,lamp,launch,update,panel,reset,dispose(){aircraft.dispose();beams.clear();markers.dispose();police.dispose();display.dispose();sound.radio(-1);sound.siren();sound.rotor?.()}};
}
export type RoadStatus=ReturnType<ReturnType<typeof driving>['panel']>;
