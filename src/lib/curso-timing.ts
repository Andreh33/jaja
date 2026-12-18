import type { Shot } from './curso-films';
import type { ChapterData } from './curso-media';

export function timecode(seconds: number) {
  return Math.floor(seconds / 60) + ':' + String(Math.floor(seconds % 60)).padStart(2, '0');
}

export function speechRows(film: Shot[], media: ChapterData) {
  return film
    .flatMap((shot, i) =>
      shot.lines.map((line, j) => ({
        chapter: i,
        phrase: j,
        text: line,
        title: shot.title,
        second: media.lines[i][j],
      })),
    )
    .map((line, index) => ({ ...line, index }));
}

export function bookmarkIndex(value: unknown, media: ChapterData | null) {
  if (typeof value !== 'string' || !media || !/^\d{1,2}$/.test(value)) return null;
  const index = Number(value) - 1;
  return index >= 0 && index < media.lines.flat().length ? index : null;
}
