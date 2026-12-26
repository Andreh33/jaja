import { Guide, type Target } from './vega/Guide';
import { addresses, getValley, valleyReady, type Valley } from './vega/data';
import { area, areas, districts, label, type Scope } from './vega/atlas';
import { terrainReady } from './vega/altimetry';
import { panorama } from './vega/street-view';
import { measure, type Directions } from './vega/map-route';
import styles from './vega/Guide.module.css';
import { armories, armoryName } from './war/lockers';
import { useState, useRef, useMemo, useEffect } from 'react';
import { Store, Search, ArrowUpRight, ArrowLeft, ChevronRight, MapPin, X, Landmark, Navigation } from 'lucide-react';
import type { Place, Frame } from './controls';
import { Logo } from './Boutique';
import { shops } from '../district/street';
import css from './Experience.module.css';

const number = (n: number) => String(n + 1).padStart(2, '0');

const gap = (p: Place, f: Frame) => Math.round(Math.hypot(p.x - f.pose.x, p.z - f.pose.z));

const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim();
const searchTerms = new Map(
  shops.map((s) => [s.id, fold([s.location, s.hint, s.domain, s.sector, s.action, s.sign].join(' '))]),
);

const scaleLabel = (d: number) =>
  d < 1000 ? Math.round(d) + ' m' : (d / 1000).toFixed(1).replace('.', ',') + ' km';

type Props = { places: Place[]; frame: Frame; go(p: Place): void; back(): void; shop(id: string): void;
  waypoint?: Place; route?: Directions; mark(p?: Place): void };

const districtName = (p: Place) =>
  area(p) === 'district' ? 'Distrito · ' + p.zone : p.id === 'vega-aqui' ? p.zone : districts[area(p)];
const depot = (p: Place) => (area(p) === 'district' ? armoryName(p.project) : '');

export default function Atlas({ places: district, frame, go, back, shop, waypoint, route, mark }: Props) {
  const [data, setData] = useState<Valley | undefined>(valleyReady);
  const [failed, fail] = useState(false);
  const [count, retry] = useState(0);
  useEffect(() => {
    if (data) return;
    let active = true;
    getValley()
      .then((value) => {
        if (active) setData(value);
      })
      .catch(() => {
        if (active) fail(true);
      });
    return () => {
      active = false;
    };
  }, [data, count]);

  const home = district.find((p) => p.id === 'estudio') ?? district[0];
  const [target, setTarget] = useState<Target>(() => ({ kind: 'all', point: waypoint??frame.place }));
  const [scope, setScope] = useState<Scope>('all');
  const [region, setRegion] = useState('');
  const [query, search] = useState('');
  const [limit, extend] = useState(50);
  const pane = useRef<HTMLElement>(null);
  const chosen = target.point;
  const pin = chosen.id==='vega-pin'||chosen.id==='map-pin'||chosen.zone==='Mis coches';
  const marked = waypoint?.id===chosen.id&&waypoint.x===chosen.x&&waypoint.z===chosen.z;
  const needle = fold(query);
  const war = !!frame.war;
  const storesOnly = region === '@';
  const onDistrict = area(chosen) === 'district';
  const distance = gap(chosen, frame);
  const venue = onDistrict && shops.find((o) => o.id === chosen.project);
  const terrain=onDistrict?undefined:terrainReady();
  const elevation=terrain?.elevation(chosen.x,chosen.z);
  const grade=terrain?.slope(chosen.x,chosen.z).percent;
  const street = onDistrict ? undefined : panorama(chosen);
  const zones = useMemo(() => Array.from(new Set(district.map((p) => p.zone))), [district]);
  const valley = useMemo(
    () =>
      data
        ? addresses(data).map((p) =>
            p.name === 'Plaza de España (Barbaño)'
              ? { ...p, yaw: 2.49, hint: 'Paseo central y jardines de la plaza' }
              : p,
          )
        : [],
    [data],
  );
  const centres = useMemo(
    () =>
      [
        home,
        valley[0],
        valley[1],
        valley.find((p) => area(p) === 'barbano' && label(p) === 'Plaza de España'),
      ].filter((p): p is Place => !!p),
    [home, valley],
  );
  const all = useMemo(() => [...district, ...valley, ...(frame.homes??[]), ...(frame.myCars??[])], [district, valley, frame.homes, frame.myCars]);
  const byRelevance = useMemo(() => {
    const rank = (p: Place) =>
      p.id.startsWith('vega-villa-')||/^vega-finca-\d/.test(p.id) ? -2 : p.zone==='Mis coches' ? -1 : centres.includes(p) ? 0 : p.project ? 1 : p.id.startsWith('vega-calle-') ? 3 : 2;
    return all.slice().sort((a, b) => rank(a) - rank(b) || label(a).localeCompare(label(b), 'es'));
  }, [all, centres]);
  const available = (p: Place) =>
    p.project && depot(p) && !((frame.war?.owned ?? 1) & (1 << armories[p.project]));
  const list = useMemo(() => {
    const source = scope === 'district' ? [...district,...(frame.homes??[]),...(frame.myCars??[])] : byRelevance;
    return source.filter((p) => {
      if (scope !== 'all' && area(p) !== scope) return false;
      if (region === '#' ? !depot(p) : region === '@' ? !p.project : region && p.zone !== region)
        return false;
      if (!needle) return true;
      return fold(
        [
          p.name,
          districtName(p),
          p.hint,
          war ? depot(p) : '',
          p.project ? searchTerms.get(p.project) : '',
        ].join(' '),
      ).includes(needle);
    });
  }, [byRelevance, district, scope, region, needle, war, frame.myCars, frame.homes]);
  const reset = () => {
    search('');
    setRegion('');
    extend(50);
    pane.current?.scrollTo({ top: 0 });
  };
  function focus(p: Place) {
    reset();
    setScope(area(p));
    setTarget({ kind: 'area', point: p });
  }
  function allTowns() {
    reset();
    setScope('all');
    setTarget({ kind: 'all', point: chosen });
  }
  function pick(p: Place) {
    pane.current?.scrollTo({ top: 0 });
    if (!list.includes(p)&&p.id!=='map-pin'&&p.id!=='vega-pin') {
      reset();
      setScope(area(p));
    }
    setTarget({ kind: 'place', point: p });
  }
  function filter(key: string) {
    reset();
    if (!key) return;
    if(key==='Mis coches'&&frame.myCars?.length){
      setScope('all');setRegion(key);setTarget({kind:'place',point:frame.myCars[0]});return;
    }
    const matches = (p: Place) => (key === '#' ? !!depot(p) : key === '@' ? !!p.project : p.zone === key);
    const candidates = (scope === 'district' ? district : byRelevance).filter(
      (p) => (scope === 'all' || scope === area(p)) && matches(p),
    );
    const next =
      candidates.find((p) => p.id === chosen.id) ??
      candidates.find((p) => area(p) === area(chosen)) ??
      candidates[0] ??
      byRelevance.find(matches);
    if (!next) return;
    if (scope !== 'all' && area(next) !== scope) setScope('all');
    setRegion(key);
    setTarget({ kind: 'place', point: next });
  }
  function here() {
    reset();
    setScope(
      frame.place.id === 'vega-aqui' && ['Vegas Bajas', 'Distrito Latech'].includes(frame.place.zone)
        ? 'all'
        : area(frame.place),
    );
    setTarget({ kind: 'place', point: frame.place });
  }
  const kit = war ? depot(chosen) : '';
  const hint = kit
    ? kit + (available(chosen) ? ' · Avanza hasta el aro dorado de la entrada.' : ' · En tu equipo')
    : venue
      ? venue.location + ' · ' + venue.sector
      : chosen.id === 'imprenta'
        ? 'Estampa un plano que muestre las piezas ausentes.'
        : chosen.id === 'arcilla'
          ? 'Junto al horno, nueve campanas. Acércate a cada una para tocarla.'
          : chosen.id === 'cine'
            ? 'Rompe algo en la ciudad y proyecta aquí tu última toma.'
            : chosen.hint;
  return (
    <section className={css.atlas} aria-label="Mapa del Distrito y las Vegas Bajas">
      <header>
        <h2 className={styles.title}>Mapa</h2>
        <nav className={styles.switch} aria-label="Centrar el mapa">
          <button aria-pressed={scope === 'all'} onClick={allTowns}>
            Vista general
          </button>
          {areas.map((a, i) => (
            <button
              key={a}
              aria-label={districts[a]}
              aria-pressed={scope === a}
              disabled={!centres[i]}
              onClick={() => focus(centres[i])}
            >
              {a === 'puebla' ? (
                <>
                  Puebla<span> de la Calzada</span>
                </>
              ) : (
                districts[a]
              )}
            </button>
          ))}
        </nav>
        <button className={css.close} onClick={back} aria-label="Cerrar mapa">
          <X />
        </button>
      </header>
      <div className={css.atlasBody}>
        <Guide
          data={data}
          places={all}
          district={district}
          centres={centres}
          target={target}
          route={route}
          frame={frame}
          pick={pick}
          focus={focus}
          here={here}
          storesOnly={storesOnly}
          filter={() => filter(storesOnly ? '' : '@')}
        />
        <aside ref={pane} className={styles.index}>
          {!data &&
            (failed ? (
              <button
                onClick={() => {
                  fail(false);
                  retry((n) => n + 1);
                }}
              >
                Reintentar la carga del mapa
              </button>
            ) : (
              <p role="status">Cargando el callejero…</p>
            ))}
          <div className={styles.head}>
            <small>
              {pin ? chosen.zone : districtName(chosen)} · {marked&&route ? (route.direct?'Rumbo · ':'Ruta · ')+measure(route.distance) : distance < 2 ? 'Aquí' : scaleLabel(distance)}
            </small>
            <div className={css.venueTitle}>
              {chosen.project && <Logo id={chosen.project} />}
              <h3>{label(chosen)}</h3>
            </div>
            <p>{hint}{elevation!==undefined&&grade!==undefined&&Number.isFinite(elevation+grade)?' · '+elevation.toFixed(1).replace('.',',')+' m s. n. m. · '+grade.toFixed(1).replace('.',',')+' % de pendiente':''}</p>
            {street && (
              <a
                href={street}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.panorama}
                title="Google elige la panorámica disponible para este punto"
              >
                <MapPin size={14} />
                Ver calle en Google Street View ↗
              </a>
            )}
            <div className={css.selection}>
              <button className={styles.routeButton} aria-pressed={marked} onClick={() => mark(marked?undefined:chosen)}>
                {marked?<X size={15}/>:<Navigation size={15}/>} {marked?'Quitar ruta':'Marcar ruta'}
              </button>
              {!pin&&<button className={css.gold} onClick={() => go(chosen)}>
                Ir aquí <ChevronRight />
              </button>}
              {pin ? null : onDistrict ? (
                <>
                  {chosen.project && !war && (
                    <button className={css.visitNow} onClick={() => shop(chosen.project!)}>
                      <Store />
                      Entrar
                    </button>
                  )}
                  {venue && (
                    <a
                      href={venue.url}
                      title={venue.domain}
                      aria-label={'Visitar ' + venue.domain}
                      target="_blank"
                      rel="noopener noreferrer"
                    >
                      <ArrowUpRight />
                    </a>
                  )}
                </>
              ) : (
                <button onClick={() => go(home)}>
                  <ArrowLeft size={15} />
                  Volver al distrito
                </button>
              )}
            </div>
          </div>
          <label className={css.addressSearch}>
            <Search size={16} />
            <input
              type="search"
              value={query}
              aria-label={scope === 'district' ? 'Buscar en el distrito' : 'Buscar en el callejero'}
              placeholder={
                storesOnly
                  ? 'Buscar tienda o dirección'
                  : scope === 'district'
                    ? 'Negocio, producto o lugar'
                    : 'Calle, plaza o local'
              }
              onChange={(e) => {
                search(e.target.value);
                extend(50);
                if (e.target.value && region !== '@') setRegion('');
              }}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && list[0]) {
                  pick(list[0]);
                  e.currentTarget.blur();
                }
              }}
            />
          </label>
          {(scope === 'district' || war || !!frame.myCars?.length) && (
            <nav className={css.zones} aria-label="Filtrar por barrio">
              {['', ...(frame.myCars?.length?['Mis coches']:[]), ...(war ? ['#'] : []), ...(scope === 'district' ? ['@', ...zones] : [])].map((s) => (
                <button key={s} onClick={() => filter(s)} aria-pressed={region === s}>
                  {s === '#' ? 'Armas' : s === '@' ? 'Negocios' : s || 'Todo'}
                </button>
              ))}
            </nav>
          )}
          <div className={styles.results} key={[scope, needle, region].join('-')}>
            {!list.length && (
              <p>
                No hay resultados{scope !== 'all' ? ' en ' + districts[scope] : ''}.{' '}
                <button
                  onClick={() => {
                    if (scope === 'all' && !region) search('');
                    setScope('all');
                    setRegion('');
                  }}
                >
                  {scope === 'all' && !region ? 'Quitar búsqueda' : 'Buscar en todo el mapa'}
                </button>
              </p>
            )}
            {list.slice(0, limit).map((p) => {
              const index = district.indexOf(p);
              const title = scope === 'district' ? p.name : label(p);
              const arm = war ? depot(p) : '';
              return (
                <button
                  key={p.id}
                  data-brand={!!p.project}
                  aria-pressed={p.id === chosen.id}
                  onClick={() => pick(p)}
                >
                  {p.project ? (
                    <Logo id={p.project} />
                  ) : index >= 0 ? (
                    <span>{number(index)}</span>
                  ) : p.id.startsWith('vega-calle') ? (
                    <MapPin size={15} />
                  ) : (
                    <Landmark size={16} />
                  )}
                  <span>
                    {title}
                    {arm ? ' · ' + arm + (available(p) ? '' : ' ✓') : ''}
                    {scope === 'all' && <small>{districtName(p)}</small>}
                  </span>
                  {index >= 0 ? <small>{scaleLabel(gap(p, frame))}</small> : <ChevronRight size={16} />}
                </button>
              );
            })}
            {list.length > limit && (
              <button className={styles.more} onClick={() => extend(limit + 80)}>
                Mostrar más lugares
              </button>
            )}
          </div>
        </aside>
      </div>
    </section>
  );
}
