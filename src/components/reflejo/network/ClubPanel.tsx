import {lazy, Suspense, useEffect, useState} from 'react';
import {ArrowRight, Bird, Check, ChevronDown, Clover, Crown, Shield, Star, X, Zap} from 'lucide-react';
import type {RoomClient} from './types';
import {colors, crests, roomPrice, validClubName, venues, type Club, type ClubDesign, type ClubOrder} from './club';
import {savedClubs} from './club-key';
import {normalizeNickname} from './invitations';
import s from './ClubPanel.module.css';
import {ClubActivities} from './ClubActivities';

const icons=[Bird,Zap,Crown,Clover,Star];
const Model=lazy(()=>import('./ClubModel'));
const layoutOptions=[
  ['floor','Suelo',['Roble tostado','Baldosa de barro','Mármol claro']],
  ['seating','Mobiliario',['Sofás de tertulia','Mesas de café','Pista de baile']],
  ['lighting','Iluminación',['Luz de tarde','Noche de feria','Luz del día']],
] as const;
const first:ClubDesign={name:'',crest:0,colors:0,venue:0};
function Banner({look}:{look:ClubDesign}){
  const [ink,shade]=colors[look.colors];
  const Icon=icons[look.crest];
  return <div className={s.banner} style={{color:ink,backgroundColor:shade}}>
    <span key={look.crest}><Shield strokeWidth={1.3}/><Icon size={24}/></span>
    <div><small>{venues[look.venue]}</small><b dir="auto">{look.name||'Tu cuadrilla'}</b></div>
  </div>;
}

function Studio({initial,busy,submit}:{initial?:Club;busy:boolean;submit:(value:ClubDesign)=>void}){
  const [look,set]=useState<ClubDesign>(()=>initial?{
    name:initial.name,colors:initial.colors,crest:initial.crest,venue:initial.venue,
    floor:initial.floor,seating:initial.seating,lighting:initial.lighting,
  }:first);
  const [model,show]=useState(!!initial);
  const name=normalizeNickname(look.name);
  const fee=initial&&!initial.venues.includes(look.venue)?roomPrice:0;
  const valid=validClubName(name);
  return <div className={s.edit}>
    <Banner look={look}/>
    <label>Nombre de la cuadrilla
      <input value={look.name} placeholder="Los de la plaza" maxLength={24} disabled={busy}
        onChange={event=>set({...look,name:event.target.value})}/>
    </label>
    {!valid&&look.name&&<p role="alert">Usa entre 2 y 24 caracteres y empieza con una letra o un número.</p>}
    <div className={s.row} role="group" aria-label="Escudo">
      {icons.map((Icon,i)=><button key={i} disabled={busy} aria-label={crests[i]} aria-pressed={i===look.crest}
        onClick={()=>set({...look,crest:i})}><Icon size={18}/></button>)}
    </div>
    <div className={s.row} role="group" aria-label="Colores">
      {colors.map(([ink,shade],i)=><button key={i} disabled={busy} aria-label={['Turquesa','Oro','Verde','Azul','Rosa','Plata'][i]}
        aria-pressed={i===look.colors} onClick={()=>set({...look,colors:i})}>
        <i style={{background:'linear-gradient(120deg,'+ink+' 50%,'+shade+' 51%)'}}/>
      </button>)}
    </div>
    <label>Local
      <select value={look.venue} disabled={busy} onChange={e=>set({...look,venue:Number(e.target.value)})}>
        {venues.map((name,i)=><option value={i} key={i}>{name}{initial&&!initial.venues.includes(i)?' · '+roomPrice+' pt':''}</option>)}
      </select>
    </label>
    {!initial&&<button className={s.back} aria-expanded={model} onClick={()=>show(!model)}>{model?'Cerrar maqueta':'Ver y decorar el local en 3D'}</button>}
    {model&&<>
      <Suspense fallback={<p>Abriendo el local…</p>}><Model look={look} club={initial}/></Suspense>
      <div className={s.finishes}>{layoutOptions.map(([key,title,options])=>
        <label key={key}>{title}
          <select value={look[key]??0} disabled={busy} onChange={e=>set({...look,[key]:Number(e.target.value)})}>
            {options.map((name,i)=><option value={i} key={i}>{name}</option>)}
          </select>
        </label>)}
      </div>
    </>}
    <p>{initial?'Los acabados son gratuitos. Solo se cobra la primera vez que abrís otro local.': 'Cinco plazas fijas. Guardamos el mundo 90 días desde la última visita. Tu llave se queda en este navegador. Si borras sus datos perderás el acceso.'}</p>
    <button className={s.action} disabled={!valid||busy||fee>(initial?.balance??0)} onClick={()=>submit({...look,name})}>
      {initial?fee?'Abrir local · '+fee+' pt':'Guardar cambios':'Fundar cuadrilla privada'}<ArrowRight size={17}/>
    </button>
  </div>;
}

export function ClubLobby({busy,create,join}:{busy:boolean;create:(club:ClubDesign)=>void;join:(key:string)=>void}){
  const [saved]=useState(savedClubs);
  return <div className={s.club}>
    {saved.map(({invite,name})=><button key={invite} className={s.back} disabled={busy} onClick={()=>join(invite)}>
      <Shield size={16}/><span>{name==='Solicitud pendiente'?'Comprobar solicitud':'Volver a '+name}</span><ArrowRight size={17}/>
    </button>)}
    <details><summary><Shield size={17}/>Crear una cuadrilla<ChevronDown size={16}/></summary>
      <Studio busy={busy} submit={create}/>
    </details>
  </div>;
}

export function ClubPanel({room,notify}:{room:RoomClient;notify:(msg:string)=>void}){
  const [club,update]=useState(()=>room.club?.());
  const [busy,wait]=useState(false);
  const [remove,confirm]=useState('');
  const [model,show]=useState(false);
  const [vehicles,setVehicles]=useState(()=>room.vehicles(performance.now()));
  useEffect(()=>{
    const interval=setInterval(()=>setVehicles(room.vehicles(performance.now())),1500);
    const off=room.onClub?.(update);
    return ()=>{clearInterval(interval);off?.()};
  },[room]);
  if(!club||!room.manage)return null;
  const founder=club.founder===room.playerId;
  const car=room.driving;
  const carName=(id:number)=>vehicles.find(c=>c.id===id)?.plate||'Coche '+id;
  async function send(order:ClubOrder){
    if(!room.manage)return;
    wait(true);
    try{notify(await room.manage(order)||'Cuadrilla actualizada')}finally{wait(false);confirm('')}
  }
  return <div className={s.club}>
    <Banner look={club}/>
    <div className={s.stats}><b>{club.balance} pt en caja</b><span>{club.visits} visitas</span><span>{club.wins} estrenos</span></div>
    {founder&&club.requests.map(req=><div key={req.id} className={s.item}>
      <span>{req.name} pide plaza · {req.id.slice(-4)}</span>
      <button disabled={busy} aria-label={'Aceptar a '+req.name} onClick={()=>send({kind:'approve',player:req.id})}><Check size={15}/>Aceptar</button>
      <button disabled={busy} aria-label={'Rechazar a '+req.name} onClick={()=>send({kind:'decline',player:req.id})}><X size={15}/></button>
    </div>)}
    <details onToggle={event=>show(event.currentTarget.open)}>
      <summary>{founder?'Escudo y local 3D':'Visitar el local 3D'}<ChevronDown size={16}/></summary>
      {model&&(founder?<Studio initial={club} busy={busy} submit={design=>send({kind:'decorate',design})}/>:
        <Suspense fallback={<p>Abriendo el local…</p>}><Model look={club} club={club}/></Suspense>)}
    </details>
    <ClubActivities room={room} club={club} send={send} busy={busy}/>
    <details>
      <summary>Socios · {club.members.length}/5<ChevronDown size={16}/></summary>
      {[...club.members].sort((a,b)=>b.marks-a.marks).map(member=><div className={s.item} key={member.id}>
        <span>{member.name}{member.id===club.founder?' · fundador':''}</span>
        <span>{member.visits} visitas · {member.marks} pt</span>
        {founder&&member.id!==club.founder&&<button disabled={busy}
          onClick={()=>remove===member.id?send({kind:'remove',player:member.id}):confirm(member.id)}>
          {remove===member.id?'Confirmar':'Retirar'}</button>}
      </div>)}
      <p>De noche, busca la maleta granate en El Molino y entrégala en la Casa de la Cultura de Puebla. El estreno suma 300 puntos. Si la actriz improvisa con un mantel, 75.</p>
    </details>
    <details>
      <summary>Garaje compartido · {club.garage.length}/5<ChevronDown size={16}/></summary>
      {club.garage.map(id=><div className={s.item} key={id}><b>{carName(id)}</b><span>{vehicles.find(v=>v.id===id)?.driver?'En uso':'Aparcado'}</span></div>)}
      {car===null?<p>Abre la sala al volante de un coche detenido para añadirlo o retirarlo. Cada coche se queda donde lo aparquéis.</p>:
        <button className={s.back} disabled={busy} onClick={()=>send({kind:'garage',car})}>{club.garage.includes(car)?'Quitar':'Añadir'} {carName(car)}</button>}
    </details>
  </div>;
}
