import {Armchair,Dog,BellRing,Check,DoorOpen,Egg,Heart,KeyRound,Refrigerator,X} from 'lucide-react';
import type {PrankState,PrankAction} from './index';
import css from './Bromas.module.css';

type Props={state?:PrankState;act:(name:PrankAction)=>void};
export function AvisoBroma({state}:Pick<Props,'state'>){
  if(!state?.message)return null;
  return <div className={css.alert} role="status">{state.message}</div>;
}

export default function Bromas({state,act}:Props){
  if(!state)return null;
  const {foot,inRoom,location,records,incoming,partner,proposed,candidate}=state;
  const requirements=!inRoom?'Invita a un amigo para viajar juntos, esconder llaves o celebrar una boda.':
    state.riding?'Pide al conductor que pare para salir.':
    !foot?'Baja del vehículo y ponte en tierra firme.':
    !state.keys?'Para las bromas del coche, acércate a un amigo al volante. El coche debe estar parado y abierto.':'';
  return <section className={css.group} aria-label="Bromas y retos">
    <h3>Bromas y retos</h3>
    {incoming!==undefined&&<div className={css.invitation}>
      <strong>J{incoming+1} te pide matrimonio</strong>
      <div>
        <button disabled={!foot||!location} onClick={()=>act('yes')}><Check/>Sí, quiero</button>
        <button onClick={()=>act('no')}><X/>Ahora no</button>
      </div>
    </div>}
    <div className={css.actions}>
      <button onClick={()=>act('egg')} disabled={!foot}><Egg/>Lanzar huevo</button>
      <button onClick={()=>act('bell')} disabled={!foot}><BellRing/>Tocar y correr</button>
      <button onClick={()=>act('keys')} disabled={!state.keys}><KeyRound/>Esconder llaves</button>
      <button onClick={()=>act('trunk')} disabled={!state.riding&&!state.trunk}><DoorOpen/>{state.riding?'Salir del maletero':'Meterme en el maletero'}</button>
      {incoming===undefined&&<button onClick={()=>act('ask')} disabled={partner!==undefined||proposed!==undefined||candidate===undefined}>
        <Heart/>{partner!==undefined?'Boda con J'+(partner+1):proposed!==undefined?'Esperando a J'+(proposed+1):candidate!==undefined?'Pedir la mano a J'+(candidate+1):'Boda improvisada'}
      </button>}
      <button onClick={()=>act('fridge')} disabled={!foot||state.seconds<=5}><Refrigerator/>{state.seconds<=5?'Nueva ronda en '+state.seconds+' s':'Lanzar nevera'}</button>
    </div>
    {!inRoom&&<>
      <p>En una plaza despejada y a pie, recupera el llavero de Chispa o guarda tres sitios para las vecinas. Tienes 26 segundos.</p>
      <div className={css.actions}>
        {(['puppy','chairs'] as const).map(kind=>{
          const active=state.challenge===kind;
          const time=state.best?.[kind]??0;
          return <button key={kind} onClick={()=>act(kind)}
            disabled={!active&&(!foot||!!state.challenge)}>
            {kind==='puppy'?<Dog/>:<Armchair/>}
            {active?'Dejar el reto':kind==='puppy'?'Chispa y las llaves':'Guárdame el sitio'}
            {!active&&time>0?' · '+(time/10).toFixed(1).replace('.',',')+' s':''}
          </button>;
        })}
      </div>
    </>}
    {requirements&&<p>{requirements}</p>}
    {inRoom&&incoming===undefined&&partner===undefined&&<p>{location?location+' · Acércate a tu pareja a menos de 6 m.':'Para la boda, reuníos en un ayuntamiento.'}</p>}
    <p>Apunta antes de abrir el menú. Lanza un huevo a la fachada o toca el timbre desde cerca y corre 12 metros.</p>
    <div className={css.competition}>
      <strong>Neveras al vuelo</strong>
      <time>{Math.floor(state.seconds/60)}:{String(state.seconds%60).padStart(2,'0')}</time>
      {records.length?records.map((s,i)=><div key={s.player}>
        <span>{i+1} · {s.player}</span><b>{s.best.toFixed(1).replace('.',',')} m</b>
      </div>):<p>Mira un poco hacia arriba y lanza en una calle despejada. Gana el tiro más largo de cada dos minutos.</p>}
    </div>
  </section>;
}