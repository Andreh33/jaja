import { COURSE_VERSION } from './curso-content';

/** For each of the 20 questions in an editorial group, select a relevant
 * spoken exercise by its one-based class/chapter number (for example 24).
 * These are pointers to explanations only. The bank stays on the server. */
const topics = [
  [12, 31, 15, 15, 13, 14, 13, 13, 45, 13, 11, 13, 15, 14, 14, 33, 31, 33, 41, 34],
  [22, 25, 25, 24, 61, 21, 21, 22, 12, 24, 24, 21, 24, 43, 24, 22, 24, 34, 25, 24],
  [31, 35, 35, 51, 34, 33, 33, 32, 34, 31, 52, 34, 31, 41, 33, 32, 35, 64, 33, 35],
  [41, 51, 54, 52, 41, 44, 42, 43, 42, 45, 41, 43, 43, 43, 45, 45, 41, 45, 43, 45],
  [54, 55, 53, 55, 25, 53, 51, 54, 52, 54, 55, 54, 53, 52, 54, 53, 54, 55, 54, 55],
  [63, 61, 62, 64, 61, 64, 63, 64, 62, 25, 63, 61, 62, 63, 64, 61, 62, 63, 64, 64],
];
const decisions: Record<string, number[]> = {
  homes: [12, 42, 34, 53, 63],
  atelier: [21, 44, 32, 51, 63],
  motor: [41, 43, 32, 53, 62],
  garden: [12, 31, 52, 35, 64],
  school: [12, 13, 34, 53, 63],
  installs: [21, 23, 24, 35, 64],
};
function lookup(code: number | undefined) {
  if (!code) return null;
  const order = Math.floor(code / 10) - 1;
  const chapter = (code % 10) - 1;
  return { order, chapter, id: order + '-' + chapter };
}
export function questionFocus(questionId: string) {
  const [moduleId, position, ...rest] = questionId.split('-' + COURSE_VERSION + '-q');
  if (rest.length || !/^modulo-[0-5]$/.test(moduleId) || !/^([1-9]|1\d|20)$/.test(position)) return null;
  return lookup(topics[Number(moduleId.at(-1))][Number(position) - 1]);
}
export function practiceFocus(index: number, caseId = 'homes') {
  return lookup(decisions[caseId]?.[index]);
}

type Review = {
  review: { questionId: string; isCorrect: boolean }[];
  practiceReview?: { caseId?: string; points: number; critical: boolean }[] | null;
};
export function customRound(attempt: Review) {
  const ranked = new Map<string, number>();
  function add(topic: ReturnType<typeof lookup>, weight: number) {
    if (topic) ranked.set(topic.id, (ranked.get(topic.id) ?? 0) + weight);
  }
  for (const item of attempt.review) {
    if (!item.isCorrect) add(questionFocus(item.questionId), 1);
  }
  attempt.practiceReview?.forEach((decision, index) => {
    if (decision.points < 2)
      add(practiceFocus(index, decision.caseId), decision.critical ? 100 : 2 - decision.points);
  });
  return [...ranked.entries()].sort((a, b) => b[1] - a[1]).map(([id]) => id);
}
