import { edition } from './vega/edition';

// Keep the last stage locally, even across a tab reload with no error event.
// Never store a URL, invitation, browser identity, stack trace or player name.
const storageKey = 'latech:reflejo:apertura:1';
export const accessPhases = {
  engine: 'Descarga del juego', map: 'Mapa de Vegas Bajas', renderer: 'Entorno 3D',
  textures: 'Materiales', lighting: 'Iluminación', street: 'Primera vista',
  ready: 'Portada lista', arrival: 'Entrada', play: 'En juego', return: 'Regreso',
};
export type AccessPhase = keyof typeof accessPhases;
export type AccessProblem = 'offline' | 'module' | 'map' | 'graphics' | 'timeout' | 'lost' | 'runtime';
export const problemCopy: Record<AccessProblem, [string,string]> = {
  offline: ['Se ha perdido la conexión', 'Cuando recuperes la red, vuelve a intentarlo.'],
  module: ['No llegó el motor del juego', 'Comprueba la conexión. Si ha cambiado la versión, recarga la página.'],
  map: ['Falta el mapa del pueblo', 'Vuelve a pedir el mapa para llegar a tu destino.'],
  graphics: ['No se pudo abrir la vista 3D', 'Prueba la entrada ligera. Si falla de nuevo, comprueba que el navegador admite WebGL 2.'],
  timeout: ['La carga se ha detenido', 'Vuelve a intentarlo. La entrada ligera usa menos memoria durante esta sesión.'],
  lost: ['Se interrumpió la imagen', 'Prueba la entrada ligera para volver al juego.'],
  runtime: ['Se interrumpió la partida', 'Vuelve a abrir la vista 3D para continuar.'],
};

// iPhone browsers can lose the entire web process before a WebGL error
// reaches the page. A touch count alone also misses early WebKit frames.
export function appleHandheld(device: Pick<Navigator, 'userAgent' | 'platform' | 'maxTouchPoints'>) {
  return /iPhone|iPad|iPod/.test(device.userAgent) ||
    (device.platform === 'MacIntel' && device.maxTouchPoints > 1);
}

// A failed constructor has no live renderer to handle webglcontextrestored.
// Discard this canvas once on handheld devices. Never reset a running game.
export class RendererStartError extends Error {
  constructor(cause: unknown) {
    super('No se pudo crear el contexto gráfico', { cause });
  }
}
export function recoverStartup(cause: unknown, handheld: boolean, attempt: number, flag: string | null) {
  return cause instanceof RendererStartError && handheld && attempt === 0 && flag !== '0';
}

export function lightEntry(apple: boolean, previous: AccessPhase | undefined, flag: string | null) {
  if (flag === '1' || flag === '0') return flag === '1';
  return apple && !!previous && ['renderer','map','textures','lighting','street','arrival'].includes(previous);
}

export function routeKind(hash: boolean, source: boolean) {
  return hash ? 'invitación' : source ? 'distrito' : 'directa';
}
type Route = ReturnType<typeof routeKind>;
export function accessLog(route: Route) {
  let last = '';
  let previous: AccessPhase | undefined;
  try {
    const stored = JSON.parse(sessionStorage.getItem(storageKey) ?? 'null');
    if (stored?.edition === edition && Object.prototype.hasOwnProperty.call(accessPhases, stored.phase)) previous = stored.phase;
  } catch { /* Optional, including when private storage is unavailable. */ }
  function record(phase: AccessPhase, code?: AccessProblem) {
    const label = phase + '/' + (code ?? '');
    if (label === last) return;
    last = label;
    try {
      sessionStorage.setItem(storageKey, JSON.stringify({ edition, route, phase, code }));
    } catch { /* Gameplay is independent of access diagnostics. */ }
  }
  return { record, previous };
}

// The first shader compilation can hold the JS thread across the old
// fixed deadline. Measure foreground inactivity since the latest real
// scene milestone. Neither the progress animation nor optional downloads
// count towards it. Keep a hard limit even on very slow streaming.
export function loadingWatch(start: number) {
  const idle = 65_000;
  const limit = 180_000;
  let last = start, highest = 0;
  return {
    retry(elapsed: number) {
      last = start = elapsed;
      highest = 0;
    },
    stalled(elapsed: number, scene: number, located: boolean, builtUnits = 0) {
      const step = located ? 101 + builtUnits : Math.floor(100 * scene);
      if (step > highest) {
        highest = step;
        last = elapsed;
      }
      return elapsed - last > idle || elapsed - start > limit;
    },
  };
}

// Track time spent in the foreground. In particular, a timer resumed from
// the back/forward cache must not swallow the rest of the arrival sequence.
export function visibleTime(now: number, elapsed = 0) {
  let start: number | undefined = now;
  function read(at: number) {
    return elapsed + (start === undefined ? 0 : Math.max(0, at - start));
  }
  return {
    read,
    pause(at: number) { elapsed = read(at); start = undefined; },
    resume(at: number) { start ??= at; },
  };
}
