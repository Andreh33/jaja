import sounds from './sonido.json';

export type AudioMeta = {
  sha256: string;
  size: number;
  duration: number;
  levels: number[];
  source: string;
};
export type SalesWave = Pick<AudioMeta, 'duration' | 'levels'>;
export type Waves = Record<string, SalesWave>;
export const recordings: Record<string, AudioMeta> = sounds;
export function clipEntry(id: string) {
  if (!/^[a-z0-9-]{1,32}$/.test(id) || !Object.hasOwn(recordings, id)) return null;
  const entry = recordings[id];
  if (!/^[a-f0-9]{64}$/.test(entry.sha256) || !Number.isSafeInteger(entry.size) || entry.size <= 0)
    return null;
  return { path: 'academia/ventas/' + entry.sha256.slice(0, 24) + '/' + id + '.mp3', size: entry.size };
}
export function wavesFor(...keys: string[]): Waves {
  return Object.fromEntries(
    Object.entries(recordings)
      .filter(([id]) => keys.some((k) => id.startsWith(k + '-')))
      .map(([id, { duration, levels }]) => [id, { duration, levels }]),
  );
}
