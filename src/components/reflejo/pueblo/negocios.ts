import type {JobPanel} from '../jobs/shift';
import type {account} from '../vehicles/account';
import {mercados} from '../vega/oficinas';
import {gamePrice} from '../vehicles/account';
import type {cruise} from '../vehicles/cruise';
import {gap,ranks,type XZ,type Persona,type Rank} from './sitios';
import type {Advice,Diversion,Walk} from './desvio';

export type Cue='grannyCrash'|'grannyPolice'|'grannyNoise'|'grannyGossip'|'family'|'drunkTaxi'|'drunkRide'|'drunkExit'|'taxiOffer'|'taxiDone'|'market'|'haggle'|'bargain'|'refuse';
export type Say=(cue:Cue,who:Persona)=>void;
export type Wallet=Pick<ReturnType<typeof account>,'fish'|'bag'|'sellFish'|'sellGame'|'rewardService'>;
export type Motor=Pick<ReturnType<typeof cruise>,'vehicle'|'selected'|'driving'|'carOnly'|'carHits'|'pedestrianHits'|'taking'>&{readonly frontOccupied?:boolean};
export type Position=XZ&{y:number};
export const sellers:Persona[]=mercados.flatMap(m=>[-1,1].map(s=>({
 x:m.x+1.24*s,z:m.z-2.733,y:m.y??0,yaw:0,role:s<0?'pescadera':'carnicero',
} as Persona)));
export function counter(p:Position){
 if(p.y<-.31||p.y>1.41)return;
 return sellers.find(v=>Math.abs(p.x-v.x)<1.224&&p.z>=v.z+1.24&&p.z<=v.z+3.36);
}
type Notice=(s:string)=>void;
const {floor,max,min,abs,round,ceil}=Math;
type Deal={who:Persona;name:string;price:number;fish?:number;stock:boolean;limit:number;age:number;offer?:number};
export function mercado(wallet:Wallet,notify:Notice,say:Say){
 let deal:Deal|undefined;
 const shifts=new Map<Persona,number>();
 const cooldown=new Map<Persona,number>();
 let now=0;
 function lot(who:Persona){
  const seafood=who.role==='pescadera';
  const fish=seafood?wallet.fish[0]:undefined;
  const stock=seafood?!!fish:wallet.bag>0;
  const name=fish?.name??(stock?'Pieza de caza':seafood?'Cesta de pescado':'Lote de carne');
  const price=stock?fish?.price??gamePrice:75;
  return {name,price,fish:fish?.id,stock};
 }
 function wait(who:Persona){
  const until=lot(who).stock?0:shifts.get(who)??0;
  return ceil(max(until,cooldown.get(who)??0)-now);
 }
 function offer(d:Deal){
  return d.price+round(min(990,d.price*.55)*min(1,d.age/3.62)**1.11);
 }
 function action(who:Persona){
  if(wait(who)>0)return false;
  if(!deal||who!==deal.who){
   deal={...lot(who),who,limit:2.33+Math.random()*1.34,age:0};
   say('haggle',who);
   return true;
  }
  const d=deal;
  if(d.offer===undefined){
   d.offer=offer(d);d.age=0;return true;
  }
  // Resolve only the exact item shown when the bid began. An inventory
  // change elsewhere, e.g. a sale from the backpack, invalidates the bid.
  deal=undefined;
  const old=lot(who);
  if(old.fish!==d.fish||old.stock!==d.stock){notify('La mercancía ha cambiado. Vuelve a negociar.');return true}
  const paid=d.stock?(d.fish===undefined?wallet.sellGame(false):wallet.sellFish(d.fish)):0;
  if(d.stock&&!paid){notify('La pieza ya no está en la mochila');return true}
  if(d.offer>paid)wallet.rewardService(d.offer-paid);
  if(!d.stock)shifts.set(who,now+90);
  cooldown.set(who,now+2.6);
  say('bargain',who);
  notify((d.stock?'Venta cerrada':'Comisión por ayudar')+' · +'+d.offer+' €');
  return true;
 }
 function tick(dt:number,who?:Persona){
  now+=dt;
  if(!deal)return;
  if(who!==deal.who){deal=undefined;return}
  deal.age+=dt;
  if(deal.offer===undefined&&deal.age>deal.limit){
   say('refuse',who);cooldown.set(who,now+3.7);
   notify('Se retiró la oferta. Conservas la mercancía.');
   deal=undefined;
  }else if(deal.offer!==undefined&&deal.age>10)deal=undefined;
 }
 function panel(who:Persona):JobPanel|undefined{
  const title=who.role==='pescadera'?'Pescadería · Pepa':'Carnicería · Manolo';
  if(wait(who)>0)return;
  if(!deal||who!==deal.who){
   const item=lot(who);
   return {title,hint:item.stock?'Vende '+item.name.toLowerCase()+' · Desde '+item.price+' €':'Ayuda a vender la última cesta · Desde 75 € de comisión',button:'Regatear'};
  }
  const d=deal;
  if(d.offer!==undefined){
   return {title:d.name,count:'· '+d.offer+' €',hint:'Aléjate para cancelar · '+ceil(10-d.age)+' s',button:d.stock?'Vender':'Cobrar'};
  }
  return {title:deal.name,count:'· '+offer(d)+' €',hint:d.age<1.91?'Detén la puja antes de que se retire':'¡Se impacienta! Cierra ya el precio',button:'Fijar precio'};
 }
 return {get deal(){return deal},tick,panel,action,reset(){deal=undefined}};
}

type Trip={rank:Rank;car:number;point:Rank['stand'];time:number;deadline:number;tariff:number;travel:number;
 hits:number;damage:number;pedestrians:number;amateur:boolean;previous:XZ;boarded:boolean;walk?:Walk;advice?:Advice};
export function taximetro(driver:Motor,wallet:Wallet,notify:Notice,say:Say,divert?:Diversion){
 let fare:Trip|undefined,choice=0,now=0;
 let damage:ReadonlySet<number>|undefined,checkAt=0;
 let nextRemark=0;
 const rest=new Map<Rank,number>();
 const ready=(rank:Rank)=>now>=(rest.get(rank)??0);
 const tripTime=(d:number)=>ceil(48+d/7.9);
 const price=(d:number)=>min(1350,140+5*round(d*.095));
 const destination=(r:Rank)=>r.destinations[choice%r.destinations.length];
 const available=(p:Position)=>ranks.find(r=>ready(r)&&gap(r,p)<(driver.driving?8.7:3.3)&&abs(r.y-p.y)<2.1);
 function reject(message:string){
  if(fare){
   fare.walk=undefined;
   rest.set(fare.rank,now+8);fare=undefined;
   if(message)notify(message);
  }
 }
 function cost(){
  if(!fare)return 0;
  const rough=max(0,driver.carHits-fare.hits);
  const dents=max(0,(driver.vehicle?.damage??0)-fare.damage);
  const tip=rough===0&&dents<.057?round(fare.tariff*.25):0;
  return max(40,fare.tariff+tip-rough*80-round(dents*300)-max(0,floor(fare.time-fare.deadline))*4);
 }
 function arrived(){
  const p=driver.vehicle;
  return !!fare&&fare.boarded&&!!p&&gap(fare.point,p)<10&&abs(p.y-(fare.point.y??0))<1.96&&abs(p.speed)<.83;
 }
 function alternate(f:Trip,force=false){
   const car=driver.vehicle;
   if(!divert||!damage?.size||!f.boarded||!car||gap(f.point,car)<10||gap(f.point,car)>32||
     abs(car.y-(f.point.y??0))>.9){
     f.walk=undefined;f.advice=undefined;return;
   }
   const stopped=abs(car.speed)<.83;
   if(force||now>=checkAt||stopped&&f.advice==='brake'||!stopped&&f.walk){
     checkAt=now+.46;
     const option=divert(car,f.point,damage);
     f.advice=typeof option==='string'?option:undefined;
     f.walk=stopped&&typeof option==='object'?option:undefined;
   }
   return f.walk;
 }
 function action(p:Position){
  const car=driver.vehicle;
  if(fare){
   if(car?.id!==fare.car||driver.frontOccupied||driver.pedestrianHits>fare.pedestrians)return false;
   if(arrived())fare.walk=undefined;
   else if(!alternate(fare,true))return false;
   const amount=cost(),r=fare.rank;
   rest.set(r,now+24);
   const person={...r,x:car.x,y:car.y,z:car.z};
   const cue=fare.amateur?'drunkExit':'taxiDone';
   const walk=fare.walk;
   fare=undefined;choice++;
   wallet.rewardService(amount);say(cue,person);
   notify((walk?'Sigue a pie por la acera':'Carrera terminada')+' · +'+amount+' €');return true;
  }
  const r=available(car??p);
  if(!r||!car||driver.frontOccupied||!driver.carOnly||driver.taking||abs(car.speed)>.83||(car.damage??0)>=1)return false;
  const point=destination(r),travel=gap(point,car);
  fare={rank:r,car:car.id,previous:{x:car.x,z:car.z},point,time:0,deadline:tripTime(travel),travel,
    tariff:price(travel),amateur:r.role==='fiestero',hits:driver.carHits,pedestrians:driver.pedestrianHits,
    damage:car.damage??0,boarded:false};
  nextRemark=8;
  if(fare.amateur)say('drunkRide',r);
  return true;
 }
 function tick(dt:number,busy:boolean,wanted:boolean,broken?:ReadonlySet<number>){
  now+=dt;
  damage=broken;
  const f=fare;if(!f)return;
  const car=driver.vehicle;
  if(!car||car.id!==f.car||driver.frontOccupied||busy||wanted||driver.pedestrianHits>f.pedestrians||(car.damage??0)>=1){
   reject('Carrera cancelada');return;
  }
  if(gap(f.previous,car)>max(15,120*dt)){reject('Se interrumpió la carrera');return}
  f.previous.x=car.x;f.previous.z=car.z;
  f.time+=dt;
  if(!f.boarded){
   if(gap(f.rank,car)>10||abs(car.speed)>2.35){reject('Espera a que suba el pasajero');return}
   if(f.time>1.76){f.boarded=true;f.time=0;notify(f.point.name+' · '+f.point.zone)}
  }
  if(f.boarded&&f.amateur&&f.time>nextRemark&&abs(car.speed)>7&&gap(f.point,car)>80){
   nextRemark=f.time+27;
   say('drunkRide',{...f.rank,x:car.x,z:car.z});
  }
  if(f.time>f.deadline+40){reject('El pasajero se ha cansado de esperar');return}
  alternate(f);
 }
 function panel(p:Position):JobPanel|undefined{
  const car=driver.vehicle;
  if(fare){
   const f=fare;
   const title=f.amateur?'Taxi improvisado':'Taxi · '+f.point.zone;
   if(!f.boarded)return {title,hint:'Espera un momento, está subiendo'};
   if(f.walk)return {title,count:cost()+' €',hint:'Escombros en la acera · Puedo seguir a pie',point:f.point,button:'Dejar aquí'};
   if(f.advice)return {title,count:cost()+' €',hint:f.advice==='brake'?'Escombros cerca · Frena si quieres dejarme antes':
    'No hay paso a pie · Prueba unos metros más allá',point:f.point};
   const seconds=ceil(f.deadline-f.time);
   const hint=arrived()?'Cobra la carrera antes de irte':car&&gap(f.point,car)<10?'Frena y detente para cobrar':
    f.point.name+' · '+(seconds>0?seconds+' s':'Retraso · '+(seconds+40)+' s');
   return {title,count:cost()+' €',hint,point:f.point,button:arrived()?'Cobrar':undefined};
  }
  const r=available(car??p);
  if(!r)return;
  const point=destination(r),amateur=r.role==='fiestero';
  const title=amateur?'¿Eres mi taxi?':'Parada de taxi';
  if(!car||!driver.carOnly)return {title,hint:amateur?'Trae un turismo y acércate despacio':r.stand.hint};
  if(driver.frontOccupied||abs(car.speed)>6)return;
  if(driver.taking||(car.damage??0)>=1)return;
  if(abs(car.speed)>.83)return {title,hint:'Detente para recoger al pasajero'};
  return {title,hint:point.name+' · '+point.zone+' · '+price(gap(point,car))+' € + propina',button:'Recoger'};
 }
 return {get fare(){return fare},tick,panel,action,available,ready,reset(){fare=undefined}};
}
