import * as T from 'three';
import type {Ground} from './ground';
import type {instrument} from './sound';
import {castAt,landing,type Bank,type Shore} from './pesca-orilla';
import {equipment} from './pesca-equipo';

type Status={title:string;score:string;hint:string;button:string;meter?:number};
type Stage='ready'|'cast'|'wait'|'bite'|'reel'|'lift'|'caught'|'lost';
const {min,max,sin,cos,abs,PI}=Math;
const {clamp,smoothstep}=T.MathUtils;
const names=['Carpa','Barbo','Boga','Perca americana'];
const kg=(n:number)=>n.toFixed(2).replace('.',',')+' kg';

export function pesca(scene:T.Scene,ground:Ground,mobile:boolean,sound?:Pick<ReturnType<typeof instrument>,'hit'>){
 const near=landing(),at=new T.Vector3(),returning=new T.Vector3(),hand=new T.Vector3();
 const bank={x:0,y:0,z:0};
 let kit:ReturnType<typeof equipment>|undefined,shore:Shore|undefined;
 let stage:Stage='ready',age=0,clock=0,held=false,pressure=0,progress=0;
 let wait=0,duration=0,wind=0,reel=0,loose=0,over=0,click=0,deadline=0;
 let species=0,cm=0,mass=0,record=0,newRecord=false,total=0,attempt=0,reason='';
 let heading=0,aim=0,far=0,lip=0,charge=0,seed=1093,warning=0;
 let splashAt=Infinity,backcast=0;
 const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
 const biteTime=mobile?2.16:1.75;
 // A tap clears the reeds. Holding keeps building from that same power,
 // then the meter sweeps back for a shorter throw.
 const power=()=>.15+.85*(1-abs((.461+max(0,wind-.128)*.913)%2-1));
 const winding=()=>smoothstep(wind,0,.222)*(.221+.513*power());
 const distance=()=>far+(lip-far)*progress;
 function cue(b:Bank){
  if(shore)return 'Guardar la caña';
  return near(b)?'Pescar':undefined;
 }
 function change(next:Stage){stage=next;age=0}
 function stop(){
  shore=undefined;held=false;wind=0;
  if(kit)kit.root.visible=false;
 }
 function start(b:Bank){
  if(shore)return;
  const place=near(b,true);
  if(!place)return;
  shore=place;bank.x=b.x;bank.z=b.z;bank.y=b.y;
  heading=aim=place.yaw;
  change('ready');clock=wind=reel=warning=pressure=progress=0;held=false;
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
  backcast=winding();charge=power();wind=0;
  const path=castAt(bank,shore,aim,charge);
  if(!path){lost('No hay calado');return}
  heading=path.yaw;far=path.far;lip=path.lip;
  change('cast');
  duration=.582+.022*far;
  pressure=progress=loose=over=0;
  wait=2.49+random()*3.241;
  // Session record survives leaving a spot and changing riverbanks.
  const row=shore.lake?[0,3,1,0,2,3]:[1,2,0,1,3,2];
  species=row[attempt++%row.length];
  cm=Math.round([33,26,17,24][species]+[42,35,18,26][species]*(.237*charge+.763*random()));
  mass=Math.max(.08,Math.round(cm**3*[1.8,1.13,1.04,1.51][species]*.001)/100);
  sound?.hit('swoop',.136,.451,1.067+.437*charge);
 }
 function pulse(down:boolean){
  if(!shore||held===down)return;
  held=down;
  if(stage==='ready'){
   if(down){wind=0;sound?.hit('steel',.185,.144,1.574)}
   else launch();
   return;
  }
  if(!down)return;
  if(stage==='caught'||stage==='lost'){
   if(age>.28){
    if(stage==='caught'){
     const x=-sin(heading)*(lip+.517),z=-cos(heading)*(lip+.517);
     kit?.release(clock,x,surfaceAt(bank.x+x,bank.z+z),z,heading);
     splashAt=clock+.667;
    }
    change('ready');heading=shore.yaw;wind=0;progress=0;pressure=0;
   }
   return;
  }
  if(stage==='wait'){lost('Demasiado pronto');return}
  if(stage==='bite'){
   change('reel');pressure=.39;click=clock;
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
   if(age>=wait){
    change('bite');deadline=.54;sound?.hit('bell',.047,.493,1.656);
    sound?.hit('water',-.116,.532,1.414);
   }
   return;
  }
  if(stage==='bite'){
   if(age>deadline){deadline=age+.561;sound?.hit('glass',-.073,.173,1.594)}
   if(age>biteTime)lost('El pez se escapó');
   return;
  }
  if(stage==='lift'){
   if(age>=.814){
    change('caught');total++;
    newRecord=mass>record;record=max(mass,record);
    sound?.hit('restore',0,.441,newRecord?1.474:1.176);
   }
   return;
  }
  if(stage!=='reel')return;
  // A fish surges in short bursts. Under load it takes line even when
  // the crank is still. Release to reset the drag before the next burst.
  const pull=.077*min(1,mass/3)+.223*max(0,sin(age*3.745+species))**3;
  pressure=clamp(pressure+dt*(pull+(held?.366:-.614)),0,1);
  over=pressure>=.986?over+dt:max(0,over-3.1*dt);
  loose=pressure<.09?loose+dt:0;
  if(over>.291){lost('Se rompió el sedal');sound?.hit('steel',.162,.272,1.95);return}
  if(loose>1.895){lost('Se soltó el anzuelo');return}
  if(held){
   reel+=dt*(12.67-5.73*pressure);
   progress=min(1,progress+dt*(.262-.091*pull)/(1+far*.011+mass*.039));
   if(clock>=click){
    click=clock+.148+.047*pressure;sound?.hit('steel',.219,.121,1.574-.391*pressure);
   }
  }else progress=max(0,progress-dt*(.008+.063*pull));
  if(pressure>=.815&&clock>warning){warning=clock+.461;sound?.hit('brass',0,.191,.892)}
  if(progress>=1){
   change('lift');pressure=0;kit?.species(species);
   sound?.hit('water',-.123,.641,.914);
  }
 }
 function surfaceAt(x:number,z:number){
  return .058+(ground.extension?.relativeRise?.(x,z)??0)-bank.y-1.578;
 }
 function update(dt:number,_time:number,b:Bank,yaw:number,pitch:number){
  if(!shore||!kit)return;
  if((b.x-bank.x)**2+(b.z-bank.z)**2>1.2**2||abs(bank.y-b.y)>.58){stop();return}
  aim=yaw;
  const step=clamp(dt,0,.16),steps=Math.ceil(step*60);
  for(let i=0;i<steps;i++)advance(step/steps);
  const eye=b.y+1.578;
  kit.root.position.set(b.x,eye,b.z);
  const loading=stage==='ready'&&held;
  const fly=stage==='cast',fight=stage==='reel';
  const lift=stage==='lift'?smoothstep(age,0,.814):stage==='caught'?1:0;
  const raise=loading?winding():fly?(backcast+(.737-backcast)*smoothstep(age,0,.119))*(1-smoothstep(age,.119,.353)):
   fight?.159+.437*(1-smoothstep(age,0,.571))+.073*sin(6.52*age):.353*lift;
  const tip=kit.hold(yaw,pitch,clock,raise,pressure,reel);
  if(stage==='ready'||stage==='lost'){
   at.copy(tip);at.y-=.769;at.x+=.088*sin(2.46*clock);at.z+=.068*cos(2.46*clock);
   kit.display(at,clock,.017,0,0,0,0);return;
  }
  const run=distance();
  const sway=(fight?.587:.061)*sin(2.345*clock)*min(1,(run-lip)*.71);
  const x=bank.x-run*sin(heading)+sway*cos(heading),z=bank.z-run*cos(heading)-sway*sin(heading);
  // Match cauces.ts' local .047 m water plane and terrain deformation.
  const surface=surfaceAt(x,z)+bank.y-b.y;
  const bite=stage==='bite',nibble=stage==='wait'&&wait-age<.735;
  const dip=bite?.197+.074*sin(21*age):fight?.097+.052*cos(17*age):nibble?.054*sin(14*age):0;
  at.set(x-b.x,surface+.016*cos(3.289*clock)-dip,z-b.z);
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
  kit.display(at,clock,slack,splash,surface,lift,cm*.01);
 }
 function status():Status{
  const title=shore?.lake?'Los Canchales':'Río Guadiana';
  const score=total?total+(total===1?' captura':' capturas')+' · Récord '+kg(record):'Pesca de orilla';
  if(stage==='ready')return {title,score,hint:held?'Suelta para lanzar':'Toca para lanzar · Mantén para cargar',button:'Lanzar',meter:held?power():undefined};
  if(stage==='cast')return {title,score:far.toFixed(1).replace('.',',')+' m',hint:'Lanzando…',button:'Lance'};
  if(stage==='wait')return {title,score,hint:wait-age<.735?'La boya se mueve… espera':'Espera a que se hunda la boya',button:'Esperar'};
  if(stage==='bite')return {title,score:'¡Picada!',hint:'Toca ahora para clavar',button:'Clavar',meter:max(0,1-age/biteTime)};
  if(stage==='lost')return {title,score:reason,hint:'Toca para volver a lanzar',button:'Repetir'};
  if(stage==='reel'){
   const hint=pressure>.77?'¡Suelta! El sedal se tensa':pressure<.198?'¡Mantén para recoger!':
    held?'Suelta antes de llegar al tope':'Mantén para recoger · Suelta para aflojar';
   return {title,score:'Faltan '+(distance()-lip).toFixed(1).replace('.',',')+' m · Tensión '+Math.round(pressure*100)+' %',
    hint,button:pressure>.77?'Soltar':'Recoger',meter:pressure};
  }
  if(stage==='lift')return {title,score:'¡Ya lo tienes!',button:'Captura',hint:'Recuperando el sedal'};
  return {title:newRecord?'¡Nuevo récord!':title,score:names[species]+' · '+cm+' cm · '+kg(mass),
   button:'Repetir',hint:'Toca para devolverlo y lanzar'};
 }
 return {get active(){return !!shore},cue,start,update,pulse,status,stop,dispose(){
  stop();kit?.dispose();kit=undefined;
 }};
}
