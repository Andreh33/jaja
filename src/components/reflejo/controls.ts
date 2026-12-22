import type {Tuning} from './vehicles/custom/catalog';
import type { GraphicsSettings, GraphicsValues } from './graphics';
import type {CranePanel} from './gantries';
import type { Place } from './city';
import type { Avatar, Player, Pose, RoomClient, World } from './network/types';

export type View='cover'|'play'|'pause'|'map'|'help'|'fitting'|'social'|'postcard'|'print'|'boutique'|'garage';
export type CarEdit={model:number;style:Tuning;id:number|null};
export type Action='power'|'unequip'|'gas'|'reverse'|'inspect'|'pulse'|'leap'|'repair'|'grab'|'lever'|'hello'|'focus'|'dash'|'flight'|'lower';
export type Frame={
 workshop?:'Taller'|'Ir al taller';
 activity?:{title:string;score:string;hint:string;meter?:number;button:string};
 court?:{hint:string;score:string;waiting:boolean}; hero?:{energy:number;holding:boolean;held:boolean};
 perk?:import('./powers/catalog').Perk;driving?:import('./vehicles/cruise').Dashboard;leader?:number;war?:import('./war/rules').BattleFrame;place:Place;pose:Pose;range:number;charge:number;relief?:string;ticket?:import('./fare').Ticket;
 people:Player[];signals?:import('./rendezvous').Signal[];bridge:number;station:string;crane?:CranePanel;inspecting?:boolean;carrying:boolean;lost:number;
}
export type Exhibit={id:string;branch?:Place;active:boolean;detail:boolean;ready:boolean;error?:boolean};
export type ExhibitCommand='court'|'equip'|'toggle'|'detail'|'closer'|'wider'|'reset';
export type Hooks={
 preferences?:GraphicsSettings;
 graphics?(values:GraphicsValues):void;
 editCar?(edit:CarEdit):void;
 saved?(date:number):void;
 store(exhibit:Exhibit):void;
 paint(frame:Frame):void;
 notify(label:string):void;
 panel(view:View):void;
 weather?(night:boolean,rain:boolean):void;
 wardrobe?(avatar:Avatar):void;switchLight():void;
 fail(reason:string):void;
 progress?(stage:number,fraction:number):void;
 loaded(places:Place[]):void;
}
export type Engine={
 setGraphics(settings:GraphicsSettings):void;
 save():boolean;load():Promise<boolean>;
 workshop():void;chooseCar(model:number):void;preview(style:Tuning):void;turnCar(dx:number,zoom:number):void;finishCar(style:Tuning):void;
 shop(id:string):void;
 interact(cmd:ExhibitCommand):void;
 view(view:View):void;avatar(avatar:Avatar):void;night(value:boolean):void;rain(value:boolean):void;
 sound(value:boolean):boolean;mix(value:import('./mix').Mix):void;action(name:Action,down?:boolean):void;look(dx:number,dy:number,at?:number):void;
 steer(forward:number,strafe:number,at?:number):void;reset():void;move(place:Place):void;beginAt(place:Place):void;cancel():void;
 mode(active:boolean):Promise<boolean>;combat(name:import('./war/rules').WarAction,down?:boolean):void;pose():Pose;meet(id?:string):boolean;
 connect(room:RoomClient|null,seat:number,initial?:Pose):void;
 sync(world:World,quiet:boolean):void;
 picture():Promise<Blob>;print():Promise<Blob>;
 dispose():void;
}
export const commands:Record<string,Action>={
 KeyZ:'power',KeyT:'inspect',KeyG:'flight',KeyR:'repair',Space:'leap',KeyF:'grab',KeyE:'lever',KeyQ:'hello',KeyV:'focus',ShiftLeft:'dash',ShiftRight:'dash',KeyX:'pulse',
};
export const menus:Record<string,View>={KeyM:'map',KeyH:'help',KeyP:'pause',KeyI:'social',KeyC:'postcard',KeyB:'fitting'};
export const keys=[
 ['W A S D','Caminar'],['Ratón','Mirar · arrastra si el cursor está libre'],
 ['Ctrl izquierdo','Guerra · Un toque para agacharte, dos rápidos para tumbarte'],
 ['Espacio en Guerra','Incorpórate un paso por pulsación. De pie, salta.'],
 ['Clic · X','Pulso · mantén para cargar'],['Derecho · F','Coger o soltar una pieza'],['R','Reconstruir lo que miras'],['Espacio','Saltar'],['Mayús','Correr'],['E','Conducir motos, coches y autobuses, bajar, entrar en tiendas o usar mecanismos'],['Y','Taller de Autos RS · Entra junto al mecánico o viaja en un coche de tráfico y pulsa Y de nuevo'],['Al volante','W/S gas y reversa · A/D girar · Espacio freno · F luces · Q claxon · V cámara · R reparar en parado'],['G','Desplegar o plegar el ala'],['En vuelo','Avanza mirando arriba o abajo · Espacio para subir'],['Z','Usar el poder equipado en una tienda'],['F o derecho','Sujetar o soltar a un amigo en modo libre'],['Clic o X','Golpear o lanzar · mantén para cargar'],['E en pista','Jugar al tenis · clic para sacar y devolver'],['V','Primera persona o cámara exterior'],['T','Mirar el reloj'],['Q','Saludar'],['M','Mapa y viaje rápido'],['B','Cambiar de avatar'],['I','Sala e invitaciones'],['L','Día o noche'],['C','Hacer una foto'],['Esc · P','Pausa']
] as const;
export type { Avatar, Player, Pose, RoomClient, World, Place };
