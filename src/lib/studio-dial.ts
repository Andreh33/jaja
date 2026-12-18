export const keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', '*', '0', '#'] as const;
export type Digit = (typeof keys)[number];

export function dialNumber(previous: string, digit: Digit) {
  if (digit === '#') return '';
  if (digit === '*') return previous.slice(0, -1);
  return (previous + digit).slice(-9);
}

export function noteFor(key: Digit) {
  const id = keys.indexOf(key);
  return [[697, 770, 852, 941][Math.floor(id / 3)], [1209, 1336, 1477][id % 3]] as const;
}
