import type { Scene } from './escenarios';
import type { Waves } from './grabaciones';
export type VoiceLine = {
  step: number;
  role: 'cliente' | 'latech' | 'reaccion';
  text: string;
  id: string;
  start: number;
  duration: number;
};
export function playlist(data: Scene, waves: Waves) {
  let start = 0;
  const sequence: VoiceLine[] = [];
  for (const [step, t] of data.turns.entries()) {
    const lead = t.options.find((o) => o.score === 2)!;
    for (const [role, text, key] of [
      ['cliente', t.line, 'q'],
      ['latech', lead.said, 'm'],
      ['reaccion', lead.answer, '2'],
    ] as const) {
      const id = data.id + '-' + step + '-' + key;
      const duration = waves[id]?.duration ?? 0;
      sequence.push({ step, role, text, id, start, duration });
      start += duration;
    }
  }
  return { sequence, duration: start };
}
export function lineAt(sequence: VoiceLine[], time: number) {
  const index = sequence.findIndex((line) => line.start + line.duration > time);
  return index < 0 ? sequence.length - 1 : index;
}
