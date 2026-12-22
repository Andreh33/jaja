// Reuse the same colours for seated and animated drivers.
const colours = [
  ['#382821', '#bd7e57', '#497f95'],
  ['#181818', '#9b5942', '#b27244'],
  ['#4a3326', '#e1b594', '#6b9683'],
  ['#6d5443', '#d29c71', '#cab79d'],
  ['#241c1a', '#7b4937', '#bd4841'],
  ['#754f35', '#bd8758', '#456d68'],
  ['#302e28', '#d6a889', '#475469'],
  ['#241a12', '#b26b4c', '#9baa59'],
  ['#65534a', '#dba785', '#835345'],
  ['#191c1e', '#90543a', '#455f9d'],
];

export function driverColours(index: number) {
  const [hair, skin, shirt] = colours[index] ?? colours[0];
  return { hair, skin, shirt };
}
