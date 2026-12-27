import type { Design } from '../casa/plan';
type Move = [number, number, number, number];
export type Barrio = { kind: 'vecinos' } & (
  | { action: 'join' | 'party' | 'stop' | 'dance' }
  | { action: 'karaoke'; line: string }
  | { action: 'permit' | 'revoke' | 'ok' | 'stale'; to: string; ticket?:number }
  | { action: 'rearrange'; to: string; base: number; moves: Move[]; ticket?:number }
);
export function validSocial(value: unknown): value is Barrio {
  if (!value || typeof value !== 'object') return false;
  const e = value as Barrio;
  if (e.kind !== 'vecinos' || typeof e.action !== 'string') return false;
  const n = Object.keys(e).length;
  if (e.action === 'karaoke') return n === 3 && typeof e.line === 'string' && /^Y2[1-6]$/.test(e.line);
  if (!('to' in e)) return n === 2 && ['join', 'party', 'stop', 'dance'].includes(e.action);
  if (typeof e.to !== 'string' || !/^[0-9a-f]{24}$/.test(e.to)) return false;
  const ticket=e.ticket!==undefined;
  if(e.ticket!==undefined&&(!Number.isSafeInteger(e.ticket)||e.ticket<=0||!['ok','stale','rearrange'].includes(e.action)))return false;
  if (e.action !== 'rearrange') return n === (ticket?4:3) && ['permit', 'revoke', 'ok', 'stale'].includes(e.action);
  return (
    n === (ticket?6:5) &&
    Number.isInteger(e.base) &&
    e.base >= 0 &&
    e.base <= 4294967295 &&
    Array.isArray(e.moves) &&
    e.moves.length > 0 &&
    e.moves.length <= 96 &&
    e.moves.every(
      (m) =>
        Array.isArray(m) &&
        m.length === 4 &&
        m.every(Number.isInteger) &&
        m[0] >= 0 &&
        m[0] < 96 &&
        m[1] >= 0 &&
        m[1] <= 1800 &&
        m[2] >= 0 &&
        m[2] <= 1200 &&
        m[3] >= 0 &&
        m[3] < 24,
    ) &&
    new Set(e.moves.map((m) => m[0])).size === e.moves.length
  );
}
// A revision check for the shared layout only. The owner retains all inventory, financial and identity fields.
export function layout(plan: Design) {
  const key = JSON.stringify(plan.objects.map((o) => [o.kind, o.x, o.z, o.angle, o.color, o.floor ?? 0]));
  let result = 0;
  for (let i = 0; i < key.length; i++) result = (Math.imul(result, 31) + key.charCodeAt(i)) >>> 0;
  return result;
}
export function delta(before: Design, next: Design) {
  const moves: Move[] = [];
  next.objects.forEach((o, i) => {
    const a = before.objects[i];
    if (a && a.kind === o.kind && (a.x !== o.x || a.z !== o.z || a.angle !== o.angle))
      moves.push([i, Math.round(o.x * 100), Math.round(o.z * 100), o.angle]);
  });
  return moves;
}
export function applyMoves(before: Design, e: Extract<Barrio, { action: 'rearrange' }>) {
  if (!validSocial(e) || layout(before) !== e.base) return;
  const objects = before.objects.slice();
  for (const [i, x, z, angle] of e.moves) {
    const o = objects[i];
    if (!o || ['dog', 'cat', 'cavy'].includes(o.kind)) return;
    objects[i] = { ...o, x: x / 100, z: z / 100, angle };
  }
  return { ...before, objects };
}
