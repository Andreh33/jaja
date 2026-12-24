import { formation } from '../src/components/reflejo/verbena/patio';
import { furnishSample } from '../src/components/reflejo/casa/decorate';
import test from 'node:test';
import assert from 'node:assert/strict';
import { Scene, Vector3 } from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { initial, world, type Design } from '../src/components/reflejo/casa/plan';
import type { homes } from '../src/components/reflejo/casa/world';
import { streetVoices } from '../src/components/reflejo/street-voices';
import { puebloLines, townIds, puebloScenes } from '../src/components/reflejo/verbena/guion';
import { voiceBank } from '../src/components/reflejo/voice-bank';
import {
  applyMoves,
  delta,
  layout,
  validSocial,
  type Barrio,
} from '../src/components/reflejo/verbena/protocol';
import { barrio } from '../src/components/reflejo/verbena/social';
import { validTurns } from '../src/components/reflejo/network/arena';
import { newsroom } from '../src/components/reflejo/verbena/news';
import type { Player, RoomClient } from '../src/components/reflejo/controls';

const a = 'a'.repeat(24),
  b = 'b'.repeat(24);
function design() {
  const p = initial();
  p.objects = [
    { kind: 'sofa', x: 2, z: 9, angle: 0, color: 3 },
    { kind: 'cat', x: 3, z: 11, angle: 0, color: 0, name: 'Luna', gear: 9 },
  ];
  p.stock = { sofa: 2, cat: 1 };
  return p;
}
test('El libreto de pueblo incluye 133 frases distintas con dos o más variantes por situación', () => {
  assert.equal(townIds.size, 133);
  assert.equal(new Set(puebloLines.map((line) => line[2])).size, 133);
  const bank = voiceBank(() => 0);
  bank.preview(
    puebloLines.map(([line], i) => ({
      line,
      voice: i % 2 ? 'cristian' : 'ivan',
      file: line + '.wav',
      bytes: new Uint8Array([0]),
    })),
  );
  for (const cue of Object.keys(puebloScenes) as (keyof typeof puebloScenes)[]) {
    const lines = puebloLines.filter((l) => l[1] === cue);
    assert.ok(lines.length > 1 && lines.every((l) => l[2].length < 96 && l[3].length > 5));
    assert.equal(new Set(lines.map(() => bank.select(cue, 512)?.line.id)).size, lines.length, cue);
  }
  const sound = streetVoices(new Ground([]), () => 0);
  sound.townLine('grannyGossip');
  sound.update(0, [], new Vector3(), new Vector3(), true, false, false, false);
  assert.ok(puebloLines.some((l) => l[1] === 'grannyGossip' && l[2] === sound.subtitle));
});
test('Las propuestas de muebles se limitan a poses, sin mascotas, datos extra ni revisiones antiguas', () => {
  const p = design(),
    next = structuredClone(p);
  next.objects[0].angle = 12;
  const move = {
    kind: 'vecinos',
    action: 'rearrange',
    to: a,
    base: layout(p),
    moves: delta(p, next),
  } as const;
  assert.ok(validTurns([{ seq: 1, event: move }]));
  assert.deepEqual(applyMoves(p, move), next);
  assert.equal(p.objects[0].angle, 0);
  assert.equal(applyMoves(next, move), undefined);
  assert.equal(applyMoves(p, { ...move, moves: [[1, 0, 0, 0]] }), undefined);
  for (const moves of [
    [],
    [[0, 0, 0, 24]],
    [[0, -1, 0, 0]],
    [
      [0, 0, 0, 0],
      [0, 0, 0, 0],
    ],
    [[0, 0, 0, 0, 0]],
    [[97, 0, 0, 1]],
  ])
    assert.equal(validSocial({ ...move, moves }), false);
  assert.ok(!validSocial({ ...move, price: 0 }));
  assert.ok(!validSocial({ kind: 'vecinos', action: 'permit', to: 'x' }));
});
test('La sala conserva la decisión del dueño, confirma al invitado y caduca el acceso', () => {
  const body = { ...world(0, 5, 9), y: 0.2 };
  let house = design();
  const houses = {
    sites: new Map([[0, { plan: house }]]),
    info: () => ({ design: house }),
    own: () => 0,
    save: (next: Design) => {
      house = next;
      return '';
    },
  } as unknown as ReturnType<typeof homes>;
  const sent: Barrio[] = [];
  const friend = { id: b, seat: 1, online: true } as Player;
  const room = { playerId: a, play: (event: Barrio) => sent.push(event) } as unknown as RoomClient;
  const s = barrio({
    scene: new Scene(),
    mobile: true,
    body,
    houses,
    connection: () => room,
    players: () => [friend],
    notify: () => {},
    talk: () => {},
    noise: () => {},
    editing: () => false,
  });
  const request: Extract<Barrio, { action: 'rearrange' }> = {
    kind: 'vecinos',
    action: 'rearrange',
    to: a,
    moves: [[0, 220, 900, 1]],
    base: layout(house),
  };
  s.receive(b, 1, request);
  assert.equal(sent.at(-1)?.action, 'stale');
  assert.equal(house.objects[0].angle, 0);
  s.act('permit', b);
  s.step(1, 1, true);
  s.receive(b, 1, request);
  assert.equal(sent.at(-1)?.action, 'ok');
  assert.equal(house.objects[0].angle, 1);
  s.act('permit', b);
  s.step(1, 2, true);
  s.receive(b, 1, { ...request, base: layout(house) });
  assert.equal(sent.at(-1)?.action, 'stale');
  s.act('permit', b);
  s.step(601, 603000, true);
  assert.ok(!s.panel().friends[0].allow);
  s.receive(b, 1, { kind: 'vecinos', action: 'join' });
  assert.equal(s.panel().invited, 1);
  s.step(60, 663000, true);
  assert.equal(s.panel().invited, undefined);
  s.dispose();
});
test('El informativo limita las capturas a siete, se activa por sucesos y borra la sesión', () => {
  const houses = { sites: new Map() } as unknown as ReturnType<typeof homes>;
  const news = newsroom(houses, () => {});
  let images = 0;
  const source = { width: 1024, height: 576 } as HTMLCanvasElement;
  const draw = (n: number) => news.afterDraw(source, n, 'Montijo', 0, false, { x: 0, z: 0 });
  const old = Object.getOwnPropertyDescriptor(globalThis, 'document');
  try {
    Object.defineProperty(globalThis, 'document', {
      configurable: true,
      value: {
        createElement: () => ({
          getContext: () => ({
            drawImage: (canvas: unknown) => {
              assert.equal(canvas, source);
              images++;
            },
          }),
        }),
      },
    });
    draw(0);
    news.note('family');
    draw(1000);
    assert.equal(images, 0);
    for (let i = 1; i <= 9; i++) {
      news.note('married');
      draw(1000 + 2000 * i);
    }
    assert.equal(news.size, 7);
    assert.equal(images, 9);
    news.reset();
    assert.equal(news.size, 0);
  } finally {
    if (old) Object.defineProperty(globalThis, 'document', old);
    else Reflect.deleteProperty(globalThis, 'document');
  }
});

test('La fiesta deja libre el acceso al patio de la casa amueblada', () => {
  const plan = initial();
  furnishSample(plan);
  for (const p of formation(plan)) assert.ok(Math.hypot(p.x - 5.5, p.z - 3.54) > 1.65);
});
test('En karaoke se eligen las tomas disponibles y solo se envía el código del verso', () => {
  const voices = streetVoices(new Ground([]));
  voices.preview(
    ['Y24', 'Y25'].map((line) => ({
      line,
      voice: 'andres',
      file: line + '.webm',
      bytes: new Uint8Array([0]),
    })),
  );
  assert.deepEqual([voices.verse(), voices.verse(), voices.verse()], ['Y24', 'Y25', 'Y24']);
  const e = { kind: 'vecinos', action: 'karaoke', line: 'Y24' };
  assert.ok(validSocial(e));
  assert.ok(!validSocial({ ...e, line: 'A01' }));
  assert.ok(!validSocial({ ...e, bytes: [1] }));
});
