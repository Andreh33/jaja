import type { Engine, Place } from '../controls';
import type { FarmCommand, FarmSave } from './state';
import type { Estate, Request } from './protocol';
import type {Vegetable} from './produce';

export type Tab = 'land'|'garden'|'horses'|'room'|'leisure';
export type Visit = 'estate'|'gate'|'shop'|'boxes'|'beds'|'house'|'orea'|'fruit'|'hardware'|'panels'|'office'|'pool'|'camp';
export type FarmSnapshot = {
  farm?: FarmSave;
  town: ReturnType<Engine['residence']>;
  seat:number;
  here?:Visit;
  nearPlot?:number;
  tab:Tab;
  breed:number;
  bed:number;
  now:number;
  myHorses:Estate['horses'];
  nearHorse:number[];
  parcel:'office'|'carrying'|'delivered';
  grants:number[];
  guests:{id:string;name:string;seat:number;state?:Estate;here:boolean;nearHorse:number[];nearBeds:boolean}[];
  waiting:boolean;
  note:string;
  riding:boolean;
};
export type FarmApi = Pick<Engine,'residence'|'furnish'|'goHome'|'serviceCar'> & {
  read():FarmSnapshot;
  command(action:FarmCommand,expected:number):string;
  parcel(deliver:boolean):string;
  visit(place:Place):Promise<string|undefined>;
  mount(breed:number,trial?:boolean):string;
  tractor(variety:Vegetable,automatic?:boolean):string;
  whistle(breed:number):string;
  home(breed:number):string;
  grant(id:string,bit:number):string;
  help(owner:string,action:Request['action'],index:number,expected:number):string;
};
