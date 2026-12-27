import { useEffect, useRef, useState } from 'react';
import { ArrowRight, ChevronRight, Globe2, Link2, LockKeyhole, Radio, RefreshCw, UserRound, UsersRound } from 'lucide-react';
import { browseRooms } from './network/http';
import { formatCode, inviteFromText, nicknameKey, normalizeNickname, validNickname, type OpenRoom } from './network/invitations';
import type { Choice } from './Salon';
import styles from './Lobby.module.css';
import {ClubLobby} from './network/ClubPanel';
import type {ClubDesign} from './network/club';

export type Admission = (choice: Choice, nickname: string, key?: string, listed?: boolean,club?:ClubDesign) => void;

function Directory({ busy, join }: { busy: boolean; join(key: string): void }) {
  const [rooms, setRooms] = useState<OpenRoom[]>([]);
  const [loading, setLoading] = useState(true);
  const [offline, setOffline] = useState(false);
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    const controller = new AbortController();
    const { signal } = controller;
    let pending = false;
    async function update() {
      if (document.hidden || pending) return;
      pending = true;
      setLoading(true);
      try {
        const list = await browseRooms(signal);
        if (!signal.aborted) { setRooms(list); setOffline(false); }
      } catch {
        if (!signal.aborted) setOffline(true);
      } finally {
        if (!signal.aborted) setLoading(false);
        pending = false;
      }
    }
    void update();
    const timer = window.setInterval(update, 10000);
    document.addEventListener('visibilitychange', update);
    return () => {
      controller.abort();
      window.clearInterval(timer);
      document.removeEventListener('visibilitychange', update);
    };
  }, [refresh]);
  return <section className={styles.directory} aria-label="Partidas públicas">
    <div className={styles.heading}>
      <h3><Radio/>Salas públicas</h3>
      <button aria-label="Actualizar salas" title="Actualizar salas" disabled={loading || busy}
        onClick={() => setRefresh(n => n + 1)}><RefreshCw/></button>
    </div>
    {offline ? <p role="status">No se pudo actualizar la lista. Pulsa actualizar para reintentar.</p> :
      rooms.length === 0 ? <div className={styles.empty} role="status">
        <div className={styles.radar}><UsersRound /></div>
        <strong>{loading ? 'Buscando salas…' : 'No hay salas abiertas'}</strong>
        <p>Si creas una sala pública, otros jugadores podrán unirse desde aquí.</p>
      </div> :
      <div className={styles.list}>
        {rooms.map(room => <button key={room.code} onClick={() => join(room.code)}
          disabled={busy || room.occupied >= 5} aria-label={'Unirme a la sala de ' + room.host + ' · ' + formatCode(room.code)}>
          <span><b dir="auto">{room.host}</b><small>{room.fighting ? 'Guerra' : 'Libre'} · {formatCode(room.code)}</small></span>
          <span><UsersRound/>{room.occupied}/5</span>
          {room.occupied >= 5 ? <em>Llena</em> : <ChevronRight/>}
        </button>)}
      </div>}
  </section>;
}

export function Lobby({ invite, recover, busy, message, enter, solo }: {
  invite: string | null; recover: boolean; busy: boolean; message: string; enter: Admission; solo(): void;
}) {
  const nameInput = useRef<HTMLInputElement>(null);
  const linkInput = useRef<HTMLInputElement>(null);
  const [name, setName] = useState(() => {
    try { return (localStorage.getItem(nicknameKey) ?? '').slice(0, 16); } catch { return ''; }
  });
  const [listed, setListed] = useState(false);
  const [link, setLink] = useState('');
  const [error, setError] = useState('');
  const [pending, setPending] = useState<Choice>();
  function submit(action: Choice, key?: string,club?:ClubDesign) {
    if (busy) return;
    const nickname = normalizeNickname(name);
    if (!validNickname(nickname)) {
      setError('Escribe un apodo de hasta 16 caracteres. Empieza por una letra o un número.');
      nameInput.current?.focus();
      return;
    }
    if (action === 'join' && !key) {
      key = inviteFromText(link, location.origin) ?? undefined;
      if (!key) {
        setError('Pega el enlace de Reflejo o el código de 12 caracteres de una sala pública.');
        linkInput.current?.focus();
        return;
      }
    }
    setError('');
    setPending(action);
    setName(nickname);
    enter(action, nickname, key, club?false:listed,club);
  }

  return <div className={styles.lobby}>
    <div className={styles.identity}>
      <label htmlFor="reflejo-nickname">Tu apodo</label>
      <div className={styles.field}>
        <UserRound/>
        <input ref={nameInput} id="reflejo-nickname" type="text" autoComplete="nickname" autoCorrect="off"
          maxLength={16} spellCheck={false} placeholder="¿Cómo te llamas?" value={name} disabled={busy}
          onChange={event => { setName(event.target.value); setError(''); }}
          onKeyDown={event => {
            if (event.key === 'Enter' && !event.nativeEvent.isComposing) {
              if (invite) submit('join', invite);
              else if (recover) submit('resume');
              else linkInput.current?.focus();
            }
          }}/>
        <small>{name.length}/16</small>
      </div>
      {(error || message) && <p role="alert" className={styles.warning}>{error || message}</p>}
      {(invite || recover) && <button className={styles.primary} disabled={busy}
        onClick={() => invite ? submit('join', invite) : submit('resume')}>
        {busy && pending !== 'create' ? 'Conectando…' : invite ? 'Aceptar invitación' : 'Recuperar mi plaza'}<ArrowRight/>
      </button>}
      <form className={styles.link} onSubmit={event => { event.preventDefault(); submit('join'); }}>
        <label htmlFor="reflejo-link">Unirme con invitación</label>
        <div className={styles.field}>
          <Link2/>
          <input ref={linkInput} id="reflejo-link" type="text" autoCapitalize="none" autoCorrect="off"
            autoComplete="off" spellCheck={false} value={link} maxLength={1024} disabled={busy}
            onChange={e => { setLink(e.target.value); setError(''); }} placeholder="Enlace o código"/>
          <button type="submit" disabled={busy} aria-label="Unirme con enlace o código">Unirme<ArrowRight/></button>
        </div>
      </form>
      <ClubLobby busy={busy} create={club=>submit('create',undefined,club)} join={key=>submit('join',key)}/>
      <div className={styles.creator}>
        <div className={styles.switch} role="group" aria-label="Visibilidad de la nueva sala">
          <button aria-pressed={!listed} disabled={busy} onClick={() => setListed(false)}><LockKeyhole/>Privada</button>
          <button aria-pressed={listed} disabled={busy} onClick={() => setListed(true)}><Globe2/>Pública</button>
        </div>
        <p>{listed ? 'Tu apodo será visible y cualquiera podrá unirse.' : 'Solo se entra con tu enlace o código QR.'}</p>
        <button className={invite || recover ? styles.secondary : styles.primary} disabled={busy} onClick={() => submit('create')}>
          {busy && pending === 'create' ? 'Creando…' : listed ? 'Crear sala pública' : 'Crear sala privada'}<ArrowRight/>
        </button>
      </div>
    </div>
    <Directory busy={busy} join={code => submit('join', code)}/>
    <div className={styles.bottom}>
      <p>Hasta 5 jugadores por sala. En una red local, la conexión directa puede mostrar tu IP a los demás en salas privadas.</p>
      <button disabled={busy} onClick={solo}>Jugar a solas</button>
    </div>
  </div>;
}
