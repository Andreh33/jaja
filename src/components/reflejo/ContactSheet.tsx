import { useCallback,useEffect, useRef, useState, type CSSProperties } from 'react';
import { ArrowUpRight, ChevronLeft, ChevronRight, ChevronsLeftRight, X } from 'lucide-react';
import {pointerSpace} from './landscape';
import {archive} from './archive';
import {editions} from './editions';
import {chosenProject} from './brands';
import css from './Experience.module.css';

export default function ContactSheet({id,close}:{id:string;close():void}){
 const collection=archive[id];
 const brand=chosenProject(id)!;
 const [current,focus]=useState(0);
 const [cut,slice]=useState(52);
 const [fault,fail]=useState(false);
 const dialog=useRef<HTMLDialogElement>(null);
 const image=collection[current];
 const currentIndex=useRef(0);
 const select=useCallback((next:number)=>{
  currentIndex.current=(next+collection.length)%collection.length;
  focus(currentIndex.current);fail(false);
 },[collection.length,focus,fail]);
 useEffect(()=>{
  const el=dialog.current!;
  if(el.closest('[data-rotate="true"]'))el.show();else el.showModal();
  // Native modality prevents shortcuts and map controls reaching the world.
  function key(e:KeyboardEvent){
   if(e.altKey||e.ctrlKey||e.metaKey)return;
   e.stopImmediatePropagation();
   if(e.code==='Escape'){e.preventDefault();close();return}
   if(e.code==='ArrowRight'&&!(e.target instanceof HTMLInputElement))select(currentIndex.current+1);
   if(e.code==='ArrowLeft'&&!(e.target instanceof HTMLInputElement))select(currentIndex.current-1);
  }
  window.addEventListener('keydown',key,true);
  return ()=>{window.removeEventListener('keydown',key,true);el.close()};
 },[close,select]);
 const attribution=id==='monopatinmonkey'?['Monkey Dancing · jhinuk','/district/monkey.txt']:id==='zonasport'?['Zapatilla Asics · Tomás Fernández Castillo','/district/details/zapatilla.txt']:null;
 return <dialog aria-label={'Archivo de '+brand.name} ref={dialog} onCancel={e=>{e.preventDefault();close()}} data-full={cut===100} className={css.negative} style={{'--house':editions[id].ink,'--accent':editions[id].accent,'--cut':cut+'%'} as CSSProperties}>
  <div className={css.compareMedia}>
   <div className={css.original} data-fit={image.aspect>1.25?'wide':'tall'}>
    {fault?<p>Esta fotografía no está disponible.</p>:
    /* The asset is a local, already compressed WebP. Preserve its native crop. */
    // eslint-disable-next-line @next/next/no-img-element
    <img key={image.image} alt={image.caption} src={image.image} draggable="false" onError={()=>fail(true)}/>}
   </div>
   <div className={css.split} aria-hidden="true"><i><ChevronsLeftRight/></i></div>
   <input aria-label="Comparar la foto y el juego" aria-valuetext={cut+' % foto, '+(100-cut)+' % juego'} type="range" min="0" max="100" step="1" value={cut} onChange={e=>slice(e.currentTarget.valueAsNumber)}
    onPointerDown={e=>{
     if(!e.currentTarget.closest('[data-rotate="true"]'))return;
     e.preventDefault();e.currentTarget.setPointerCapture(e.pointerId);
     slice(Math.round(100*pointerSpace(e.currentTarget,e.clientX,e.clientY).x/e.currentTarget.clientWidth));
    }}
    onPointerMove={e=>{
     if(!e.currentTarget.hasPointerCapture(e.pointerId)||!e.currentTarget.closest('[data-rotate="true"]'))return;
     slice(Math.max(0,Math.min(100,Math.round(100*pointerSpace(e.currentTarget,e.clientX,e.clientY).x/e.currentTarget.clientWidth))));
    }}/>
  </div>
  <div className={css.contactBar}>
   <div><span className={css.paperCount}>Archivo · {String(current+1).padStart(2,'0')} / {String(collection.length).padStart(2,'0')}</span>
    <h2>{brand.name}</h2>
   </div>
   <button onClick={close} aria-label="Cerrar archivo" autoFocus><X/></button>
  </div>
  <div className={css.sheetFoot}>
   <div className={css.captions}>
    <button aria-label="Foto anterior" onClick={()=>select(current-1)}><ChevronLeft/></button>
    <div><p aria-live="polite">{image.caption}</p><small>Desliza la línea para comparar</small></div>
    <button aria-label="Foto siguiente" onClick={()=>select(current+1)}><ChevronRight/></button>
   </div>
   <div className={css.negatives} role="group" aria-label="Fotos del proyecto">
    {collection.map((f,i)=><button key={f.image} onClick={()=>select(i)} aria-pressed={i===current} aria-label={f.caption} style={{backgroundImage:'url('+f.image+')'}}/>)}
   </div>
   <div className={css.focusModes}>
    {[['Foto',100],['Comparar',50],['Juego',0]].map(([label,v])=><button key={label} onClick={()=>slice(Number(v))} aria-pressed={v===50?cut>0&&cut<100:cut===v}>{label}</button>)}
   </div>
  </div>
  <div className={css.archiveLinks}>
   {attribution&&<a href={attribution[1]} target="_blank" rel="noopener noreferrer">{attribution[0]} · Créditos 3D</a>}
   <a href={'/proyectos/'+id} target="_blank" rel="noopener noreferrer">Ver proyecto <ArrowUpRight/></a>
  </div>
 </dialog>;
}
