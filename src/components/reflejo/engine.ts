import {entranceMs,streetOpening} from './preload';
import {appleHandheld,RendererStartError,visibleTime} from './access';
import {streetPreview} from './street-preview';
import {wetContact} from './weather-contact';
import {bromas} from './bromas';
import {pueblo} from './pueblo';
import {recycle as recycleChair} from './pistas-formas';
import {silla,monobloc} from './verbena/silla';
import {barrio} from './verbena/social';
import {barrio as distritoVivo} from './barrio/distrito';
import {festivales} from './barrio/verbena';
import {printStory} from './barrio/hemeroteca';
import {hospital,hospitalDeCampana} from './emergencias/hospital';
import {exhibicion} from './exhibicion';
import {brigada} from './pueblo/brigada';
import {newsroom} from './verbena/news';
import type {TownCue} from './verbena/guion';
import {living} from './casa/living';
import {rescate} from './emergencias';
import {homes} from './casa/world';
import {createFarm} from './farm';
import {world as housePoint,address as homeAddress} from './casa/plan';
import {feria} from './fiesta';
import {townCars,extraCars} from './traffic/avenues';
import {neighbours} from './vega/neighbours';
import {extension} from './vega';
import {heroes,tilt,type HeroEvent} from './heroes';
import {projectileContact} from './heroes/contact';
import {metro} from './metro';
import {commuters} from './commuters';
import {roadTraffic} from './traffic';
import {trafficParts} from './traffic/route';
import {hunting} from './hunt/game';
import {inventory} from './inventory';
import type {Fish} from './pesca-reglas';
import {pesca} from './pesca';
import {canoas} from './canoa';
import {discoteca} from './vega/discoteca';
import {pistas} from './pistas';
import {terrazas} from './terrazas';
import {coverPing} from './war/cover-ping';
import {tennis,nearCourt} from './tennis';
import {StreetInbox,validHold} from './network/street';
import {powers,atCouncil,momentum} from './powers/catalog';
import {oddities} from './powers/throws';
import {outfit} from './powers/outfit';
import {company,theatreClue} from './verbena/compania';
import {towYard} from './vehicles/depot';
import {depot,atDepot} from './vehicles/depot-site';
import {cruise} from './vehicles/cruise';
import {buttons} from './war/buttons';
import {ally} from './war/ally';
import {warKeys,type WarAction} from './war/rules';
import {combatKeyboard,combatMovement,combatPosture,postureKeys,postureMask} from './posture';
import {markers,rendezvous,mapArrival,insidePeer} from './rendezvous';
import {booking} from './fare';
import {paseantes} from './paseantes';
import {cableway} from './poniente/ride';
import {waterAt} from './geography';
import * as T from 'three';
import { district } from './expansion';
import {withMotorcycles} from './vehicles/motorcycles';
import type { Place } from './city';
import { mechanisms } from './city/motion';
import { wing } from './figures/wing';
import { figure, effects, glazes } from './figures';
import { controlAt, lock } from './bridge';
import {localPerformance,passengerPerformance,remotePerformance} from './figures/performance';
import {registerLayout} from './network/client';
import {gantries} from './gantries';
import {lockedMouse,lookKeys,viewSampler} from './gaze';
import {controlsClock} from './input';
import {walkingClock,targetSpeed,maxCatchUp} from './locomotion';
import { bodyAt, Ground, clamp, works, dist, sea } from './ground';
import { workshop } from './workshop';
import { press } from './press';
import { theatre } from './projection';
import { boots,prints } from './prints';
import { instrument } from './sound';
import { lights,footprints } from './lamps';
import { shower } from './rain';
import {pointerSpace} from './landscape';
import {addresses} from './doors';
import type {Showcase} from './salons';
import type {Exhibit,ExhibitCommand} from './controls';
import type {CarEdit} from './controls';
import {foreman,distanceToShop} from './vehicles/custom/foreman';
import {models,order,type Tuning} from './vehicles/custom/catalog';
import {account} from './vehicles/account';
import {forecourt as dieselStation} from './vehicles/fuel';
import {radar} from './jobs/radar';
import {driving,driveKeys} from './vehicles/driving';
import {qualifies} from './vehicles/licence';
import {crossings} from './paseantes/crossings';
import {checkpoint,readBookmark} from './checkpoint';
import {addresses as valleyAddresses,getValley,valleyReady} from './vega/data';
import {shift,sites,atMarket} from './jobs/shift';
import {chase} from './jobs/chase';
import {uniformKit} from './jobs/uniform';
import {compatibleSave} from './network/layout';
import {compactPose} from './network/movement';
import {ROOM_VERSION} from './network/wire';
import { fittingRoom } from './fitting';
import { gauntlets } from "./gauntlets";
import {reflectionLayer} from './shopglass';
import { photometry } from './photometry';
import { coast } from './coast';
import { structures } from './materials';
import { commands, menus, type Action, type Hooks, type Engine, type View, type Avatar, type Player, type Pose, type RoomClient } from './controls';
import {reliefBudget} from './parallax';
import {defaultFov,fieldOfView,walkingLens,drivingLens,scopeLens} from './lens';
import { cinemaBudget,graphicsController,renderPlan,scenePixelLimit,sceneSurface } from './graphics';

type Visitor={
 seatProp?:T.Group;
 weapon?:ReturnType<typeof ally>;
 model:ReturnType<typeof figure>;wing:ReturnType<typeof wing>;avatar:Avatar;seat:number;
 last:Pose;soles:ReturnType<typeof boots>;
};
const signalColor=(avatar:Avatar)=>glazes[avatar.color].color;
const between=(angle:number)=>Math.atan2(Math.sin(angle),Math.cos(angle));
const tmp=new T.Vector3(),right=new T.Vector3();
const axis=new T.Vector3(0,1,0);

export function open(canvas:HTMLCanvasElement,initial:Avatar,origin:string,hooks:Hooks):Engine {
 const apple=appleHandheld(navigator);
 const lightEntry=apple||!!hooks.lightweight;
 const touch=navigator.maxTouchPoints>0 || window.matchMedia('(pointer:coarse)').matches;
 const mobile=apple||touch||canvas.clientWidth<660;
 const graphics=graphicsController(mobile,hooks.preferences);
 let fov=fieldOfView(hooks.fov??defaultFov);
 const scene=new T.Scene();
 // The 8K preset supersamples the scene itself. Avoid keeping a second
 // multisampled copy of that entire image on the browser's default surface.
 const renderer=(()=>{
  try {
   return new T.WebGLRenderer({canvas,antialias:!lightEntry&&graphics.current().target!==4320,alpha:false,powerPreference:'high-performance',preserveDrawingBuffer:false});
  }catch(cause){throw new RendererStartError(cause)}
 })();
 const gl=renderer.getContext();
 const gpuInfo=gl.getExtension('WEBGL_debug_renderer_info');
 const software=!!gpuInfo&&/swiftshader|llvmpipe|software rasterizer/i.test(gl.getParameter(gpuInfo.UNMASKED_RENDERER_WEBGL));
 // A CPU WebGL implementation can stall for seconds during a bulk shader
 // compile. Feed it visible objects only, as on a memory-limited device.
 const limitedEntry=lightEntry||software;
 renderer.outputColorSpace=T.SRGBColorSpace;
 renderer.toneMapping=T.ACESFilmicToneMapping;
 renderer.toneMappingExposure=1.08;
 renderer.shadowMap.enabled=true;
 renderer.shadowMap.type=T.PCFShadowMap;
 const camera=new T.PerspectiveCamera(63,1,.055,835);
 scene.add(camera);
 const preview=streetPreview(renderer,scene,camera,limitedEntry);
 const film=photometry(renderer,mobile,protectBuffer,!!hooks.lightweight);
 const coastLine=coast(scene,renderer,mobile);
 const dressing=fittingRoom(scene);
 const city=district();
 let start=city.places.find(o=>o.project===origin)??city.places.find(o=>o.id==='estudio')??city.places[0];
 const directory=addresses(city);
 let gallery:Showcase|undefined,request=0;
 let exhibit:Exhibit={id:'',active:false,detail:false,ready:false};
 const venue=()=>flying||driver.driving?undefined:body.x>350?valley.facing(body,yaw):directory.facing(body,yaw);
 function leaveShop(){
  request++;
  gallery?.dispose();gallery=undefined;
 }
 function shop(id:string){
  if(road.wanted||road.detained){hooks.notify('No puedes entrar durante la persecución');return}
  const point=directory.doors.find(d=>d.point.project===id)?.point;
  if(!point)return;
  leaveShop();
  const version=request;
  if(view==='map'||view==='boutique'||view==='cover'||view==='pause'){move(point);stamp=0;ui(performance.now())}
  const branch=valley.facing(body,yaw);
  exhibit={id,branch:branch?.project===id?branch:undefined,active:false,detail:false,ready:false};
  hooks.store(exhibit);
  hooks.panel('boutique');
  sound.hit('swoop',-.2,.6);
  void import('./salons').then(({showcase})=>{
   if(disposed||request!==version||view!=='boutique')return;
   gallery=showcase(renderer,scene,mobile,id,film.draw);
  }).catch((e)=>{
   if(disposed||request!==version)return;
   console.error(e);
   exhibit={...exhibit,error:true};
   hooks.store(exhibit);
  });
 }
 function interact(cmd:ExhibitCommand){
  if(view!=='boutique'||!gallery||!exhibit.ready)return;
  if(cmd==='court'&&exhibit.id==='zonasport'){hooks.panel('play');enterCourt();return}
  if(cmd==='equip'){equip(exhibit.id);return}
  if(cmd==='closer'||cmd==='wider'){gallery.zoom(cmd==='closer'?-.12:.12);return}
  if(cmd==='reset')gallery.reset();
  exhibit={...exhibit,active:cmd==='toggle'?!exhibit.active:cmd==='reset'?false:exhibit.active,detail:cmd==='detail'?!exhibit.detail:cmd==='reset'?false:exhibit.detail};
  gallery.adjust(exhibit.active,exhibit.detail);
  hooks.store(exhibit);
  sound.hit(cmd==='toggle'?'wood':'swoop',.08,.54);
 }
 const originalParts=[...city.parts,...works(),...trafficParts(),...townCars()];
 const ground=new Ground([...withMotorcycles(originalParts),...extraCars()]);
 registerLayout(ground.pieces,originalParts);
 const lamps=lights(scene,ground);
 const soot=footprints(scene,ground);
 const trails=prints(scene,ground,mobile),sole=boots();
 const drizzle=shower(scene,ground,mobile);
 // Texture decode, shader compilation and GPU transfers are independent.
 // A slow or unreachable optional file cannot trap the visitor on the cover.
 let complete=false,programs=false,firstPaint=false;
 let progress=.16;
 const began=performance.now();
 function report(stage:number,fraction:number){
  progress=Math.max(progress,fraction);hooks.progress?.(stage,progress);
 }
 const loading=new T.LoadingManager();
 loading.onProgress=(_url,loaded,total)=>{
  if(!disposed&&!started&&!complete)report(1,.16+.49*loaded/Math.max(1,total));
 };
 loading.onLoad=()=>{complete=true};
 report(1,.16);
 const blocks=structures(scene,ground,Math.min(renderer.capabilities.maxTextureSize,limitedEntry?2048:Infinity),loading,limitedEntry);
 coastLine.atlas(blocks.atlasSet,blocks.canopy);
 const sound=instrument(ground);
 // Keep optional audio out of the texture and geometry allocation burst.
 // In recovery individual takes are still fetched on demand by the bank.
 function warmVoices(){
  if(hooks.lightweight)hooks.voiceProgress?.(1);
  else void sound.voices.preload(value=>hooks.voiceProgress?.(value),apple?1:mobile?2:5);
 }
 if(!apple)warmVoices();
 const valley=extension(scene,ground,mobile,blocks,sound,renderer,!!hooks.lightweight,apple);
 const carsAbove=cableway(scene,ground,blocks);
 const ornaments=mechanisms(ground,blocks);
 const bridge=lock(scene,ground,blocks);
 const sparks=effects(scene);
 const visitors=neighbours(scene,ground,mobile,sound);
 const crowd=paseantes(scene,ground,mobile,sound,blocks.irradiance);
 const body=bodyAt();
 const posture=combatMovement(body,ground),battleKeys=postureKeys();
 const lockMovement=combatKeyboard((navigator as Navigator&{keyboard?:Parameters<typeof combatKeyboard>[0]}).keyboard);
 const trains=metro(ground,blocks,sound,scene),passenger=trains.passenger;
 const commutersView=commuters(scene,ground,mobile);
 const ride=roadTraffic(scene,ground,mobile,sound,blocks.probe);
 const fare=booking(ground,city.places,sound,p=>{cancel();move(p);if(p.y&&p.y>24)pitch=-.198;stamp=0});
 const journey=walkingClock(body,ground),stance=journey.sample;
 const movie=theatre(scene,ground,renderer,mobile);
 const printer=city.places.find(p=>p.id==='imprenta');
 const bells=ground.pieces.filter(o=>['cone','bell'].includes(o.part.shape??'')&&Math.abs(o.part.x+37.4)<4.5&&Math.abs(o.part.z-74.78)<4);
 const pressBed=ground.pieces.find(o=>Math.abs(o.part.x+46.03)<.07&&Math.abs(o.part.z-25.93)<.05&&Math.abs(o.part.y-1.34)<.05);
 const cinema=city.places.find(p=>p.id==='cine');
 const heldCivilian=()=>visitors.grasp.person?visitors.grasp:crowd.grasp.person?crowd.grasp:undefined;
 const walkers={
   impact(...args:Parameters<typeof crowd.impact>){return args[0].x>350?visitors.impact(...args):crowd.impact(...args)},
   trace(...args:Parameters<typeof crowd.trace>){return args[0].x>350?visitors.trace(...args):crowd.trace(...args)}
 };
 const hitPeople=projectileContact(walkers,(...args):boolean=>!!room&&duel.bump(...args));
 const workshopView=workshop({scene,ground,blocks,sparks,sound,body,crowd:walkers,valley,strikeWall,hitPeople,record:(point,parts,count)=>movie.take(point,parts,count,body),commit:c=>room?.change(c),notify:hooks.notify});
 const gantry=gantries({ground,blocks,body,sound,workshop:workshopView,send:c=>room?.change(c),notify:hooks.notify});
 const here=new T.Vector3(),target=new T.Vector3(),direction=new T.Vector3();
 const framePos=new T.Vector3(),cleanDir=new T.Vector3();
 const remote=new Map<string,Visitor>();
 function crash(point:T.Vector3,radius:number,energy:number,piece:import('./ground').Piece){
   if(piece.id>=0)return workshopView.crash(point,radius,energy,piece);
   const broken=valley.crash(piece.part,point,radius,energy);
   if(!broken.length)return 0;
   piece.dead=true;
   room?.change({kind:'break',ids:broken.map(String)});
   sparks.burst(point,piece.part.color,'break',energy);
   sound.emit(piece.part.surface==='steel'?'alloy':'fracture',point,.76,.98);
   return broken.length;
 }
 function strikeWall(point:T.Vector3,radius:number,energy:number,piece:import('./ground').Piece):number{
   if(piece.dead)return 0;
   if(piece.id>=0)return workshopView.fracture(point,radius,energy,piece);
   if(piece.part.group!=='vega-casa')return crash(point,radius,energy,piece);
   const broken=valley.strike(piece.part,point,radius,energy);
   if(broken.length)room?.change({kind:'break',ids:broken.map(String)});
   return broken.length;
 }
 const roadHits=crossings(ground,body,crash,()=>valley.ambient(),strikeWall);
 crowd.road(roadHits);visitors.road(roadHits);
 visitors.onStrike((x,z)=>{
   if(!roadHits.bat(x,z))return false;
   jump=coyote=0;
   sound.emit('impact',undefined,.81,.82);
   return true;
 });
 const driver=cruise({
  ride,scene,mobile,ambient:valley,workshop:{crash},
  body,ground,blocks,sound,room:()=>room,notify:hooks.notify,
  active:()=>!disposed&&view==='play'&&!pastime()&&!war&&!preparing&&!flying&&!carsAbove.riding()&&!gantry.current&&!fare.travelling,
  changed(angle,elevation){
   cancel();third=false;flying=false;gesture=flash=restore=0;boom=-1;
   yaw=angle;pitch=elevation;stamp=0;camera.near=.055;
   if(workshopView.carrying)workshopView.restore(camera.position,direction);
   Object.assign(sole,boots());journey.snap();
  }
 });
 const wallet=account();
 wallet.welcomeCredit();
 driver.configureGarage(wallet,()=>rain);
 const villas=homes(scene,ground,wallet,body,(k,x,z)=>sound.voices.pet(k,x,z),hooks.notify,blocks.sunset);
 const diesel=dieselStation(scene,body,camera,wallet,driver.lastCar,hooks.notify,driver.tanks);
 const road=driving({custody:place=>{
  if(!valleyReady()||war)return false;
  cancel();fare.reset();valley.focus(place.x,place.z,place.y);
  move(room?mapArrival(ground,place,seat):place);
  stamp=0;return true;
 },ambient:()=>valley.ambient(),withdraw:id=>valley.withdrawAmbient(id),focus:(x,z)=>valley.focus(x,z),scene,ground,mobile,body,driver,wallet,sound,notify:hooks.notify,probe:blocks.probe});
 const chaseJob=chase(scene,ground,driver,mobile,blocks.probe);
 const speedCheck=radar(scene,ground,()=>valley.ambient());
 const jobs=shift(body,driver,wallet,chaseJob,hooks.notify,()=>hooks.panel('pack'),speedCheck);
 const clinica=hospitalDeCampana(scene,ground,body,mobile,hooks.notify,()=>sound.hit('bell'),()=>wallet.rewardService(160));
 const crew=brigada(scene,ground,body,valley,mobile,hooks.notify,()=>sound.hit('restore'));
 const news=newsroom(villas,sound.voices.townLine,s=>{
  printStory(s.title,s.place,s.photo);
  if(s.cue==='newsPolice'||s.cue==='newsCrash')village.remember(s.cue,body.x,body.z);
  if(s.cue==='newsCrash')room?.story?.('destrozos');
  if(s.cue==='newsTaxi')room?.story?.('taxi');
  if(s.cue==='newsWedding')room?.story?.('boda');
  if(s.cue==='newsHome')room?.story?.('fiesta');
 });
 let phoneUntil=0,maskUntil=0;
 function talk(cue:TownCue,x?:number,z?:number,line?:string,actor?:{speaking:boolean;opening:number}){
  sound.voices.townLine(cue,x,z,line,actor);news.note(cue);
  village.remember(cue,x,z);
 }
 const village=pueblo(scene,ground,body,driver,wallet,mobile,hooks.notify,talk);
 const clothes=uniformKit(camera);
 let swing=0;
 const travel=controlsClock(),mouse=lockedMouse(),arrows=lookKeys(),aim=viewSampler();
 const lifetime=new AbortController();
 const {signal}=lifetime;
 let player=initial,seat=0;
 let hands=gauntlets(camera,player,mobile,blocks.light.sheet);
 let local=figure(player,seat,false,blocks.light.sheet);
 let sail=wing(player);scene.add(sail.root);
 let flying=false,boost=0,flightAge=0,bank=0;
 scene.add(local.root);
 let room:RoomClient|null=null;
 const reactions=new Map<string,{time:number;ux:number;uz:number}>();
 function react(event:HeroEvent){
   if(event.kind!=='throw'&&event.kind!=='punch'&&event.kind!=='bump')return;
   const d=Math.hypot(event.x,event.z)||1;
   reactions.set(event.to,{time:elapsed,ux:event.x/d,uz:event.z/d});
 }
 const duel=heroes(ground,body,event=>{react(event);room?.play(event)},hooks.notify,{wall:roadHits.wall,walker:(...args)=>hitPeople(...args,true)});
 const knockDir=new T.Vector3();
 function peerStrike(from:T.Vector3,to:T.Vector3,v:T.Vector3,pad:number){
   if(!room)return false;
   const length=knockDir.subVectors(to,from).length();
   return length>.001&&duel.bump(from,knockDir.normalize(),length,v.length(),pad);
 }
 visitors.onThrown(peerStrike);crowd.onThrown(peerStrike);
 const sport=pistas(scene,ground,mobile,sound);
 const club=discoteca(scene,ground,mobile,sound,valley.clubOpen);
 const patio=terrazas(scene,ground,mobile,sound,club.ready);
 const hunt=hunting({scene,camera,ground,mobile,body,wallet,sound,room:()=>room,notify:hooks.notify});
 const gunButtons=buttons((name,down)=>{
  if(hunt.active)act(name==='scope'?'grab':'pulse',down);
  else combat(name,down);
 });
 let landing:Fish|undefined;
 const canoe=canoas(scene,ground,mobile,sound,()=>player,camera);
 const fishing=pesca(scene,ground,mobile,sound,{
  gear:()=>wallet.gear,boat:()=>canoe.active?canoe.eye:undefined,
  catch(fish){landing=fish;stamp=0;sound.voices.event('fish')},
 });
 function resolveFish(keep:boolean){
  if(!landing||view!=='play')return;
  if(keep&&!wallet.catchFish(landing)){hooks.notify('Mochila llena · Libera un hueco o suelta el pez');return}
  room?.story?.('pesca');landing=undefined;stamp=0;fishing.resolve(keep);
  hooks.notify(keep?'Pez guardado en la mochila':'Devuelto al agua');
 }
 function boatFish(){
  if(view!=='play'||!canoe.active||fishing.active)return;
  const facing=fishing.start(body,yaw);
  if(facing){cancel();third=false;aim.clear();yaw=facing.yaw;pitch=facing.pitch;stamp=0}
  else hooks.notify('Acércate a aguas abiertas para lanzar la caña');
 }
 const responseTeam=rescate(scene,ground,driver,sound,mobile);
 const lab=exhibicion(scene,mobile,sound,hooks.notify,()=>room);
 const fair=feria(scene,ground,mobile,sound,(amount)=>wallet.rewardService(amount),hooks.notify,()=>room);
 const coverMark=coverPing(scene,ground,()=>room,hooks.notify);
 const pranks=bromas({scene,ground,body,camera,driver,room:()=>room,notify:hooks.notify,talk});
 const social=barrio({scene,mobile,body,houses:villas,connection:()=>room,players:()=>people,notify:hooks.notify,talk,noise:road.noise,verse:sound.voices.verse,review:true,editing:()=>view==='house'});
 const lawn=silla(scene,ground,body,()=>valley.ambient(),talk);
 const life=living(villas.sites,body,{save:villas.save,home:()=>wallet.house,owner:villas.own,angle:()=>yaw,pitch:()=>pitch,
  talk,scene,ground,stealRadar:road.stealRadar,say:hooks.notify,menu:hooks.panel,pet:(k,x,z)=>sound.voices.pet(k,x,z),hit:k=>sound.hit(k,0,.32)});
 const activities=[fishing,canoe,sport,patio,fair,life,lawn,lab];
 const pastime=()=>activities.find(g=>g.active);
 const farmAvailable=()=>!jobs.site&&!war&&!preparing&&!courtSide&&!pastime()&&!hunt.active&&!flying&&!driver.driving&&!passenger.active&&!carsAbove.riding()&&!fare.travelling&&!gantry.current&&!duel.heldBy&&!duel.holding&&!duel.thrown&&!road.wanted&&!road.detained&&!body.swimming&&!workshopView.carrying&&!heldCivilian();
 const manageFarmCar:Engine['serviceCar']=(id,action,value,bay)=>{
   if(view!=='farm'||!farmAvailable()||farm.riding)return 'Ahora no puedes gestionar el coche';
   const base=farm.garage;
   if(!base||bay!==undefined&&![0,1].includes(bay))return 'Compra una finca para usar este garaje';
   const slot=bay===undefined?undefined:{...base,x:base.x+4*bay,y:.12};
   if(slot&&Math.hypot(body.x-slot.x,body.z-slot.z)>70)return 'Ve primero a tu finca';
   const problem=driver.manageCar(id,action,value,slot);
   if(!problem){stamp=0;if(!room)save()}
   return problem;
 };
 const farm=createFarm({
   scene,body,ground,mobile,wallet,villas,room:()=>room,players:()=>people,
   sound:sound.hit,dusk:blocks.sunset,rain:()=>rain,notify:hooks.notify,
   available:farmAvailable,panel:()=>view==='farm',serviceCar:manageFarmCar,
   mounted(heading){
     cancel();yaw=heading;pitch=-.165;third=true;boom=-1;jump=coyote=0;
     journey.snap();hooks.panel('play');stamp=0;
   },
   async visit(place){
     if(war||preparing||road.wanted||road.detained)return 'Espera a que termine la actividad';
     const client=room;
     if(place.x>350)try{await getValley()}catch{return 'No se ha podido abrir el mapa'}
     if(disposed||view!=='farm'||client!==room||war||preparing)return 'La partida ha cambiado';
     fare.reset();move(place);pitch=-.103;hooks.panel('play');return;
   },
 });
 valley.watchHorses(farm.obstacles);
 function offer(){
  if(!body.grounded||war||preparing||courtSide||passenger.active||driver.driving||flying||gantry.current||carsAbove.riding()||fare.travelling||duel.heldBy||duel.holding||duel.thrown||workshopView.carrying||heldCivilian())return;
  if(body.swimming)return canoe.cue(body)?canoe:undefined;
  return canoe.cue(body)?canoe:activities.find(g=>g.cue(body));
 }
 let sitting=0;
 const chair=new T.Vector3();
 function leaveActivity(){
  for(const g of activities)if(g.active)g.stop();
  hunt.stop();landing=undefined;sitting=0;stamp=0;
 }
 const troupe=company(scene,ground,body,()=>room,hooks.notify,news.theatre);
 const tow=towYard(scene,ground);
 function waitingCar(){
  if(!atDepot(body)||driver.driving||road.wanted||war||flying||driver.passenger)return;
  return wallet.titles.find(t=>t.depot);
 }
 const court=tennis(scene,event=>room?.play(event));
 const athletes=new Map<number,typeof local>();
 let courtSide=0;
 function setEnd(){
  const place=court.start(seat);
  if(!place.side){exitCourt();hooks.notify('La pista está ocupada');return}
  courtSide=place.side;
  move({...start,...place,y:.161},true);
  third=true;pitch=-.115;
  room?.sendPose(pose());
 }
 function enterCourt(){
  if(!room)hooks.notify('Seis saques · apunta al círculo y golpea');
  if(workshopView.carrying)workshopView.restore(camera.position,direction);
  cancel();undress();fare.reset();passenger.reset();court.join(seat);setEnd();stamp=0;
 }
 function exitCourt(){
  if(!courtSide&&!court.status().active)return;
  court.leave();courtSide=0;charge=-1;third=false;stamp=0;
 }
 function receiveGame(){
  if(!room)return;
  const nearby=people;
  duel.sync(room.playerId,nearby);
  const hits=room.turns();
  if(hits)for(const {event,from,seat:n} of hits){
   if(event.kind==='cover'){if(war&&war.panel().time>0)coverMark.receive(event);continue}
   if(event.kind==='bells'){fair.receive(event);continue}
   if(event.kind==='contact'){driver.contact(from,event);continue}
   if(event.kind==='company'){troupe.receive(event);continue}
   if(war||preparing)continue;
   if(event.kind==='farm'){farm.receive(from,n,event);continue}
   if(event.kind==='broma'){pranks.receive(from,n,event);continue}
   if(event.kind==='vecinos'){social.receive(from,n,event);continue}
   if(event.kind==='hunt'){hunt.receive(n,event);continue}
   if('to' in event){
    if(event.to!==room.playerId){react(event);continue}
    if(farm.riding||passenger.active||driver.driving||carsAbove.riding()||gantry.current||fare.travelling||courtSide||pastime()||hunt.active||view!=='play'){
     if(event.kind==='grab')room.play({...event,kind:'drop',to:from});
     continue;
    }
    if(duel.receive(from,event)){
     charge=-1;
     if(event.kind==='punch'||event.kind==='throw'||event.kind==='bump'){
      sound.hit('swoop',0,.82,.78);flash=.15;flying=false;
     }
    }
   }else court.receive(n,event);
  }
  if(courtSide){
   const status=court.status();
   if(!status.side&&status.active){exitCourt();hooks.notify('La pista está ocupada')}
   else if(!status.active){courtSide=0;third=false}
   else if(status.side&&courtSide!==status.side)setEnd();
   else if(!nearCourt(body))exitCourt();
  }
 }
 let war:ReturnType<typeof import('./war/battle').battle>|undefined;
 let preparing=false,attemptAt=0;
 function battleFocus(){
  lockMovement(!!war&&!war.dead&&view==='play'&&!!document.fullscreenElement);
 }
 document.addEventListener('fullscreenchange',battleFocus,{signal});
 function finishBattle(){
  if(war){
   const low=posture.bits;
   posture.reset();
   if(low&&!ground.safe(body)){ground.reconcile(body);journey.snap()}
   lockMovement(false);
  }
  war?.dispose();war=undefined;camera.near=.055;stamp=0;
 }
 function followBattle(){
  if(!room||preparing||attemptAt>performance.now())return;
  const {state}=room.squad();
  if(war?.match===state?.match)return;
  if(!state){
   if(war){finishBattle();hooks.notify('La sala vuelve al modo libre')}
   return;
  }
  attemptAt=performance.now()+2200;
  void mode(true,state).then(ok=>{
   if(!ok||!room||war?.match!==state.match)return;
   if(view!=='play'&&view!=='arrival')hooks.panel('play');
   hooks.notify('Guerra en equipo · Vida compartida');
  });
 }
 async function mode(active:boolean,initial?:import('./war/protocol').SquadState){
  if(disposed||preparing)return false;
  const connection=room;
  if(connection&&!initial&&seat!==connection.squad().host){
   hooks.notify('El anfitrión elige el modo de juego');return false;
  }
  preparing=true;
  try{
   const battleMode=active?await import('./war/battle'):undefined;
   if(disposed||room!==connection)return false;
   if(room&&initial&&room.squad().state?.match!==initial.match)return false;
   if(room&&!initial&&seat!==room.squad().host)return false;
   cancel();village.reset();social.reset();farm.reset();
   jobs.finish();reactions.clear();
   const replay=!!war&&!!battleMode;
   finishBattle();
   if(!active&&room)room.lead(null);
   driver.exit(true);
   camera.near=active?.029:.055;
   if(battleMode){
    leaveActivity();exitCourt();court.clear();duel.clear();undress();gadgets.clear();fare.reset();passenger.reset();gantry.leave(true);carsAbove.leave(body);
    if((!room&&replay)||flying||body.swimming)move(start);
    if(room&&initial&&room.squad().host!==seat){
     const owner=room.sample(performance.now()).find(p=>p.seat===room?.squad().host);
     if(owner&&dist(owner.pose,body)>17)meet(owner.id);
    }
    if(workshopView.carrying)workshopView.restore(camera.position,direction);
    third=false;inspect=0;charge=-1;flash=gesture=restore=0;
    const coop=room?{room,seat,initial,peers:()=>people}:undefined;
    war=battleMode.battle({places:city.places,coop,scene,camera,mobile,ground,body,sound,tools:workshopView});
    battleFocus();
    sound.emit('clip',undefined,.54,1.12);
   }
   stamp=last=0;ui(performance.now());return true;
  }catch(error){
   console.error(error);hooks.notify('No se pudo cargar el modo. Vuelve a intentarlo.');return false;
  }finally{preparing=false}
 }
 function combat(name:WarAction,down=true){
  if(!war||view!=='play')return;
  if(name==='restore'&&down&&room&&war.panel().time>0&&coverMark.request(camera))return;
  war.command(name,down);stamp=0;
 }
 let people:Player[]=[];
 let view:View='cover';
 let entryClock:ReturnType<typeof visibleTime>|undefined,entryFrames=0,played=false;
 let entryAspect=0;
 // Project an existing landmark through the first playable view. The flare
 // remains a compositor layer and never requires a second scene render.
 function placeEntryLight(){
  if(entryAspect===camera.aspect)return;
  entryAspect=camera.aspect;
  const at=valleyReady()?.plazas[1]?.at;
  let x=50,y=49;
  if(at&&Math.hypot(body.x-at[0],body.z-at[1])<35){
   tmp.set(at[0],2.42,at[1]).project(camera);
   if(Math.abs(tmp.x)<.94&&Math.abs(tmp.y)<.85&&tmp.z<1){
    x=50+50*tmp.x;y=50-50*tmp.y;
   }
  }else if(start.project==='autos-rs-montijo'||nearest.project==='autos-rs-montijo'){
   let best=Infinity;
   for(const p of ground.pieces){
    if(!p.part.automobile||p.dead)continue;
    tmp.setFromMatrixPosition(p.matrix);
    if(tmp.distanceToSquared(camera.position)>40**2)continue;
    tmp.y+=.36;tmp.project(camera);
    const distance=Math.hypot(tmp.x,tmp.y);
    if(tmp.z>0&&tmp.z<1&&distance<.92&&distance<best){
     best=distance;x=50+50*tmp.x;y=50-50*tmp.y;
    }
   }
  }
  canvas.parentElement?.style.setProperty('--arrival-center',x.toFixed(2)+'% '+y.toFixed(2)+'%');
  canvas.parentElement?.style.setProperty('--arrival-glow',night?'#ffd39199':'#fff7cd');
 }
 let inspect=0,boom=-1,shoulder=1,buoyancy=0;
 const streetInbox=new StreetInbox();
 const reportCrash=(id:number)=>{if(driver.drivingId===id)driver.reportPedestrian(id)};
 visitors.onHit(hit=>room?.change({kind:'crowd',hits:[hit]}),id=>!room||driver.drivingId===id,reportCrash);
 crowd.onHit(hit=>room?.change({kind:'crowd',hits:[hit]}),id=>!room||driver.drivingId===id,reportCrash);
 let third=false,night=false,rain=false;
 let running=false,action=0,opening=0;
 let yaw=0,pitch=0,spin=0,bridgeLag=0;
 let charge=-1,cooldown=0,flash=0,restore=0,gesture=0,jump=0,coyote=0;
 let frame=0,last=0,stamp=0,elapsed=0;
 let started=false,disposed=false,fault=false,warmFrame=0;
 const events=festivales(scene,ground,mobile,()=>{if(view==='play')sound.emit('impact',undefined,.25,.48)});
 let lastWins=wallet.wins,railStory=false,greeting=1.75;
 const agenda=distritoVivo(scene,ground,body,wallet,driver,mobile,{
   room:()=>room,available:()=>!disposed&&view==='revista'&&!war,
   blocked:()=>!!(war||road.detained||road.wanted||passenger.active||gantry.current||farm.riding||fare.travelling||carsAbove.riding()||hunt.active||preparing||village.riding||flying||driver.duty||driver.taking||road.panel().race||courtSide||duel.heldBy||duel.thrown||pastime()&& !patio.active),
   headline:news.headline,assist:()=>responseTeam.call(body,true),save:()=>save(),
   move:place=>{cancel();fare.reset();undress();
    if(place.id.startsWith('vega-villa-'))villas.tour(Number(place.id.slice('vega-villa-'.length)));
    move(room&&seat>0?mapArrival(ground,place,seat):place);stamp=0},
   dinner:()=>{const facing=patio.start(body);if(facing){yaw=facing.yaw;pitch=facing.pitch;third=false;aim.clear();journey.snap()}}
 });
 // Only the opaque loading screen can use this smaller buffer. Allocate
 // the selected resolution once the playable street is actually present.
 const openingStreet=streetOpening(mobile||software);
 const sizeSurface=sceneSurface((w,h,ratio)=>renderer.setDrawingBufferSize(w,h,ratio));
 let resizePending=false;
 let nearest=start,range=0,deliverCar=false,stationVoiceAt=0;
 let cap=1,scale=0,pixelTarget=0,ultra8K=false,limited=false,failed8K=false;
 const bufferSide=Math.min(renderer.capabilities.maxTextureSize,gl.getParameter(gl.MAX_RENDERBUFFER_SIZE) as number);
 const viewport=gl.getParameter(gl.MAX_VIEWPORT_DIMS) as Int32Array;
 let capable:boolean|undefined;
 function supportsCinema(){
  if(capable!==undefined)return capable;
  const memory=(navigator as Navigator&{deviceMemory?:number}).deviceMemory;
  return capable=cinemaBudget(mobile,memory,software);
 }
 let pointer:{id:number;x:number;y:number;button:number;moved:number}|null=null;
 let panorama=0,orbitStart=0,orbitOrigin=0;
 let dolly=0,savedAngle=0,savedElevation=0;
 function steerLook(dx:number,dy:number,at:number,sample=false){
  if(driver.driving){driver.look(dx,dy);return}
  const before=pitch;
  yaw=between(yaw+dx);
  pitch=clamp(pitch+dy,-1.22,1.19);
  travel.turn(dx,pitch-before,at);
  if(sample)aim.push(dx,pitch-before,at);
 }
 const turn=(dx:number,dy:number,at=performance.now(),finger=touch)=>{
  if(!Number.isFinite(dx+dy+at))return;
  if(view==='boutique'){gallery?.turn(dx,dy);return}
  if(view==='fitting'){spin+=dx*.012;return}
  if(view==='postcard'){panorama+=dx*.009;pitch=clamp(pitch-dy*.005,-.89,.77);return}
  if(view!=='play')return;
  const gain=war?.zoom??hunt.zoom;
  steerLook(-dx*(finger?.0051:.00265)*gain,-dy*(finger?.0047:.0025)*gain,at,true);
 };
 // Keep the body in the shadow pass and reflected views while the player
 // looks through its eyes. Only writes to the main image are suppressed.
 let eyes=false;
 function prepareBody(root:T.Group){
  root.traverse(node=>{
   if(!(node instanceof T.Mesh))return;
   node.layers.enable(reflectionLayer);
   node.onBeforeRender=(_r,_s,lens,_geo,m)=>{
    if(eyes&&(lens===camera||body.swimming&&lens===coastLine.waterLens(camera))){m.colorWrite=false;m.depthWrite=false}
   };
   node.onAfterRender=(_r,_s,lens,_geo,m)=>{
    if(eyes&&(lens===camera||body.swimming&&lens===coastLine.waterLens(camera))){m.colorWrite=true;m.depthWrite=true}
   };
  });
 }
 prepareBody(local.root);
 const gadgets=oddities(scene,ground,workshopView,sound);
 let kit=outfit(local);
 let perk='',timer=0,mayor=false,since=0,applause=0,skating=0;
 let home:Place|undefined;
 function undress(){
  perk='';skating=timer=0;home=undefined;stamp=0;
 }
 function wardrobe(){
  const next={kind:((player.kind+1)%5) as Avatar['kind'],color:(player.color+3)%glazes.length};
  setCharacter(next,seat);room?.sendAvatar(next);hooks.wardrobe?.(next);
  third=true;sound.hit('bell');gesture=.54;
 }
 function equip(id:string){
  const power=powers[id];
  if(!power||war)return;
  hooks.panel('play');undress();
  if(id==='autoescuela-agora'||id==='autos-rs-montijo'){
   driver.summon(id==='autoescuela-agora'?'school':'kuga');
   hooks.notify(power.hint);return;
  }
  perk=id;
  if(id==='quality-homes')home={...nearest,x:body.x,y:body.y,z:body.z,yaw};
  if(id==='jdc-gallery')wardrobe();
  if(id==='toldos-noa')activate();
  if(id==='zonasport'||id==='granja-orea')third=true;
  const active=power.delay>0&&id!=='toldos-noa';
  hooks.notify((active&&!touch?'Z · ':'')+power.hint);
  sound.hit('restore',0,.28,1.14);
  stamp=0;
 }
 function activate(){
  const power=powers[perk];
  if(!power||timer>0||war||gantry.current||carsAbove.riding()||fare.travelling||driver.driving||body.swimming)return;
  timer=power.delay;
  if(!power.delay){undress();hooks.notify('Poder desactivado');return}
  switch(perk){
   case 'jdc-gallery':wardrobe();return;
   case 'colegio-santo-tomas':
    body.vy=15.9;body.grounded=false;flying=false;
    sparks.burst(tmp.set(body.x,body.y+.1,body.z),'#ffd273','jump',1.8);
    sound.hit('jump',0,.6,.77);return;
   case 'toldos-noa':
    if(!flying)act('flight');else{boost=1.28;body.vy=12;sound.hit('air')}return;
   case 'quality-homes':if(home){move(home);sound.hit('lift')}return;
   case 'f5-arquitectos':workshopView.build(tmp.set(body.x,body.y+1,body.z),16);return;
   case 'monopatinmonkey':skating=.67;sound.hit('swoop',0,.6,.63);return;
   case 'my-special-hair':
    for(let i=2;i<15;i+=3){
     const point=tmp.set(body.x-i*Math.sin(yaw),body.y+1,body.z-i*Math.cos(yaw));
     walkers.impact(point,3.8,1.28,direction);
     sparks.burst(point,'#ebe2ff','wave',.44);
    }
    sound.hit('air',0,.91,.76);return;
   case 'gonzalez-del-viejo':{
    const hit=ground.ray(camera.position,direction,11);
    workshopView.detonate(hit.point,3.85,.88,hit.item);sound.emit('impact',hit.point,.91,.57);break;
   }
   case 'panelex':{
    const hit=ground.ray(camera.position,direction,42);
    if(!hit.item){hooks.notify('Apunta a una fachada');timer=0;return}
    const at=hit.point.clone();
    for(let i=-1;i<4;i++){at.y=hit.point.y+i*1.94;workshopView.detonate(at,1.15,.42)}
    break;
   }
   default:{
    const eye=new T.Vector3(body.x,stance.eye+1.53,body.z);
    const hit=ground.ray(camera.position,direction,55);
    gadgets.cast(perk,eye,hit.point.sub(eye).normalize());
   }
  }
  flash=.25;
 }
 function street(dt:number,playing:boolean){
  if(playing){
   timer=Math.max(0,timer-dt);skating=Math.max(0,skating-dt);
   applause=Math.max(0,applause-dt);
  }
  const stand=!war&&!driver.driving&&!flying&&atCouncil(body);
  if(mayor!==stand){
   mayor=stand;since=0;
   if(!mayor)sound.stopBalcony();
   else if(playing){hooks.notify('¡Alcalde! Mira hacia la plaza.');third=true}
  }
  if(mayor&&playing&&since<3.6){
   since+=dt;
   if(since>=3.6&&applause<=0){
    sound.balcony();applause=18;gesture=1.37;
    hooks.notify('¡Viva Latech! · ¡Bravo, alcalde!');
   }
  }
  crowd.party(mayor?'mayor':perk==='los-leones-nuptiae'&&!war?'chase':'normal',body);
  kit.update(war||driver.driving||view==='fitting'?'':mayor?'mayor':perk,elapsed);
  if(!war)gadgets.update(playing?dt:0,elapsed,body);
 }
 function setCharacter(avatar:Avatar,id:number){
  if(avatar.kind===player.kind&&avatar.color===player.color&&id===seat)return;
  kit.dispose();local.dispose();
  player=avatar;seat=id;
  hands.dispose();hands=gauntlets(camera,player,mobile,blocks.light.sheet);
  sail.dispose();sail=wing(player);scene.add(sail.root);
  local=figure(player,seat,false,blocks.light.sheet);scene.add(local.root);prepareBody(local.root);kit=outfit(local);
 }
 function pose():Pose{
  if(farm.riding)return {x:body.x,y:body.y,z:body.z,yaw:farm.heading??yaw,pitch,action:farm.actionCode??0};
  const rest=life.placement??lawn.placement;
  if(rest&&!war)return {x:rest.x,y:rest.y,z:rest.z,yaw:rest.yaw,pitch,action:6};
  const sample:Pose={x:body.x,y:body.y,z:body.z,yaw,pitch,action:war?(action&~postureMask)|posture.bits:action};
  const h=room&&!war&&(action&16)?heldCivilian()?.carried:undefined;
  if(h){sample.hold=h;if(!validHold(sample))delete sample.hold}
  return sample;
 }
 function protectBuffer(){
  if(failed8K||!ultra8K||disposed||fault)return;
  failed8K=true;
  // Avoid touching an active render pass. Use the same safe size for the
  // next frame and for later resizes until the player selects another preset.
  queueMicrotask(()=>{if(!disposed&&!fault&&ultra8K)applyGraphics()});
 }
 function reportSize(){
  const note=limited?' · Límite del equipo':graphics.current().dynamic?' · Dinámica':'';
  hooks.graphics?.(graphics.current(),gl.drawingBufferWidth+' × '+gl.drawingBufferHeight+note);
 }
 function resize(force=false,restoreSurface=false){
  resizePending=false;
  const w=Math.max(1,canvas.clientWidth),h=Math.max(1,canvas.clientHeight);
  // Only the scene buffer scales. The HUD, menus and map stay at native DPI.
  cap=window.devicePixelRatio||1;
  const values=graphics.current();
  scale=graphics.renderScale();pixelTarget=values.target??0;
  const previous=ultra8K;
  const plan=renderPlan(w,h,cap,values,bufferSide,viewport,pixelTarget!==4320||(!failed8K&&supportsCinema()),scale);
  const area=openingStreet.small?393216:software&&!pixelTarget&&values.world==='balanced'?393216:scenePixelLimit(values,mobile,!!hooks.lightweight,apple);
  if(plan.ratio*plan.ratio*w*h>area){
   plan.limited=true;
   plan.ratio=Math.sqrt(area/(w*h));
  }
  ultra8K=plan.cinema;limited=plan.limited;
  try{
   if(!sizeSurface(w,h,plan.ratio,restoreSurface)&&!force&&previous===ultra8K)return;
  }catch(error){
   if(!ultra8K)throw error;
   failed8K=true;resize(true);return;
  }
  if(ultra8K&&!gl.isContextLost()&&(gl.drawingBufferWidth<canvas.width||gl.drawingBufferHeight<canvas.height)){
   failed8K=true;resize(true);return;
  }
  if(force||previous!==ultra8K)applyDetail();
  reportSize();
  camera.aspect=w/h;camera.updateProjectionMatrix();stamp=0;
 }
 function move(place:Place,atServe=false){
  news.leaving();agenda.cancel();crew.reset();clinica.reset();
  farm.leave();
  jobs.finish();reactions.clear();
  village.reset();visitors.stopPursuit();sound.voices.silence();road.reset();roadHits.reset();responseTeam.reset();
  leaveActivity();
  passenger.reset();
  if(!atServe)exitCourt();
  posture.reset();
  duel.release();
  driver.exit(true);
  carsAbove.leave(body);
  gantry.leave(true);
  dolly=0;nearest=place;boom=-1;Object.assign(sole,boots());buoyancy=0;
  flying=false;boost=0;flightAge=0;
  valley.focus(place.x,place.z,place.y);
  ground.recover(body,place);
  yaw=place.yaw;pitch=place.id===depot.id||place.id==='vega-local-ultimo-tren-vestuario'||place.id==='vega-local-pista-saltos'?-.081:place.id==='vega-pueblo-abuelas'?.31:place.id==='vega-local-feria-montijo'?.235:place.id.startsWith('vega-local-pesca-')?-.19:place.id==='vega-local-canastas'?.197:place.id==='vega-puente-molino'?.14:place.id.startsWith('vega-tren-')?-.058:place.id.startsWith('vega-barbano-')?(place.id.endsWith('iglesia')?.28:.168):place.project&&place.id.startsWith('vega-local-')?.124:place.name==='San Pedro Apóstol'?.31:place.name==='Nuestra Señora de la Encarnación'?.385:place.id.startsWith('vega-local-')?.224:place.id.startsWith('vega-plaza-')?.091:place.id==='maqueta'?-.523:place.id==='estudio'?.005:0;
  aim.clear();arrows.clear();mouse.clear();travel.reset();journey.snap();range=0;
  jump=0;coyote=0;
  if(started){room?.sendPose(pose());sound.hit('restore',0,.51)}
 }
 function bellAt(person:{x:number;z:number}){
  let nearest:typeof bells[number]|undefined;
  let gap=2.15;
  for(const bell of bells){
   if(bell.dead)continue;
   const d=dist(person,bell.part);
   if(d<gap){nearest=bell;gap=d}
  }
  return nearest;
 }
 function strike(person:{x:number;z:number},audience=false){
  const bell=bellAt(person);
  if(!bell)return false;
  const n=bells.indexOf(bell);
  sound.note(n,(n%3-1)*.52);
  sparks.burst(tmp.set(bell.part.x,bell.part.y,bell.part.z),bell.part.color,'wave',.98);
  if(!audience)hooks.notify(['Do','Re','Mi','Sol','La','Do alto','Re alto','Mi alto','Sol alto'][n]);
  return true;
 }
 function council(){
  return body.x>350&&!driver.driving&&!duel.heldBy&&!duel.holding&&!duel.thrown&&(!flying||body.y<0)?valley.access(body,yaw):undefined;
 }
 function atSign(){
  return !war&&!preparing&&!courtSide&&!flying&&!body.swimming&&!driver.driving&&!passenger.active&&!gantry.current&&!fare.travelling&&!carsAbove.riding()&&!duel.heldBy&&!duel.holding&&!duel.thrown&&!heldCivilian()&&!workshopView.carrying&&!road.wanted&&!road.detained&&hunt.spot()>=0;
 }
 function nearMask(){
  if(war||driver.driving||pastime()||hunt.active||passenger.active||flying||performance.now()<maskUntil)return;
  return visitors.people.find(p=>p.resident==='cristian'&&Math.hypot(p.body.x-body.x,p.body.z-body.z,p.body.y-body.y)<3.5);
 }
 function unmask(){
  const friend=nearMask();if(!friend)return 'Acércate a Cristian en la plaza de Montijo';
  maskUntil=performance.now()+16500;visitors.unmask();talk('mask',friend.body.x,friend.body.z);
 }
 function theatrePrompt(){
  if(war||preparing||farm.riding||driver.driving||driver.passenger||flying||fare.travelling||passenger.active||hunt.active||gantry.current||duel.thrown||duel.heldBy||courtSide||pastime())return '';
  return troupe.cue();
 }
 function cue(story=theatrePrompt()){
  if(farm.riding)return farm.cue();
  if(farmAvailable()){const rural=farm.cue();if(rural)return rural}
  if(story)return story;
  if(!war&&village.cue())return village.cue();
  const rebuild=crew.panel()?.button;if(!war&&rebuild)return rebuild;
  const triage=clinica.panel()?.button;if(!war&&triage)return triage;
  if(nearMask())return 'Quitar pasamontañas';
  if(!driver.driving&&!war&&!pastime()&&!hunt.active&&!road.wanted&&!passenger.active&&!flying&&villas.atDoor()&&!life.cue())return 'Construir';
  if(driver.passenger)return 'Bajar · '+driver.passenger;
  if(hunt.active)return 'Salir de caza';
  if(!pastime()&&atSign())return 'Aceptar caza';
  const active=pastime();
  if(active)return active.cue(body)??'Salir';
  if(passenger.active)return passenger.cue(body);
  const hall=council();
  if(hall)return hall.inside?'Salir':'Entrar';
  if(war)return '';
  if(driver.driving)return driver.taking?'':'Bajar';
  if(courtSide)return 'Salir del tenis';
  if(nearCourt(body)&&!flying)return 'Jugar al tenis';
  const car=waitingCar();
  if(car)return 'Recoger '+(car.plate||models[car.model])+' · P1';
  const activity=offer();
  if(activity)return activity.cue(body)??'';
  if(!flying&&!gantry.current&&!carsAbove.riding()&&!fare.travelling){
   const action=diesel.cue()||driver.prompt(venue()?yaw:undefined);
   if(action)return action;
  }
  const fareAction=fare.cue(body);
  if(fareAction&&!flying)return fareAction;
  if(!flying&&!gantry.current&&!carsAbove.riding()&&!fare.travelling&&valleyReady()){
   const trainAction=passenger.cue(body);
   if(trainAction)return trainAction;
  }
  const transit=carsAbove.cue(body);
  if(transit&&!flying)return transit;
  if(gantry.current)return 'Soltar mando';
  if(gantry.station())return 'Operar grúa';
  if(printer&&dist(body,printer)<11)return 'Estampar el plano';
  if(bellAt(body))return 'Tocar campana';
  if(cinema&&dist(body,cinema)<10.3)return movie.active?'Parar proyección':movie.available?'Proyectar derrumbe':'Encender el cine';
  if(controlAt(body))return opening?'Bajar pasarela':'Subir pasarela';
  return venue()?'Entrar':agenda.cue();
 }
 function takeCover(now:number,touch=false){
  if(!war||war.dead||view!=='play')return;
  if(posture.lower(now,touch)){jump=0;stamp=0}
 }
 function trainView(){
  cancel();third=false;pitch=-.186;inspect=0;charge=-1;
  yaw=between(passenger.angle+Math.PI*.5);
  travel.reset();journey.snap();stamp=0;
 }
 function act(name:Action,down=true){
  if(view!=='play'||road.detained)return;
  if(farm.riding){
   if(name==='focus'&&down){third=!third;boom=-1}
   else farm.action(name,down);
   stamp=0;return;
  }
  if(name==='lever'&&down&&farmAvailable()&&farm.cue()){hooks.panel('farm');return}
  if(!war&&name==='lever'&&down){
   if(theatrePrompt()&&troupe.interact()){gesture=1.27;sound.hit('bell',0,.32);stamp=0;return}
   if(village.action()||crew.action()||clinica.action()){stamp=0;return}
   const hint=agenda.cue();
   if(hint&&cue()===hint){agenda.open(true);hooks.panel('revista');return}
   if(nearMask()){unmask();stamp=0;return}
  }
  if(driver.passenger){driver.control(name,down);stamp=0;return}
  if(!war&&!hunt.active&&!driver.driving&&!flying&&!pastime()&&!passenger.active&&!fare.travelling&&!gantry.current&&!duel.thrown&&!duel.heldBy){
   if(name==='lever'&&down&&villas.atDoor()&&!life.cue()&&!road.wanted){hooks.panel('house');return}
   if(name==='lever'&&down&&atDepot(body)){
    const car=waitingCar();
    if(car){void driver.collect(car.id).then(result=>{if(!disposed){hooks.notify(result);stamp=0}});return}
   }
   if(name==='lever'&&down&&jobs.action()){stamp=0;return}
   if(name==='pulse'&&jobs.baton){
    if(down&&swing<=0){
     camera.getWorldDirection(knockDir);
     const hit=jobs.bash(camera.position,knockDir);
     if(hit)sound.emit('impact',undefined,.67,.88);else sound.hit('swoop',0,.67,1.04);
     swing=.32;flash=.25;
    }
    return;
   }
  }
  if(jobs.uniform&&!driver.driving&&(name==='flight'||name==='power'||name==='grab'))return;
  if(hunt.active){
   if(name==='grab'){hunt.aim(down);stamp=0;return}
   if(!down)return;
   if(name==='lever'){hunt.stop();cancel()}
   if(name==='pulse')hunt.fire();
   if(name==='lower')hunt.lower();
   if(name==='repair')hunt.load();
   stamp=0;return;
  }
  if(name==='lever'&&down&&!pastime()&&atSign()){
   cancel();third=false;inspect=0;roadHits.reset();hunt.join(seat);stamp=0;return;
  }
  if(landing){
   if(down&&name==='pulse')resolveFish(true);
   if(down&&name==='repair')resolveFish(false);
   return;
  }
  if(canoe.active&&name==='grab'&&down){boatFish();return}
  if(fishing.active&&canoe.active&&name==='lever'&&down){fishing.stop();cancel();stamp=0;return}
  if(passenger.active){
   if(name==='lever'&&down&&passenger.use(body,seat)){
    cancel();journey.snap();stamp=0;
    sound.hit('bell',0,.23);
   }
   return;
  }
  const activity=pastime();
  if(activity){
   if((activity===life||activity===lawn)&&name==='leap'&&down){leaveActivity();cancel();return}
   if(name==='lever'&&down){leaveActivity();cancel();return}
   if(name==='pulse'){activity.pulse(down);stamp=0;return}
   if(activity!==sport||(name!=='dash'&&name!=='leap'))return;
  }
  if(name==='lower'){if(down)takeCover(performance.now(),true);return}
  if(name==='lever'&&down&&!war?.dead){
   const door=council();
   if(door){
    const dest=door.destination;
    valley.focus(dest.x,dest.z,dest.y);
    move(room?mapArrival(ground,dest,seat):dest);
    war?.move();stamp=0;
    const culture=door.place.name==='Casa de la Cultura';
    hooks.notify(door.inside?door.place.name+' · '+door.place.zone:culture?(door.place.zone==='Montijo'?'Sala de exposiciones':'Teatro')+' · Recreación':'Salón de plenos · Recreación');
    return;
   }
  }
  if(war){
   if(war.dead)return;
   if(name==='leap'&&down){
    const result=posture.rise();
    if(result!=='jump'){
     jump=0;stamp=0;
     if(result==='blocked')hooks.notify('Techo bajo · Muévete para incorporarte');
     return;
    }
   }
   if(name==='pulse'){combat('trigger',down);return}
   if(name==='grab'){combat('scope',down);return}
   if(name!=='dash'&&name!=='leap')return;
  }
  if(courtSide){
   if(name==='lever'&&down){exitCourt();return}
   if(name==='pulse'){if(down){court.hit();flash=.19}return}
   if(name!=='dash'&&name!=='leap')return;
  }
  if(duel.heldBy||duel.thrown)return;
  if(duel.holding&&name!=='pulse'&&name!=='grab'&&name!=='dash')return;
  if(name==='lever'&&down&&!war&&!driver.driving&&!flying&&nearCourt(body)){enterCourt();return}
  if(name==='lever'&&down){
   const game=offer();
   if(game){
    cancel();
    const facing=game.start(body);
    if(facing){third=false;aim.clear();yaw=facing.yaw;pitch=facing.pitch;stamp=0}
    return;
   }
  }
  if(name==='unequip'&&down){undress();return}
  if(name==='power'){if(down)activate();return}
  if(driver.driving){
   driver.control(name,down);
   if(name==='grab'&&down&&!war)road.lamp();
   stamp=0;return;
  }
  if(fare.travelling)return;
  if(name==='lever'&&down&&!flying&&!gantry.current&&!carsAbove.riding()&&(diesel.use()||driver.enter(venue()?yaw:undefined))){stamp=0;return;}
  if(name==='lever'&&down&&!flying&&fare.use(body)){
   if(fare.travelling)cancel();
   stamp=0;return;
  }
  if(name==='lever'&&down&&!war&&!flying&&!gantry.current&&!carsAbove.riding()&&valleyReady()&&passenger.use(body,seat)){
   trainView();return;
  }
  if(name==='lever'&&down&&!flying&&carsAbove.use(body)){
   jump=coyote=0;stamp=0;inspect=0;cancel();sound.hit('lift',0,.47);
   journey.snap();return;
  }
  if(carsAbove.riding()&&(name==='flight'||name==='leap'||name==='dash'||name==='grab'))return;
  if(gantry.current){
   if((name==='lever'||name==='leap')&&down){gantry.leave();yaw=savedAngle;pitch=savedElevation;cancel();stamp=0}
   if(name==='grab'&&down){gantry.trigger();stamp=0}
   if(name==='pulse'&&!down){gantry.trigger(true);stamp=0}
   if(name==='repair'&&down){workshopView.restore(camera.position,direction)}
   return;
  }
  if(name==='lever'&&down&&!flying&&gantry.use()){
   savedAngle=yaw;savedElevation=pitch;
   const load=gantry.view(tmp);
   if(load){yaw=Math.atan2(body.x-load.x,body.z-load.z);pitch=.061}
   third=false;cancel();stamp=0;return;
  }
  if(ground.mounting(body)&&down&&(name==='flight'||name==='leap'))return;
  if(down&&name!=='inspect')inspect=0;
  if(name==='inspect'&&down){third=false;inspect=inspect>0?0:4.7;return}
  if(name==='dash'){running=down;return}
  if(name==='pulse'){
   if(down){if(charge<0&&cooldown<=0)charge=0}
   else if(charge>=0){
    if(heldCivilian()?.fling(direction,charge))sound.hit('swoop',0,.85,.85);
    else if(room&&!workshopView.carrying&&duel.punch(camera.position,direction,charge))sound.hit('swoop',0,.85,.85);
    else workshopView.destroy(camera.position,direction,charge);
    charge=-1;flash=.28;cooldown=.19;
   }
   return;
  }
  if(!down)return;
  if(name==='leap'){
   if(flying)boost=.83;else jump=.19;
  }
  if(name==='flight'){
   flying=!flying;
   if(flying){
    boost=.93;flightAge=0;
    body.vy=6.9;body.grounded=false;pitch=clamp(pitch,-.21,.34);
    sound.hit('air');hooks.notify(touch?'Avanza y mira arriba para subir':'Avanza y mira arriba para subir · G para plegar');
   }else{
    boost=0;sound.hit('swoop',0,.56);
   }
  }
  if(name==='focus'){third=!third;hooks.notify(third?'Cámara exterior':'Primera persona')}
  if(name==='repair'){workshopView.restore(camera.position,direction);restore=.51}
  if(name==='grab'){
   if(heldCivilian()?.fling()){sound.hit('lift',0,.21)}
   else if(room&&!workshopView.carrying&&duel.grab(camera.position,direction)){sound.hit('lift',0,.35);stamp=0}
   else if(!workshopView.carrying&&!duel.holding&&(body.x>350?visitors:crowd).grasp.grab(camera.position,direction)){
     const held=heldCivilian()?.person;
     if(held)sound.voices.react(held,'grab');
     sound.hit('lift',0,.35);stamp=0;
   }else workshopView.carry(camera.position,direction);
  }
  if(name==='hello'){
   gesture=1.45;sound.hit('bell');const greeted=sound.voices.signal('hello');
   if(greeted?.resident)village.remember('family',greeted.body.x,greeted.body.z,greeted.resident);
   sparks.burst(tmp.set(body.x,body.y+2,body.z),signalColor(player),'wave',1,local.root);
  }
  if(name==='lever'){
   if(printer&&dist(body,printer)<11){
    if(pressBed?.dead){hooks.notify('Repara la plancha de la imprenta');return}
    sound.hit('lift',0,.66);hooks.panel('print');return;
   }
   if(strike(body)){gesture=.39;return}

   if(cinema&&dist(body,cinema)<10.3){
    if(!movie.intact){hooks.notify('Repara la pantalla para proyectar');return}
    if(!movie.available){hooks.notify('Rompe una pieza y vuelve para ver la repetición');return}
    movie.toggle(elapsed);
    sound.hit('bell');
    if(movie.active){yaw=cinema.yaw;pitch=.21;hooks.notify('Tu última toma · '+movie.count+' piezas')}
    else pitch=0;
    return;
   }
   if(!controlAt(body)){
    const near=venue();
    if(near)shop(near.project);
    else hooks.notify('Acércate a una tienda o un mecanismo');
    return;
   }
   bridgeLag=0;
   opening=opening===1?0:1;
   room?.change({kind:'bridge',value:opening});
   sound.hit('lift');hooks.notify(opening?'Sube la pasarela':'Baja la pasarela');
  }
  stamp=0;
 }
 function cancel(){
  farm.action('leap',false);
  pastime()?.pulse(false);
  battleKeys.reset();posture.clearTap();
  gunButtons.reset();hunt.aim(false);war?.cancel();driver.release();duel.release();heldCivilian()?.fling();
  aim.clear();mouse.clear();arrows.clear();gantry.releaseKeys();
  travel.reset();inspect=0;running=false;jump=0;charge=-1;
  pointer=null;
  body.vx=body.vz=0;
 }
 let lockAt=-Infinity;
 function lookLock(){
  if(!touch&&document.pointerLockElement!==canvas&&canvas.requestPointerLock){
   const fallback=()=>{if((view==='play'||view==='arrival')&&!document.pointerLockElement)try{void Promise.resolve(canvas.requestPointerLock()).catch(()=>{})}catch{}};
   try{
    void Promise.resolve(canvas.requestPointerLock({unadjustedMovement:true}))
     .catch(e=>{if(e?.name==='NotSupportedError')fallback()});
   }catch{fallback()}
  }
 }
 const forecourt=foreman(scene,mobile);
 let bay:ReturnType<typeof import('./vehicles/custom/studio').studio>|undefined;
 let edit:CarEdit|undefined,openingBay=false,greeted=false;
 function workshopHint(){
  if(hunt.active||passenger.active||war||preparing||courtSide||pastime()||gantry.current||fare.travelling||carsAbove.riding()||flying||duel.heldBy||duel.holding||duel.thrown)return;
  if(driver.driving&&driver.model<0)return;
  if(distanceToShop(body)<(driver.driving?20:10.4))return 'Taller' as const;
 }
 function chooseCar(model:number){
  if(!bay||!models[model]||!Number.isInteger(model)||driver.driving&&driver.model!==model)return;
  const style=driver.driving?driver.style(model):wallet.style(model)??driver.style(model);
  bay.show(model,style);
  edit={model,style,id:driver.drivingId??null,balance:wallet.balance,owned:wallet.owns(model,driver.drivingId)};
  hooks.editCar?.(edit);
 }
 async function openGarage(){
  if(openingBay||disposed||war||preparing)return;
  const invitation=view==='boutique'&&exhibit.id==='autos-rs-montijo';
  if(!invitation){
   if(view!=='play'||!workshopHint()){hooks.notify('Entra en Autos RS para comprar o tunear');return}
   if(driver.speed>1){hooks.notify('Frena junto al mecánico de Autos RS');return}
   shop('autos-rs-montijo');return;
  }
  if(!exhibit.ready)return;
  if(driver.driving&&(!driver.carOnly||driver.model<0)){hooks.notify('Trae un coche de calle al taller');return}
  if(room&&!driver.driving){hooks.notify('En sala, trae un coche de tráfico al taller');return}
  const owner=driver.drivingId;
  const originalView=view;
  openingBay=true;
  try{
   if(driver.speed>1){hooks.notify('Frena junto al mecánico para entrar');return}
   const [{studio}]=await Promise.all([import('./vehicles/custom/studio'),driver.driving?null:getValley()]);
   if(disposed||view!==originalView||driver.drivingId!==owner||war||driver.speed>1||exhibit.id!=='autos-rs-montijo')return;
   bay??=studio(mobile,blocks.probe);
   chooseCar(driver.driving||wallet.owns(driver.selected)?driver.selected:order[0]);
   if(edit)hooks.panel('garage');
  }catch(e){console.error(e);hooks.notify('No se pudo abrir el taller. Vuelve a intentarlo.')}
  finally{openingBay=false}
 }
 function save(recovery=false){
  if(fair.active||life.active||lab.active||lawn.active)return false;
  if(room||war||disposed||preparing)return false;
  const at=checkpoint({pose:{...pose(),...(farm.riding?{action:0}:{}),...passenger.checkpoint},avatar:player,night,rain,bridge:opening,perk,timer,
    home:home?compactPose({x:home.x,y:home.y??0,z:home.z,yaw:home.yaw,pitch:0,action:0}):undefined,
    broken:[...ground.broken,...valley.damage],fleet:driver.parking()},recovery);
  if(at&&!recovery)hooks.saved?.(at);
  return !!at;
 }
 async function load(recovery=false){
  const data=readBookmark(recovery),entry=view;
  if(!data||room||war||preparing||disposed)return false;
  const compatible=compatibleSave(data.layout);
  if(data.pose.x>210||data.fleet.cars.some(p=>p.x>210)){
   try{await getValley()}catch{return false}
  }
  if(room||war||preparing||disposed||view!==entry)return false;
  cancel();driver.reset();fare.reset();passenger.reset();crowd.reset();visitors.reset();gantry.reset();trails.reset();gadgets.clear();movie.reset();undress();
  const ids=compatible?data.broken:[];
  valley.sync(ids);
  workshopView.sync({version:ROOM_VERSION,revision:0,bridge:data.bridge,broken:ids.map(String)},true);
  ground.opening=opening=data.bridge;bridgeLag=0;
  night=data.night;rain=data.rain;hooks.weather?.(night,rain);
  setCharacter(data.avatar,seat);hooks.wardrobe?.(data.avatar);
  move({...start,...compactPose(data.pose)});
  pitch=clamp(data.pose.pitch,-1.22,1.19);
  flying=!!(data.pose.action&128)&&!body.swimming;
  perk=data.perk;timer=data.timer;
  if(data.home)home={...start,...compactPose(data.home)};
  if(compatible)driver.loadGarage(data.fleet);
  journey.snap();stamp=0;
  hooks.notify(compatible?'Partida recuperada':'Mapa actualizado · Recuperados personaje, clima y posición');
  return true;
 }
 function finishCar(style:Tuning){
  if(!edit||view!=='garage')return;
  const request=edit;
  if(request.id===null&&!wallet.canBuy(request.model)){hooks.notify('Saldo insuficiente · Gana carreras para comprarlo');return}
  if(request.id===null)valley.focus(3046.92,-702.12);
  if(!driver.tune(request.model,style,request.id,request.id??wallet.ownedId(request.model))){
   valley.focus(body.x,body.z,body.y);hooks.panel('play');
   hooks.notify('No hay vehículo disponible. Vuelve con otro coche.');
   return;
  }
  deliverCar=true;
  wallet.buy(request.model,style,driver.drivingId!,request.id!==null);
  hooks.panel('play');
  sound.hit('restore',0,.6);journey.snap();stamp=0;
  hooks.notify(room?'Preparación compartida con tu sala':save()?'En propiedad · Localízalo en Mis coches':'Coche listo · El navegador no ha guardado la partida');
 }
 function changeView(next:View){
  if(next!==view){
   if(view==='arrival')entryClock?.pause(performance.now());
   if(view==='house')social.close();
   if(view==='revista')agenda.open(false);
   if(view==='boutique')leaveShop();
   if(view==='garage'){bay?.close();edit=undefined}
   cancel();
   orbitStart=0;
   if(next==='postcard')panorama=0;
   if(next==='fitting')spin=0;
   view=next;
   battleFocus();
   sound.pause(next!=='play'&&next!=='arrival');
   if(next!=='play'&&next!=='arrival'&&document.pointerLockElement===canvas)document.exitPointerLock();
   if(next==='play'||next==='arrival'){
    if(next==='arrival'){
     const now=performance.now();
     entryClock??=visibleTime(now);
     entryClock.resume(now);
     canvas.parentElement?.style.setProperty('--arrival-offset',-Math.min(entranceMs,entryClock.read(now))+'ms');
     sound.voices.channel.warm();
    }else played=true;
    last=0;
    canvas.focus({preventScroll:true});
    lookLock();
   }
   stamp=0;
  }
 }
 window.addEventListener('keydown',e=>{
  if(view==='house'||view==='farm')return;
  if(view==='boutique'&&document.querySelector('[data-exam],[data-inventory]'))return;
  if(view==='play'&&hunt.active&&e.code==='ControlLeft'){e.preventDefault();if(!e.repeat)act('lower');return}
  if(view==='play'&&((road.detained&&e.code==='KeyR')||(road.checking&&e.code==='KeyT'))){
   e.preventDefault();if(!e.repeat)road.command(road.detained?'bail':'papers');stamp=0;return;
  }
  if(view==='play'&&driver.driving&&!driver.passenger&&driveKeys[e.code]){
   e.preventDefault();if(!e.repeat)road.command(driveKeys[e.code]);stamp=0;return;
  }
  const input=battleKeys.down(e,!!war&&!war.dead&&view==='play');
  if(input==='native')return;
  if(input!=='game'){
   e.preventDefault();
   if(input==='lower')takeCover(e.timeStamp);
   return;
  }
  if(e.code==='KeyY'&&(view==='play'||view==='boutique')&&!war){
   e.preventDefault();if(!e.repeat)void openGarage();return;
  }
  if(view==='boutique'&&!e.repeat){
   if(e.code==='KeyZ'){e.preventDefault();interact('equip');return}
   if(e.code==='KeyE')interact('toggle');
   if(e.code==='KeyV')interact('detail');
   if(e.code==='KeyR')interact('reset');
   if(e.code==='KeyM')hooks.panel('map');
  }
  if(view!=='play')return;
  if(war?.dead)return;
  if(war&&e.code==='KeyE'&&council()){e.preventDefault();if(!e.repeat)act('lever');return}
  if(war&&warKeys[e.code]){e.preventDefault();if(!e.repeat)combat(warKeys[e.code]);return}
  if(war&&menus[e.code]&&!['KeyP','KeyM',...(room?['KeyI']:[])].includes(e.code))return;
  if(e.code==='Escape'){
   hooks.panel('pause');e.preventDefault();return;
  }
  if(!/^(Key[WASDL]|Arrow(Up|Left|Right|Down))$/.test(e.code)&&!commands[e.code]&&!menus[e.code])return;
  e.preventDefault();
  if(e.repeat)return;
  if(e.code.startsWith('Arrow')){arrows.change(e.code,true,e.timeStamp,steerLook);return}
  travel.key(e.code,true,e.timeStamp);
  if(menus[e.code])hooks.panel(menus[e.code]);
  else if(e.code==='KeyL')hooks.switchLight();
  else if(commands[e.code]&&commands[e.code]!=='dash')act(commands[e.code]);
 },{signal});
 window.addEventListener('keyup',e=>{
  battleKeys.up(e.code);
  if(view!=='play')return;
  if(war&&warKeys[e.code]){combat(warKeys[e.code],false);return}
  if(e.code.startsWith('Arrow')){arrows.change(e.code,false,e.timeStamp,steerLook);return}
  travel.key(e.code,false,e.timeStamp);
  if(commands[e.code]&&commands[e.code]!=='dash')act(commands[e.code],false);
 },{signal});
 function suspend(){
  cancel();
  if(view==='play'&&!war?.dead)hooks.panel('pause');
 }
 window.addEventListener('blur',suspend,{signal});
 let inBackground=false;
 function hide(){
  if(inBackground||disposed)return;
  inBackground=true;entryClock?.pause(performance.now());
  if(played)save(true);
  sound.hush(true);suspend();last=0;
 }
 function show(){
  if(!inBackground||document.hidden||disposed)return;
  inBackground=false;last=0;
  if(!fault){
   if(view==='arrival')entryClock?.resume(performance.now());
   sound.hush(false);
  }
 }
 document.addEventListener('visibilitychange',()=>document.hidden?hide():show(),{signal});
 window.addEventListener('pagehide',hide,{signal});
 window.addEventListener('pageshow',show,{signal});
 window.addEventListener('orientationchange',cancel,{signal});
 document.addEventListener('pointerlockchange',()=>{
  lockAt=performance.now();mouse.clear();pointer=null;aim.clear();
  if((view==='play'||view==='arrival')&&!document.pointerLockElement)suspend();
 },{signal});
 const readButtons=(e:MouseEvent)=>{
  // Pointer events only report the first button down and last button up.
  // Read the second button too when throwing with the grab button held.
  if(view==='play'&&!war&&e.button===0&&(duel.holding||heldCivilian())&&(e.buttons&2)&&(document.pointerLockElement===canvas||e.target===canvas)){
   if(e.type==='mousedown')act('pulse');
   if(e.type==='mouseup')act('pulse',false);
   return;
  }
  if(view!=='play'||(!war&&!hunt.active)||war?.dead)return;
  if(e.target!==canvas&&document.pointerLockElement!==canvas&&!gunButtons.held)return;
  if(e.type==='mousedown'&&e.target!==canvas&&document.pointerLockElement!==canvas)return;
  gunButtons.set(e.buttons);
 };
 document.addEventListener('mousedown',readButtons,{signal,capture:true});
 document.addEventListener('mouseup',readButtons,{signal,capture:true});
 canvas.addEventListener('contextmenu',e=>e.preventDefault(),{signal});
 canvas.addEventListener('wheel',e=>{
  if(view==='play'&&war){e.preventDefault();combat(e.deltaY>0?'next':'previous');return}
  if(view!=='boutique')return;
  e.preventDefault();gallery?.zoom(clamp(e.deltaY*.00071,-.19,.19));
 },{signal,passive:false});
 canvas.addEventListener('pointerdown',e=>{
  if(view!=='play'&&view!=='fitting'&&view!=='postcard'&&view!=='boutique'||pointer)return;
  if(e.pointerType==='mouse'&&view==='play'&&(war||hunt.active)){
   gunButtons.set(e.buttons);
   if(document.pointerLockElement===canvas)return;
  }else if(e.pointerType==='mouse'&&view==='play'&&document.pointerLockElement===canvas){
   if(e.button===0)act('pulse');
   if(e.button===2)act('grab');
   return;
  }
  pointer={id:e.pointerId,...pointerSpace(canvas,e.clientX,e.clientY),button:e.button,moved:0};
  canvas.setPointerCapture(e.pointerId);
  if(!war&&!hunt.active&&view==='play'&&e.pointerType==='mouse'&&e.button===0)act('pulse');
 },{signal});
 const mouseLook=(x:number,y:number,at:number)=>turn(x,y,at,false);
 document.addEventListener('pointermove',e=>{
   if(e.pointerType==='mouse'&&(war||hunt.active)&&(gunButtons.held||e.button>=0))readButtons(e);
   if(document.pointerLockElement===canvas&&view==='play'){
    if(e.pointerType!=='mouse')return;
    // Ignore cursor recentering after leaving a menu, especially in Chrome on Windows.
    if(performance.now()-lockAt<110&&Math.hypot(e.movementX,e.movementY)>42)return;
    const reports=e.getCoalescedEvents?.();
    if(reports&&reports.length>1){
     for(const m of reports)mouse.sample(m.movementX,m.movementY,m.timeStamp,mouseLook);
    }else mouse.sample(e.movementX,e.movementY,e.timeStamp,mouseLook);
   }else if(pointer?.id===e.pointerId){
    const point=pointerSpace(canvas,e.clientX,e.clientY);const dx=point.x-pointer.x,dy=point.y-pointer.y;
    pointer.moved+=Math.abs(dx)+Math.abs(dy);
    if(pointer.moved>6&&e.pointerType==='mouse')charge=-1;
    pointer.x=point.x;pointer.y=point.y;turn(dx,dy,e.timeStamp,e.pointerType!=='mouse');
   }
 },{signal});
 document.addEventListener('pointerup',e=>{
  if(e.pointerType==='mouse'&&(war||hunt.active)&&view==='play')gunButtons.set(e.buttons);
  if(e.pointerType==='mouse'&&document.pointerLockElement===canvas){if(!war&&!hunt.active&&e.button===0)act('pulse',false);return}
  if(pointer?.id!==e.pointerId)return;
  if(view==='boutique'&&pointer.moved<=6){
   const hit=gallery?.tap(pointer.x,pointer.y);
   if(hit==='toggle')interact('toggle');
   if(hit==='horn')sound.emit('horn',undefined,.353);
   if(hit==='gps')sound.hit('light',0,.41);
  }
  if((war||hunt.active)&&view==='play'&&e.pointerType==='mouse'){
   lookLock();
  }else if(view==='play'&&e.pointerType==='mouse'&&(pointer.moved<=6||pastime())){
   if(e.button===2)act('grab');else if(e.button===0)act('pulse',false);
   lookLock();
  }
  pointer=null;
 },{signal});
 canvas.addEventListener('pointercancel',e=>{if(e.pointerType==='mouse'){gunButtons.reset();hunt.aim(false);war?.cancel();pastime()?.pulse(false)}charge=-1;pointer=null},{signal});

 function walk(dt:number,lag:number){
  if(road.detained){body.vx=body.vz=0;return}
  const correction=Math.min(dt*.43,bridgeLag);
  bridgeLag-=correction;
  ground.tide(body,opening,dt+correction);
  const wasWet=body.swimming;
  const input=travel.read(last-1000*lag);
  if(farm.riding){
   jump=coyote=0;
   if(view==='play')yaw=between(yaw+farm.step(dt,input.forward,input.side,input.sprint,input.up));
   return;
  }
  if(war)posture.step(dt);
  if(driver.driving){driver.step(dt,input.forward,input.side,input.up||view==='garage');return}
  if(passenger.active||carsAbove.riding()||fare.travelling){jump=coyote=0;return}
  if(ground.mounting(body)){jump=coyote=0;ground.advance(body,dt);return}
  if(gantry.current){
   gantry.control(dt,input.side,input.forward);
   body.vx=body.vz=0;ground.advance(body,dt);return;
  }
  if(room&&!war&&duel.step(dt)){leaveActivity();jump=coyote=0;flying=false;boost=0;return}
  if(fair.active){jump=coyote=0;yaw+=fair.step(dt,body,input.forward,input.side);return}
  if(canoe.active){jump=coyote=0;yaw+=canoe.step(dt,input.forward,input.side);return}
  if(life.rc)life.steer(dt,input.forward,input.side);
  if(lab.active||lawn.active){body.vx=body.vz=0;jump=coyote=0;return}
  if(life.active||patio.active||landing){body.vx=body.vz=0;jump=coyote=0;ground.advance(body,dt);return}
  if(roadHits.step(dt)){jump=coyote=0;return}
  const forward=input.forward,strafe=input.side;
  const magnitude=Math.hypot(forward,strafe);
  const requested=targetSpeed(magnitude,input.analogue,running||input.sprint,flying,body.swimming);
  const max=war?posture.speed(requested):hunt.crouched?Math.min(requested,1.58):requested*(body.swimming||flying?1:momentum(perk));
  const k=max/Math.max(.0001,magnitude);
  const response=1-Math.exp(-dt*(body.grounded?(max===0?28:16):flying?6:5));
  const heading=yaw-input.waitingYaw;
  const cosine=Math.cos(heading),sine=Math.sin(heading);
  body.vx+=((cosine*strafe-sine*forward)*k-body.vx)*response;
  body.vz+=((-sine*strafe-cosine*forward)*k-body.vz)*response;
  if(skating>0&&!flying&&!body.swimming){body.vx=-sine*22;body.vz=-cosine*22}
  if(flying){
   flightAge+=dt;boost-=dt;
   const lift=boost>0||input.up?8.7:(forward>.05?Math.sin(pitch-input.waitingPitch)*13.2:-.78);
   body.vy=T.MathUtils.damp(body.vy,lift,5.25,dt);
   bank=T.MathUtils.damp(bank,clamp(strafe,-1,1),5,dt);
  }
  if(body.grounded)coyote=.115;
  else coyote-=dt;
  if(!flying&&jump>0&&coyote>0){
   jump=coyote=0;body.vy=body.swimming?8.6:perk==='zonasport'?10.1:7.8;body.grounded=false;
   sparks.burst(tmp.set(body.x,body.y+.05,body.z),signalColor(player),'jump',.76);
   sound.hit('jump',0,.72);
  }
  jump-=dt;
  const before=body.grounded;
  const fall=body.vy;
  ground.advance(body,dt,flying);
  if(flying&&body.grounded&&flightAge>1){flying=false;boost=0;bank=0}
  if(!before&&body.grounded&&fall<-4.2&&!body.swimming)footstep(body.x,body.y,body.z,yaw,0,Math.min(2.4,-fall*.183),true);
  if(wasWet!==body.swimming){
   if(body.swimming)posture.reset();
   coastLine.splash(body.x,body.z,1);
   sound.emit('splash',undefined,.44);
  }
 }

 function actions(){
  const speed=Math.hypot(body.vx,body.vz);
  action=(body.grounded?0:1)|(flash>0?2:0)|(restore>0?4:0)|(gesture>0?8:0)|(workshopView.carrying||duel.holding||heldCivilian()?16:0)|(speed>5?32:0)|(charge>=0?64:0)|(flying?128:0);
 }
 function footstep(x:number,y:number,z:number,angle:number,side:number,intensity:number,local:boolean,volume=0){
  if(y<sea+.03&&waterAt(x,z)){
   for(const direction of [-1,1]){
    coastLine.splash(x-Math.sin(angle)*.38+Math.cos(angle)*direction*.57,z-Math.cos(angle)*.38-Math.sin(angle)*direction*.57,.44);
   }
  }
  if(!sound.enabled)return;
  const px=x+Math.cos(angle)*side*.128,pz=z-Math.sin(angle)*side*.128;
  const wet=volume>.23||drizzle.exposure(px,y,pz)>.16&&wetContact(ground,px,y,pz);
  if(local){
   sound.step(ground.floorSound(px,pz,y),intensity,side,side*.164,0,wet);
  }else if(view==='play'){
   tmp.set(px,y+.27,pz).sub(here);
   const length=tmp.length();
   if(length>21)return;
   tmp.normalize();
   const wall=length>2.65&&ground.ray(here,tmp,length-.36,'camera').length<length-.36;
   sound.step(ground.floorSound(px,pz,y),intensity,side,right.dot(tmp),length,wet,wall);
  }
 }
 function playerView(dt:number){
  if(farm.player(local,dt,elapsed,view==='play'))return;
  if(canoe.active){local.root.visible=false;return}
  if(driver.pilot(local,dt,elapsed))return;
  const motion=passenger.active?passengerPerformance(pitch,elapsed):localPerformance(body,yaw,pitch,action,elapsed,bank,stance.level,ground,stance.x,stance.z);
  if(war)motion.posture=posture.posture;
  else if(hunt.crouched)motion.posture='crouching';
  motion.wet=drizzle.exposure(stance.x,stance.level,stance.z);
  trails.swim(sole,stance.x,stance.y,stance.z,elapsed,coastLine.splash);
  if(local.animate(dt,motion)&&!passenger.active){
   const gait=local.gait();
   const volume=trails.stamp(sole,gait,stance.x,stance.level,stance.z,yaw,gait.contact,elapsed,blocks.wet.value,blocks.spill);
   footstep(stance.x,stance.level,stance.z,yaw,gait.contact,gait.travel===undefined?gait.pace*(.53+.66*gait.run):.37+.65*gait.travel,true,volume);
  }
  local.root.position.set(stance.x,stance.level,stance.z);
  roadHits.pose(local.root,yaw);
  duel.pose(local.root,yaw);
  local.root.visible=true;
 }
 function visit(dt:number,now:number){
  people=room?.sample(now)??[];
  for(const [id,m] of remote){
   const next=people.find(p=>p.id===id);
   if(!next||next.seat!==m.seat||next.avatar.kind!==m.avatar.kind||next.avatar.color!==m.avatar.color){
    if(!next||next.seat!==m.seat)court.disconnect(m.seat);
    if(m.seatProp)recycleChair(m.seatProp);
    m.weapon?.dispose();m.model.dispose();m.wing.dispose();remote.delete(id);
   }
  }
  for(const person of people){
   const {pose:v,avatar,id,seat}=person;
   if(!remote.has(id)){
    const model=figure(avatar,seat,mobile,blocks.light.sheet);scene.add(model.root);model.root.traverse(node=>node.layers.enable(reflectionLayer));
    const folded=wing(avatar);scene.add(folded.root);
    remote.set(id,{model,wing:folded,avatar,seat,last:v,soles:boots()});
   }
   const unit=remote.get(id)!;
   const {model,last}=unit;
   if(unit.seatProp)unit.seatProp.visible=false;
   model.root.visible=true;
   if(!war&&farm.peer(model,id,seat,v,last,dt,elapsed,view==='play')||driver.pilot(model,dt,elapsed,id)){
    unit.wing.root.visible=false;unit.last=v;
    if(unit.weapon){unit.weapon.dispose();unit.weapon=undefined}
    continue;
   }
   let seated=war?undefined:life.guest(v);
   if(!war&&v.action===6&&seated===undefined){
    const prop=unit.seatProp??=monobloc();
    if(!prop.parent)scene.add(prop);
    prop.position.set(v.x,v.y-1.241,v.z);prop.rotation.y=v.yaw;prop.visible=true;seated=v.yaw;
   }
   if(seated!==undefined){
    model.root.position.set(v.x,v.y,v.z);model.root.rotation.set(0,seated,0,'YXZ');
    model.pilot(dt,0,elapsed,undefined,true);unit.wing.root.visible=false;unit.last=v;
    if(unit.weapon){unit.weapon.dispose();unit.weapon=undefined}
    continue;
   }
   const remoteY=ground.peerHeight(v.x,v.z,v.y,!(v.action&1));
   model.root.position.set(v.x,remoteY,v.z);model.root.rotation.set(0,v.yaw,0,'YXZ');
   const motion=passenger.inCoach(v)?passengerPerformance(v.pitch,elapsed):remotePerformance(v,last,dt,elapsed,remoteY,ground);
   if(war){motion.posture=combatPosture(v.action);motion.action&=~postureMask}
   motion.wet=drizzle.exposure(v.x,remoteY,v.z);
   unit.wing.root.position.copy(model.root.position);
   unit.wing.root.rotation.y=v.yaw;
   unit.wing.update(dt,elapsed,!!(v.action&128),motion.bank??0);
   trails.swim(unit.soles,v.x,v.y,v.z,elapsed,coastLine.splash);
   if(model.animate(dt,motion)&&!passenger.inCoach(v)){
    const gait=model.gait();
    const volume=trails.stamp(unit.soles,gait,v.x,remoteY,v.z,v.yaw,gait.contact,elapsed,blocks.wet.value,blocks.spill);
    footstep(v.x,remoteY,v.z,v.yaw,gait.contact,gait.travel===undefined?gait.pace*(.53+.66*gait.run):.37+.65*gait.travel,false,volume);
   }
   const reaction=reactions.get(id);
   if(reaction&&!war){
    const age=elapsed-reaction.time;
    if(age>=1.16)reactions.delete(id);
    else tilt(model.root,v.yaw,reaction.ux,reaction.uz,Math.max(0,Math.min(1.28,age*9,(1.16-age)*4)));
   }
   if(v.action&8&&!(last.action&8)&&!strike(v,true)){
    sparks.burst(tmp.set(v.x,v.y+2,v.z),signalColor(avatar),'wave',1,model.root);
    const delta=tmp.sub(camera.position),distance=delta.length();
    sound.hit('bell',right.dot(delta.normalize()),Math.min(1,10/Math.max(1,distance)));
   }
   if(war){
    const sample=war.ally(seat);
    (unit.weapon??=ally(model)).update(sample.gun,sample.shot,v.pitch);
   }else if(unit.weapon){unit.weapon.dispose();unit.weapon=undefined}
   if(insidePeer(camera.position,model.root.position)){
    model.root.visible=false;unit.wing.root.visible=false;
   }
   unit.last=v;
  }
 }
 function cameraView(dt:number){
  buoyancy=T.MathUtils.damp(buoyancy,body.swimming?.646:0,body.swimming?14:11,dt);
  const stroke=local.gait().stroke;
  const surfacing=stroke===undefined?0:Math.cos((stroke-.47)*Math.PI*2)*.018;
  const waterline=body.swimming?(ground.waterLevel(body.x,body.z)??sea)+.16:-Infinity;
  const line=Math.max(waterline,stance.eye+posture.eyes-hunt.drop-buoyancy+surfacing);
  here.set(stance.x,line,stance.z);
  if(farm.riding)here.set(body.x,body.y+farm.eye,body.z);
  const portrait=canvas.clientWidth<=700&&camera.aspect<=1;
  camera.fov=walkingLens(fov,portrait);
  if(life.rc&&view==='play'){local.root.visible=false;life.camera(camera);camera.getWorldDirection(direction);camera.updateProjectionMatrix();return}
  if(view==='cover'){
   const t=elapsed*.13;
   const shift=portrait?0:4.7;
   if(body.x>350&&nearest.id.startsWith('vega-tren-')){
    const slide=.5*Math.sin(t*.68),s=Math.sin(yaw),c=Math.cos(yaw);
    const lead=portrait?0:-3.35;
    framePos.set(body.x+c*slide,2.1+.125*Math.cos(t*.72),body.z-s*slide);
    target.set(body.x-s*17+c*lead,1.93,body.z-c*17-s*lead);
   }else if(body.x>350){
    // Leave the left of the frame free for the title on the plaza links.
    const branch=nearest.project&&nearest.id.startsWith('vega-local-')
    const slide=(branch?.48:1.35)*Math.sin(t*.91),s=Math.sin(yaw),c=Math.cos(yaw);
    const lead=portrait?0:branch?-2.65:-4.6;
    framePos.set(body.x+c*slide,branch?1.73+.095*Math.sin(t):body.z<0?2.36+.18*Math.cos(t):4.27+.54*Math.cos(t*.8),body.z-s*slide);
    target.set(body.x-s*18+c*lead,branch?4.1:body.z<0?3.04:portrait?3.5:3.71,body.z-c*18-s*lead);
   }else if(start.project){
    const c=Math.cos(start.yaw),s=Math.sin(start.yaw);
    const depth=portrait?4.1:2.33;
    const slide=1.6*Math.sin(t*.85)+.51;
    const lead=portrait?0:-3.67;
    framePos.set(start.x+s*depth+c*slide,2.18+.41*Math.cos(t),start.z+c*depth-s*slide);
    target.set(start.x-s*8+c*lead,portrait?.91:2.49,start.z-c*8-s*lead);
   }else{
    framePos.set(-9.4+Math.sin(t)*2.65,5.25+Math.cos(t)*.49,portrait?17.9:14.2);
    target.set(-shift,portrait?3.5:3.47,2.4);
   }
   camera.position.copy(framePos);
   camera.fov=body.x>350?(portrait?82:nearest.project?69:59):start.project?(portrait?86:57):portrait?65:54;
   camera.lookAt(target);
   local.root.visible=false;
  }else if(view==='fitting'){
   return;
  }else{
   const shot=view==='postcard';
   if(shot&&orbitStart){
    const t=clamp((performance.now()-orbitStart)/8000,0,1);
    panorama=orbitOrigin+Math.PI*(1-Math.cos(Math.PI*t));
   }
   if(driver.driving){
    local.root.visible=driver.cameraView(camera,here,right,dt,shot,panorama);
    if(!shot)camera.fov=drivingLens(fov,camera.fov);
    camera.getWorldDirection(direction);camera.updateProjectionMatrix();return;
   }
   const offset=aim.read(last);
   const phi=yaw-offset.x+(shot?panorama:0);
   const theta=pitch-offset.y+(war?.climb??0);
   if(war)camera.fov=scopeLens(camera.fov,70,war.zoom,war.alignment);
   else if(hunt.active)camera.fov=scopeLens(camera.fov,portrait?79:68,hunt.zoom,hunt.alignment);
   dolly=T.MathUtils.damp(dolly,gantry.current?1:0,12.5,dt);
   cleanDir.set(-Math.sin(phi)*Math.cos(theta),Math.sin(theta),-Math.cos(phi)*Math.cos(theta));
   right.crossVectors(cleanDir,axis).normalize();
   if(canoe.active){
    local.root.visible=false;camera.position.set(body.x,canoe.eye,body.z);
    camera.lookAt(target.copy(camera.position).add(cleanDir));
   }else if(third||shot){
    framePos.copy(cleanDir).multiplyScalar(shot?-6.34:flying?(portrait?-8.6:-6.8):farm.riding?-5.1:-3.5).addScaledVector(right,portrait?.385:.81);
    framePos.y+=flying?1.95:.74;
    const back=framePos.length();
    const available=ground.ray(here,framePos.normalize(),back+.15,'camera').length-.15;
    const reach=clamp(available,.01,back);
    // Compress at once at a wall. Release over time so crossing a lintel
    // doesn't catapult the camera several metres in a single frame.
    if(boom<0)boom=reach;
    boom=Math.min(reach,boom+dt*9.52,T.MathUtils.damp(boom,reach,8.56,dt));
    if(boom<1.08)shoulder=0;
    else if(boom>1.31)shoulder=1;
    local.root.visible=!!shoulder;
    camera.position.copy(here).addScaledVector(framePos,boom);
    camera.position.y=Math.max(waterline,camera.position.y,ground.floor(camera.position.x,camera.position.z,camera.position.y)+.17);
    target.copy(here).addScaledVector(cleanDir,shot?0:16.5);
    camera.lookAt(target);
   }else{
    boom=-1;shoulder=1;
    local.root.visible=false;camera.position.copy(here);
    camera.position.y+=dolly*.68;
    camera.lookAt(target.copy(camera.position).add(cleanDir));
   }
  }
  if(view==='play'&&!canoe.active)roadHits.camera(camera,third);
  camera.getWorldDirection(direction);
  const spot=lawn.placement??life.placement??patio.placement??fair.placement;
  if(spot)chair.set(spot.x,spot.y,spot.z);
  sitting=T.MathUtils.damp(sitting,spot?1:0,9,dt);
  if(sitting>.001)camera.position.lerp(chair,sitting);
  camera.updateProjectionMatrix();
 }
 function meet(id?:string){
  if(!room)return false;
  const guests=room.sample(performance.now());
  const friend=id?guests.find(p=>p.online&&p.id===id):guests.find(p=>p.online);
  if(!friend)return false;
  valley.focus(friend.pose.x,friend.pose.z,friend.pose.y);
  const point=rendezvous(ground,friend.pose,seat,guests);
  if(!point){valley.focus(body.x,body.z,body.y);return false}
  fare.reset();passenger.reset();
  move({...start,...point});
  pitch=Math.atan2(friend.pose.y+.98-body.y-1.578,dist(body,friend.pose));
  stamp=0;
  room.sendPose(pose());
  return true;
 }
 function ui(now:number){
  if(now-stamp<100&&stamp)return;
  stamp=now;
  let best=Infinity;
  for(const p of city.places){
   const d=Math.hypot(body.x-p.x,body.z-p.z,((p.y??0)-body.y)*((p.y??0)<0||body.y<-.3?2.54:.36))+(p.id==='maqueta'?1:0);
   if(d<best){best=d;nearest=p}
  }
  const store=venue();
  if(store){nearest=store;best=dist(body,store)}
  const address=council()?.place??valley.street(body.x,body.z);
  if(address&&!store){nearest=address;best=0}
  if(!store&&Math.abs(body.x-hospital.x)<=6.75&&body.z>=hospital.z-1&&body.z<=hospital.z+15&&Math.abs(body.y)<3){
   nearest=hospital;best=0;
  }
  const house=villas.where()??farm.here;if(house){nearest=house;best=0}
  const station=passenger.label(body);
  if(station){nearest=station;best=0}
  range=best;
  let relief='';
  const aim=workshopView.target;
  if(aim){
   let score=Infinity;
   for(const p of city.places){
    if((p.y??0)<0)continue;
    const d=dist(aim,p);
    if(d<score){score=d;relief=p.name}
   }
   if(score>30)relief='Distrito Latech';
  }
  const workshop=workshopHint();
  if(workshop==='Taller'&&!greeted&&view==='play'){
   greeted=true;
   hooks.notify((touch?'Toca Taller':'Y · Taller')+' · Entra en Autos RS para comprar y tunear');
  }else if(distanceToShop(body)>23)greeted=false;
  const playingNow=pastime();
  const story=theatrePrompt();
  const myCars:Place[]=[];
  const addresses=[...villas.places(),...farm.places(),...agenda.places()];
  const challenge=room?.raceTarget?.();if(challenge)addresses.push(challenge);
  if(night&&troupe.waiting)addresses.push(theatreClue);
  if(troupe.carried)addresses.push({...troupe.destination,id:'vega-local-ultimo-tren-vestuario',zone:'Puebla de la Calzada',name:'Teatro · Entregar la maleta',hint:'Casa de la Cultura · Última función',yaw:3.0296});
  for(const title of wallet.titles){
   if(title.depot){
    myCars.push({...depot,id:'my-car-'+title.id,name:models[title.model]+' · '+(title.plate||title.id),zone:'Mis coches',hint:'Depósito · Montijo · Recoge tu vehículo en la ventanilla'});
    continue;
   }
   const car=driver.locate(title.id,title.model);
   if(car)myCars.push({id:'my-car-'+title.id,name:models[title.model]+' · '+(title.plate||title.id),zone:'Mis coches',hint:'En propiedad · Marca la ruta hasta tu vehículo',x:car.x,y:car.y,z:car.z,yaw:car.yaw});
  }
  hooks.paint({bromas:pranks.panel(),pueblo:{...social.panel(),mask:!!nearMask(),news:news.size,phone:performance.now()<phoneUntil,village:!story&&!!village.cue()},riding:farm.button,homes:addresses,myCars,job:war||story?undefined:village.panel()??crew.panel()??clinica.panel()??jobs.panel(),subtitle:sound.voices.subtitle,workshop,road:road.panel(),hunt:hunt.panel(),landing,boat:canoe.active,angling:fishing.active,activity:fishing.active?fishing.status():canoe.active?canoe.status():playingNow?{...playingNow.status(),button:playingNow===lab?lab.button:playingNow===lawn?lawn.button:playingNow===life?life.button:playingNow===fair?fair.button:playingNow===sport?'Tirar':'Beber'}:undefined,court:courtSide?court.status():undefined,hero:room&&!courtSide&&!war&&!driver.driving&&(duel.heldBy||duel.holding||duel.energy<1)?{energy:duel.energy,holding:!!duel.holding,held:!!duel.heldBy}:undefined,perk:!farm.riding&&!hunt.active&&!war&&!driver.driving&&!gantry.current&&(perk||mayor)?{id:perk,time:timer,mayor}:undefined,driving:driver.panel(),leader:room?.squad().host,war:war?.panel(),signals:people.length?markers(people,camera):undefined,relief,pose:pose(),place:nearest,range,people,charge,bridge:opening,station:cue(story),ticket:fare.ticket(body),crane:gantry.panel(),inspecting:inspect>0,carrying:workshopView.carrying||!!duel.holding||!!heldCivilian(),lost:ground.broken.size+valley.damage.size});
 }
 function applyDetail(){
  const values=graphics.current();
  const detail=!!values.target||(!mobile&&values.scale>=100&&(values.effects==='ultra'||values.world==='ultra'));
  coastLine.graphics(values.shadows,values.reflections,values.world,detail,ultra8K);
  if(blocks.atlasSet.reliefSteps)blocks.atlasSet.reliefSteps.value=reliefBudget(values.world,mobile,limitedEntry);
  blocks.atlasSet.detail?.(detail&&values.world==='ultra'?renderer.capabilities.getMaxAnisotropy():0);
  film.graphics(values.effects,!!values.target&&values.effects==='ultra',ultra8K);
  valley.graphics(values.world,ultra8K&&values.world==='ultra');
 }
 function applyGraphics(){
  if(scale!==graphics.renderScale()||pixelTarget!==(graphics.current().target??0)||failed8K&&ultra8K)resize(true);
  else{applyDetail();reportSize()}
 }
 function tick(now:number){
  if(disposed||fault)return;
  frame=requestAnimationFrame(tick);
  if(document.hidden||inBackground||room?.resynchronizing){last=0;return}
  try{render(now)}catch(error){
   if(gl.isContextLost())return; // Browser dispatches webglcontextlost separately.
   fault=true;
   if(played)save(true);
   cancel();sound.hush(true);
   console.error('Reflejo · fotograma interrumpido',error);
   hooks.fail('Se interrumpió la imagen.',started?'runtime':'graphics');
  }
 }
 function render(now:number){
  if(resizePending||cap!==(window.devicePixelRatio||1))resize();
  if(!started){
   const expired=performance.now()-began>23500;
   if(!expired&&(!complete||!programs)){
    if(complete&&!programs&&progress<.7)report(2,.7);
    return;
   }
   if(!firstPaint){firstPaint=true;report(3,.84);return}
  }
  const interval=last?(now-last)/1000:1/60;
  if(last&&(view==='cover'?interval<.032:view!=='play'&&view!=='arrival'&&view!=='fitting'&&view!=='postcard'&&view!=='boutique'&&interval<.041))return;
  const dt=last?clamp(interval,.001,.1):1/60;
  last=now;elapsed+=dt;
  if(room)followBattle();
  const playing=view==='play'&&!war?.dead;
  if(playing){arrows.advance(now,steerLook);fare.step(dt)}

  if(charge>=0)charge=Math.min(1,charge+dt/.84);
  cooldown-=dt;flash-=dt;restore-=dt;gesture-=dt;
  carsAbove.peers(people);
  if(playing||room||!carsAbove.riding())carsAbove.update(dt,elapsed,body,camera,blocks.sunset.value,blocks.wet.value);
  const epoch=room?.serverTime()??Date.now();
  villas.step(now,epoch,playing&&!war,!driver.driving&&!passenger.active&&!flying);
  ride.advance(epoch,body,people,playing);
  driver.network(now,dt);
  pranks.step(dt,!war&&!preparing&&playing);
  social.step(playing||room?dt:0,epoch,playing&&!war&&!driver.driving);
  if(roadHits.sample(dt,playing&&!farm.riding&&!road.detained&&!flying&&!driver.driving&&!passenger.active&&!carsAbove.riding()&&!gantry.current&&!fare.travelling&&!pastime()&&!hunt.active&&!war&&!duel.heldBy&&!duel.thrown&&!duel.holding&&!ground.mounting(body))){
   responseTeam.call(body,true);
   jump=coyote=0;sound.emit('impact',undefined,.81,.82);
  }
  road.update(dt,playing,epoch,rain,night);responseTeam.update(playing?dt:0,body);
  if(playing&&!war){
   swing=Math.max(0,swing-dt);
   jobs.update(dt);
  }
  trains.update(epoch,body,!!valleyReady()&&!war&&!flying&&!driver.driving&&!fare.travelling&&!carsAbove.riding()&&!gantry.current&&!duel.heldBy&&!duel.thrown&&playing,seat);
  if(passenger.entered)trainView();
  if(passenger.active)yaw=between(yaw+passenger.turn);
  if(courtSide&&!room&&!nearCourt(body))exitCourt();
  receiveGame();coverMark.update(camera,!!war&&!!room);
  hunt.update(dt,playing,elapsed);
  journey.tick(interval>0?Math.min(interval,maxCatchUp):dt,playing||!!room,walk);
  farm.frame(dt,elapsed,now,playing&&!war,!war&&!preparing);
  if(passenger.active)journey.snap();
  else if(playing&&!flying&&!driver.driving&&!carsAbove.riding()&&!gantry.current)passenger.guard(body);
  const wheel=driver.frame(dt,playing);
  village.update(playing?dt:0,{wanted:road.wanted,night,damage:ground.broken.size+valley.damage.size,broken:valley.damage,
   busy:!!(war||farm.riding||pastime()||passenger.active||hunt.active||driver.passenger||flying||driver.duty||jobs.uniform||(jobs.site&&!jobs.site.startsWith('mercado'))||road.detained||road.panel().race||fare.travelling||gantry.current||carsAbove.riding()||now<phoneUntil)});
  const unavailable=!!(war||farm.riding||pastime()||passenger.active||hunt.active||driver.driving||flying||jobs.site||road.wanted||road.detained||fare.travelling||gantry.current||carsAbove.riding()||preparing);
  crew.update(playing?dt:0,!room,!unavailable);
  clinica.update(playing?dt:0,!unavailable,night);
  agenda.tick(elapsed,playing?dt:0,yaw,night,!war);
  events.update(body,epoch/1000,playing?dt:0,night,!war);
  if(greeting>0&&playing&&!unavailable){
    greeting-=dt;
    if(greeting<=0&&village.cue()==='Saludar'){
     if(sound.voices.subtitle)greeting=.25;
     else village.action();
    }
  }
  if(wallet.wins>lastWins)room?.story?.('carrera');
  lastWins=wallet.wins;
  if(passenger.entered&&!railStory)room?.story?.('viaje');
  railStory=passenger.entered;
  if(wheel){yaw=wheel.yaw;pitch=wheel.pitch}
  actions();
  if(view==='garage'&&bay){
   if(room)room.sendPose(pose(),now);
   bay.draw(renderer,dt);return;
  }
  if(view==='fitting'||view==='boutique')kit.update('',elapsed);
  if(view==='boutique'){
   if(room)room.sendPose(pose(),now);
   if(gallery)try{
    gallery.draw(dt);
    if(!exhibit.ready){
     exhibit={...exhibit,ready:true};
     hooks.store(exhibit);
    }
   }catch(e){
    console.error(e);leaveShop();exhibit={...exhibit,ready:false,error:true};hooks.store(exhibit);
   }
   return;
  }
  if(view==='fitting'){
   if(room)room.sendPose(pose(),now);
   local.root.visible=true;
   local.animate(dt,{speed:0,grounded:true,vy:0,aim:0,action:0,time:elapsed});
   dressing.render(renderer,local,spin,elapsed,dt);
   return;
  }
  playerView(dt);
  street(dt,playing);
  cameraView(dt);
  clothes.update(local,jobs.uniform,driver.driving,!local.root.visible&&playing,swing);
  sail.root.position.copy(local.root.position);sail.root.rotation.y=yaw;
  sail.update(dt,elapsed,flying,bank);
  if(!local.root.visible)sail.root.visible=false;
  if(room)room.sendPose(pose(),now);
  inspect=flying||body.swimming||!body.grounded||charge>=0||gesture>0||restore>0||Math.hypot(body.vx,body.vz)>=.375?0:Math.max(0,inspect-dt);
  diesel.frame(playing?dt:0,!war&&!flying&&!driver.driving&&!pastime()&&!hunt.active&&!road.detained&&!gantry.current&&!fare.travelling);
  hands.update(dt,elapsed,(playing||view==='arrival')&&!farm.riding&&!war&&!driver.driving&&!pastime()&&!hunt.active&&!local.root.visible,charge,flash,restore,diesel.holding||workshopView.carrying||!!duel.holding||!!heldCivilian(),gesture,flying,body.swimming,Math.hypot(body.vx,body.vz),!body.grounded,inspect>0,local.gait(),ground.ascent(body),drizzle.exposure(stance.x,stance.level,stance.z),gantry.hands,view==='arrival'&&entryClock?entryClock.read(now)/entranceMs:1);
  visit(dt,now);
  athletes.clear();
  for(const person of remote.values())athletes.set(person.seat,person.model);
  court.update(dt,elapsed,seat,local,athletes);
  canoe.fishing(fishing.active);
  for(const game of activities)game.update(playing?dt:0,elapsed,body,yaw,pitch);
  club.update(playing?dt:0,body,people);
  if(war){
   const alive=!war.dead;
   war.update(playing||room?dt:0,yaw,view==='play'||view==='arrival');
   if(alive&&war.dead){cancel();battleFocus();stamp=0;if(document.pointerLockElement===canvas)document.exitPointerLock()}
  }
  trails.update(elapsed);
  ornaments.update(elapsed,gantry.update(dt,elapsed));
  workshopView.update(dt,elapsed,camera,camera.position,direction);
  workshopView.show(camera.position,direction,playing&&charge>=0,playing&&!war&&!driver.driving&&!gantry.current&&!inspect);
  bridge.update(ground.opening,elapsed,camera.position,body,people);
  if(playing&&!war&&!passenger.active&&!hunt.active&&!fare.travelling){
   const town=body.x>350;
   sound.voices.horses(!!driver.allTerrain&&farm.obstacles().some(h=>Math.hypot(body.x-h.x,body.z-h.z)<18));
   sound.voices.update(now*.001,town?visitors.people:crowd.people,camera.position,direction,town,rain,night,!flying&&Math.abs(driver.speed)<7);
   if(deliverCar){deliverCar=false;sound.voices.event('garage')}
   else if(now>stationVoiceAt&&!passenger.active&&!driver.driving&&!flying&&nearest.id.startsWith('vega-tren-')){
    stationVoiceAt=now+47000;sound.voices.event('station');
   }
  }else sound.voices.silence();
  crowd.update(playing||room||view==='cover'?dt:0,elapsed,camera,blocks.sunset.value,blocks.wet.value,!!war,people);
  sparks.update(dt,elapsed);
  const wet=drizzle.update(dt,elapsed,camera,rain,blocks.sunset.value,renderer,body.x>350&&body.y< -2.5);
  blocks.wet.value=wet;
  sound.update(camera.position,direction,elapsed,drizzle.exposure(body.x,body.y,body.z),blocks.sunset.value,carsAbove.riding(),flying?Math.hypot(body.vx,body.vy,body.vz):0,passenger.cabin);
  blocks.sunset.value=night?Math.min(1,blocks.sunset.value+dt*.132):Math.max(0,blocks.sunset.value-dt*.132);
  blocks.wind(elapsed,renderer);blocks.light.update(elapsed,renderer);
  blocks.beacon.update(camera,elapsed,blocks.sunset.value,wet);
  lamps.update(dt,elapsed,view==='cover'?target:here,blocks.sunset.value,false,camera);
  eyes=!local.root.visible&&view!=='cover';
  if(eyes)local.root.visible=true;
  soot.update(stance.x,stance.level,stance.z,local.root.visible&&!driver.driving);
  fair.weather(dt,epoch,camera,rain,blocks.sunset.value,playing,elapsed,wet);
  coastLine.update(dt,elapsed,camera,view==='cover'?target:here,night,wet,blocks.sunset.value);
  movie.update(elapsed,body);
  camera.updateMatrixWorld(true);
  if(view==='arrival')placeEntryLight();
  ride.draw(camera,blocks.sunset.value);
  commutersView.update(epoch,camera);
  troupe.update(epoch,camera,night,wet,playing&&!war);
  tow.update(camera.position.x,camera.position.z);
  forecourt.update(body,elapsed);
  if(body.x>350)valley.headlights(driver.trafficLights(),body.x,body.z);
  valley.update(body.x,body.z,elapsed,body.y,epoch,people,passenger.active,!!war);
  visitors.update(epoch,camera,people,!playing?null:!driver.driving&&!flying&&!war&&!body.swimming&&!passenger.active&&!fare.travelling&&!gantry.current&&!carsAbove.riding()?body:undefined,wet,blocks.sunset.value);
  if(openingStreet.beforeDraw())resize(true);
  valley.occlusion(camera);
  blocks.prepare(camera,canvas.height);
  if(started||warmFrame>0){
   const reflections=graphics.current().reflections;
   blocks.reflect(renderer,scene,camera,elapsed,reflections!=='performance',(!!pixelTarget||(!mobile&&scale>=100))&&reflections==='ultra',ultra8K&&reflections==='ultra');
  }
  const priming=!started&&warmFrame===0;
  if(priming)blocks.prime(renderer);
  const weather=priming?drizzle.prime(renderer):undefined;
  const primed=priming?workshopView.prime():undefined;
  film.draw(scene,camera,false,blocks.sunset.value);
  if(started&&!openingStreet.ready){
   const here=(hooks.located?.()??true)&&valley.prepared(body.x,body.z,body.y,true);
   if(openingStreet.afterDraw(here)&&apple)warmVoices();
  }
  if(started&&!played&&(view==='cover'||view==='social')&&preview.pending&&valley.prepared(body.x,body.z,body.y,true)){
   preview.step(now);
  }
  if(playing&&!war)news.afterDraw(canvas,now,nearest.zone+' · '+nearest.name,ground.broken.size+valley.damage.size,road.wanted,body);
  if(!started){
   primed?.();weather?.();
   if(++warmFrame<4){report(3,.84+.04*warmFrame);return}
   // All cover resources have made at least one real draw. Reset elapsed
   // input time so a delayed first paint cannot advance a held key.
   started=true;last=0;report(4,1);hooks.loaded(city.places)
  }
  if(view==='arrival'){
   entryFrames++;
   const age=entryClock?.read(performance.now())??0;
   if(age>=entranceMs&&(entryFrames>=3||age>=entranceMs+2000)&&(valley.prepared(body.x,body.z,body.y)||age>=entranceMs+2000)){
    hooks.panel('play');
   }
  }
  if(playing&&(!limited||pixelTarget!==4320)&&graphics.sample(interval)){
   if(pixelTarget===4320)resize();
   else applyGraphics();
  }
  ui(now);
 }

 applyGraphics();move(start);
 // Start compiling concealed shards, dust and camera tools alongside the
 // first scene. A first impact should only pay for the fracture simulation.
 // On iOS compile the visible passes over the warm frames. Compiling
 // every hidden shop, vehicle and fracture at once spikes driver memory.
 if(limitedEntry)programs=true;
 else void film.prepare(scene,camera).then(()=>{programs=true},()=>{programs=true});
 // Rotation, keyboard and fullscreen can report multiple sizes in a frame.
 // Keep the last one, even when the size changed in a background tab.
 const observer=new ResizeObserver(()=>{resizePending=true});observer.observe(canvas);
 let recovered=false,restoring=false,deadline=0;
 function lost(){
  if(!restoring||disposed)return;
  restoring=false;
  hooks.fail('Se ha interrumpido la imagen 3D. Vuelve a abrir el distrito para continuar.','lost');
 }
 canvas.addEventListener('webglcontextlost',event=>{
  event.preventDefault();
  if(disposed)return;
  fault=true;cancelAnimationFrame(frame);restoring=true;
  coastLine.releaseTargets();
  film.releaseTargets();
  preview.reset(preview.pending);
  entryClock?.pause(performance.now());
  if(played)save(true);
  suspend();sound.hush(true);
  if(recovered){lost();return}
  hooks.restoring?.(true);
  deadline=window.setTimeout(lost,12000);
 },{signal});
 canvas.addEventListener('webglcontextrestored',()=>{
  if(disposed||!restoring||recovered)return;
  recovered=true;
  try{
   // Three has already discarded its WebGL handles. Recreate content made
   // by rendering (not backed by an image) and keep the live simulation.
   renderer.resetState();
   renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap;
   coastLine.restore();
   resize(true,true);
   blocks.prime(renderer);
   // On a recovered iPhone repeat the normal incremental warm-up instead
   // of compiling the whole world when the driver has just run out of memory.
   void (limitedEntry?Promise.resolve():film.prepare(scene,camera)).then(()=>{
    if(!restoring||disposed||gl.isContextLost())return;
    clearTimeout(deadline);
    fault=false;restoring=false;programs=true;last=0;
    if(view==='arrival'&&!document.hidden)entryClock?.resume(performance.now());
    hooks.restoring?.(false);
    sound.hush(document.hidden);
    frame=requestAnimationFrame(tick);
   },lost);
  }catch{lost()}
 },{signal});
 frame=requestAnimationFrame(tick);
 return {
  surroundingsReady:(essential=false)=>started&&!fault&&openingStreet.ready&&(essential||!preview.pending)&&valley.prepared(body.x,body.z,body.y,essential),
  streetWork:valley.builtUnits,
  checkpoint:()=>played&&save(true),
  cue(job=false){
   if(!job)return cue();
   if(theatrePrompt())return '';
   const task=village.panel()??crew.panel()??clinica.panel()??jobs.panel();
   return task?.button??'';
  },
  barrio:agenda.api,farm:farm.api,
  broma(action){
   if(farm.riding||war||preparing||pastime()||hunt.active||courtSide||passenger.active||gantry.current||fare.travelling||flying){hooks.notify('Termina la actividad primero');return}
   pranks.act(action);stamp=0;
  },
  async fiesta(action,id){
   if(farm.riding||war||preparing||road.detained)return 'Vuelve al modo libre';
   if(action==='edit'){
    const issue=social.edit(id);if(!issue)hooks.panel('house');return issue;
   }
   if(action==='permit'||action==='approve'||action==='reject'){const issue=social.act(action,id);stamp=0;return issue}
   if(action==='attend'||action==='patio'){
    if(road.wanted||driver.driving||jobs.site)return 'Primero termina la actividad';
    const current=room;
    try{await getValley()}catch{return 'No se pudo cargar el pueblo'}
    if(disposed||current!==room||war||view!=='pueblo')return 'La sala ha cambiado';
    const plot=villas.own();
    if(action==='patio'&&!villas.sites.has(plot))return 'Guarda primero tu vivienda';
    const destination=action==='patio'?{...homeAddress(plot),...housePoint(plot,5.5,3.54),y:.15}:social.attend();if(!destination)return 'Invitación caducada o casa todavía sin cargar';
    move(destination);if(action==='patio')pitch=-.14;hooks.panel('play');return;
   }
   if(pastime()||hunt.active||passenger.active||driver.driving||flying||body.swimming||gantry.current||fare.travelling||carsAbove.riding()||duel.heldBy||duel.thrown)return 'Termina la actividad primero';
   if(action==='chair'){
    const issue=lawn.deploy(yaw);if(issue)return issue;third=false;pitch=-.15;
   }else if(action==='mask'){
    const issue=unmask();if(issue)return issue;
   }else if(action==='call'){
    phoneUntil=performance.now()+8000;talk('call');
   }else{
    const issue=social.act(action,id);if(issue)return issue;
    if((action==='party'&&social.panel().party)||action==='dance'){
     const host=housePoint(villas.own(),5,1.8);yaw=Math.atan2(body.x-host.x,body.z-host.z);pitch=-.19;aim.clear();
    }
   }
   stamp=0;hooks.panel('play');return;
  },
  get visiting(){return !!social.guest},
  guestEdit:()=>({id:social.guest?.id,status:social.result()}),
  residence(){
    const guest=social.guest;
    const info=villas.info();
    if(guest)return {...info,design:structuredClone(guest.plan),plot:guest.seat};
    return !info.design&&villas.preview!==undefined?{...info,plot:villas.preview}:info;
  },
  furnish(plan){
   if(view!=='house'||war||preparing)return 'Abre tu vivienda desde la pausa';
   if(social.guest)return social.furnish(plan);
   const issue=villas.save(plan);
   if(!issue){life.stop();stamp=0;villas.step(performance.now(),room?.serverTime()??Date.now(),false,!driver.driving&&!passenger.active&&!flying)}
   return issue;
  },
  async goHome(){
   if(war||road.wanted||road.detained||preparing)return 'Espera a que termine la actividad';
   try{await getValley()}catch{return 'No se ha podido abrir el mapa'}
   if(disposed||view!=='house'||!wallet.house||war)return 'Guarda primero tu casa';
   move(homeAddress(villas.info().plot));hooks.panel('play');return;
  },
  serviceCar(id,action,value,bay){
   if(view!=='house'||war||road.detained||road.wanted)return 'Ahora no puedes gestionar el coche';
   if(bay!==undefined&&(!wallet.house||![0,1].includes(bay)))return 'Compra la vivienda para usar tu garaje';
   const slot=bay===undefined?undefined:{...housePoint(villas.info().plot,12+4*bay,8.2),y:.12};
   if(slot&&Math.hypot(body.x-slot.x,body.z-slot.z)>70)return 'Ve primero a casa para aparcar en el garaje';
   const problem=driver.manageCar(id,action,value,slot);
   if(!problem){stamp=0;if(!room)save()}
   return problem;
  },
  view:changeView,shop,interact,workshop:openGarage,chooseCar,save,load,finishCar,
  inventory:inventory(wallet,()=>view==='boutique'&&exhibit.ready||!war&&!driver.driving&&!!atMarket(body)),
  jobAction(){act('lever')},
  async chooseJob(key,short){
   if(view!=='pause'||preparing||war)return 'Vuelve al modo libre para trabajar.';
   if(key==='finish'){jobs.finish();stamp=0;return}
   if(village.riding)return 'Termina la carrera de taxi';
   if(jobs.site)return 'Termina el turno actual antes de elegir otro.';
   if(road.wanted||road.detained||road.panel().race)return 'Termina la carrera o la persecución antes de trabajar.';
   if(!Object.hasOwn(sites,key))return 'Elige una oficina disponible.';
   const data=await getValley().catch(()=>undefined);
   if(!data||disposed||view!=='pause'||war||preparing||jobs.site)return 'No se pudo preparar la zona. Inténtalo otra vez.';
   const place=sites[key];
   cancel();fare.reset();undress();move(place);
   if(!jobs.select(key,valleyAddresses(data),short))return 'No hay destinatarios disponibles en esta zona.';
   stamp=0;
  },
  boatFish,resolveFish,
  driving(name){if(view==='play'){road.command(name);stamp=0}},
  async nightEvent(choice){
   if(jobs.site)return 'Termina el turno en Trabajos antes de competir.';
   if(view!=='pause'||war||preparing)return 'La prueba no está disponible en este modo.';
   const id=driver.drivingId;
   if(!valleyReady()){
    try{await getValley()}catch{return 'No se ha podido cargar el recorrido. Vuelve a intentarlo.'}
   }
   if(disposed||view!=='pause'||driver.drivingId!==id||war)return 'Vuelve a elegir la prueba.';
   if(room&&!night)return 'Activa la noche en tu sala para empezar.';
   const reason=road.launch(choice);
   if(reason)return reason;
   night=true;blocks.sunset.value=1;hooks.weather?.(night,rain);
   journey.snap();roadHits.reset();stamp=0;boom=-1;
  },
  licensed(){return wallet.licensed},
  exam(answers){
   if(view!=='boutique'||exhibit.id!=='autoescuela-agora'||!exhibit.ready||!qualifies(answers))return;
   wallet.pass();sound.hit('restore',0,.64);stamp=0;
  },
  preview(style){bay?.tune(style)},turnCar(dx,zoom){bay?.turn(dx,zoom)},
  avatar(value){setCharacter(value,seat);room?.sendAvatar(value)},
  night(value){night=value;room?.change({kind:'sky',sky:{night}})},
  rain(value){rain=value;room?.change({kind:'sky',sky:{rain}})},
  previewVoices(takes){sound.voices.preview(takes)},
  sound(value){return sound.set(value)},
  mix(value){sound.mix(value)},
  setFov(value){fov=fieldOfView(value)},
  setGraphics(settings){
   graphics.select(settings);
   if(graphics.current().target!==4320)failed8K=false;
   applyGraphics();
  },
  action:act,
  look:turn,steer(forward,strafe,at=performance.now()){if(view==='play')travel.thumb(forward,strafe,at)},
  reset(){if(!room){valley.sync([]);gadgets.clear();undress();driver.reset();movie.reset();trails.reset();gantry.reset();crowd.reset();visitors.reset();fare.reset();passenger.reset();workshopView.reset();ground.opening=opening=0;move(start);hooks.notify('Distrito restaurado')}},
  beginAt(place){
   if(view!=='cover'||room)return;
   start=place;
   preview.reset(place.x>350);
   move(place);stamp=0;
  },
  move(place){
   if(road.wanted||road.detained){hooks.notify('No puedes viajar durante la persecución');return}
   fare.reset();passenger.reset();
   if(room&&seat>0&&place.id.startsWith('vega-')){
    valley.focus(place.x,place.z,place.y);
    place=mapArrival(ground,place,seat);
   }
   move(place);war?.move()
  },mode,combat,cancel,pose,
  meet,connect(value,id,spawn){
   if(room!==value||seat!==id)farm.reset();
   if(value&&carsAbove.riding())carsAbove.leave(body);
   if(room!==value){coverMark.clear();jobs.finish();reactions.clear();hunt.clear();road.reset();leaveActivity();exitCourt();court.clear();duel.clear();gadgets.clear();driver.reset()}
   if(room!==value&&war)finishBattle();
   attemptAt=0;social.reset();news.reset();village.reset();crew.reset();clinica.reset();agenda.cancel();room=value;villas.enter(value,id);setCharacter(player,id);
   if(!value){people=[];gantry.leave(true);return}
   if(spawn){
    Object.assign(body,bodyAt(spawn.x,spawn.z,spawn.y));
    valley.focus(body.x,body.z,body.y);
    ground.reconcile(body);
    yaw=spawn.yaw;pitch=spawn.pitch;journey.snap();
    buoyancy=body.swimming?.646:0;Object.assign(sole,boots());
    flying=!!(spawn.action&128);
   }else if(id&&!meet()){
    const landing=start.id.startsWith('vega-')?mapArrival(ground,start,id):{...start,x:start.x+(id%2?1:-1)*Math.ceil(id/2)*.98};
    move(landing);
    if(start.id==='estudio')yaw=between(start.yaw+Math.atan2(body.x-start.x,16.5));
   }
  },
  sync(snapshot,quiet){
   if(snapshot.sky||quiet){
    night=snapshot.sky?.night??false;
    rain=snapshot.sky?.rain??false;
    hooks.weather?.(night,rain);
   }
   streetInbox.accept(snapshot.volleys,quiet,h=>h.id>=256?visitors.remoteHit(h):crowd.remoteHit(h));
   const changes=quiet||!snapshot.damageUnchanged||snapshot.broken.length!==ground.broken.size+valley.damage.size;
   if(changes){
    valley.sync(snapshot.broken.map(Number),quiet);
    if(!driver.driving&&!flying&&body.x>350&&body.y>=0&&!ground.safe(body))ground.reconcile(body);
   }
   if(changes||snapshot.impacts?.length)workshopView.sync(snapshot,quiet);
   gantry.sync(snapshot,quiet);
   if(!quiet&&snapshot.bridge!==opening){
    if(controlAt(body))sound.hit('lift');
    hooks.notify(snapshot.bridge?'La pasarela se está abriendo':'La pasarela se está cerrando');
   }
   const next=snapshot.bridgePosition??snapshot.bridge;
   if(!quiet&&snapshot.bridge!==opening){
    bridgeLag=snapshot.bridgePosition===undefined?0:clamp((next-ground.opening)*Math.sign(next-opening)/.62,0,.525);
   }
   opening=snapshot.bridge;
   if(quiet){ground.opening=next;bridgeLag=0}
  },
  print(){return press(ground,city.places,opening)},
  orbit(film){orbitStart=film?performance.now():0;orbitOrigin=panorama},
  async picture(){
   if(gallery)gallery.draw(0,true);
   else film.draw(scene,camera,false,blocks.sunset.value);
   if(view==='postcard'){
    const photo=document.createElement('canvas');
    photo.width=512;photo.height=288;
    const w=Math.min(canvas.width,canvas.height*16/9),h=w*9/16;
    photo.getContext('2d')?.drawImage(canvas,(canvas.width-w)/2,(canvas.height-h)/2,w,h,0,0,512,288);
    printStory('La foto del día',nearest.zone+' · '+nearest.name,photo);
    room?.story?.('foto');
   }
   return new Promise<Blob>((resolve,reject)=>canvas.toBlob(data=>data?resolve(data):reject(new Error('No se pudo guardar la vista.')),'image/jpeg',.96));
  },
  dispose(){
   events.dispose();crew.dispose();clinica.dispose();agenda.dispose();village.dispose();social.dispose();news.reset();pranks.dispose();jobs.finish();speedCheck.dispose();chaseJob.dispose();clothes.dispose();
   lockMovement(false);
   disposed=true;hunt.dispose();road.dispose();driver.release();leaveShop();cancelAnimationFrame(frame);observer.disconnect();lifetime.abort();
   if(document.pointerLockElement===canvas)document.exitPointerLock();
   farm.dispose();responseTeam.dispose();villas.dispose();forecourt.dispose();bay?.dispose();visitors.dispose();valley.dispose();diesel.stop();driver.dispose();ride.dispose();commutersView.dispose();trains.dispose();
   for(const game of activities)game.dispose();
   club.dispose();
   troupe.dispose();tow.dispose();coverMark.dispose();court.dispose();kit.dispose();gadgets.dispose();war?.dispose();carsAbove.dispose();crowd.dispose();sound.dispose();movie.dispose();drizzle.dispose();lamps.dispose();soot.dispose();trails.dispose();workshopView.dispose();bridge.dispose();sparks.dispose();blocks.dispose();
   for(const unit of remote.values()){if(unit.seatProp)recycleChair(unit.seatProp);unit.weapon?.dispose();unit.model.dispose();unit.wing.dispose()}
   sail.dispose();
   local.dispose();hands.dispose();dressing.dispose();film.dispose();coastLine.dispose();
   clearTimeout(deadline);preview.dispose();
   renderer.resetState();renderer.dispose();
   if(limitedEntry){renderer.forceContextLoss();canvas.width=canvas.height=1}
  }
 };
}
