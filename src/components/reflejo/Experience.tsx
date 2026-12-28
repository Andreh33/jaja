'use client';
import {lazy,Suspense} from 'react';
import Pueblo,{FakeCall} from './verbena/Pueblo';
import {AvisoBroma} from './bromas/Bromas';
import {Newspaper,PartyPopper,House, FerrisWheel} from 'lucide-react';
import {feriaPlace} from './fiesta/site';
const BuildHouse=lazy(()=>import('./casa/Editor'));
const Revista=lazy(()=>import('./barrio/Revista'));
const FarmPanel=lazy(()=>import('./farm/Panel'));
import {DriveHud} from './vehicles/DriveHud';
import NightPanel from './vehicles/NightPanel';
import {BriefcaseBusiness} from 'lucide-react';
import {JobsPanel,JobHint} from './jobs/JobsPanel';
import InventoryPanel from './InventoryPanel';
import {huntPlaces} from './hunt/reserves';
import {Backpack,Fish,Rabbit,GraduationCap,Flag,Mic,AudioLines,Upload,Subtitles} from 'lucide-react';
import Garage from './vehicles/custom/Garage';
import Flight from './Flight';
import {openingMs,openingProgress,prepareModules} from './preload';
import {appleHandheld,lightEntry,recoverStartup,accessLog,accessPhases,problemCopy,routeKind,visibleTime,loadingWatch,type AccessPhase,type AccessProblem} from './access';
import {edition} from './vega/edition';
import {groupMarkers} from './rendezvous';
import Title from './Title';
import art from './Title.module.css';
import {usePresence} from './presence';
import {readBookmark} from './checkpoint';
import type {CarEdit} from './controls';
import {Wrench,Save,FolderOpen,SlidersHorizontal} from 'lucide-react';
import {defaultFov,readFieldOfView,saveFieldOfView} from './lens';
import GraphicsPanel from './GraphicsPanel';
import {launchGraphics,type GraphicsSettings,type GraphicsValues} from './graphics';
import MiniMap from './MiniMap';
import {BattleHud} from './war/BattleHud';
import {combatPosture} from './posture';
import {powers} from './powers/catalog';
import {CarFront,Crosshair,Zap} from 'lucide-react';
import {useCallback,useEffect,useMemo,useRef,useState} from 'react';
import {defaultMix,keepMix,readMix,type Mix} from './mix';
import {useLandscape} from './landscape';
import { Ticket as TicketIcon, Magnet, Unplug, DoorOpen, Hand, RotateCw, ArrowLeft, ArrowUpRight, CircleHelp, CloudRain, Pause, Sun, Moon, Volume2, VolumeX, UsersRound, ChevronRight, Orbit, Map as Paper, Play, RotateCcw, Camera, Maximize, ChevronLeft, Minimize, ArrowUp, Check, Keyboard, X } from 'lucide-react';
import type {Avatar,Engine,Frame,Place,Player,RoomClient,View} from './controls';
import { keys } from './controls';
import {glazes,figurines} from './figures/catalog';
import { canResumeRoom, inviteFromHash, createRoom,joinRoom,resumeRoom,type World,type RoomHandlers } from './network/client';
import { nicknameKey } from './network/invitations';
import { Salon,type Choice } from './Salon';
import Postcard from './Postcard';
import { Trophy as MeetIcon } from 'lucide-react';
import {showroom} from './network/show';
import Showroom from './vehicles/Showroom';
import Atlas from './Atlas';
import {getValley,addresses,localKey,towns,townKeys,riverStops,valleyReady} from './vega/data';
import {coordinate} from './vega/atlas';
import {guideTo} from './vega/map-route';
import Boutique, { Logo } from './Boutique';
import type { Exhibit } from './controls';
import Touch from './Touch';
import css from './Experience.module.css';

const initial:Avatar={kind:0,color:0};
const keeper='latech-reflejo-figura';
function readAvatar():Avatar{
 try{
 const code=JSON.parse(localStorage.getItem(keeper)??'null');
 if(code&&Number.isInteger(code.kind)&&Number.isInteger(code.color)&&figurines[code.kind]&&glazes[code.color])return code;
 }catch{}
 return initial;
}

function Mark(){
 return <svg viewBox="0 0 82 66" width="69" height="56" aria-hidden="true" fill="currentColor"><path d="M12,30a29,29,0,1,1,58,0Z"/><rect y="34" width="82" height="5"/><path d="M11 43H71L67 48H15Z M20 52H62L55 56H27Z M30 60H52L44 63H38Z"/></svg>;
}
function RailPass({pass}:{pass:NonNullable<Frame['ticket']>}){
 const {stage,number}=pass;
 return <div className={css.railPass} data-stage={stage} role="status">
  <div className={css.ticket}>
   <div><small>Distrito Latech · L01</small><strong>Central <ArrowUpRight/> Faro</strong><span>Ida y vuelta · {number}</span></div>
   <div className={css.stub}><TicketIcon size={20}/><small>01</small></div>
  </div>
  <span>{stage==='crossing'?'En viaje':stage==='stamp'?'Billete picado':stage==='view'||stage==='return'?'Faro de Letras':'Pica el billete dentro del tren'}</span>
 </div>;
}
export default function Experience(){
 const canvas=useRef<HTMLCanvasElement>(null);
 const api=useRef<Engine|null>(null);
 const {root,...landscape}=useLandscape(api);
 const mode=useRef<View>('cover');
 const entered=useRef(false);
 const firstEntry=useRef(true);
 const status=useRef(0);
 const night=useRef(false);
 const room=useRef<RoomClient|null>(null);
 const [custom,editCar]=useState<CarEdit>();
 const [bookmark,saved]=useState(0);
 const [current,store]=useState<Exhibit|null>(null);
 const [destination,setDestination]=useState<Place|null>(null);
 const [arrivalLabel,setArrivalLabel]=useState('Distrito Latech');
 const [homeApi,setHomeApi]=useState<Engine>();
 const [inventory,setInventory]=useState<Engine['inventory']>();
 const [view,setView]=useState<View>('cover');
 const [player,setPlayer]=useState<Avatar>(initial);
 const [live,setLive]=useState(false);
 const [ready,setReady]=useState(false);
 const [progress,setProgress]=useState({stage:0,fraction:0});
 const [sound,setSound]=useState(true);
 const [levels,setLevels]=useState(defaultMix);
 const voiceInput=useRef<HTMLInputElement>(null);
 const [takeCount,setTakeCount]=useState(0);
 const [loadingVoices,loadVoices]=useState(false);
 const [voiceError,voiceFailed]=useState('');
 async function previewVoices(files:File[]){
  const game=api.current;
  if(!game||loadingVoices)return;
  loadVoices(true);voiceFailed('');
  try{
   const takes=files.length?await (await import('./voice-preview')).readVoicePreview(files):[];
   if(game!==api.current)return;
   game.previewVoices(takes);
   setTakeCount(takes.length);
  }catch(e){voiceFailed(e instanceof Error?e.message:'No se han podido abrir las tomas.')}
  finally{loadVoices(false)}
 }
 const graphicsButton=useRef<HTMLButtonElement>(null);
 const [graphicsOpen,setGraphicsOpen]=useState(false);
 const [fov,setFov]=useState(defaultFov);
 function changeFov(value:number){
  const next=saveFieldOfView(value);
  setFov(next);
  api.current?.setFov(next);
 }
 const [showOpen,setShowOpen]=useState(false);
 const [racesOpen,setRacesOpen]=useState(false);
 const [jobsOpen,setJobsOpen]=useState(false);
 const [graphics,setGraphics]=useState<GraphicsSettings>(launchGraphics);
 const [resolution,setResolution]=useState('');
 const [quality,setQuality]=useState<GraphicsValues>();
 function changeGraphics(settings:GraphicsSettings){
  api.current?.setGraphics(settings);
  setGraphics(settings);
 }
 function closeGraphics(){
  setGraphicsOpen(false);
  requestAnimationFrame(()=>graphicsButton.current?.focus());
 }
 function listen(enabled:boolean,value:Mix=levels){
  const on=api.current?.sound(enabled)??false;
  api.current?.mix(value);
  setSound(on);
  if(enabled&&!on)notify('El navegador no ha podido activar el sonido.');
  else keepMix(on,value);
 }
 function gain(key:keyof Mix,n:number){
  const changed={...levels,[key]:n};
  setLevels(changed);
  if(key==='captions'){api.current?.mix(changed);keepMix(sound,changed)}
  else listen(true,changed);
 }
 const [rain,setRain]=useState(false);
 const [dark,setDark]=useState(false);
 const [touch,setTouch]=useState(false);
 const [southpaw,setSouthpaw]=useState(false);
 const [invite,setInvite]=useState<string|null>(null);
 const [canResume,setResume]=useState(false);
 const [error,setError]=useState<AccessProblem>();
 const [restoring,setRestoring]=useState(false);
 const [interrupted,setInterrupted]=useState(false);
 const locatedRef=useRef(false);
 const admission=useRef<(()=>void)|null>(null);
 const [attempt,setAttempt]=useState({key:0,light:false});
 const firstLight=useRef<boolean|undefined>(undefined);
 const [lightMode,setLightMode]=useState(false);
 const [diagnostic,setDiagnostic]=useState('');
 const opened=useRef(false);
 const openingTime=useRef(0);
 const pendingPlay=useRef(false);
 const entering=useRef(false);
 const stageLog=useRef<ReturnType<typeof accessLog>|null>(null);
 const mapRetry=useRef<(()=>void)|null>(null);
 const pressedAction=useRef<string|null>(null);
 const [event,setEvent]=useState('');
 const [frame,setFrame]=useState<Frame|null>(null);
 const [manualPoint,setWaypoint]=useState<Place>();
 const waypoint=frame?.job?.point??manualPoint;
 const mapNetwork=waypoint?valleyReady()?.network:undefined;
 const raised=!!frame?.bridge;
 const guide=useMemo(()=>waypoint?guideTo(coordinate(waypoint),mapNetwork,raised):undefined,[waypoint,mapNetwork,raised]);
 // Keep the destination through a train journey. Routing over the road
 // network from a fast-moving track position is both costly and misleading.
 const route=useMemo(()=>frame&&guide&&frame.place.id!=='fenfe'?guide(frame.pose):undefined,[frame,guide]);
 const [places,setPlaces]=useState<Place[]>([]);
 const [link,setLink]=useState('/distrito');
 const [hint,setHint]=useState(true);
 const [confirm,setConfirm]=useState(false);
 const [connected,showRoom]=useState<RoomClient|null>(null);
 const [busy,setBusy]=useState(false);
 const epoch=useRef(0);
 const waiting=useRef(false);
 const inRoom=!!connected;
 const [members,setMembers]=useState<Player[]>([]);
 const [network,setNetwork]=useState('');
 const notify=useCallback((message:string)=>{
  clearTimeout(status.current);
  setEvent(message);
  status.current=window.setTimeout(()=>setEvent(''),2550);
 },[]);
 const arrived=!frame?.job?.point&&!!waypoint&&!!frame&&frame.place.id!=='fenfe'&&view==='play'&&((route?.distance??Infinity)<7||Math.hypot(frame.pose.x-waypoint.x,frame.pose.z-waypoint.z)<5);
 useEffect(()=>{
  if(!arrived||!waypoint)return;
  const tick=requestAnimationFrame(()=>{setWaypoint(undefined);notify('Has llegado · '+waypoint.name)});
  return ()=>cancelAnimationFrame(tick);
 },[arrived,waypoint,notify]);
 function panel(next:View){
  pressedAction.current=null;
  if(next==='play'&&!opened.current){
   pendingPlay.current=true;
   next='cover';
  }else if(next==='play'&&firstEntry.current){
   firstEntry.current=false;entering.current=true;
   next='arrival';
  }else if(next==='play'&&entering.current){
   if(mode.current==='arrival')entering.current=false;
   else next='arrival';
  }
  if(next==='play'||next==='arrival')stageLog.current?.record(next);
  setShowOpen(false);
  setJobsOpen(false);
  setRacesOpen(false);
  setGraphicsOpen(false);
  if(next==='garage'||next==='fitting'||next==='boutique'){clearTimeout(status.current);setEvent('')}
  mode.current=next;
  if(opened.current||next!=='social')api.current?.view(next);
  setView(next);setConfirm(false);
  if(next==='play'&&!entered.current){
   entered.current=true;
   window.setTimeout(()=>setHint(false),8200);
  }
 }
 function resume(){panel(entered.current?'play':'cover')}
 function changeLight(){
  night.current=!night.current;
  api.current?.night(night.current);
  setDark(night.current);
 }
 function retry(light=lightMode){
  if((error==='map'||error==='offline')&&mapRetry.current&&light===lightMode){
   setError(undefined);
   mapRetry.current();return;
  }
  // A fresh canvas is necessary when a previous context failed to open.
  // A light profile is limited to this attempt and never changes preferences.
  setReady(false);setRestoring(false);setError(undefined);
  locatedRef.current=false;admission.current=null;
  setProgress({stage:0,fraction:0});setQuality(undefined);setFrame(null);
  setGraphics(light?{profile:'performance'}:launchGraphics);
  setView('cover');setDestination(null);setArrivalLabel('Distrito Latech');setLive(false);
  setBusy(false);waiting.current=false;setMembers([]);showRoom(null);setNetwork('');
  setShowOpen(false);setJobsOpen(false);setRacesOpen(false);setGraphicsOpen(false);
  mode.current='cover';opened.current=false;pendingPlay.current=false;
  entered.current=false;firstEntry.current=true;entering.current=false;night.current=false;
  setAttempt(a=>({key:a.key+1,light}));
 }
 useEffect(()=>{
  let dead=false;
  const generation=attempt.key;
  epoch.current=generation*100000;
  const surface=canvas.current!;
  const route=routeKind(!!inviteFromHash(location.hash),new URL(location.href).searchParams.has('origen'));
  const log=stageLog.current=accessLog(route);
  const apple=appleHandheld(navigator);
  firstLight.current??=lightEntry(apple,log.previous,new URL(location.href).searchParams.get('ligero'));
  const light=attempt.key===0?firstLight.current:attempt.light;
  const preferences:GraphicsSettings=light?{profile:'performance'}:launchGraphics;
  let phase:AccessPhase='engine',failed=false,restoringContext=false,offlineMap=false;
  const track=(step:AccessPhase)=>{if(!dead&&!failed){phase=step;log.record(step)}};
  function fail(code:AccessProblem){
   if(dead||failed)return;
   failed=true;
   if(!navigator.onLine&&['module','map','timeout'].includes(code))code='offline';
   offlineMap=code==='offline'&&!!mapRetry.current;
   log.record(phase,code);
   setDiagnostic([accessPhases[phase],route,edition.slice(0,7),code].join(' · '));
   if(admission.current){
    admission.current=null;waiting.current=false;setBusy(false);setNetwork('');
    mode.current='cover';setView('cover');
   }
   root.current?.removeAttribute('data-sleeping');
   setRestoring(false);setError(code);
  }
  const hash=()=>{setInvite(inviteFromHash(location.hash));setResume(canResumeRoom())};
  function key(e:KeyboardEvent){
   if(mode.current==='arrival'){
    if(e.key==='Escape'){panel('pause');e.stopImmediatePropagation()}
    return;
   }
   if(root.current?.querySelector('dialog[open],[data-jobs],[data-graphics],[data-night-race],[data-exam],[data-inventory]'))return;
   if(e.key==='Escape'&&!waiting.current&&mode.current!=='play'&&mode.current!=='cover'&&!document.pointerLockElement){
    if(mode.current==='house'||mode.current==='farm')return;
    if(mode.current==='pause'||mode.current==='garage'||mode.current==='boutique'){panel('play');e.stopImmediatePropagation()}
    else panel(entered.current?'pause':'cover');
   }
  }
  const opening=visibleTime(performance.now(),openingTime.current);
  if(document.hidden)hidden();
  else root.current?.removeAttribute('data-sleeping');
  function hidden(){
   opening.pause(performance.now());
   root.current?.setAttribute('data-sleeping','');
  }
  function visible(){
   if(document.hidden)return;
   if(!restoringContext){
    opening.resume(performance.now());
    root.current?.removeAttribute('data-sleeping');
   }
   if(opened.current)track('return');
   // A late pageshow must not clear the invitation retained after a
   // room reservation expired while the device was locked.
   if(location.hash)hash();else setResume(!room.current&&canResumeRoom());
  }
  function visibility(){if(document.hidden)hidden();else visible()}
  function reconnect(){
   if(dead||!offlineMap||!mapRetry.current)return;
   offlineMap=false;setError(undefined);mapRetry.current();
  }
  // A normal navigation has a pagehide. A process killed mid-load does not.
  function leaving(){
   hidden();
   if(!failed&&!opened.current)log.record('return');
  }
  function returning(){
   if(!document.hidden&&!opened.current&&!failed)log.record(phase);
   visible();
  }
  const prefetch = new AbortController();
  let scene=0,stage=0,voices=0,modules=0,located=false,shown=0;
  function extras(){
   if(light){modules=1;return}
   void prepareModules(prefetch.signal,value=>{modules=value},apple?1:navigator.maxTouchPoints?2:3);
  }
  function locatedHere(){
   if(apple&&!located)extras();
   located=locatedRef.current=true;
   track('street');
   queueMicrotask(()=>{
    if(dead||failed||!admission.current)return;
    const accept=admission.current;admission.current=null;
    waiting.current=false;setBusy(false);
    accept();
   });
  }
  const watch=loadingWatch(openingTime.current);
  let previous=-1,previousStage=-1;
  function refreshOpening(){
   if(dead||failed||document.hidden||restoringContext)return;
   const elapsed=opening.read(performance.now());
   const streets=located&&!!api.current?.surroundingsReady();
   const {fraction,ready:open}=openingProgress(elapsed,located?1:Math.min(.98,scene),voices,modules,streets);
   const essential=located&&(streets||!!api.current?.surroundingsReady(true));
   const playable=open&&essential;
   const built=located?api.current?.streetWork()??0:0;
   if(!playable&&watch.stalled(elapsed,scene,located,built)){fail('timeout');return}
   // Reserve the end of the bar for the first street and full-resolution
   // presentation. The optional time allowance alone cannot complete it.
   const ceiling=playable?100:essential?99:located?Math.min(96,86+built):85;
   shown=Math.max(shown,Math.min(ceiling,Math.floor(fraction*100)));
   const phase=!located?Math.min(stage,3):!streets?4:voices<1?5:modules<1?6:7;
   if(previous!==shown||phase!==previousStage){
    setProgress({stage:phase,fraction:shown/100});
    previous=shown;previousStage=phase;
   }
   if(playable){
    clearInterval(meter);
    track('ready');
    opened.current=true;
    setReady(true);
    if(pendingPlay.current){pendingPlay.current=false;panel('play')}
    else if(mode.current==='social')api.current?.view('social');
   }
  }
  const meter=window.setInterval(refreshOpening,120);
  const main=async()=>{
   try{
    hash();track('engine');
    setLightMode(light);setGraphics(preferences);
    const manual=readBookmark()?.date??0;
    saved(manual);
    setInterrupted((readBookmark(true)?.date??0)>manual);
    const initialFov=readFieldOfView();setFov(initialFov);
    const mixer=readMix();
    setSound(mixer.enabled);setLevels(mixer.levels);
    const avatar=readAvatar();
    const refer=new URL(location.href).searchParams.get('origen')??'';
    const project=/^[a-z0-9-]{1,60}$/.test(refer)?refer:'';
    // On iOS, let the executable finish first. Keep the map shared between
    // the engine and spawn logic, even if they both request it.
    if(!apple)void getValley().catch(()=>{});
    if(project)setLink('/distrito#'+project);
    setTouch(navigator.maxTouchPoints>0||window.matchMedia('(pointer:coarse)').matches);
    setPlayer(avatar);
    const {open}=await import('./engine');
    if(dead||failed)return;
    if(apple)void getValley().catch(()=>{});
    scene=.08;
    if(!apple)extras();
    await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
    if(dead||failed)return;
    track('renderer');
    api.current=open(surface,avatar,project,{
     located:()=>located,
     lightweight:light,fov:initialFov,
     preferences,graphics(values,pixels){if(!dead){setQuality(values);setResolution(pixels)}},
     paint(f){if(mode.current==='play'||mode.current==='pueblo'||mode.current==='map'||mode.current==='pause'||mode.current==='social'||mode.current==='boutique'||mode.current==='cover'&&f.place.project)setFrame(f)},store,editCar,saved,
     weather(dark,wet){night.current=dark;setDark(dark);setRain(wet)},
     panel,notify,wardrobe(next){setPlayer(next);try{localStorage.setItem(keeper,JSON.stringify(next))}catch{}},switchLight:changeLight,
     fail(_,code){fail(code??'runtime')},
     restoring(waiting){
      if(dead)return;
      restoringContext=waiting;
      setRestoring(waiting);
      if(waiting){hidden();track('return')}
      else visible();
     },
     progress(step,fraction){stage=step;scene=fraction;track(step===1?'textures':step===2?'lighting':'street')},
     voiceProgress(value){voices=value},
     loaded(places){
      if(dead)return;
      setResume(canResumeRoom());setPlaces(places);
      const params=new URL(location.href).searchParams;
      const barbano=/^barba[ñn]o$/i.test(params.get('pueblo')??'');
      const town=barbano?0:townKeys.indexOf(params.get('pueblo')??'');
      const standard=!project&&!params.has('pueblo')&&params.get('visita')!=='1';
      if(standard||(!project&&town>=0)){
       const locate=()=>{
        failed=false;offlineMap=false;watch.retry(opening.read(performance.now()));track('map');
        void getValley().then(data=>{
        if(dead||failed)return;
        locatedHere();mapRetry.current=null;
        if((mode.current!=='cover'&&mode.current!=='social')||(!standard&&location.hash))return;
        const list=addresses(data);
        if(standard){
         const central=params.get('lugar')==='central'&&places.find(p=>p.id==='intercambiador');
         if(central){
          const here={...central,x:5.35,z:-118.1,y:-10.544,yaw:0};
          api.current?.beginAt(here);setDestination(here);return;
         }
         const plaza=list.find(p=>p.id==='vega-plaza-1');
         if(plaza){api.current?.beginAt(plaza);setArrivalLabel(plaza.zone+' · Plaza de España')}
         return;
        }
        if(barbano){
         const key=params.get('lugar');
         const selected=key&&list.find(p=>p.id==='vega-barbano-'+key||p.id==='vega-local-bar-'+(key==='argentina'?'13786':key==='portu'?'13483':''));
         if(selected){api.current?.beginAt(selected);setDestination(selected);return}
         const plaza=list.find(p=>p.name==='Plaza de España (Barbaño)');
         if(plaza){const destination={...plaza,name:'Plaza de España',zone:'Barbaño',yaw:2.49};api.current?.beginAt(destination);setDestination({...destination,name:'Barbaño'});return}
        }
        const shop=list.find(p=>p.zone===towns[town]&&p.project&&localKey(p)===params.get('local'));
        if(town===0&&params.get('lugar')==='puente-molino'){
         const bridge={id:'vega-puente-molino',x:3421,y:0,z:-1287,yaw:-1,zone:'Montijo',name:'Puente de El Molino',hint:'Calle Tentudía'};
         api.current?.beginAt(bridge);setDestination(bridge);return;
        }
        const rail=town===0&&list.find(p=>p.id==='vega-tren-'+params.get('lugar'));
        const hall=rail||(params.get('lugar')==='puente'?list.find(p=>p.id==='vega-local-puente-cabrillas'):params.get('lugar')==='mercadona'&&town===0?list.find(p=>p.id==='vega-local-mercadona'):params.get('lugar')==='ayuntamiento'?list.find(p=>p.zone===towns[town]&&p.name.startsWith('Ayuntamiento de ')):undefined);
        api.current?.beginAt(shop??hall??list[town]);
        setDestination(shop??hall??{...list[town],name:towns[town]});
       }).catch(()=>{if(!dead)fail(located?'runtime':'map')});
       };
       mapRetry.current=locate;locate();
       return;
      }
      if(params.get('visita')==='1')setDestination(places.find(p=>p.project===project)??null);
      locatedHere();
     }
    });
    setInventory(api.current.inventory);setHomeApi(api.current);
    const args=new URL(location.href).searchParams;
    if(args.get('luz')==='noche')changeLight();
    if(args.get('lluvia')==='1'){api.current.rain(true);setRain(true)}
   }catch(cause){
    if(dead||failed)return;
    if(!api.current&&recoverStartup(cause,apple||navigator.maxTouchPoints>0,generation,new URL(location.href).searchParams.get('ligero'))){
     log.record('renderer','graphics');
     prefetch.abort();
     restoringContext=true;
     setRestoring(true);
     // Keep the original URL, invitation and foreground loading time. React
     // replaces the failed canvas when the attempt key changes.
     window.setTimeout(()=>{
      if(dead||failed)return;
      setRestoring(false);
      setAttempt({key:generation+1,light:true});
     },600);
     return;
    }
    if(process.env.NODE_ENV==='development')console.error('Reflejo · '+phase,cause);
    fail(phase==='engine'?'module':'graphics');
   }
  };
  window.addEventListener('online',reconnect);
  window.addEventListener('pagehide',leaving);
  window.addEventListener('pageshow',returning);
  document.addEventListener('visibilitychange',visibility);
  window.addEventListener('keydown',key,true);
  window.addEventListener('hashchange',hash);
  void main();
  return ()=>{
    openingTime.current=Math.min(openingMs,opening.read(performance.now()));
    dead=true;clearInterval(meter);prefetch.abort();epoch.current=Number.NEGATIVE_INFINITY;
    mapRetry.current=null;
    window.removeEventListener('online',reconnect);
    window.removeEventListener('pagehide',leaving);
    window.removeEventListener('pageshow',returning);
    document.removeEventListener('visibilitychange',visibility);
    window.removeEventListener('keydown',key,true);
    window.removeEventListener('hashchange',hash);
    clearTimeout(status.current);
    room.current?.dispose();room.current=null;api.current?.dispose();api.current=null;
  };
 },[notify,root,attempt]);
 function detach(){
  epoch.current++;
  api.current?.connect(null,0);
  const old=room.current;room.current=null;showRoom(null);
  setMembers([]);setNetwork('');setResume(false);
  return old;
 }
 async function leave(){
  const old=detach();
  panel('play');
  notify('Sigues jugando a solas');
  try{await old?.leave()}catch{old?.dispose();if(!room.current){setResume(canResumeRoom());notify('Salida sin confirmar. Comprueba tu plaza en Multijugador.')}}
 }
 async function enter(choice:Choice,nickname:string,key?:string,listed=false,club?:import('./network/club').ClubDesign){
  if(waiting.current)return;
  if(!locatedRef.current){
   // A friend can accept while the engine is still downloading. Reserve
   // the seat once we know the actual spawn, never at the dummy origin.
   waiting.current=true;setBusy(true);setNetwork('Preparando tu llegada al pueblo…');
   admission.current=()=>void enter(choice,nickname,key,listed,club);
   return;
  }
  if(!api.current)return;
  listen(sound);
  void landscape.request();
  const id=++epoch.current;
  waiting.current=true;setBusy(true);setNetwork('');
  const pending:{world:World|null;players:Player[]}={world:null,players:[]};
  const handlers:RoomHandlers={
   notice(label){if(epoch.current===id)notify(label)},
   world(snapshot){
    if(epoch.current!==id)return;
    pending.world=snapshot;
    if(room.current)api.current?.sync(snapshot,!!room.current.resynchronizing);
   },
   players(list){
    if(epoch.current!==id)return;
    pending.players=list;
    if(room.current)setMembers(list);
   },
   status(state,text){
    if(epoch.current!==id)return;
    const label=text??(state==='slow'?'La conexión va despacio':state==='reconnecting'?'Reconectando…':state==='ended'?'La sala se ha cerrado. Puedes seguir a solas.':'');
    if(state==='ended'&&room.current){
     const invitation=inviteFromHash(new URL(room.current.inviteUrl).hash);
     detach()?.dispose();setInvite(invitation);pendingPlay.current=false;panel('social');
    }
    setNetwork(label);
    if(state!=='live'&&label)notify(label);
   }
  };
  try{
   const pose=api.current.pose();
   const client=choice==='create'
     ? await createRoom(player,pose,handlers,{night:night.current,rain},nickname,listed,club)
     : choice==='resume'?await resumeRoom(handlers,nickname):await joinRoom(key??'',player,pose,handlers,nickname);
   if(epoch.current!==id||!api.current){client.dispose();return}
   const mine=pending.players.find(p=>p.id===client.playerId);
   try{localStorage.setItem(nicknameKey,nickname)}catch{}
   if(choice==='resume'&&mine)select(mine.avatar);
   if(pending.world)api.current.sync(pending.world,true);
   room.current=client;
   api.current.connect(client,mine?.seat??0,choice==='resume'?mine?.pose:undefined);
   showRoom(client);setMembers(pending.players);
   setInvite(null);setResume(false);
   if(location.hash)history.replaceState(null,'',location.pathname+location.search);
   if(choice==='create')panel('social');else panel('play');
  }catch(e){
   if(epoch.current!==id)return;
   setNetwork(e instanceof Error?e.message:'No se pudo abrir la sala. Vuelve a intentarlo.');
   setResume(canResumeRoom());
  }finally{if(epoch.current===id){setBusy(false);waiting.current=false}}
 }
 function meet(id:string){
  if(!api.current?.meet(id)){notify('Ahora no hay sitio libre junto a tu compañero');return}
  panel('play');
 }
 async function combat(active:boolean){
  if(waiting.current||!api.current)return;
  waiting.current=true;setBusy(true);
  listen(sound);void landscape.request();
  try{
   if(await api.current.mode(active)){
    setHint(false);entered.current=true;
    if(mode.current==='play'&&!touch)panel('pause');
    panel('play');
   }
  }finally{waiting.current=false;setBusy(false)}
 }
 async function recover(automatic=false){
  if(!api.current||waiting.current||busy||connected)return;
  waiting.current=true;setBusy(true);listen(sound);void landscape.request();
  try{
   if(await api.current.load(automatic)){setDestination(null);panel('play')}
   else notify('No se pudo cargar la partida guardada en este navegador');
  }finally{waiting.current=false;setBusy(false)}
 }
 const date=bookmark?new Date(bookmark).toLocaleString('es-ES',{dateStyle:'short',timeStyle:'short'}):'';
 function solo(){
  if(api.current)listen(sound);
  void landscape.request();
  if(invite){history.replaceState(null,'',location.pathname+location.search);setInvite(null)}
  if(destination?.id.startsWith('vega-local-')){setDestination(null);panel('play');return}
  if(destination?.project){entered.current=true;setHint(false);api.current?.shop(destination.project);setDestination(null);return}
  if(destination?.id.startsWith('vega-plaza-'))setDestination(null);
  panel('play');
 }
 function select(next:Avatar){
  setPlayer(next);api.current?.avatar(next);
  try{localStorage.setItem(keeper,JSON.stringify(next))}catch{}
 }
 function rotateAvatar(n:number){select({...player,kind:((player.kind+figurines.length+n)%figurines.length) as Avatar['kind']})}
 const screenLabel=landscape.full?'Salir de pantalla completa':'Pantalla completa';
 const screenButton=!landscape.app&&<button type="button" aria-label={screenLabel} aria-keyshortcuts="Alt+Enter"
  onClick={()=>void landscape.toggle()} title={touch?screenLabel:screenLabel+' (Alt + Intro)'}>{landscape.full?<Minimize/>:<Maximize/>}</button>;
 const tools=<div className={css.tools}>
 <button aria-pressed={rain} className={css.weather} title="Lluvia" onClick={()=>{if(view==='cover')setLive(true);api.current?.rain(!rain);setRain(!rain)}} aria-label={rain?'Parar la lluvia':'Lluvia'}><CloudRain/></button>
 <button onClick={()=>{if(view==='cover')setLive(true);changeLight()}} title={dark?'Atardecer':'Noche'} aria-label={dark?'Volver al atardecer':'Ver de noche'}>{dark?<Sun/>:<Moon/>}</button>
 <button onClick={()=>listen(!sound)} title={sound?'Silenciar':'Sonido'} aria-label={sound?'Silenciar':'Activar sonido'}>{sound?<Volume2/>:<VolumeX/>}</button>
 {ready&&screenButton}
 </div>;
 const exit=<a onClick={landscape.release} className={css.exit} href={link}><ArrowLeft size={17}/> Distrito Latech</a>;
 const go=()=>{void landscape.request();panel('play')};
 const war=frame?.war;
 const [share,setShare]=useState(false);
 usePresence(view,inRoom,!!war,share,!!error);
 const sharing=<div className={css.sharing}>
  <label><input type="checkbox" checked={share} onChange={event=>setShare(event.target.checked)}/> Mostrar mi nombre de cuenta y ciudad aproximada al administrador</label>
  <a href="/privacidad#reflejo" target="_blank" rel="noopener noreferrer">Datos de la visita</a>
 </div>;
 const posture=war?combatPosture(frame!.pose.action):'standing';
 const perk=frame?.perk;
 const ability=perk?.id?powers[perk.id]:undefined;
 const host=!inRoom||members.some(p=>p.id===connected.playerId&&p.seat===connected.squad().host);
 const startWar=()=>void combat(true);
 const stopWar=()=>void combat(false);
 const displayName=(seat:number)=>members.find(p=>p.seat===seat)?.nickname??'J'+(seat+1);
 const readyToPlay=ready&&!error&&!restoring;
 const inviteSoon=!ready&&!inRoom&&(invite||canResume);
 function invokeStation(label:string,keyboard:boolean,job=false){
  const intended=keyboard?label:pressedAction.current;
  pressedAction.current=null;
  if(!label||label!==intended||api.current?.cue?.(job)!==intended){
   notify('La acción ha cambiado. Acércate y vuelve a pulsar.');return;
  }
  if(job)api.current?.jobAction();
  else api.current?.action('lever');
 }
 const jobHint=frame?.job&&!war&&<JobHint job={frame.job} touch={touch} press={action=>{pressedAction.current=action}} act={keyboard=>invokeStation(frame.job?.button??'',keyboard,true)}/>;
 const showMap=!!frame&&!(frame.pose.x>350&&frame.pose.y< -2.5);
 const rotate=landscape.prompt&&readyToPlay;
 return <div ref={root} className={css.glass} data-rotate={landscape.forced} onClickCapture={e=>{
  if(view==='cover'&&e.target instanceof Element&&!e.target.closest('button,a,input,dialog'))void landscape.request();
 }}>
 {landscape.help&&<dialog ref={el=>{if(el&&!el.open)el.showModal()}} className={css.screenHelp} onClose={landscape.dismiss} aria-label="Pantalla completa">
  <h2>Pantalla completa</h2><p>{landscape.help}</p>
  <form method="dialog"><button>Entendido</button></form>
 </dialog>}
 {rotate&&<section className={css.tilt} role="dialog" aria-modal="true" aria-label="Gira el móvil">
  <div className={css.turnPhone}><i><Mark/></i><RotateCw/></div>
  <h2>Gira el móvil</h2>
  <p>Juega en horizontal con el joystick a un lado y las acciones al otro.</p>
  <button onClick={landscape.rotate}>Girar el juego <RotateCw size={18}/></button>
  <span>Úsalo si tienes el giro bloqueado.</span>
  {exit}
 </section>}
 <div className={css.viewport}><div inert={rotate} className={css.game} data-view={view} data-war={!!war} data-driving={!!frame?.driving||!!frame?.road?.pursuit||!!frame?.road?.arrest||!!frame?.hunt||!!frame?.landing} data-ready={readyToPlay} data-light-entry={lightMode} data-touch={touch} data-map={showMap} data-left={southpaw}>
 <canvas key={attempt.key} ref={canvas} tabIndex={-1} aria-label="Vista en tres dimensiones del Distrito Latech" className={css.scene}/>
 {error?<section className={css.failure} role="alert"><Mark/><h1>{problemCopy[error][0]}</h1>
  <p>{problemCopy[error][1]}</p>
  <small>{diagnostic}</small>
  <div className={css.retries}>
   <button className={css.gold} onClick={()=>retry()}>{error==='map'?'Reintentar mapa':'Volver a intentar'}</button>
   {error==='module'||error==='offline'?<button className={css.light} onClick={()=>location.reload()}>Recargar página</button>:
    !lightMode&&error!=='map'&&<button className={css.light} onClick={()=>retry(true)}>Entrada ligera</button>}
  </div>{exit}</section>:
 <>
 {restoring&&<section className={css.recovering} role="status"><Mark/>Recuperando la imagen…</section>}
 {!ready&&<div inert={view==='social'}><Flight {...progress} light={lightMode} hidden={view==='social'} destination={lightMode?'Entrada ligera':inRoom?'Tu sala':destination?.name??arrivalLabel}/>
  <div className={css.tools+" "+css.expandLoading}>
   {inviteSoon&&<button className={css.admit} onClick={()=>panel('social')}>{invite?'Ver invitación':'Recuperar sala'}<ChevronRight/></button>}
   {screenButton}
  </div></div>}
 {view==='arrival'&&<div className={css.arrival} role="status"><span>Entrando en Reflejo</span><i/></div>}
 {graphicsOpen&&quality&&<GraphicsPanel fov={fov} changeFov={changeFov} resolution={resolution} settings={graphics} values={quality} change={changeGraphics} close={closeGraphics}/>}
 {view==='cover'&&!graphicsOpen&&<section className={art.cover} data-live={live||!!destination} data-stage={ready?'open':'loading'}>
  <div className={art.artwork} aria-hidden="true" />
  <div className={art.shade} aria-hidden="true"/>
  <header>{exit}{tools}</header>
  <div className={art.start}>
   <div className={art.name}><Mark/>Vegas Bajas <i/> Extremadura</div>
   <h1 aria-label="Reflejo"><Title/></h1>
   {destination?<div className={art.arrival}><strong>{destination.name}</strong><span>{destination.id.startsWith('vega-plaza-')?'Plaza de España':destination.id.startsWith('vega-')?destination.hint+' · '+destination.zone:'Distrito Latech'}</span></div>
    :<p>La ciudad está en tus manos.</p>}
   <div className={art.actions}>
    {invite||canResume?<button disabled={!ready} className={art.primary} onClick={()=>panel('social')}>{invite?'Ver invitación':'Recuperar sala'}<ChevronRight/></button>:null}
    <button disabled={!ready||busy} className={invite||canResume?art.aux:art.primary} onClick={solo}>{destination?'Entrar':invite||canResume?'Jugar a solas':'Jugar'}<ArrowUpRight/></button>
    {!invite&&!canResume&&<button disabled={!ready||busy} className={art.aux} onClick={()=>panel('social')}><UsersRound/>Jugar con amigos</button>}
    {!invite&&<button disabled={!ready||busy} className={art.aux} aria-label="Guerra" onClick={()=>void combat(true)}><Crosshair/>{busy?'Cargando…':'Guerra'}</button>}
   </div>
   {interrupted&&!invite&&!canResume&&<button className={art.interrupted} disabled={!ready||busy} onClick={()=>void recover(true)}><RotateCcw/>Continuar partida interrumpida</button>}
   {sharing}
  </div>
  <footer className={art.bottom}>
    {!invite&&!!bookmark&&<button disabled={!ready||busy} title={date} onClick={()=>void recover()}><FolderOpen/> Cargar partida</button>}
    <button disabled={!ready} onClick={()=>panel('fitting')}><Orbit/> Elegir avatar</button>
    <button ref={graphicsButton} disabled={!ready||!quality} onClick={()=>setGraphicsOpen(true)}><SlidersHorizontal/> Gráficos</button>
    <button disabled={!ready} onClick={()=>panel('help')}><CircleHelp/> Controles</button>
    {!destination&&<button disabled={!ready} className={art.live} aria-pressed={live} onClick={()=>setLive(!live)}><i/>{live?'Ver portada':'Vista 3D'}</button>}
  </footer>
 </section>}
 {view==='pack'&&inventory&&<InventoryPanel inventory={inventory} close={go}/>}
 {view==='play'&&<>
  {!war&&<AvisoBroma state={frame?.bromas}/>}
  {!war&&frame?.pueblo?.phone&&<FakeCall/>}
  {!touch&&jobHint}
  {!!levels.captions&&!!frame?.subtitle&&!war&&<div className={css.neighbour} role="status"><AudioLines aria-hidden="true"/>{frame.subtitle}</div>}
  {frame?.road&&!war&&(frame.driving||frame.road.pursuit||frame.road.arrest>0)&&<DriveHud touch={touch} road={frame.road} car={frame.driving} command={action=>api.current?.driving(action)}/>}
  {frame?.hunt&&<div className={css.pastime}>
   <small>{frame.hunt.wait?'Salida en '+frame.hunt.wait+' s':frame.hunt.edge?'Vuelve al coto · '+frame.hunt.edge+' s':frame.hunt.seconds<=0?'Recuento':frame.hunt.seconds+' s · '+frame.hunt.score+' capturas'}</small>
   <strong>{frame.hunt.reload?'Recargando…':'Paralela · '+frame.hunt.ammo+'/2'}</strong>
   <span>{frame.hunt.players>1?(frame.hunt.winning?'En cabeza':'Líder '+displayName(frame.hunt.leader.seat)+' · '+frame.hunt.leader.count)+' · Premio '+frame.hunt.total+' piezas':touch?'Toca Mira y arrastra para apuntar':'Derecho o F · Apuntar　Clic · Disparar　R · Recargar'}</span>
   <button className={css.fieldButton} onClick={()=>api.current?.action('lower')}>{!touch&&'Ctrl · '}{frame.hunt.low?'Levantarte':'Agacharte'}</button>
  </div>}
  {frame?.landing&&<div className={css.catchCard}>
    <small>{frame.landing.legendary?'Legendario · ×100':'Captura'} · {frame.landing.price.toLocaleString('es-ES')} €</small>
    <strong>{frame.landing.name} · {frame.landing.cm} cm · {frame.landing.kg.toLocaleString('es-ES')} kg</strong>
    <div><button onClick={()=>api.current?.resolveFish(false)}>{!touch&&'R · '}Soltar</button><button onClick={()=>api.current?.resolveFish(true)}>{!touch&&'X · '}Guardar</button></div>
  </div>}
  {!war?.dead&&<div className={css.hud} data-room={inRoom}>
   <div className={css.navigator}>
   <button className={css.location} data-rail={!!frame?.place.railTime} aria-label="Abrir mapa" onClick={()=>panel('map')}>
    {!war&&frame?.place.project?<Logo id={frame.place.project}/>:<Paper/>}<span><small style={frame?.place.railTime?{letterSpacing:'.03em',fontVariantNumeric:'tabular-nums'}:undefined}>{frame?.place.railTime??frame?.place.zone??'Distrito'}</small><strong>{frame?.place.name??'Reflejo'}</strong></span>
   </button>
   {frame?.station&&!frame.landing&&!(jobHint&&frame.job?.button===frame.station)&&<button className={css.contextButton} title={frame.station} aria-label={frame.station} onPointerDown={()=>{pressedAction.current=frame.station}} onPointerCancel={()=>{pressedAction.current=null}} onClick={e=>invokeStation(frame.station,e.detail===0)}>{frame.station.includes('tren')?<><TicketIcon/><span>{frame.station}</span>{!touch&&<kbd>E</kbd>}</>:frame.activity||frame.pueblo?.village||/^(Quitar pasamontañas|Construir|Encender |Apagar |Tomar |Entrar al |Tumbarse|Llamar a |Poner |Acariciar |Abrir |Cambiar de ropa|Leer |Ducharse|Cocinar|Asar|Lavarse |Aceptar caza|Salir de caza|Jugar |Sentarse |Pescar|Pedir |Robar |Coger canoa)/.test(frame.station)?<><span>{frame.station}</span>{!touch&&<kbd>E</kbd>}</>:frame.station.startsWith('Subir ')||frame.station.startsWith('Bajar ·')?<><CarFront/><span>{frame.station}</span>{!touch&&<kbd>E</kbd>}</>:frame.station==='Conducir'?<><CarFront/>Conducir</>:frame.station==='Bajar'?<><DoorOpen/>Bajar</>:frame.station.includes('billete')||frame.station.includes('Regresar')?<TicketIcon/>:frame.station==='Entrar'||frame.station==='Salir'?<><DoorOpen/><span className={css.doorLabel}>{frame.station}</span></>:frame.crane?<Unplug/>:frame.station==='Operar grúa'?<Magnet/>:<Hand/>}</button>}
   {frame?.workshop&&<button className={css.contextButton+' '+css.workshop} aria-label={frame.workshop} title={frame.workshop+' · Y'} onClick={()=>api.current?.workshop()}><Wrench/><span>{frame.workshop}</span>{!touch&&<kbd>Y</kbd>}</button>}
   {touch&&jobHint}
   </div>
   <div className={css.tools}>
    {connected&&!war&&dark&&frame&&showroom(frame.pose)>=0&&<button aria-label="Encuentro de Autos RS" title="Encuentro de Autos RS" onClick={()=>{panel('pause');setShowOpen(true)}}><MeetIcon/></button>}
    {inRoom&&<button className={css.roomButton} aria-label="Ver sala" onClick={()=>panel('social')}><UsersRound/>{members.filter(p=>p.online).length}</button>}
    {!war&&<button aria-label="Abrir mochila" title="Mochila · Tab" onClick={()=>panel('pack')}><Backpack/></button>}
    <button aria-label="Pausa" onClick={()=>panel('pause')}><Pause fill="currentColor"/></button>
   </div>
  </div>}
  {showMap&&<MiniMap frame={frame} places={places} route={route} destination={waypoint?.name} open={()=>panel('map')}/>}
  {war&&<BattleHud war={war} posture={posture} lobby={()=>panel('social')} replay={startWar} leave={stopWar} touch={touch} busy={busy}/>}
  {inRoom&&!frame?.court&&!war?.dead&&groupMarkers(frame?.signals??[],!!war?.bonus).map(mark=><span key={mark.id} className={css.companion} style={{left:mark.side?mark.x+'%':'clamp(min(16cqw,110px), '+mark.x+'%, 100% - min(16cqw,110px))',top:mark.y+'%'}} data-side={mark.side}>
    <i style={{backgroundColor:glazes[mark.colour]?.color}}/><b>{displayName(mark.seat)}</b>{mark.more>0&&<em>+{mark.more}</em>}<small>{mark.distance} m</small>
   </span>)}
  {frame?.relief&&<div className={css.relief}><span>Maqueta · {frame.relief}</span>Pulso para romper · Reparar para reconstruir</div>}
  {frame?.ticket&&<RailPass pass={frame.ticket}/>}
  {frame?.crane&&<div className={css.winch} data-grab={frame.crane.hold} data-ready-load={frame.crane.ready}>
   <div><Magnet size={15}/><strong>Grúa {frame.crane.id==='este'?'02':'01'}</strong>
    <span>{frame.crane.hold?'Con carga':frame.crane.ready?'Al alcance':'Sin carga'}</span>
   </div>
   <div className={css.dials}>
    <span>{frame.crane.reach}°</span><i><b style={{left:(50+frame.crane.turn*48)+'%'}}/></i>
    <span>{frame.crane.height.toFixed(1).replace('.',',')} m</span>
   </div>
  </div>}
  {frame?.activity&&!frame.landing&&<div className={css.pastime}>
   {frame.boat&&!frame.angling&&<button className={css.fieldButton} onClick={()=>api.current?.boatFish()}>{!touch&&'F · '}Pescar en canoa</button>}
   <small>{frame.activity.title}</small><strong>{frame.activity.score}</strong>
   <span>{!touch&&<kbd>Clic / X</kbd>} {frame.activity.hint}</span>
   {frame.activity.meter!==undefined&&<div className={css.gauge} data-throw={frame.activity.button==='Tirar'}><i style={{width:(100*frame.activity.meter)+'%'}}/></div>}
  </div>}
  {frame?.court&&<div className={css.rally}>
   <small>Zona Sport</small><strong>{frame.court.score}</strong><span>{frame.court.hint}</span>
  </div>}
  {frame?.hero&&<div className={css.tension}>
   <strong>{frame.hero.held?'Te han agarrado':frame.hero.holding?(touch?'Pulsa Lanzar':'Clic · Lanzar'):'Energía'}</strong>
   <span>{Math.round(frame.hero.energy*100)} %</span>
   <i style={{transform:'scaleX('+frame.hero.energy+')'}}/>
  </div>}
  {perk&&ability&&<button className={css.power} onClick={()=>api.current?.action('power')} disabled={perk.time>0} title={ability.hint}>
   <Zap fill="currentColor"/><span>{!touch&&<kbd>Z</kbd>}{ability.action}{perk.time>0?' · '+perk.time.toFixed(1)+' s':!ability.delay?' · Quitar':''}</span></button>}
  {frame?.driving&&<div className={css.driver} data-brake={frame.driving.brake}>
    <div><small>{frame.driving.name}</small><strong>{frame.driving.gear}</strong><b>{frame.driving.speed}</b><span>km/h</span>
    <CarFront data-lit={frame.driving.lights}/></div>
    <i><i style={{transform:'scaleX('+frame.driving.rpm/7000+')'}}/></i>
    {frame.driving.damage>0&&<aside className={css.integrity} data-danger={frame.driving.damage>=.62} data-fixing={!!frame.driving.repair}>
     <span>{frame.driving.repair?'Reparando':frame.driving.broken?'Motor averiado':frame.driving.damage>=.62?'Motor dañado':'Estado'}</span>
     <meter aria-label={frame.driving.repair?'Reparación':'Estado del vehículo'} min={0} max={1} value={frame.driving.repair||1-frame.driving.damage}/>
     <span>{Math.round(100*(frame.driving.repair||1-frame.driving.damage))}%</span>
     {!frame.driving.repair&&<strong>{frame.driving.repairBlocked?'Patrulla a 12 m o menos':frame.driving.speed>1?'Frena':touch?'Toca la llave':'R · Reparar'}</strong>}
    </aside>}
    {!touch&&<span>W S · Gas y reversa　A D · Giro　Espacio · Freno　V · Cámara　F · Luces　Q · Claxon　E · Salir</span>}
  </div>}
  <div aria-hidden hidden={!!frame?.driving||!!war||frame?.hunt?.sighted||frame?.inspecting||!!frame?.crane} className={css.reticle} data-hold={frame?.carrying}><svg viewBox="0 0 40 40"><circle r="16" cx="20" cy="20" pathLength={100} strokeDasharray={Math.max(0,frame?.charge??0)*100+' 100'} /></svg></div>
  {touch&&!rotate&&!war?.dead&&!frame?.landing&&<Touch riding={frame?.riding} activity={frame?.activity?.button} hunt={frame?.hunt} tennis={!!frame?.court} driving={frame?.driving} war={war} posture={posture} key={landscape.forced?'side':'native'} api={api} crane={frame?.crane} holding={frame?.carrying??false} flight={!!((frame?.pose.action??0)&128)} tip={hint&&!event}/>}
  {frame?.crane&&!touch&&!event&&<div className={css.guide}>
   <span><kbd>A D</kbd> Girar</span><span><kbd>W S</kbd> Cable</span>
   <span><kbd>F</kbd> {frame.crane.hold?'Soltar':'Imán'}</span>
   {frame.crane.hold&&<span><kbd>Clic</kbd> Lanzar</span>}
   <span><kbd>Espacio</kbd> Salir</span>
  </div>}
  {hint&&!frame?.hunt&&!frame?.court&&!frame?.activity&&!frame?.hero&&!perk&&!war&&!frame?.driving&&!frame?.crane&&!touch&&<div className={css.guide}><span><kbd>WASD</kbd> Moverte</span><span><kbd>Clic</kbd> Pulso</span><span><kbd>R</kbd> Reparar</span><span><kbd>M</kbd> Mapa</span><span><kbd>G</kbd> Volar</span><span><kbd>Esc</kbd> Menú</span></div>}
 </>}
 {view==='pause'&&showOpen&&connected&&!war&&frame&&<Showroom room={connected} pose={frame.pose} night={dark} close={()=>setShowOpen(false)} darken={changeLight} camera={()=>panel('postcard')} drive={go}/>}
 {view==='pause'&&racesOpen&&frame?.road&&<NightPanel road={frame.road} car={frame.road.car?frame.driving?.name:undefined}
   close={()=>setRacesOpen(false)} dealer={()=>api.current?.shop('autos-rs-montijo')}
   launch={async choice=>{
    if(!api.current)return 'El juego aún está cargando.';
    const reason=await api.current.nightEvent(choice);
    if(!reason)go();
    return reason;
   }}/>}
 {view==='pause'&&jobsOpen&&<JobsPanel active={frame?.job} close={()=>setJobsOpen(false)} choose={async (key,short)=>{
   if(!api.current)return 'El juego aún está cargando.';
   const problem=await api.current.chooseJob(key,short);
   if(!problem&&mode.current==='pause'){setWaypoint(undefined);go()}
   return problem;
 }}/>}
 {view==='pause'&&!(showOpen&&connected&&!war&&frame)&&!jobsOpen&&!graphicsOpen&&!(racesOpen&&frame?.road)&&<section className={css.sheet}>
  <div className={css.pane}>
   <header>{exit}{tools}</header>
   <div className={css.middle}>
    <h2>{war?'Guerra':inRoom?'Tu sala':'Pausa'}</h2>
    <p>{frame?.place.name} · {frame?.lost||0} piezas por reparar</p>
    {!war&&frame?.road&&<p>{frame.road.balance.toLocaleString('es-ES')} € · {frame.road.licensed?'Con carnet':'Sin carnet'} · {frame.road.wins} victorias</p>}
    <button className={css.gold} onClick={go}>Continuar <Play size={18}/></button>
    {sharing}
    {host&&<button disabled={busy} className={css.light} onClick={()=>void combat(!war)}><Crosshair/>{busy?'Preparando…':war?'Volver al modo libre':inRoom?'Guerra con amigos':'Guerra'}</button>}
    {inRoom&&war&&<p>La partida sigue en curso. Compartís la vida y las bajas.</p>}
    {war&&<p>{touch?'Dispara y arrastra para girar. Pulsa Mira para acercar la vista.':'Clic para disparar, botón derecho para apuntar, 1–4 para cambiar de arma, R para recargar, G para granada, Q para misil y T para reparar.'} Empiezas con la M4. En Mapa, filtra por Armas y pisa los aros dorados de las tiendas. Cada cinco bajas ganas un misil. Recuperas vida a cubierto.</p>}
    {perk&&ability&&<button className={css.light} onClick={()=>{go();api.current?.action('unequip')}}>Quitar poder · {ability.action}</button>}
    <div className={css.commands}>
     <button ref={graphicsButton} disabled={!quality} onClick={()=>setGraphicsOpen(true)}><SlidersHorizontal/>Gráficos</button>
     {!war&&<button onClick={()=>panel('revista')}><Newspaper/>El Reflejo · Agenda</button>}
     {!war&&<button onClick={()=>panel('pueblo')}><PartyPopper/>Cosas de pueblo</button>}
     {!war&&<button onClick={()=>panel('house')}><House/>Casa y garaje</button>}
     {!war&&<button onClick={()=>panel('farm')}><House/>Finca y caballos</button>}
     {!war&&!frame?.road?.pursuit&&<button onClick={()=>{api.current?.move(feriaPlace);go()}}><FerrisWheel/>Feria</button>}
     {!war&&<button onClick={()=>setJobsOpen(true)}><BriefcaseBusiness/>Trabajos</button>}
     {!war&&inRoom&&frame&&<button onClick={()=>setShowOpen(true)}><MeetIcon/>Encuentro Autos RS</button>}
     {!war&&frame?.road&&<button onClick={()=>setRacesOpen(true)}><Flag/>Noches de carreras</button>}
     {landscape.forced&&<button onClick={landscape.reset}><RotateCw/>Giro automático</button>}
     <button onClick={()=>panel('map')}><Paper/>Mapa</button>{(!war||inRoom)&&<button onClick={()=>panel('social')}><UsersRound/>{inRoom?'Mi sala':'Invitar'}</button>}{!war&&<>
     <button onClick={()=>panel('pack')}><Backpack/>Mochila</button>
     <button onClick={()=>panel('fitting')}><Orbit/>Avatar</button><button onClick={()=>panel('postcard')}><Camera/>Foto y vídeo</button>
     <button onClick={()=>panel('help')}><Keyboard/>Controles</button><button onClick={()=>{go();api.current?.action('focus')}}><ArrowUp/>Cámara</button></>}
    </div>
    {!war&&!frame?.road?.pursuit&&!frame?.road?.arrest&&<section className={css.bookmark} aria-label="Viaje rápido">
     <p>Viaje rápido</p>
     <div className={css.commands}>
      <button onClick={()=>api.current?.shop('autoescuela-agora')}><GraduationCap/>Ágora · Carnet</button>
      <button onClick={()=>api.current?.shop('autos-rs-montijo')}><CarFront/>Autos RS</button>
      {huntPlaces.map((p,i)=><button key={p.id} onClick={()=>{api.current?.move(p);go()}}><Rabbit/>Coto · {i?'Puebla':'Montijo'}</button>)}
      <button onClick={()=>{api.current?.move(riverStops.fishing);go()}}><Fish/>Pesca de orilla</button>
      <button onClick={()=>{api.current?.move(riverStops.canoe);go()}}><Fish/>Canoas</button>
     </div>
    </section>}
    {!war&&!inRoom&&<section aria-label="Partida local" className={css.bookmark}>
     <p>{date?'En este navegador · '+date:'Partida en este navegador'}</p>
     <div className={css.commands}>
      <button disabled={busy} onClick={()=>notify(api.current?.save()?'Partida guardada en este navegador':'No se pudo guardar la partida')}><Save/>Guardar partida</button>
      <button disabled={!bookmark||busy} onClick={()=>void recover()}><FolderOpen/>Cargar partida</button>
     </div></section>}
    <section className={css.mix} aria-label="Mezcla de sonido">
     <div><h3>Sonido</h3><button aria-pressed={sound} onClick={()=>listen(!sound)}>{sound?<Volume2/>:<VolumeX/>}{sound?'Activado':'Silenciado'}</button></div>
     {(['main','fx','world','voice'] as const).map((key,i)=><label key={key}>
      <span>{['General','Efectos','Ambiente','Voces'][i]}</span>
      <input type="range" min="0" max="100" step="1" value={levels[key]} aria-label={['Volumen general','Volumen de efectos','Volumen de ambiente','Volumen de voces'][i]} onChange={e=>gain(key,Number(e.target.value))} />
      <output>{levels[key]}</output>
     </label>)}
     <div className={css.dubbing}>
      <button aria-pressed={!!levels.captions} onClick={()=>gain('captions',levels.captions?0:1)}><Subtitles/>Subtítulos {levels.captions?'activados':'desactivados'}</button>
      <a href="/distrito/reflejo/voces" target="_blank" rel="noopener"><Mic/>Cabina de voces<ArrowUpRight/></a>
     </div>
     <div className={css.dubbing}>
      <input hidden ref={voiceInput} type="file" accept=".zip,.webm,.weba,.m4a,.mp4,.ogg,.opus,.wav,.mp3,.aac" multiple aria-label="Archivos de voces"
        onChange={e=>{const files=Array.from(e.target.files??[]);e.target.value='';if(files.length)void previewVoices(files)}} />
      <button disabled={loadingVoices} onClick={()=>voiceInput.current?.click()}><Upload/>{loadingVoices?'Leyendo…':takeCount?'Cambiar tomas':'Probar voces'}</button>
      {takeCount>0&&<button disabled={loadingVoices} onClick={()=>void previewVoices([])}><X/>Quitar {takeCount} {takeCount===1?'toma':'tomas'}</button>}
     </div>
     <p className={css.dubHint} role="status">{voiceError||(takeCount?
      'Prueba privada en esta pestaña. '+(!sound||!levels.voice||!levels.main?'Activa el sonido y sube el volumen para escucharlas.':'Solo tú oirás las tomas que has elegido.'):
      'Elige uno o varios ZIP de la cabina para oír a tus amigos en esta partida. Los archivos se quedan en tu dispositivo.')}</p>
    </section>
    {!war&&!inRoom&&<button className={css.reset} onClick={()=>{if(!confirm){setConfirm(true);return}api.current?.reset();go()}}><RotateCcw/>{confirm?'Confirmar y volver al inicio':'Restaurar toda la ciudad'}</button>}
   </div>
  </div>
 </section>}
 {view==='fitting'&&<section className={css.fitting}>
  <div className={css.figure}>
   <small>Avatar 0{player.kind+1} / 05</small>
   <div className={css.choose}>
    <button aria-label="Avatar anterior" onClick={()=>rotateAvatar(-1)}><ChevronLeft/></button>
    <h2>{figurines[player.kind].name}</h2>
    <button aria-label="Avatar siguiente" onClick={()=>rotateAvatar(1)}><ChevronRight/></button>
   </div>
   <p>{figurines[player.kind].detail}</p>
   <div className={css.colors}>{glazes.map((g,i)=><button key={i} style={{color:g.color}} title={g.name} aria-pressed={i===player.color} aria-label={'Color '+g.name} onClick={()=>select({...player,color:i})}>{player.color===i&&<Check/>}</button>)}</div>
   <button className={css.gold} onClick={resume}>Listo<ChevronRight/></button>
  </div>
 </section>}
 {view==='help'&&<section className={css.sheet}><div className={css.pane}>
 <header><h2>Controles</h2><button aria-label="Cerrar controles" onClick={resume}><X/></button></header>
 <p>En sala, acércate al coche parado de un amigo y elige Subir. En el Sierra cabéis los cinco. En modo libre, apunta a un amigo. Usa Coger para sujetarlo y Lanzar para soltarlo con fuerza. La energía se recupera al descansar. En Zona Sport, entrad los dos en la pista y golpead la pelota tras el saque.</p>
 <p>Mantén el pulso para cargarlo. Coge una pieza y usa el pulso para lanzarla. Apunta al hueco para reconstruir.</p>
 {touch?<><p>Muévete con el joystick. Desliza el otro pulgar para mirar. Puedes apuntar mientras cargas. Toca el ala para volar. Avanza y mira arriba para ganar altura. Para conducir una moto, un coche o un autobús, acércate, mira al vehículo y toca Conducir. Si lo lleva un personaje del juego, busca la opción Robar coche junto a la puerta del conductor. Gira con el joystick y mantén pulsado Gas o Atrás. Si dañas el motor, detente y toca la llave inglesa.</p>
 <button className={css.light} onClick={()=>setSouthpaw(v=>!v)}>Joystick a la {southpaw?'izquierda':'derecha'}</button></>:null}
 <dl className={css.instructions}>{keys.map(([label,action])=><div key={label}><dt>{label}</dt><dd>{action}</dd></div>)}</dl>
 <button className={css.gold} onClick={resume}>Entendido <Check/></button>
 </div></section>}
 {view==='farm'&&homeApi&&<Suspense fallback={<div className={css.loading}>Preparando la finca…</div>}><FarmPanel api={homeApi} close={go}/></Suspense>}
 {view==='revista'&&homeApi&&<Suspense fallback={<div className={css.loading}>Abriendo El Reflejo…</div>}><Revista api={homeApi} room={connected} night={dark} light={changeLight} back={()=>panel('pause')} go={go} mark={point=>{setWaypoint(point);go();notify('Ruta · '+point.name)}} panel={panel} notify={notify}/></Suspense>}
 {view==='pueblo'&&homeApi&&frame&&<Pueblo frame={frame} api={homeApi} go={go} back={()=>panel('pause')} home={()=>panel('house')} invite={()=>panel('social')}/>}
 {view==='house'&&homeApi&&<Suspense fallback={<div className={css.sheet}>Abriendo plano…</div>}><BuildHouse visiting={homeApi.visiting} api={homeApi} close={go}/></Suspense>}
 {view==='garage'&&custom&&<Garage balance={custom.balance} owned={custom.owned} key={custom.model} model={custom.model} style={custom.style} choose={custom.id===null?m=>api.current?.chooseCar(m):undefined} preview={style=>api.current?.preview(style)} turn={(dx,zoom)=>api.current?.turnCar(dx,zoom)} cancel={go} save={style=>api.current?.finishCar(style)}/>}
 {view==='boutique'&&current&&<Boutique key={current.id} current={current} api={api} back={go} map={()=>panel('map')} notify={notify}/>}
 {view==='map'&&frame&&<Atlas shop={id=>{if(war){const place=places.find(p=>p.project===id);if(place)api.current?.move(place);go()}else api.current?.shop(id)}} places={places} frame={frame} go={p=>{api.current?.move(p);go()}} back={resume}
   waypoint={waypoint} route={route} mark={point=>{setWaypoint(point);go();notify(point?'Ruta · '+point.name:'Ruta eliminada')}}/>}
 {view==='social'&&<Salon host={host} fighting={!!war} start={startWar} stop={stopWar} meet={meet} room={connected} players={members} invite={invite} recover={canResume} busy={busy} message={network} close={inRoom?go:resume} enter={enter} leave={leave} solo={solo} notify={notify}/>}
 {(view==='postcard'||view==='print')&&<Postcard canvas={canvas} print={view==='print'} api={api} notify={notify} back={resume}/>}
 </>}
 {event&&<div className={css.toast} role="status">{event}</div>}
 </div></div></div>
}
