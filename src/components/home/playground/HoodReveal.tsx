'use client';
import * as Dialog from '@radix-ui/react-dialog';
import { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowLeft, ArrowRight, ArrowUpRight, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import { animateSpecimen, defaultCurrent, type Current, type Specimen } from '@/app/(es)/lab/eco/sea';
import styles from './HoodReveal.module.css';

const dials = [
  { id: 'force', name: 'Impulso', min: 18, max: 84, step: 1 },
  { id: 'drag', name: 'Resistencia', min: 3, max: 14, step: .5 },
  { id: 'pulse', name: 'Pulso', min: 1, max: 6, step: .1 },
] as const;

export default function HoodReveal({ open, onClose }: { open:boolean; onClose:()=>void }) {
  const returnFocus=useRef<HTMLElement|null>(null);

  const [values,setValues]=useState<Current>(defaultCurrent);
  const [bones,setBones]=useState(false);
  const specimen=useRef<Specimen>({ settings:defaultCurrent,target:.5,bones:false });
  const drag=useRef<number|null>(null);
  useEffect(()=>{
    specimen.current.settings=values;
    specimen.current.bones=bones;
  },[values,bones]);
  const draw=useCallback((canvas:HTMLCanvasElement|null)=>{
    if(canvas)return animateSpecimen(canvas,()=>specimen.current);
  },[]);

  function point(canvas:HTMLCanvasElement, clientX:number){
    const box=canvas.getBoundingClientRect();
    if(box)specimen.current.target=Math.min(.76,Math.max(.24,(clientX-box.left)/box.width));
  }
  function turn(){
    specimen.current.target=specimen.current.target>=.5?.24:.76;
  }
  function change(id:keyof Current,num:number){setValues(prev=>({...prev,[id]:num}));}
  function reset(){
    specimen.current.target=.5;
    setBones(false);setValues(defaultCurrent);
  }
  return <Dialog.Root open={open} onOpenChange={value=>{if(!value)onClose();}}>
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay}/>
      <Dialog.Content className={styles.lab}
        onOpenAutoFocus={event=>{
          returnFocus.current=document.activeElement instanceof HTMLElement ? document.activeElement:null;
          event.preventDefault();
          requestAnimationFrame(()=>document.getElementById('jelly-lab-title')?.focus({preventScroll:true}));
        }}
        onCloseAutoFocus={event=>{event.preventDefault();if(returnFocus.current?.isConnected)returnFocus.current.focus({preventScroll:true});}}>
        <header className={styles.header}>
          <div><p>Latech Lab / ECO</p><Dialog.Title id="jelly-lab-title" tabIndex={-1}>Abre el capó</Dialog.Title></div>
          <Dialog.Close aria-label="Cerrar el capó"><X size={21}/></Dialog.Close>
        </header>
        <div className={styles.grid}>
          <div className={styles.dish}>
            <canvas ref={draw} aria-hidden
              onPointerDown={event=>{
                if(!event.isPrimary||event.button)return;
                drag.current=event.pointerId;event.currentTarget.setPointerCapture(event.pointerId);
                point(event.currentTarget,event.clientX);
              }}
              onPointerMove={event=>{if(drag.current===event.pointerId)point(event.currentTarget,event.clientX);}}
              onLostPointerCapture={()=>{drag.current=null;}}
            />
            <span className={styles.id}>01 / AURELIA</span>
            <span className={styles.nodes}>{bones?'120 NODOS':'EN VIVO'}</span>
            <div className={styles.handles}>
              <button type="button" aria-pressed={bones} onClick={()=>setBones(!bones)}>{bones?'Ocultar nodos':'Ver nodos'}</button>
              <button type="button" onClick={turn}><ArrowLeft size={14}/> Cambiar rumbo <ArrowRight size={14}/></button>
            </div>
          </div>
          <div className={styles.panel}>
            <Dialog.Description>Esta medusa nada en «El fantasma de ayer». Arrástrala de lado a lado y cambia la fuerza con la que persigue la línea naranja.</Dialog.Description>
            <div className={styles.controls}>
              {dials.map(({id,name,min,max,step})=><label key={id}>{name}
                <input type="range" min={min} max={max} step={step} value={values[id]}
                  aria-label={name} onChange={event=>change(id,Number(event.target.value))}/>
                <output>{values[id].toFixed(id==='force'?0:1)}</output>
              </label>)}
            </div>
            <div className={styles.source}>
              <div><span>sea.ts</span><button type="button" aria-label="Restablecer valores originales" onClick={reset}><RotateCcw size={14}/> Restablecer</button></div>
              <code>
                <span>const </span>pulso = Math.sin(t * <b>{values.pulse.toFixed(1)}</b>)<br/>
                <span>const </span>freno = Math.exp(-<b>{values.drag.toFixed(1)}</b> * dt)<br/>
                vx = (vx + (meta - x) * dt * <b>{values.force}</b>) * freno<br/>
                x += vx * dt
              </code>
            </div>
            <p className={styles.note}>Cada tentáculo sigue al cuerpo con un pequeño retraso. Activa los nodos para ver cómo se propaga el movimiento.</p>
            <Link href="/lab/eco" onClick={onClose}>Jugar a El fantasma de ayer <ArrowUpRight size={18}/></Link>
          </div>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
