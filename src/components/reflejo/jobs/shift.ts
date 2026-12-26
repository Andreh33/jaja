import type { Vector3 } from 'three';
import type { Place } from '../city';
import type { VehiclePose } from '../network/types';
import { mercados, oficinas } from '../vega/oficinas';
import { deliveryFee, type account } from '../vehicles/account';
import {patrolRoute,type radar} from './radar';
import type { chase } from './chase';

export const sites={...oficinas,mercadoMontijo:mercados[0],mercadoPuebla:mercados[1]};
export type Site=keyof typeof sites;
export type Service='correos'|'local'|'guardia';
export type JobPanel={site?:Site;title:string;hint:string;button?:string;point?:Place;count?:string};
type Position={x:number;y:number;z:number};
type Driver={
  startDuty(kind:Service):boolean;
  endDuty():void;
  readonly driving:boolean;
  readonly duty?:Service;
  readonly dutyPosition?:VehiclePose;
};
type Chase=Pick<ReturnType<typeof chase>,'start'|'update'|'bash'|'phase'|'target'|'hits'|'reset'>;
const gap=(p:Pick<Position,'x'|'z'>,s:Place)=>Math.hypot(p.x-s.x,p.z-s.z);
const service=(site:Site)=>site.startsWith('correos')?'correos':site.startsWith('policia')?'local':'guardia';
export const atMarket=(p:Position)=>mercados.find(m=>gap(p,m)<4.8&&Math.abs((m.y??0)-p.y)<2.1);

// Choose shop and civic entrances, never an arbitrary point in a building.
// The next delivery is at least one block away from the previous doorstep.
export function deliveries(origin:Place,places:Place[],random=Math.random){
  const stops:Place[]=[];
  const pool=places.filter(p=>p.zone===origin.zone&&p.id.startsWith('vega-local-')&&
    !/pista-saltos|deposito|coto|canchales|canoa|pesca-|puente-|patos-|canastas|terraza-/.test(p.id)&&
    Math.hypot(p.x-origin.x,p.z-origin.z)<1250);
  for(let n=0;n<3;n++){
    const choices=pool.filter(p=>[origin,...stops].every(t=>Math.hypot(p.x-t.x,p.z-t.z)>105));
    if(!choices.length)break;
    stops.push(choices[Math.floor(random()*choices.length)]);
  }
  return stops;
}

export function shift(body:Position,driver:Driver,wallet:Pick<ReturnType<typeof account>,'completeDelivery'|'rewardService'>,pursuit:Chase,notify:(s:string)=>void,openMarket:()=>void,station?:ReturnType<typeof radar>){
  let site:Site|undefined,uniform:Service|undefined,route:Place[]=[],sent=0;
  let objective:Place|undefined,sign=0,clock=0;
  let monitoring=false;
  function finish(){
    monitoring=false;station?.reset();
    if(uniform){
      pursuit.reset();
      driver.endDuty();
    }
    site=uniform=objective=undefined;sent=sign=clock=0;route=[];
  }
  function select(key:Site,places:Place[],short=false){
    if(site||!Object.hasOwn(sites,key))return false;
    const stops=service(key)==='local'?patrolRoute(sites[key]):key.startsWith('correos')?deliveries(sites[key],places):[];
    if(key.startsWith('correos')&&!stops.length)return false;
    site=key;objective=sites[key];
    route=short&&service(key)==='correos'?stops.sort((a,b)=>gap(a,sites[key])-gap(b,sites[key])).slice(0,1):stops;
    return true;
  }
  const near=()=>objective&&gap(body,objective)<(uniform?7:6)&&Math.abs((objective.y??0)-body.y)<2.45;
  function parked(){
    const vehicle=driver.dutyPosition;
    return vehicle&&objective&&gap(vehicle,objective)<33&&Math.abs(vehicle.speed)<1.6;
  }
  function action(){
    if(driver.driving)return false;
    if(!site||site.startsWith('mercado')){
      if(!atMarket(body))return false;
      finish();openMarket();return true;
    }
    if(!near())return false;
    if(!uniform){
      const role=service(site);
      if(!driver.startDuty(role)){notify('Deja espacio para el vehículo e inténtalo de nuevo.');return true}
      if(role==='guardia'&&!pursuit.start(body)){
        driver.endDuty();notify('No hay un recorrido libre. Vuelve a iniciar el turno.');return true;
      }
      uniform=role;
      objective=role!=='guardia'?route[0]:undefined;
      notify(role==='local'?'Aparca y monta el radar en dos avenidas. Sigue el minimapa.':role==='correos'?'Reparto en marcha. Sigue la ruta del minimapa.':'Localiza el coche señalado en el minimapa.');
      return true;
    }
    if(uniform==='local'&&parked()){
      if(monitoring)return true;
      monitoring=true;clock=0;
      notify('Radar activo · Mantente junto al trípode');
      return true;
    }
    if(uniform!=='correos'||!parked())return false;
    if(!wallet.completeDelivery()){notify('No se pudo abonar la entrega.');return true}
    sent++;
    objective=route[sent];
    if(!objective){
      notify('Ruta completada · '+(sent*deliveryFee).toLocaleString('es-ES')+' € en total');
      finish();
    }else notify('Entrega confirmada · +500 €');
    return true;
  }
  function update(dt:number){
    if(!uniform)return;
    clock+=dt;
    if(!driver.dutyPosition){finish();notify('Vehículo fuera de servicio. Vuelve a la oficina.');return}
    if(uniform==='correos')return;
    if(uniform==='local'){
      if(!monitoring||!objective)return;
      if(driver.driving||!parked()||!near()){
        monitoring=false;station?.reset();
        notify('Control interrumpido · Vuelve a montar el radar');return;
      }
      station?.tick(dt,objective);
      const vehicles=station?.status().count??0;
      // A quiet street can still be checked. Never require a particular
      // traffic schedule or a moving vehicle in a demolished neighbourhood.
      if(clock>=14||clock>=5&&vehicles>=3){
        const pay=400+Math.min(3,vehicles)*50;
        wallet.rewardService(pay);
        station?.reset();monitoring=false;
        objective=route[++sent];
        notify((objective?'Siguiente control':'Turno completado')+' · '+vehicles+' vehículos · +'+pay+' €');
        if(!objective)finish();
      }
      return;
    }
    pursuit.update(dt,body,driver.duty?driver.dutyPosition:undefined);
    if(pursuit.phase==='caught'||pursuit.phase==='idle'){
      if(pursuit.phase==='caught')wallet.rewardService(1250);
      notify(pursuit.phase==='caught'?'Detención completada · +1.250 €':'Fin de la persecución');
      finish();return;
    }
    const p=pursuit.target;
    // Keep the navigation graph and the route stable between street corners.
    if(!objective||clock>=sign&&Math.hypot(objective.x-p.x,objective.z-p.z)>5){
      objective={id:'vega-fugitivo',name:'Fugitivo',zone:sites[site!].zone,hint:'Persecución',x:p.x,z:p.z,y:p.y,yaw:0};
      sign=clock+.48;
    }
  }
  function panel():JobPanel|undefined{
    if(!site){
      const market=atMarket(body);
      if(market&&!driver.driving)return {title:market.name,hint:'Pescado y carne de caza',button:'Vender'};
      return;
    }
    const base={site,point:objective,title:sites[site].name};
    if(!uniform){
      const market=site.startsWith('mercado');
      return {...base,hint:market?'Abre la mochila junto al mostrador':sites[site].hint,
        button:!driver.driving&&(market?atMarket(body):near())?market?'Vender':'Empezar turno':undefined};
    }
    if(uniform==='correos'){
      const arrived=near(),ready=parked();
      return {...base,count:(sent+1)+'/'+route.length,
        hint:arrived?driver.driving?'Baja de la moto para entregar':!ready?'Acerca la moto al destino':'Entrega el paquete a pie':objective!.name+' · 500 €',
        button:arrived&&ready&&!driver.driving?'Entregar':undefined};
    }
    if(uniform==='local'){
      const arrived=near(),ready=parked(),reading=station?.status();
      return {...base,count:(sent+1)+'/'+route.length,
        hint:monitoring?('Radar · '+(reading?.count??0)+' vehículos'+(reading?.speed?' · '+reading.speed+' km/h':'')+' · '+Math.ceil(14-clock)+' s'):
          !arrived?objective!.name+' · Control de velocidad':driver.driving?'Aparca y baja de la patrulla':!ready?'Acerca la patrulla':'Monta el radar en el arcén',
        button:!monitoring&&arrived&&ready&&!driver.driving?'Montar radar':undefined};
    }
    const chasing=pursuit.phase==='car';
    return {...base,count:Math.min(5,pursuit.hits)+'/5',hint:chasing?'Golpea el coche en fuga':pursuit.phase==='stunned'?'Fugitivo aturdido':driver.driving?'Intercepta al fugitivo o baja del coche':'Acércate y usa la porra'};
  }
  return {select,action,update,finish,panel,
    bash(from:Vector3,dir:Vector3){return pursuit.bash(from,dir)},
    get baton(){return !!uniform&&uniform!=='correos'&&!driver.driving},
    get site(){return site},get uniform(){return uniform},
  };
}
