export type Take = {
  id: string;
  line: string;
  alias: string;
  number: number;
  ext: string;
  size: number;
  created: number;
};
export type Recording = Take & { name: string };
export const endpoint = '/api/reflejo/voces';

// Different recording sessions may each start at take 1. Reserve every
// original number first, even across codecs. Resolve conflicts once for the
// whole inbox before filtering, so individual downloads match the ZIP.
export function nameRecordings(takes: Take[]): Recording[] {
  const groups = new Map<string, Set<number>>();
  const unique = new Set<string>();
  const names = new Map<string, string>();
  for (const t of takes) {
    if (!/^[A-Z]\d\d$/.test(t.line) || !/^[a-z][a-z0-9_]{0,23}$/i.test(t.alias)
      || !/^(?:webm|weba|ogg|opus|m4a|mp4|wav|mp3|aac)$/i.test(t.ext)
      || !Number.isInteger(t.number) || t.number < 1 || t.number > 9999
      || !Number.isSafeInteger(t.size) || t.size <= 0 || !Number.isFinite(new Date(t.created).getTime())
      || !/^[a-z0-9_-]+$/i.test(t.id) || unique.has(t.id)) throw new Error('Toma no válida.');
    unique.add(t.id);
    const key = t.line + '-' + t.alias.toLowerCase();
    if (!groups.has(key)) groups.set(key, new Set());
    groups.get(key)!.add(t.number);
  }
  const assigned = new Set<string>();
  for (const t of [...takes].sort((a, b) => a.created - b.created || a.id.localeCompare(b.id))) {
    const key = t.line + '-' + t.alias.toLowerCase();
    const reserved = groups.get(key)!;
    let number = t.number;
    if (assigned.has(key + '-' + number)) {
      if (reserved.size >= 9999) throw new Error('Demasiadas tomas de la misma frase.');
      do { number = number % 9999 + 1; } while (reserved.has(number));
      reserved.add(number);
    }
    const stem = key + '-' + number;
    assigned.add(stem);
    names.set(t.id, stem + '.' + t.ext.toLowerCase());
  }
  return takes.map(t => ({ ...t, name: names.get(t.id)! }));
}

export async function request(url: string, signal: AbortSignal, method = 'GET') {
  const response = await fetch(url, { method, signal, mode: 'same-origin', cache: 'no-store', redirect: 'error' });
  if (response.status === 401 || response.status === 403) window.location.replace('/admin/login');
  if (!response.ok) throw new Error('Petición rechazada.');
  return response;
}

async function file(take: Recording, signal: AbortSignal) {
  const response = await request(endpoint + '/' + take.id, signal);
  const blob = await response.blob();
  if (blob.size !== take.size) throw new Error('La grabación está incompleta.');
  return blob;
}

// STORE preserves the original codecs and works with the private preview.
// Keep only a small batch of source files in JS memory on large downloads.
export async function archive(takes: Recording[], signal: AbortSignal, progress: (n: number) => void) {
  const { Zip, ZipPassThrough } = await import('fflate');
  const chunks: Blob[] = [];
  const zip = new Zip((error, chunk) => {
    if (error) throw error;
    chunks.push(new Blob([new Uint8Array(chunk)]));
  });
  for (let i = 0; i < takes.length; i += 4) {
    const batch = takes.slice(i, i + 4);
    const audio = await Promise.all(batch.map(t => file(t, signal)));
    for (const [j, take] of batch.entries()) {
      const entry = new ZipPassThrough(take.name);
      zip.add(entry);
      entry.push(new Uint8Array(await audio[j].arrayBuffer()), true);
    }
    progress(i + batch.length);
  }
  zip.end();
  return new Blob(chunks, { type: 'application/zip' });
}

export async function download(takes: Recording[], signal: AbortSignal, progress?: (n: number) => void) {
  const blob = progress ? await archive(takes, signal, progress) : await file(takes[0], signal);
  if (signal.aborted) return;
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = progress ? 'reflejo-voces-' + new Date().toISOString().slice(0, 10) + '.zip' : takes[0].name;
  document.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}
