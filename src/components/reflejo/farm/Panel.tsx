import { useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Check, ChevronLeft, Home, MapPin, Rotate3D, Sprout, Users, X } from 'lucide-react';
import type { Engine, Place } from '../controls';
import { oficinas } from '../vega/oficinas';
import { catalog } from '../casa/plan';
import Editor from '../casa/Editor';
import { address, at, boxDoor, center, fruit, gardenDoor, hardware, orea, panels, plots, store } from './land';
import { blankets, breeds, capacity, petKinds, price, stage, type FarmCommand } from './state';
import {campGate,poolGate} from './land';
import {vegetables,vegetablesInfo,growTime,quantity,extensionPrices,type Vegetable,type Extension} from './produce';
import type { Crop, Request } from './protocol';
import type { Tab } from './types';
import Preview from './Preview';
import css from './Panel.module.css';

const money=(n:number)=>n.toLocaleString('es-ES',{useGrouping:'always'})+' €';
const tabs:[Tab,string][]=[['land','Finca'],['garden','Huerto'],['horses','Monturas'],['leisure','Ocio'],['room','Sala']];
const cropNames:Record<Crop,string>={bare:'Tierra',furrow:'Surco',sown:'Sin regar',wet:'Semillas',sprout:'Brote',leaves:'Hojas',ready:'Maduras'};
const next:Partial<Record<Crop,[Request['action'],string]>>={
  bare:['dig','Abrir surco'],furrow:['seed','Sembrar'],sown:['water','Regar'],ready:['harvest','Recoger 6'],
};
const colors=['Teja','Pino','Añil','Ocre','Ciruela'];

export default function FarmPanel({api,close}:{api:Engine;close:()=>void}) {
  const rural=api.farm;
  const [s,update]=useState(()=>rural.read());
  const f=s.farm,revision=f?.revision??0;
  const [tab,go]=useState<Tab>(s.tab);
  const [variety,sow]=useState<Vegetable>('carrot');
  const [harvestMode,autoHarvest]=useState(false);
  const [feature,selectFeature]=useState<Extension>(s.here==='camp'?'camp':'pool');
  const [plot,choose]=useState(s.nearPlot??f?.plot??0);
  const [breed,pick]=useState(s.breed);
  const [editing,edit]=useState(false),[busy,wait]=useState(false);
  const [issue,tell]=useState(''),[check,confirm]=useState('');
  const [naming,rename]=useState(false);
  const animal=(i:number)=>f?.horses.find(h=>h.breed===i);
  const h=animal(breed),photo=s.myHorses.find(v=>v.breed===breed);
  const [name,setName]=useState(h?.name??breeds[breed].name as string);
  const [blanket,dye]=useState(h?.blanket??(breed?1:0));
  const free=(i:number)=>animal(i)?.stall??(animal(1-i)?.stall===0?1:0);
  const [stall,assign]=useState(free(breed));
  const pane=useRef<HTMLDivElement>(null);
  const active=f?.plot===plot,here=s.nearPlot===plot,owned=!!f&&f.plot===s.nearPlot;
  const balance=s.town.credit;
  const cost=Math.max(0,plots[plot].price-(f?plots[f.plot].price:0));
  const primary=f?.plot??plot,p=center(primary,s.seat);
  const planted=f?.beds.map(b=>stage(b,s.now))??['ready','bare','bare','bare'] as Crop[];
  const stop=(msg='')=>{confirm('');tell(msg);};
  function show(next:Tab) {
    go(next);stop();rename(false);
    if(next!=='land'&&f)choose(f.plot);
    if(pane.current)pane.current.scrollTop=0;
  }
  useEffect(()=>{
    if(editing)return;
    const every=window.setInterval(()=>update(rural.read()),700);
    function escape(e:KeyboardEvent){
      if(e.key!=='Escape')return;
      e.stopPropagation();e.preventDefault();
      if(check)confirm('');else if(naming)rename(false);else close();
    }
    window.addEventListener('keydown',escape,true);
    return ()=>{window.clearInterval(every);window.removeEventListener('keydown',escape,true);};
  },[rural,close,check,naming,editing]);
  function result(msg:string) {
    stop(msg);
    update(rural.read());
    return !msg;
  }
  function command(cmd:FarmCommand) {
    return result(rural.command(cmd,revision));
  }
  async function visit(place:Place) {
    if(busy)return;
    wait(true);stop();
    try {const msg=await rural.visit(place);if(msg)tell(msg);}
    finally{wait(false);}
  }
  function path(place:Place,label:string,lead=false) {
    return <button className={lead?css.primary:undefined} disabled={busy} onClick={()=>void visit(place)}>
      <MapPin/>{busy?'Viajando…':label}<ArrowUpRight/>
    </button>;
  }
  function localSpot(x:number,z:number,yaw=0) {
    return {...address(primary,s.seat),...at(p,x,z,yaw)};
  }
  function chooseHorse(i:number) {
    stop();pick(i);rename(false);dye(animal(i)?.blanket??(i?1:0));
    setName(animal(i)?.name??breeds[i].name);assign(free(i));
  }
  function permissions(id:string,seat:number){
    const mask=s.grants[seat]??0;
    return <div className={css.actions}>
      {['Huerto','Prestar cepillo y ajustar silla','Montar '+(animal(0)?.name??'Bruma'),'Montar '+(animal(1)?.name??'Canelo')].map((item,i)=>
        (i<2||animal(i-2))&&<button key={i} aria-pressed={!!(mask&(1<<i))} onClick={()=>result(rural.grant(id,1<<i))}>
          {mask&(1<<i)?<Check/>:null}{item}
        </button>)}
    </div>;
  }
  function choice(key:string,action:()=>void,title:string,summary:string,disabled=false) {
    if(check===key)return <div className={css.invoice}>
      <strong>{summary}</strong><div className={css.actions}>
        <button onClick={()=>stop()}>Volver</button>
        <button disabled={disabled} className={css.primary} onClick={action}>Confirmar compra<Check/></button>
      </div>
    </div>;
    return <button disabled={disabled} className={css.primary} onClick={()=>{tell('');confirm(key);}}>{title}<ArrowUpRight/></button>;
  }
  if(editing&&f)return <Editor api={rural} rural={plots[f.plot].name} close={()=>{update(rural.read());edit(false);}}/>;
  const featureName=feature==='pool'?'Piscina':'Campamento',fee=extensionPrices[feature];
  const installed=f?.leisure?.[feature],ready=f?.leisure?.picnicUntil??0;
  const cropInfo=vegetablesInfo[variety];
  const title=tab==='land'?plots[plot].name:tab==='garden'?'Del surco a la mesa':tab==='room'?'Compartir la finca':tab==='leisure'?featureName:h?.name??breeds[breed].name;
  const subtitle=tab==='land'?plots[plot].zone:tab==='garden'?cropInfo.name+' · '+cropInfo.minutes+' min':tab==='room'?'Permisos por persona':tab==='leisure'?installed?'En tu finca':'Ampliar la parcela':breeds[breed].coat;
  const workshop=owned&&s.here==='shop';
  return <section className={css.shell} aria-label="Finca y caballos" role="dialog" aria-modal="true">
    <div className={css.layout}>
      <header>
        <button aria-label="Volver a la partida" onClick={close}><ChevronLeft/>Volver</button>
        <nav aria-label="La vida en el campo">
          {tabs.map(([key,label])=><button key={key} aria-pressed={tab===key} onClick={()=>show(key)}>{label}</button>)}
        </nav>
        <strong>{money(balance)}</strong>
        <button aria-label="Cerrar" onClick={close}><X/></button>
      </header>
      <div className={css.view}>
        <div><small>{subtitle}</small><h2>{title}</h2></div>
        <Preview tab={tab} plot={plot} breed={breed} blanket={blanket} farm={f} feature={feature}
          stages={tab==='land'&&!active?['ready','bare','bare','bare']:planted}/>
        <span><Rotate3D/>Arrastra para girar</span>
      </div>
      <aside className={css.aside}>
        <div className={css.content} ref={pane}>
        <small className={css.mobile}>{subtitle}</small><h2 className={css.mobile}>{title}</h2>
        {s.riding&&<p>Desmonta para cuidar el campo. Si viajas, tu montura volverá a la cuadra.</p>}
        {tab==='land'&&<>
          <div className={css.list}>
            {plots.map((o,i)=><button key={o.name} aria-pressed={plot===i} onClick={()=>{choose(i);stop();}}>
              <span>{o.name}<small>{o.zone}</small></span><b>{f?.plot===i?'Tu finca':money(o.price)}</b>
            </button>)}
          </div>
          <p>{plots[plot].description}</p>
          <p>Vivienda de 80 m², patio, dos plazas de garaje, almacén, huerto y dos boxes. Conservas tu casa en el pueblo.</p>
          {active&&f?<><div className={css.actions}>
            {path(here?localSpot(8.5,-2.5):address(plot,s.seat),here?'Ir al porche':'Ir a mi finca',true)}
            <button onClick={()=>edit(true)}><Home/>Casa y garaje</button>
            <button onClick={()=>show('garden')}><Sprout/>Huerto</button>
            {path(localSpot(26.42,6.6,Math.PI/2),'Ir al tractor')}
            <button onClick={()=>show('horses')}>Caballos</button>
            <button onClick={()=>show('leisure')}>Piscina y acampada</button>
          </div>
          {s.town.design&&petKinds.map(kind=>{
            const city=s.town.design?.objects.find(o=>o.kind===kind);
            const pet=city??f.design.objects.find(o=>o.kind===kind);
            if(!pet)return null;
            return <div className={css.line} key={kind}><span>{pet.name||catalog[kind].name}<small>{city?'En el pueblo':'En la finca'}</small></span>
              <button onClick={()=>command({kind:'pet',pet:kind,toFarm:!!city})}>{city?'Traer con su cama':'Llevar al pueblo'}</button>
            </div>;
          })}
          </>:<>
            <div className={css.line}><span>{f?'Diferencia por mudanza':'Total de la finca'}</span><b>{money(cost)}</b></div>
            {f?<p>Al mudarte conservas la casa de campo, los cultivos y los animales. La finca anterior queda libre. Sin devolución si eliges una más barata.</p>:
              <p>Caballos opcionales a {money(price)} cada uno. Con ambos, el total sería de {money(cost+price*2)}.</p>}
            {!here?path(address(plot,s.seat),'Visitar antes de comprar',true):
              choice('buy',()=>command({kind:'buy',plot}),cost>balance?'Faltan '+money(cost-balance):(f?'Mudarme':'Comprar')+' · '+money(cost),
                plots[plot].name+' · '+money(cost)+' · Te quedarán '+money(balance-cost),cost>balance)}
          </>}
          {!f&&<button onClick={()=>show('horses')}>Probar una montura gratis<ArrowUpRight/></button>}
        </>}
        {tab==='leisure'&&<>
          <div className={css.actions}>
            {(['pool','camp'] as const).map(k=><button key={k} aria-pressed={feature===k} onClick={()=>{stop();selectFeature(k);}}>
              {k==='pool'?'Piscina':'Campamento'}{f?.leisure?.[k]&&<Check/>}
            </button>)}
          </div>
          <p>{feature==='pool'?'Entra en el agua por los escalones de piedra. Para salir, nada hacia la escalera o salta por el borde.':
            'Monta una tienda junto al porche. Puedes encender la hoguera y cocinar para dos con tu cosecha.'}</p>
          {!f?<button className={css.primary} onClick={()=>show('land')}>Elegir finca</button>:
            !installed?<>
              <div className={css.line}><span>{featureName} con mobiliario</span><strong>{money(fee)}</strong></div>
              {!owned?path(address(primary,s.seat),'Ir a mi finca',true):
                choice('build'+feature,()=>command({kind:'extend',feature}),fee>balance?'Faltan '+money(fee):'Construir · '+money(fee),
                  featureName+' · Te quedarán '+money(balance-fee),fee>balance)}
              {owned&&s.here===feature&&path(localSpot(8.5,-2.5),'Dejar libre la zona de obras')}
            </>:!owned||s.here!==feature?path({...address(primary,s.seat),...(feature==='pool'?poolGate(p):campGate(p))},
              feature==='pool'?'Ir a la escalera':'Ir al campamento',true):feature==='pool'?
              <button className={css.primary} onClick={close}>Volver al agua</button>:<>
                <button aria-pressed={f.leisure?.lit} onClick={()=>command({kind:'fire'})}>{f.leisure?.lit?'Apagar':'Encender'} la hoguera</button>
                <h3>Crema de calabaza para dos</h3>
                {ready>s.now?<p>La mesa está servida. Quedan {Math.ceil((ready-s.now)/60000)} min para que se enfríe.</p>:<>
                  <p>Necesitas una zanahoria, un tomate y una calabaza.</p>
                  <button className={css.primary} disabled={!f.leisure?.lit||!f.carrots||!f.produce?.tomato||!f.produce.pumpkin}
                    onClick={()=>command({kind:'cook'})}>Cocinar a la lumbre</button>
                  <button onClick={()=>show('garden')}>Ver el huerto</button>
                </>}
              </>}
          {installed&&<button onClick={()=>show('room')}><Users/>Compartir la finca</button>}
        </>}
        {tab==='garden'&&(!f?<><p>El huerto incluye cuatro bancales, semillas y una hilera lista para recoger nada más llegar.</p>
          <button className={css.primary} onClick={()=>show('land')}>Ver fincas</button></>:<>
          <div className={css.stock}>
            <span>Semillas<b>{f.seeds}</b></span><span>{cropInfo.name}<b>{quantity(f,variety)} / {capacity}</b></span><span>Pienso<b>{f.feed}</b></span>
          </div>
          <div className={css.produce}>{vegetables.map(v=>
            <button key={v} aria-pressed={v===variety} onClick={()=>{sow(v);stop();}}>
              <span><b style={{color:vegetablesInfo[v].color}}>{vegetablesInfo[v].name}</b>
                <small>{vegetablesInfo[v].minutes} min · {vegetablesInfo[v].unit} €/ud.</small></span>
              <strong>{quantity(f,v)}</strong>
            </button>)}</div>
          {workshop&&<div className={css.invoice}>
            <strong>Tractor del huerto</strong>
            <p>Selecciona arriba la semilla. Conduce junto a los bancales y pulsa X o toca «Labor» para arar, sembrar, regar o recoger. Al bajar, el tractor vuelve al almacén.</p>
            <button aria-pressed={harvestMode} onClick={()=>autoHarvest(!harvestMode)}>
              {harvestMode&&<Check/>} Recogida automática {harvestMode?'activa':'apagada'}
            </button>
            {harvestMode&&<small>Al pasar junto a cada bancal se recogerán los productos maduros que quepan en el almacén.</small>}
            <button className={css.primary} onClick={()=>result(rural.tractor(variety,harvestMode))}>Conducir · {cropInfo.plural}</button>
          </div>}
          {s.here==='fruit'&&<div className={css.invoice}>
            <strong>Frutería · Ronda del Valle</strong>
            <div className={css.actions}>{([4,6] as const).map(amount=><button key={amount} className={css.primary} disabled={quantity(f,variety)<amount} onClick={()=>command({kind:'deliver',amount,variety})}>
              Vender {amount} {cropInfo.plural} · +{amount*cropInfo.unit} €
            </button>)}</div>
          </div>}
          {s.here==='hardware'&&f.roof==='none'&&<button className={css.primary} onClick={()=>command({kind:'fittings'})}>Recoger herrajes</button>}
          {s.here==='panels'&&f.roof==='fittings'&&<button className={css.primary} onClick={()=>command({kind:'panels'})}>Recoger cubierta</button>}
          {!(owned&&s.here==='beds')&&path(gardenDoor(primary,s.seat),'Ir a los bancales',true)}
          <div className={css.list}>
            {f.beds.map((b,i)=>{
              const status=planted[i],action=next[status];
              const sec=Math.max(0,Math.ceil((b.watered+growTime(b.variety)-s.now)/1000));
              return <div key={i} className={css.line} data-active={s.here==='beds'&&s.bed===i}>
                <span>{i+1} · {status!=='bare'&&status!=='furrow'&&vegetablesInfo[b.variety??'carrot'].name+' · '}{cropNames[status]}
                  {!action?<small>Faltan {Math.floor(sec/60)} min {sec%60} s</small>:b.last&&status==='bare'?<small>Última cosecha · {b.last}</small>:null}</span>
                {action&&<button disabled={!owned||s.here!=='beds'||status==='furrow'&&!f.seeds} onClick={()=>command({kind:'bed',bed:i,variety,action:action[0] as 'dig'|'seed'|'water'|'harvest'})}>{status==='furrow'?'Sembrar '+cropInfo.plural:action[1]}</button>}
              </div>;
            })}
          </div>
          <p>Elige la variedad y abre un surco. El riego o la lluvia inician el cultivo. La cosecha crece aunque cierres el juego.</p>
          <div className={css.actions}>
            <button aria-pressed={f.irrigation} disabled={!owned} onClick={()=>command({kind:'irrigate'})}>Riego automático {f.irrigation?'activo':'apagado'}</button>
            <button disabled={!owned||balance<20} onClick={()=>command({kind:'seeds'})}>Semillas · 20 €</button>
            <button disabled={!owned||balance<20} onClick={()=>command({kind:'feedBag'})}>4 de pienso · 20 €</button>
          </div>
          {s.here!=='fruit'&&path(fruit,'Vender en la frutería de Montijo')}
          {!workshop&&path(localSpot(26.42,6.6,Math.PI/2),'Recoger tractor en el almacén')}
          <h3>Cubierta para el campo</h3>
          {f.roof==='none'?path(hardware,'Herrajes · Colón, 24'):f.roof==='fittings'?path(panels,'Paneles · Carmen Amigo, 62'):
            f.roof==='panels'?workshop?<div className={css.actions}>
              <button onClick={()=>command({kind:'install',roof:'stables'})}>Cubrir los boxes</button>
              <button onClick={()=>command({kind:'install',roof:'shed'})}>Cubrir el almacén</button>
            </div>:path({...address(primary,s.seat),...store(p),z:p.z+6.9},'Descargar en el almacén'):
            <p>Cubierta instalada en {f.roof==='stables'?'los boxes':'el almacén'}. Escucha el repiqueteo cuando llueva.</p>}
        </>)}
        {tab==='horses'&&<>
          <div className={css.actions}>
            {breeds.map((b,i)=><button key={i} aria-pressed={breed===i} onClick={()=>chooseHorse(i)}>{animal(i)?.name??b.name}</button>)}
          </div>
          <p>{breeds[breed].character}</p>
          {s.here==='orea'&&s.parcel==='carrying'&&<button className={css.primary} onClick={()=>result(rural.parcel(true))}>Entregar manta de Correos · +500 €</button>}
          {s.here==='office'&&s.parcel==='office'&&<button className={css.primary} onClick={()=>result(rural.parcel(false))}>Recoger la manta para Orea</button>}
          {s.here==='orea'?<button className={css.primary} onClick={()=>result(rural.mount(breed,true))}>Probar a {breeds[breed].name} en Orea</button>:
            !h&&path(orea,'Probar gratis en Granja Orea',true)}
          {h&&photo&&!naming?<><div className={css.line}>
            <span>Box {h.stall+1} · {breeds[h.breed].name}<small>{h.trips} paseos · Vínculo {h.bond} %</small></span>
            <button onClick={()=>rename(true)}>Nombre y manta</button>
          </div>
          {photo.rider>=0?<p>De paseo con J{photo.rider+1}</p>:<>
            <div className={css.actions}>
              {s.nearHorse.includes(breed)?<button className={css.primary} onClick={()=>result(rural.mount(breed))}>Montar a {h.name}</button>:
                photo.hitch?path({...address(primary,s.seat),...photo.hitch,x:photo.hitch.x+1.6},'Ir al amarre',true):
                path(boxDoor(primary,s.seat,h.stall),'Ir a la cuadra',true)}
              <button onClick={()=>{if(result(rural.whistle(breed)))close();}}>Silbar</button>
              {photo.hitch&&<button onClick={()=>result(rural.home(breed))}>Volver al box</button>}
            </div>
            <h3>Cuidados</h3>
            <div className={css.actions}>
              {([['brush',h.brushed?'Cepillado':'Cepillar barro',h.brushed],['saddle',h.saddle?'Silla ajustada':'Ajustar silla',h.saddle],
                 ['carrot','Zanahoria · '+f?.carrots,h.fed||!f?.carrots],['feed','Pienso · '+f?.feed,h.fed||!f?.feed]] as const).map(([action,text,done])=>
                <button key={action} disabled={done||!s.nearHorse.includes(breed)} onClick={()=>command({kind:'care',breed,action})}>{text}</button>)}
            </div>
            <p>{h.fed?'Ya ha comido. ':''}Acércate para cepillar y premiar. Al dejar de jugar no pierde salud.</p>
          </>}</>:!f?<><p>Para llevarte el caballo a casa necesitas una finca con un box libre.</p>
            <button onClick={()=>show('land')}>Elegir finca</button></>:<>
            <label className={css.name}>Nombre<input maxLength={18} value={name} onChange={(e)=>{setName(e.target.value);stop();}}/></label>
            <div className={css.line}><span>Manta</span><div className={css.palette}>
              {blankets.map((c,i)=><button key={c} aria-label={colors[i]} aria-pressed={blanket===i} style={{background:c}} onClick={()=>{dye(i);stop();}}>{blanket===i&&<Check/>}</button>)}
            </div></div>
            <div className={css.actions}>{[0,1].map(i=><button key={i} disabled={animal(1-breed)?.stall===i} aria-pressed={stall===i} onClick={()=>{assign(i);stop();}}>Box {i+1}</button>)}</div>
            {!owned&&s.here!=='orea'?path(localSpot(-23.5,-6),'Ir a la cuadra',true):
              h?<button className={css.primary} onClick={()=>{if(command({kind:'horse',name,breed,blanket,stall}))rename(false);}}>Guardar cambios</button>:
              choice('horse',()=>command({kind:'horse',name,breed,blanket,stall}),balance<price?'Faltan '+money(price-balance):'Comprar · '+money(price),
                name.trim()+' · '+colors[blanket]+' · Box '+(stall+1)+' · Te quedarán '+money(balance-price),balance<price||!name.trim())}
          </>}
          <p>W avanza, A y D giran. X cambia de aire, Mayús acelera y espacio frena. V cambia la vista. En móvil usa la palanca y toca el aire. Desmonta en parado.</p>
          <h3>Un paquete para Orea</h3>
          {s.parcel==='delivered'?<p>La manta a rayas está colgada en Orea y en el perchero de tu finca.</p>:
            s.parcel==='carrying'?s.here==='orea'?<p>Puedes dejar la manta en el mostrador.</p>:path(orea,'Llevar la manta a Orea · 500 €'):
            s.here==='office'?<p>Recoge el encargo en el mostrador de Correos.</p>:path(oficinas.correosPuebla,'Recoger en Correos de Puebla · 500 €')}
        </>}
        {tab==='room'&&<>
          {!s.guests.length&&<p>Invita a alguien desde Sala para pasear juntos o compartir el trabajo del huerto.</p>}
          {f&&s.guests.length>0&&<><h3><Users/> Permisos de tu finca</h3>
            <p>Elige quién puede tocar cada montura. Si retiras el permiso durante un paseo, el préstamo termina al desmontar.</p>
            {s.guests.map(g=><div key={g.id} className={css.invoice}><strong>{g.name}</strong>{permissions(g.id,g.seat)}</div>)}
          </>}
          {s.guests.map(g=>{
            const b=g.state;
            if(!b)return null;
            const rights=b.grants[s.seat];
            return <div key={g.id} className={css.invoice}>
              <strong>{plots[b.plot].name} · {g.name}</strong>
              {!g.here?path(address(b.plot,g.seat),'Visitar finca'):<>
                {b.leisure?.pool&&path({...address(b.plot,g.seat),...poolGate(center(b.plot,g.seat))},'Ir a la piscina')}
                {b.leisure?.camp&&path({...address(b.plot,g.seat),...campGate(center(b.plot,g.seat))},'Ir al campamento')}
                {!rights&&<p>El dueño puede darte permiso para ayudar o montar desde aquí.</p>}
                {b.horses.map(v=><div key={v.breed}>
                  <span>{v.name} · Box {v.stall+1}</span><div className={css.actions}>
                    {v.rider>=0?<small>De paseo con J{v.rider+1}</small>:
                      !g.nearHorse.includes(v.breed)?!!(rights&(2|(4<<v.breed)))&&(
                        v.hitch?path({...address(b.plot,g.seat),...v.hitch,x:v.hitch.x+1.6},'Ir al amarre'):
                        path(boxDoor(b.plot,g.seat,v.stall),'Ir al box '+(v.stall+1))):<>
                        {!!(rights&2)&&<><button disabled={v.brushed} onClick={()=>result(rural.help(g.id,'brush',v.breed,b.revision))}>Cepillar</button>
                        <button disabled={v.saddle} onClick={()=>result(rural.help(g.id,'saddle',v.breed,b.revision))}>Ajustar silla</button></>}
                        {!!(rights&(4<<v.breed))&&<button className={css.primary} disabled={s.waiting} onClick={()=>result(rural.help(g.id,'ride',v.breed,b.revision))}>Montar</button>}
                      </>}
                  </div>
                </div>)}
                {!!(rights&1)&&!g.nearBeds&&path(gardenDoor(b.plot,g.seat),'Ir a los bancales')}
                {!!(rights&1)&&g.nearBeds&&b.stages.map((crop,i)=>{
                  const action=next[crop];
                  return <div key={i} className={css.line}><span>{i+1} · {vegetablesInfo[b.varieties?.[i]??'carrot'].name} · {cropNames[crop]}<small>{b.last[i]&&'Última cosecha · '+b.last[i]}</small></span>
                    {action&&<button onClick={()=>result(rural.help(g.id,action[0],i,b.revision))}>{action[1]}</button>}</div>;
                })}
              </>}
            </div>;
          })}
        </>}
        </div>
        {(issue||s.note)&&<output aria-live="polite" data-warning={!!issue}>{issue||s.note}</output>}
      </aside>
    </div>
  </section>;
}
