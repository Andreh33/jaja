import type {ClubStory} from '../network/club';
import {prices} from '../vehicles/custom/catalog';

export const foods=['Pan de pueblo','Tomates','Queso de oveja','Melón'] as const;
export const cost=[2,3,7,5];
export type Comercio={
  caja:number; plantilla:number; unidades:number; turno:number; negocio:boolean;
  bolsas:number; comidas:number; abono:number; consigna:boolean; rutas:number; ticket:number;
  hitos:number; sello:number; record:number;
};
export function empty():Comercio{
  return {caja:0,plantilla:0,unidades:0,turno:0,negocio:false,bolsas:0,comidas:0,abono:0,
    consigna:false,rutas:0,ticket:0,hitos:0,sello:0,record:0};
}
export function commerce(x:unknown):Comercio|undefined{
  if(!x||typeof x!=='object')return;
  const c=empty();
  for(const key of Object.keys(c) as (keyof Comercio)[]){
    const n=(x as Comercio)[key];
    if(typeof c[key]==='boolean'?typeof n!=='boolean':typeof n!=='number'||!Number.isSafeInteger(n)||n<0)return;
  }
  const p={...c,...x};
  if(p.plantilla>3||p.unidades>30||p.caja>30000||p.ticket>3||p.record>100000||(!p.negocio&&(p.plantilla||p.unidades||p.caja)))return;
  return Object.fromEntries(Object.keys(c).map(k=>[k,p[k as keyof Comercio]])) as Comercio;
}
export const basket=(goods:number[])=>goods.reduce((sum,id)=>sum+cost[id],0);
export const usedModel=(day:number)=>((day*7+4)%prices.length+prices.length)%prices.length;
export const usedPrice=(model:number)=>Math.round(prices[model]*.62);
export const dayNumber=(at:number)=>Math.floor(at/86400000);
export type Receipt={state:Comercio; delta:number; title:string; story:ClubStory};
export type Order=
 | {kind:'cash'; goods:number[]}
 | {kind:'meal'; dish:number}
 | {kind:'open'|'hire'|'supply'|'collect'|'market'|'load'|'delivery'|'cloak'|'pass'|'race'|'inspection'|'vote'|'care'|'dispute'}
 | {kind:'game'; points:number};
export function transact(before:Comercio,cmd:Order,now:number):Receipt|string{
  if(!Number.isSafeInteger(now)||now<1)return 'Reloj no disponible';
  const s={...before};
  // Settle elapsed shifts using the old stock and staff before changing either.
  // Empty shelves never create retroactive sales after a restock.
  if(s.negocio&&s.plantilla&&s.unidades&&s.turno>0){
    const shifts=Math.floor((now-s.turno)/120000);
    if(shifts>0){
      const units=Math.min(s.unidades,shifts*s.plantilla);
      s.unidades-=units;s.caja+=units*12;s.turno+=shifts*120000;
    }
  }
  const receipt=(title:string,delta=0,story:ClubStory='negocio'):Receipt=>({title,delta,story,state:s});
  switch(cmd.kind){
    case 'cash':{
      if(!cmd.goods.length||cmd.goods.length>8||cmd.goods.some(id=>!Number.isInteger(id)||!foods[id]))return 'Elige entre uno y ocho productos';
      s.bolsas+=1;
      return receipt('La compra está lista · Tienes una bolsa para tu puesto',-basket(cmd.goods));
    }
    case 'meal':{
      const bill=[9,14,18][cmd.dish];
      if(!bill)return 'Elige un plato';
      s.comidas++;
      return receipt(['Migas con huevo','Caldereta','Secreto a la brasa'][cmd.dish]+' · ¡Que aproveche!',-bill,'bar');
    }
    case 'open':
      if(s.negocio)return 'Tu puesto ya está abierto';
      s.negocio=true;s.unidades=4;s.turno=now;
      return receipt('Abres tu puesto de bocadillos con cuatro raciones',-1250);
    case 'hire':
      if(!s.negocio||s.plantilla===3)return 'Necesitas un puesto y una vacante';
      s.plantilla++;s.turno=now;
      return receipt('Turno cubierto · Ventas automáticas con existencias',-340);
    case 'supply':
      if(s.caja>29000)return 'Recoge primero la caja del puesto';
      if(!s.negocio||!s.bolsas||s.unidades>24)return 'Necesitas una bolsa y espacio para seis raciones';
      if(!s.unidades)s.turno=now;
      s.unidades+=6;s.bolsas--;
      return receipt('Seis bocadillos más para tu puesto');
    case 'market':
      if(!s.negocio||!s.unidades)return 'Se han agotado las existencias';
      s.unidades--;
      return receipt('Un cliente se lleva un bocadillo',16,'bar');
    case 'collect':{
      if(!s.caja)return 'Sin ventas pendientes · Una ración por persona cada dos minutos';
      const income=s.caja;s.caja=0;
      return receipt('Caja recogida · Personal y gastos pagados',income);
    }
    case 'load':
      if(s.ticket)return 'Ya tienes un encargo';
      s.ticket=1+s.rutas%3;
      return receipt('Mercancía cargada · Lleva el mismo vehículo al destino',0,'viaje');
    case 'delivery':
      if(!s.ticket)return 'Recoge primero la mercancía';
      s.ticket=0;s.rutas++;
      return receipt('Albarán firmado · Entrega completada',320,'viaje');
    case 'pass':
      if(s.abono>now)return 'Tu entrada todavía es válida';
      s.abono=now+3600000;
      return receipt('Pulsera de invitado · Válida una hora',-10,'fiesta');
    case 'cloak':
      if(s.abono<=now&&!s.consigna)return 'Pide tu pulsera al portero';
      s.consigna=!s.consigna;
      return receipt(s.consigna?'Chaqueta en consigna · Guarda la ficha 27':'Prenda recuperada',s.consigna?-1:0,'fiesta');
    case 'inspection':
      s.sello=now;
      return receipt('ITV favorable · Pegatina concedida',-25,'carrera');
    case 'care':return receipt('Aviso de asistencia en la Vega',0,'rescate');
    case 'vote':s.hitos|=1;return receipt('Inaugurado el primer banco para esperar de pie',0,'fiesta');
    case 'dispute':s.hitos|=2;return receipt('Los vecinos se reparten la linde y por fin hacen las paces',0,'bar');
    case 'race':s.hitos|=4;return receipt('Mercado romano · Inscripción en los juegos de Barbaño',-3,'feria');
    case 'game':{
      if(!Number.isInteger(cmd.points)||cmd.points<0||cmd.points>1000)return 'Intento fuera de concurso';
      const reward=cmd.points>s.record?Math.ceil((cmd.points-s.record)/4):0;
      s.record=Math.max(s.record,cmd.points);
      return receipt('Marca · '+cmd.points+' puntos'+(reward?' · Nuevo récord':''),reward,'feria');
    }
  }
}
