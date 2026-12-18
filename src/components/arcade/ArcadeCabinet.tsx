'use client';
/* eslint-disable @next/next/no-img-element -- Local game artwork and ephemeral QR codes retain exact textures. */
import { useCallback,useEffect, useRef, useState, type CSSProperties } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { Gamepad2, Grid2X2, RotateCcw, X, Save } from 'lucide-react';
import dynamic from 'next/dynamic';
import Image from 'next/image';
import Link from 'next/link';
import { arcadeFetch, selectArcadeMode, ArcadeHttpError, type ArcadeCredentials, type ArcadeMode, type ArcadeState } from '@/lib/arcade-protocol';
import { useHostPeers } from './useArcadePeers';
import ArcadeBoard from './ArcadeBoard';
import styles from './Arcade.module.css';
import ArcadeSoundToggle from './ArcadeSoundToggle';
import {playArcadeSound} from '@/lib/arcade-audio';
const loadingGame=()=> <p className={styles.message} role="status">Preparando una nueva frecuencia…</p>;
const PlatformGame=dynamic(()=>import('./PlatformGame'),{ssr:false,loading:loadingGame});
const FightGame=dynamic(()=>import('./FightGame'),{ssr:false,loading:loadingGame});
const BlocksGame=dynamic(()=>import('./BlocksGame'),{ssr:false,loading:loadingGame});
const GAMES: { id: ArcadeMode; name: string; type: string; text: string; image: string }[] = [
  { id: 'platform', name: 'Salto Zero', type: '01 / PLATAFORMAS · 1–2 JUGADORES', text: 'Doble salto, impulso y reliquias escondidas. Cuatro mundos para recorrer juntos.', image: 'platform-world' },
  { id: 'fight', name: 'Neon Clash', type: '02 / LUCHA · 1–2 JUGADORES', text: 'Combos, esquivas y defensa perfecta. Reta a un amigo o entrena con la CPU.', image: 'fight-stage' },
  { id: 'blocks', name: 'Isla libre', type: '03 / CREATIVO · 1–2 JUGADORES', text: 'Explora montañas, cuevas y ruinas. Construye en solitario o a pantalla partida.', image: 'blocks-cover' },
  { id: 'space', name: 'Space Wars', type: '04 / COOPERATIVO · 2 JUGADORES', text: 'Dos pilotos, diez misiones. La galaxia necesita una buena estrategia.', image: 'space-world' },
  { id: 'naval', name: 'Mar abierto', type: '05 / ESTRATEGIA · 2 JUGADORES', text: 'Oculta tu flota. Lee al rival. Cada coordenada puede cambiarlo todo.', image: 'naval-world' },
];
// The last cartridge uses the same cyan and amber discs as the live board.
function OrbitCartridge(){
  const columns = ['aab', 'bbaa','bab', 'aaaa','bba','aba','bb'];
  return <div className={styles.orbitCover} aria-hidden>
    <div>{Array.from({ length: 42 }, (_, cell) => {
      const col=cell%7, row=5-Math.floor(cell/7);
      return <i key={cell} data-colour={columns[col][row]} style={{'--row':row} as CSSProperties}/>;
    })}</div>
  </div>;
}

function Controllers({
  state, qrs, links, status, busy, onClose, renew
}:{
  state:ArcadeState; qrs:string[];links:string[];status:string[];busy:boolean;onClose:()=>void;renew:()=>void
}){
  const close=useRef<HTMLButtonElement>(null);
  const [now,setNow]=useState(Date.now);
  const seconds=Math.max(0,Math.ceil((state.inviteExpiresAt-now)/1000));
  const pending=state.players.some(player=>!player.connected);
  const running=seconds>0&&pending;
  const time=`${Math.floor(seconds/60)}:${String(seconds%60).padStart(2,'0')}`;
  useEffect(()=>{
    close.current?.focus({preventScroll:true});
  },[]);
  useEffect(()=>{
    if(!running)return;
    const clock=setInterval(()=>setNow(Date.now()),1000);
    return ()=>clearInterval(clock);
  },[running]);
  return <aside className={styles.room} aria-label="Conectar los dos mandos">
    <div className={styles.roomHead}>
      <h3>Dos mandos. Una pantalla.</h3>
      <button ref={close} className={styles.iconButton} onClick={onClose} aria-label="Ocultar códigos QR"><X size={16}/></button>
    </div>
    {pending && !running ? <div>
      <p>La invitación ha caducado. Abre otra sala y vuelve a conectar los mandos.</p>
      <button type="button" className={styles.button} onClick={renew} disabled={busy}>{busy?'Abriendo…':'Abrir otra sala'}</button>
    </div>:<p>{pending
      ? process.env.NEXT_PUBLIC_LATECH_PREVIEW === '1' ? 'Abre cada mando en otra pestaña de este ordenador. Mantén esta pantalla abierta.' : 'Cada jugador escanea su QR con el móvil. Mantén esta pantalla abierta.'
      : 'Los dos mandos están conectados. Cierra este panel para jugar.'}</p>}
    <div className={styles.qrGrid}>{state.players.map((player,slot)=>
      <div className={styles.qrSeat} key={slot}>
        <b>JUGADOR {slot+1}</b>
        {player.connected ? <><div className={styles.connected} role="status">✓<small>{player.online?'Mando conectado':'Mando en pausa'}</small></div><small>{status[slot]}</small></>: running ? <>
          {qrs[slot] && <img src={qrs[slot]} alt={`Código QR para el jugador ${slot+1}`}/>}
          <small>QR válido · {time}</small>
          <a href={links[slot]} target="_blank" rel="noopener noreferrer">Abrir este mando ↗</a>
        </>:<p>QR caducado</p>}
      </div>
    )}</div>
    <p>Salto Zero, Neon Clash e Isla libre admiten pantalla táctil, mandos o teclado. Space Wars, Mar abierto y Cuatro en órbita requieren dos mandos. La conexión directa depende de tu red.</p>
  </aside>
}

const requiresTwo=(mode:ArcadeMode)=>mode==='naval'||mode==='space'||mode==='orbit';

export default function ArcadeCabinet({ onClose, origin }: { onClose: () => void; origin: CSSProperties }) {
  const [credentials, setCredentials] = useState<ArcadeCredentials | null>(null); const [state, setState] = useState<ArcadeState | null>(null);
  const [mode, setMode] = useState<ArcadeMode>('lobby'); const [room, setRoom] = useState(false); const [qrs, setQrs] = useState<string[]>([]); const [links, setLinks] = useState<string[]>([]);
  const [error, setError] = useState(''); const [busy, setBusy] = useState(false); const closing = useRef(false); const current = useRef(state); const creds = useRef(credentials);
  useEffect(() => { current.current = state; creds.current = credentials; }, [state, credentials]);
  const peers = useHostPeers(credentials, state);
  const content=useRef<HTMLDivElement>(null);
  const qrButton=useRef<HTMLButtonElement>(null);
  const [baseVersion,setBaseVersion]=useState(0);
  const[pauseSignal,setPauseSignal]=useState(0);const previousStatus=useRef(peers.status);const reportedEnd=useRef('');const[attract,setAttract]=useState(false);
  const finishRetry=useRef<ReturnType<typeof setTimeout>|null>(null);const finishAttempts=useRef({key:'',count:0});
  useEffect(()=>()=>{if(finishRetry.current)clearTimeout(finishRetry.current);},[]);
  useEffect(()=>{if(peers.status.some((value,i)=>previousStatus.current[i]==='Señal directa'&&value!=='Señal directa'))setPauseSignal(value=>value+1);previousStatus.current=peers.status;},[peers.status]);
  const finished=useCallback(function report(){const c=creds.current,s=current.current;if(!c||!s||closing.current)return;const key=`${c.id}:${s.version}`;if(reportedEnd.current===key)return;if(finishAttempts.current.key!==key)finishAttempts.current={key,count:0};reportedEnd.current=key;finishAttempts.current.count++;void arcadeFetch({action:'finished',id:c.id,role:'host',version:s.version},c.token).then(result=>{if(!closing.current)setState(old=>old&&old.version>result.version?old:result);}).catch(()=>{reportedEnd.current='';if(!closing.current&&current.current?.version===s.version&&creds.current?.id===c.id&&finishAttempts.current.count<3)finishRetry.current=setTimeout(report,1500);});},[]);
  useEffect(()=>{if(mode!=='lobby'||room)return;let timer:ReturnType<typeof setTimeout>;const reset=()=>{setAttract(false);clearTimeout(timer);timer=setTimeout(()=>setAttract(true),45000);};reset();window.addEventListener('pointerdown',reset);window.addEventListener('keydown',reset);window.addEventListener('pointermove',reset);return()=>{clearTimeout(timer);window.removeEventListener('pointerdown',reset);window.removeEventListener('keydown',reset);window.removeEventListener('pointermove',reset);};},[mode,room]);
  useEffect(() => {
    if (!credentials) return; let stopped = false; let timer: ReturnType<typeof setTimeout>; const abort = new AbortController();const started=Date.now();
    async function poll() {
      if (stopped) return;
      if ((!document.hidden || process.env.NEXT_PUBLIC_LATECH_PREVIEW === '1') && navigator.onLine) try { const result = await arcadeFetch({ action: 'poll', id: credentials!.id, role: 'host' }, credentials!.token, abort.signal);
        if (!stopped && creds.current?.id===credentials!.id) setState(previous => !previous || result.version >= previous.version ? result : previous);
      } catch (cause) { if (!stopped && creds.current?.id===credentials!.id) { setError(cause instanceof Error ? cause.message : 'Señal interrumpida.'); if (cause instanceof ArcadeHttpError && [401, 410].includes(cause.status)) { setCredentials(null);setState(null);setRoom(false);setBaseVersion(0);setMode(prev=>requiresTwo(prev)?'lobby':prev);setQrs([]);setLinks([]);return; } } }
      timer = setTimeout(poll, Date.now()-started<20000?500:1000);
    }
    void poll(); return () => { stopped = true; abort.abort(); clearTimeout(timer); };
  }, [credentials]);
  useEffect(() => () => { const credential = creds.current; if (credential && !closing.current) void fetch('/api/tv-arcade', { method: 'POST', headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${credential.token}` }, body: JSON.stringify({ action: 'close', id: credential.id, role: 'host' }), keepalive: true }).catch(() => {}); }, []);
  // Pairing from a running game should keep its canvas, score and player state.
  // Wait for both the selected mode and the QR images before exposing a new room.
  async function connect(next:ArcadeMode){
    const previous=creds.current;
    let pending:ArcadeCredentials|null=null;
    try{
      const result=await arcadeFetch({action:'create'});
      if(!result.token||!result.invites)throw new Error('No se pudo crear la sala.');
      const credential:ArcadeCredentials={id:result.id,token:result.token,role:'host'};
      pending=credential;
      if(closing.current)return;
      const urls=result.invites.map((invite,slot)=>`${location.origin}/mando/jugar#${result.id}.${slot}.${invite}`);
      const qr=await import('qrcode');
      const [snapshot,codes]=await Promise.all([
        next==='lobby'?result:selectArcadeMode(credential,next,result.version),
        Promise.all(urls.map(url=>qr.toDataURL(url,{width:280,margin:4,errorCorrectionLevel:'M',color:{dark:'#061527',light:'#ffffff'}})))
      ]);
      if(closing.current)return;
      creds.current=credential;
      current.current=snapshot;
      pending=null;
      setBaseVersion(snapshot.version);
      setState(snapshot);
      setMode(next);
      setCredentials(credential);
      setLinks(urls);
      setQrs(codes);
      setRoom(true);
      if(previous)void arcadeFetch({action:'close',id:previous.id,role:'host'},previous.token).catch(()=>{});
    }finally{
      if(pending)void arcadeFetch({action:'close',id:pending.id,role:'host'},pending.token).catch(()=>{});
    }
  }
  async function select(next:ArcadeMode){
    if(busy)return;
    setError('');setAttract(false);playArcadeSound('select');
    if(!requiresTwo(next)&&!credentials){setMode(next);return;}
    setBusy(true);
    try{
      if(!credentials||!current.current)return await connect(next);
      const result=await selectArcadeMode(credentials,next,current.current.version);
      setState(result);current.current=result;setMode(next);
      setRoom(requiresTwo(next)&&result.players.some(player=>!player.connected));
    }catch(cause){setError(cause instanceof Error?cause.message:'No se pudo iniciar la partida.');}
    finally{setBusy(false);}
  }
  function hideRoom(){
    setRoom(false);
    qrButton.current?.focus({preventScroll:true});
  }
  async function openRoom(renew=false){
    if(busy)return;
    if(room&&!renew){hideRoom();return;}
    setError('');
    if(mode!=='lobby'&&!requiresTwo(mode))setPauseSignal(value=>value+1);
    if(credentials&&!renew){setRoom(true);return;}
    setBusy(true);
    try{await connect(mode);}
    catch(cause){setError(cause instanceof Error?cause.message:'No se pudo crear la sala.');}
    finally{setBusy(false);}
  }
  async function close() { closing.current = true; const credential = creds.current; if (credential) void arcadeFetch({ action: 'close', id: credential.id, role: 'host' }, credential.token).catch(() => {}); onClose(); }
  const actualMode = credentials && state ? state.mode : mode;
  const gameKey=`${actualMode}-${(state?.version??0)-baseVersion}`;
  // A launch from the last cartridge must not leave the next game or
  // its demonstration scrolled below the physical screen.
  useEffect(()=>{
    const panel=content.current;
    if(panel)panel.scrollTop=0;
  },[actualMode,attract]);
  return <Dialog.Root open onOpenChange={open => { if (!open) void close(); }}><Dialog.Portal><Dialog.Overlay className={styles.overlay} /><Dialog.Content className={styles.cabinet} style={origin} onEscapeKeyDown={event=>{if(room){event.preventDefault();hideRoom();return;}if(document.pointerLockElement){event.preventDefault();document.exitPointerLock();}}} onCloseAutoFocus={event => { event.preventDefault(); document.querySelector<HTMLAnchorElement>('a[aria-label="Latech, inicio"]')?.focus(); }}>
    <Dialog.Title className="sr-only">Latech Arcade: canal secreto</Dialog.Title><Dialog.Description className="sr-only">Seis juegos, incluido el cartucho de regalo. Usa la pantalla táctil, el teclado o conecta dos mandos mediante QR. Escape cierra los códigos o sale del arcade.</Dialog.Description>
    <header className={styles.topbar}><div className={styles.brand}><i className={styles.led} />LATECH / ARCADE<span className={styles.eyebrow}>CH 99</span></div><div className={styles.controls}>{actualMode !== 'lobby' && <button className={styles.iconButton} onClick={() => void select('lobby')} aria-label="Volver a los juegos"><Grid2X2 size={17} /></button>}{state?.game && <button className={styles.iconButton} disabled={busy} onClick={() => void select(actualMode)} aria-label="Reiniciar partida"><RotateCcw size={16} /></button>}<ArcadeSoundToggle className={styles.soundButton}/><button ref={qrButton} type="button" className={styles.button} aria-expanded={room} disabled={busy} onClick={() => void openRoom()}><Gamepad2 size={14} style={{ display: 'inline', marginRight: 7 }} />{credentials ? 'Mis mandos' : 'Conectar mandos'}</button><Dialog.Close className={styles.iconButton} aria-label="Salir del arcade"><X size={18} /></Dialog.Close></div></header>
    {error && <p className={styles.error} role="alert">{error}</p>}
    <div className={styles.content} ref={content} inert={room}>
      {actualMode==='lobby'?<div className={styles.menu} inert={attract}>
        <span className={styles.eyebrow}>CANAL SECRETO · 99</span><h2>Elige tu juego.</h2><p className={styles.menuIntro}>Juega con la pantalla táctil o el teclado. Para jugar por turnos, conectad dos móviles.</p>
        <div className={styles.games}>{GAMES.map(game=><button className={styles.gameCard} key={game.id} disabled={busy} onClick={()=>void select(game.id)}><Image src={`/arcade/${game.image}.webp`} fill sizes="(max-width: 619px) 90vw, (max-width: 1059px) 45vw, 29vw" alt="" /><span aria-hidden className={styles.cartridgeLabel}>LT−{game.type.slice(0,2)} · {game.id==='space'||game.id==='naval'?'DOS MANDOS':'JUEGO LOCAL'}</span><span className={styles.cardCopy}><small>{game.type}</small><strong>{game.name} ↗</strong><span>{game.text}</span></span></button>)}
          <button type="button" className={styles.gameCard} disabled={busy} onClick={()=>void select('orbit')}>
            <OrbitCartridge/>
            <span className={styles.cartridgeLabel} aria-hidden>BONUS · DOS MANDOS</span>
            <span className={styles.cardCopy}><small>06 / TABLERO · 2 JUGADORES</small><strong>Cuatro en órbita ↗</strong><span>Deja caer tu ficha. Alinea cuatro antes que tu rival.</span></span>
          </button>
        </div>
        <div className={styles.bonus}><Link href="/lab/1998" className={styles.disk} title="Insertar el disquete de 1998"><Save size={18} aria-hidden/> A:\ 1998.EXE ↗</Link></div>
      </div>:actualMode==='platform'?<PlatformGame key={gameKey} remote={peers.inputs} pairedSecond={state?.players[1].connected} pauseSignal={pauseSignal} onFinished={finished} onRestart={credentials?()=>void select('platform'):undefined}/>:actualMode==='fight'?<FightGame key={gameKey} remote={peers.inputs} pairedSecond={state?.players[1].connected} pauseSignal={pauseSignal} onFinished={finished} onRestart={credentials?()=>void select('fight'):undefined}/>:actualMode==='blocks'?<BlocksGame key={gameKey} remote={peers.inputs} pairedSecond={state?.players[1].connected} pauseSignal={pauseSignal}/>:state?.game?<ArcadeBoard game={state.game}/>:<p className={styles.message}>Conecta los mandos para preparar la partida.</p>}
      {attract&&actualMode==='lobby'&&<div className={styles.attract}><div inert><FightGame remote={peers.inputs} demo/></div><button className={styles.attractPrompt} onClick={()=>setAttract(false)}>MODO DEMOSTRACIÓN · TOCA PARA ELEGIR TU JUEGO</button></div>}
    </div>
    {room&&state&&<Controllers key={state.id} state={state} qrs={qrs} links={links} status={peers.status} busy={busy} onClose={hideRoom} renew={()=>void openRoom(true)} />}
  </Dialog.Content></Dialog.Portal></Dialog.Root>;
}
