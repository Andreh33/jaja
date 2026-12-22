import * as T from 'three';
import type {Ground} from './ground';
import type {instrument} from './sound';
import {patio,flight,launch,type Bounce,type Sport} from './pistas-vuelo';
import {baskets,equipment} from './pistas-patio';
import {recycle} from './pistas-formas';
import {courtWalls,courts,madrono,madronoGround} from './pistas-madrono';

type Point={x:number;y:number;z:number};
type Score={title:string;score:string;hint:string;meter?:number};
const {abs,atan2,cos,sin,PI,hypot,min,max}=Math;
const {x,z,goal,hoop,height}=patio;
const attempts=5;
const c=cos(madrono.yaw),s=sin(madrono.yaw);
const localX=(b:Point)=>c*(b.x-madrono.x)-s*(b.z-madrono.z);
const localZ=(b:Point)=>s*(b.x-madrono.x)+c*(b.z-madrono.z);
function site(b:Point){
 if(abs(b.x-x)<12.215&&abs(b.z-z)<4.39)return -1;
 if(abs(b.x-madrono.x)>19||abs(b.z-madrono.z)>34||abs(localX(b))>12.63)return;
 for(let i=0;i<courts.length;i++)if(abs(localZ(b)-courts[i])<8.93)return i;
}

export function pistas(scene:T.Scene,ground:Ground,mobile:boolean,sound?:Pick<ReturnType<typeof instrument>,'hit'>){
 const yard=new T.Group();
 yard.name='Patio de Santo Tomás';yard.position.set(x,0,z);
 const clear=ground.fixtures(courtWalls());
 const fields:T.Group[]=[];
 let street:T.Group|undefined;
 let home:ReturnType<typeof baskets>|undefined;
 let ends:T.Object3D[]|undefined;
 let field=-1;
 let kit:ReturnType<typeof equipment>|undefined;
 const cache=new Map<Sport,ReturnType<typeof equipment>>();
 const goals=[-1,1].map(side=>ground.local(x+side*goal,z,1.67).filter(o=>
  abs(o.part.x-x-side*goal)<.01&&abs(o.part.z-z)<1.55&&o.part.solid!==false));
 const available=(s:number)=>!goals[s>0?1:0].some(o=>o.dead);
 function prepare(body:Point){
  const near=abs(body.x-x)<54&&abs(body.z-z)<39&&body.y> -3;
  if(near&&!home){home=baskets(mobile);yard.add(...home);scene.add(yard)}
  yard.visible=near;
  if(near&&home){home[0].visible=available(-1);home[1].visible=available(1)}
  const town=abs(body.x-madrono.x)<(mobile?96:169)&&abs(body.z-madrono.z)<(mobile?116:186);
  if(town&&!street){
   street=madronoGround(mobile);scene.add(street);
   const pair=baskets(mobile,true);
   for(const j of courts){
    const row=new T.Group();
    // Keep the hoop, ball and its contact shadow in the flight solver's frame.
    row.position.set(0,madrono.floor-patio.floor,j);row.add(...pair.map(g=>g.clone()));
    fields.push(row);street.add(row);
   }
  }
  if(street)street.visible=town;
 }
 const spot=new T.Vector3(),v=new T.Vector3(),held=new T.Vector3();
 let sport:Sport='futbol',side=1,basket=false;
 let shot=flight(sport),clock=0,press=-1,release=-1,spin=0,locked=false;
 let count=0,points=0,won=0,streak=0,prior=0,finish=-1,launched=false,range=0;
 let bonusZ=0,bonusY=0,tip='',tipUntil=0,warning='',accurate=false;
 function mark(){
  bonusZ=(count%2===0?1:-1)*[.87,1.027,.69,.958,.94][count%attempts];
  bonusY=[1.239,.567,1.486,.974,1.402][count%attempts];
 }
 function cue(body:Point){
  if(kit)return 'Salir de la pista';
  if(body.y<-.11||body.y>.39)return;
  const index=site(body);
  if(index===undefined)return;
  if(index>=0)return 'Jugar al baloncesto';
  const east=body.x>=x;
  if(!available(east?1:-1))return;
  return east?'Jugar al baloncesto':'Jugar al fútbol';
 }
 function stop(){
  if(kit)kit.group.visible=false;
  if(ends)for(const e of ends)e.children[1].scale.setScalar(1);
  kit=undefined;locked=false;release=press=-1;
 }
 function reset(){
  count=points=won=streak=prior=0;
  finish=press=release=-1;tipUntil=0;locked=false;accurate=false;
  mark();
 }
 function start(body:Point){
  const index=site(body);
  if(kit||index===undefined||!cue(body))return;
  prepare(body);
  field=index;
  const street=field>=0;
  const px=street?localX(body):body.x-x,pz=street?localZ(body)-courts[field]:body.z-z;
  ends=street?fields[field].children:home;
  basket=street||px>=0;side=px>=0?1:-1;sport=basket?'baloncesto':'futbol';
  shot=flight(sport,street);clock=spin=0;warning='';reset();
  kit=cache.get(sport);
  if(!kit){
   kit=equipment(sport,mobile);cache.set(sport,kit);
  }
  kit.group.rotation.y=side>0?0:PI;
  (street?fields[field]:yard).add(kit.group);
  kit.group.visible=true;
  const dx=(basket?hoop:goal)-side*px,dz=-side*pz;
  const yaw=(street?madrono.yaw:0)-side*PI/2-atan2(dz,max(1.3,dx));
  const pitch=atan2((basket?height:1.036)-1.61,max(2,hypot(dx,dz)-.61));
  update(0,0,body,yaw,pitch);
  return {yaw,pitch};
 }
 function power(){
  const t=clock-press;
  return press<0||t<.177?.63:Math.min(1,(t-.177)/.786);
 }
 function pulse(down:boolean){
  if(!kit)return;
  if(finish>=0){
   if(down&&clock-finish>.42)reset();
   return;
  }
  if(locked)return;
  if(down){
   if(press<0)press=clock;
   return;
  }
  if(press<0)return;
  if(warning){press=-1;return}
  accurate=clock-press>=.177&&abs(power()-.63)<.058;
  press=-1;release=clock;locked=true;launched=false;
  kit.points.visible=false;
  tipUntil=0;
 }
 function hit(kind:Bounce,strength:number){
  const voice=kind==='metal'?'steel':kind==='net'?'cloth':kind==='board'?'wood':'rubber';
  sound?.hit(voice,T.MathUtils.clamp(shot.p.z*.17,-1,1),strength*.57,kind==='metal'?1.81:basket?1.26:.87);
 }
 function scored(){
  const precise=!basket&&hypot(shot.z-bonusZ,shot.y-bonusY)<.349;
  const n=basket?(range>=6.75?3:2):precise?3:1;
  const value=n+Number(accurate);
  points+=value;won++;streak++;
  tip=basket?(n===3?'¡Triple!':shot.board?'¡A tablero!':shot.rim?'¡Dentro!':'¡Limpia!'):
    precise?'¡Gol en la diana!':'¡Gol!';
  tip+=' +'+value+(accurate?' · Potencia perfecta':'');
  tipUntil=clock+1.24;
  sound?.hit('bell',0,.52,1+.11*streak);
 }
 function finishThrow(){
  if(!shot.scored){
   streak=0;tip=shot.rim?(basket?'Tocó el aro':'¡Al palo!'):shot.board?'Al tablero':'Fuera';
   tipUntil=clock+.86;
  }
  locked=false;release=-1;count++;
  if(count===attempts){finish=clock;sound?.hit('restore',0,.44,won>=3?1.66:.83)}
  else mark();
 }
 function update(dt:number,_time:number,body:Point,yaw:number,pitch:number){
  prepare(body);
  if(!kit||!ends)return;
  if(site(body)!==field||body.y<-.11||body.y>2.15||(field===-1&&!available(side))){stop();return}
  clock+=T.MathUtils.clamp(dt,0,.16);
  const {target,ball,points:dots,shadow}=kit;
  const net=ends[side>0?1:0].children[1];
  const done=finish>=0;
  target.visible=!done;
  ball.visible=shadow.visible=!done;
  if(done){dots.visible=false;net.scale.setScalar(1);return}
  target.rotation.y=basket?0:-PI/2;
  target.rotation.x=basket?PI/2:0;
  target.position.set(basket?hoop:goal-.063,basket?height+.021:bonusY,basket?0:bonusZ);
  const reaction=clock-prior;
  const flash=prior>0&&reaction<.53?sin(reaction*PI/.53):0;
  net.scale.set(1+.108*flash,1+.42*flash,1+.108*flash);
  target.scale.setScalar((basket?.26:.349)*(1+flash*.65));
  target.material.color.setHex(flash>0?0x65ffbc:0xffbc41);
  if(locked){
   const delay=basket?.149:.098,age=clock-release;
   if(age<delay){
    const u=T.MathUtils.smoothstep(age,0,delay);
    shot.p.lerpVectors(held,spot,u);
    kit.show(shot.p,spin+u*.36);return;
   }
   if(!launched){shot.shoot(spot,v);launched=true;sound?.hit('rubber',0,.67,basket?1.24:.77)}
   const was=shot.scored;
   const step=min(dt,max(0,age-delay));
   shot.advance(step,hit);
   spin+=step*(basket?9.32:-13.71);
   if(!was&&shot.scored){prior=clock;scored()}
   kit.show(shot.p,spin);
   if(shot.done)finishThrow();
   return;
  }
  const angle=(field>=0?madrono.yaw:0)-side*PI/2-yaw,dx=cos(angle),dz=sin(angle);
  const px=(field>=0?localX(body):body.x-x)*side,pz=(field>=0?localZ(body)-courts[field]:body.z-z)*side;
  const distance=(basket?hoop:goal)-px;
  range=hypot(distance,pz);
  warning=distance<1.65?'Retrocede un poco':range>13.3?'Acércate a la línea central':
   dx<.416?'Mira hacia '+(basket?'la canasta':'la portería'):body.y>.39?'Vuelve al suelo':'';
  const charge=power(),loading=press>=0&&clock-press>.177;
  const gather=loading?charge:0;
  const forward=basket?.65:min(2.16,max(.7,distance-.77));
  held.set(px+dx*forward-dz*.177,
   basket?1.394+.105*gather+.026*sin(clock*3.86)+.58*sin(pitch):patio.floor+shot.r,
   pz+dz*forward+dx*.177);
  kit.show(held,spin);
  const reach=basket?.61:forward+.244;
  spot.set(px+dx*reach,basket?1.881:patio.floor+shot.r,pz+dz*reach);
  if(warning){dots.visible=false;return}
  const duration=launch(sport,spot,atan2(dz,dx),pitch,charge,v);
  kit.preview(spot,v,duration,loading&&abs(charge-.63)<.058);
 }
 function status():Score{
  const title=basket?'Baloncesto':'Fútbol';
  const score=points+' pts · '+(finish>=0?won+' de '+attempts:'Tiro '+(count+1)+'/'+attempts);
  const loading=press>=0&&clock-press>=.177;
  const hint=finish>=0?(won>=3?'Reto superado':'Fin de la serie')+' · Toca para repetir':
   clock<tipUntil?tip:locked?'Balón en juego':warning||
   (loading?'Suelta en verde · 63 %':basket?'Toca para tirar · Mantén para cargar':'Toca para chutar · Apunta al círculo dorado');
  return {title,score,hint,meter:loading?power():undefined};
 }
 return {cue,start,get active(){return !!kit},pulse,update,status,stop,dispose(){
  stop();clear();recycle(yard);if(street)recycle(street);
  cache.clear();ends=home=street=undefined;fields.length=0;
 }};
}
