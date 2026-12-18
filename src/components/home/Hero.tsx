'use client';

import { useEffect, useEffectEvent, useRef, useState, type PointerEvent } from 'react';
import { motion, useMotionValue, useSpring, useTransform, useScroll } from 'framer-motion';
import { ArrowDown, ArrowUpRight, Braces, Maximize2, Pause, Play, X, ChevronUp, RotateCcw, MessageCircle, Radio, FlipHorizontal2 } from 'lucide-react';
import * as Dialog from '@radix-ui/react-dialog';
import Link from 'next/link';
import { Screen, Receiver, Sharing } from '../showroom/Showroom';
import { defaultScreen, showroomBrief, encodeScreen, scenes, type ScreenState } from '@/lib/showroom';
import { whatsappLink } from '@/lib/stripe-links';
import styles from './Hero.module.css';
import HeroPreview, { type HeroPreviewHandle } from './HeroPreview';
import PulseGrid from './PulseGrid';
import { useStudioExperience } from './useStudioExperience';
import StudioWindowHandle from './StudioWindowHandle';
import CrtTelevision from './CrtTelevision';
import ServerAtmosphere from './ServerAtmosphere';
import { crtChannel } from './crt-channel';
import TvRemoteHost from './TvRemoteHost';
import ArcadePortal from '@/components/arcade/ArcadePortal';

export default function Hero() {
  const ref = useRef<HTMLElement>(null);
  const previewRef = useRef<HeroPreviewHandle>(null);
  const televisionTrigger = useRef<HTMLButtonElement | null>(null);
  const [screen,setScreen]=useState<ScreenState>(defaultScreen);
  const [demo,setDemo]=useState(true);
  const [blueprint, setBlueprint] = useState(false);
  const [pulsePaused, setPulsePaused] = useState(false);
  const [arcadeOpen, setArcadeOpen] = useState(false);
  const [signalOpen, setSignalOpen] = useState(false);
  useEffect(() => {
    const visibility = (event: Event) => setSignalOpen((event as CustomEvent<{ open: boolean }>).detail.open);
    window.addEventListener('latech:signal-visibility', visibility);
    return () => window.removeEventListener('latech:signal-visibility', visibility);
  }, []);
  const studio = useStudioExperience();
  const dock = useRef<HTMLDetailsElement>(null);
  const closingForSector=useRef(false);
  const loadSector=useEffectEvent(()=>{
    const scene=scenes.find(key=>window.location.hash==='#'+key);
    if(!scene)return;
    if(dock.current)dock.current.open=false;
    if(studio.expanded)closingForSector.current=true;
    studio.resetView();
    setDemo(true);
    setScreen({...defaultScreen,scene});
    requestAnimationFrame(()=>{
      if(window.innerWidth<768 || window.innerHeight<550) ref.current?.querySelector('[data-live-preview]')?.scrollIntoView({block:'center',behavior:'smooth'});
      else if(window.scrollY>80)window.scrollTo({top:0,behavior:'smooth'});
    });
  });
  const showing = demo && !studio.browsing && !studio.teletext && !studio.photo && studio.page==='home';
  useEffect(()=>{
    const sector=()=>loadSector();
    sector();
    window.addEventListener('hashchange',sector);
    return ()=>window.removeEventListener('hashchange',sector);
  },[]);
  const interested=showing && screen.side!=='cover'?screen.scene:undefined;
  useEffect(()=>{window.dispatchEvent(new Event('latech:interest'))},[interested]);
  const flipped = showing && screen.side==='back';

  useEffect(()=>{
    function dismiss(event:globalThis.PointerEvent) {
      const current=dock.current;
      if (!current?.open || !(event.target instanceof Element) || current.contains(event.target) || document.querySelector('[role="dialog"][data-state="open"]')) return;
      current.open=false;
    }
    document.addEventListener('pointerdown',dismiss);
    return ()=>document.removeEventListener('pointerdown',dismiss);
  },[]);
  function openStudio(page:'home'|'projects'='home',keyboard=false) {
    if (dock.current) dock.current.open=false;
    setDemo(false);
    studio.setBrowsing(false);studio.setPhoto(null);studio.setTeletext(false);
    if (previewRef.current) previewRef.current.navigate(page,keyboard);else studio.navigate(page);
  }
  function returnToDemo(){
    if (dock.current) dock.current.open=false;
    studio.setBrowsing(false);studio.setPhoto(null);studio.setTeletext(false);studio.navigate('home');
    setDemo(true);
  }
  function change(v:ScreenState) {
    setScreen(v);
    if (v.side!==screen.side) requestAnimationFrame(()=>{
      const view=studio.expanded ? document.querySelector<HTMLElement>('[data-studio-window]'):ref.current;
      const button=view?.querySelector<HTMLButtonElement>(v.side==='back'?'[data-receiver] button':'[data-live-preview] button');
      button?.focus({preventScroll:true});
      if(!studio.expanded && window.innerWidth<768 && v.side!=='cover'){
        const glass = ref.current?.querySelector<HTMLElement>('[data-crt-television]');
        const safe = document.querySelector<HTMLElement>('nav[aria-label="Contacto rápido"]')?.getBoundingClientRect().top || innerHeight;
        if(!glass)return;
        const {top,width}=glass.getBoundingClientRect();
        // Keep the receiver, controls and booking action above the contact strip.
        const panel = Math.max(innerHeight < 611 ? 262 : 286,width/1.1) + 229;
        const shift = Math.min(top-102,Math.max(0,top+panel-safe));
        if(shift>9) window.scrollBy({top:shift,behavior:'smooth'});
      }
    });
  }
  const pointerX = useMotionValue(0);
  const pointerY = useMotionValue(0);
  const x = useSpring(pointerX, { stiffness: 90, damping: 22 });
  const y = useSpring(pointerY, { stiffness: 90, damping: 22 });
  const lightTransform = useTransform(() => `translate3d(${x.get()}px, ${y.get()}px, 0)`);
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] });
  const backgroundTransform = useTransform(scrollYProgress, [0, 1], ['translateY(0px)', 'translateY(110px)']);
  const tilt = useTransform(scrollYProgress, [0,.48,1], [0,1,1]);
  const camera = useTransform(()=> 'perspective(1200px) rotateY('+(1-tilt.get())*(x.get()*.005-15)+'deg) rotateX('+y.get()*-.006+'deg) rotateZ('+(-3+tilt.get()*3)+'deg) scale('+(1+tilt.get()*.08)+')');
  const warmColor = useTransform(scrollYProgress, [0, .45, 1], ['#52d9f5', '#52d9f5', '#f3f6fa']);
  function onPointerMove(event: PointerEvent<HTMLElement>) {
    if (event.pointerType !== 'mouse' || !window.matchMedia('(hover: hover) and (pointer: fine)').matches) return;
    if ((event.target as HTMLElement).closest('[data-live-preview], [data-crt-controls]')) { pointerX.set(0); pointerY.set(0); return; }
    const bounds = event.currentTarget.getBoundingClientRect();
    pointerX.set(event.clientX - bounds.left - bounds.width / 2);
    pointerY.set(event.clientY - bounds.top - bounds.height / 2);
  }
  return (
    <section ref={ref} data-interested={interested} className={styles.hero} data-transmission={showing?screen.scene:"studio"} data-flipped={flipped} aria-labelledby="hero-title" onPointerMove={onPointerMove} onPointerLeave={() => { pointerX.set(0); pointerY.set(0); }}>
      <ServerAtmosphere paused={pulsePaused || studio.expanded || arcadeOpen || signalOpen} />
      <motion.div className={styles.grid} aria-hidden="true" style={{ transform: backgroundTransform }}><PulseGrid paused={pulsePaused || studio.expanded || arcadeOpen || signalOpen} /></motion.div>
      <motion.div className={styles.light} aria-hidden="true" style={{ transform: lightTransform }} />
      <div className={`site-container ${styles.meta}`}><span className={styles.desktopHidden}>ESTUDIO DIGITAL INDEPENDIENTE</span><button type="button" className={styles.pulseControl} aria-label={pulsePaused ? 'Activar pulso de la cuadrícula' : 'Pausar pulso de la cuadrícula'} aria-pressed={!pulsePaused} onClick={() => setPulsePaused(value => !value)}>{pulsePaused ? <Play size={11} /> : <Pause size={11} />}<span>PULSO {pulsePaused ? 'OFF' : 'ON'}</span></button></div>
      <div className={`site-container ${styles.composition}`}>
        <div className={styles.copy}>
          <p className={styles.motto}><span className="status-dot" aria-hidden="true" /><span>En diseño y SEO, nadie nos gana.</span></p>
          <h1 id="hero-title" tabIndex={-1} className={styles.heading}><span className={styles.lead}>Diseño web.</span>{' '}Rompe{' '}<br /><motion.span style={{ color: warmColor }} className={styles.warm}>el molde<span className={styles.fullStop}>.</span></motion.span></h1>
          <p className={styles.description}><span className={styles.phoneIntro}>{flipped?'Así recibiría el negocio tu selección.':!showing?'Cambia de canal y explora Latech Studio.':screen.side==='cover'?'Elige un sector y prueba la tele.':'Toca cada ficha para cambiar tu selección.'}</span><span className={styles.desktopIntro}>{flipped?'Así llegaría la consulta a tu equipo. ¿Qué te gustaría que pudieran hacer tus clientes?':!showing?'Explora el estudio con los mandos de la tele. Cambia de canal para descubrir lo que se esconde detrás de la pantalla.':screen.side==='cover'?'Prueba el catálogo de la tele. Elige dos opciones y dale la vuelta para ver qué recibe el negocio.':'Pulsa cada ficha para cambiar tu selección y elige cuándo te gustaría ir. Gira la tele para ver la consulta.'}</span></p>
          <div className={styles.actions}>
            <Link href={flipped?'/propuesta#'+screen.scene:'/proyectos'} className={styles.primary}>{flipped?'Ver presupuesto':'Ver proyectos'} <ArrowUpRight size={19} /></Link>
            <a href={whatsappLink(interested ? showroomBrief(interested) : 'Hola, Latech. Me gustaría hablar de mi web.')} className={styles.whatsapp} target="_blank" rel="noopener noreferrer"><MessageCircle size={18} /> Hablemos por WhatsApp</a>
          </div>
        </div>
        <div className={styles.visual}><h2 className="sr-only">Latech Studio</h2>
          <div className={styles.visualCaption}><span className={styles.desktopHidden}>LA MISMA MARCA. OTRO MUNDO.</span><span>{showing ? (flipped ? "AL OTRO LADO" : "LATECH TV") : "LATECH STUDIO"}</span></div>
          <div className={styles.orbitLines} aria-hidden="true"><i /><i /><i /></div>
          <motion.div className={`${styles.artwork} ${blueprint ? styles.blueprint : ''}`} style={{ transform: camera }}>
            <div className={styles.rotor} data-reverse={flipped}>
            <div className={styles.front} inert={flipped}>
            <div className={styles.backPlate} aria-hidden="true" /><div className={styles.middlePlate} aria-hidden="true" />
            <CrtTelevision channel={studio.photo?{key:'photo',number:'LIVE',label:'Vuestro momento',tone:'amber'}:studio.teletext?{key:'teletext',number:'P100',label:'Latech Text',tone:'green'}:crtChannel(studio.page, studio.browsing, studio.project, studio.settings.accent)} paused={pulsePaused || studio.expanded || arcadeOpen || signalOpen} onNavigate={(page, keyboard) => openStudio(page,keyboard)} onExpand={trigger => { televisionTrigger.current = trigger; studio.setExpanded(true); }}>
              <div className={styles.browser} onFocus={() => { pointerX.set(0); pointerY.set(0); }}>{showing ? <Screen state={screen} change={change} active={!studio.expanded && !arcadeOpen && !signalOpen} paused={pulsePaused}/> : <HeroPreview navigationRef={previewRef} blueprint={blueprint} studio={studio} active={!studio.expanded} />}</div>
            </CrtTelevision>
            </div>
            <div className={styles.endCap} aria-hidden="true" />
            <div className={styles.rearPanel} inert={!flipped}>
              {showing && <Receiver state={screen} change={change}/>}
            </div>
            </div>
            
          </motion.div>
          <div className={styles.previewDock} data-crt-controls>
          <button type="button" className={styles.consoleHint} onClick={()=>showing?change({...screen,side:flipped?'compare':'back'}):returnToDemo()}>{showing ? <FlipHorizontal2 size={16}/> : <Radio size={16}/>}<span>{showing ? (flipped?'Ver la otra cara':'Girar la tele'):'Volver a la demo'}</span></button>
          <details ref={dock} className={styles.toolsMenu} onToggle={event => { if (event.currentTarget.open && !matchMedia('(max-height:550px) and (orientation:landscape)').matches) event.currentTarget.scrollIntoView({ block: 'end', behavior: 'smooth' }); }} onKeyDown={event => { if (event.key === 'Escape') { event.currentTarget.open = false; event.currentTarget.querySelector('summary')?.focus(); } }}>
            <summary>Canales y mando <ChevronUp size={14} /></summary>
            <div className={styles.toolsPanel}>
              <div className={styles.toolsHeading}><span>Tu televisión</span><button type="button" aria-label="Cerrar herramientas" onClick={event => { const details = event.currentTarget.closest('details'); details?.removeAttribute('open'); details?.querySelector('summary')?.focus(); }}><X size={16} /></button></div>
              <button className={styles.studioLink} type="button" onClick={()=>showing?openStudio():returnToDemo()}>{showing?'Explorar Latech Studio':'Volver a la demo'} <ArrowUpRight size={14}/></button>
              <TvRemoteHost studio={studio} onTune={()=>{setDemo(false); if(dock.current)dock.current.open=false}} />{process.env.NEXT_PUBLIC_LATECH_PREVIEW==='1'&&<p className={styles.mobileHelp}>En la vista local puedes usar el enlace del mando en otra pestaña.</p>}
              <div className={styles.extraTools}>
                <button type="button" className={styles.viewToggle} aria-pressed={blueprint} onClick={() => {openStudio(); setBlueprint(value => !value)}}><Braces size={15} />{blueprint ? 'Volver al diseño' : 'Ver estructura'}</button>
                <button type="button" className={styles.viewToggle} onClick={event => { event.currentTarget.closest('details')?.removeAttribute('open'); window.scrollTo({ top: 0, behavior: 'instant' }); document.getElementById('hero-title')?.focus({ preventScroll: true }); window.dispatchEvent(new Event('latech:replay-intro')); }}><RotateCcw size={14} />Repetir entrada</button>
              </div>
            </div>
          </details>
          <div className={styles.previewTools}>
            <Dialog.Root open={studio.expanded} onOpenChange={studio.setExpanded}><Dialog.Trigger className={styles.expand} aria-label="Ampliar Latech Studio"><Maximize2 size={15} /></Dialog.Trigger><Dialog.Portal><Dialog.Overlay className={styles.previewOverlay} /><Dialog.Content data-studio-window className={styles.previewDialog} onCloseAutoFocus={event => { const trigger = televisionTrigger.current; televisionTrigger.current = null; if(closingForSector.current){closingForSector.current=false;event.preventDefault();document.getElementById('hero-title')?.focus({preventScroll:true});return;} if (trigger?.checkVisibility()) { event.preventDefault(); trigger.focus({ preventScroll: true }); } }}><div className={styles.previewDialogHeader}><Dialog.Title>Latech Studio</Dialog.Title><StudioWindowHandle /><Dialog.Close aria-label="Volver a la web"><X size={19} /></Dialog.Close></div><Dialog.Description className="sr-only">Explora, crea tu marca y juega. La barra superior permite mover la ventana con el ratón o las flechas del teclado. Escape vuelve a la web.</Dialog.Description>{showing ? <div className={styles.bigScreen}><div className={styles.bigRotor} data-reverse={flipped}>
                <div className={styles.bigFront} inert={flipped}><Screen state={screen} change={change} paused={pulsePaused}/></div>
                <div className={styles.bigBack} inert={!flipped}><Receiver state={screen} change={change}/></div>
              </div></div> : <HeroPreview blueprint={false} expanded studio={studio} />}</Dialog.Content></Dialog.Portal></Dialog.Root>
          </div>
          </div>
          {showing && screen.side!=='cover' && <div className={styles.sendLine}><Link href={'/demo/'+encodeScreen(screen)}>Quiero esto para mi negocio <ArrowUpRight size={16}/></Link><Sharing state={screen} key={encodeScreen(screen)}/></div>}
        </div>
      </div>
      <div className={`site-container ${styles.baseline}`}><a href="#proyectos"><ArrowDown size={17} /><span>SIGUE AL DISTRITO</span></a><span>PUEBLA DE LA CALZADA · BADAJOZ</span><span>DISEÑO · DESARROLLO · SEO</span></div>
      <ArcadePortal onActiveChange={setArcadeOpen} />
    </section>
  );
}
