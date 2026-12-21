import { edition } from '../vega/edition';
import { MAX_PARTS } from './wire';

type LayoutPart = {
  x: number; y: number; z: number; w: number; h: number; d: number;
  rx?: number; ry?: number; rz?: number; solid?: boolean; fixed?: boolean;
  group?: string; shape?: string; carrier?: number; surface: string; rope?: boolean;
  automobile?: string; traffic?: number;
};

let current = '';

/** Hash only the authored, ordered collider list. CSS, quality, paint, art and LOD are irrelevant.
 * Round to millimetres after removing sub-micrometre trig noise across JS engines. */
export function layoutKey(pieces: readonly { id: number; part: LayoutPart }[]) {
  let a = 0x811c9dc5;
  let b = 0x239b961b;
  function put(n: number) {
    a = Math.imul(a ^ n, 16777619);
    b = Math.imul((b ^ (b >>> 15)) + n, 0x85ebca6b);
  }
  function metric(n: number) {
    put(Math.round(Math.round(n * 1e6) / 1000));
  }
  function label(s: string) {
    put(s.length);
    for (let i = 0; i < s.length; i++) put(s.charCodeAt(i));
  }
  label(edition);
  put(pieces.length);
  for (const { id, part: p } of pieces) {
    put(id);
    metric(p.x); metric(p.y); metric(p.z);
    metric(p.w); metric(p.h); metric(p.d);
    metric(p.rx ?? 0); metric(p.ry ?? 0); metric(p.rz ?? 0);
    put(p.fixed ? 1 : 0); put(p.solid === false ? 0 : 1);
    put(p.carrier ?? -1);
    if (p.automobile) label(p.automobile);
    if (p.traffic !== undefined) { label('traffic'); put(p.traffic); }
    if (p.rope) label('rope');
    label(p.group ?? ''); label(p.shape ?? 'box'); label(p.surface);
  }
  const hex = (n: number) => (n >>> 0).toString(16).padStart(8, '0');
  return hex(a) + hex(b);
}

export function registerLayout(pieces: readonly { id: number; part: LayoutPart }[]) {
  current = pieces.length > MAX_PARTS ? 'oversize' : layoutKey(pieces);
}

export function activeLayout() {
  return current;
}
