import type { Change, Cranes } from '../../components/reflejo/network/types';
import { MAX_PARTS } from '../../components/reflejo/network/wire';

export const intact = JSON.stringify(new Array(MAX_PARTS / 32).fill(0));

/**
 * Generate an atomic update of the current bitmap, never a replacement from the browser.
 * Paths and masks are derived from validated integer indices. Groups of 24 words stay
 * below SQLite's JSON argument limit. Only the affected words are evaluated.
 */
export function damagePatch(changes: Change[]) {
  const words = new Map<number, { set: number; clear: number }>();
  let bridge: number | null = null;
  let cranes: Cranes | undefined;
  for (const change of changes) {
    if (change.kind === 'crane') {
      (cranes ??= {})[change.id] = { turn: change.turn, hoist: change.hoist };
      continue;
    }
    if (change.kind === 'bridge') {
      bridge = change.value;
      continue;
    }
    for (const id of change.ids) {
      const index = Number(id) >>> 5;
      const bit = 1 << (Number(id) & 31);
      const word = words.get(index) ?? { set: 0, clear: 0 };
      word.set &= ~bit;
      word.clear &= ~bit;
      if (change.kind === 'break') word.set |= bit;
      else word.clear |= bit;
      words.set(index, word);
    }
  }
  let expression = 'damage';
  const paths = Array.from(words, ([index, word]) => {
    const path = "'$[" + index + "]'";
    return path + ', ((json_extract(damage,' + path + ') & ' + (~word.clear >>> 0) + ') | ' + (word.set >>> 0) + ')';
  });
  for (let i = 0; i < paths.length; i += 24) {
    expression = 'json_set(' + expression + ', ' + paths.slice(i, i + 24).join(',') + ')';
  }
  return { expression, bridge, cranes };
}
