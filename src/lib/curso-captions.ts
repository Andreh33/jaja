/** Cut each spoken line into short cues, favouring natural breaks and two balanced lines. */
const time = (n: number) => new Date(Math.round(n * 1000)).toISOString().slice(11, 23);
function cost(text: string, boundary: number, goal: number) {
  const punctuation = /[.?!]/.test(text[boundary - 1]) ? 12 : /[,]/.test(text[boundary - 1]) ? 6 : 0;
  return Math.abs(boundary - goal) - punctuation;
}
function divide(text: string, max: number): string[] {
  if (text.length <= max) return [text];
  const ideal = text.length / Math.ceil(text.length / max);
  const candidates = [...text.matchAll(/ /g)]
    .map((m) => m.index)
    .filter((n) => n > ideal * 0.53 && n <= max);
  if (!candidates.length)
    throw Error('La locución contiene una palabra demasiado larga para el subtítulo.');
  const at = candidates.reduce((a, b) => (cost(text, a, ideal) < cost(text, b, ideal) ? a : b));
  return [text.slice(0, at), ...divide(text.slice(at + 1), max)];
}
export function lineCues(line: string, start: number, duration: number) {
  const phrases = divide(line, 62);
  let length = 0;
  return phrases.map((phrase) => {
    const begin = start + (duration * length) / line.length;
    length += phrase.length;
    const end = start + (duration * (length === line.length ? length : length + 1)) / line.length;
    length++;
    // Use two short lines for fullscreen playback. The main player also offers a large subtitle below the image.
    const fragments = divide(phrase, 38);
    return { begin, end, text: fragments.join('\n') };
  });
}
export function webVttCues(line: string, start: number, duration: number) {
  return lineCues(line, start, duration).flatMap((c) => [
    time(c.begin) + ' --> ' + time(c.end),
    c.text,
    '',
  ]);
}
