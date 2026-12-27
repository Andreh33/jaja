import type { Scene } from 'three';
import type { Body } from '../ground';
import type { RoomClient } from '../network/types';
import type { instrument } from '../sound';
import { distance, match, mirrors, rose, rounds, signal, station } from './partida';
import { hologram } from './luz';

export {expo} from './partida';
type Session = Pick<RoomClient,'sample'|'serverTime'|'story'|'id'>;
const recordKey = 'reflejo.pulso.1';

export function exhibicion(
  scene: Scene, mobile: boolean, sound: Pick<ReturnType<typeof instrument>,'hit'>,
  notify: (text:string)=>void, session: ()=>Session|null,
) {
  let art: ReturnType<typeof hologram> | undefined;
  let game: ReturnType<typeof match> | undefined;
  let ms = 0, peers = 0, nextSample = 0, flash = 0, finished = false, disposed = false;
  let best = 0, room: Session | null = null, retry = 0;
  try {
    const saved = Number(localStorage.getItem(recordKey));
    if (Number.isSafeInteger(saved) && saved > 0) best = Math.min(saved, rounds*180);
  } catch { /* private browsing */ }

  function cue(p: Body) {
    if (!disposed && game) return 'Salir de Pulso';
    if (!disposed && station(p)) return 'Jugar a Pulso';
  }
  function stop() {
    game = undefined;
    room = null;
    flash = peers = nextSample = 0;
  }
  function start(p: Body) {
    if (!station(p) || game || disposed || !p.grounded || p.swimming) return;
    room = session();
    ms = room?.serverTime() ?? ms;
    finished = false;
    game = match(ms);
    sound.hit('swoop',0,.23,1.3);
    return {yaw:Math.atan2(p.x-rose.x,p.z-rose.z),pitch:Math.atan2(rose.y-p.y-1.6,distance(p))};
  }
  function resolve() {
    if (!game || finished) return;
    const {score,hits,done} = game.view(ms);
    if (!done) return;
    finished = true;
    retry = ms + 650;
    if (score > best) {
      best = score;
      try { localStorage.setItem(recordKey,String(best)); } catch { /* session record */ }
    }
    if (hits >= 4) {
      room?.story?.('feria');
      sound.hit('restore',0,.36,1.25);
      notify(hits === rounds ? '¡Sincronía perfecta! · Laboratorio Latech' : 'Pulso superado · Laboratorio Latech');
    }
  }
  function pulse(down: boolean) {
    if (!game || !down || room !== session()) return;
    if (finished) {
      if (ms < retry) return;
      finished = false;
      game = match(ms);
      flash = 0;
      return;
    }
    // Judge what was on screen at press time, not the next rendered frame.
    const result = game.tap(ms,peers);
    if (result === undefined) return;
    flash = result ? 1 : -1;
    if (result) sound.hit('bell',0,.28,.8+result*.004);
    else sound.hit('rubber',0,.21,.97);
    resolve();
  }
  function status() {
    const v = game?.view(ms);
    const title = 'Pulso · Latech' + (peers ? ' · ×'+(1+peers) : '');
    if (!v || v.done) return {title,score:(v?.score??0)+' pts · '+(v?.hits??0)+'/'+rounds,
      hint:'Repetir · Récord local '+best};
    const hint = v.waiting ? 'Prepárate · Acierta 4 de 8' : v.locked ? v.message :
      peers ? 'Une los aros · Equipo +'+peers*10 : 'Pulsa al coincidir los aros';
    return {title,score:v.score+' pts · '+v.round+'/'+rounds,hint,
      meter:v.locked?0:signal(ms).gauge};
  }
  function update(dt:number,_elapsed:number,p:Body) {
    if (disposed) return;
    const d = distance(p);
    if (game && (room !== session() || !station(p))) stop();
    if (d > (mobile ? 78 : 130) || p.y < -2) {
      if (art) {
        art.root.visible = false;
        if (d > (mobile ? 110 : 170)) {art.dispose();art = undefined;}
      }
      return;
    }
    if (!art) {art = hologram(mobile);scene.add(art.root);}
    art.root.visible = true;
    if (dt > 0) {
      const current = session();
      ms = current?.serverTime() ?? ms+dt*1000;
      if (game && room && ms >= nextSample) {
        peers = mirrors(room.sample(performance.now()));
        nextSample = ms+130;
      }
      flash = Math.sign(flash)*Math.max(0,Math.abs(flash)-dt*2.4);
      game?.tick(ms);
      resolve();
    }
    art.draw(p,ms,flash,peers,game?.view(ms));
  }
  return {cue,start,stop,pulse,status,update,get active(){return !!game;},
    get button(){return finished?'Otra vez':'Pulso';},
    dispose(){disposed=true;stop();art?.dispose();art=undefined;}};
}
