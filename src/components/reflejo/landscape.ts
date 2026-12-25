import {useCallback,useEffect,useRef,useState,type RefObject} from 'react';
import type {Engine} from './controls';

type Lockable = ScreenOrientation & {lock?(orientation:'landscape'):Promise<void>};
const portrait='(orientation:portrait) and (max-width:950px)';
const isPhone=()=>navigator.maxTouchPoints>0&&(Math.min(screen.height,screen.width)<=950||matchMedia('(pointer:coarse)').matches);
type FullscreenDocument = Document & {
 webkitFullscreenElement?:Element|null;
 webkitFullscreenEnabled?:boolean;
 webkitExitFullscreen?:()=>void;
};
type FullscreenPanel = HTMLElement & {webkitRequestFullscreen?:()=>void};
const current=()=>document.fullscreenElement??(document as FullscreenDocument).webkitFullscreenElement;
const installed=()=>matchMedia('(display-mode:standalone)').matches||
 !!(navigator as Navigator & {standalone?:boolean}).standalone||
 (!current()&&matchMedia('(display-mode:fullscreen)').matches);

export function useLandscape(api:RefObject<Engine|null>){
 const root=useRef<HTMLDivElement>(null);
 const [vertical,setVertical]=useState(false);
 const [manual,setManual]=useState(false);
 const [asked,setAsked]=useState(false);
 const [full,setFull]=useState(false);
 const [app,setApp]=useState(false);
 const [help,setHelp]=useState('');
 const pending=useRef(false),optedOut=useRef(false);
 const owned=useRef(false),ticket=useRef(0);
 const release=useCallback(()=>{
  ticket.current++;
  if(!owned.current)return;
  owned.current=false;
  try{screen.orientation?.unlock?.()}catch{}
 },[]);
 const request=useCallback(async(manualRequest=false)=>{
  const shell:FullscreenPanel|null=root.current;
  const mobile=isPhone();
  if(!shell||pending.current||(!manualRequest&&(!mobile||optedOut.current)))return;
  if(mobile)setAsked(true);
  if(owned.current&&current()===shell)return;
  const number=++ticket.current;
  if(!installed()&&!current()){
   pending.current=true;
   const page=document as FullscreenDocument;
   try{
    if(shell.requestFullscreen&&page.fullscreenEnabled!==false)await shell.requestFullscreen({navigationUI:'hide'});
    else if(shell.webkitRequestFullscreen&&page.webkitFullscreenEnabled!==false)shell.webkitRequestFullscreen();
    else throw new Error('Fullscreen unavailable');
   }catch{
    if(manualRequest&&shell.isConnected){
     const apple=/iPhone|iPad|iPod/.test(navigator.userAgent)||(navigator.platform==='MacIntel'&&navigator.maxTouchPoints>1);
     setHelp(apple?'En Safari, pulsa Compartir, elige «Añadir a pantalla de inicio» y activa «Abrir como app web». Entra desde el icono de Reflejo.':
      mobile?'El navegador no permite ocultar sus barras. Abre su menú y añade Reflejo a la pantalla de inicio.':
      'Usa F11 en Windows o Control + ⌘ + F en Mac para ampliar la ventana del navegador.');
    }
    if(manualRequest)return;
   }finally{pending.current=false}
  }
  if(!mobile||number!==ticket.current||!shell.isConnected||owned.current)return;
  const orientation=screen.orientation as Lockable | undefined;
  if(!orientation?.lock)return;
  try{
   await orientation.lock('landscape');
   if(number!==ticket.current||!shell.isConnected){
    if(!owned.current)orientation.unlock?.();
    return;
   }
   owned.current=true;
  }catch{}
 },[root]);
 const toggle=useCallback(async()=>{
  if(pending.current||installed())return;
  if(!current()){optedOut.current=false;await request(true);return}
  if(current()!==root.current)return;
  optedOut.current=true;
  release();
  try{
   if(document.exitFullscreen)await document.exitFullscreen();
   else (document as FullscreenDocument).webkitExitFullscreen?.();
  }catch{optedOut.current=false}
 },[request,release,root]);
 useEffect(()=>{
  const media=matchMedia(portrait);
  const refresh=()=>{
   const standing=isPhone()&&media.matches;
   api.current?.cancel();
   setVertical(standing);
   if(!standing)setManual(false);
  };
  const sync=()=>{
   const active=current()===root.current;
   setFull(active);
   setApp(installed());
   if(!active)release();
  };
  const key=(event:KeyboardEvent)=>{
   if(event.altKey&&event.key==='Enter'&&!event.repeat){
    event.preventDefault();
    event.stopPropagation();
    void toggle();
   }
  };
  // Returning from another app can take the game out of fullscreen.
  // Wait for a real tap before asking again.
  const resume=()=>{
   if(!document.hidden){sync();window.addEventListener('touchend',retry,{once:true,passive:true})}
  };
  const retry=(event:TouchEvent)=>{
   if(event.target instanceof Element&&!event.target.closest('a,input,button,textarea,dialog'))void request();
  };
  const display=matchMedia('(display-mode:fullscreen)');
  display.addEventListener('change',sync);
  window.addEventListener('keydown',key,true);
  document.addEventListener('visibilitychange',resume);
  document.addEventListener('webkitfullscreenchange',sync);
  sync();
  refresh();
  media.addEventListener('change',refresh);
  window.addEventListener('pagehide',release);
  document.addEventListener('fullscreenchange',sync);
  return ()=>{
   window.removeEventListener('keydown',key,true);
   window.removeEventListener('touchend',retry);
   document.removeEventListener('visibilitychange',resume);
   display.removeEventListener('change',sync);
   document.removeEventListener('webkitfullscreenchange',sync);
   media.removeEventListener('change',refresh);
   window.removeEventListener('pagehide',release);
   document.removeEventListener('fullscreenchange',sync);
   release();
  }
 },[api,release,request,root,toggle]);
 const forced=asked&&vertical&&manual;
 const prompt=asked&&vertical&&!manual;
 return {root,request,release,full,app,toggle,help,dismiss:()=>setHelp(""),forced,prompt:prompt&&!help,rotate:()=>setManual(true),reset:()=>setManual(false)};
}

// Map the physical panel to the game coordinate frame in browsers without
// a screen lock API. Also used for the stick, drag-to-look and dashboard rays.
export function pointerSpace(el:HTMLElement,x:number,y:number){
 if(el.closest('[data-rotate="true"]'))return {x:y,y:window.innerWidth-x};
 return {x,y};
}
