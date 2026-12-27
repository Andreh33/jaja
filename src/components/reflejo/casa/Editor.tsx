import { useEffect, useRef, useState, type PointerEvent } from 'react';
import {
  X,
  Undo2,
  Redo2,
  RotateCcw,
  RotateCw,
  Package,
  Check,
  House,
  Car,
  PaintRoller,
  Sofa,
  BrickWall,
  Power,
  ArrowUpRight,
  MousePointer2,
} from 'lucide-react';
import type { Engine } from '../controls';
import { models } from '../vehicles/custom/catalog';
import {
  initial,
  upstairs,
  catalog,
  plots,
  kinds,
  petName,
  swatches,
  finishes,
  problems,
  cost,
  stock,
  addToPlan,
  placeObject,
  type Kind,
  type Design,
  type Furnishing,
} from './plan';
import { tools, applyBrush, furnishSample, furnishSuite, extendHome, type Tool } from './decorate';
import Preview from './Preview';
import { Drawing } from './Drawing';
import css from './Editor.module.css';

function sameFurniture(before:Design,next:Design){
  // Treat every field except a furniture pose as read-only, including
  // stock, colours, pet names and whether a fixture is switched on.
  if(before.objects.length!==next.objects.length)return false;
  const objects=next.objects.map((o,i)=>{
    const prior=before.objects[i];
    return catalog[prior.kind].layer===3?o:{...o,x:prior.x,z:prior.z,angle:prior.angle};
  });
  return JSON.stringify({...next,objects})===JSON.stringify(before);
}
const accessories=['Cadena','Gafas','Sombrero','Camiseta Latech'];
const money = (n: number) => n.toLocaleString('es-ES', { useGrouping: 'always' }) + ' €';
const groups = [...new Set(kinds.map((k) => catalog[k].group))];
const tabs = ['Muebles', 'Construir', 'Pintura', 'Coches'];
const icons = [Sofa, BrickWall, PaintRoller, Car];
type Stroke = { id: number; draft: Design; item: number; x: number; z: number };
// A room can force a battle while the editor is open. Retain the draft on
// this game instance only, tied to the same owner and unchanged base plan.
const drafts = new WeakMap<object,Map<string,{base:string;plan:Design}>>();
export default function Editor({ api, close, visiting = false, rural }: {
  api: Pick<Engine,'residence'|'furnish'|'goHome'|'serviceCar'|'guestEdit'>;
  close: () => void; visiting?: boolean; rural?:string
}) {
  const [info, refresh] = useState(() => api.residence()),
    before = info.design;
  const [key]=useState(()=>visiting?'visit-'+api.guestEdit?.().id:rural?'country':'town');
  const base=JSON.stringify(before??initial(info.plot));
  const [resumed]=useState(()=>{
    const saved=drafts.get(api)?.get(key);
    return saved?.base===base?saved.plan:undefined;
  });
  const [plan, set] = useState(() => resumed??before??initial(info.plot));
  const [upper, switchFloor] = useState(false);
  const high = !!plan.upper && upper;
  const level = high ? plan.upper! : plan;
  const [past, back] = useState<Design[]>([]),
    [future, forward] = useState<Design[]>([]);
  const [tab, open] = useState(0),
    [tool, brush] = useState<Tool>('wall'),
    [color, paint] = useState(11),
    [group, filter] = useState(groups[0]);
  const [mode, show] = useState(0),
    [selected, select] = useState(-1),
    [kind, pick] = useState<Kind>(),
    [angle, turn] = useState(0);
  const [message, tell] = useState(resumed?'Borrador recuperado':''),
    [sending, send] = useState(false),
    [leaving, leave] = useState(false),
    [busy, wait] = useState(false);
  const stroke = useRef<Stroke | null>(null),
    [ghost, preview] = useState<Design>();
  const price = cost(before, plan),
    dirty = base !== JSON.stringify(plan);
  useEffect(()=>{
    if(!dirty){drafts.get(api)?.delete(key);return;}
    let files=drafts.get(api);
    if(!files){files=new Map();drafts.set(api,files);}
    files.set(key,{base,plan});
  },[api,key,base,plan,dirty]);
  function discard() {
    drafts.get(api)?.delete(key);
    close();
  }
  useEffect(()=>{
    if(!sending)return;
    const interval=window.setInterval(()=>{
      const state=api.guestEdit?.().status;
      if(state==='sending')return;
      send(false);wait(false);
      if(state==='ok'){
        drafts.get(api)?.delete(key);
        close();
      }else tell('El propietario no ha confirmado el cambio. Tu borrador sigue aquí.');
    },350);
    return ()=>window.clearInterval(interval);
  },[api,close,key,sending]);
  const current = plan.objects[selected],
    plot = info.online ? info.plot : plan.plot;
  function clear() {
    pick(undefined);
    select(-1);
    turn(0);
    tell('');
    leave(false);
    stroke.current = null;
    preview(undefined);
  }
  function exit() {
    if (busy) return;
    if (dirty) leave(true);
    else close();
  }
  useEffect(() => {
    function esc(e: KeyboardEvent) {
      if (e.code === 'Escape') {
        e.preventDefault();
        e.stopPropagation();
        if (!busy) {
          if (dirty) leave(!leaving);
          else close();
        }
      }
    }
    window.addEventListener('keydown', esc, true);
    return () => window.removeEventListener('keydown', esc, true);
  }, [busy, close, dirty, leaving]);
  function change(p: Design, issue = '') {
    if(busy)return;
    if(visiting && (!before || !sameFurniture(before, p))) {
      tell('En una visita solo puedes mover y girar los muebles');
      return;
    }
    const error = issue || problems(p);
    if (error) {
      tell(error);
      return;
    }
    if (JSON.stringify(plan) === JSON.stringify(p)) return;
    set(p);
    back([...past.slice(-49), plan]);
    forward([]);
    tell('');
    leave(false);
  }
  function undo(redo = false) {
    const list = redo ? future : past;
    if (!list.length) return;
    clear();
    set(list[list.length - 1]);
    if (!list[list.length - 1].upper) switchFloor(false);
    if (redo) {
      back([...past, plan]);
      forward(future.slice(0, -1));
    } else {
      back(past.slice(0, -1));
      forward([...future, plan]);
    }
  }
  function tweak(values: Partial<Furnishing>) {
    const p = structuredClone(plan);
    Object.assign(p.objects[selected], values);
    change(p);
  }
  function rename(i: number, name: string) {
    if (!petName(name)) {
      tell('Usa letras, espacios o números');
      return;
    }
    const p = structuredClone(plan);
    p.objects[i].name = name;
    change(p);
  }
  function store() {
    const p = structuredClone(plan);
    p.objects.splice(selected, 1);
    if ((p.stock[current.kind] ?? 0) > (before?.stock[current.kind] ?? 0)) {
      const left = (p.stock[current.kind] ?? 1) - 1;
      if (left) p.stock[current.kind] = left;
      else delete p.stock[current.kind];
    }
    clear();
    change(p);
  }
  function rotate(n: number) {
    const a = ((current?.angle ?? angle) + 24 + n) % 24;
    if (current) tweak({ angle: a });
    else turn(a);
  }
  function draw(e: PointerEvent<SVGSVGElement>, start: boolean) {
    if (tab === 3 || (!start && stroke.current?.id !== e.pointerId)) return;
    const matrix = e.currentTarget.getScreenCTM();
    if (!matrix) return;
    const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(matrix.inverse()),
      x = Math.round(pt.x * 20) / 20,
      z = Math.round(pt.y * 20) / 20;
    if (start) {
      if (stroke.current) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      tell('');
      leave(false);
      const node = (e.target as Element).closest('[data-item]');
      const idx = node ? Number(node.getAttribute('data-item')) : -1;
      if (!tab && kind) {
        const p = structuredClone(plan),
          issue = addToPlan(p, placeObject(p, kind, x, z, angle, undefined,high?1:undefined));
        change(p, issue);
        if (!issue) {
          select(p.objects.length - 1);
          pick(undefined);
        }
        return;
      }
      if (!tab && idx < 0 && selected < 0) return;
      const item = tab ? -1 : idx >= 0 ? idx : selected;
      if(visiting&&item>=0&&catalog[plan.objects[item].kind].layer===3){
        tell('Solo el propietario puede cambiar las mascotas');
        return;
      }
      if (!tab) select(item);
      const source = plan.objects[item];
      stroke.current = {
        id: e.pointerId,
        draft: structuredClone(plan),
        item,
        x: !tab && idx >= 0 ? source.x - x : 0,
        z: !tab && idx >= 0 ? source.z - z : 0,
      };
    }
    const drag = stroke.current;
    if (!drag) return;
    const p = drag.draft;
    if (drag.item >= 0)
      Object.assign(p.objects[drag.item], {
        x: Math.round((x + drag.x) * 20) / 20,
        z: Math.round((z + drag.z) * 20) / 20,
      });
    else {
      const issue = applyBrush(p, tool, color, x, z,high);
      tell(issue);
      if (issue) return;
    }
    preview({ ...p });
  }
  function finish() {
    const s = stroke.current;
    stroke.current = null;
    preview(undefined);
    if (s) change(s.draft);
  }
  function save(andExit=false) {
    if(busy)return;
    if(visiting&&(!before||!sameFurniture(before,plan)))return;
    const issue = api.furnish(plan);
    if (issue) {
      leave(false);
      tell(issue);
      return;
    }
    if(visiting){
      leave(false);wait(true);send(true);
      tell('Propuesta enviada. El propietario puede aceptarla en Cosas de pueblo.');
      return;
    }
    drafts.get(api)?.delete(key);
    if(andExit){close();return;}
    refresh(api.residence());
    clear();
    back([]);
    forward([]);
    tell('Casa guardada');
  }
  async function visit() {
    wait(true);
    try {
      const issue = await api.goHome();
      if (issue) tell(issue);
    } finally {
      wait(false);
    }
  }
  function service(...args: Parameters<Engine['serviceCar']>) {
    const msg = api.serviceCar(...args);
    refresh(api.residence());
    tell(msg || 'Garaje actualizado');
  }
  function palette(value: number, fn: (v: number) => void) {
    return (
      <div className={css.colors}>
        {swatches.map((s, i) => (
          <button
            key={i}
            style={{ background: s }}
            title={finishes[i]}
            aria-label={finishes[i]}
            aria-pressed={i === value}
            onClick={() => fn(i)}
          >
            {i === value && <Check />}
          </button>
        ))}
      </div>
    );
  }
  function chooseLevel(toUpper:boolean){
    if(busy)return;
    clear();
    if(toUpper && !plan.upper){
      if(visiting)return;
      const next=extendHome(plan);
      const issue=problems(next);
      if(issue){tell(issue);return}
      change(next);
      if(next.objects.some((o,i)=>o.x!==plan.objects[i].x))tell('Hemos recolocado las herramientas junto a la pared del garaje. Puedes deshacerlo.');
    }
    switchFloor(toUpper);
    if(toUpper && (group==='Garaje'||group==='Mascotas'))filter('Dormitorio');
    if(mode===2)show(1);
    if(tab===3)open(0);
  }
  return (
    <div className={css.editor} role="dialog" aria-modal="true" aria-label="Casa y garaje">
      <header>
        <House />
        <div>
          <b>{visiting?'Casa de un amigo':rural?'Casa de campo':'Casa y garaje'}</b>
          <small>{plan.upper?'160 m² · Patio · Terraza':'80 m² · Patio'} · Dos plazas</small>
        </div>
        <div className={css.place}>
          {rural ? <b>{rural}</b> : visiting||info.online ? (
            <b>En sala · Parcela {plot + 1}</b>
          ) : (
            <select
              aria-label="Parcela"
              value={plot}
              onChange={(e) => change({ ...plan, plot: Number(e.target.value) })}
            >
              {plots.map(([town, road], i) => (
                <option key={i} value={i}>
                  {town} · {road}
                </option>
              ))}
            </select>
          )}
        </div>
        {!visiting&&<span>
          {money(info.credit)}
          <small>Saldo disponible</small>
        </span>}
        <button aria-label="Cerrar" onClick={exit}>
          <X />
        </button>
      </header>
      <main inert={sending}>
        <section>
          <div className={css.bar}>
            <button title="Deshacer" disabled={!past.length} onClick={() => undo()}>
              <Undo2 />
            </button>
            <button title="Rehacer" disabled={!future.length} onClick={() => undo(true)}>
              <Redo2 />
            </button>
            {(plan.upper||!visiting) && <div role="group" className={css.levels} aria-label="Planta que estás editando">
              <button aria-pressed={!high} onClick={()=>chooseLevel(false)}>Baja</button>
              <button aria-pressed={high} onClick={()=>chooseLevel(true)}
                title={plan.upper?'Planta alta y terraza':'Añadir planta alta sin coste'}>{plan.upper?'Alta':'+ Alta'}</button>
            </div>}
            {['Plano', '3D interior', 'Exterior'].map((m, i) => (
              <button
                key={m}
                aria-pressed={mode === i}
                onClick={() => {
                  show(i);
                  tell('');
                }}
              >
                {m}
              </button>
            ))}
          </div>
          <div className={css.scene}>
            {mode ? (
              <Preview plan={plan} cut={mode === 1} high={high} />
            ) : (
              <Drawing
                plan={ghost ?? plan}
                high={high}
                selected={selected}
                draw={draw}
                end={finish}
                cancel={() => {
                  stroke.current = null;
                  preview(undefined);
                }}
              />
            )}
          </div>
          <div role="status" className={css.note} data-warning={!!message}>
            {message ||
              (mode
                ? 'Arrastra para girar · Pellizca o usa la rueda para acercarte'
                : tab === 3
                  ? 'Aparca junto a tu casa o llama a la grúa'
                  : tab
                    ? tool === 'tile'
                      ? 'Desliza sobre las baldosas'
                      : tool === 'ceiling'
                        ? 'Elige el acabado del techo'
                        : 'Desliza por el borde de las casillas'
                    : kind
                      ? 'Toca el plano para colocar · ' + catalog[kind].name
                      : current
                        ? 'Arrastra o toca para mover · ' + catalog[current.kind].name
                        : high?'Planta alta · Sal a la terraza por los dos pasos de la derecha'
                        : plan.upper?'Cada cuadro mide 1 m² · Sube por el fondo del garaje':'Cada cuadro mide 1 m² · Añade la planta alta sin coste')}
          </div>
        </section>
        <div className={css.side}>
          <nav>
            {(visiting?tabs.slice(0,1):tabs).map((name, i) => {
              const Icon = icons[i];
              return (
                <button
                  key={i}
                  aria-pressed={tab === i}
                  onClick={() => {
                    clear();
                    open(i);
                    if(i===3)switchFloor(false);
                    brush(i === 2 ? 'tile' : 'wall');
                    show(0);
                  }}
                >
                  <Icon />
                  {name}
                </button>
              );
            })}
          </nav>
          <div className={css.scroller}>
            {tab === 0 && (
              <>
                {(current || kind) && (
                  <div className={css.selected}>
                    <div className={css.row}>
                      <b>{catalog[current?.kind ?? kind!].name}</b>
                      <button title="Soltar" onClick={clear}>
                        <MousePointer2 />
                      </button>
                    </div>
                    <div className={css.row}>
                      <button title="Girar a la izquierda" onClick={() => rotate(1)}>
                        <RotateCcw />
                      </button>
                      {(current?.angle ?? angle) * 15}°
                      <button title="Girar a la derecha" onClick={() => rotate(-1)}>
                        <RotateCw />
                      </button>
                      {current && !visiting && (
                        <button title="Guardar en almacén" onClick={store}>
                          <Package />
                        </button>
                      )}
                      {current && !visiting &&
                        (current.kind === 'tv' ||
                          current.kind === 'desk' ||
                          catalog[current.kind].group === 'Luces') && (
                          <button
                            title={current.off ? 'Encender' : 'Apagar'}
                            aria-pressed={!current.off}
                            onClick={() => tweak({ off: !current.off })}
                          >
                            <Power />
                          </button>
                        )}
                    </div>
                    {current && !visiting && catalog[current.kind].layer === 3 && (
                      <>
                      <label>
                        Nombre de tu mascota
                        <input
                          maxLength={18}
                          placeholder={catalog[current.kind].name}
                          value={current.name ?? ''}
                          onChange={(e) => rename(selected, e.target.value)}
                        />
                      </label>
                      <div className={css.wardrobe} role="group" aria-label="Accesorios de mascota">
                        {accessories.map((name,i)=>{
                          const mask=1<<i,gear=current.gear??0,on=!!(gear&mask);
                          return <button key={name} type="button" aria-pressed={on}
                            onClick={()=>tweak({gear:gear^mask})}>{on&&<Check size={14}/>}{name}</button>;
                        })}
                      </div>
                      <small>{current.kind==='dog'?'Acarícialo tres veces para salir a pasear. Busca un control de tráfico.':
                        current.kind==='cat'?'Coloca una mesa cerca. Dale una caricia y mira sus patas.':'Acaríciala dos veces para pilotar su coche de radio control.'}</small>
                      </>
                    )}
                    {current && !visiting && palette(current.color, (color) => tweak({ color }))}
                  </div>
                )}
                {visiting?<><p>Arrastra los muebles en el plano. Puedes girarlos y deshacer los cambios.</p>
                  {plan.objects.map((item,i)=>catalog[item.kind].layer===3||!!item.floor!==high?null:
                    <button key={i} className={css.item} aria-pressed={selected===i}
                      onClick={()=>{select(i);show(0)}}>{catalog[item.kind].name}<small>Posición {item.x} · {item.z}</small></button>)}</>:<>
                {(!plan.objects.length || (high && !plan.objects.some(o=>o.floor))) && (
                  <button
                    className={css.sample}
                    onClick={() => {
                      const p = structuredClone(plan);
                      clear();
                      const issue = plan.objects.length ? furnishSuite(p) : furnishSample(p);
                      change(p, issue);
                      if (!issue) show(1);
                    }}
                  >
                    {plan.objects.length?'Amueblar la planta alta':'Probar casa amueblada'} <ArrowUpRight />
                  </button>
                )}
                <select
                  aria-label="Estancia"
                  value={group}
                  onChange={(e) => {
                    clear();
                    filter(e.target.value);
                  }}
                >
                  {[...groups, 'Almacén'].filter(s=>!high||!(s==='Garaje'||s==='Mascotas')).map((s) => (
                    <option key={s}>{s}</option>
                  ))}
                </select>
                {group === 'Mascotas' &&
                  !current &&
                  plan.objects.map((o, i) =>
                    catalog[o.kind].layer === 3 ? (
                      <label key={i}>
                        {catalog[o.kind].name}
                        <input
                          aria-label={'Nombre · ' + catalog[o.kind].name}
                          maxLength={18}
                          value={o.name ?? ''}
                          placeholder="Ponle nombre"
                          onChange={(e) => rename(i, e.target.value)}
                        />
                      </label>
                    ) : null,
                  )}
                {group === 'Almacén' && !kinds.some((k) => (!high||upstairs(k)) && stock(plan, k) > 0) && (
                  <p>Aquí se guardan las piezas compradas que retires del plano.</p>
                )}
                {kinds
                  .filter((k) => (!high||upstairs(k)) && (group === 'Almacén' ? stock(plan, k) > 0 : catalog[k].group === group))
                  .map((k) => {
                    const a = catalog[k],
                      owned = stock(plan, k),
                      pet = a.layer === 3 ? plan.objects.findIndex((o) => o.kind === k) : -1;
                    return (
                      <button
                        key={k}
                        className={css.item}
                        aria-pressed={kind === k}
                        onClick={() => {
                          clear();
                          show(0);
                          if (pet >= 0) select(pet);
                          else pick(k);
                        }}
                      >
                        <span>
                          {a.name}
                          <small>
                            {a.w} × {a.d} m
                          </small>
                        </span>
                        <b>{pet >= 0 ? 'Elegir' : owned ? 'En casa × ' + owned : money(a.price)}</b>
                      </button>
                    );
                  })}
                </>}
              </>
            )}
            {(tab === 1 || tab === 2) && (
              <>
                {tab===1&&!visiting&&<div className={css.row}>
                  <button disabled={busy||Object.keys(level.walls).length===0}
                    onClick={()=>{
                      clear();
                      change(high?{...plan,upper:{...level,walls:{}}}:{...plan,walls:{}});
                    }}>Quitar muros de esta planta</button>
                </div>}
                <div className={css.tools}>
                  {(Object.keys(tools) as Tool[])
                    .filter((_, i) => (tab === 1 ? i < 6 : i >= 6))
                    .map((t) => (
                      <button
                        key={t}
                        aria-pressed={tool === t}
                        onClick={() => {
                          brush(t);
                          show(0);
                          tell('');
                        }}
                      >
                        {tools[t]}
                      </button>
                    ))}
                </div>
                {tool !== 'remove' && (
                  <>
                    <b>{finishes[tool === 'ceiling' ? level.ceiling : color]}</b>
                    {palette(tool === 'ceiling' ? level.ceiling : color, (c) => {
                      paint(c);
                      if (tool === 'ceiling') change(high ? { ...plan,upper:{...level,ceiling:c} } : { ...plan, ceiling: c });
                    })}
                  </>
                )}
                <p>{high?'Edita los tabiques de la planta alta o cambia el pavimento de la terraza.':'Obra y acabados incluidos. Mantén libres los accesos y la escalera.'}</p>
              </>
            )}
            {tab === 3 && (
              <>
                {!info.cars.length && (
                  <p>Compra o personaliza un coche en Autos RS para registrarlo aquí.</p>
                )}
                {info.cars.map((c) => (
                  <article key={c.id}>
                    <b>
                      {models[c.model]} {c.depot ? '· Depósito' : ''}
                    </b>
                    <form
                      onSubmit={(e) => {
                        e.preventDefault();
                        service(
                          c.id,
                          'plate',
                          String(new FormData(e.currentTarget).get('placa')).trim().toUpperCase(),
                        );
                      }}
                    >
                      <input
                        aria-label="Matrícula"
                        name="placa"
                        placeholder="Matrícula"
                        maxLength={8}
                        required
                        defaultValue={c.plate}
                      />
                      <button>Aplicar</button>
                    </form>
                    <div className={css.tools}>
                      <button onClick={() => service(c.id, 'lock')}>
                        {c.locked ? 'Desbloquear' : 'Cerrar coche'}
                      </button>
                      <button onClick={() => service(c.id, 'wash')}>Lavar</button>
                      {!info.online &&
                        [0, 1].map((n) => (
                          <button key={n} onClick={() => service(c.id, 'deliver', undefined, n)}>
                            Aparcar · {n + 1}
                          </button>
                        ))}
                    </div>
                    {!info.online && (
                      <button onClick={() => service(c.id, 'deliver')}>Traer a la calle</button>
                    )}
                  </article>
                ))}
                <p>
                  {info.online
                    ? 'Gestiona el coche al volante y aparca conduciendo en tu parcela.'
                    : 'Para aparcar con la grúa tienes que estar cerca de casa.'}
                </p>
              </>
            )}
          </div>
          <footer>
            {leaving ? (
              <>
                  <b>Hay cambios pendientes</b>
                <div className={css.row}>
                  <button onClick={() => leave(false)}>Seguir editando</button>
                  <button onClick={discard}>Descartar</button>
                </div>
                <button className={css.buy} disabled={busy||price>info.credit} onClick={()=>save(true)}>
                  {visiting?'Enviar al dueño':price?'Pagar '+money(price)+' y salir':'Guardar y salir'}
                </button>
              </>
            ) : (
              <>
                {visiting?<button className={css.buy} disabled={busy} onClick={dirty?()=>save():exit}>
                  {sending?'Esperando al dueño…':dirty?'Enviar al dueño':'Terminar visita'} <Check />
                </button>:<>
                <div className={css.row}>
                  <small>{before ? 'Cambios' : 'Casa 12.500 € + extras'}</small>
                  <b>{money(price)}</b>
                </div>
                {before && !dirty ? (
                  <button className={css.buy} disabled={busy} onClick={visit}>
                    {busy ? 'Cargando…' : 'Ir a casa'}
                    <ArrowUpRight />
                  </button>
                ) : (
                  <button className={css.buy} disabled={price > info.credit} onClick={()=>save()}>
                    {price > info.credit
                      ? 'Faltan ' + money(price - info.credit)
                      : price
                        ? 'Comprar y guardar'
                        : 'Guardar cambios'}
                    <Check />
                  </button>
                )}
                </>}
              </>
            )}
          </footer>
        </div>
      </main>
    </div>
  );
}
