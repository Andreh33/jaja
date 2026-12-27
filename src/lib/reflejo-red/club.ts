import type { Client, InStatement } from '@libsql/client';
import type { Pose } from '../../components/reflejo/network/types';
import type { Sync } from '../../components/reflejo/network/wire';
import { ROOM_GRACE_MS, DRIVE_GRACE_MS } from '../../components/reflejo/network/wire';
import { civicHalls } from '../../components/reflejo/vega/council';
import {
  type Club, type ClubDesign, type ClubEvent, type Programme, type Proposal,
  garageLimit, inviteTime, journalLimit, performanceDay, roomPrice,
} from '../../components/reflejo/network/club';
import { RoomError } from './validation';
import {activity,enrol,restricted} from './activities';

type Session = {id:string; player:string; version:string; credential:string; connection:string; now:number};
export function found(design:ClubDesign, owner:string, name:string, now:number):Club {
  return {...design, version:1, founder:owner, created:now, balance:0, visits:1, wins:0,
    members:[enrol(owner,name,0,1,true)], requests:[],initiated:[0],
    history:[{at:now, kind:'fundacion', by:name, points:0}], garage:[], venues:[design.venue]};
}
const canonical = (name:string) => name.normalize('NFKC').toLocaleLowerCase('es-ES');
const parse = <T>(raw:unknown):T|undefined => raw ? JSON.parse(String(raw)) as T : undefined;

// Keep the long-lived membership separate from the five transient connections.
// A leaked invitation can request a seat, never acquire a member's identity.
export async function admit(client:Client, user:Session, name?:string) {
  const {id,version,now,player}=user;
  for(let tries=0; tries<4; tries++){
    const [result]=await client.batch([{
      sql:`SELECT json_extract(cranes,'$.club') AS club FROM reflejo_motion
        JOIN reflejo_rooms ON room=id WHERE room=? AND version=? AND expires>?`,
      args:[id,version,now],
    }],'write');
    const club=parse<Club>(result.rows[0]?.club);
    if(!club)return;
    const member=club.members.find(m=>m.id===player);
    if(member)return member;
    if(!name)throw new RoomError(400,'Escribe un apodo para pedir plaza.');
    if(club.members.length>=5)throw new RoomError(409,'La cuadrilla ya tiene cinco miembros.');
    if(club.members.some(m=>canonical(m.name)===canonical(name)))
      throw new RoomError(409,'Ese apodo ya pertenece a un miembro. Elige otro o usa el navegador original.');
    const active=club.requests.filter(r=>r.at>now-inviteTime);
    if(active.some(r=>r.id===player))break;
    if(active.length>=8)throw new RoomError(429,'Hay varias peticiones pendientes. Espera unos minutos.');
    const [saved]=await client.batch([{
      sql:`UPDATE reflejo_motion SET cranes=json_set(cranes,'$.club.requests',json(?),'$.club.version',?)
        WHERE room=? AND json_extract(cranes,'$.club.version')=?`,
      args:[JSON.stringify([...active,{name,at:now,id:player}]),club.version+1,id,club.version],
    }],'write');
    if(saved.rowsAffected)break;
    if(tries===3)throw new RoomError(409,'La lista ha cambiado. Vuelve a intentarlo.');
  }
  throw new RoomError(403,'Solicitud enviada. Cuando te acepten, vuelve a pulsar «Unirme» en este navegador.');
}

const hall=civicHalls[3],stage=hall.point(0,-4.78),door=hall.point(0,10.72);
// Rounded station point from railPoint(stops[0].distance - 22.54, 1, 5.21).
const bag={x:3282.281,z:-1300.242};
export function performance(previous:Programme|undefined, proposal:Proposal, now:number, pose:Pose|undefined, night:boolean):Programme|undefined{
  const evening=performanceDay(now);
  if(!pose||proposal.evening!==evening)return;
  const step=previous?.evening===evening?previous.step:0;
  const near=(p:{x:number;z:number},r:number)=>Math.hypot(pose.x-p.x,pose.z-p.z)<r;
  const inside=pose.y < -4 && pose.y > -11 && near(stage,21);
  const target=proposal.step;
  if(target===1 && !(step===0&&night&&near(bag,3.35)&&Math.abs(pose.y-.61)<1.9))return;
  if(target===2 && !(step===1 && ((inside&&near(stage,7)) || (near(door,5.9)&&Math.abs(pose.y)<4))))return;
  if(target===3 && !(step===0&&night&&inside))return;
  if(target!==1 && target!==2 && target!==3)return;
  return {evening,step:target,at:now,lastMiss:target===3?evening:previous?.lastMiss};
}

function record(club:Club, player:string, now:number, kind:ClubEvent['kind'], points=0) {
  const member=club.members.find(m=>m.id===player)!;
  club.history.unshift({kind,by:member.name,at:now,points});
  club.history.length=Math.min(club.history.length,journalLimit);
  club.balance+=points;
  member.marks+=Math.max(0,points);
  if(kind==='teatro'){
    club.wins++;
    for(const partner of club.members)partner.credits+=30;
  }
}

// Extra read only on petitions, administration and story beats. Ordinary motion
// and destruction keep a single batch. The guarded write below includes the seat,
// connection, frame, club version and previous performance in the same commit.
export async function prepareOrder(client:Client,user:Session,input:Sync):Promise<{
  error?:string; writes?:InStatement[]; version?:number; result?:Programme
}> {
  const {id,player,connection,credential,now,version}=user;
  const {order,programme}=input;
  const [read]=await client.batch([{
    sql:`SELECT json_extract(cranes,'$.club') AS club, json_extract(cranes,'$.programme') AS programme,
      json_extract(cranes,'$.sky.night') AS night, vehicles
      FROM reflejo_motion JOIN reflejo_rooms ON id=room WHERE room=? AND version=? AND expires>?
      AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?)`,
    args:[id,version,now,id,credential,connection,now-ROOM_GRACE_MS,input.frame]
  }],'write');
  const row=read.rows[0];
  if(!row)return {error:'La petición ya no está activa.'};
  const club=parse<Club>(row.club);
  const previous=parse<Programme>(row.programme);
  let result:Programme|undefined, remove:string|undefined;
  const owner=club?.founder===player;
  const member=club?.members.find(m=>m.id===player);
  if(programme){
    result=performance(previous,programme,now,input.pose,!!row.night);
    if(!result)return {error:'La función ha cambiado. Comprueba el lugar y la hora.'};
    if(club&&member){
      const step=result.step;
      record(club,player,now,step===1?'maleta':step===2?'teatro':'mantel',step===2?300:step===3?75:0);
    }
  }else if(order){
    if(!club||!member)return {error:'Esta sala no tiene cuadrilla.'};
    if(input.clubVersion!==undefined && input.clubVersion!==club.version && order.kind!=='publish')
      return {error:'Se ha actualizado la cuadrilla. Revisa los cambios antes de confirmar.'};
    if(order.kind==='publish'){
      const last=club.history.find(e=>e.by===member.name&&e.kind===order.story);
      if(last&&now-last.at<120_000 || club.history.filter(e=>e.by===member.name&&now-e.at<60_000).length>=5)
        return {error:'Esta anécdota ya está en la revista.'};
      // Client anecdotes are purely editorial and never issue money.
      record(club,player,now,order.story);
    }else if(order.kind==='garage'){
      const vehicle=JSON.parse(String(row.vehicles))[order.car];
      if(!vehicle||vehicle.player!==player||vehicle.seen<=now-DRIVE_GRACE_MS||Math.abs(vehicle.car.speed)>1)
        return {error:'Detén el coche que conduces para añadirlo al garaje.'};
      const index=club.garage.indexOf(order.car);
      if(index!==-1)club.garage.splice(index,1);
      else if(club.garage.length<garageLimit)club.garage.push(order.car);
      else return {error:'El garaje ya tiene cinco vehículos.'};
      record(club,player,now,'garaje');
    }else if(!['approve','decline','decorate','remove'].includes(order.kind)){
      const garage=JSON.parse(String(row.vehicles));
      // Use this frame's authenticated driver's position. A fast car can travel
      // the entire gate radius between HTTP samples when direct links are live.
      if(order.kind==='gate' && input.drive?.kind==='drive'){
        const current=garage[input.drive.car.id];
        if(current?.player===player&&current.seen>now-DRIVE_GRACE_MS)current.car=input.drive.car;
      }
      const message=activity(club,member,order,now,garage,(kind,by,amount)=>record(club,by,now,kind,amount));
      if(message)return {error:message};
    }else if(!owner)return {error:'Solo quien fundó la cuadrilla puede hacer este cambio.'};
    else if(order.kind==='decorate'){
      let price=0;
      if(!club.venues.includes(order.design.venue)){
        if(club.balance<roomPrice)return {error:'Faltan puntos en la caja común.'};
        price=roomPrice;club.venues.push(order.design.venue);
      }
      Object.assign(club,order.design);
      record(club,player,now,'local',-price);
    }else if(order.kind==='remove'){
      if(order.player===player||!club.members.some(m=>m.id===order.player))return {error:'No se puede retirar esta plaza.'};
      if(restricted(club,order.player,now))return {error:'Termina primero la actividad pendiente de este socio.'};
      remove=order.player;
      const departing=club.members.find(m=>m.id===remove)!;
      member.trophies.push(...departing.trophies);
      club.balance+=departing.credits;
      club.members=club.members.filter(m=>m.id!==remove);
      for(const m of club.members)delete m.rivals[remove];
    }else if(order.kind==='approve'||order.kind==='decline'){
      const req=club.requests.find(r=>r.id===order.player);
      if(!req||now-req.at>=inviteTime)return {error:'La solicitud ha caducado.'};
      if(order.kind==='approve'){
        const seat=[0,1,2,3,4].find(n=>!club.members.some(m=>m.seat===n));
        if(seat===undefined||club.members.some(m=>canonical(m.name)===canonical(req.name)))
          return {error:'No queda plaza o el apodo ya está ocupado.'};
        const first=!club.initiated.includes(seat);
        if(first)club.initiated.push(seat);
        club.members.push(enrol(req.id,req.name,seat,0,first));
      }
      club.requests=club.requests.filter(r=>r.id!==req.id);
    }
  }
  const old=club?.version;
  if(club)club.version++;
  const writes:InStatement[]=[{
    sql:`UPDATE reflejo_motion SET cranes=json_set(cranes,'$.club',json(?),'$.programme',json(?))
      WHERE room=? AND json_extract(cranes,'$.club.version') IS ?
      AND json_extract(cranes,'$.programme') IS ?
      AND EXISTS(SELECT 1 FROM reflejo_rooms WHERE id=? AND version=? AND expires>?)
      AND EXISTS(SELECT 1 FROM reflejo_seats WHERE room=? AND credential=? AND connection=? AND seen>? AND frame<?)`,
    args:[club?JSON.stringify(club):null,result?JSON.stringify(result):row.programme,id,old??null,row.programme,
      id,version,now,id,credential,connection,now-ROOM_GRACE_MS,input.frame]
  }];
  if(remove)writes.push({sql:'DELETE FROM reflejo_seats WHERE room=? AND player=? AND changes()=1',args:[id,remove]});
  return {writes,version:club?.version,result};
}
