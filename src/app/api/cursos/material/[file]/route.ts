import { openLocalRange } from '@/lib/curso-local-stream';
import { getCommercialId } from '@/lib/curso-auth';
import { materialOrder } from '@/lib/curso';
import { isLocalCourse } from '@/lib/curso-local';
import { courseFile, mediaMetadata, assetSize } from '@/lib/curso-media';
import { readCourseAsset } from '@/lib/curso-release';
import { requestedBytes } from '@/lib/curso-range';

export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';
const types: Record<string, string> = {
  webp: 'image/webp',
  mp3: 'audio/mpeg',
  mp4: 'video/mp4',
  pdf: 'application/pdf',
  vtt: 'text/vtt; charset=utf-8',
};
const privacy = {
  'Cache-Control': 'private, no-store',
  'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow, noarchive',
  'Cross-Origin-Resource-Policy': 'same-origin',
};
const unavailable = (status: number) => new Response(null, { status, headers: privacy });
export async function GET(req: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const match =
    /^(modulo-[0-5])\.(mp4|vtt|pdf|webp)$/.exec(file) ??
    /^(modulo-[0-5])-(?:turno-[0-4]|voz-[0-8]|repaso-[0-9])\.(mp3)$/.exec(file);
  if (!match || (file.includes('-voz-') && match[1] !== 'modulo-1')) return unavailable(404);
  const commercialId = await getCommercialId();
  if (!commercialId) return unavailable(401);
  const order = await materialOrder(commercialId, match[1]);
  if (order === null) return unavailable(403);
  const type = match[2];
  if (['mp4', 'vtt', 'webp'].includes(type) && !(await mediaMetadata(order))) return unavailable(404);
  const size = await assetSize(file);
  if (!size) return unavailable(404);
  const headers = new Headers({
    ...privacy,
    'Accept-Ranges': 'bytes',
    'Content-Type': types[type],
    'Content-Disposition': type === 'pdf' ? 'attachment; filename="latech-' + file + '"' : 'inline',
  });
  const part = requestedBytes(req.headers.get('range'), size);
  if (!part) {
    headers.set('Content-Range', 'bytes */' + size);
    return new Response(null, { status: 416, headers });
  }
  const { start, end, status } = part;
  if (status === 206) headers.set('Content-Range', 'bytes ' + start + '-' + end + '/' + size);
  headers.set('Content-Length', String(end - start + 1));
  if (req.method === 'HEAD') return new Response(null, { status, headers });
  try {
    const body = isLocalCourse()
      ? await openLocalRange(courseFile(file), start, end, req.signal)
      : await readCourseAsset(file, start, end, req.signal);
    return new Response(body, { status, headers });
  } catch {
    return unavailable(503);
  }
}
export const HEAD = GET;
