import type {account} from './vehicles/account';
import type {FishingGear} from './pesca-reglas';

export function inventory(wallet:ReturnType<typeof account>,atStore:()=>boolean){
 function read(){
  const {balance,slots,gear,levels,fish,wornFish,keys,licensed,free,bag,pending}=wallet;
  return {balance,slots,gear,levels,fish,wornFish,keys,licensed,free,bag,pending,store:atStore()};
 }
 return {read,wear:wallet.equipSlot,claim:wallet.collect,
  release:(id:number)=>id?wallet.dropFish(id):wallet.drop(),
  sell:(id?:number)=>atStore()?wallet.sellFish(id):0,
  sellGame:(all=false)=>atStore()?wallet.sellGame(all):0,
  tackle:(type:keyof FishingGear,index:number)=>index<=wallet.levels[type]?wallet.equip(type,index):
   index===wallet.levels[type]+1&&wallet.upgrade(type),
 };
}
export type Inventory=ReturnType<typeof inventory>;
