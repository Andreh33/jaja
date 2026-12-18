export type SignalTuning = { frequency: number; phase: number };
export type SignalAction = 'left' | 'right' | 'up' | 'down' | 'capture' | 'reset';
export const SIGNAL_NAMES = ['La portadora', 'El eco', 'La memoria'] as const;
export function signalSeed(day: string) {
  let value = 2166136261;
  for (const char of day) value = Math.imul(value ^ char.charCodeAt(0), 16777619);
  return value >>> 0;
}
export function signalTarget(day: string, stage: number): SignalTuning {
  const seed = signalSeed(`${day}:${stage}`);
  return { frequency: 18 + seed % 65, phase: (seed >>> 9) % 100 };
}
export function signalQuality(tuning: SignalTuning, target: SignalTuning) {
  const phase = Math.abs(tuning.phase - target.phase);
  return Math.max(0, Math.round(100 - Math.abs(tuning.frequency - target.frequency) * 2 - Math.min(phase, 100 - phase) * 1.5));
}
export function signalWave(x: number, tuning: SignalTuning, stage: number) {
  const angle = x * Math.PI * (2 + tuning.frequency / 18) + tuning.phase / 100 * Math.PI * 2;
  return Math.sin(angle) * .63 + (stage > 0 ? Math.sin(angle * 2 + .7) * .23 : 0) + (stage > 1 ? Math.cos(angle * 3) * .14 : 0);
}
export function signalPath(tuning: SignalTuning, stage: number) {
  // Trig implementations differ in their final bits between Node and Chrome.
  // Fixed precision keeps SSR SVG attributes identical during hydration.
  return Array.from({ length: 241 }, (_, i) => `${i ? 'L' : 'M'}${i * 3},${(130 - signalWave(i / 240, tuning, stage) * 93).toFixed(3)}`).join(' ');
}
