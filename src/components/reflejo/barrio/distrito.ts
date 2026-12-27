import type {Scene} from 'three';
import type {Body,Ground} from '../ground';
import type {Place} from '../city';
import type {account} from '../vehicles/account';
import type {cruise} from '../vehicles/cruise';
import type {RoomClient} from '../network/types';
import {models,decodeStyle} from '../vehicles/custom/catalog';
import {dayNumber,usedModel,usedPrice,type Order} from './vida';
import {escenas} from './escena';
import {around,gap,sites,stops} from './sitios';
import {getValley} from '../vega/data';
import {address} from '../casa/plan';
type Links={
 room:()=>RoomClient|null;
 available:()=>boolean;
 blocked:()=>boolean;
 headline:(title:string)=>void;
 assist:()=>void;
 dinner:()=>void;
 move:(point:Place)=>void;
 save:()=>void;
};
export function barrio(scene:Scene,ground:Ground,body:Body,wallet:ReturnType<typeof account>,driver:ReturnType<typeof cruise>,mobile:boolean,links:Links){
 const visual=escenas(scene,ground,mobile);
 let cart:number[]|undefined,food=0,fromStreet=false;
 let van:number|undefined,metres=0,px=0,pz=0,rescue=0,won=0;
 const prompts=['super','stall','itv','load','cars','rescue','night','roman','mayor','dispute'];
 const here=()=>driver.vehicle??body;
 const near=(key:string)=>around(key,here());
 const destination=()=>stops[wallet.shop.ticket-1];
 function cancel(){van=undefined;metres=0;food=0;cart=undefined}
 function cue(){
   if(driver.driving||links.blocked())return '';
   if(gap(body,address(wallet.plot))<2.1)return 'Leer El Reflejo';
   return prompts.some(near)?'Abrir la agenda':'';
 }
 function tick(t:number,dt:number,yaw:number,night:boolean,visible:boolean){
   if(dt>0){
    food=Math.max(0,food-dt);rescue=Math.max(0,rescue-dt);won=Math.max(0,won-dt);
    if(cart&&(!near('super')||driver.driving))cart=undefined;
    if(van!==undefined){
      const car=driver.vehicle;
      if(!car||car.id!==van||Math.hypot(car.x-px,car.z-pz)>Math.max(14,dt*110)){van=undefined;metres=0}
      else{metres+=Math.hypot(car.x-px,car.z-pz);px=car.x;pz=car.z}
    }
   }
   const shop=wallet.shop;
   visual.show(body,t,yaw,night,visible&&cart?cart.length:-1,visible&&food>0,shop.negocio,!!(shop.hitos&1));
 }
 function state(){
   const p=here(),today=dayNumber(Date.now()),model=usedModel(today);
   const nearby=Object.keys(sites).filter(near);
   const stop=destination(),car=driver.panel();
   const close=stop&&gap(stop,p)<17;
   return {hasPass:wallet.shop.abono>Date.now(),shop:wallet.shop,balance:wallet.balance,nearby,cart:cart?.slice(),car,model,owned:wallet.owns(model),stop,close,
     rolling:van!==undefined,metres:Math.floor(metres),home:wallet.plot,canShow:!!wallet.house,mail:gap(body,address(wallet.plot))<3,
     street:fromStreet,online:!!links.room(),busy:links.blocked()};
 }
 const counters:Record<Order['kind'],string>={
  cash:'super',meal:'cafe',open:'stall',hire:'stall',supply:'stall',market:'stall',collect:'stall',
  load:'load',delivery:'',pass:'night',cloak:'night',inspection:'itv',vote:'mayor',care:'rescue',
  dispute:'dispute',race:'roman',game:'fair'
 };
 function transact(command:Order){
   if(!links.available()||links.blocked())return 'Termina la actividad actual primero';
   const k=command.kind,car=driver.vehicle,stop=destination();
   const counter=counters[k];
   if(k==='game'){
    if(!near('fair')&&!near('roman')||won>0)return 'Espera un momento antes de volver a jugar';
   }else if(counter&&!near(counter))return 'Acércate primero al lugar';
   if(driver.driving&&(!car||driver.speed>.35||!['inspection','load','delivery'].includes(k)))return 'Baja del vehículo o detente en la zona de servicio';
   if(k==='care'&&rescue>0)return 'Ya han recibido tu aviso';
   if(k==='inspection'){
    const dash=driver.panel();
    if(!dash)return 'Trae un coche a la línea de ITV';
    if(dash.damage>.14||dash.tyres>.24||dash.burning||dash.broken||dash.stalled)return 'Inspección desfavorable · Repara los desperfectos';
    if((dash.fuel??1)<=0)return 'Necesitas combustible';
   }
   if(k==='load'||k==='delivery'){
    if(!car||driver.duty||driver.stolen||driver.model<0||driver.passenger)return 'Necesitas conducir un turismo autorizado';
    if(k==='delivery'&&(!stop||gap(stop,car)>17||van!==car.id||metres<gap(sites.load,stop)*.75))return 'Termina la ruta al volante del vehículo de recogida';
    if(k==='load'&&stop&&van===car.id)return 'La mercancía ya está en el vehículo';
   }
   if(k==='cash'&&!cart)return 'Coge primero un carrito';
   if(k==='vote'&&(wallet.shop.hitos&1))return 'El banco ya está inaugurado';
   const resumed=k==='load'&&stop;
   const result=resumed?{title:'Se ha vuelto a cargar el pedido',story:'viaje' as const,delta:0}:wallet.order(k==='cash'?{kind:k,goods:cart!}:command);
   if(typeof result==='string')return result;
   if(k==='cash')cart=undefined;
   if(k==='meal'){food=42;links.dinner()}
   if(k==='load'&&car){van=car.id;metres=0;px=car.x;pz=car.z}
   if(k==='delivery')van=undefined;
   if(k==='care'){rescue=90;links.assist()}
   if(k==='game')won=3;
   if(!resumed){
    links.room()?.story?.(result.story);
    const headlines:Partial<Record<Order['kind'],string>>={
      cash:'La cesta de la semana se llena en Montijo',meal:'Sobremesa en El Casino',
      open:'Puebla estrena puesto de bocadillos',delivery:'El reparto de la Vega llega a tiempo',
      pass:'Noche de baile en Concepción Arenal',inspection:'El circuito estrena su línea de ITV',
      vote:'El alcalde inaugura un banco para estar de pie',dispute:'La higuera que reconcilió a dos vecinos',
      care:'El puesto de la feria recibe un aviso',race:'Los juegos romanos vuelven a Barbaño',game:result.title
    };
    const headline=headlines[k];if(headline)links.headline(headline);
   }
   return {label:result.title+(result.delta?' · '+(result.delta>0?'+':'')+result.delta+' €':'')};
 }
 return {
  tick,cancel,cue,dispose:visual.dispose,
  open(value:boolean){fromStreet=value},
  places(){
   const list=[sites.super,sites.stall,sites.rescue,sites.itv,sites.load,sites.wash,sites.roman,sites.municipal,sites.caravan,sites.hospital,sites.expo];
   const p=destination();if(p)list.push(p);
   return list;
  },
  api:{
   state,transact,
   async visit(id:string){
    const place=Object.hasOwn(sites,id)?sites[id]:undefined;
    if(!place||!links.available()||links.blocked())return 'Termina primero la actividad actual';
    if(driver.driving)return 'Baja del coche para viajar o marca la ruta';
    if(place.id.startsWith('vega-')){
      try{await getValley()}catch{return 'No se pudo preparar esta zona. Inténtalo otra vez'}
    }
    if(!links.available()||links.blocked())return 'El viaje se ha interrumpido';
    links.move(place);
   },
   basket(id:number){
     if(!links.available()||!near('super')||links.blocked()||driver.driving)return;
     if(id===-2)cart=undefined;
     else if(id===-1)cart?.pop();
     else if(!cart)cart=[];
     else if(cart.length<8&&Number.isInteger(id)&&id>=0&&id<4)cart.push(id);
   },
   repair(){
    if(!links.available()||links.blocked()||!driver.vehicle||driver.speed>.29||!near('itv'))return 'Detén el coche en la ITV';
    driver.control('repair',true);driver.control('repair',false);
   },
   used(model:number){
    if(!links.available()||links.blocked()||!near('cars')||driver.driving||links.room())return 'Acude a pie a Autos RS en solitario';
    if(model!==usedModel(dayNumber(Date.now())))return 'Ha cambiado la oferta del día';
    if(wallet.owns(model))return 'Ya tienes este modelo';
    if(wallet.balance<usedPrice(model))return 'Saldo insuficiente';
    const style=decodeStyle(undefined,model);
    if(!driver.tune(model,style,null)||driver.drivingId===undefined)return 'No hay una unidad libre o no queda espacio para la entrega';
    if(!wallet.used(model,style,driver.drivingId)){
      driver.exit(true);return 'No se pudo registrar la compra. No se te ha cobrado';
    }
    if(driver.vehicle)driver.vehicle.damage=.09;
    links.save();links.headline('Se vende un '+models[model]+' de segunda mano');
   }
  }
 };
}
export type Barrio=ReturnType<typeof barrio>['api'];
