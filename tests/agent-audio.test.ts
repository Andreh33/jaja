import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync, readdirSync } from 'node:fs';
import { conversation } from '../src/app/(es)/tienda/agente-ia/edition';
import {
  attachVoiceArt,
  cueAt,
  positionForKey,
  readEnvelope,
  sample,
  timeline,
} from '../src/components/shared/AudioPlayerArt';

test('La demo solo publica el montaje revisado y su transcripción en castellano', () => {
  const directory = new URL('../public/audio/', import.meta.url);
  const versions = readdirSync(directory).filter((name) => name.startsWith('agente-'));
  assert.deepEqual(versions, [conversation.src.split('/').at(-1)]);
  const bytes = readFileSync(new URL('../public' + conversation.src, import.meta.url));
  assert.equal(
    createHash('sha256').update(bytes).digest('hex'),
    'fb740b4d23391a7fd3604622c406c37533efe64c4ad6883b17128733e2737ef2',
  );
  const { cues, duration } = conversation;
  assert.equal(cues[0].at, 0);
  assert.equal(cues.filter((cue) => 'chapter' in cue).length, 5);
  for (const [i, cue] of cues.entries()) {
    assert.ok(cue.at < duration);
    if (i > 0) assert.ok(cue.at > cues[i - 1].at);
    assert.ok(cue.line.length > 0);
    assert.doesNotMatch(cue.line, /[\d@]/u);
    assert.equal(cueAt(cues, cue.at), i);
  }
  assert.equal(cueAt(cues, duration), cues.length - 1);
});

test('El lienzo y la barra representan la misma señal y respetan sus límites', () => {
  const wave = readEnvelope(conversation.envelope);
  assert.equal(wave.length, Math.round(conversation.duration * 20));
  assert.ok(wave.every((v) => Number.isFinite(v) && v >= 0 && v <= 1));
  assert.equal(sample(wave, conversation.duration), 0);
  assert.equal(sample(wave, -0.2), wave[0]);
  assert.equal(sample(readEnvelope('0z'), 0.025), 0.5);
  const bars = timeline(wave);
  assert.equal(bars.length, 120);
  assert.ok(Math.max(...bars) - Math.min(...bars) > 0.5);
});

test('Los saltos por teclado funcionan sin sonido y respetan el principio y el final', () => {
  const end = conversation.duration;
  for (const key of ['ArrowUp', 'ArrowRight']) {
    assert.equal(positionForKey(key, 17, end), 22);
    assert.equal(positionForKey(key, end - 1, end), end);
  }
  for (const key of ['ArrowDown', 'ArrowLeft']) {
    assert.equal(positionForKey(key, 17, end), 12);
    assert.equal(positionForKey(key, 1, end), 0);
  }
  assert.equal(positionForKey('Home', 8, end), 0);
  assert.equal(positionForKey('End', 8, end), end);
  assert.equal(positionForKey('Tab', 8, end), undefined);
});

test('El ciclo de Strict Mode no duplica el lienzo ni deja animaciones al pausar, ocultar o desmontar', () => {
  const frames = new Map<number, FrameRequestCallback>();
  const media = Object.assign(new EventTarget(), {
    paused: true,
    ended: false,
    currentTime: 0,
    readyState: 4,
  });
  const doc = Object.assign(new EventTarget(), { hidden: false });
  const colors: string[] = [];
  let next = 0,
    painted = 0;
  const noOp = () => {};
  const ctx = {
    setTransform: noOp,
    beginPath: noOp,
    lineTo: noOp,
    closePath: noOp,
    stroke: noOp,
    clearRect() {
      painted++;
    },
    createLinearGradient() {
      return {
        addColorStop(_offset: number, color: string) {
          colors.push(color);
        },
      };
    },
  };
  const canvas = { clientWidth: 320, clientHeight: 240, getContext: () => ctx };
  const globals = {
    document: doc,
    window: Object.assign(new EventTarget(), {
      devicePixelRatio: 1,
      getComputedStyle: () => ({ color: 'rgb(82, 217, 245)' }),
    }),
    requestAnimationFrame(fn: FrameRequestCallback) {
      frames.set(++next, fn);
      return next;
    },
    cancelAnimationFrame(id: number) {
      frames.delete(id);
    },
  };
  const mount = () =>
    attachVoiceArt(
      canvas as unknown as HTMLCanvasElement,
      media as unknown as HTMLAudioElement,
      readEnvelope(conversation.envelope),
    );
  const emit = (event: string) => media.dispatchEvent(new Event(event));
  Object.assign(globalThis, globals);
  try {
    const first = mount();
    first?.();
    const detach = mount();
    assert.ok(colors.every((color) => !color.includes('var(')));
    assert.ok(colors.includes('rgb(82, 217, 245)'));
    assert.equal(frames.size, 0);

    media.paused = false;
    emit('playing');
    emit('playing');
    assert.equal(frames.size, 1);
    const callback = frames.get(next);
    assert.ok(callback);
    frames.delete(next);
    media.currentTime = 0.5;
    callback(500);
    assert.equal(frames.size, 1);
    media.paused = true;
    emit('pause');
    assert.equal(frames.size, 0);
    const before = painted;
    media.currentTime = 10;
    emit('seeked');
    assert.equal(painted, before + 1);
    assert.equal(frames.size, 0);
    media.paused = false;
    emit('playing');
    emit('waiting');
    assert.equal(frames.size, 0);
    emit('playing');
    assert.equal(frames.size, 1);
    doc.hidden = true;
    doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(frames.size, 0);
    doc.hidden = false;
    doc.dispatchEvent(new Event('visibilitychange'));
    assert.equal(frames.size, 1);
    emit('error');
    assert.equal(frames.size, 0);
    emit('playing');
    assert.equal(frames.size, 1);
    detach?.();
    emit('playing');
    assert.equal(frames.size, 0);
  } finally {
    for (const key of Object.keys(globals)) Reflect.deleteProperty(globalThis, key);
  }
});
