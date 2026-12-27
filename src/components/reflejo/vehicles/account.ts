import {validPlan,cost,type Design} from '../casa/plan';
import {changeFarm,sharedPet,validFarm,type FarmCommand,type FarmSave} from '../farm/state';
import { commerce, empty, transact, usedPrice, type Comercio,type Order } from '../barrio/vida';
import { decodeStyle, encodeStyle, models, prices, tuningCode, type Tuning } from './custom/catalog';
import { fishFor, rods, lures, lines, reels, methods, type FishingGear, type Fish } from '../pesca-reglas';

const key = 'latech:reflejo:cuenta:1';
export const racePrize = 3000;
export const gamePrice = 120;
export const deliveryFee = 500;
export const driftPrize = 750;
export const stakes = [0, 100, 500, 1000];
export const bagCapacity = 12;
const slotCount = 4;
const equipment = new Set(['rod', 'gun', 'line', 'reel', 'lure', 'radio']);
const gearCatalog = { rod: rods, lure: lures, line: lines, reel: reels, method: methods };
const gearTypes = Object.keys(gearCatalog) as (keyof FishingGear)[];
const starter: FishingGear = Object.freeze({ rod: 0, lure: 0, line: 0, reel: 0, method: 0 });
const capacities = [2, 3, 3, 4, 2, 2, 4, 3, 4, 2, 4];
const valid = (value: number) => Number.isSafeInteger(value) && value >= 0;
const isModel = (model: number) => valid(model) && model < models.length;
const isRound = (round: string) => typeof round === 'string' && round.length > 0 && round.length <= 256;

export function trunkCapacity(model: number): number {
  return isModel(model) ? capacities[model] : 2;
}

export type Purchase = { id: number; model: number; style: string; plate?: string; locked?: boolean; depot?: boolean; mud?: number };
export const plateCode = /^[A-Z0-9]{1,8}$/;
export type BagFish = Readonly<Fish & { id: number }>;

function matchedGear(next: FishingGear, unlockedLure: number, changingMethod = false): FishingGear | undefined {
  const method = methods[next.method];
  if (method.lures.some(lure => lure === next.lure)) return Object.freeze(next);
  if (changingMethod) {
    const lure = method.lures.find(i => i <= unlockedLure);
    if (lure === undefined) return;
    return Object.freeze({ ...next, lure });
  }
  const index = methods.findIndex(m => m.lures.some(lure => lure === next.lure));
  if (index >= 0) return Object.freeze({ ...next, method: index });
}

// The wallet outlives individual world checkpoints. Only the exact delivered
// vehicle is owned. Another car of its model can still belong to traffic.
export function account() {
  let balance = 2000, wins = 0, licensed = false, bag = 0;
  let house:Design|undefined;
  let farm:FarmSave|undefined;
  let trade:Comercio|undefined;
  let oreaParcel:'office'|'carrying'|'delivered'='office';
  let snapshot:string|null=null;
  let balanceUpgraded = false;
  let pending = 0, lastFish = 0, dieselChange = 0;
  let fish: readonly BagFish[] = Object.freeze([]);
  let wornFish: readonly BagFish[] = Object.freeze([]);
  let slots: readonly (string | null)[] = Object.freeze(Array(slotCount).fill(null));
  let gear = starter;
  let levels = Object.freeze({ ...starter, method: methods.length - 1 });
  const free = () => bagCapacity - bag - fish.length;
  function addPieces(count: number) {
    const stored = Math.min(free(), count);
    bag += stored;
    pending += count - stored;
  }
  const cars = new Map<number, Purchase>();
  const loads = new Map<number, number>();
  const paid = new Set<string>();
  const cargo = (id: number) => loads.get(id) ?? 0;
  const latest = (model: number) => [...cars.values()].reverse().find(car => car.model === model);
  const canBuy = (model: number) => isModel(model) && (!!latest(model) || balance >= prices[model]);
  function available(name: string, all: readonly BagFish[]) {
    if (name === 'license') return licensed;
    if (name === 'keys') return cars.size > 0;
    return equipment.has(name) || name === 'game' || all.some(item => name === 'fish-' + item.id);
  }
  // Slots hold real items rather than shortcuts. Validate both halves of a
  // swap before committing, so a full bag can still trade a fish for game.
  function equipSlot(i: number, name: string | null) {
    if (!valid(i) || i >= slotCount) return false;
    const all = [...fish, ...wornFish];
    if (name !== null && !available(name, all)) return false;
    const next = [...slots];
    const from = name && name !== 'game' ? next.indexOf(name) : -1;
    if (from >= 0) next[from] = slots[i];
    next[i] = name;
    const count = (items: readonly (string | null)[]) => items.filter(key => key === 'game').length;
    const remaining = bag + count(slots) - count(next);
    const stored = all.filter(item => !next.includes('fish-' + item.id));
    if (remaining < 0 || remaining + stored.length > bagCapacity) return false;
    bag = remaining;
    fish = Object.freeze(stored.sort((a, b) => a.id - b.id));
    wornFish = Object.freeze(all.filter(item => next.includes('fish-' + item.id)));
    slots = Object.freeze(next);
    save();
    return true;
  }
  function save() {
    try {
      // Protect an intervening purchase or harvest in another tab. Never merge
      // a balance from one version of the account with another inventory.
      const current = localStorage.getItem(key);
      if (current!==snapshot && (trade || current?.includes('"trade":') || farm || oreaParcel!=='office' || current?.includes('"farm":') || current?.includes('"oreaParcel":'))) return false;
      const next = JSON.stringify({
        trade,farm,oreaParcel:oreaParcel==='office'?undefined:oreaParcel,
        balance, wins, licensed, bag, cars: [...cars.values()], loads: [...loads], paid: [...paid],
        house, creditReceived: balanceUpgraded, balanceUpgraded, pending, dieselChange, fish: [...fish, ...wornFish], lastFish, gear, levels, slots,
      });
      localStorage.setItem(key,next);
      snapshot=next;
      return true;
    } catch { return false }
  }
  try {
    const raw = localStorage.getItem(key);
    snapshot=raw;
    if (raw) {
      const data = JSON.parse(raw);
      if (valid(data?.balance)) balance = data.balance;
      balanceUpgraded = data?.balanceUpgraded === true;
      if(validPlan(data?.house))house=data.house;
      trade=commerce(data?.trade);
      if(validFarm(data?.farm))farm=data.farm;
      if(data?.oreaParcel==='carrying'||data?.oreaParcel==='delivered')oreaParcel=data.oreaParcel;
      if (valid(data?.dieselChange) && data.dieselChange < 1000) dieselChange = data.dieselChange;
      if (valid(data?.wins)) wins = data.wins;
      if (valid(data?.lastFish) && data.lastFish < Number.MAX_SAFE_INTEGER) lastFish = data.lastFish;
      licensed = data?.licensed === true;
      if (Array.isArray(data?.cars)) for (const car of data.cars) {
        if (!isModel(car?.model) || !valid(car.id) || typeof car.style !== 'string' || !tuningCode.test(car.style)) continue;
        if (cars.has(car.id)) continue;
        const {id,model,style,plate,locked,depot,mud}=car;
        cars.set(id, {id,model,style,
          ...(typeof plate==='string' && plateCode.test(plate) ? {plate} : {}),
          ...(locked===true ? {locked:true} : {}),
          ...(depot===true ? {depot:true} : {}),
          ...(typeof mud==='number' && mud>0 && mud<=1 ? {mud} : {}),
        });
      }
      // Rebuild prices from the species and length rather than trusting a
      // saved price or applying the legendary multiplier twice on reload.
      if (Array.isArray(data?.fish)) {
        const saved: BagFish[] = [];
        for (const item of data.fish) {
          if (saved.length === bagCapacity + slotCount) break;
          if (!valid(item?.id) || !item.id || item.id >= Number.MAX_SAFE_INTEGER || saved.some(f => f.id === item.id)) continue;
          const value = fishFor(item.species, item.cm, item.legendary === true);
          if (!value) continue;
          saved.push(Object.freeze({ ...value, id: item.id }));
          lastFish = Math.max(lastFish, item.id);
        }
        fish = Object.freeze(saved);
      }
      if (Array.isArray(data?.slots)) {
        const next: (string | null)[] = [];
        for (let i = 0; i < slotCount; i++) {
          const item = data.slots[i];
          next.push(available(item, fish) && (item === 'game' || !next.includes(item)) ? item : null);
        }
        slots = Object.freeze(next);
        wornFish = Object.freeze(fish.filter(item => slots.includes('fish-' + item.id)));
        fish = Object.freeze(fish.filter(item => !slots.includes('fish-' + item.id)));
      }
      if (fish.length > bagCapacity) fish = Object.freeze(fish.slice(0, bagCapacity));
      if (valid(data?.bag)) addPieces(data.bag);
      if (valid(data?.pending) && valid(pending + data.pending)) pending += data.pending;
      for (const type of gearTypes) {
        const max = data?.levels?.[type], active = data?.gear?.[type];
        if (type !== 'method' && valid(max) && max < gearCatalog[type].length)
          levels = Object.freeze({ ...levels, [type]: max });
        if (valid(active) && active <= levels[type]) gear = Object.freeze({ ...gear, [type]: active });
      }
      gear = matchedGear(gear, levels.lure) ?? starter;
      if (Array.isArray(data?.loads)) for (const pair of data.loads) {
        if (Array.isArray(pair) && valid(pair[0]) && valid(pair[1]) && pair[1] > 0 && pair[1] <= 4) loads.set(pair[0], pair[1]);
      }
      if (Array.isArray(data?.paid)) for (const round of data.paid) if (isRound(round)) paid.add(round);
    }
  } catch { /* A missing or unreadable local save must not block playing. */ }

  function spend(price:number) {
    if(!valid(price)||price===0||price>balance)return false;
    balance-=price;
    save();
    return true;
  }
  return {
    get balance() { return balance; },
    get shop(){return trade?{...trade}:empty()},
    order(cmd:Order,now=Date.now()){
      const result=transact(trade??empty(),cmd,now);
      if(typeof result==='string')return result;
      if(!valid(balance+result.delta))return 'Saldo insuficiente';
      const previous=trade;
      trade=result.state;balance+=result.delta;
      if(save())return result;
      trade=previous;balance-=result.delta;
      return 'No se pudo guardar. Conservas tu dinero. Comprueba el espacio y las otras pestañas';
    },
    used(model:number,style:Tuning,id:number){
      if(!isModel(model)||!valid(id)||cars.has(id)||latest(model)||balance<usedPrice(model))return false;
      balance-=usedPrice(model);
      cars.set(id,{id,model,style:encodeStyle(style),mud:.37});
      if(save())return true;
      cars.delete(id);balance+=usedPrice(model);
      return false;
    },
    get plot(){return house?.plot??0},
    get house(){return house?structuredClone(house):undefined},
    get farm(){return farm?structuredClone(farm):undefined},
    get farmRevision(){return farm?.revision??0},
    get oreaParcel(){return oreaParcel},
    blanketDelivery(deliver:boolean){
      if(oreaParcel!==(deliver?'carrying':'office'))return 'El paquete ya ha cambiado de manos';
      const previous=oreaParcel,credit=deliver?deliveryFee:0;
      if(!valid(balance+credit))return 'No se pudo abonar la entrega';
      oreaParcel=deliver?'delivered':'carrying';
      balance+=credit;
      if(save())return '';
      oreaParcel=previous;balance-=credit;
      return 'No se pudo guardar. Conservas tu dinero y el paquete sigue donde estaba';
    },
    farmAction(command:FarmCommand,expected:number,now=Date.now()){
      if(expected!==(farm?.revision??0))return 'La finca ha cambiado. Revisa el estado actual';
      const next=changeFarm(farm,house,command,now);
      if(typeof next==='string')return next;
      if(!valid(balance-next.charge))return 'Saldo insuficiente';
      const oldHouse=house,oldFarm=farm;
      balance-=next.charge;
      house=next.house;farm=next.farm;
      if(save())return '';
      house=oldHouse;farm=oldFarm;balance+=next.charge;
      return 'No se pudo guardar. Comprueba el espacio y otras pestañas. Conservas tu dinero y tus cosas';
    },
    furnish(design:Design){
      if(!validPlan(design))return 'Plano no válido';
      if(sharedPet(design,farm?.design))return 'Traslada la mascota desde Finca y caballos';
      const total=cost(house,design);
      if(total>balance)return 'Saldo insuficiente';
      const old=house;
      balance-=total;
      house=structuredClone(design);
      if(!save()){balance+=total;house=old;return 'No hay espacio para guardar. No se te ha cobrado'}
      return '';
    },
    welcomeCredit() {
      if (balanceUpgraded) return false;
      // Top up existing saves once, including those with the old welcome credit.
      balance = Math.max(balance, 50_000);
      balanceUpgraded = true;
      save();
      return true;
    },
    payBail:spend,
    spendHouse:spend,
    rewardService(amount:number) {
      if(!valid(amount)||!amount||amount>2000||!valid(balance+amount))return;
      balance+=amount;
      save();
    },
    // The rest of the economy uses whole euros. Carry the exact change to
    // the next fuel purchase, including across stops and reloads.
    payDiesel(mills: number) {
      if (!valid(mills) || mills > balance * 1000 + dieselChange) return false;
      const euros = Math.ceil((mills - dieselChange) / 1000);
      balance -= euros;
      dieselChange += euros * 1000 - mills;
      save();
      return true;
    },
    get dieselChange() { return dieselChange; },
    get licensed() { return licensed; },
    get wins() { return wins; },
    get bag() { return bag; },
    get keys() { return [...new Set([...cars.values()].map(car => car.model))]; },
    get titles() { return [...cars.values()]; },
    title(id:number) { return cars.get(id); },
    setPlate(id:number,input:string) {
      const title=cars.get(id),plate=input.trim().toUpperCase();
      if(!title || (plate && !plateCode.test(plate)))return false;
      if(plate && [...cars.values()].some(car=>car.id!==id&&car.plate===plate))return false;
      title.plate=plate||undefined;
      save();
      return true;
    },
    setLock(id:number,locked:boolean) {
      const title=cars.get(id);
      if(!title)return false;
      title.locked=locked;
      save();
      return true;
    },
    mud(id:number,value:number,persist:boolean) {
      const title=cars.get(id);
      if(!title||!Number.isFinite(value))return;
      title.mud=Math.min(1,Math.max(0,value));
      if(persist)save();
    },
    recover(id:number) {
      const title=cars.get(id);
      if(!title)return false;
      delete title.depot;
      save();
      return true;
    },
    get free() { return free(); },
    get pending() { return pending; },
    get fish() { return fish; },
    get wornFish() { return wornFish; },
    get slots() { return slots; },
    equipSlot,
    get gear() { return gear; },
    get levels() { return levels; },
    pass() { licensed = true; save(); },
    win() { wins++; balance += racePrize; save(); },
    completeDelivery() {
      if(!valid(balance+deliveryFee))return false;
      balance+=deliveryFee;
      save();
      return true;
    },
    sellGame(all=false) {
      const count=all?bag:Math.min(bag,1);
      const amount=count*gamePrice;
      if(!amount||!valid(balance+amount))return 0;
      bag-=count;
      balance+=amount;
      save();
      return amount;
    },
    // The entry is charged before the countdown. A withdrawal, a reload
    // or an arrest cannot refund a lost race or replay a winning ticket.
    enterEvent(stake: number, drift: boolean) {
      if (!stakes.includes(stake) || stake > balance) return;
      const prize = drift ? driftPrize : racePrize;
      if (!valid(balance + prize + stake)) return;
      balance -= stake;
      save();
      let open = true;
      return (won: boolean) => {
        if (!open) return 0;
        open = false;
        if (!won) return -stake;
        balance += prize + 2 * stake;
        if (!drift) wins++;
        save();
        return prize + stake;
      };
    },
    fine(id?: number) {
      balance = Math.max(0, balance - 100);
      if (id !== undefined) {
        // Keep the title and the contents of a personally registered car.
        const title=cars.get(id);
        if(title)title.depot=true;
        else loads.delete(id);
      }
      save();
    },
    owns(model: number, id?: number) {
      return id === undefined ? !!latest(model) : cars.get(id)?.model === model;
    },
    ownedId(model: number) { return latest(model)?.id; },
    style(model: number) {
      const car = latest(model);
      return car ? decodeStyle(car.style, model) : undefined;
    },
    canBuy,
    // Called after the dealer has secured a free position for the handover.
    buy(model: number, style: Tuning, id: number, brought = false) {
      if (!(brought ? isModel(model) : canBuy(model)) || !valid(id) || [...cars.values()].some(p => p.id === id && p.model !== model)) return false;
      const previous = brought ? undefined : latest(model);
      if (!previous) { if (!brought) balance -= prices[model]; }
      else if (previous.id !== id && loads.has(previous.id)) {
        const total = cargo(previous.id) + cargo(id);
        const count = Math.min(total, trunkCapacity(model));
        loads.delete(previous.id);
        loads.set(id, count);
        addPieces(total - count);
      }
      const existing = cars.get(id) ?? previous;
      if (previous) cars.delete(previous.id);
      cars.delete(id);
      cars.set(id, { ...existing, model, id, style: encodeStyle(style), depot:false });
      save();
      return true;
    },
    award(count: number, round: string) {
      if (!valid(count) || count === 0 || !valid(pending + bag + count) || !isRound(round) || paid.has(round)) return false;
      paid.add(round);
      addPieces(count);
      save();
      return true;
    },
    collect() {
      const count = Math.min(free(), pending);
      if (!count) return 0;
      pending -= count;
      bag += count;
      save();
      return count;
    },
    drop() {
      if (!bag) return false;
      bag--;
      save();
      return true;
    },
    catchFish(catchOfDay: Fish) {
      if (!free() || !catchOfDay || !valid(lastFish + 1)) return false;
      const value = fishFor(catchOfDay.species, catchOfDay.cm, catchOfDay.legendary === true);
      if (!value) return false;
      fish = Object.freeze([...fish, Object.freeze({ ...value, id: ++lastFish })]);
      save();
      return true;
    },
    sellFish(id?: number) {
      const amount = fish.reduce((sum, item) => sum + (id === undefined || item.id === id ? item.price : 0), 0);
      if (!amount || !valid(balance + amount)) return 0;
      fish = Object.freeze(id === undefined ? [] : fish.filter(item => item.id !== id));
      balance += amount;
      save();
      return amount;
    },
    dropFish(id: number) {
      if (!fish.some(item => item.id === id)) return false;
      fish = Object.freeze(fish.filter(item => item.id !== id));
      save();
      return true;
    },
    upgrade(item: keyof FishingGear) {
      if (!gearTypes.includes(item)) return false;
      const next = levels[item] + 1;
      const option = gearCatalog[item][next];
      if (!option || !valid(option.price) || balance < option.price) return false;
      const active = matchedGear({ ...gear, [item]: next }, levels.lure);
      if (!active) return false;
      balance -= option.price;
      levels = Object.freeze({ ...levels, [item]: next });
      gear = active;
      save();
      return true;
    },
    equip(item: keyof FishingGear, index: number) {
      if (!gearTypes.includes(item) || !valid(index) || index > levels[item]) return false;
      const active = matchedGear({ ...gear, [item]: index }, levels.lure, item === 'method');
      if (!active) return false;
      gear = active;
      save();
      return true;
    },
    cargo,
    store(id: number, capacity: number) {
      if (!valid(id) || !valid(capacity)) return 0;
      const held = cargo(id);
      const count = Math.min(bag, Math.min(4, capacity) - held);
      if (count <= 0) return 0;
      loads.set(id, held + count);
      bag -= count;
      save();
      return count;
    },
    retrieve(id: number) {
      const held = cargo(id), count = Math.min(free(), held);
      if (!count) return 0;
      if (count === held) loads.delete(id);
      else loads.set(id, held - count);
      bag += count;
      save();
      return count;
    },
  };
}
