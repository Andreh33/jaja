import { liveSharing } from '@/lib/shared-experiences';
import { sql } from 'drizzle-orm';
import { db } from '@/lib/db';
import { getClientIp, rateLimit } from '@/lib/rate-limit';
import { dailyTrack, readTrack, TTL } from '@/lib/lab-echo';

const headers = { 'Cache-Control':'private, no-store', 'X-Content-Type-Options':'nosniff' };
const respond = (body: object, status = 200) => Response.json(body,{status,headers});
const error = (text: string, status: number) => respond({error:text},status);

async function prepareLocal() {
  // Any hosted database requires a separate, reviewed migration.
  if (!process.env.TURSO_DATABASE_URL?.startsWith('file:')) return;
  await db.run(sql`CREATE TABLE IF NOT EXISTS lab_echo_tracks (
    slot INTEGER PRIMARY KEY CHECK(slot >= 0 AND slot < 128),
    pattern TEXT NOT NULL CHECK(length(pattern) = 6 AND pattern NOT GLOB '*[^012]*'),
    created_at INTEGER NOT NULL
  )`);
}

export async function GET() {
  const now = Date.now();
  const day = new Date(now).toISOString().slice(0,10);
  if (!liveSharing) return respond({ pattern:dailyTrack(day).join(''), origin:'studio' });
  const midnight = Date.parse(day + 'T00:00:00Z');
  try {
    await prepareLocal();
    // Prefer a trace left yesterday. The latest one from today fills an empty archive.
    const row = await db.get<{pattern:string;created_at:number}>(sql`
      SELECT pattern, created_at FROM lab_echo_tracks WHERE created_at > ${now-TTL}
      ORDER BY CASE WHEN created_at >= ${midnight - TTL/2} AND created_at < ${midnight} THEN 0 ELSE 1 END, created_at DESC LIMIT 1`);
    if (row && readTrack(row.pattern)) return respond({ pattern: row.pattern, origin: row.created_at < midnight ? 'archive' : 'visitor' });
  } catch {
    // A disconnected installation still has the daily single-player puzzle.
  }
  return respond({ pattern:dailyTrack(day).join(''), origin:'studio' });
}

export async function POST(request: Request) {
  if (!liveSharing) return error('Archivo inactivo.',404);
  const origin = new URL(request.url);
  origin.host = request.headers.get('host') || origin.host;
  if (request.headers.get('origin') !== origin.origin || request.headers.get('sec-fetch-site') === 'cross-site') return error('Origen no válido.',403);
  if (!request.headers.get('content-type')?.startsWith('application/json')) return error('Formato no válido.',415);
  if (!rateLimit('eco:'+getClientIp(request),{max:10, windowMs:60000}).allowed) return error('Espera un minuto para transmitir otro eco.',429);
  const reader = request.body?.getReader();
  if (!reader) return error('Falta el recorrido.',400);
  const decoder = new TextDecoder();
  let body = '', bytes = 0;
  let input: unknown;
  try {
    while (true) {
      const {value,done} = await reader.read();
      if (done) break;
      bytes += value.length;
      if (bytes > 96) { await reader.cancel(); return error('Recorrido demasiado largo.',413); }
      body += decoder.decode(value,{stream:true});
    }
    input = JSON.parse(body+decoder.decode());
  } catch { return error('Señal incompleta.',400); }
  if (!input || typeof input !== 'object' || Object.keys(input).length!==1 || !('pattern' in input)) return error('Formato inesperado.',400);
  const track = readTrack(input.pattern);
  if (!track) return error('Usa seis pasos y al menos dos posiciones distintas.',400);
  const now = Date.now();
  try {
    await prepareLocal();
    await db.batch([
      db.run(sql`DELETE FROM lab_echo_tracks WHERE created_at <= ${now-TTL}`),
      db.run(sql`INSERT INTO lab_echo_tracks(slot,pattern,created_at)
        SELECT COALESCE((SELECT (slot + 1) % 128 FROM lab_echo_tracks ORDER BY created_at DESC LIMIT 1),0),${track.join('')},${now}
        ON CONFLICT(slot) DO UPDATE SET pattern=excluded.pattern, created_at=excluded.created_at`),
    ]);
    return respond({saved:true},201);
  } catch { return error('El archivo está desconectado. Puedes copiar el enlace para compartirlo.',503); }
}
