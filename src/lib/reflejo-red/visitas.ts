import type { Client, Row } from '@libsql/client';
import { tvDeviceInfo } from '../tv-device-info';
import { getClientIp, rateLimit } from '../rate-limit';

const day = 86_400_000;
const recent = 90_000;
const retention = 7 * day;
const states = ['portada', 'jugando', 'pausa', 'fuera'] as const;
const modes = ['solo', 'sala', 'guerra'] as const;
type State = typeof states[number];
type Mode = typeof modes[number];
type Ping = { id: string; seq: number; status: State; mode: Mode; share: boolean; played?: boolean };
type Visit = {
  tag: string; name: string | null; city: string | null; country: string | null; device: string;
  status: State; mode: Mode; started: number; seen: number; played: boolean;
};
export type Report = {
  now: number; online: number; playing: number; visits24: number; players24: number; visits7: number;
  byDay: {day: string; visits: number; players: number}[];
  countries: {country: string; visits: number}[];
  rows: Visit[];
};

// A random key is held in memory by one document. Never join to player seats,
// invite links, login identifiers, network addresses or previous visits.
export const visitsSchema = [
  `CREATE TABLE IF NOT EXISTS reflejo_visits (
    id TEXT PRIMARY KEY NOT NULL,
    seq INTEGER NOT NULL,
    started INTEGER NOT NULL,
    seen INTEGER NOT NULL,
    played INTEGER NOT NULL,
    status TEXT NOT NULL,
    mode TEXT NOT NULL,
    device TEXT NOT NULL,
    country TEXT,
    city TEXT,
    name TEXT
  )`,
  'CREATE INDEX IF NOT EXISTS reflejo_visits_seen ON reflejo_visits(seen)',
];

export function visitLog(client: Client, clock = Date.now) {
  let ready: Promise<unknown> | undefined;
  let swept = -Infinity;
  async function prepare(now: number) {
    await (ready ??= client.batch(visitsSchema, 'write').catch(err => {
      ready = undefined;
      throw err;
    }));
    if (now - swept < 300_000) return;
    swept = now;
    await client.batch([
      {sql: 'DELETE FROM reflejo_visits WHERE seen < ?', args: [now - retention]},
      {sql: 'UPDATE reflejo_visits SET name = NULL, city = NULL WHERE seen < ? AND (name IS NOT NULL OR city IS NOT NULL)', args: [now - recent]},
    ], 'write').catch(() => { swept = -Infinity; });
  }

  async function record(input: Ping, headers: Headers, account: string | null) {
    const now = clock();
    const meta = tvDeviceInfo(headers);
    const share = input.share && input.status !== 'fuera';
    const name = share && account && !account.includes('@') ? account.trim().slice(0, 60) || null : null;
    const country = meta.country && /^[A-Z]{2}$/.test(meta.country) ? meta.country : null;
    await prepare(now);
    const played = input.status === 'jugando' || input.played === true;
    const result = await client.execute({
      sql: `INSERT INTO reflejo_visits (id,seq,started,seen,played,status,mode,device,country,city,name)
        VALUES (?,?,?,?,?,?,?,?,?,?,?)
        ON CONFLICT(id) DO UPDATE SET seq=excluded.seq, seen=excluded.seen,
          played=MAX(reflejo_visits.played,excluded.played),
          status=excluded.status, mode=excluded.mode, device=excluded.device,
          country=excluded.country, city=excluded.city, name=excluded.name
        WHERE excluded.seq > reflejo_visits.seq`,
      args: [input.id, input.seq, now, now, played ? 1 : 0, input.status, input.mode,
             meta.device, country, share ? meta.city : null, name],
    });
    // Older tabs lack the cumulative flag. A late play ping can count the
    // game, but must never revive the session or restore withdrawn details.
    if (played && !result.rowsAffected) await client.execute({
      sql: 'UPDATE reflejo_visits SET played=1 WHERE id=? AND seq>? AND played=0',
      args: [input.id,input.seq],
    });
  }

  async function report(): Promise<Report> {
    const now = clock(), since = Math.floor(now/day)*day-6*day, live = now - recent;
    await prepare(now);
    const [stats, timeline, locations, visitors] = await client.batch([
      {sql: `SELECT SUM(started >= ?) AS visits7, SUM(started >= ?) AS visits24,
          SUM(started >= ? AND played=1) AS players24,
          SUM(seen > ? AND status <> 'fuera') AS online,
          SUM(seen > ? AND status='jugando') AS playing
        FROM reflejo_visits WHERE started >= ? OR seen >= ?`, args: [since, now-day, now-day, live, live, since, live]},
      {sql: `SELECT date(started/1000,'unixepoch') AS day, COUNT(*) AS visits, SUM(played) AS players
          FROM reflejo_visits WHERE started >= ? GROUP BY day ORDER BY day`, args: [since]},
      {sql: `SELECT COALESCE(country,'?') AS country, COUNT(*) AS visits
          FROM reflejo_visits WHERE started >= ? GROUP BY country ORDER BY visits DESC LIMIT 6`, args: [since]},
      {sql: `SELECT substr(id,1,6) AS tag, country, city, name, device, started, seen, played, mode, status
          FROM reflejo_visits WHERE seen >= ? ORDER BY (seen > ? AND status <> 'fuera') DESC, seen DESC LIMIT 100`, args: [now-retention, live]},
    ], 'read');
    const s = stats.rows[0];
    const byDay = Array.from({length:7}, (_,i) => {
      const date = new Date(now - (6-i)*day).toISOString().slice(0,10);
      const row = timeline.rows.find(r => r.day === date);
      return {day: date, visits: Number(row?.visits ?? 0), players: Number(row?.players ?? 0)};
    });
    function display(row: Row): Visit {
      const active = Number(row.seen) > live && row.status !== 'fuera';
      return {tag: String(row.tag).toUpperCase(), started: Number(row.started), seen: Number(row.seen),
        mode: row.mode as Mode, status: active ? row.status as State : 'fuera', played: !!row.played,
        device: String(row.device), country: row.country as string | null,
        city: active ? row.city as string | null : null, name: active ? row.name as string | null : null};
    }
    return {now, online: Number(s.online), playing: Number(s.playing), visits24: Number(s.visits24),
      players24: Number(s.players24), visits7: Number(s.visits7), byDay, rows: visitors.rows.map(display),
      countries: locations.rows.map(r => ({country: String(r.country), visits: Number(r.visits)}))};
  }
  return {record, report};
}

export function visitHandler(log: ReturnType<typeof visitLog>, account: () => Promise<string | null>) {
  return async function post(req: Request) {
    const done = (status: number) => new Response(null, {status, headers: {'Cache-Control':'private, no-store'}});
    const expected = new URL(req.url);
    expected.host = req.headers.get('host') || expected.host;
    if (req.headers.get('origin') !== expected.origin || req.headers.get('sec-fetch-site') === 'cross-site') return done(403);
    if (req.headers.get('content-type')?.split(';')[0] !== 'application/json') return done(415);
    if (req.headers.get('dnt') === '1' || req.headers.get('sec-gpc') === '1') return done(204);
    if (!rateLimit('reflejo.presencia:' + getClientIp(req), {max: 240, windowMs:60_000}).allowed) return done(429);
    if (Number(req.headers.get('content-length')) > 384) return done(413);
    let input: Ping;
    try {
      const reader = req.body?.getReader();
      if (!reader) return done(400);
      const bytes = new Uint8Array(384);
      let offset=0;
      while (true) {
        const {done: end, value} = await reader.read();
        if (end) break;
        if (value.byteLength + offset > bytes.length) { await reader.cancel(); return done(413); }
        bytes.set(value, offset);
        offset += value.byteLength;
      }
      input = JSON.parse(new TextDecoder().decode(bytes.subarray(0, offset)));
      if (!input || typeof input.id !== 'string' || !/^[0-9a-f]{32}$/.test(input.id)
        || !Number.isSafeInteger(input.seq) || input.seq < 1 || input.seq > 10_000_000
        || !states.includes(input.status) || !modes.includes(input.mode) || typeof input.share !== 'boolean'
        || (input.played !== undefined && typeof input.played !== 'boolean')) return done(400);
    } catch { return done(400); }
    try {
      const name = input.share && input.status !== 'fuera' ? await account() : null;
      await log.record(input, req.headers, name);
      return done(204);
    } catch { return done(503); }
  };
}
