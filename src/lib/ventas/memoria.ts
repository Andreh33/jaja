import { caseIds, recap, type Attempt, type CaseKey } from './routing';

export type Memory = {
  // The first pass is retained so a retry never overwrites the initial answers.
  first: Attempt[];
  current: Attempt[];
  queue: number[];
  turn: number;
  reviewed: boolean;
  round: number;
  updated: number;
  replay: boolean;
};
export const memoryKey = (scope: string, id: CaseKey) => 'lt:ventas:v1:' + scope + ':' + id;

export function emptyMemory(total = 5, round = 0): Memory {
  return {
    first: [],
    current: [],
    queue: Array.from({ length: total }, (_, i) => i),
    turn: 0,
    reviewed: false,
    round,
    updated: 0,
    replay: false,
  };
}

export function parseMemory(value: string | null, total = 5): Memory {
  const clean = emptyMemory(total);
  if (!value || value.length > 2400) return clean;
  try {
    const { first, current, queue, turn, reviewed, round, updated, replay = false } = JSON.parse(value);
    if (
      typeof replay !== 'boolean' ||
      !Array.isArray(first) ||
      !Array.isArray(current) ||
      !Array.isArray(queue) ||
      !queue.length ||
      queue.length > total ||
      !Number.isSafeInteger(turn) ||
      turn < 0 ||
      turn > queue.length ||
      typeof reviewed !== 'boolean' ||
      (reviewed && turn === queue.length) ||
      !Number.isSafeInteger(round) ||
      round < 0 ||
      round > 1e6 ||
      !Number.isSafeInteger(updated) ||
      updated < 0 ||
      updated > Date.now() + 60000
    )
      return clean;
    if (
      new Set(queue).size !== queue.length ||
      queue.some((n) => !Number.isInteger(n) || n < 0 || n >= total)
    )
      return clean;
    if (
      first.length !== current.length ||
      recap(first, total).answered !== first.length ||
      recap(current, total).answered !== current.length ||
      first.some((a, i) => a.step !== i || a.step !== current[i].step)
    )
      return clean;
    const through = turn + Number(reviewed);
    if (queue.slice(0, through).some((n) => !current[n])) return clean;
    if (first.length !== total && (first.length !== through || queue.join() !== clean.queue.join()))
      return clean;
    if (replay && first.length !== total) return clean;
    if (!replay && through !== first.length) return clean;
    const finite = (a: Attempt[]) => a.map(({ step, score }) => ({ step, score }));
    return {
      first: finite(first),
      current: finite(current),
      queue,
      turn,
      reviewed,
      round,
      updated,
      replay,
    };
  } catch {
    return clean;
  }
}

export function choose(m: Memory, score: number, now: number): Memory {
  const step = m.queue[m.turn];
  if (step === undefined || m.reviewed || ![0, 1, 2].includes(score)) return m;
  const answer = { step, score };
  const first = m.first[step] ? m.first : [...m.first, answer];
  const current = m.current.slice();
  current[step] = answer;
  return { ...m, first, current, reviewed: true, updated: now };
}
export function proceed(m: Memory, now: number): Memory {
  return m.reviewed ? { ...m, reviewed: false, turn: m.turn + 1, updated: now } : m;
}
export function retry(m: Memory, now: number): Memory {
  if (m.turn < m.queue.length) return m;
  const { wrong } = recap(m.current, m.current.length);
  return wrong.length
    ? {
        ...m,
        queue: wrong,
        turn: 0,
        replay: true,
        reviewed: false,
        round: (m.round + 1) % 1000000,
        updated: now,
      }
    : m;
}
export function readAll(scope: string) {
  return caseIds.map((id) => parseMemory(window.localStorage.getItem(memoryKey(scope, id))));
}
