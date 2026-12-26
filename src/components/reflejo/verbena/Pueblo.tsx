import { useState, useRef, useEffect } from 'react';
import { rincones } from '../pueblo/sitios';
import { mercados } from '../vega/oficinas';
import { getValley } from '../vega/data';
import {
  ArrowLeft,
  Armchair,
  AudioLines,
  ChevronRight,
  Clapperboard,
  DoorOpen,
  Drama,
  Hand,
  House,
  MapPin,
  MicVocal,
  PartyPopper,
  PhoneCall,
  Play,
  UsersRound,
} from 'lucide-react';
import type { Frame, Engine, Place } from '../controls';
import Bromas from '../bromas/Bromas';
import type { PartyAction } from './social';
import css from './pueblo.module.css';
type Props = {
  frame: Frame;
  api: Engine;
  go: () => void;
  back: () => void;
  home: () => void;
  invite: () => void;
};
const tabs = ['La calle', 'Bromas', 'En casa'] as const;
export default function Pueblo({ frame, api, go, back, home, invite }: Props) {
  const p = frame.pueblo;
  const [tab, setTab] = useState<number>(
    p?.invited !== undefined || p?.inside || p?.friends.some(friend=>friend.proposal) ? 2 : frame.bromas?.incoming !== undefined ? 1 : 0,
  );
  const [msg, tell] = useState(''),
    [wait, busy] = useState(false);
  const active = useRef(true);
  useEffect(() => {
    active.current = true;
    return () => {
      active.current = false;
    };
  }, []);
  if (!p) return null;
  const play = async (action: PartyAction, id?: string) => {
    if (wait) return;
    busy(true);
    try {
      const problem = await api.fiesta(action, id);
      tell(problem ?? (action === 'permit' ? 'Permiso actualizado. Puedes retirarlo cuando quieras.' : ''));
    } finally {
      busy(false);
    }
  };
  const travel = async (place: Place) => {
    if (wait) return;
    busy(true);
    try {
      await getValley();
      if (active.current) {
        api.move(place);
        go();
      }
    } catch {
      tell('No se pudo cargar el pueblo. Vuelve a intentarlo.');
    } finally {
      busy(false);
    }
  };
  const stops = [...rincones.slice(-2), ...rincones.slice(0, -2), ...mercados];
  return (
    <section aria-label="Cosas de pueblo" className={css.shade}>
      <div className={css.board}>
        <header>
          <button aria-label="Volver a la pausa" onClick={back}>
            <ArrowLeft />
          </button>
          <div>
            <small>REFLEJO &nbsp; / &nbsp; LA VEGA</small>
            <h2>Cosas de pueblo</h2>
          </div>
          <button onClick={go}>
            <Play />
            Volver al juego
          </button>
        </header>
        <nav>
          {tabs.map((t, i) => (
            <button
              key={i}
              aria-pressed={tab === i}
              onClick={() => {
                setTab(i);
                tell('');
              }}
            >
              {t}
              {(i === 2 && p.invited !== undefined) || (i === 1 && frame.bromas?.incoming !== undefined)
                ? ' •'
                : ''}
            </button>
          ))}
        </nav>
        <div className={css.body} key={tab}>
          {tab === 0 && (
            <>
              <h3>Los cuatro de Latech</h3>
              <div className={css.grid}>
                <button onClick={() => play('chair')}>
                  <Armchair />
                  <span>
                    La silla de Iván<small>Al lado de un coche, súbete al techo.</small>
                  </span>
                </button>
                <button onClick={() => play('call')}>
                  <PhoneCall />
                  <span>
                    La llamada de Luis<small>Escápate de una conversación.</small>
                  </span>
                </button>
                <button onClick={() => play('mask')}>
                  <Drama />
                  <span>
                    El pasamontañas
                    <small>
                      {p.mask ? '¡Cristian está a tu lado!' : 'Busca a Cristian en la plaza de Montijo.'}
                    </small>
                  </span>
                </button>
                <button onClick={() => setTab(2)}>
                  <UsersRound />
                  <span>
                    Reunión de Andrés<small>Convoca a tus amigos en el salón.</small>
                  </span>
                </button>
              </div>
              <h3>Escapadas</h3>
              <p>
                Elige adónde ir. Para hacer de taxi, acércate con un turismo y detente junto al pasajero.
              </p>
              <div className={css.grid}>
                {stops.map((s) => (
                  <button key={s.id} onClick={() => travel(s)}>
                    <MapPin />
                    <span>
                      {s.name}
                      <small>
                        {s.id.startsWith('vega-mercado-') ? 'Regatea junto a un puesto.' : s.zone}
                      </small>
                    </span>
                    <ChevronRight />
                  </button>
                ))}
              </div>
            </>
          )}
          {tab === 1 && (
            <>
              <Bromas
                state={frame.bromas}
                act={(action) => {
                  go();
                  api.broma(action);
                }}
              />
              <p>Apunta a una casa para manchar la fachada. Para una boda, id juntos al ayuntamiento.</p>
              <button onClick={invite}>
                <UsersRound />
                Abrir sala
              </button>
            </>
          )}
          {tab === 2 && (
            <>
              {p.friends.map(peer=>peer.proposal&&<div className={css.friend} key={peer.id}>
                <p>J{peer.seat+1} quiere recolocar en tu casa {peer.proposal}.</p>
                <button disabled={wait} onClick={()=>play('approve',peer.id)}>Aceptar y guardar</button>
                <button disabled={wait} onClick={()=>play('reject',peer.id)}>Rechazar cambios</button>
              </div>)}
              {p.invited !== undefined && (
                <button className={css.invite} onClick={() => play('attend')}>
                  <DoorOpen />
                  Ir al salón de J{p.invited + 1} · Aceptar invitación
                </button>
              )}
              <h3>Del salón al patio</h3>
              <p>
                {!p.home
                  ? 'Primero compra y guarda tu vivienda.'
                  : !p.inside
                    ? 'Ve al patio para recibir al equipo.'
                    : p.party
                      ? 'Los vecinos ya se han enterado. Vigila a la patrulla.'
                      : 'En la fiesta se reúnen los cuatro. Acércate al patio para descubrir el baile.'}
              </p>
              <div className={css.grid}>
                <button onClick={home}>
                  <House />
                  Casa y garaje
                </button>
                {p.home && (
                  <button onClick={() => play('patio')}>
                    <DoorOpen />
                    Ir al patio
                  </button>
                )}
                <button disabled={!p.inside || !p.friends.length} onClick={() => play('meeting')}>
                  <UsersRound />
                  Convocar reunión
                </button>
                <button disabled={!p.inside} onClick={() => play('party')}>
                  <PartyPopper />
                  {p.party ? 'Terminar la fiesta' : 'Fiesta en el patio'}
                </button>
                <button disabled={!p.party || !p.unlocked || !!p.dancing} onClick={() => play('dance')}>
                  <AudioLines />
                  {p.dancing ? '¡Todos bailando!' : 'Baile de Latech'}
                </button>
                <button disabled={!p.sing} onClick={() => play('karaoke')}>
                  <MicVocal />
                  Karaoke · Cantar
                </button>
                <button onClick={invite}>
                  <Hand />
                  Invitar amigos
                </button>
              </div>
              <h3>Decorar en compañía</h3>
              <p>
                Cada permiso dura diez minutos. Tu amigo puede mover y girar tus muebles. Las compras y el
                resto de la casa siguen en tus manos.
              </p>
              <div className={css.grid}>
                {p.friends.map((peer) => (
                  <div className={css.friend} key={peer.id}>
                    <button disabled={!p.home} onClick={() => play('permit', peer.id)}>
                      J{peer.seat + 1} · {peer.allow ? 'Retirar permiso' : 'Dar permiso'}
                    </button>
                    {peer.edit && (
                      <button onClick={() => play('edit', peer.id)}>
                        Decorar casa de J{peer.seat + 1}
                      </button>
                    )}
                  </div>
                ))}
              </div>
              <div className={css.tv}>
                <Clapperboard />
                <div>
                  <b>
                    La Vega al día · {p.news} {p.news === 1 ? 'noticia' : 'noticias'}
                  </b>
                  <p>
                    Enciende la tele y acércate para oír el informativo. Las últimas siete imágenes de la
                    partida se quedan en este dispositivo hasta que salgas.
                  </p>
                </div>
              </div>
            </>
          )}
        </div>
        {msg && <footer role="status">{msg}</footer>}
      </div>
    </section>
  );
}
export function FakeCall() {
  return (
    <aside className={css.call}>
      <PhoneCall />
      Luis · En llamada
    </aside>
  );
}
