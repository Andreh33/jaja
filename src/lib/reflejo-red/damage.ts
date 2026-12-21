import type { Change, CraneId } from '../../components/reflejo/network/types';
import { FIRST_HOUSE, MAX_PARTS } from '../../components/reflejo/network/wire';

export const intact = JSON.stringify(new Array(MAX_PARTS / 32).fill(0));

/**
 * Generate an atomic update of the current bitmap, never a replacement from the browser.
 * Paths and masks are derived from validated integer indices. Groups of 24 words stay
 * below SQLite's JSON argument limit. Only the affected words are evaluated.
 */
export function damagePatch(changes: Change[], player?: string) {
  const words = new Map<number, { set: number; clear: number }>();
  let bridge: number | null = null;
  // JSON merge-patch needs an explicit null to remove the previous
  // magnet payload. A missing crane still leaves that entire quay alone.
  type Arm = {
    turn: number; hoist: number; load: number | null; owner: string | null;
    throw?: boolean | null; spin?: number | null;
  };
  let cranes: Partial<Record<CraneId, Arm>> | undefined;
  for (const change of changes) {
    if (change.kind === 'strike' || change.kind === 'sky' || change.kind === 'crowd') continue;
    if (change.kind === 'crane') {
      (cranes ??= {})[change.id] = {
        turn: change.turn, hoist: change.hoist, load: change.load ?? null,
        owner: change.load !== undefined && player ? player : null,
        // Keep a release available during subsequent steering packets. Peers
        // consume it only when their existing load transitions to empty.
        ...(change.load !== undefined ? { throw: null, spin: null } :
          change.throw !== undefined || change.spin !== undefined ?
            { throw: change.throw ?? false, spin: change.spin ?? 0 } : {}),
      };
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
  // House IDs address several million potential wall cells. Only send the
  // touched word masks to SQL, never a bitmap covering the entire valley.
  const houses: Record<number, [number, number]> = {};
  for (const [index, word] of words) {
    if (index < FIRST_HOUSE / 32) continue;
    houses[index] = [~word.clear >>> 0, word.set >>> 0];
    words.delete(index);
  }
  let expression = 'damage';
  const paths = Array.from(words, ([index, word]) => {
    const path = "'$[" + index + "]'";
    return path + ', ((json_extract(damage,' + path + ') & ' + (~word.clear >>> 0) + ') | ' + (word.set >>> 0) + ')';
  });
  for (let i = 0; i < paths.length; i += 24) {
    expression = 'json_set(' + expression + ', ' + paths.slice(i, i + 24).join(',') + ')';
  }
  // Evaluate the final damage bit before a crane is allowed to hold an
  // object. Commands may contain both the pickup and its first break.
  const bits = (id: number) => {
    const index = id >>> 5;
    const mask = 1 << (id & 31);
    const word = words.get(index);
    if (word && (word.set & mask)) return '1';
    if (word && (word.clear & mask)) return '0';
    return "(json_extract(damage,'$[" + index + "]') & " + (mask >>> 0) + ")";
  };
  let arms = 'cranes';
  const values: string[] = [];
  if (cranes) {
    for (const id of ['oeste', 'este'] as const) {
      const arm = cranes[id];
      if (!arm) continue;
      const load = arm.load;
      values.push(JSON.stringify({ [id]: arm }));
      let assignment = '?';
      if (load !== null) {
        const other = id === 'oeste' ? 'este' : 'oeste';
        const free = cranes[other] ? (cranes[other]?.load !== load || id === 'oeste' ? '1' : '0') :
          "json_extract(cranes,'$." + other + ".load') IS NOT " + load;
        assignment = "CASE WHEN " + bits(load) + " AND " + free +
          " THEN ? ELSE ? END";
        values.push(JSON.stringify({ [id]: { ...arm, load: null, owner: null } }));
      }
      arms = 'json_patch(' + arms + ',' + assignment + ')';
    }
  }
  const repaired = changes.flatMap(c => c.kind === 'repair' ? c.ids.map(Number) : [])
    .filter(id => id < MAX_PARTS && bits(id) === '0');
  if (repaired.length) {
    // Drop restored pieces even if the repair came from another player.
    // The guard skips a motion write for ordinary building repairs.
    for (const id of ['oeste', 'este'] as const) {
      if (cranes?.[id]) continue;
      const matching = "json_extract(cranes,'$." + id + ".load') IN (" + repaired.join(',') + ")";
      arms = "json_patch(" + arms + ",CASE WHEN " + matching +
        ' THEN \'{"' + id + '":{"load":null,"owner":null}}\' ELSE \'{}\' END)';
    }
  }
  return { expression, bridge, cranes, arms, values, repaired,
    houses: Object.keys(houses).length ? JSON.stringify(houses) : undefined };
}
