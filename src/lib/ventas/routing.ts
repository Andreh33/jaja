import type { Turn } from './escenarios';
export const caseIds = ['web', 'shop', 'tpv', 'ops'] as const;
export type CaseKey = (typeof caseIds)[number];
export const channels = ['guia', 'prospeccion', 'ensayo', 'prueba', 'dudas'] as const;
export type Channel = (typeof channels)[number];

export function selectedChannel(value: unknown): Channel {
  return channels.find((c) => c === value) ?? 'guia';
}
export function caseFrom(value: unknown): CaseKey {
  return caseIds.find((id) => id === value) ?? 'web';
}
export function salesUrl(via: Channel, caso?: CaseKey) {
  return '/cursos/ventas?via=' + via + (caso ? '&caso=' + caso : '');
}
export const byModule = [
  ['Presentar Latech en veinte segundos', 'guia', '#presentacion'],
  ['Elegir entre llamada, visita o parar', 'prospeccion', '#decisiones'],
  ['Comparar costes de creación y mantenimiento', 'guia', '#precios'],
  ['Enseñar al cliente qué recibe su equipo', 'prueba', ''],
  ['Practicar una objeción antes de responder', 'dudas', ''],
  ['Ensayar el relevo entre oficina y taller', 'ensayo', '&caso=ops'],
] as const;
export function byLesson(index: number) {
  const [title, path, note] = byModule[index] ?? byModule[0];
  return { title, href: salesUrl(path) + note };
}
export function plain(str: string) {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toLowerCase();
}
export function matching(query: string, ...items: string[]) {
  const hay = plain(items.join(' '));
  return plain(query)
    .split(/\s+/)
    .every((t) => hay.includes(t));
}
export function orderedChoices(turn: Turn, index: number, round: number) {
  // Mix the speaking strategies between turns while keeping the order stable during a turn.
  const permutations = [
    [1, 0, 2],
    [0, 2, 1],
    [2, 1, 0],
    [1, 2, 0],
    [0, 1, 2],
    [2, 0, 1],
  ];
  const visits = [
    [0, 2, 4, 3, 1],
    [2, 4, 0, 1, 5],
    [4, 0, 2, 5, 3],
  ];
  return permutations[visits[round % 3][index % 5]].map((i) => turn.options[i]);
}
export type Attempt = { step: number; score: number };
export function recap(answers: Attempt[], total: number) {
  const seen = new Set<number>();
  const wrong: number[] = [];
  let score = 0,
    critical = 0;
  for (const a of answers) {
    if (
      !Number.isInteger(a.step) ||
      a.step < 0 ||
      a.step >= total ||
      seen.has(a.step) ||
      ![0, 1, 2].includes(a.score)
    )
      continue;
    seen.add(a.step);
    if (a.score < 2) wrong.push(a.step);
    if (!a.score) critical++;
    score += a.score;
  }
  return { answered: seen.size, wrong, critical, score };
}
