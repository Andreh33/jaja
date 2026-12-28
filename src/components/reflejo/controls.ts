import type {Tuning} from './vehicles/custom/catalog';
import type { GraphicsSettings, GraphicsValues } from './graphics';
import type {CranePanel} from './gantries';
import type { Place } from './city';
import type { Avatar, Player, Pose, RoomClient, World } from './network/types';

export type View='arrival'|'cover'|'play'|'pause'|'map'|'help'|'fitting'|'social'|'postcard'|'print'|'pack'|'boutique'|'garage'|'house'|'farm'|'pueblo'|'revista';
export type CarEdit={model:number;style:Tuning;id:number|null;balance:number;owned:boolean};
export type Action='power'|'unequip'|'gas'|'serviceBrake'|'reverse'|'inspect'|'pulse'|'leap'|'repair'|'grab'|'lever'|'hello'|'focus'|'dash'|'flight'|'lower';
export type Frame={
 bromas?:import('./bromas').PrankState;
 pueblo?:import('./verbena/social').SocialState;
 homes?:Place[];
 riding?:string;
 job?:import('./jobs/shift').JobPanel;
 subtitle?:string;
 hunt?:import('./hunt/game').HuntStatus;
 landing?:import('./pesca-reglas').Fish;
 boat?:boolean;angling?:boolean;
 road?:import('./vehicles/driving').RoadStatus;
 workshop?:'Taller'|'Ir al taller';
 activity?:{title:string;score:string;hint:string;meter?:number;button:string};
 court?:{hint:string;score:string;waiting:boolean}; hero?:{energy:number;holding:boolean;held:boolean};
 perk?:import('./powers/catalog').Perk;driving?:import('./vehicles/cruise').Dashboard;leader?:number;war?:import('./war/rules').BattleFrame;place:Place;pose:Pose;range:number;charge:number;relief?:string;ticket?:import('./fare').Ticket;
 myCars?:Place[];people:Player[];signals?:import('./rendezvous').Signal[];bridge:number;station:string;crane?:CranePanel;inspecting?:boolean;carrying:boolean;lost:number;
}
export type Exhibit={id:string;branch?:Place;active:boolean;detail:boolean;ready:boolean;error?:boolean};
export type ExhibitCommand='court'|'equip'|'toggle'|'detail'|'closer'|'wider'|'reset';
export type Hooks={
 preferences?:GraphicsSettings;
 fov?:number;
 graphics?(values:GraphicsValues,resolution:string):void;
 editCar?(edit:CarEdit):void;
 saved?(date:number):void;
 store(exhibit:Exhibit):void;
 paint(frame:Frame):void;
 notify(label:string):void;
 panel(view:View):void;
 weather?(night:boolean,rain:boolean):void;
 wardrobe?(avatar:Avatar):void;switchLight():void;
 fail(reason:string, code?:import('./access').AccessProblem):void;
 restoring?(waiting:boolean):void;
 located?():boolean;
 lightweight?: boolean;
 voiceProgress?(fraction:number):void;
 progress?(stage:number,fraction:number):void;
 loaded(places:Place[]):void;
}
export type Engine={
 barrio:import('./barrio/distrito').Barrio;
 farm:import('./farm/types').FarmApi;
 surroundingsReady(essential?:boolean):boolean;
 streetWork():number;
 broma(action:import('./bromas').PrankAction):void;
 fiesta(action:import('./verbena/social').PartyAction,id?:string):Promise<string|undefined>;
 readonly visiting:boolean;
 guestEdit?():{id?:string;status?:'sending'|'ok'|'stale'};
 residence():import('./casa/world').Housing;
 furnish(plan:import('./casa/plan').Design):string;
 serviceCar(id:number,action:import('./vehicles/recovery').CarService,value?:string,bay?:number):string|undefined;
 goHome():Promise<string|undefined>;
 chooseJob(site:import('./jobs/shift').Site|'finish',short?:boolean):Promise<string|undefined>;
 jobAction():void;
 inventory:import('./inventory').Inventory;
 boatFish():void;resolveFish(keep:boolean):void;
 driving(action:import('./vehicles/driving').DriveAction):void;
 nightEvent(choice:import('./vehicles/driving').NightStart):Promise<string|undefined>;
 licensed():boolean;
 exam(answers:number[]):void;
 setGraphics(settings:GraphicsSettings):void;
 setFov(value:number):void;
 save():boolean;load(recovery?:boolean):Promise<boolean>;
 checkpoint?():boolean;
 cue?(job?:boolean):string;
 workshop():void;chooseCar(model:number):void;preview(style:Tuning):void;turnCar(dx:number,zoom:number):void;finishCar(style:Tuning):void;
 shop(id:string):void;
 interact(cmd:ExhibitCommand):void;
 view(view:View):void;avatar(avatar:Avatar):void;night(value:boolean):void;rain(value:boolean):void;
 previewVoices(takes:readonly import('./voice-preview').PreviewTake[]):void;
 sound(value:boolean):boolean;mix(value:import('./mix').Mix):void;action(name:Action,down?:boolean):void;look(dx:number,dy:number,at?:number):void;
 steer(forward:number,strafe:number,at?:number):void;reset():void;move(place:Place):void;beginAt(place:Place):void;cancel():void;
 mode(active:boolean):Promise<boolean>;combat(name:import('./war/rules').WarAction,down?:boolean):void;pose():Pose;meet(id?:string):boolean;
 connect(room:RoomClient|null,seat:number,initial?:Pose):void;
 sync(world:World,quiet:boolean):void;
 orbit(film:boolean):void;
 picture():Promise<Blob>;print():Promise<Blob>;
 dispose():void;
}
export const commands:Record<string,Action>={
 KeyZ:'power',KeyT:'inspect',KeyG:'flight',KeyR:'repair',Space:'leap',KeyF:'grab',KeyE:'lever',KeyQ:'hello',KeyV:'focus',ShiftLeft:'dash',ShiftRight:'dash',KeyX:'pulse',
};
export const menus:Record<string,View>={Digit9:'revista',KeyM:'map',Tab:'pack',KeyH:'help',KeyP:'pause',KeyI:'social',KeyC:'postcard',KeyB:'fitting'};
export const keys=[
 ['A caballo','W para avanzar, A y D para girar. Mayús para subir el ritmo, X cambia de aire, S o espacio frena. V cambia la cámara y E desmonta al parar.'],
 ['Pausa · Trabajos','Elige sede y pulsa E junto a la entrada. Baja de la moto con E y entrega a pie con E. En una persecución, usa el pulso a pie para dar con la porra.'],
 ['F dos veces','Junto a un coche en tu sentido, haz ráfagas para retarlo. También puedes tocar Ráfagas.'],
 ['Pausa · Noches de carreras','Rutas libres entre controles y tandas de derrape en los polígonos. J para abandonar.'],
 ['W A S D','Caminar'],['Tab','Mochila y equipo de pesca'],['E en el coto','Empezar o abandonar la caza · Clic o X para disparar'],['Derecho o F','Mantén para apuntar con la escopeta'],['Ctrl · R','Agacharte en el coto · Recargar'],['Pescando','F en canoa para pescar · Clic o X para coger el cebo y de nuevo para lanzar'],['Captura','X para guardar el pez o R para soltarlo'],['Ratón','Mirar · arrastra si el cursor está libre'],
 ['Ctrl izquierdo','Guerra · Un toque para agacharte, dos rápidos para tumbarte'],
 ['Espacio en Guerra','Incorpórate un paso por pulsación. De pie, salta.'],
 ['Clic · X','Pulso · mantén para cargar'],['Derecho · F','Coger o soltar una pieza'],['R','Reconstruir lo que miras'],['Espacio','Saltar'],['Mayús','Correr'],['E','Conducir motos, coches y autobuses, bajar, entrar en tiendas o usar mecanismos'],['Y','Entrar en Autos RS junto al mecánico · Comprar y tunear dentro del local'],['J','En una avenida, detente y reta a dos rivales · Pulsa de nuevo para cancelar'],['N','Nitro de 3 segundos tras 10 victorias'],['K','Arrancar el motor sin carnet · Consigue el carnet en Ágora'],['O','Cambiar emisora · Tras Chope, radio apagada'],['U · Z','Maletero en parado · Guardar piezas o pasarlas a la mochila'],['Al volante','W/S gas y reversa · A/D girar · Espacio freno · F luces · Q claxon · V cámara · R reparar en parado'],['G','Desplegar o plegar el ala'],['En vuelo','Avanza mirando arriba o abajo · Espacio para subir'],['Z','Usar el poder equipado en una tienda'],['F o derecho','Sujetar o soltar a un amigo en modo libre'],['Clic o X','Golpear o lanzar · mantén para cargar'],['E en pista','Jugar al tenis · clic para sacar y devolver'],['V','Primera persona o cámara exterior'],['T','Mirar el reloj'],['Q','Saludar'],['M','Mapa y viaje rápido'],['9','El Reflejo · Revista y agenda'],['B','Cambiar de avatar'],['I','Sala e invitaciones'],['L','Día o noche'],['C','Hacer una foto'],['Esc · P','Pausa']
] as const;
export type { Avatar, Player, Pose, RoomClient, World, Place };
