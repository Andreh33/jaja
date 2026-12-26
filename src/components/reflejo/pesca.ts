import * as T from 'three';
import type {Ground} from './ground';
import type {instrument} from './sound';
import {castAt,landing,type Bank,type Shore} from './pesca-orilla';
import {aguaDePesca} from './vega/ribera';
import {floatSignal} from './vega/canchales';
import {equipment} from './pesca-equipo';
import {basicGear,encounter,fishFor,fightStep,rods,reels,lures,methods,species,type FishingGear,type Fish} from './pesca-reglas';

type Status={title:string;score:string;hint:string;button:string;meter?:number;tension?:number;progress?:number;legendary?:boolean};
type Options={gear:()=>FishingGear;catch:(fish:Fish)=>void;boat:()=>number|undefined};
type Stage='bait'|'ready'|'cast'|'wait'|'bite'|'reel'|'lift'|'caught'|'lost';
const {min,max,sin,cos,abs,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const kg=(n:number)=>n.toFixed(2).replace('.',',')+' kg';
const classic={...basicGear,method:2,lure:1};

export function pesca(scene:T.Scene,ground:Ground,mobile:boolean,sound?:Pick<ReturnType<typeof instrument>,'hit'>,options?:Options){
 const near=landing(),at=new T.Vector3(),returning=new T.Vector3(),hand=new T.Vector3();
 const bank={x:0,y:0,z:0};
 const hook={x:0,z:0},pivot={x:0,z:0},target={x:0,z:0};
 const waterMark=floatSignal(scene);
 let lineLimit=0,remaining=0;
 let kit:ReturnType<typeof equipment>|undefined,shore:Shore|undefined;
 let stage:Stage='bait',age=0,clock=0,held=false,pressure=0,progress=0;
 let wait=0,duration=0,wind=0,reel=0,click=0,deadline=0;
 let cm=0,mass=0,record=0,newRecord=false,total=0,attempt=0,reason='';
 let gear=basicGear,fish:Fish|undefined,eye=0,aboard=false;
 const fight={pressure:0,progress:0,loose:0,over:0};
 let heading=0,aim=0,far=0,lip=0,charge=0,seed=options?Math.floor(Math.random()*4294967296):1093,warning=0;
 let splashAt=Infinity,backcast=0,releaseGrip=0;
 const grip=()=>smoothstep(age,0,.39)*(1-smoothstep(wind,.031,.24));
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const biteTime=()=>(mobile?2.16:1.75)+rods[gear.rod].power;
 // A tap clears the reeds. Holding keeps building from that same power,
 // then the meter sweeps back for a shorter throw.
 const power=()=>.15+.85*(1-abs((.461+max(0,wind-.128)*.913)%2-1));
 const winding=()=>smoothstep(wind,0,.222)*(.221+.513*power());
 const distance=()=>far+(lip-far)*progress;
 function cue(b:Bank){
  if(shore)return 'Guardar la caña';
  return options?.boat()!==undefined||near(b)?'Pescar':undefined;
 }
 function change(next:Stage){stage=next;age=0}
 function stop(){
  waterMark.z=0;
  shore=undefined;held=false;wind=0;fish=undefined;
  if(kit)kit.root.visible=false;
 }
 function water(b:Bank,yaw:number){
  return aboard?{yaw,gap:.86,lake:b.z<0}:near(b,true);
 }
 function start(b:Bank,yaw=0){
  if(shore)return;
  aboard=options?.boat()!==undefined;
  const place=water(b,yaw);
  if(!place)return;
  shore=place;bank.x=b.x;bank.z=b.z;bank.y=b.y;
  heading=aim=place.yaw;
  change('bait');clock=wind=reel=warning=pressure=progress=0;held=false;
  if(!kit){kit=equipment(mobile);scene.add(kit.root)}
  kit.reset();kit.root.visible=true;splashAt=Infinity;
  sound?.hit('cloth',.14,.238,1.211);
  update(0,0,b,heading,-.19);
  return {yaw:heading,pitch:-.19};
 }
 function lost(message:string){
  reason=message;change('lost');
  pressure=0;held=false;
  sound?.hit('water',-.106,.386,.719);
 }
 function launch(){
  if(!shore)return;
  releaseGrip=grip();backcast=winding();charge=power();wind=0;
  const place=water(bank,aim);
  if(!place){lost('Acércate a la orilla para lanzar');return}
  shore=place;
  const path=castAt(bank,place,aim,charge,rods[gear.rod].range);
  if(!path){lost('No hay calado');return}
  heading=path.yaw;far=path.far;lip=path.lip;
  hook.x=bank.x-far*sin(heading);hook.z=bank.z-far*cos(heading);
  pivot.x=bank.x;pivot.z=bank.z;
  target.x=bank.x-lip*sin(heading);target.z=bank.z-lip*cos(heading);
  lineLimit=max(aboard?36:21,far+(aboard?24:12))+4*gear.reel;
  remaining=far-lip;
  change('cast');
  duration=.582+.022*far;
  pressure=progress=fight.over=fight.loose=fight.progress=0;
  wait=(gear.method===1?1.84:gear.method===3?3.11:2.49)+random()*3.241;
  // In standalone mode rotate the introductory catches without requiring
  // a wallet. With a profile the bait and the water determine every bite.
  if(options)fish=encounter(gear,charge,shore.lake,random);
  else{
   const index=[0,1,2,4][attempt++%4],s=species[index];
   fish=fishFor(index,s.min+Math.round((s.max-s.min)*(.19*charge+.66*random())),false)!;
  }
  cm=fish.cm;mass=fish.kg;
  sound?.hit('swoop',.136,.451,1.067+.437*charge);
 }
 function resolve(keep=false){
  if(stage!=='caught'||!shore||!fish)return;
  if(!keep&&kit){
   const x=target.x-kit.root.position.x;
   const z=target.z-kit.root.position.z;
   kit.release(clock,x,surfaceAt(kit.root.position.x+x,kit.root.position.z+z),z,heading);
   splashAt=clock+.667;
  }
  change('bait');heading=shore.yaw;fish=undefined;held=false;wind=progress=pressure=0;
 }
 function pulse(down:boolean){
  if(!shore||held===down)return;
  if(stage==='caught'&&options)return;
  // Collecting the rig is a separate gesture. Releasing this first tap must
  // never launch it, even when held down through the entire pickup.
  if(stage==='bait'||stage==='lost'||stage==='caught'){
   if(!down||(stage!=='bait'&&age<=.28))return;
   if(stage==='caught')resolve();
   change('ready');heading=shore.yaw;wind=progress=pressure=0;
   sound?.hit('cloth',-.19,.28,1.14);
   return;
  }
  held=down;
  if(stage==='ready'){
   if(down){wind=0;sound?.hit('steel',.185,.144,1.574)}
   else launch();
   return;
  }
  if(!down)return;
  if(stage==='wait'){lost('Demasiado pronto');return}
  if(stage==='bite'){
   change('reel');pressure=fight.pressure=.39;fight.progress=progress;click=clock;
   sound?.hit('swoop',.14,.418,1.668);
   sound?.hit('water',-.142,.519,1.434);
  }
 }
 function advance(dt:number){
  clock+=dt;age+=dt;
  if(clock>=splashAt){splashAt=Infinity;sound?.hit('water',-.054,.438,1.316)}
  if(stage==='ready'){
   if(held)wind+=dt;
   return;
  }
  if(stage==='cast'){
   if(age>=duration+.122){change('wait');sound?.hit('water',0,.581,1.176)}
   return;
  }
  if(stage==='wait'){
   if(gear.method===1){
    reel+=dt*3.4*reels[gear.reel].gain;
    progress=.37*min(1,age/wait);
   }
   if(age>=wait){
    change('bite');deadline=.54;sound?.hit('bell',.047,.493,1.656);
    sound?.hit('water',-.116,.532,1.414);
   }
   return;
  }
  if(stage==='bite'){
   if(age>deadline){deadline=age+.561;sound?.hit('glass',-.073,.173,1.594)}
   if(age>biteTime())lost('El pez se escapó');
   return;
  }
  if(stage==='lift'){
   if(age>=.814){
    change('caught');total++;
    newRecord=mass>record;record=max(mass,record);
    sound?.hit('restore',0,.441,newRecord?1.474:1.176);
    held=false;
    if(fish)options?.catch(fish);
   }
   return;
  }
  if(stage!=='reel'||!fish)return;
  const loss=fightStep(fight,gear,fish,age,dt,held,max(far,remaining+lip));
  pressure=fight.pressure;progress=fight.progress;
  if(loss){lost(loss);sound?.hit('steel',.162,.272,1.95);return}
  if(held){
   reel+=dt*(12.67-5.73*pressure)*reels[gear.reel].gain;
   if(clock>=click){
    click=clock+.148+.047*pressure;sound?.hit('steel',.219,.121,1.574-.391*pressure);
   }
  }
  if(pressure>=.815&&clock>warning){warning=clock+.461;sound?.hit('brass',0,.191,.892)}
  if(progress>=1){
   change('lift');pressure=0;kit?.species(fish.species,fish.legendary);
   sound?.hit('water',-.123,.641,.914);
  }
 }
 function surfaceAt(x:number,z:number){
  return .058+(ground.extension?.relativeRise?.(x,z)??0)-eye;
 }
 // Keep a resting float fixed in the world. As the line comes in, aim for
 // the current shore or canoe, even if the player has walked along a bend.
 function follow(b:Bank){
  if((pivot.x-b.x)**2+(pivot.z-b.z)**2<.24**2)return;
  pivot.x=b.x;pivot.z=b.z;
  const site=aboard?undefined:near(b);
  if(!aboard&&!site)return;
  const yaw=site?.yaw??heading,gap=site?site.gap+1.45:2.37;
  const x=b.x-gap*sin(yaw),z=b.z-gap*cos(yaw);
  if(aguaDePesca(x,z)){target.x=x;target.z=z}
  else if(aboard){target.x=b.x+gap*sin(yaw);target.z=b.z+gap*cos(yaw)}
 }
 function update(dt:number,_time:number,b:Bank,yaw:number,pitch:number){
  waterMark.z=0;
  if(!shore||!kit)return;
  const boat=options?.boat();
  if((boat!==undefined)!==aboard||!aboard&&b.y<-.6){stop();return}
  if(stage==='bait'||stage==='ready'||stage==='lost'){
   bank.x=b.x;bank.y=b.y;bank.z=b.z;
   const current=options?.gear()??classic;
   if(current!==gear){
    if(current.lure!==gear.lure||current.method!==gear.method){change('bait');held=false;wind=0}
    gear=current;kit.configure(gear);
   }
  }else if(stage!=='caught'&&stage!=='lift'){
   follow(b);
   if((b.x-hook.x)**2+(b.z-hook.z)**2>lineLimit**2||abs(bank.y-b.y)>1.2)
    lost('Te alejaste del lance');
   else if(progress>.9&&(b.x-target.x)**2+(b.z-target.z)**2>9**2)
    lost('Vuelve a la orilla para recoger');
  }
  aim=yaw;
  const step=clamp(dt,0,.16),steps=Math.ceil(step*60);
  for(let i=0;i<steps;i++)advance(step/steps);
  eye=boat??b.y+1.578;
  kit.root.position.set(b.x,eye,b.z);
  const loading=stage==='ready'&&held;
  const fly=stage==='cast',fight=stage==='reel';
  const lift=stage==='lift'?smoothstep(age,0,.814):stage==='caught'?1:0;
  const raise=loading?winding():fly?(backcast+(.737-backcast)*smoothstep(age,0,.119))*(1-smoothstep(age,.119,.353)):
   fight?.159+.437*(1-smoothstep(age,0,.571))+.073*sin(6.52*age):.353*lift;
  const tip=kit.hold(yaw,pitch,clock,raise,pressure,reel);
  if(stage==='bait'||stage==='ready'||stage==='lost'){
   at.copy(tip);at.y-=.769;at.x+=.088*sin(2.46*clock);at.z+=.068*cos(2.46*clock);
   kit.display(at,clock,.017,0,0,0,0,stage==='ready'?grip():0);return;
  }
  const run=distance();
  const sway=(fight?.587:.061)*sin(2.345*clock)*min(1,(run-lip)*.71);
  const x=(bank.x-far*sin(heading))*(1-progress)+target.x*progress+sway*cos(heading);
  const z=(bank.z-far*cos(heading))*(1-progress)+target.z*progress-sway*sin(heading);
  hook.x=x;hook.z=z;remaining=Math.hypot(x-target.x,z-target.z);
  // Match cauces.ts' local .047 m water plane and terrain deformation.
  const surface=surfaceAt(x,z);
  const bite=stage==='bite',nibble=stage==='wait'&&wait-age<.735;
  const sink=gear.method===3?.42:gear.method===0?.14:0;
  const dip=bite?.197+.074*sin(21*age):fight?.097+.052*cos(17*age):nibble?.054*sin(14*age):0;
  at.set(x-b.x,surface+.016*cos(3.289*clock)-dip,z-b.z);
  if(!fly)at.y-=sink*(stage==='wait'?smoothstep(age,0,.68):1);
  let splash=stage==='wait'?max(.147,1-age*1.356):fight?.644:bite?1:0;
  if(fly){
   const t=clamp((age-.122)/duration,0,1);
   hand.copy(tip);hand.y-=.769*(1-t);
   at.lerpVectors(hand,at,t);at.y+=4*t*(1-t)*(1.244+1.367*charge);
  }
  if(lift>0){
   kit.trophy(returning,cm*.01,clock);at.lerp(returning,lift);
   at.y+=.567*sin(PI*lift);splash=0;
  }
  const slack=fly?.182:lift>0?.025:fight?.128*(1-pressure):.247;
  if(!fly && !lift && splash>0)waterMark.set(x,z,splash);
  kit.display(at,clock,slack,splash,surface,lift,cm*.01,fly?releaseGrip*(1-smoothstep(age,0,.122)):0);
 }
 function status():Status{
  const title=shore?.lake?'Los Canchales':'Río Guadiana';
  const score=total?total+(total===1?' captura':' capturas')+' · Récord '+kg(record):
   options?methods[gear.method].name+' · '+rods[gear.rod].name:'Pesca de orilla';
  if(stage==='bait')return {title,score,hint:'Recoge el cebo · '+lures[gear.lure].name,button:'Cebo'};
  if(stage==='ready')return {title,score,hint:held?'Suelta para lanzar':lures[gear.lure].name+' en mano · Toca para lanzar o mantén para cargar',button:'Lanzar',meter:held?power():undefined};
  if(stage==='cast')return {title,score:far.toFixed(1).replace('.',',')+' m',hint:'Lanzando…',button:'Lance'};
  if(stage==='wait'){
   const hints=['Espera el tirón del boile','Recogida lenta · Espera la picada','Espera a que se hunda la boya','El plomo está en el fondo · Espera'];
   return {title,score,hint:wait-age<.735?'El sedal se mueve… espera':hints[gear.method],button:'Esperar'};
  }
  if(stage==='bite')return {title,score:'¡Picada!',hint:'Toca ahora para clavar',button:'Clavar',meter:max(0,1-age/biteTime())};
  if(stage==='lost')return {title,score:reason,hint:'Recoge el cebo para volver a lanzar',button:'Repetir'};
  if(stage==='reel'){
   const hint=pressure>.77?'¡Suelta! El sedal se tensa':pressure<.198?'¡Mantén para recoger!':
    held?'Suelta antes de llegar al tope':'Mantén para recoger · Suelta para aflojar';
   return {title,score:'Faltan '+remaining.toFixed(1).replace('.',',')+' m · Tensión '+Math.round(pressure*100)+' %',
    hint,button:pressure>.77?'Soltar':'Recoger',meter:pressure,tension:pressure,progress,legendary:fish?.legendary};
  }
  if(stage==='lift')return {title,score:'¡Ya lo tienes!',button:'Captura',hint:'Recuperando el sedal'};
  return {title:fish?.legendary?'¡Legendario!':newRecord?'¡Nuevo récord!':title,score:fish?.name+' · '+cm+' cm · '+kg(mass),
   button:options?'Captura':'Repetir',hint:options?'Guárdalo o devuélvelo al agua':'Toca para devolverlo y recoger el cebo',legendary:fish?.legendary};
 }
 return {get active(){return !!shore},cue,start,update,pulse,status,stop,resolve,dispose(){
  stop();kit?.dispose();kit=undefined;
 }};
}
