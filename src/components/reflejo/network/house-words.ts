import { FIRST_HOUSE, HOUSE_LIMIT } from './wire';

// Sorted, nonempty [word index, unsigned mask] pairs. Validate before
// expanding into engine IDs so corrupt or repeated words cannot amplify work.
export function validHouses(words: number[]) {
  if (!Array.isArray(words) || words.length % 2 || words.length > (HOUSE_LIMIT - FIRST_HOUSE) / 16) return false;
  let previous = FIRST_HOUSE / 32 - 1;
  for (let i = 0; i < words.length; i += 2) {
    const key = words[i], bits = words[i + 1];
    if (!Number.isInteger(key) || key <= previous || key >= HOUSE_LIMIT / 32 ||
        !Number.isInteger(bits) || bits <= 0 || bits > 0xffffffff) return false;
    previous = key;
  }
  return true;
}

export function eachHouse(words: number[], visit: (id: number) => void) {
  for (let i = 0; i < words.length; i += 2) {
    const base = words[i] * 32;
    for (let mask = words[i + 1]; mask; mask &= mask - 1) {
      visit(base + 31 - Math.clz32(mask & -mask));
    }
  }
}

// Integer object keys enumerate in ascending order, independently of the order
// in which players broke the walls. This also makes baseline comparison cheap.
export function houseWords(masks: Record<number, number>) {
  const pairs: number[] = [];
  for (const key of Object.keys(masks)) pairs.push(Number(key), masks[Number(key)]);
  return pairs;
}
