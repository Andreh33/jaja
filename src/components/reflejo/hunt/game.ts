import {Vector3,type Scene,type PerspectiveCamera} from 'three';
import type {Ground,Body} from '../ground';
import type {instrument} from '../sound';
import type {RoomClient} from '../network/types';
import type {account} from '../vehicles/account';
import {shotgun} from './shotgun';
import {huntingScene} from './scenery';
import {reserves} from './reserves';
import {field,aimAt} from './field';
import {duration,scorecard,type HuntEvent} from './round';

type Context={
 scene:Scene;camera:PerspectiveCamera;ground:Ground;mobile:boolean;body:Body;wallet:ReturnType<typeof account>;
 sound:ReturnType<typeof instrument>;room:()=>RoomClient|null;notify:(message:string)=>void;
};
export function hunting({scene,camera,ground,mobile,body,wallet,sound,room,notify}:Context){
 const backdrop=huntingScene(scene,ground,mobile),book=scorecard(),dir=new Vector3();
 let gun:ReturnType<typeof shotgun>|undefined,land:ReturnType<typeof field>|undefined;
 let now=0,local=0,low=false,offset=0,ammo=2,delay=0,reload=0,edge=0;
 let scope=false,alignment=0;
 const spot=()=>reserves.findIndex(c=>Math.hypot(body.x-c.sign.x,body.z-c.sign.z)<4.8);
 function report(force=false,id=-1){
  const r=room();
  if(!r)return;
  const event=book.snapshot(now,force,id);
  if(event)r.play(event);
 }
 function landscape(){land=field(book.site,(x,z)=>ground.surfaceHeight(x,z,0))}
 function join(seat:number){
  const i=spot();
  if(i<0||land)return;
  gun??=shotgun(camera,mobile);
  const r=room();
  local=Date.now();now=Math.floor(r?.serverTime()??local);
  book.join(i,now,seat,!!r);
  landscape();low=false;ammo=2;edge=delay=reload=0;
  report(true);sound.hit('lift',0,.6);
 }
 function receive(seat:number,event:HuntEvent){
  const start=book.start;
  if(!book.receive(seat,event,room()?.serverTime()??now))return;
  if(start!==book.start)landscape();
  if(event.flush!==-1)land?.flush(event.flush,event.at/1000);
 }
 function stop(){
  book.leave();land=undefined;low=scope=false;offset=alignment=0;gun?.update(0,false,false,false,0);
 }
 function load(){if(ammo<2&&!reload){reload=1.42;sound.hit('steel',0,.32,1.3)}}
 function fire(){
  if(!land||edge>0||delay>0||reload>0||now<book.start||now>=book.start+duration)return;
  delay=.3;ammo--;gun?.fire();sound.emit('rifle',undefined,.54,.73);
  if(!ammo)load();
  camera.getWorldDirection(dir);
  const range=ground.ray(camera.position,dir,43,'aim').length;
  const p=aimAt(land.animals,camera.position,dir,range,ground.extension?.relativeRise);
  if(p&&book.hit(p.id,now)){
   p.hidden=true;report(true);
   notify(p.kind==='rabbit'?'Conejo · +1':'Perdiz · +1');
  }
 }
 function update(dt:number,playing:boolean,elapsed:number){
  if(!playing){scope=false;alignment=0}
  if(land){
   const r=room(),c=reserves[book.site];
   if(playing)local+=dt*1000;
   now=Math.floor(r?.serverTime()??local);
   const age=now-book.start;
   const gap=Math.hypot(body.x-c.x,body.z-c.z)-c.radius;
   edge=gap>3?edge+dt:0;
   if(edge>6||gap>25){stop();notify('Has salido del coto')}
   else if(age>=duration+(r?2500:0)){
    const {board,total}=book.board(),won=board[0].seat===book.mine&&total>0;
    const free=wallet.free;
    if(won)wallet.award(total,(r?.id??'solo')+'/'+book.site+'/'+book.start);
    notify(!total?'Fin de la jornada · Sin capturas':won?'Has ganado · '+Math.min(free,total)+' a la mochila'+(total>free?' y '+(total-free)+' en reserva':''):'Gana J'+(board[0].seat+1)+' · '+total+' piezas');
    if(won)sound.hit('restore',0,.65);
    stop();
   }else if(playing||r){
    delay=Math.max(0,delay-dt);
    if(reload>0){reload=Math.max(0,reload-dt);if(!reload){ammo=2;sound.hit('steel',0,.35,.95)}}
    offset+=(Number(low)-offset)*(1-Math.exp(-dt*12));
    alignment+=(Number(scope&&!reload)-alignment)*(1-Math.exp(-dt*19));
    report();
    land.step(age/1000,book.board().taken,body,low,id=>report(true,id));
   }
  }
  backdrop.update(body,book.site,land?.animals??[],elapsed);
  gun?.update(dt,playing&&!!land,Math.hypot(body.vx,body.vz)>.25,low,reload?1-reload/1.42:0,alignment);
 }
 function panel(){
  if(!land)return;
  const {board,total}=book.board();
  return {name:reserves[book.site].name,seconds:Math.ceil((duration+book.start-now)/1000),
   wait:Math.max(0,Math.ceil((book.start-now)/1000)),low,ammo,reload:reload>0,edge:edge?Math.ceil(6-edge):0,
   scope,sighted:alignment>.85,
   score:board.find(r=>r.seat===book.mine)!.count,total,leader:board[0],players:board.length,winning:board[0].seat===book.mine};
 }
 return {get active(){return !!land},get crouched(){return low},get drop(){return offset*.58},
  get alignment(){return alignment},
  get zoom(){return 1-.34*alignment},aim(down:boolean){scope=!!land&&down},
  join,spot,stop,receive,load,fire,update,panel,lower(){if(land)low=!low},
  clear(){stop();book.reset()},dispose(){gun?.dispose();backdrop.dispose()}};
}
export type HuntStatus=NonNullable<ReturnType<ReturnType<typeof hunting>['panel']>>;
