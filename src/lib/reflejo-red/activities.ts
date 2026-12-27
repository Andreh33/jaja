import type {Club, ClubEvent, ClubMember, ClubOrder} from '../../components/reflejo/network/club';
import {performanceDay,raceCourse} from '../../components/reflejo/network/club';
import {DRIVE_GRACE_MS} from '../../components/reflejo/network/wire';
import type {VehiclePose} from '../../components/reflejo/network/types';

export function enrol(id:string,name:string,seat:number,visits:number,first:boolean):ClubMember{
  return {id,name,seat,visits,credits:first?100:0,trophies:first?[seat]:[],marks:0,victories:0,rivals:{}};
}

export function restricted(club:Club,id:string,now:number){
  const a=club.auction,p=club.party,d=club.duel;
  return !!(a&&(a.seller===id||a.bidder===id) || p&&!p.closed&&p.guests.includes(id) ||
    d&&!d.winner&&[d.host,d.opponent].includes(id)&&d.ends>now);
}

type VehicleRecord = {player:string;seen:number;car:VehiclePose};
type Announce=(kind:ClubEvent['kind'], by:string,amount?:number)=>void;
export function activity(
  club:Club, member:ClubMember, order:ClubOrder, now:number,
  garage:Record<string,VehicleRecord>, announce:Announce,
):string|undefined {
  const who=member.id;
  const get=(id:string)=>club.members.find(p=>p.id===id);
  const a=club.auction,p=club.party,d=club.duel;
  const stale='La actividad ya no está disponible.';
  switch(order.kind){
    case 'auction':
      if(a)return 'Hay una subasta abierta.';
      if(!member.trophies.includes(order.item))return 'Esa pieza no está en tu colección.';
      club.auction={id:club.version,seller:who,item:order.item,amount:0,ends:now+60_000};
      return;
    case 'bid':{
      if(!a||order.id!==a.id||now>=a.ends)return stale;
      if(a.seller===who||a.bidder===who)return 'No puedes pujar por tu propio lote ni superar tu puja.';
      if(order.amount!==a.amount+5)return 'La puja ha cambiado. Revisa el importe.';
      if(member.credits<order.amount)return 'No te quedan suficientes puntos.';
      // Reserve exactly once. Outbid players immediately recover their balance.
      if(a.bidder)get(a.bidder)!.credits+=a.amount;
      member.credits-=order.amount;
      a.amount=order.amount;
      a.bidder=who;
      return;
    }
    case 'settleAuction':{
      if(!a||order.id!==a.id||now<a.ends)return stale;
      if(a.bidder){
        const seller=get(a.seller)!,buyer=get(a.bidder)!;
        seller.credits+=a.amount;
        seller.trophies=seller.trophies.filter(n=>n!==a.item);
        buyer.trophies.push(a.item);
        announce('subasta',buyer.id);
      }
      delete club.auction;
      return;
    }
    case 'event':
      if(p&&!p.closed)return 'Ya hay un concurso anunciado.';
      club.party={id:club.version,host:who,theme:order.theme,fee:order.fee,starts:now+60_000,ends:now+150_000,
        guests:[who],votes:{}};
      if(order.theme===1)announce('despedida',who);
      return;
    case 'ticket':
      if(!p||order.id!==p.id||now>=p.starts||p.guests.includes(who))return stale;
      if(member.credits<p.fee)return 'No te quedan suficientes puntos.';
      member.credits-=p.fee;
      p.guests.push(who);
      announce('entrada',who,p.fee);
      return;
    case 'ballot':
      if(!p||order.id!==p.id||now<p.starts||now>=p.ends||!p.guests.includes(who)||p.votes[who])return stale;
      if(!p.guests.includes(order.player)||order.player===who)return 'Elige a otra persona con entrada.';
      p.votes[who]=order.player;
      return;
    case 'closeEvent':{
      if(!p||order.id!==p.id||p.closed||now<p.ends)return stale;
      p.closed=true;
      const ballots=Object.values(p.votes);
      if(!ballots.length)return;
      // Ties go to the first guest to reach the final tally, not the organiser.
      const count=(id:string)=>ballots.filter(v=>v===id).length;
      const winner=ballots.slice().sort((x,y)=>count(y)-count(x)||ballots.lastIndexOf(x)-ballots.lastIndexOf(y))[0];
      p.winner=winner;
      get(winner)!.victories++;
      announce((['concurso','boda','despedida'] as const)[p.theme],winner);
      return;
    }
    case 'duel':
      if(d&&!d.winner&&now<d.ends)return 'Ya hay un pique pendiente.';
      if(order.player===who||!get(order.player))return 'Elige a otro socio de la cuadrilla.';
      club.duel={id:club.version,host:who,opponent:order.player,accepted:false,
        progress:{[who]:0,[order.player]:0},passed:{},start:0,ends:now+120_000};
      return;
    case 'cancel':
      if(!d||d.id!==order.id||d.winner||now>=d.ends||![d.host,d.opponent].includes(who))return stale;
      delete club.duel;
      return;
    case 'accept':
      if(!d||d.id!==order.id||d.accepted||now>=d.ends||d.opponent!==who)return stale;
      d.accepted=true;d.ends=now+600_000;
      return;
    case 'gate':{
      if(!d||d.id!==order.id||!d.accepted||d.winner||now>=d.ends||order.gate!==d.progress[who])return stale;
      const vehicle=Object.values(garage).find(v=>v.player===who&&v.seen>now-DRIVE_GRACE_MS);
      const car=vehicle?.car,gate=raceCourse[order.gate];
      if(!car||!gate||(car.damage??0)>=1||Math.abs(car.y)>5||Math.hypot(car.x-gate.x,car.z-gate.z)>23)
        return 'Pasa por el control al volante.';
      const other=who===d.host?d.opponent:d.host;
      if(order.gate===0){
        if(Math.abs(car.speed)>2)return 'Detén el coche en la salida de Colón.';
        d.progress[who]=1;
        if(!d.progress[other])return;
        const rival=Object.values(garage).find(v=>v.player===other&&v.seen>now-DRIVE_GRACE_MS)?.car;
        if(!rival||Math.abs(rival.speed)>2||Math.hypot(rival.x-gate.x,rival.z-gate.z)>23){
          d.progress[other]=0;
          return;
        }
        d.start=now+5000;
        d.ends=d.start+300_000;
        return;
      }
      const previous=raceCourse[order.gate-1];
      const minimum=Math.max(0,Math.hypot(gate.x-previous.x,gate.z-previous.z)-46)/72*1000;
      if(!d.start||now<(d.passed[who]??d.start)+minimum)return 'Espera a que se confirme la salida.';
      d.progress[who]++;
      d.passed[who]=now;
      if(d.progress[who]<raceCourse.length)return;
      d.winner=who;
      member.rivals[other]=(member.rivals[other]??0)+1;
      member.victories++;
      // A single daily purse. Repeated duels affect the record, never mint currency.
      const day=performanceDay(now);
      const prize=member.prizeDay===day?0:50;
      member.prizeDay=day;
      member.credits+=prize;
      announce('reto',who,prize);
      return;
    }
    default:return 'Actividad desconocida.';
  }
}
