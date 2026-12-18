import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { runInNewContext } from 'node:vm';
import { INTRO_BOOTSTRAP, INTRO_SEEN_KEY } from '../src/components/effects/intro-bootstrap';

const file = (name: string) =>
  readFileSync(new URL('../src/components/effects/' + name, import.meta.url), 'utf8');
const mobile = [
  { x: 35, y: 316 },
  { x: 355, y: 316 },
  { x: 355, y: 561 },
  { x: 35, y: 561 },
];
const desktop = [
  { x: 787, y: 265 },
  { x: 1291, y: 192 },
  { x: 1314, y: 618 },
  { x: 802, y: 613 },
];

function stage(width = 390, height = 844, corners = mobile, seen = false) {
  const page = new EventTarget();
  const dataset: Record<string, string> = {};
  const frames = new Map<number, FrameRequestCallback>();
  const alarms = new Map<number, { fn: () => void; ms: number }>();
  const effects = new Map<
    string,
    { frames: Keyframe[]; duration: number; cancelled: boolean; complete: () => void }
  >();
  const storage = new Map<string, string>(seen ? [[INTRO_SEEN_KEY, '1']] : []);
  const logo = {
    complete: true,
    naturalWidth: 512,
    getBoundingClientRect: () => ({ width: Math.min(420, width * 0.58) }),
  };
  let serial = 0;
  let loaded = true;
  const intro = {
    contains: () => false,
    clientWidth: width,
    clientHeight: height,
    getAnimations: () => [],
    querySelector: (selector: string) =>
      selector === 'img'
        ? logo
        : {
            animate: (frames: Keyframe[], opts: { duration: number }) => {
              let complete!: () => void;
              const finished = new Promise<void>((resolve) => {
                complete = resolve;
              });
              const entry = { frames, duration: opts.duration, complete, cancelled: false };
              effects.set(selector, entry);
              return {
                finished,
                cancel: () => {
                  entry.cancelled = true;
                },
              };
            },
          },
  };
  const doc = Object.assign(new EventTarget(), {
    hidden: false,
    documentElement: { dataset },
    querySelector: () => (loaded ? intro : null),
    querySelectorAll: () =>
      corners
        .map((corner, i) => ({ dataset: { crtCorner: i }, getBoundingClientRect: () => corner }))
        .reverse(),
  });
  const globals = {
    location: { pathname: '/', hash: '' },
    scrollY: 0,
    innerWidth: width,
    innerHeight: height,
    performance: { getEntriesByType: () => [{ type: 'navigate' }] },
    sessionStorage: {
      getItem: (key: string) => storage.get(key),
      setItem: (key: string, v: string) => storage.set(key, v),
    },
    window: page,
    document: doc,
    AbortController,
    requestAnimationFrame: (fn: FrameRequestCallback) => {
      frames.set(++serial, fn);
      return serial;
    },
    cancelAnimationFrame: (n: number) => frames.delete(n),
    setTimeout: (fn: () => void, ms: number) => {
      alarms.set(++serial, { fn, ms });
      return serial;
    },
    clearTimeout: (n: number) => alarms.delete(n),
    // esbuild uses this identity helper when running TypeScript directly with tsx.
    __name: (fn: unknown) => fn,
  };
  runInNewContext(INTRO_BOOTSTRAP, globals);
  const tick = (ms: number) => {
    const callbacks = [...frames.values()];
    frames.clear();
    for (const fn of callbacks) fn(ms);
  };
  const ended = () => {
    assert.equal(dataset.brandOpening, undefined);
    assert.equal(dataset.skipBrandOpening, 'true');
    assert.equal(alarms.size, 0);
    assert.equal(frames.size, 0);
    for (const animation of effects.values()) assert.ok(animation.cancelled);
  };
  return {
    page,
    doc,
    globals,
    dataset,
    storage,
    tick,
    effects,
    logo,
    alarms,
    ended,
    unmount: () => {
      loaded = false;
    },
  };
}

describe('First-visit brand opening', () => {
  it('uses the original identity, initial HTML controls and one animation regardless of preference', () => {
    const source = file('IntroCinematic.tsx'),
      css = file('IntroCinematic.module.css');
    assert.match(source, /src="\/brand\/latech-logo.webp"/);
    assert.match(source, /Tu imaginación es nuestro límite\./);
    assert.match(source, /data-skip-intro=""[\s\S]+Saltar entrada/);
    assert.match(css, /mask:url\('\/brand\/latech-logo.webp'\)/);
    assert.match(css, /failOpen/);
    assert.doesNotMatch(
      source + css + INTRO_BOOTSTRAP,
      /prefers-reduced-motion|canplaythrough|setInterval/,
    );
  });
  for (const [width, height, corners] of [
    [390, 844, mobile],
    [1440, 900, desktop],
  ] as const) {
    it(
      'reaches all four glass corners at ' + width + ' and dissolves without stretching the logo',
      async () => {
        const s = stage(width, height, corners);
        assert.equal(s.dataset.brandOpening, 'loading');
        s.tick(100);
        s.tick(940);
        assert.equal(s.effects.size, 0);
        assert.equal(s.storage.get(INTRO_SEEN_KEY), '1');
        s.tick(1050);
        assert.equal(s.dataset.brandOpening, 'revealing');
        const screen = s.effects.get('[data-camera]')!;
        const logo = s.effects.get('[data-transfer]')!;
        assert.equal(screen.duration, 990);
        assert.equal(screen.frames.length, logo.frames.length);
        assert.ok(screen.frames.length >= 40);
        let prev = -1;
        for (const [index, f] of screen.frames.entries()) {
          assert.ok(Number(f.offset) > prev);
          prev = Number(f.offset);
          const m = String(f.transform).slice(9, -1).split(',').map(Number);
          const points = [
            [0, 0],
            [width, 0],
            [width, height],
            [0, height],
          ].map(([x, y]) => {
            const z = m[3] * x + m[7] * y + m[15];
            return { x: (m[0] * x + m[4] * y + m[12]) / z, y: (m[1] * x + m[5] * y + m[13]) / z };
          });
          if (prev >= 0.84)
            for (const [j, p] of points.entries()) {
              assert.ok(Math.hypot(p.x - corners[j].x, p.y - corners[j].y) < 0.001);
            }
          const dist = (i: number, j: number) =>
            Math.hypot(points[i].x - points[j].x, points[i].y - points[j].y);
          const [sx, sy] = String(logo.frames[index].transform).slice(6, -1).split(',').map(Number);
          const zoomX = ((dist(0, 1) + dist(2, 3)) * sx) / (2 * width);
          const zoomY = ((dist(0, 3) + dist(1, 2)) * sy) / (2 * height);
          assert.ok(Math.abs(zoomX - zoomY) < 0.00001);
          if (prev < 0.79) assert.equal(f.opacity, 1);
        }
        assert.equal(screen.frames.at(-1)?.opacity, 0);
        screen.complete();
        await new Promise((resolve) => setImmediate(resolve));
        s.ended();
      },
    );
  }
  it('a delayed logo gets a readable interval but a missing one never strands the visitor', () => {
    const s = stage();
    s.logo.complete = false;
    s.tick(100);
    s.tick(1100);
    s.logo.complete = true;
    s.tick(1150);
    s.tick(1450);
    assert.equal(s.effects.size, 0);
    s.tick(1590);
    assert.ok(s.effects.has('[data-transfer]'));
    const failed = stage();
    failed.logo.naturalWidth = 0;
    failed.tick(100);
    failed.tick(1660);
    assert.equal(failed.effects.get('[data-camera]')?.duration, 450);
    assert.equal(failed.effects.has('[data-transfer]'), false);
  });
  it('protects back navigation, touch, tab, escape, hidden documents, wheel, rotation and page exit', () => {
    for (const name of [
      'popstate',
      'hashchange',
      'wheel',
      'touchmove',
      'pagehide',
      'resize',
      'visibilitychange',
      'Tab',
      'Escape',
    ]) {
      const s = stage();
      s.tick(100);
      s.tick(1200);
      if (name === 'resize') s.globals.innerWidth = 844;
      if (name === 'visibilitychange') {
        s.doc.hidden = true;
        s.doc.dispatchEvent(new Event(name));
      } else if (name === 'Tab' || name === 'Escape')
        s.page.dispatchEvent(Object.assign(new Event('keydown'), { key: name }));
      else s.page.dispatchEvent(new Event(name));
      s.ended();
    }
  });
  it('fails open when rendering has stalled, and explicitly replays a repeat visit', () => {
    const s = stage(390, 844, mobile, true);
    assert.equal(s.dataset.brandOpening, undefined);
    s.page.dispatchEvent(new Event('latech:replay-intro'));
    assert.equal(s.dataset.brandOpening, 'loading');
    s.unmount();
    s.tick(100);
    s.tick(1900);
    const [alarm] = s.alarms.values();
    assert.equal(alarm.ms, 4200);
    alarm.fn();
    s.ended();
  });
});
