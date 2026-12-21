import {useCallback,useEffect,useRef,useState,type RefObject} from 'react';
import type {Engine} from './controls';

type Lockable = ScreenOrientation & {lock?(orientation:'landscape'):Promise<void>};
const portrait='(orientation:portrait) and (max-width:950px)';
const isPhone=()=>navigator.maxTouchPoints>0&&(Math.min(screen.height,screen.width)<=950||matchMedia('(pointer:coarse)').matches);
export function useLandscape(root:RefObject<HTMLDivElement|null>,api:RefObject<Engine|null>){
 const [vertical,setVertical]=useState(false);
 const [manual,setManual]=useState(false);
 const [asked,setAsked]=useState(false);
 const owned=useRef(false),ticket=useRef(0);
 const release=useCallback(()=>{
  ticket.current++;
  if(!owned.current)return;
  owned.current=false;
  try{screen.orientation?.unlock?.()}catch{}
 },[]);
 const request=useCallback(async()=>{
  const shell=root.current;
  if(!shell||!isPhone())return;
  setAsked(true);
  const number=++ticket.current;
  // Called directly by the play gesture, including before room creation.
  try{
   if(document.fullscreenEnabled&&!document.fullscreenElement)await shell.requestFullscreen({navigationUI:'hide'});
  }catch{}
  if(number!==ticket.current||!shell.isConnected)return;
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
 useEffect(()=>{
  const media=matchMedia(portrait);
  const refresh=()=>{
   const standing=isPhone()&&media.matches;
   api.current?.cancel();
   setVertical(standing);
   if(!standing)setManual(false);
  };
  const full=()=>{if(!document.fullscreenElement)release()};
  const page=()=>{release()};
  refresh();
  media.addEventListener('change',refresh);
  window.addEventListener('pagehide',page);
  document.addEventListener('fullscreenchange',full);
  return ()=>{
   media.removeEventListener('change',refresh);
   window.removeEventListener('pagehide',page);
   document.removeEventListener('fullscreenchange',full);
   release();
  }
 },[api,release]);
 const forced=asked&&vertical&&manual;
 const prompt=asked&&vertical&&!manual;
 return {request,release,forced,prompt,rotate:()=>setManual(true),reset:()=>setManual(false)};
}

// Map the physical panel to the game coordinate frame in browsers without
// a screen lock API. Also used for the stick, drag-to-look and dashboard rays.
export function pointerSpace(el:HTMLElement,x:number,y:number){
 if(el.closest('[data-rotate="true"]'))return {x:y,y:window.innerWidth-x};
 return {x,y};
}
