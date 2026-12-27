import { test, type TestContext } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createClient } from '@libsql/client';
import { Scene } from 'three';
import { houseService } from '../src/lib/reflejo-red/houses';
import { createRoomService } from '../src/lib/reflejo-red/service';
import type { RoomReply } from '../src/components/reflejo/network/wire';
import type { RoomClient, Player } from '../src/components/reflejo/network/types';
import { Arena, validTurns } from '../src/components/reflejo/network/arena';
import { account } from '../src/components/reflejo/vehicles/account';
import { decodeStyle } from '../src/components/reflejo/vehicles/custom/catalog';
import { handover } from '../src/components/reflejo/vehicles/recovery';
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics';
import { addToPlan, initial, placeObject } from '../src/components/reflejo/casa/plan';
import { homes } from '../src/components/reflejo/casa/world';
import { barrio } from '../src/components/reflejo/verbena/social';
import { layout, type Barrio } from '../src/components/reflejo/verbena/protocol';
import { createFarm } from '../src/components/reflejo/farm';
import { figure } from '../src/components/reflejo/figures';
import { arena, boxDoor, center, gardenDoor, plots, stable, address, vegetable, orea } from '../src/components/reflejo/farm/land';
import { stage, changeFarm, validFarm, type FarmCommand } from '../src/components/reflejo/farm/state';
import { horseSpace, sideSpace, hoofCycle, reins } from '../src/components/reflejo/farm/motion';
import { horse } from '../src/components/reflejo/farm/horse';
import { homestead } from '../src/components/reflejo/farm/yard';
import type { Estate, FarmEvent } from '../src/components/reflejo/farm/protocol';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import { buildCity } from '../src/components/reflejo/city';
import { foundations } from '../src/components/reflejo/vega/solid';

function storage(t:TestContext,source='') {
  const prior=Object.getOwnPropertyDescriptor(globalThis,'localStorage');
  const save={value:source,fail:false};
  Object.defineProperty(globalThis,'localStorage',{configurable:true,value:{
    getItem:()=>save.value||null,
    setItem:(_:string,s:string)=>{if(save.fail)throw Error('Sin espacio');save.value=s;},
  }});
  t.after(()=>{
    if(prior)Object.defineProperty(globalThis,'localStorage',prior);
    else Reflect.deleteProperty(globalThis,'localStorage');
  });
  return save;
}
const buy:FarmCommand={kind:'buy',plot:0};
const harvest:FarmCommand={kind:'bed',action:'harvest',bed:0};
const Bruma:FarmCommand={kind:'horse',name:'Bruma',blanket:0,stall:0,breed:0};
const Canelo:FarmCommand={kind:'horse',name:'Canelo',blanket:1,stall:1,breed:1};
const time=1700000000000;
function play(a:ReturnType<typeof account>,command:FarmCommand,now=time){
  assert.equal(a.farmAction(command,a.farmRevision,now),'',JSON.stringify(command));
}

test('Una segunda llave, dos monturas y el Sierra dejan 1.500 €. La partida anterior conserva la casa',t=>{
  const save=storage(t);
  const a=account();a.welcomeCredit();
  play(a,buy);play(a,Bruma);
  assert.match(a.farmAction({...Canelo,stall:0},2),/ocupado/);
  play(a,Canelo);
  assert.ok(a.buy(10,decodeStyle(undefined,10),105));
  assert.equal(a.balance,1500);
  assert.equal(account().balance,1500);
  assert.equal(account().farm?.horses.length,2);
  assert.match(a.farmAction({kind:'buy',plot:2},a.farmRevision),/Saldo/);
  save.value=JSON.stringify({house:initial(3),balance:37500,balanceUpgraded:true});
  const old=account();assert.equal(old.welcomeCredit(),false);
  play(old,buy);
  assert.equal(old.balance,15500);assert.deepEqual(account().house,initial(3));
});

test('Compra, cosecha y venta son atómicas. Una pestaña atrasada no revierte la otra',t=>{
  const save=storage(t);
  const a=account();a.welcomeCredit();
  save.fail=true;
  assert.ok(a.farmAction(buy,0));assert.equal(a.balance,50000);assert.equal(a.farm,undefined);
  save.fail=false;play(a,buy);
  const second=account();
  save.fail=true;assert.ok(a.farmAction(harvest,1));assert.equal(a.farmRevision,1);
  assert.equal(account().farm?.beds[0].soil,'ready');
  save.fail=false;play(a,harvest);
  assert.ok(second.farmAction(harvest,1));assert.equal(second.farm?.carrots,0);
  assert.equal(account().farm?.carrots,6);
  assert.ok(a.farmAction(harvest,1));
  assert.equal(a.free,12);
  save.fail=true;
  assert.ok(a.farmAction({kind:'deliver',amount:6},2));
  assert.equal(a.balance,28000);
  save.fail=false;play(a,{kind:'deliver',amount:6});
  assert.equal(account().balance,28090);
  assert.equal(account().farm?.carrots,0);
  assert.ok(a.farmAction({kind:'deliver',amount:6},3));
});

test('Lluvia, riego y avance sin conexión. El cajón lleno no destruye un bancal',t=>{
  storage(t);
  const a=account();a.welcomeCredit();play(a,buy);play(a,harvest);
  for(const action of ['dig','seed'] as const)play(a,{kind:'bed',bed:0,action});
  assert.equal(stage(a.farm!.beds[0],time+5000000),'sown');
  play(a,{kind:'rain'});
  const b=account().farm!.beds[0];
  for(const [ms,state] of [[-1,'wet'],[179999,'wet'],[180000,'sprout'],[480000,'leaves'],[720000,'ready'],[63072000000,'ready']] as const)
    assert.equal(stage(b,time+ms),state);
  const copy=a.farm!;copy.carrots=43;
  assert.match(String(changeFarm(copy,undefined,harvest,time+720000)),/lleno/);
  assert.equal(stage(copy.beds[0],time+720000),'ready');
  play(a,{kind:'irrigate'});
  play(a,{kind:'bed',bed:1,action:'dig'});play(a,{kind:'bed',bed:1,action:'seed'});
  assert.equal(a.farm!.beds[1].soil,'wet');
  play(a,Bruma);play(a,Canelo);
  for(const breed of [0,1])play(a,{kind:'care',breed,action:'carrot'});
  play(a,{kind:'deliver',amount:4});
  assert.equal(a.balance,16060);
  assert.equal(a.farm!.carrots,0);
  play(a,{kind:'seeds'});assert.equal(a.balance,16040);
  assert.equal(validFarm({...a.farm!,plot:99}),false);
  assert.equal(validFarm({...a.farm!,beds:[]}),false);
});

test('La cobaya cambia de domicilio con sus accesorios. La mudanza conserva los cuidados',t=>{
  storage(t);
  const a=account();a.welcomeCredit();
  const town=initial(2),pet={...placeObject(town,'cavy',1,5),name:'Pipa',gear:3};
  assert.equal(addToPlan(town,pet),'');
  assert.equal(a.furnish(town),'');
  play(a,buy);play(a,Bruma);play(a,{kind:'care',action:'brush',breed:0});
  play(a,{kind:'pet',pet:'cavy',toFarm:true});
  assert.equal(a.house?.objects.length,0);
  assert.equal(a.farm?.design.objects[0].name,'Pipa');
  assert.match(a.furnish(town),/Traslada/);
  play(a,{kind:'buy',plot:1});
  assert.equal(a.farm?.horses[0].brushed,true);
  play(a,{kind:'pet',pet:'cavy',toFarm:false});
  assert.equal(account().house?.objects[0].gear,3);
  assert.equal(account().farm?.design.objects.length,0);
  const wall=a.farm!.design;
  for(let i=0;i<10;i++)wall.walls[i+'/10/0']={kind:'wall',color:1};
  assert.match(a.farmAction({kind:'house',design:wall},a.farmRevision),/paso/);
});

test('En las quince parcelas hay salida de dos caballos y acceso del Sierra sin demoler edificios',()=>{
  const ground=new Ground([]);
  const base=foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8')),ground);
  const spec=trafficSpec({id:0,x:0,y:0,z:0,yaw:0,speed:0,steer:0,lights:0},32);
  for(let plot=0;plot<plots.length;plot++)for(let seat=0;seat<5;seat++){
    const p=center(plot,seat),a=address(plot,seat),yard=homestead(p,plot,initial(),'stables');
    base.focus(p.x,p.z);
    const clear=ground.fixtures(yard.parts);
    const entrance=bodyAt(a.x,a.z);
    assert.ok(ground.safe(entrance,true));
    assert.ok(yard.parts.every(part=>part.fixed));
    for(let i=0;i<2;i++){
      const box=stable(p,i);
      for(let z=-12;z<33;z+=.5) {
        const pos={...box,y:0,z:p.z+z};
        assert.ok(horseSpace(ground,pos),plots[plot].name+' '+seat+' box '+i+' z '+z);
        if(z===-12)assert.ok(sideSpace(ground,pos));
      }
      const car={x:p.x+15+4*i,z:p.z-9.8,y:.12,yaw:0};
      assert.ok(handover(ground,entrance,spec,[],car),plots[plot].name+' garaje '+i);
    }
    clear();yard.dispose();
  }
});

test('Orea ofrece dos salidas y la cámara de ambos jinetes cabe bajo la cubierta',()=>{
  const ground=new Ground(buildCity().parts);
  for(let i=0;i<2;i++) {
    const s=arena(i),at={...s,y:ground.footHeight(s.x,s.z,.1)};
    assert.ok(horseSpace(ground,at));
    assert.ok(sideSpace(ground,at));
  }
  assert.ok(ground.safe(bodyAt(orea.x,orea.z,.1),true));
});

test('Paso, trote, galope y parada. Se comprueban los dos estribos y la altura del jinete',()=>{
  const g=new Ground([]);
  assert.equal(new Set(hoofCycle(1).offset).size,4);
  assert.equal(new Set(hoofCycle(3).offset).size,2);
  assert.equal(new Set(hoofCycle(8).offset).size,3);
  const at={x:0,y:0,z:5,yaw:0};
  const rail={x:1,y:.79,z:5,w:.3,h:1.6,d:4,surface:'wood' as const,fixed:true,color:'#000000'};
  const a=g.fixtures([rail]);
  assert.equal(sideSpace(g,at,1)?.side,-1);
  const b=g.fixtures([{...rail,x:-1}]);
  assert.equal(sideSpace(g,at),undefined);
  const c=g.fixtures([{...rail,x:0,y:2.44,h:.2,w:4}]);
  assert.ok(!horseSpace(g,at));a();b();c();
  const rig=horse({...Bruma,brushed:false},true);
  const mover=reins(at,0,false),body=bodyAt(at.x,at.z);
  let contacts=0;
  for(let i=0;i<340;i++){
    mover.step(g,body,.016,1,0,true);
    rig.update(g,{...body,yaw:mover.yaw,speed:mover.speed,turn:0,graze:0,mounted:true},.016,i*.016,()=>contacts++);
  }
  assert.ok(contacts>18);
  assert.ok(mover.distance>20);
  mover.brake(true);
  for(let i=0;i<80;i++)mover.step(g,body,.016,1,0,false);
  assert.equal(mover.speed,0);rig.dispose();
});

test('Los planos rurales y urbanos tienen resúmenes separados y no publican existencias',async t=>{
  const db=createClient({url:':memory:'});t.after(()=>db.close());
  const join=createRoomService(db,Date.now),sync=houseService(db);
  const credentials=(n:number)=>({token:String(n).repeat(64),connection:String(n).repeat(24),ip:'192.0.2.18'});
  const player=(n:number)=>join({action:n===1?'create':'join',invite:'f'.repeat(48),pose:{x:0,y:0,z:4,yaw:0,pitch:0,action:0},
    avatar:{kind:0,color:2},rtc:true,connection:credentials(n).connection},credentials(n)) as Promise<RoomReply>;
  const room=(await player(1)).id;await player(2);
  const args=(n:number)=>({room,connection:credentials(n).connection,seen:[]});
  const town=initial(2),country=initial();
  country.stock.chair=25;
  await sync({...args(1),plan:town},credentials(1).token);
  await sync({...args(1),country:true,plan:country},credentials(1).token);
  const [urban]=await sync(args(2),credentials(2).token);
  const [rural]=await sync({...args(2),country:true},credentials(2).token);
  assert.deepEqual(urban.plan,town);
  assert.deepEqual(rural.plan,initial());
  assert.notEqual(urban.code,rural.code);
  const [same]=await sync({...args(2),country:true,seen:[rural.code]},credentials(2).token);
  assert.equal(same.plan,undefined);
});

test('La cuadra arbitra préstamos, desconexiones y dos cosechas simultáneas',t=>{
  storage(t);
  const wallet=account();wallet.welcomeCredit();play(wallet,buy);play(wallet,Bruma);
  const scene=new Scene(),ground=new Ground([]),p=center(0,0),body=bodyAt(p.x,p.z);
  const villas=homes(scene,ground,wallet,body,()=>{},()=>{});
  const owner='a'.repeat(24),id='b'.repeat(24),events:FarmEvent[]=[];
  const room={playerId:owner,play:(event:FarmEvent)=>events.push(event),serverTime:()=>70000} as unknown as RoomClient;
  const guest:Player={id,seat:1,avatar:{kind:1,color:2},online:true,nickname:'Ada',
    pose:{...stable(p,0),y:0,pitch:0,action:0}};
  const farm=createFarm({scene,ground,body,mobile:true,wallet,villas,room:()=>room,players:()=>[guest],
    sound:()=>{},notify:()=>{},rain:()=>false,panel:()=>true,available:()=>true,mounted:()=>{},
    serviceCar:()=>undefined,visit:async()=>undefined});
  t.after(()=>{farm.dispose();villas.dispose();});
  const tick=(ms:number)=>farm.frame(.016,ms/1000,ms,true,true);
  tick(0);
  for(const plot of plots)assert.equal(farm.places().filter(place=>place.name.includes(plot.name)).length,1);
  const request:FarmEvent={kind:'farm',op:'request',owner,action:'ride',index:0,revision:wallet.farmRevision};
  farm.receive(id,1,request);
  assert.equal(farm.api.read().myHorses[0].rider,-1);
  farm.api.grant(id,4);farm.receive(id,1,request);
  const state=events.at(-1) as Estate;
  assert.equal(state.horses[0].rider,1);
  assert.ok(validTurns([{seq:1,event:state}]));
  assert.ok(!validTurns([{seq:1,event:{...state,balance:50000}}]));
  farm.leave();
  assert.equal(farm.api.read().myHorses[0].rider,1);
  guest.online=false;tick(300);
  assert.equal(farm.api.read().myHorses[0].rider,-1);
  guest.online=true;Object.assign(guest.pose,vegetable(p,0));
  farm.api.grant(id,1);
  const harvestRequest={...request,action:'harvest' as const};
  farm.receive(id,1,harvestRequest);farm.receive(id,1,harvestRequest);
  assert.equal(wallet.farm!.carrots,6);
  assert.ok(events.some(e=>e.op==='answer'&&e.message.includes('Ada')));
});

test('El paquete de Correos se reserva hasta la entrega y se abona una sola vez',t=>{
  const save=storage(t);
  let a=account();a.welcomeCredit();
  assert.equal(a.blanketDelivery(false),'');
  a=account();assert.equal(a.oreaParcel,'carrying');
  save.fail=true;
  assert.ok(a.blanketDelivery(true));
  assert.equal(a.balance,50000);
  save.fail=false;
  assert.equal(a.blanketDelivery(true),'');
  assert.ok(a.blanketDelivery(true));
  assert.equal(account().balance,50500);
  assert.equal(account().oreaParcel,'delivered');
});

test('Un plano compartido solo se guarda tras la aceptación y con la misma versión',t=>{
  storage(t);
  const scene=new Scene(),ground=new Ground([]),body=bodyAt(),wallet=account();
  wallet.welcomeCredit();
  const villas=homes(scene,ground,wallet,body,()=>{},()=>{});
  const plan=initial();addToPlan(plan,placeObject(plan,'sofa',2,9));
  assert.equal(villas.save(plan),'');
  const owner='a'.repeat(24),id='b'.repeat(24),events:Barrio[]=[];
  const room={playerId:owner,play:(event:Barrio)=>events.push(event)} as unknown as RoomClient;
  const guest={id,seat:1,online:true} as Player;
  const social=barrio({scene,body,houses:villas,mobile:true,connection:()=>room,players:()=>[guest],
    notify:()=>{},talk:()=>{},noise:()=>{},editing:()=>false,review:true});
  t.after(()=>{social.dispose();villas.dispose();});
  social.act('permit',id);
  const event:Barrio={kind:'vecinos',action:'rearrange',ticket:5,base:layout(plan),moves:[[0,220,900,0]],to:owner};
  social.receive(id,1,event);
  assert.equal(wallet.house!.objects[0].x,2);
  assert.ok(social.panel().friends[0].proposal);
  social.act('approve',id);
  assert.equal(wallet.house!.objects[0].x,2.2);
  assert.deepEqual(events.at(-1),{kind:'vecinos',action:'ok',ticket:5,to:id});
  social.step(1,1,true);
  social.receive(id,1,{...event,ticket:6});
  assert.deepEqual(events.at(-1),{kind:'vecinos',action:'stale',ticket:6,to:id});
});

for(const auto of [false,true])test('El tractor sale del almacén, siembra, recoge y permite bajar · '+(auto?'automático':'manual'),t=>{
  storage(t);
  const scene=new Scene(),ground=new Ground([]),wallet=account(),p=center(0,0),body=bodyAt();
  wallet.welcomeCredit();
  const base=foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8')),ground);
  const villas=homes(scene,ground,wallet,body,()=>{},()=>{});
  const farm=createFarm({scene,ground,body,mobile:true,wallet,villas,room:()=>null,players:()=>[],
    sound:()=>{},notify:()=>{},rain:()=>false,panel:()=>true,available:()=>true,mounted:()=>{},
    serviceCar:()=>undefined,visit:async()=>undefined});
  t.after(()=>{farm.dispose();villas.dispose();});
  let ms=100;
  const tick=()=>farm.frame(.05,ms/1000,ms+=50,true,true);
  const visit=(x:number,z:number)=>{base.focus(x,z);ground.recover(body,{x,z});tick();};
  visit(p.x,p.z+15);
  assert.equal(farm.api.command(buy,0),'');
  assert.ok(farm.api.tractor('tomato'));
  visit(p.x+26.42,p.z+6.6);
  assert.equal(farm.api.tractor('tomato',auto),'');
  assert.equal(farm.actionCode,104);
  const drive=(goal:number)=>{
    for(let i=0;i<180&&body.z>p.z+goal+.69;i++){farm.step(.05,1,0,false,false);tick();}
    farm.action('leap',true);
    for(let i=0;i<10;i++){farm.step(.05,0,0,false,true);tick();}
    farm.action('leap',false);
    assert.ok(Math.abs(body.z-p.z-goal)<.4,JSON.stringify(body));
  };
  drive(-5);
  for(let i=0;i<3;i++)farm.action('pulse',true);
  assert.equal(wallet.farm!.beds[2].variety,'tomato');
  assert.equal(wallet.farm!.beds[2].soil,'wet');
  drive(-12);
  assert.equal(wallet.farm!.carrots,auto?6:0);
  if(!auto)farm.action('pulse',true);
  assert.equal(wallet.farm!.beds[0].soil,'bare');
  assert.equal(wallet.farm!.beds[2].soil,'wet');
  assert.equal(wallet.farm!.carrots,6);
  farm.action('lever',true);
  for(let i=0;i<20;i++)tick();
  assert.ok(!farm.riding);
  assert.ok(ground.safe(body,true));
  assert.equal(account().farm?.carrots,6);
});

test('Ruta completa desde el acceso, cosecha, compra y salida de la sala',t=>{
  storage(t);
  const scene=new Scene(),ground=new Ground([]),wallet=account(),p=center(0,0),body=bodyAt();
  wallet.welcomeCredit();
  const base=foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8')),ground);
  const villas=homes(scene,ground,wallet,body,()=>{},()=>{});
  let connected:RoomClient|null=null;
  const farm=createFarm({scene,ground,body,mobile:true,wallet,villas,room:()=>connected,players:()=>[],
    sound:()=>{},notify:()=>{},rain:()=>false,panel:()=>true,available:()=>true,mounted:()=>{},
    serviceCar:()=>undefined,visit:async()=>undefined});
  t.after(()=>{farm.dispose();villas.dispose();});
  const tick=(ms:number)=>farm.frame(.05,ms/1000,ms,true,true);
  function visit(x:number,z:number){
    base.focus(x,z);ground.recover(body,{x,z});tick(500);
  }
  const front=address(0,0);
  visit(front.x,front.z);
  assert.match(farm.cue(),/Visitar/);
  assert.equal(farm.api.command(buy,0),'');
  visit(p.x+30.98,p.z-9.83);
  assert.equal(farm.api.read().here,'beds');
  assert.equal(farm.api.command(harvest,1),'');
  assert.equal(farm.api.command(Bruma,2),'');
  visit(p.x-26,p.z-7);
  assert.equal(farm.api.mount(0),'');
  for(let i=1;i<30;i++)tick(500+i*50);
  assert.ok(farm.riding);
  farm.action('lever',true);
  for(let i=1;i<30;i++)tick(2100+i*50);
  assert.ok(!farm.riding);
  farm.reset();connected={serverTime:()=>70000} as unknown as RoomClient;
  villas.enter(connected,2);tick(4000);
  assert.equal(farm.api.read().seat,2);
  assert.equal(farm.api.read().farm!.carrots,6);
  farm.reset();connected=null;villas.enter(null,0);tick(4600);
  assert.deepEqual(wallet.farm,account().farm);
  assert.equal(farm.api.read().town.credit,22000);
});

test('Dos clientes independientes por el transporte de sala comparten huerto, cepillo y montura',async t=>{
  const db=createClient({url:':memory:'});t.after(()=>db.close());
  const saves=storage(t),service=createRoomService(db,Date.now);
  const point=address(0,0);
  let ms=100;
  async function connect(n:number){
    const auth={token:String(n).repeat(64),connection:String(n).repeat(24),ip:'192.0.2.18'};
    const joined=await service({action:n===1?'create':'join',invite:'f'.repeat(48),nickname:n===1?'Luis':'Ada',
      pose:{x:point.x,z:point.z,y:0,yaw:0,pitch:0,action:0},avatar:{kind:0,color:2},rtc:false,connection:auth.connection},auth) as RoomReply;
    const {id,playerId}=joined,seat=joined.peers.find(o=>o.id===playerId)!.seat;
    const scene=new Scene(),ground=new Ground([]),body=bodyAt(point.x,point.z),relay=new Arena();
    const base=foundations(JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8')),ground);
    base.focus(point.x,point.z);
    saves.value='';
    const wallet=account();wallet.welcomeCredit();play(wallet,buy);play(wallet,Bruma);
    if(n===1)play(wallet,Canelo);
    let data=saves.value,frame=0,peers:Player[]=[];
    const room={id,playerId,serverTime:()=>70000,play:(event:FarmEvent)=>assert.ok(relay.send(event))} as unknown as RoomClient;
    const villas=homes(scene,ground,wallet,body,()=>{},()=>{});
    villas.enter(room,seat);
    const farm=createFarm({scene,ground,body,mobile:n===2,wallet,villas,room:()=>room,players:()=>peers,
      sound:()=>{},notify:()=>{},rain:()=>false,panel:()=>true,available:()=>true,mounted:()=>{},
      serviceCar:()=>undefined,visit:async()=>undefined});
    t.after(()=>{farm.dispose();villas.dispose();});
    async function sync(){
      const turns=relay.request();
      const pose={x:body.x,y:body.y,z:body.z,yaw:0,pitch:0,action:farm.actionCode??0};
      const result=await service({action:'sync',id,connection:auth.connection,revision:0,frame:++frame,pose,turns},auth) as RoomReply;
      relay.ack(turns);
      peers=result.peers.filter(o=>o.id!==playerId);
      for(const peer of result.peers)if(peer.id!==playerId)relay.receive(peer,peer.turns);
      saves.value=data;
      for(const {from,seat,event} of relay.read()??[])if(event.kind==='farm')farm.receive(from,seat,event);
      farm.frame(.05,ms/1000,ms+=50,true,true);
      data=saves.value;
    }
    function checkRider(){
      const peer=peers[0],model=figure(peer.avatar,peer.seat,n===2),pose=peer.pose;
      try {
        assert.ok(farm.peer(model,peer.id,peer.seat,pose,pose,.05,ms/1000,true));
        assert.ok(model.root.visible&&model.root.position.y>pose.y+1.4);
        assert.ok(farm.obstacles().some(h=>h.mounted&&h.x===pose.x&&h.z===pose.z));
      } finally {model.dispose();}
    }
    return {playerId,seat,body,farm,api:farm.api,sync,wallet,checkRider,
      exit:()=>service({action:'leave',id,connection:auth.connection},auth)};
  }
  const a=await connect(1),b=await connect(2);
  const exchange=async()=>{await b.sync();await a.sync();await a.sync();await b.sync();};
  await exchange();
  const visit=()=>b.api.read().guests.find(g=>g.id===a.playerId)!;
  const shared=()=>visit().state!;
  assert.notEqual(a.seat,b.seat);
  assert.equal(shared().stages[0],'ready');
  assert.ok(visit().here&&!visit().nearBeds);
  Object.assign(b.body,gardenDoor(0,a.seat));
  assert.ok(visit().nearBeds);
  assert.equal(b.api.help(a.playerId,'harvest',0,shared().revision),'');
  await exchange();
  assert.match(b.api.read().note,/permiso/);
  for(const flag of [1,2,4])assert.equal(a.api.grant(b.playerId,flag),'');
  await exchange();
  assert.equal(shared().grants[b.seat],7);
  for(let i=0;i<2;i++)assert.equal(b.api.help(a.playerId,'harvest',0,shared().revision),'');
  await exchange();
  assert.equal(a.wallet.farm!.carrots,6);
  assert.equal(b.wallet.farm!.carrots,0);
  assert.equal(shared().stages[0],'bare');
  assert.equal(shared().last[0],'Ada');
  Object.assign(b.body,boxDoor(0,a.seat,0));
  assert.deepEqual(visit().nearHorse,[0]);
  assert.equal(b.api.help(a.playerId,'brush',0,shared().revision),'');
  await exchange();
  assert.ok(shared().horses[0].brushed);
  assert.equal(b.api.help(a.playerId,'ride',0,shared().revision),'');
  await exchange();
  assert.ok(b.farm.riding,b.api.read().note);
  assert.equal(a.api.read().myHorses[0].rider,b.seat);
  assert.match(a.api.mount(0),/paseo/);
  Object.assign(a.body,boxDoor(0,a.seat,1));
  assert.equal(a.api.mount(1),'');
  assert.equal(a.api.grant(b.playerId,4),'');
  await exchange();
  a.checkRider();b.checkRider();
  a.farm.leave();
  assert.ok(b.farm.riding,'Revocar no tira a un jinete en marcha');
  assert.equal(shared().grants[b.seat],3);
  for(let i=0;i<21;i++)b.farm.frame(.05,ms/1000,ms+=50,true,true);
  b.farm.action('lever',true);
  for(let i=0;i<21;i++)b.farm.frame(.05,ms/1000,ms+=50,true,true);
  await exchange();
  assert.ok(!b.farm.riding);
  assert.equal(a.api.read().myHorses[0].rider,-1);
  assert.equal(b.api.help(a.playerId,'ride',0,shared().revision),'');
  await exchange();
  assert.ok(!b.farm.riding);
  assert.match(b.api.read().note,/permiso/);
  assert.equal(a.api.grant(b.playerId,4),'');
  await exchange();
  assert.equal(b.api.help(a.playerId,'ride',0,shared().revision),'');
  await exchange();
  assert.ok(b.farm.riding);
  await a.exit();await b.sync();
  assert.ok(!b.farm.riding);
  assert.equal(b.wallet.farm!.horses.length,1);
});
