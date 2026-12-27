import { catalog, cost, initial, petName, problems, validPlan, type Design } from '../casa/plan';
import { clearPaths, type Pet } from '../casa/paths';
import { plots } from './land';
import { extensionPrices, growTime, isVegetable, quantity, validLeisure, vegetablesInfo,
  type Extension, type Leisure, type Produce, type Vegetable } from './produce';

export const breeds = [
  {name:'Bruma', coat:'Torda · Crin clara', character:'Arranca suave, gira en poco espacio y se para enseguida.'},
  {name:'Canelo', coat:'Alazán · Lista blanca', character:'Zancada larga y salida viva. Anticipa las curvas.'},
] as const;
export const blankets = ['#9a4636','#2b5851','#31466d','#cf933d','#824b76'];
export const price = 6000;
export const capacity = 48;
export const harvestTime = growTime();
export const petKinds:Pet[] = ['dog','cat','cavy'];
export type Horse = {
  breed: number; stall: number; blanket: number; name:string;
  bond:number; brushed:boolean; saddle:boolean; fed:boolean; trips:number;
};
export type Bed = {
  soil:'bare'|'furrow'|'sown'|'wet'|'ready';
  watered:number;
  variety?:Vegetable;
  last?:string;
};
export type FarmSave = {
  version:1; revision:number; plot:number; design:Design;
  seeds:number; carrots:number; feed:number; sold:number;
  produce?:Produce; leisure?:Leisure; lastSale?:Vegetable;
  irrigation:boolean; beds:Bed[]; horses:Horse[];
  roof:'none'|'fittings'|'panels'|'stables'|'shed';
};
export type BedAction = 'dig'|'seed'|'water'|'harvest';
export type Care = 'brush'|'saddle'|'carrot'|'feed';
export type Companion = 'dog'|'cat'|'cavy';
export type FarmCommand =
  | {kind:'buy'; plot:number}
  | {kind:'house'; design:Design}
  | {kind:'seeds'|'feedBag'|'irrigate'|'rain'|'fittings'|'panels'}
  | {kind:'install'; roof:'stables'|'shed'}
  | {kind:'deliver'; amount:4|6; variety?:Vegetable}
  | {kind:'extend'; feature:Extension}
  | {kind:'fire'|'cook'}
  | {kind:'pet'; pet:Companion; toFarm:boolean}
  | {kind:'bed'; action:BedAction; bed:number; actor?:string; variety?:Vegetable}
  | {kind:'horse'; breed:number; name:string; stall:number; blanket:number}
  | {kind:'care'; action:Care; breed:number}
  | {kind:'return'; breed:number; mud:boolean};

export function stage(bed:Bed, time:number) {
  if (bed.soil !== 'wet') return bed.soil;
  const age = Math.max(0, time-bed.watered);
  const duration=growTime(bed.variety);
  return age >= duration ? 'ready' : age >= duration*2/3 ? 'leaves' : age >= duration/4 ? 'sprout' : 'wet';
}
const integer = (n:number, max=Number.MAX_SAFE_INTEGER) => Number.isSafeInteger(n) && n>=0 && n<=max;
export function validHorse(h:Horse) {
  return !!h && integer(h.breed,1) && integer(h.stall,1) && integer(h.blanket,blankets.length-1)
    && petName(h.name) && !!h.name.trim() && integer(h.bond,100) && integer(h.trips)
    && [h.brushed,h.saddle,h.fed].every(v => typeof v==='boolean');
}
export function validFarm(f:FarmSave) {
  return !!f && f.version===1 && integer(f.revision) && f.revision>0 && integer(f.plot,plots.length-1)
    && [f.seeds,f.carrots,f.feed].every(n=>integer(n,capacity)) && integer(f.sold)
    && (f.produce===undefined||!!f.produce&&typeof f.produce==='object'&&!Array.isArray(f.produce)
      && Object.entries(f.produce).every(([k,n])=>isVegetable(k)&&k!=='carrot'&&integer(n,capacity)))
    && (f.leisure===undefined||validLeisure(f.leisure))
    && (f.lastSale===undefined||isVegetable(f.lastSale))
    && typeof f.irrigation==='boolean' && ['none','fittings','panels','stables','shed'].includes(f.roof)
    && Array.isArray(f.beds) && f.beds.length===4 && f.beds.every(b => b && integer(b.watered)
      && ['bare','furrow','sown','wet','ready'].includes(b.soil) && (b.last===undefined||petName(b.last))
      && (b.variety===undefined||isVegetable(b.variety)))
    && Array.isArray(f.horses) && f.horses.length<=2 && f.horses.every(validHorse)
    && new Set(f.horses.map(h=>h.breed)).size===f.horses.length && new Set(f.horses.map(h=>h.stall)).size===f.horses.length
    && validPlan(f.design) && f.design.plot===0 && !problems(f.design);
}
export function sharedPet(a?:Design,b?:Design) {
  return petKinds.find(k => (a?.stock[k]??0)>0 && (b?.stock[k]??0)>0);
}
function start(plot:number):FarmSave {
  return {version:1,revision:1,plot,design:initial(),seeds:4,carrots:0,feed:2,sold:0,
    irrigation:false,roof:'none',horses:[],beds:Array.from({length:4},(_,i)=>({soil:i?'bare':'ready',watered:0}))};
}
function movePet(source:Design,target:Design,kind:Pet) {
  const index = source.objects.findIndex(o=>o.kind===kind);
  if (index<0 || (target.stock[kind]??0)>0) return 'Coloca primero la mascota en su casa de origen';
  const [pet] = source.objects.splice(index,1);
  source.stock[kind] = (source.stock[kind]??1)-1;
  target.stock[kind] = 1;
  target.objects.push(pet);
  for (let z=10.6;z>4.5;z-=.75) for (let x=2;x<9.5;x+=.75) {
    pet.x=x;
    pet.z=z;
    if (!problems(target) && !clearPaths(target)) return '';
  }
  return 'Deja un hueco libre para '+catalog[kind].name.toLowerCase()+' y su cama';
}
const wet = (bed:Bed,time:number) => { bed.soil='wet';bed.watered=time; };
type Change = {farm:FarmSave; house?:Design; charge:number};

// A command always operates on a copy. The wallet commits inventory, balance,
// plan and revision in one write, or rejects the whole operation.
export function changeFarm(prev:FarmSave|undefined, town:Design|undefined, cmd:FarmCommand, now:number):Change|string {
  if (!integer(now)) return 'No se pudo consultar la hora';
  if (!prev) {
    if (cmd.kind!=='buy'||!integer(cmd.plot,plots.length-1)) return 'Compra primero tu finca';
    const farm = start(cmd.plot);
    return clearPaths(farm.design) || {farm,house:town,charge:plots[cmd.plot].price};
  }
  const f = structuredClone(prev);
  let charge = 0, house=town;
  f.revision++;
  switch(cmd.kind) {
    case 'buy':
      if (!integer(cmd.plot,plots.length-1)||f.plot===cmd.plot) return 'Ya tienes esta finca';
      charge = Math.max(0,plots[cmd.plot].price-plots[f.plot].price);
      f.plot=cmd.plot;
      break;
    case 'house': {
      if (!validPlan(cmd.design) || cmd.design.plot!==0) return 'Plano no válido';
      const error=problems(cmd.design) || clearPaths(cmd.design);
      if (error) return error;
      if (sharedPet(cmd.design,house)) return 'Traslada la mascota desde tu otra casa';
      charge=cost(f.design,cmd.design);
      f.design=structuredClone(cmd.design);
      break;
    }
    case 'pet': {
      if (!town || !petKinds.includes(cmd.pet)) return 'Necesitas las dos viviendas';
      house = structuredClone(town);
      const error = cmd.toFarm ? movePet(house,f.design,cmd.pet) : movePet(f.design,house,cmd.pet);
      if (error) return error;
      break;
    }
    case 'seeds':
      if (f.seeds>=capacity) return 'El cajón de semillas está lleno';
      charge=20;f.seeds++;break;
    case 'feedBag':
      if (f.feed+4>capacity) return 'No queda espacio para el saco de pienso';
      charge=20;f.feed+=4;break;
    case 'irrigate':
      f.irrigation=!f.irrigation;
      if (!f.irrigation) break;
      for (const bed of f.beds) if (bed.soil==='sown') wet(bed,now);
      break;
    case 'rain':
      if (!f.beds.some(b=>b.soil==='sown')) return 'La tierra ya está húmeda';
      for (const bed of f.beds) if (bed.soil==='sown') wet(bed,now);
      break;
    case 'bed': {
      const bed=f.beds[cmd.bed];
      if (!integer(cmd.bed,3)||!bed) return 'Bancal no disponible';
      const state=stage(bed,now);
      if (cmd.action==='dig'&&state==='bare') bed.soil='furrow';
      else if (cmd.action==='seed'&&state==='furrow') {
        if (f.seeds<1) return 'Necesitas semillas del almacén';
        if(cmd.variety!==undefined&&!isVegetable(cmd.variety))return 'Elige una variedad del huerto';
        bed.variety=cmd.variety??bed.variety??'carrot';
        f.seeds--;bed.soil='sown';
        if (f.irrigation) wet(bed,now);
      } else if (cmd.action==='water'&&state==='sown') wet(bed,now);
      else if (cmd.action==='harvest'&&state==='ready') {
        const variety=bed.variety??'carrot',total=quantity(f,variety)+6;
        if (total>capacity) return 'El cajón está lleno. La cosecha te espera en el bancal';
        if(variety==='carrot')f.carrots=total;
        else (f.produce??={})[variety]=total;
        bed.soil='bare';bed.watered=0;
        bed.last=cmd.actor&&petName(cmd.actor)?cmd.actor:'Tú';
      } else if (cmd.action==='harvest'&&bed.last) return bed.last==='Tú'?'Ya recogiste esta cosecha':'Ya recogió la cosecha '+bed.last;
      else return 'El bancal ha cambiado';
      break;
    }
    case 'deliver': {
      const variety=cmd.variety??'carrot';
      if (!isVegetable(variety)||![4,6].includes(cmd.amount))return 'Caja no válida';
      const left=quantity(f,variety)-cmd.amount;
      if(left<0)return 'Faltan '+vegetablesInfo[variety].plural+' para esta caja';
      if(variety==='carrot')f.carrots=left;
      else (f.produce??={})[variety]=left;
      f.sold+=cmd.amount;
      f.lastSale=variety;
      charge=-cmd.amount*vegetablesInfo[variety].unit;
      break;
    }
    case 'extend': {
      if(cmd.feature!=='pool'&&cmd.feature!=='camp')return 'Ampliación no disponible';
      const leisure=f.leisure??={pool:false,camp:false,lit:false,picnicUntil:0};
      if(leisure[cmd.feature])return 'Ya tienes esta ampliación';
      charge=extensionPrices[cmd.feature];
      leisure[cmd.feature]=true;
      break;
    }
    case 'fire':
      if(!f.leisure?.camp)return 'Instala primero el campamento';
      f.leisure.lit=!f.leisure.lit;
      break;
    case 'cook':
      if(!f.leisure?.lit)return 'Enciende primero la hoguera';
      if(f.leisure.picnicUntil>now)return 'La mesa ya está servida';
      if(!f.carrots||!f.produce?.tomato||!f.produce.pumpkin)return 'Necesitas una zanahoria, un tomate y una calabaza';
      f.carrots--;f.produce.tomato--;f.produce.pumpkin--;
      f.leisure.picnicUntil=now+5*60000;
      break;
    case 'horse': {
      const existing=f.horses.find(h=>h.breed===cmd.breed);
      const h={breed:cmd.breed,stall:cmd.stall,blanket:cmd.blanket,name:cmd.name.trim(),
        bond:existing?.bond??0,brushed:existing?.brushed??false,saddle:existing?.saddle??false,
        fed:existing?.fed??false,trips:existing?.trips??0};
      if (!validHorse(h)) return 'Elige nombre, manta y box. Hasta 18 letras o números';
      if (f.horses.some(o=>o.breed!==h.breed&&o.stall===h.stall)) return 'Ese box ya está ocupado';
      if (existing) Object.assign(existing,h);
      else {charge=price;f.horses.push(h);}
      break;
    }
    case 'care':
    case 'return': {
      const h=f.horses.find(o=>o.breed===cmd.breed);
      if (!h) return 'Esta montura no está en la cuadra';
      if (cmd.kind==='return') {
        h.trips++;h.brushed=h.brushed&&!cmd.mud;h.fed=false;h.saddle=false;
      } else if (cmd.action==='brush'&&!h.brushed) h.brushed=true;
      else if (cmd.action==='saddle'&&!h.saddle) h.saddle=true;
      else if ((cmd.action==='carrot'||cmd.action==='feed')&&!h.fed) {
        const key=cmd.action==='carrot'?'carrots':'feed';
        if (!f[key]) return 'Busca comida en el almacén';
        f[key]--;h.fed=true;
      } else return 'Ya está listo';
      h.bond=Math.min(100,h.bond+(cmd.kind==='return'?3:2));
      break;
    }
    case 'fittings':
      if (f.roof!=='none') return 'Ya tienes los herrajes';
      f.roof='fittings';break;
    case 'panels':
      if (f.roof!=='fittings') return 'Recoge primero los herrajes';
      f.roof='panels';break;
    case 'install':
      if (f.roof!=='panels'||!['stables','shed'].includes(cmd.roof)) return 'Recoge primero la cubierta';
      f.roof=cmd.roof;break;
    default:return 'Acción desconocida';
  }
  if (!validFarm(f)||house&&!validPlan(house)) return 'No se ha podido validar la finca';
  return {farm:f,house,charge};
}
