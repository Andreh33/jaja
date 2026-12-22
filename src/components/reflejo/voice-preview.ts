import { voiceLines } from './voice-lines';

export type PreviewTake = { line: string; voice: string; file: string; bytes: Uint8Array<ArrayBuffer> };

const knownLines = new Set(voiceLines.map(line => line.id));
const maxCount = 120, maxTake = 2 * 1024 * 1024, maxTotal = 20 * 1024 * 1024;
const namePattern = /^([a-z]\d{2})(?:-([a-z][a-z0-9_]{0,23})(?:-([1-9]\d{0,3}))?)?\.(?:webm|weba|ogg|opus|m4a|mp4|wav|mp3|aac)$/i;

class PreviewError extends Error {}

/** Only reads the player's local files. Keep compressed audio bytes until playback. */
export async function readVoicePreview(files: readonly File[]): Promise<PreviewTake[]> {
  if (!files.length) throw new PreviewError('Elige un ZIP de la cabina o una grabación.');
  if (files.length > maxCount || files.reduce((total, file) => total + file.size, 0) > maxTotal) {
    throw new PreviewError('Prueba con menos archivos. El límite es de 120 tomas y 20 MB en total.');
  }
  const takes: PreviewTake[] = [];
  const keys = new Set<string>();
  let total = 0;
  function check(file: string, size: number) {
    const match = namePattern.exec(file);
    if (!match) throw new PreviewError('Usa archivos de la cabina con nombres como A01-paco-1.webm.');
    const line = match[1].toUpperCase(), voice = match[2]?.toLowerCase() || 'anonimo';
    if (!knownLines.has(line)) throw new PreviewError(`La frase ${line} no está en el guion.`);
    const key = `${line}-${voice}-${match[3] || '1'}`;
    if (keys.has(key)) throw new PreviewError(`La toma ${key} está repetida. Elige una sola versión.`);
    if (!Number.isSafeInteger(size) || size <= 0 || size > maxTake) {
      throw new PreviewError('Hay una grabación vacía o de más de 2 MB.');
    }
    keys.add(key);
    total += size;
    if (keys.size > maxCount || total > maxTotal) throw new PreviewError('El límite es de 120 tomas y 20 MB en total.');
    return { line, voice, file, size };
  }
  try {
    for (const source of files) {
      if (!/\.zip$/i.test(source.name)) {
        const { line, voice, file } = check(source.name, source.size);
        takes.push({ line, voice, file, bytes: new Uint8Array(await source.arrayBuffer()) });
        continue;
      }
      const { unzipSync } = await import('fflate');
      const entries: ReturnType<typeof check>[] = [];
      const data = new Uint8Array(await source.arrayBuffer());
      // The booth writes STORE only. Reject before allocation, including duplicate
      // names, which would otherwise overwrite each other in fflate's result.
      const unpacked = unzipSync(data, {
        filter({ name, compression, size, originalSize }) {
          if (compression !== 0 || size !== originalSize) throw new PreviewError('Elige el ZIP original de la cabina sin volver a comprimirlo.');
          entries.push(check(name, size));
          return true;
        },
      });
      if (!entries.length) throw new PreviewError('El ZIP no contiene grabaciones.');
      for (const { line, voice, file, size } of entries) {
        const bytes = unpacked[file];
        if (bytes?.length !== size) throw new PreviewError('El ZIP está incompleto. Descárgalo otra vez.');
        takes.push({ line, voice, file, bytes });
      }
    }
  } catch (error) {
    if (error instanceof PreviewError) throw error;
    throw new PreviewError('No se han podido leer los archivos. Vuelve a descargarlos desde la cabina.');
  }
  return takes;
}
