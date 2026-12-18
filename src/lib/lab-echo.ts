export const echoLength = 6;
export const gates = ['Izquierda', 'Centro', 'Derecha'] as const;
export type Gate = 0 | 1 | 2;
export type EchoTrack = Gate[];
export const studioTrack: EchoTrack = [0,2,1,0,1,2];
export const TTL = 48 * 60 * 60 * 1000;

export function readTrack(value: unknown): EchoTrack | null {
  if (typeof value !== 'string' || !/^[012]{6}$/.test(value) || new Set(value).size < 2) return null;
  return Array.from(value, char => Number(char) as Gate);
}

export function reflectGate(gate: Gate): Gate {
  return (2-gate) as Gate;
}

export function dailyTrack(day: string): EchoTrack {
  let seed = 5381;
  for (const char of day) seed = (seed * 33 + char.charCodeAt(0)) >>> 0;
  let previous = seed % 3;
  return Array.from({length:echoLength}, () => {
    seed = (Math.imul(seed,1664525) + 1013904223) >>> 0;
    previous = (previous+1+(seed >>> 31)) % 3;
    return previous as Gate;
  });
}

export function echoLink(origin: string, track: EchoTrack) {
  const pattern = track.join('');
  if (!readTrack(pattern)) throw Error('Se necesitan seis pasos y al menos dos posiciones distintas.');
  return new URL('/lab/eco#' + pattern,origin).toString();
}
