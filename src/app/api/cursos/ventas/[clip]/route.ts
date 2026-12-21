import { resolve } from 'node:path';
import { getCommercialId } from '@/lib/curso-auth';
import { isLocalCourse } from '@/lib/curso-local';
import { openLocalRange } from '@/lib/curso-local-stream';
import { requestedBytes } from '@/lib/curso-range';
import { readAcademyBlob } from '@/lib/curso-release';
import { clipEntry } from '@/lib/ventas/grabaciones';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const base = {
  'Cache-Control': 'private, no-store',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'X-Content-Type-Options': 'nosniff',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
const empty = (status: number) => new Response(null, { status, headers: base });

export async function GET(req: Request, context: { params: Promise<{ clip: string }> }) {
  const { clip } = await context.params;
  const id = /^([a-z0-9-]+)\.mp3$/.exec(clip)?.[1];
  const file = id ? clipEntry(id) : null;
  if (!file) return empty(404);
  if (!(await getCommercialId())) return empty(401);
  const { size, path } = file;
  const range = requestedBytes(req.headers.get('range'), size);
  if (!range)
    return new Response(null, { status: 416, headers: { ...base, 'Content-Range': 'bytes */' + size } });
  const { status, start, end } = range;
  const headers = new Headers({
    ...base,
    'Content-Type': 'audio/mpeg',
    'Content-Length': String(end - start + 1),
    'Accept-Ranges': 'bytes',
  });
  if (status === 206) headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  if (req.method === 'HEAD') return new Response(null, { status, headers });
  try {
    const source = isLocalCourse()
      ? await openLocalRange(resolve('.local/ventas-media', clip), start, end, req.signal)
      : await readAcademyBlob(path, size, start, end, req.signal);
    return new Response(source, { headers, status });
  } catch {
    return empty(503);
  }
}
export const HEAD = GET;
