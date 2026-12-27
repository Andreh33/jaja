import type { Scene } from 'three';
import type { Ground, Body } from '../ground';
import type { Player, Pose, RoomClient, Engine } from '../controls';
import type { account } from '../vehicles/account';
import type { homes } from '../casa/world';
import { initial, petName } from '../casa/plan';
import { plots, center, at, distance, arena, address, vegetable, fruit, orea, hardware, panels, type Point } from './land';
import { breeds, stage, type FarmCommand, type Horse } from './state';
import {poolGate,poolSite,campGate,campSite} from './land';
import {vegetablesInfo,isVegetable,type Vegetable} from './produce';
import {tractorAction,parkTractor,tractorDrive,tractorPilot,implement} from './tractor';
import {municipalVisit,publicSpot} from './public-baths';
import { type PublicHorse, type Estate, type FarmEvent, type Request, permissions } from './protocol';
import { type MountPosition, horseSpace, sideSpace, reins, mountAction } from './motion';
import { landscape, type PlayerModel, type Sound } from './visual';
import type { HorseLook, HorsePose } from './horse';
import { locate, routine, approach } from './locations';
import type { FarmApi, FarmSnapshot, Tab } from './types';

type Options = {
  scene:Scene;ground:Ground;body:Body;mobile:boolean;
  wallet:ReturnType<typeof account>;villas:ReturnType<typeof homes>;
  room:()=>RoomClient|null;players:()=>Player[];
  sound:Sound;dusk?:{value:number};rain:()=>boolean;notify:(msg:string)=>void;
  available:()=>boolean;panel:()=>boolean;mounted:(yaw:number)=>void;
  visit:FarmApi['visit'];serviceCar:Engine['serviceCar'];
};
type Ride = {
  owner:string;look:HorseLook;control:ReturnType<typeof reins>;side:number;
  age:number;mud:boolean;bob:number;exit?:MountPosition;
};
type Guest = {state:Estate;seat:number;time:number};
const selfOwner='self',trial='trial';
const machine='tractor';
const starter=initial();
const zero:Estate['stages']=['ready','bare','bare','bare'];
const riderName=(p:Player)=>p.nickname?.trim()||'J'+(p.seat+1);
const idle=(h:MountPosition):HorsePose=>({...h,graze:0,speed:0,turn:0,mounted:false});
const stopped={vx:0,vy:0,vz:0,grounded:true,swimming:false};
const hitchPoint=(h:MountPosition)=>({x:h.x,y:h.y,z:h.z,yaw:h.yaw});
const wait='Termina primero la actividad y acércate a pie';

export function createFarm(opt:Options) {
  const {scene,body,ground,mobile,wallet,villas,room,players,sound,notify}=opt;
  const land=landscape(scene,ground,body,mobile,sound,opt.dusk);
  const baths=municipalVisit(scene,ground,body,opt.dusk,notify);
  let farm=wallet.farm,ride:Ride|undefined;
  let seeds:Vegetable='carrot';
  let autoHarvest=false,checkedBeds=0;
  let now=0,epoch=Date.now(),nextSend=0,nextRain=0,nextCue=0,guests=0;
  let note='',noteUntil=0,requested:{id:string;breed:number;until:number}|undefined;
  const grants=new Map<string,number>(),visitors=new Map<string,Guest>();
  const loans=new Map<number,{id:string;seat:number;started:number;seen:boolean}>();
  const hitches=new Map<number,MountPosition>(),called=new Map<number,HorsePose>();
  let personal:PublicHorse[]=[];
  const own=()=>room()?villas.own():0;
  const location=()=>locate(body,own());
  const home=()=>center(farm?.plot??0,own());
  const local=(breed:number)=>farm?.horses.find(h=>h.breed===breed);
  const label=(message:string)=>{note=message;noteUntil=now+5300;};
  const permission=(id:string)=>grants.get(id)??0;
  const validPerson=(id:string)=>players().find(p=>p.id===id&&p.online);
  const guestName=(seat:number)=>'J'+(seat+1);
  function roles() {
    const list=[0,0,0,0,0];
    for(const p of players())if(p.online)list[p.seat]=permission(p.id);
    return list;
  }
  function publicHorse(h:Horse):PublicHorse {
    const {breed,stall,brushed,saddle,fed,blanket,name}=h;
    const rider=ride?.owner===selfOwner&&ride.look.breed===breed?own():loans.get(breed)?.seat??-1;
    const hitch=hitches.get(breed)??called.get(breed);
    return {breed,stall,brushed,saddle,fed,blanket,name,rider,...(hitch&&rider<0?{hitch:hitchPoint(hitch)}:{})};
  }
  function publish() {
    if(!farm)return;
    personal=farm.horses.map(publicHorse);
    nextSend=now+2800;
    const client=room();
    if(!client||!players().some(p=>p.online))return;
    client.play({kind:'farm',op:'state',plot:farm.plot,revision:farm.revision,horses:personal,
      ...(farm.beds.some(b=>b.variety&&b.variety!=='carrot')?{varieties:farm.beds.map(b=>b.variety??'carrot')}:{}),
      ...(farm.leisure?{leisure:farm.leisure}:{}),
      grants:roles(),stages:farm.beds.map(b=>stage(b,Date.now())),last:farm.beds.map(b=>b.last==='Tú'?'Propietario':b.last??''),
      roof:farm.roof==='stables'||farm.roof==='shed'?farm.roof:'none'});
  }
  function commit(cmd:FarmCommand,expected=farm?.revision??0) {
    const issue=wallet.farmAction(cmd,expected);
    if(issue)return issue;
    const old=farm;
    farm=wallet.farm!;
    if(cmd.kind==='buy'||cmd.kind==='house'||cmd.kind==='pet'){
      villas.ruralChanged();
      if(cmd.kind==='pet')villas.refresh();
    } else if(old) farm.design=old.design;
    if(cmd.kind==='buy'){hitches.clear();called.clear();}
    publish();
    return '';
  }
  function roster(breed:number) {
    const h=local(breed);
    return h?called.get(breed)??routine(home(),publicHorse(h),epoch):undefined;
  }
  function nearOwner(p:Point,h:PublicHorse,guest:Guest) {
    return distance(p,routine(center(guest.state.plot,guest.seat),h,epoch))<=5.2;
  }
  function userCommand(cmd:FarmCommand,expected:number) {
    if(!opt.available()||ride)return wait;
    const loc=location(),onSite=farm&&loc?.plot===farm.plot;
    if(cmd.kind==='buy') {
      if(loc?.plot!==cmd.plot)return 'Visita la finca antes de comprarla';
      if(loans.size)return 'Espera a que vuelvan las monturas prestadas';
    } else if(cmd.kind==='deliver') {
      if(loc?.here!=='fruit')return 'Lleva la cosecha a la frutería';
    } else if(cmd.kind==='extend'){
      if(!onSite)return 'Visita primero tu finca';
      const pool=cmd.feature==='pool',site=pool?poolSite(home()):campSite(home());
      const inside=(p:Point)=>Math.abs(p.x-site.x)<(pool?7.1:6.14)&&Math.abs(p.z-site.z)<(pool?4.7:4.19);
      if(inside(body)||players().some(p=>p.online&&inside(p.pose))||land.obstacles().some(inside))
        return 'Deja libre la zona de obras. Puedes construir desde el porche';
    } else if(cmd.kind==='fire'||cmd.kind==='cook'){
      if(!onSite||loc?.here!=='camp')return 'Acércate a la hoguera';
    } else if(cmd.kind==='fittings'||cmd.kind==='panels') {
      if(loc?.here!==(cmd.kind==='fittings'?'hardware':'panels'))return 'Recoge el encargo junto a la tienda';
    } else if(cmd.kind==='horse'||cmd.kind==='care') {
      if(cmd.kind==='horse'&&!onSite&&loc?.here!=='orea')return 'Visita la cuadra o Granja Orea';
      if(loans.has(cmd.breed))return 'Espera a que vuelva del paseo';
      const animal=roster(cmd.breed);
      if(cmd.kind==='care'&&(!animal||distance(body,animal)>5.2))return 'Acércate al caballo o silba para llamarlo';
    } else if(cmd.kind==='bed') {
      if(!onSite||loc?.here!=='beds')return 'Acércate al huerto';
    } else if(cmd.kind==='return'||cmd.kind==='rain')return 'Acción automática';
    else if(cmd.kind!=='house'&&cmd.kind!=='pet'&&!onSite)return 'Ve primero a tu finca';
    const error=commit(cmd,expected);
    if(!error) {
      sound(cmd.kind==='bed'&&cmd.action==='water'?'water':'restore',0,.35);
      if(cmd.kind==='care')label(local(cmd.breed)!.name+' · Vínculo '+local(cmd.breed)!.bond+' %');
      if(cmd.kind==='deliver')label('Caja vendida · +'+cmd.amount*vegetablesInfo[cmd.variety??'carrot'].unit+' €');
      if(cmd.kind==='bed'&&cmd.action==='harvest')label('Guardas seis '+vegetablesInfo[farm?.beds[cmd.bed].variety??'carrot'].plural+' en el almacén');
      if(cmd.kind==='cook')label('Crema de calabaza para dos · Mesa lista durante cinco minutos');
      if(cmd.kind==='extend')label(cmd.feature==='pool'?'Piscina construida junto a la entrada':'Campamento instalado junto al porche');
    }
    return error;
  }
  function take(owner:string,animal:HorseLook,position:MountPosition) {
    if(!opt.available()||ride||!opt.panel())return wait;
    const p={...position,y:ground.footHeight(position.x,position.z,position.y)};
    if(!horseSpace(ground,p))return 'Falta altura o espacio para montar. Prueba en terreno abierto';
    const side=sideSpace(ground,p,((body.x-p.x)*Math.cos(p.yaw)-(body.z-p.z)*Math.sin(p.yaw))>0?1:-1);
    if(!side)return 'Necesitas un lado libre para subir al estribo';
    if(owner===selfOwner){hitches.delete(animal.breed);called.delete(animal.breed);}
    ride={owner,look:animal,control:reins(p,animal.breed,owner===trial),side:side.side,age:0,mud:false,bob:0};
    Object.assign(body,{x:p.x,y:p.y,z:p.z},stopped);
    opt.mounted(p.yaw);
    notify(animal.name+(mobile?' · Mueve la palanca y toca Paso para cambiar de aire':' · W para avanzar · Mayús acelera · Espacio frena · E desmonta'));
    publish();
    return '';
  }
  function drive(variety:Vegetable,automatic=false){
    if(!opt.available()||ride||!opt.panel()||!farm||!isVegetable(variety))return wait;
    const loc=location();
    if(loc?.plot!==farm.plot||loc.here!=='shop')return 'Recoge el tractor junto al almacén';
    const p={...parkTractor(home()),y:0};
    p.y=ground.floor(p.x,p.z,0);
    const control=tractorDrive(p,home());
    if(!control.clear(ground,p.x,p.z,p.y,p.yaw,(x,z)=>players().some(p=>p.online&&Math.hypot(p.pose.x-x,p.pose.z-z)<.66)))
      return 'Despeja el lateral del almacén';
    seeds=variety;autoHarvest=automatic;checkedBeds=0;
    ride={owner:machine,control,look:{name:'Tractor',breed:0,brushed:true,blanket:0},side:-1,age:1,mud:false,bob:0};
    Object.assign(body,{x:p.x,y:p.y,z:p.z},stopped);
    opt.mounted(p.yaw);
    notify(mobile?'Acércate a un bancal y toca Labor':'W y S para avanzar o retroceder · X para trabajar · E para bajar');
    return '';
  }
  function work(){
    if(!farm||ride?.owner!==machine||ride.exit)return;
    const tool=implement(farm,body,home(),seeds,Date.now());
    if(!tool)return notify('Acércate por el lateral de un bancal');
    if(!tool.action)return notify('El cultivo aún está creciendo');
    const error=commit({kind:'bed',bed:tool.bed,action:tool.action,variety:seeds});
    if(!error)sound(tool.action==='water'?'water':'wood',0,.39,.69);
    notify(error||'Bancal '+(tool.bed+1)+' · '+tool.title);
  }
  function sendRelease(owner:string,breed:number) {
    const guest=visitors.get(owner);
    if(guest)room()?.play({kind:'farm',op:'request',owner,revision:guest.state.revision,action:'release',index:breed});
  }
  function park(travelling=false) {
    const r=ride;
    if(!r)return;
    const {breed}=r.look;
    ride=undefined;
    if(r.exit&&!travelling)Object.assign(body,{x:r.exit.x,y:r.exit.y,z:r.exit.z},stopped);
    else Object.assign(body,stopped);
    if(r.owner===selfOwner) {
      called.delete(breed);
      if(travelling)hitches.delete(breed);
      if(r.control.distance>7) {
        const error=commit({kind:'return',breed,mud:r.mud});
        if(error)notify(error);
      }
    } else if(r.owner!==trial&&r.owner!==machine)sendRelease(r.owner,breed);
    publish();
  }
  function dismount() {
    if(!ride||ride.exit||ride.age<1)return;
    if(ride.control.speed>.12){notify('Frena y espera a que se pare');return;}
    const where={x:body.x,y:body.y,z:body.z,yaw:ride.control.yaw};
    const side=sideSpace(ground,where,ride.side,(x,z)=>players().some(p=>p.online&&Math.hypot(x-p.pose.x,z-p.pose.z)<.67));
    if(!side){notify('Los dos lados están bloqueados. Busca un lugar más abierto');return;}
    ride.exit=side.spot;
    ride.side=side.side;
    if(ride.owner===selfOwner)hitches.set(ride.look.breed,where);
  }
  function leave() {
    if(ride)notify(ride.owner===machine?'Tractor devuelto al almacén':'Montura devuelta a la cuadra');
    park(true);
    requested=undefined;
  }
  function reset() {
    leave();
    visitors.clear();loans.clear();grants.clear();hitches.clear();called.clear();
    nextSend=0;guests=0;
    land.dispose();
    baths.dispose();
  }
  function mount(breed:number,test=false) {
    if(!breeds[breed])return 'Montura no disponible';
    if(test) {
      if(location()?.here!=='orea')return 'Visita primero Granja Orea';
      const sample={name:breeds[breed].name,breed,blanket:breed?1:0,brushed:true};
      return take(trial,sample,{...arena(breed),y:.1});
    }
    const animal=local(breed),p=roster(breed);
    if(!animal||!p)return 'Elige una montura';
    if(loans.has(breed))return 'Está de paseo con un amigo';
    if(distance(body,p)>5.2)return 'Acércate al caballo o silba para llamarlo';
    return take(selfOwner,animal,p);
  }
  function step(dt:number,forward:number,side:number,sprint:boolean,up:boolean) {
    if(!ride||ride.age<1||ride.exit)return 0;
    const obstructions=land.obstacles();
    if(up)ride.control.brake(true);
    const {delta,warn}=ride.control.step(ground,body,dt,forward,side,sprint,(x,z)=>obstructions.some(o=>
      Math.hypot(o.x-x,o.z-z)<.76 && Math.hypot(o.x-body.x,o.z-body.z)>.6));
    if(ride.owner===machine){
      if(autoHarvest&&farm&&ride.control.speed>.12){
        const p=home(),time=Date.now();
        const harvested:string[]=[];
        for(let i=0;i<4;i++){
          const d=distance(body,vegetable(p,i));
          // Re-arm only after the rear implement has cleared the bed.
          if(d>4.56)checkedBeds&=~(1<<i);
          if(d>4.04||checkedBeds&(1<<i))continue;
          checkedBeds|=1<<i;
          const bed=farm.beds[i];
          if(stage(bed,time)!=='ready')continue;
          const error=commit({kind:'bed',bed:i,action:'harvest'});
          if(error){notify(error);continue;}
          harvested.push('6 '+vegetablesInfo[bed.variety??'carrot'].plural);
        }
        if(harvested.length){
          sound('wood',0,.36,.78);notify('Cosecha · '+harvested.join(' y '));
        }
      }
      if(warn&&now>nextCue){nextCue=now+1800;notify('Maniobra con marcha atrás dentro de la finca');}
      return delta;
    }
    if(ride.control.speed>1&&opt.rain())ride.mud=true;
    if(warn&&now>nextCue){nextCue=now+2400;notify(ride.owner===trial?'Prueba en el picadero de Orea':'Aminora y gira hacia el paso libre');}
    return delta;
  }
  function action(command:string,down:boolean) {
    if(!ride)return;
    if(command==='leap'){ride.control.brake(down);return;}
    if(!down)return;
    if(command==='lever')dismount();
    if(command==='pulse'){
      if(ride.owner===machine)work();
      else notify(ride.control.cycle());
    }
  }
  function mountedPose():HorsePose|undefined {
    if(!ride)return;
    return {x:body.x,y:body.y,z:body.z,yaw:ride.control.yaw,speed:ride.control.speed,
      mounted:true,turn:ride.control.turn,graze:0};
  }
  function player(model:PlayerModel,dt:number,time:number,playing:boolean) {
    const p=mountedPose();
    if(!ride||!p)return false;
    if(ride.owner===machine){
      land.tractor('local',p,playing?dt*(-body.vx*Math.sin(p.yaw)-body.vz*Math.cos(p.yaw)):0);
      tractorPilot(model,p,dt,time);return true;
    }
    ride.bob=land.mount('local',ride.look,p,dt,time,playing);
    land.rider(model,p,ride.bob,dt,time,ride.side*Math.max(.001,ride.age));
    return true;
  }
  function peer(model:PlayerModel,id:string,seat:number,v:Pose,last:Pose,dt:number,time:number,playing:boolean) {
    const breed=mountAction.findIndex(a=>a===v.action);
    if(breed<0&&v.action!==tractorAction)return false;
    const p:HorsePose={...v,graze:0,turn:0,mounted:true,speed:Math.min(10,distance(v,last)/Math.max(.001,dt))};
    if(v.action===tractorAction){
      land.tractor(id,p,playing?p.speed*dt:0);
      tractorPilot(model,p,dt,time);return true;
    }
    const find=(h:PublicHorse)=>h.rider===seat&&h.breed===breed;
    let look:HorseLook|undefined=personal.find(find);
    if(!look)for(const guest of visitors.values()){
      look=guest.state.horses.find(find);
      if(look)break;
    }
    look??={name:breeds[breed].name,breed,brushed:true,blanket:breed?1:0};
    const bob=land.mount('rider'+id,look,p,dt,time,playing);
    land.rider(model,p,bob,dt,time,1);
    return true;
  }
  function handleRequest(from:string,event:Request) {
    const client=room(),p=validPerson(from);
    if(!client||event.owner!==client.playerId||!farm||!p)return;
    const {action,index}=event;
    const respond=(message:string)=>client.play({kind:'farm',op:'answer',guest:from,message:message.slice(0,120)});
    if(action==='release') {
      if(loans.get(index)?.id===from){loans.delete(index);publish();}
      return;
    }
    if(farm.revision!==event.revision) {
      const harvested=action==='harvest'&&farm.beds[index]?.last;
      respond(harvested?(harvested==='Tú'?'Ya cosechó el propietario':'Ya recogió la cosecha '+harvested):'La finca ha cambiado. Prueba de nuevo');
      publish();return;
    }
    const rights=permission(from);
    if(action==='ride'||action==='brush'||action==='saddle'){
      const h=local(index),pos=roster(index);
      if(!(rights&(action==='ride'?4<<index:permissions.care))||!h||!pos||distance(p.pose,pos)>6.7)return respond('Pide permiso y acércate a la montura');
      if(loans.has(index)||ride?.owner===selfOwner&&ride.look.breed===index)return respond('Otra persona ya está montando');
      if(action==='ride'){
        if([...loans.values()].some(l=>l.id===from))return respond('Devuelve primero la otra montura');
        loans.set(index,{id:from,seat:p.seat,started:now,seen:false});
        hitches.delete(index);called.delete(index);
        publish();notify(riderName(p)+' sale de paseo con '+h.name);
        return;
      }
      return respond(commit({kind:'care',breed:index,action})||'Gracias por cuidar de '+h.name);
    }
    if(!(rights&permissions.garden)||distance(p.pose,vegetable(home(),index))>10)return respond('Pide permiso para ayudar junto al bancal');
    const who=riderName(p);
    const issue=commit({kind:'bed',bed:index,action,actor:petName(who)?who:guestName(p.seat)});
    if(!issue)notify(who+(action==='harvest'?' recogió la cosecha':' ha trabajado en tu huerto'));
    respond(issue||'Bancal actualizado. La cosecha se guarda en la finca');
  }
  function receive(from:string,seat:number,event:FarmEvent) {
    const client=room();
    if(!client)return;
    if(event.op==='request'){handleRequest(from,event);return;}
    if(event.op==='answer') {
      if(event.guest!==client.playerId)return;
      if(requested?.id===from)requested=undefined;
      label(event.message);return;
    }
    const old=visitors.get(from);
    visitors.set(from,{seat,state:event,time:now});
    const rider=event.horses.find(h=>h.rider===own());
    if(ride?.owner===from&&(!rider||rider.breed!==ride.look.breed)){
      park(true);notify('Montura de vuelta en su cuadra');
    }
    if(!rider||ride?.owner===from)return;
    if(requested?.id!==from||requested.breed!==rider.breed||requested.until<now){
      sendRelease(from,rider.breed);return;
    }
    const previous=old?.state.horses.find(h=>h.breed===rider.breed);
    requested=undefined;
    if(!previous||!old||!nearOwner(body,previous,old)){
      sendRelease(from,rider.breed);label('Acércate de nuevo al caballo');return;
    }
    const issue=take(from,rider,routine(center(event.plot,seat),previous,epoch));
    if(issue){label(issue);sendRelease(from,rider.breed);}
  }
  function help(owner:string,action:Request['action'],index:number,expected:number) {
    const guest=visitors.get(owner),client=room();
    if(!guest||!validPerson(owner)||!client)return 'El propietario ya no está en la sala';
    if(!opt.available()||ride)return wait;
    if(action==='ride') {
      const h=guest.state.horses.find(o=>o.breed===index);
      if(!h||!nearOwner(body,h,guest))return 'Acércate a la montura';
      if(requested)return 'Esperando respuesta…';
      requested={id:owner,breed:index,until:now+7600};
    }
    client.play({kind:'farm',op:'request',owner,action,index,revision:expected});
    label('Esperando a la finca…');
    return '';
  }
  function updateLoans() {
    villas.occupants(players());
    const count=players().filter(p=>p.online).length;
    if(count!==guests){guests=count;nextSend=0;}
    for(const id of grants.keys())if(!players().some(p=>p.id===id))grants.delete(id);
    for(const [id,g] of visitors)if(!validPerson(id)||now-g.time>15000) {
      if(ride?.owner===id){park(true);notify('Préstamo finalizado. El caballo vuelve a su box');}
      visitors.delete(id);
    }
    for(const [breed,loan] of loans){
      const guest=validPerson(loan.id);
      if(guest?.pose.action===mountAction[breed]){loan.seen=true;loan.started=now;}
      if(!guest||now-loan.started>(loan.seen?3200:9800)) {
        loans.delete(breed);publish();notify((local(breed)?.name??'El caballo')+' ha vuelto a su box');
      }
    }
    if(requested&&requested.until<now){requested=undefined;label('Sin respuesta. Vuelve a acercarte a la montura');}
  }
  function frame(dt:number,time:number,clock:number,playing:boolean,active:boolean) {
    now=clock;epoch=room()?.serverTime()??Date.now();
    const raining=opt.rain();
    if(ride&&playing) {
      ride.age=Math.max(0,Math.min(1,ride.age+(ride.exit?-1:1)*dt/.88));
      if(ride.exit&&ride.age===0)park();
    }
    if(active) {
      if(room())updateLoans();
      if(farm&&now>=nextSend)publish();
      if(farm&&raining&&now>nextRain&&farm.beds.some(b=>b.soil==='sown')){
        nextRain=now+9000;
        const error=commit({kind:'rain'});
        if(error)notify(error);
      }
    }
    land.begin(!!farm?.sold,wallet.oreaParcel==='delivered',farm?home():undefined,farm?.lastSale);
    baths.update(epoch,raining,playing,dt);
    if(farm&&ride?.owner!==machine)land.tractor('local',idle({...parkTractor(home()),y:0}));
    void villas.country(now,visitors.size>0);
    if(distance(body,orea)<78)for(let breed=0;breed<2;breed++){
      if(ride?.owner===trial&&ride.look.breed===breed)continue;
      const p=arena(breed);
      land.mount('orea'+breed,{breed,brushed:true,name:breeds[breed].name,blanket:breed?1:0},
        {...idle({...p,y:ground.footHeight(p.x,p.z,.12)}),graze:.11+.09*sinTime(time,breed)},dt,time,playing);
    }
    for(let i=0;i<plots.length;i++) {
      const p=center(i,own());
      if(distance(p,body)>216)continue;
      const f=farm?.plot===i?farm:undefined;
      land.estate('me'+i,p,i,f?.design??starter,f?.roof==='stables'||f?.roof==='shed'?f.roof:'none',
        f?f.beds.map(b=>stage(b,Date.now())):zero,dt,epoch,raining,f?.beds.map(b=>b.variety??'carrot'),f?.leisure);
    }
    if(farm)for(const h of farm.horses) {
      if(loans.has(h.breed)||ride?.owner===selfOwner&&ride.look.breed===h.breed)continue;
      let pose=roster(h.breed)!;
      if(called.has(h.breed)&&playing) {
        const next=approach(ground,body,pose,dt,h.bond);
        if(horseSpace(ground,next))pose=next;
        else pose={...pose,speed:0};
        called.set(h.breed,pose);
        if(distance(body,pose)<1.86||distance(body,pose)>40||!pose.speed&&Math.abs(Math.sin(pose.yaw))<.001){
          called.delete(h.breed);hitches.set(h.breed,hitchPoint(pose));publish();
        }
      }
      land.mount('horse'+h.breed,h,pose,dt,time,playing);
    }
    for(const [id,g] of visitors){
      const {plot,roof,stages,horses}=g.state,p=center(plot,g.seat);
      if(validPerson(id)?.pose.action!==tractorAction)land.tractor(id,idle({...parkTractor(p),y:0}));
      land.estate(id,p,plot,villas.rural.get(g.seat)??starter,roof,stages,dt,epoch,raining,g.state.varieties,g.state.leisure);
      for(const h of horses)if(h.rider<0&&!(ride?.owner===id&&ride.look.breed===h.breed)){
        land.mount(id+h.breed,h,routine(p,h,epoch),dt,time,playing);
      }
    }
    land.finish();
  }
  function focus() {
    const loc=location();
    const visitor=[...visitors.values()].find(g=>distance(body,center(g.state.plot,g.seat))<45
      ||g.state.horses.some(h=>h.hitch&&nearOwner(body,h,g)));
    let tab:Tab='land',breed=0;
    const animal=farm?.horses.find(h=>distance(body,roster(h.breed)!)<5.2&&!loans.has(h.breed));
    if(animal){tab='horses';breed=animal.breed;}
    else if(visitor)tab='room';
    else if((loc?.here==='pool'||loc?.here==='camp')&&farm?.plot===loc.plot&&farm?.leisure?.[loc.here])tab='leisure';
    else if(loc?.here==='orea'||loc?.here==='office'||loc?.here==='boxes'&&farm?.plot===loc.plot) {
      tab='horses';breed=loc.here==='orea'?+(body.x>orea.x):farm?.horses.find(h=>h.stall===loc.index)?.breed??0;
    }
    else if(loc?.here==='fruit'||loc&&['beds','shop','panels','hardware'].includes(loc.here)&&farm)tab='garden';
    return {tab,breed,animal,visitor,loc};
  }
  function cue() {
    if(ride?.owner===machine&&farm){
      const tool=implement(farm,body,home(),seeds,Date.now());
      return tool?'Bancal '+(tool.bed+1)+' · '+tool.title:autoHarvest?'Tractor · Recogida automática':'Tractor · '+(ride.control.speed>.12?'Frenar':'Bajar');
    }
    if(ride)return ride.look.name+' · '+ride.control.air+' · '+(ride.control.speed>.12?'Frenar':'Desmontar');
    const {animal,visitor,loc}=focus();
    if(animal)return 'Montar · '+animal.name;
    if(visitor)return 'Visitar finca';
    if(loc?.here==='orea')return wallet.oreaParcel==='carrying'?'Entregar manta':'Probar monturas';
    if(loc?.here==='office'&&wallet.oreaParcel==='office')return 'Paquete para Orea';
    if(loc?.here==='fruit'&&farm)return 'Vender cosecha';
    if(loc?.here==='hardware'&&farm?.roof==='none')return 'Recoger herrajes';
    if(loc?.here==='panels'&&farm?.roof==='fittings')return 'Recoger cubierta';
    if(loc?.plot===undefined)return '';
    if(loc.plot!==farm?.plot)return 'Visitar '+plots[loc.plot].name;
    if(loc.here==='shop')return distance(body,parkTractor(home()))<3?'Tractor del huerto':'Almacén';
    if(loc.here==='pool'&&farm.leisure?.pool)return 'Piscina';
    if(loc.here==='camp'&&farm.leisure?.camp)return 'Campamento';
    if(loc.here==='beds')return 'Bancal '+(loc.index+1);
    if(loc.here==='boxes')return 'Caballos';
    if(loc.here==='house')return 'Casa de campo';
    if(loc.here==='gate'||distance(body,address(loc.plot,own()))<4)return 'Mi finca';
    return '';
  }
  function read():FarmSnapshot {
    const {loc,tab,breed}=focus();
    return {farm:farm?structuredClone(farm):undefined,seat:own(),town:villas.info(),here:loc?.here,nearPlot:loc?.plot,
      bed:loc?.here==='beds'?loc.index:0,tab,breed,now:Date.now(),myHorses:farm?.horses.map(publicHorse)??[],
      parcel:wallet.oreaParcel,nearHorse:farm?.horses.filter(h=>distance(body,roster(h.breed)!)<=5.2).map(h=>h.breed)??[],
      grants:roles(),guests:players().filter(p=>p.online).map(p=>{
        const visitor=visitors.get(p.id),state=visitor?.state;
        const nearHorse=visitor?visitor.state.horses.filter(h=>nearOwner(body,h,visitor)).map(h=>h.breed):[];
        const field=state&&center(state.plot,p.seat);
        const nearBeds=!!field&&!!state&&state.stages.every((_,i)=>distance(body,vegetable(field,i))<9.5);
        return {id:p.id,name:riderName(p),seat:p.seat,state,nearHorse,nearBeds,
          here:nearHorse.length>0||!!field&&distance(body,field)<45};
      }),waiting:!!requested,note:noteUntil>now?note:'',riding:!!ride};
  }
  function places() {
    const list=[orea,...plots.map((plot,i)=>address(i,own(),i===farm?.plot?'Mi finca · '+plot.name:plot.name+' · Finca en venta'))];
    if(farm) {
      list.push(fruit);
      if(farm.leisure?.pool)list.push({...address(farm.plot,own()),...poolGate(home()),id:'vega-finca-piscina',name:'Mi piscina',hint:'Entra y sal por los escalones de piedra.'});
      if(farm.leisure?.camp)list.push({...address(farm.plot,own()),...campGate(home()),id:'vega-finca-campamento',name:'Mi campamento',hint:'Enciende la hoguera y prepara la cena.'});
      if(farm.roof==='none')list.push(hardware);
      else if(farm.roof==='fittings')list.push(panels);
      for(const [breed,p] of hitches) {
        const name=local(breed)?.name;
        list.push({...address(farm.plot,own()),id:'vega-amarre-'+breed,name:'Amarre · '+name,...p,x:p.x+1.6});
      }
    }
    for(const g of visitors.values())list.push(address(g.state.plot,g.seat,'Finca de '+guestName(g.seat)));
    return list;
  }
  const api:FarmApi={
    read,command:userCommand,visit:opt.visit,mount,help,tractor:drive,
    parcel(deliver){
      if(!opt.available()||ride)return wait;
      if(location()?.here!==(deliver?'orea':'office'))return 'Acércate al mostrador';
      const problem=wallet.blanketDelivery(deliver);
      if(!problem){
        label(deliver?'Entrega a Orea · +500 €. Busca la manta de rayas en la cuadra':'Manta recogida en Correos. Entrégala en Orea');
        sound('restore',0,.41);
      }
      return problem;
    },
    residence:()=>({...villas.info(),design:farm?structuredClone(farm.design):undefined,plot:0}),
    furnish:design=>userCommand({kind:'house',design},farm?.revision??0),
    goHome:()=>opt.visit({...address(farm?.plot??0,own()),...at(home(),8.5,-2.5)}),
    serviceCar:opt.serviceCar,
    grant(id,bit) {
      if(!validPerson(id)||![1,2,4,8].includes(bit))return 'Invitado no disponible';
      grants.set(id,permission(id)^bit);publish();
      if(bit>=4&&!(permission(id)&bit)&&loans.get(bit===4?0:1)?.id===id)label('El préstamo actual acaba cuando desmonte');
      return '';
    },
    whistle(breed) {
      const h=local(breed),p=roster(breed);
      if(!p||!h||ride||loans.has(breed))return 'Montura no disponible';
      if(distance(body,p)>35+h.bond*.14)return 'Acércate al amarre o a la cuadra para que te oiga';
      hitches.delete(breed);called.set(breed,p);publish();
      sound('bell',0,.31,1.39);
      label(h.name+' acude a tu silbido. Vuelve al juego para esperarle');
      return '';
    },
    home(breed) {
      if(loans.has(breed)||ride?.owner===selfOwner&&ride.look.breed===breed)return 'Espera a que termine el paseo';
      hitches.delete(breed);called.delete(breed);publish();
      return '';
    },
  };
  return {
    api,player,peer,frame,leave,reset,cue,receive,step,action,places,
    get riding(){return !!ride;},
    get button(){return ride?.control.air;},
    get eye(){return ride?.owner===machine?1.78:ride?1.59+.782*ride.age+ride.bob*.47:1.59;},
    get heading(){return ride?.control.yaw;},
    get actionCode(){return ride?.owner===machine?tractorAction:ride?mountAction[ride.look.breed]:undefined;},
    get garage(){return farm?at(home(),15,-9.8):undefined;},
    get here() {
      const current=publicSpot(body);
      if(current)return current;
      const spot=location();
      return spot?.plot===undefined?undefined:address(spot.plot,own());
    },
    obstacles:land.obstacles,
    dispose:reset,
  };
}
const sinTime=(time:number,breed:number)=>Math.sin(time*1.65+breed*2);
