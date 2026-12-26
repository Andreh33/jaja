// Time is measured from the first mounted loading screen, never from a network response.
export const openingMs = 30_000;
export const entranceMs = 3_000;

export function openingProgress(elapsed: number, scene: number, voices: number, modules: number, streets: boolean) {
  const minimum = Math.min(1, Math.max(0, elapsed / openingMs));
  // Optional assets keep their normal fallback and may finish in the background on slow links.
  const background = voices * .45 + modules * .2 + (streets ? .35 : 0);
  const fraction = Math.min(.99, minimum * .6 + scene * .24 + background * .16);
  const ready = elapsed >= openingMs && scene >= 1 &&
    ((voices >= 1 && modules >= 1 && streets) || elapsed >= openingMs + 8_000);
  return {fraction: ready ? 1 : fraction, ready};
}

// Start optional chunks in small groups, behind the critical engine and map requests.
export async function prepareModules(signal: AbortSignal, update: (fraction: number) => void, parallel = 3) {
  const jobs = [
    () => import('./vega/altimetry').then(m => m.loadTerrain()),
    () => import('./vega/cauces').then(m => m.loadRivers()),
    () => import('./pueblo/vecinos'),
    () => import('./emergencias/route'),
    () => import('./emergencias/unidad'),
    () => import('./fiesta/street'),
    () => import('./war/battle'),
    () => import('./salons'),
    () => import('./vehicles/custom/studio'),
    () => import('./casa/Editor'),
    () => import('./farm/Panel'),
  ];
  let next = 0, finished = 0;
  async function worker() {
    while (!signal.aborted && next < jobs.length) {
      const job = jobs[next++];
      try { await job(); } catch { /* Optional chunks retry through their normal entry points. */ }
      if (!signal.aborted) update(++finished / jobs.length);
    }
  }
  await Promise.all(Array.from({length:Math.max(1,Math.min(3,parallel))},worker));
}
