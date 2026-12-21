import manifest from './curso-release-data.json';

type CourseAsset = { size: number; path: string; sha256: string };
export const courseRelease: {
  edition: string;
  lessons: unknown[];
  files: Record<string, CourseAsset>;
  waves: Record<string, number[]>;
} = manifest;

/** Access is granted by the course route before a file can reach this reader. */
export async function readCourseAsset(
  file: string,
  start: number,
  end: number,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  const asset = Object.hasOwn(courseRelease.files, file) ? courseRelease.files[file] : null;
  if (
    !asset ||
    asset.path !== 'academia/r4/' + asset.sha256.slice(0, 24) + '/' + file ||
    !Number.isSafeInteger(start) ||
    !Number.isSafeInteger(end) ||
    start < 0 ||
    end < start ||
    end >= asset.size
  )
    throw Error('Rango de material no disponible.');
  return readAcademyBlob(asset.path, asset.size, start, end, signal);
}

/** Only server-side validated, immutable academy paths may be read. */
export async function readAcademyBlob(
  path: string,
  size: number,
  start: number,
  end: number,
  signal: AbortSignal,
): Promise<ReadableStream<Uint8Array>> {
  if (
    !/^academia\/(?:r4|ventas)\/[0-9a-f]{24}\/[a-z0-9-]+\.(?:mp4|mp3|webp|pdf|vtt)$/.test(path) ||
    ![size, start, end].every(Number.isSafeInteger) ||
    start < 0 ||
    end < start ||
    end >= size
  )
    throw Error('Rango de material no disponible.');
  signal.throwIfAborted();

  const storeId = process.env.ACADEMIA_STORE_ID;
  if (process.env.VERCEL_ENV !== 'production' || !storeId?.match(/^store_[a-zA-Z0-9]+$/))
    throw Error('Almacén privado no disponible.');

  // Request the deployment identity explicitly. Never fall back to a public store's token.
  const [{ getVercelOidcToken }, { get }] = await Promise.all([
    import('@vercel/oidc'),
    import('@vercel/blob'),
  ]);
  const oidcToken = await getVercelOidcToken();
  if (!oidcToken?.trim()) throw Error('Identidad del servicio no disponible.');
  const partial = start !== 0 || end !== size - 1;
  const result = await get(path, {
    access: 'private',
    storeId,
    oidcToken,
    headers: partial ? { Range: 'bytes=' + start + '-' + end } : {},
    abortSignal: signal,
  });
  if (!result?.stream) throw Error('Material no disponible.');
  const expectedRange = partial ? 'bytes ' + start + '-' + end + '/' + size : null;
  const length = result.headers.get('content-length');
  if (
    result.headers.get('content-range') !== expectedRange ||
    (length !== null && Number(length) !== end - start + 1)
  ) {
    await result.stream.cancel();
    throw Error('Respuesta parcial incorrecta.');
  }
  return result.stream;
}
