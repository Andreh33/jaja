import { createHash } from 'node:crypto';
import type { Client } from '@libsql/client';
import { voiceLines } from '../../components/reflejo/voice-lines';
import { getClientIp, rateLimit } from '../rate-limit';
import { isSameOriginMutation } from '../request-origin';

const maxSize = 2 * 1024 * 1024;
const lines = new Set(voiceLines.map(line => line.id));
const validId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/;
const mime = { webm: 'audio/webm', ogg: 'audio/ogg', m4a: 'audio/mp4', wav: 'audio/wav' };
type Ext = keyof typeof mime;
const headers = {
  'Cache-Control': 'private, no-store', 'X-Content-Type-Options': 'nosniff',
  'X-Robots-Tag': 'noindex, nofollow', 'Cross-Origin-Resource-Policy': 'same-origin',
};
const respond = (status: number, body: object = {}) => Response.json(body, { status, headers });
const denied = () => respond(403);
const unavailable = () => respond(503);
const hash = (value: string) => createHash('sha256').update(value).digest('hex');

async function readAudio(request: Request) {
  const reader = request.body?.getReader();
  if (!reader || Number(request.headers.get('content-length')) > maxSize) return;
  const chunks: Uint8Array[] = [];
  let length = 0;
  while (true) {
    const {value, done} = await reader.read();
    if (done) return Buffer.concat(chunks, length);
    length += value.byteLength;
    if (length > maxSize) {
      await reader.cancel();
      return;
    }
    chunks.push(value);
  }
}

// Containers reported by MediaRecorder on Chromium, Firefox and Safari.
// The server supplies a fixed audio MIME, never a user-controlled Content-Type.
async function matchesAudio(bytes: Buffer, ext: Ext) {
  if (bytes.length < 44) return false;
  const {fileTypeFromBuffer} = await import('file-type');
  const kind = await fileTypeFromBuffer(bytes).catch(() => undefined);
  if (!kind) return false;
  switch (ext) {
    case 'webm': return kind.ext === 'webm' && bytes.includes('A_OPUS') && !bytes.includes('V_VP');
    case 'ogg': return ['opus','ogg','oga'].includes(kind.ext) && bytes.includes('OpusHead');
    case 'm4a': return ['mp4','m4a'].includes(kind.ext) && bytes.includes('soun') && !bytes.includes('vide');
    case 'wav': return kind.ext === 'wav' && bytes.includes('data');
  }
}

function credential(request: Request) {
  const secret = request.headers.get('authorization')?.match(/^Bearer (.+)$/)?.[1];
  return secret && validId.test(secret) ? hash(secret) : null;
}

function audioResponse(request: Request, bytes: Uint8Array<ArrayBuffer>, ext: Ext, name: string) {
  const total = bytes.byteLength;
  const audioHeaders = {
    ...headers, 'Content-Type': mime[ext], 'Accept-Ranges': 'bytes',
    'Content-Disposition': 'inline; filename="' + name + '"',
  };
  const range = request.headers.get('range');
  if (!range) return new Response(bytes, {headers: {...audioHeaders, 'Content-Length': String(total)}});
  const match = /^bytes=(\d*)-(\d*)$/.exec(range);
  const start = match?.[1] ? Number(match[1]) : Math.max(0, total - Number(match?.[2]));
  const end = match?.[1] && match[2] ? Math.min(Number(match[2]), total - 1) : total - 1;
  if (!match || start > end || start >= total) {
    return new Response(null, {status: 416, headers: {...headers, 'Content-Range': 'bytes */' + total}});
  }
  return new Response(bytes.subarray(start, end + 1), {status: 206, headers: {
    ...audioHeaders, 'Content-Range': 'bytes ' + start + '-' + end + '/' + total, 'Content-Length': String(end - start + 1),
  }});
}

export function voiceInbox(client: Client, isAdmin: () => Promise<boolean>) {
  let ready: Promise<unknown> | undefined;
  function prepare() {
    return ready ??= client.batch([
      `CREATE TABLE IF NOT EXISTS reflejo_takes (
        id TEXT PRIMARY KEY NOT NULL, owner TEXT, digest TEXT, line TEXT, alias TEXT,
        number INTEGER, ext TEXT, created INTEGER, size INTEGER, audio BLOB
      )`,
      'CREATE INDEX IF NOT EXISTS reflejo_takes_size ON reflejo_takes(size)',
    ], 'write').catch(err => { ready = undefined; throw err; });
  }

  async function upload(request: Request) {
    if (!isSameOriginMutation(request) || request.headers.get('x-voice-permission') !== 'review-v1') return denied();
    if (!rateLimit('booth:' + getClientIp(request), {max: 100, windowMs: 60_000}).allowed) return respond(429);
    const id = request.headers.get('x-take-id') ?? '';
    const owner = credential(request);
    const name = request.headers.get('x-take-file') ?? '';
    const parsed = /^([A-Z]\d\d)-([a-z][a-z0-9_]{0,23})-([1-9]\d{0,3})\.(webm|ogg|m4a|wav)$/.exec(name);
    if (!validId.test(id) || !owner || !parsed || !lines.has(parsed[1])) return respond(400);
    const [, line, alias, number, extension] = parsed;
    const ext = extension as Ext;
    try {
      const bytes = await readAudio(request);
      if (!bytes) return respond(413);
      if (!await matchesAudio(bytes, ext)) return respond(415);
      const digest = createHash('sha256').update(name).update(bytes).digest('hex');
      await prepare();
      // One atomic check and write. A timeout after commit must not duplicate
      // the clip, overwrite an earlier take, or resurrect a withdrawn one.
      const saved = await client.execute({
        sql: `INSERT INTO reflejo_takes (id,owner,digest,line,alias,number,ext,created,size,audio)
          SELECT ?,?,?,?,?,?,?,?,?,? WHERE
          (SELECT count(*) FROM reflejo_takes WHERE size > 0) < 4096 AND
          (SELECT coalesce(sum(size),0) FROM reflejo_takes WHERE size > 0) + ? <= 268435456
          ON CONFLICT(id) DO NOTHING`,
        args: [id,owner,digest,line,alias,Number(number),ext,Date.now(),bytes.length,bytes,bytes.length],
      });
      if (saved.rowsAffected) return respond(201, {id});
      const {rows: [previous]} = await client.execute({sql:'SELECT owner,digest FROM reflejo_takes WHERE id=?', args:[id]});
      if (!previous) return respond(507);
      if (!previous.owner) return respond(410);
      if (previous.owner !== owner || previous.digest !== digest) return respond(409);
      return respond(200, {id});
    } catch { return unavailable(); }
  }

  async function list() {
    if (!await isAdmin()) return denied();
    try {
      await prepare();
      const {rows} = await client.execute('SELECT id,line,alias,number,ext,size,created FROM reflejo_takes WHERE size > 0 ORDER BY created DESC');
      return respond(200, {takes: rows});
    } catch { return unavailable(); }
  }

  async function audio(request: Request, id: string) {
    if (!await isAdmin()) return denied();
    if (!validId.test(id)) return respond(404);
    try {
      await prepare();
      const {rows:[row]} = await client.execute({sql:'SELECT audio,line,alias,number,ext FROM reflejo_takes WHERE id=? AND size > 0', args:[id]});
      if (!row) return respond(404);
      const name = row.line + '-' + row.alias + '-' + row.number + '.' + row.ext;
      return audioResponse(request, new Uint8Array(row.audio as ArrayBuffer), row.ext as Ext, name);
    } catch { return unavailable(); }
  }

  async function remove(request: Request, id: string) {
    if (!isSameOriginMutation(request) || !validId.test(id)) return denied();
    const owner = credential(request);
    if (!owner && !await isAdmin()) return denied();
    if (!rateLimit('withdraw:' + getClientIp(request), {max: 150, windowMs: 60_000}).allowed) return respond(429);
    try {
      await prepare();
      const removed = await client.execute({
        sql: `UPDATE reflejo_takes SET owner=NULL,digest=NULL,line=NULL,alias=NULL,number=NULL,ext=NULL,
          created=NULL,size=NULL,audio=NULL WHERE id=? AND (? IS NULL OR owner=?)`,
        args: [id,owner,owner],
      });
      if (!removed.rowsAffected) {
        const {rows} = await client.execute({sql:'SELECT 1 FROM reflejo_takes WHERE id=? AND size > 0',args:[id]});
        if (rows.length) return denied();
      }
      return respond(200, {id});
    } catch { return unavailable(); }
  }
  return {upload, list, audio, remove};
}
