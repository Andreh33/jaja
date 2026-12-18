'use client';
import { useEffect, useRef, useState, type MutableRefObject } from 'react';
import LocalArcadeControls, { useTouchPad } from './LocalArcadeControls';
import { consumeInput, type RemoteInput } from '@/lib/arcade-peer';
import { newPlatformWorld, setPlatformCoop, stepPlatform, PLATFORM_HEIGHT, PLATFORM_WIDTH } from '@/lib/platform-engine';
import styles from './Arcade.module.css';
import {playArcadeSound} from '@/lib/arcade-audio';
import {arcadeFrameProbe,recordArcade} from '@/lib/arcade-diagnostics';
const CROPS = [[49,87,298,339],[440,102,350,328],[854,70,355,340],[58,536,324,290],[508,493,287,322],[918,498,270,311],[80,890,275,270],[405,943,437,215],[883,850,338,332]];
export default function PlatformGame({ remote, pairedSecond = false,pauseSignal=0,onFinished,onRestart }: { remote: MutableRefObject<[RemoteInput, RemoteInput]>; pairedSecond?: boolean;pauseSignal?:number;onFinished?:()=>void;onRestart?:()=>void }) {
  const canvas = useRef<HTMLCanvasElement>(null); const world = useRef(newPlatformWorld()); const keyboard = useRef<[number,number]>([0,0]);
  const touch=useTouchPad();
  const [localCoop, setCoop] = useState(pairedSecond);const coop=pairedSecond||localCoop; const coopRef = useRef(coop);
  const [hud, setHud] = useState(()=>({ score: 0, lives: 3, level: 1, title: newPlatformWorld().title, state: 'playing', combo: 0, waiting: false, relics: 0, totalRelics: 4, dashes: [true], time: 0 }));
  const [paused, setPaused] = useState(false); const pausedRef = useRef(false); const [artError, setArtError] = useState(false);
  const [loading, setLoading] = useState(true); const [intro, setIntro] = useState(true); const introRef = useRef(true);
  useEffect(() => { pausedRef.current = paused; }, [paused]);
  const previousPause=useRef(pauseSignal);useEffect(()=>{if(previousPause.current!==pauseSignal)setPaused(true);previousPause.current=pauseSignal;},[pauseSignal]);
  useEffect(()=>{if(hud.state==='dead'||hud.state==='complete'&&hud.level===4)onFinished?.();},[hud.state,hud.level,onFinished]);
  useEffect(() => { coopRef.current = coop; setPlatformCoop(world.current, coop); keyboard.current = [0,0]; }, [coop]);
  useEffect(() => {
    introRef.current = intro;
    if (!intro || loading || artError || paused) return;
    const timeout = setTimeout(() => setIntro(false), 1200);
    return () => clearTimeout(timeout);
  }, [intro, loading, artError, paused]);
  useEffect(() => {
    if (!loading && !intro && !paused && hud.state==='playing') canvas.current?.focus({preventScroll:true});
  }, [intro, loading, paused, hud.state]);
  useEffect(() => {
    const element = canvas.current; const ctx = element?.getContext('2d'); if (!element || !ctx) return;
    let frame = 0; let disposed = false; let last = performance.now(); let accumulator = 0; let lastHud = 0; let heard=0; const probe=arcadeFrameProbe('platform');
    const backdrops = [1,2,3,4].map(level => { const image = new Image(); image.src = `/arcade/platform-world${level === 1 ? '' : `-${level}`}.webp`; return image; });
    const sprites = new Image(); sprites.src = '/arcade/platform-sprites.webp';
    const mapping: Record<string, [number,number]> = { KeyA:[0,1],KeyD:[0,2],Space:[0,4],KeyW:[0,4],ShiftLeft:[0,8],KeyF:[0,16],ArrowLeft:[1,1],ArrowRight:[1,2],ArrowUp:[1,4],ShiftRight:[1,8],ArrowDown:[1,16] };
    const down = (event: KeyboardEvent) => {
      if (event.target instanceof HTMLElement && event.target.closest('button,a,input,select,textarea,[contenteditable=true]')) return;
      const key = mapping[event.code]; if (key) { event.preventDefault(); keyboard.current[coopRef.current ? key[0] : 0] |= key[1]; }
      if (event.code === 'KeyP' && !event.repeat) setPaused(value => !value);
    };
    const up = (event: KeyboardEvent) => { const key = mapping[event.code]; if (key) { event.preventDefault(); keyboard.current[coopRef.current ? key[0] : 0] &= ~key[1]; } };
    const blur = () => { keyboard.current = [0,0]; if (document.hidden) setPaused(true); };
    window.addEventListener('keydown',down); window.addEventListener('keyup',up); window.addEventListener('blur',blur); document.addEventListener('visibilitychange',blur);
    const sprite = (index: number, x: number, y: number, width: number, height: number, flip = false) => {
      const [sx,sy,sw,sh] = CROPS[index]; ctx.save(); if (flip) { ctx.translate(x+width,y); ctx.scale(-1,1); x=0; y=0; }
      ctx.drawImage(sprites,sx,sy,sw,sh,x,y,width,height); ctx.restore();
    };
    function draw(now: number) {
      if (disposed) return;probe(now); const elapsed = Math.min((now-last)/1000,.05); last=now; const w=world.current; const context=ctx!;
      if (!pausedRef.current && !introRef.current && !document.hidden) {
        accumulator+=elapsed;
        while(accumulator>=1/120) { stepPlatform(w,[keyboard.current[0]|touch.read()|consumeInput(remote.current[0],now),keyboard.current[1]|consumeInput(remote.current[1],now)],1/120); accumulator-=1/120; }
      } else accumulator=0;
      context.clearRect(0,0,PLATFORM_WIDTH,PLATFORM_HEIGHT);
      const pan=w.camera*.025;
      context.drawImage(backdrops[Math.min(3,w.level-1)],-pan%100-50,-25,1224,640);
      context.fillStyle='rgba(3,15,30,.09)'; context.fillRect(0,0,1024,576);
      for(let n=0;n<9;n++){const t=w.time*.3+n*2.1;context.save();context.translate((n*173+Math.sin(t)*40-w.camera*.13+2048)%1080,((w.time*18+n*71)%610)-20);context.rotate(t);context.fillStyle=n%3?'#d3da8677':'#e5ae6677';context.beginPath();context.ellipse(0,0,5,2,0,0,Math.PI*2);context.fill();context.restore();}
      if(w.eventId<heard)heard=0;for(const event of w.events)if(event.id>heard){playArcadeSound(event.kind);heard=event.id;}
      context.save(); context.translate(-w.camera,0);
      for(const [i,p] of w.platforms.entries()) {
        if(p.x+p.w<w.camera-100||p.x>w.camera+1100) continue;
        if(p.spring) {context.fillStyle='#233b4c';context.fillRect(p.x,p.y+5,p.w,9);context.strokeStyle='#ffe1a7';context.lineWidth=3;context.beginPath();for(let n=0;n<7;n++){const x=p.x+6+n*6,y=p.y+(n%2?-8:4);if(n===0)context.moveTo(x,y);else context.lineTo(x,y);}context.stroke();context.fillStyle='#ff9664';context.fillRect(p.x-3,p.y-10,p.w+6,5);}
        else if(p.brick) {for(let x=p.x;x<p.x+p.w;x+=34) sprite(6,x,p.y,Math.min(35,p.x+p.w-x),35);if(p.baseY!==undefined){context.strokeStyle='#a9f4ed88';context.lineWidth=2;context.beginPath();context.moveTo(p.x+8,p.y+38);context.lineTo(p.x+p.w-8,p.y+38);context.stroke();}}
        else {
          for(let x=p.x;x<p.x+p.w;x+=108) sprite(7,x-1,p.y-8,Math.min(112,p.x+p.w-x+2),75);
        }
        if(p.checkpoint) {
          const active=i<=w.checkpoint; context.strokeStyle=active?'#77ffe6':'#fff2b0'; context.lineWidth=3;
          context.beginPath();context.moveTo(p.x+30,p.y);context.lineTo(p.x+30,p.y-66);context.stroke();
          context.fillStyle=active?'#55eacb':'#ffc861';context.beginPath();context.moveTo(p.x+32,p.y-66);context.lineTo(p.x+65,p.y-55);context.lineTo(p.x+32,p.y-43);context.fill();
        }
      }
      for(const coin of w.coins) if(!coin.taken&&coin.x>w.camera-40&&coin.x<w.camera+1060) sprite(5,coin.x-12,coin.y-14+(Math.sin(w.time*4+coin.x)*3),24,28);
      for(const core of w.cores) if(!core.taken&&core.x>w.camera-40&&core.x<w.camera+1060) {
        context.save();context.translate(core.x,core.y);context.rotate(w.time);context.shadowColor='#6ceaff';context.shadowBlur=18;context.fillStyle='#95f7ff';context.fillRect(-10,-10,20,20);context.strokeStyle='#ffffff';context.strokeRect(-6,-6,12,12);context.restore();
      }
      for(const relic of w.relics) if(!relic.taken&&relic.x>w.camera-40&&relic.x<w.camera+1060){context.save();context.translate(relic.x,relic.y+(Math.sin(w.time*3)*5));context.rotate(Math.PI/4);context.shadowColor='#ffa6f2';context.shadowBlur=22;context.fillStyle='#ffbafa';context.fillRect(-11,-11,22,22);context.strokeStyle='#fff5ff';context.lineWidth=2;context.strokeRect(-6,-6,12,12);context.restore();}
      for(const enemy of w.enemies) if(!enemy.dead&&enemy.x>w.camera-60&&enemy.x<w.camera+1080) sprite(enemy.drone?4:3,enemy.x-6,enemy.y-8,50,44,enemy.direction>0);
      sprite(8,w.width-210,335,125,145);
      for(const [slot,p] of w.players.entries()) {
        context.fillStyle='rgba(5,20,28,.2)'; context.beginPath();context.ellipse(p.x+19,p.y+53,24,5,0,0,Math.PI*2);context.fill();
        if(p.shield>0) {context.strokeStyle=slot?'#ffc66e':'#8cffff';context.lineWidth=2;context.beginPath();context.ellipse(p.x+19,p.y+26,35,39,0,0,Math.PI*2);context.stroke();}
        context.globalAlpha=p.invulnerable>0?.6+Math.sin(w.time*16)*.2:1;
        const index=!p.grounded?2:Math.abs(p.vx)>20&&Math.floor(w.time*10)%2?1:0;
        if(slot)context.filter='hue-rotate(155deg) saturate(1.25)';
        if(p.dash>0)for(let n=3;n>0;n--){context.globalAlpha=.1+(3-n)*.07;sprite(2,p.x-8-p.facing*n*20,p.y-5,55,57,p.facing<0);}context.globalAlpha=p.invulnerable>0?.6+Math.sin(w.time*16)*.2:1;
        const breath=p.grounded&&Math.abs(p.vx)<20?Math.sin(w.time*3+slot)*1.2:0;
        sprite(index,p.x-8,p.y-5-breath,55,57+breath,p.facing<0);context.filter='none';context.globalAlpha=1;
        if(w.players.length===2) {context.font='bold 12px monospace';context.textAlign='center';context.fillStyle=slot?'#ffcd79':'#b6ffff';context.fillText(`J${slot+1}`,p.x+19,p.y-15);}
      }
      for(const item of w.particles) {context.globalAlpha=Math.min(1,item.life*2);context.fillStyle=item.color;context.fillRect(item.x,item.y,4,4);}context.globalAlpha=1;
      context.font='bold 14px monospace';context.textAlign='center';
      for(const item of w.events) if(item.text) {context.globalAlpha=Math.min(1,item.life*2);context.fillStyle=item.kind==='checkpoint'?'#7cffee':'#fff3bc';context.strokeStyle='#092535';context.lineWidth=4;const y=item.y-(1-Math.min(1,item.life))*28;context.strokeText(item.text,item.x,y);context.fillText(item.text,item.x,y);}
      context.globalAlpha=1;context.restore();
      if(now-lastHud>100) {setHud({score:w.score,lives:w.lives,level:w.level,title:w.title,state:w.state,combo:w.combo,waiting:w.waiting,relics:w.relics.filter(r=>r.taken).length,totalRelics:w.relics.length,dashes:w.players.map(p=>p.dashCooldown===0),time:Math.floor(w.time)});lastHud=now;}
      frame=requestAnimationFrame(draw);
    }
    Promise.all([...backdrops.map(image=>image.decode()),sprites.decode()]).then(()=>{if(!disposed){recordArcade('platform:ready');setLoading(false);last=performance.now();frame=requestAnimationFrame(draw);}}).catch(()=>{if(!disposed){recordArcade('platform:asset-error');setLoading(false);setArtError(true);}});
    return()=>{disposed=true;cancelAnimationFrame(frame);window.removeEventListener('keydown',down);window.removeEventListener('keyup',up);window.removeEventListener('blur',blur);document.removeEventListener('visibilitychange',blur);keyboard.current=[0,0];};
  },[remote,touch]);
  function restart(next:boolean) {if(!next&&onRestart){onRestart();return;}const old=world.current;world.current=newPlatformWorld(next?old.level+1:1,next?old.score:0,next?Math.min(6,old.lives+1):3);setPlatformCoop(world.current,coop);setPaused(false);setIntro(true);canvas.current?.focus();}
  return <div className={styles.platform} data-portable="platform"><canvas ref={canvas} className={styles.canvas} width={PLATFORM_WIDTH} height={PLATFORM_HEIGHT} aria-label="Salto Zero cooperativo. Jugador uno: A, D, W y Shift izquierdo. F impulso. Jugador dos: flechas y Shift derecho. Flecha abajo impulso. Pulsa salto de nuevo para doble salto. P pausa." tabIndex={0}/>
    <div className={styles.runnerHud}><span>0{hud.level} / {hud.title}</span><span>★ {hud.score.toLocaleString('es-ES')} · ♥ {hud.lives}{hud.combo>=5?` · CADENA ×${Math.min(4,1+Math.floor((hud.combo-1)/5))}`:''}</span></div>
    <div className={styles.runnerHelp}><span>{coop?'J1 · A D W + SHIFT / F IMPULSO · J2 · FLECHAS + SHIFT / ↓ IMPULSO':'A D / ← → · ESPACIO salta · SHIFT corre · F impulso'}<br/></span>◆ {hud.relics}/{hud.totalRelics} RELIQUIAS · {hud.dashes.map((ready,i)=>`J${i+1} ${ready?'IMPULSO LISTO':'RECARGANDO'}`).join(' / ')} {hud.waiting?'· ESPERA A TU COMPAÑERO':''}</div>
    <LocalArcadeControls mode="platform" disabled={loading||intro||paused||hud.state!=='playing'||artError} input={touch}/>
    <div className={styles.gameActions}><button className={styles.button} aria-pressed={coop} onClick={()=>{setCoop(value=>!value);canvas.current?.focus();}} disabled={pairedSecond}>{coop?'2 jugadores':'Activar 2 jugadores'}</button><button className={styles.button} onClick={()=>setPaused(value=>!value)}>{paused?'Continuar':'Pausa'}</button></div>
    {(loading||intro)&&!artError&&<div className={styles.gameIntro}><small>SALTO ZERO / MUNDO 0{hud.level}</small><h3>{hud.title}</h3><p>{loading?'Preparando el mundo…':'Doble salto, impulso y caminos secretos. Busca las cuatro reliquias.'}</p>{!loading&&<button className={styles.button} onClick={()=>{setIntro(false);canvas.current?.focus();}}>Entrar en el mundo →</button>}</div>}
    {(paused||hud.state!=='playing'||artError)&&<div className={styles.result}><h3>{artError?'El mundo no ha cargado.':paused?'Toma aire.':hud.state==='dead'?'Otra vida. Otra idea.':hud.level<4?'Un salto más lejos.':'Habéis roto el molde.'}</h3><p>{artError?'Comprueba la conexión y vuelve a abrir el juego.':`Puntuación: ${hud.score.toLocaleString('es-ES')} · Nivel ${hud.level} / 4`}</p>{paused?<button className={styles.button} onClick={()=>{setPaused(false);canvas.current?.focus();}}>Seguir jugando</button>:!artError&&<button className={styles.button} onClick={()=>restart(hud.state==='complete'&&hud.level<4)}>{hud.state==='complete'&&hud.level<4?'Siguiente mundo →':'Volver a empezar'}</button>}</div>}
  </div>;
}
