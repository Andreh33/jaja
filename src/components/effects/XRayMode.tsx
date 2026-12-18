'use client';

import { useEffect, useRef, useState, type CSSProperties } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { X, Layers, RotateCcw, ArrowLeft, ArrowRight, ArrowUp, ArrowDown, List, ArrowDownToLine } from 'lucide-react';
import styles from './XRayMode.module.css';

type Marker = { type: 'text'|'visual'|'action'; x: number; y: number; w: number; h: number };
type Layer = { node: HTMLElement; label: string; tag: string; markers: Marker[]; actions: number; visuals: number };

function describe(section: HTMLElement, index: number): Layer {
  const box = section.getBoundingClientRect();
  const heading = section.querySelector<HTMLElement>('h1, h2, h3');
  // The district has its own layer inside the section introducing it.
  const scene = section.getAttribute('aria-roledescription')==='Calle de proyectos' ? 'Calle interactiva' : null;
  const label = (scene || heading?.innerText || section.getAttribute('aria-label') || 'Sección ' + (index + 1)).replace(/([.?!])(?=[A-ZÁÉÍÓÚ])/g,'$1 ').replace(/\s+/g,' ').trim().slice(0,84);
  const markers: Marker[] = [];
  let visuals = 0, actions = 0;
  for (const element of section.querySelectorAll('h1,h2,h3,p,a,button,video,img,canvas,svg,form,input')) {
    if (element.closest('[inert],[hidden],[aria-hidden=true]:not([data-aria-hidden])')) continue;
    const rect = element.getBoundingClientRect();
    if (!rect.width || !rect.height) continue;
    const type = element.matches('video,img,canvas,svg') ? 'visual' : element.matches('a,button,form,input') ? 'action' : 'text';
    if (type === 'visual') visuals++;
    if (type === 'action') actions++;
    if (markers.length < 70) markers.push({
      type, x: (rect.left-box.left)*100 / box.width, y:(rect.top-box.top)*60 / box.height,
      w: Math.max(2, rect.width*100/box.width), h: Math.max(.8, rect.height*60/box.height),
    });
  }
  return { node: section, label, markers, actions, visuals, tag: section.tagName.toLowerCase() };
}

const start = { x: 63, z: -24 };
const pad = (i: number) => String(i).padStart(2, '0');

export default function XRayMode({ open, onClose }: { open: boolean; onClose: () => void }) {
  const [layers, setLayers] = useState<Layer[]>([]);
  const [list, setList] = useState(false);
  const [selected, setSelected] = useState(0);
  const [depth, setDepth] = useState(82);
  const stage = useRef<HTMLDivElement>(null);
  const outline=useRef<HTMLOListElement>(null);
  const returnFocus = useRef<HTMLElement | null>(null);
  const target = useRef<HTMLElement | null>(null);
  const rotation = useRef(start);
  const pointer = useRef<{ id: number; x: number; y: number } | null>(null);
  const active = layers[selected];

  useEffect(() => {
    if (!open) return;
    let cancelled = false;
    const inspect = () => {
      const area = document.querySelector<HTMLElement>('main');
      if (!area || cancelled) return;
      const sections = Array.from(area.querySelectorAll<HTMLElement>('section'))
        .filter(node => node.offsetWidth && node.offsetHeight && !node.closest('[inert],[hidden],.escape-overlay,[data-live-preview]'));
      const measured = (sections.length ? sections : [area]).map(describe);
      setLayers(measured);
      setSelected(index => Math.min(index, measured.length-1));
    };
    const frame = requestAnimationFrame(inspect);
    let resize: number;
    const resized = () => { cancelAnimationFrame(resize); resize = requestAnimationFrame(inspect); };
    window.addEventListener('resize',resized);
    return () => { cancelled = true; pointer.current = null; window.removeEventListener('resize',resized); cancelAnimationFrame(frame); cancelAnimationFrame(resize); };
  }, [open]);

  useEffect(()=>{
    if(!list||!outline.current)return;
    const panel=outline.current;
    const active=panel.querySelector<HTMLButtonElement>('[aria-pressed=true]');
    if(!active)return;
    const row=active.getBoundingClientRect();
    const viewport=panel.getBoundingClientRect();
    if(row.top<viewport.top)panel.scrollTop+=row.top-viewport.top;
    else if(row.bottom>viewport.bottom)panel.scrollTop+=row.bottom-viewport.bottom;
  },[selected,list,layers]);

  function turn(x: number, z: number) {
    rotation.current = { x: Math.max(15, Math.min(83, rotation.current.x + x)), z: rotation.current.z + z };
    if (stage.current) stage.current.style.transform = `translate(-50%,-50%) rotateX(${rotation.current.x}deg) rotateZ(${rotation.current.z}deg)`;
  }
  function visit() {
    target.current = active.node;
    onClose();
  }
  function advance(by: number) {
    if (!layers.length) return;
    setSelected(value => (value + by + layers.length) % layers.length);
  }

  return <Dialog.Root open={open} onOpenChange={value => { if (!value) onClose(); }}>
    <Dialog.Portal>
      <Dialog.Overlay className={styles.overlay}/>
      <Dialog.Content className={styles.xray}
        onOpenAutoFocus={() => { returnFocus.current = document.activeElement instanceof HTMLElement ? document.activeElement : null; }}
        onCloseAutoFocus={event => {
          event.preventDefault();
          const node = target.current;
          target.current=null;
          if (!node?.isConnected) { if (returnFocus.current?.isConnected) returnFocus.current.focus({ preventScroll: true }); return; }
          requestAnimationFrame(() => {
            const focus = node.querySelector<HTMLElement>('h1,h2,h3') || node;
            if (!focus.hasAttribute('tabindex')) {
              focus.setAttribute('tabindex','-1');
              focus.addEventListener('blur', () => focus.removeAttribute('tabindex'), { once: true });
            }
            focus.focus({ preventScroll: true });
            window.scrollTo({ top: window.scrollY + node.getBoundingClientRect().top - 95, behavior:'smooth' });
          });
        }}
        onKeyDown={event => {
          if (event.target instanceof HTMLInputElement) return;
          const keys: Record<string,()=>void> = { ArrowUp: () => advance(-1), ArrowDown: () => advance(1), ArrowLeft: () => turn(0,-12), ArrowRight: () => turn(0,12) };
          if (keys[event.key]) { event.preventDefault(); keys[event.key](); }
        }}>
        <div className={styles.top}>
          <div>
            <Dialog.Title>Rayos X</Dialog.Title>
            <Dialog.Description>Gira la web con el dedo o el ratón. Elige una capa y descubre cómo está hecha.</Dialog.Description>
          </div>
          <button type="button" className={styles.view} aria-pressed={list} onClick={() => setList(value => !value)}>
            {list ? <Layers size={17}/> : <List size={17}/>} {list ? 'Ver capas' : 'Ver lista'}
          </button>
          <Dialog.Close aria-label="Cerrar Rayos X"><X size={20}/></Dialog.Close>
        </div>
        <div className={styles.workspace}>
          <div className={styles.stage} hidden={list}
            onPointerDown={event => {
              if (!event.isPrimary || event.button) return;
              pointer.current = { id:event.pointerId, x:event.clientX, y:event.clientY };
              event.currentTarget.setPointerCapture(event.pointerId);
            }}
            onPointerMove={event => {
              const previous = pointer.current;
              if (!previous || previous.id !== event.pointerId) return;
              turn((event.clientY-previous.y)*.25,(event.clientX-previous.x)*.42);
              pointer.current = { id:event.pointerId, x:event.clientX, y:event.clientY };
            }}
            onLostPointerCapture={() => { pointer.current = null; }}>
            <div className={styles.stack} ref={stage} aria-hidden="true">
              {layers.map((layer, i) => <div key={i} className={styles.sheet} data-active={selected===i}
                style={{ '--i': i, '--z': (1 - 2*i / Math.max(1,layers.length-1)) * depth / 100 } as CSSProperties}>
                <span>{pad(i+1)} / &lt;{layer.tag}&gt;</span>
                <svg viewBox="0 0 100 60" preserveAspectRatio="none">
                  {layer.markers.map((mark, m) => <rect key={m} x={mark.x} y={mark.y} width={mark.w} height={mark.h} rx=".4" data-type={mark.type}/>)}
                </svg>
              </div>)}
            </div>
            <span className={styles.axis}>X&nbsp; / &nbsp;Y&nbsp; / &nbsp;Z</span>
            <div className={styles.glow} aria-hidden />
          </div>
          <ol ref={outline} className={styles.list} hidden={!list}>
            {layers.map((layer, i) => <li key={i}><button type="button" aria-pressed={i===selected} onClick={()=>setSelected(i)}><span>{pad(i+1)}</span> {layer.label}</button></li>)}
          </ol>
          <section className={styles.info}>
            <div className={styles.track}>
              <span>CAPA &nbsp; {pad(selected+1)} / {pad(layers.length)}</span>
              <button onClick={()=>advance(-1)} aria-label="Capa anterior"><ArrowUp size={18}/></button>
              <button onClick={()=>advance(1)} aria-label="Capa siguiente"><ArrowDown size={18}/></button>
            </div>
            {active && <div key={selected} className={styles.metadata} aria-live="polite">
              <h3>{active.label}</h3>
              <p><i/> {active.actions} {active.actions === 1 ? 'control' : 'controles'} <i/> {active.visuals} {active.visuals === 1 ? 'recurso visual' : 'recursos visuales'}</p>
              <button onClick={visit}><ArrowDownToLine size={17}/> Ir a esta sección</button>
            </div>}
            <div className={styles.tools} hidden={list}>
              <label>Separación <input aria-label="Separación entre capas" value={depth} min={10} max={100} type="range" onChange={event => setDepth(Number(event.target.value))}/></label>
              <div>
                <button aria-label="Girar a la izquierda" onClick={()=>turn(0,-15)}><ArrowLeft size={18}/></button>
                <button aria-label="Girar a la derecha" onClick={()=>turn(0,15)}><ArrowRight size={18}/></button>
                <button aria-label="Inclinar hacia arriba" onClick={()=>turn(-10,0)}><ArrowUp size={18}/></button>
                <button aria-label="Inclinar hacia abajo" onClick={()=>turn(10,0)}><ArrowDown size={18}/></button>
                <button aria-label="Restablecer perspectiva" onClick={()=>{rotation.current=start;turn(0,0);setDepth(82);}}><RotateCcw size={17}/></button>
              </div>
            </div>
          </section>
        </div>
      </Dialog.Content>
    </Dialog.Portal>
  </Dialog.Root>;
}
