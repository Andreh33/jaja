import { petName } from '../casa/plan';
import type { BedAction, Care } from './state';
import {isVegetable, validLeisure, type Leisure, type Vegetable} from './produce';

export type Crop = 'bare'|'furrow'|'sown'|'wet'|'sprout'|'leaves'|'ready';
export type PublicHorse = {
  breed:number; stall:number; name:string; blanket:number; brushed:boolean;
  rider:number; saddle:boolean; fed:boolean;
  hitch?:{x:number;z:number;y:number;yaw:number};
};
export type Estate = {
  kind:'farm'; op:'state'; revision:number; plot:number; horses:PublicHorse[];
  grants:number[]; stages:Crop[]; last:string[]; roof:'none'|'stables'|'shed';
  varieties?:Vegetable[]; leisure?:Leisure;
};
export type Request = {
  kind:'farm'; op:'request'; owner:string; revision:number;
  action:BedAction|Extract<Care,'brush'|'saddle'>|'ride'|'release'; index:number;
};
export type FarmEvent = Estate | Request | {
  kind:'farm'; op:'answer'; guest:string; message:string;
};
const between=(n:number,max:number)=>Number.isInteger(n)&&n>=0&&n<=max;
const revision=(n:number)=>Number.isSafeInteger(n)&&n>0;
const id=(s:string)=>typeof s==='string'&&/^[a-f0-9]{24}$/.test(s);
const field=(s:unknown,items:readonly string[])=>typeof s==='string'&&items.includes(s);
const crops=['bare','furrow','sown','wet','sprout','leaves','ready'];
const bedActions=['dig','seed','water','harvest'];
const horseActions=['brush','saddle','ride','release'];
export const permissions = { garden:1, care:2, bruma:4, canelo:8 } as const;

export function isFarmEvent(e:FarmEvent) {
  if (!e||e.kind!=='farm') return false;
  const size=Object.keys(e).length;
  if (e.op==='request') return size===6 && id(e.owner) && revision(e.revision)
    && (field(e.action,bedActions)&&between(e.index,3)||field(e.action,horseActions)&&between(e.index,1));
  if (e.op==='answer') return size===4&&id(e.guest)&&typeof e.message==='string'&&e.message.length<=120;
  if (e.op!=='state'||size!==9+Number(e.varieties!==undefined)+Number(e.leisure!==undefined)
    ||!revision(e.revision)||!between(e.plot,2)||!field(e.roof,['none','stables','shed'])) return false;
  if(e.varieties!==undefined&&(!Array.isArray(e.varieties)||e.varieties.length!==4||!e.varieties.every(isVegetable)))return false;
  if(e.leisure!==undefined&&!validLeisure(e.leisure))return false;
  if (!Array.isArray(e.grants)||e.grants.length!==5||!e.grants.every(n=>between(n,15))) return false;
  if (!Array.isArray(e.stages)||e.stages.length!==4||!e.stages.every(v=>field(v,crops))) return false;
  if (!Array.isArray(e.last)||e.last.length!==4||!e.last.every(petName)) return false;
  if (!Array.isArray(e.horses)||e.horses.length>2) return false;
  for (const h of e.horses) {
    if (!h||Object.keys(h).length!==(h.hitch?9:8)||!between(h.breed,1)||!between(h.stall,1)||!between(h.blanket,4)
      ||!petName(h.name)||!h.name.trim()||!between(h.rider+1,5)||typeof h.rider!=='number'
      ||![h.brushed,h.saddle,h.fed].every(v=>typeof v==='boolean')) return false;
    const p=h.hitch;
    if (p && (Object.keys(p).length!==4||![p.x,p.z,p.y,p.yaw].every(n=>Number.isFinite(n)&&Math.abs(n)<50000))) return false;
  }
  return new Set(e.horses.map(h=>h.breed)).size===e.horses.length && new Set(e.horses.map(h=>h.stall)).size===e.horses.length;
}
