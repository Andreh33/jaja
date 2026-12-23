import { useState,useEffect,useRef,type RefObject } from 'react';
import { clip, clipFormat } from './clip';
import { Camera, Film, X, Download, Share2, RotateCcw } from 'lucide-react';
import type { Engine } from './controls';
import css from './Experience.module.css';

export default function Postcard({canvas,api,back,notify,print=false}:{canvas:RefObject<HTMLCanvasElement|null>;print?:boolean;api:RefObject<Engine|null>;back():void;notify(label:string):void}){
 const [photo,setPhoto]=useState<File|null>(null);
 const [busy,working]=useState(false);
 const [remaining,countdown]=useState(0);
 const [format]=useState(()=>clipFormat(canvas.current));
 const recording=useRef<AbortController|null>(null);
 const video=useRef<HTMLVideoElement>(null);
 const film=!!photo?.type.startsWith('video/');
 useEffect(()=>()=>{recording.current?.abort()},[]);
 useEffect(()=>{
  if(!photo||!film||!video.current)return;
  const url=URL.createObjectURL(photo);
  const player=video.current;
  player.src=url;
  return ()=>{player.removeAttribute('src');URL.revokeObjectURL(url)};
 },[photo,film]);
 async function record(){
  const engine=api.current,surface=canvas.current;
  if(!engine||!surface||busy||recording.current)return;
  const controller=recording.current=new AbortController();
  working(true);countdown(8);engine.orbit(true);
  try{
   const file=await clip(surface,format,controller.signal,countdown);
   if(controller.signal.aborted)return;
   setPhoto(file);setShare(navigator.canShare?.({files:[file]})??false);
  }catch{if(!controller.signal.aborted)notify('No se pudo grabar el vídeo')}
  finally{
   recording.current=null;
   if(api.current===engine)engine.orbit(false);
   if(!controller.signal.aborted){working(false);countdown(0)}
  }
 }
 const [share,setShare]=useState(false);
 const preview=useRef<HTMLCanvasElement>(null);
 useEffect(()=>{
  let dead=false;
  async function develop(){
   if(!print||!api.current)return;
   try{
    const blob=await api.current.print();
    if(dead)return;
    const file=new File([blob],'imprenta-de-mar.png',{type:blob.type});
    setPhoto(file);setShare(navigator.canShare?.({files:[file]})??false);
   }catch{if(!dead)notify('No se pudo imprimir el plano')}
  }
  void develop();return ()=>{dead=true};
 },[api,print,notify]);
 useEffect(()=>{
  if(!photo||!preview.current)return;
  const paper=preview.current;
  const image=new Image();
  const url=URL.createObjectURL(photo);
  image.onload=()=>{
   paper.width=image.naturalWidth;paper.height=image.naturalHeight;
   paper.getContext('2d')?.drawImage(image,0,0);
  };
  image.src=url;
  return ()=>{image.onload=null;URL.revokeObjectURL(url)};
 },[photo]);
 async function snap(){
  if(!api.current||busy)return;
  working(true);
  try{
   const blob=await api.current.picture();
   const file=new File([blob],'reflejo-latech.jpg',{type:blob.type});
   setPhoto(file);
   setShare(navigator.canShare?.({files:[file]})??false);
  }catch{notify('No se pudo capturar la imagen')}
  finally{working(false)}
 }
 async function send(){
  if(!photo)return;
  try{await navigator.share({files:[photo],title:'Reflejo · Distrito Latech'})}
  catch(e){if((e as Error).name!=='AbortError')notify('Puedes guardar el archivo en tu dispositivo')}
 }
 function save(){
  if(!photo)return;
  const url=URL.createObjectURL(photo);
  const a=document.createElement('a');a.href=url;a.download=photo.name;a.click();
  setTimeout(()=>URL.revokeObjectURL(url),4000);
 }
 return <div className={css.photo} data-print={print} data-shot={!!photo}>
 {photo&&film&&<video className={css.preview} ref={video} aria-label="Vídeo grabado" playsInline muted autoPlay loop/>}
 {photo&&!film&&<canvas className={css.preview} ref={preview} aria-label={print?'Plano recién impreso':'Foto tomada'}/>}

 <button onClick={back} aria-label={print?'Volver al juego':'Salir de la cámara'}><X/></button>
 <div>
 {!photo?print?<span>Entintando…</span>:<><span>{remaining?'Grabando · '+remaining+' s':'Arrastra para girar'}</span>
 {format&&<button aria-label="Grabar vídeo orbital de 8 segundos" title="Grabar vídeo de 8 segundos" disabled={busy} onClick={()=>void record()}><Film/>8 s</button>}
 <button aria-label="Hacer foto" disabled={busy} onClick={snap}><Camera/></button></>:
 <>{!print&&<button onClick={()=>setPhoto(null)} aria-label={film?'Repetir vídeo':'Repetir foto'}><RotateCcw/></button>}<button className={css.gold} onClick={save}><Download/>{print?'Guardar plano':film?'Guardar vídeo':'Guardar foto'}</button>
 {share&&<button aria-label={film?'Compartir vídeo':'Compartir foto'} onClick={()=>void send()}><Share2/></button>}</>}
 </div>
 </div>;
}
