import {useEffect,useState} from 'react';
import {Award,ChevronDown,Flag,Gavel,Medal,Ticket} from 'lucide-react';
import type {RoomClient} from './types';
import {festivities,nextControl,prizes,souvenirs,type Club,type ClubOrder} from './club';
import s from './ClubPanel.module.css';

export function ClubActivities({room,club,busy,send}:{
  room:RoomClient;club:Club;busy:boolean;send:(order:ClubOrder)=>void;
}){
  const [now,tick]=useState(room.serverTime);
  const [theme,choose]=useState(0);
  const [fee,price]=useState(5);
  useEffect(()=>{
    const interval=setInterval(()=>tick(room.serverTime()),500);
    return ()=>clearInterval(interval);
  },[room]);
  const who=room.playerId;
  const me=club.members.find(m=>m.id===who);
  if(!me)return null;
  const {auction:a,party:p,duel:d}=club;
  const name=(id:string)=>club.members.find(m=>m.id===id)?.name??'Antiguo socio';
  const left=(end:number)=>Math.max(0,Math.ceil((end-now)/1000));
  const candidates=club.members.filter(m=>m.id!==who);
  const bid=a?a.amount+5:0;
  const standing=d&&nextControl(d,who,now);
  const attending=p?.guests.includes(who);
  const active=d&&!d.winner&&now<d.ends;
  return <>
    <details>
      <summary><Gavel size={17}/>Subasta · {a?left(a.ends)+' s':me.credits+' pt disponibles'}<ChevronDown size={16}/></summary>
      <div className={s.edit}>
        <p>Tu saldo de la peña es de {me.credits} pt. Puedes pujar por las piezas de otros socios. Si te superan, recuperas los puntos al instante.</p>
        {a?<div className={s.lot}>
          <Medal size={30}/>
          <b>{souvenirs[a.item]}</b>
          <span>{name(a.seller)} · {a.bidder?name(a.bidder)+' va en cabeza con '+a.amount+' pt':'Sin pujas'}</span>
          {a.seller!==who&&a.bidder!==who&&now<a.ends&&
            <button className={s.action} disabled={busy||me.credits<bid} onClick={()=>send({kind:'bid',id:a.id,amount:bid})}>Pujar {bid} pt</button>}
          {now>=a.ends&&<span>Cerrando en el servidor…</span>}
        </div>:<>
          <p>Tu vitrina · {me.trophies.length} de {souvenirs.length} piezas. Cada subasta dura un minuto.</p>
          {me.trophies.map(item=><div key={item} className={s.item}>
            <span><Medal size={15}/> {souvenirs[item]}</span>
            <button disabled={busy||!candidates.length} onClick={()=>send({kind:'auction',item})}>Subastar</button>
          </div>)}
        </>}
      </div>
    </details>
    <details>
      <summary><Ticket size={17}/>{p&&!p.closed?festivities[p.theme]+' · '+left(now<p.starts?p.starts:p.ends)+' s':'Bodas y concursos'}<ChevronDown size={16}/></summary>
      <div className={s.edit}>
        {p&&!p.closed?<>
          <b>{prizes[p.theme]} · Organiza {name(p.host)}</b>
          <p>{p.guests.map(name).join(' · ')}</p>
          {now<p.starts?<>{attending?<p>Ya estás en la lista. La votación empieza en {left(p.starts)} s.</p>:
            <button disabled={busy||me.credits<p.fee} className={s.action} onClick={()=>send({kind:'ticket',id:p.id})}>
              {p.fee?'Comprar entrada · '+p.fee+' pt':'Apuntarme gratis'}
            </button>}</>:
            now>=p.ends?<p>Contando votos…</p>:
            !attending?<p>La lista ya está cerrada.</p>:
            p.votes[who]?<p>Tu voto es para {name(p.votes[who])}. Quedan {left(p.ends)} s.</p>:<>
              <p>{p.guests.length>1?'Vota por otro asistente. En empate gana quien llegó antes a esa cifra de votos.':'No se ha apuntado nadie más a tiempo.'}</p>
              {p.guests.filter(n=>n!==who).map(player=><button className={s.back} key={player} disabled={busy}
                onClick={()=>send({kind:'ballot',id:p.id,player})}>Votar a {name(player)}</button>)}
            </>}
        </>:<>
          {p?.closed&&<div className={s.item}><Award size={18}/>{p.winner?prizes[p.theme]+' · '+name(p.winner):'El concurso quedó desierto.'}</div>}
          <label>Celebración
            <select value={theme} onChange={e=>choose(Number(e.target.value))}>
              {festivities.map((label,i)=><option value={i} key={label}>{label} · {prizes[i]}</option>)}
            </select>
          </label>
          <label>Entrada a la caja común
            <select value={fee} onChange={e=>price(Number(e.target.value))}>
              {[0,5,10,20,50].map(n=><option key={n} value={n}>{n?n+' pt':'Gratis'}</option>)}
            </select>
          </label>
          <p>El anfitrión entra gratis. Un minuto para apuntarse y 90 segundos para votar. El resultado sale en la revista de la cuadrilla.</p>
          <button className={s.action} disabled={busy||!candidates.length} onClick={()=>send({kind:'event',theme,fee})}>Abrir la lista</button>
        </>}
      </div>
    </details>
    <details>
      <summary><Flag size={17}/>Pique de Colón · {active?left(d.ends)+' s':me.victories+' victorias'}<ChevronDown size={16}/></summary>
      <div className={s.edit}>
        <p>Deteneos en la salida de la avenida Colón. Pasad por Concepción Arenal y Júcar para llegar a Autos RS. La primera victoria del día suma 50 puntos personales y otros 50 para la peña.</p>
        {active?<>
          <b>{name(d.host)} contra {name(d.opponent)}</b>
          {!d.accepted&&d.opponent===who&&<button className={s.action} disabled={busy} onClick={()=>send({kind:'accept',id:d.id})}>Aceptar pique</button>}
          {!d.accepted&&d.host===who&&<p>Esperando a tu rival…</p>}
          {standing&&<p>{d.start>now?'¡Salida en '+left(d.start)+' s!':!d.start&&d.progress[who]?'Esperando al rival en Colón…':'Siguiente punto en el mapa · '+standing.name}</p>}
          {[d.host,d.opponent].includes(who)&&<button className={s.back} disabled={busy} onClick={()=>send({kind:'cancel',id:d.id})}>
            {d.accepted?'Abandonar pique':'Cancelar reto'}
          </button>}
        </>:<>
          {d?.winner&&<b>Última victoria · {name(d.winner)}</b>}
          {candidates.length===0&&<p>Invita a alguien para organizar un pique.</p>}
          {candidates.map(m=><div key={m.id} className={s.item}>
            <span>{m.name} · {me.rivals[m.id]??0} a {m.rivals[who]??0}</span>
            <button disabled={busy} onClick={()=>send({kind:'duel',player:m.id})}>Retar</button>
          </div>)}
        </>}
      </div>
    </details>
  </>;
}
