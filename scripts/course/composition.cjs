/* eslint-disable @typescript-eslint/no-require-imports -- Offline Node graphics toolkit. */
const { C, W, H, clamp, smooth, mix, ease, map, two, PI, TWO } = require('./kit.cjs');
const labels = require('./headings.json');
const { drawCase } = require('./scenes.cjs');
function design(d) {
  const { ctx, plan, line, box, txt, icon, fade, move, wrap, photo, windowed } = d;
  const names = ['Diagnóstico', 'Escucha', 'Propuesta', 'Demostración', 'Negociación', 'Seguimiento'];
  const introTitle = [
    'La llamada del colegio',
    'Más presupuestos',
    'El código de una pieza',
    'El momento de elegir',
    'La oferta que falta',
    'El relevo de mañana',
  ];
  const source = (shot) => '/district/backdrops/' + shot.project + '.webp';
  const md = plan.order;
  const duration = plan.total / plan.fps;
  function pulse(x, y, t, col = C.cyan, scale = 1) {
    const shift = Math.cos(t * 2.7) * 0.32;
    move(
      x,
      y,
      () => {
        for (let i = 0; i < 19; i++) {
          const a = i / 18,
            b = Math.sin(PI * a);
          const len = 3 + b * (12 + 10 * Math.sin(i * 3 + t * 4) + 7 * Math.cos(i * 0.817 - 4 * t + shift));
          line(7 * i, -len, 7 * i, len, col, 3);
        }
      },
      scale,
    );
  }
  function top(k, at) {
    const x = 92,
      y = 50;
    photo('/brand/latech-logo.webp', x, y, 87, 54, 'contain');
    txt('Formación comercial', 197, y + 39, 34, C.light, 'bold');
    txt(names[md], 1818, y + 39, 32, C.muted, 'regular', 'right');
    const startX = 631;
    for (let j = 0; j < 5; j++) {
      const x = startX + j * 122;
      const shot = plan.shots[j];
      const pct = map(at, shot.start, shot.stop);
      box(x, 78, 109, 4, 2, C.line);
      if (pct > 0) box(x, 78, 109 * pct, 4, 2, j === k ? C.cyan : '#6c94a7');
    }
  }
  function titleScreen(time, poster = false) {
    const first = plan.shots[0],
      v = poster ? 1 : ease(time / 0.923);
    const img =
      md === 2 ? '/estudio/120-mark-ii.webp' : md === 3 ? '/estudio/ford-kuga.webp' : source(first);
    const push = poster ? 0 : time * 8.15;
    box(0, 0, W, H, 0, C.ink);
    windowed(824, 0, 1096, 1080, 0, () => photo(img, 824 - push, -push, 1096 + 2 * push, H + 2 * push));
    const shade = ctx.createLinearGradient(826, 100, 1520, 100);
    shade.addColorStop(0, C.ink);
    shade.addColorStop(1, '#080d1400');
    box(820, 0, 726, H, 0, shade);
    box(0, 0, 826, H, 0, C.ink);
    const base = ctx.createLinearGradient(0, 750, 0, 1080);
    base.addColorStop(0, '#080d1400');
    base.addColorStop(1, '#080d14bd');
    box(0, 730, W, 350, 0, base);
    move(96, 94, () => {
      photo('/brand/latech-logo.webp', 0, -2, 121, 68, 'contain');
      txt('Formación comercial', 146, 46, 43, C.light, 'bold');
    });
    const x = 104;
    fade(v, () =>
      move(x, 385 + 51 * (1 - v), () => {
        txt('CLASE  ' + two(md + 1) + '   /   06', 0, -22, 35, C.cyan, 'mono');
        const n = wrap(introTitle[md], -5, 138, 966, 122, C.light, 'display', 127);
        line(0, 138 + n * 127 - 74, 92 * v, 138 + n * 127 - 74, C.cyan, 5);
        txt(plan.skill, 124, 138 + n * 127 - 62, 44, C.muted, 'bold');
      }),
    );
    pulse(110, 969, time);
    txt('Latech', 277, 981, 32, C.light, 'bold');
    txt(plan.subject, 1810, 979, 34, C.light, 'regular', 'right', 1014);
  }
  function frame(frame, forcePoster = false) {
    const shotIndex = plan.shots.findIndex((q) => q.stop > frame);
    const shot = plan.shots[Math.max(0, shotIndex)];
    const a = shot.takes;
    const k = Math.max(0, shotIndex);
    const localSeconds = (frame - shot.start) / plan.fps;
    const order = Math.max(
      0,
      a.findLastIndex((take) => take.begin <= frame + 7),
    );
    const take = a[order],
      t = frame / plan.fps;
    const local = (frame - take.begin) / plan.fps,
      u = map(frame, take.begin, take.stop);
    const labelsHere = labels[md][k];
    const p = {
      md,
      k,
      shot,
      frame,
      index: order,
      u,
      t,
      local,
      localSeconds,
      phrase: take.text,
      bg: source(shot),
      cue: labelsHere[order + 1],
      since: (i) => (frame - a[Math.min(i, a.length - 1)].begin) / plan.fps,
      at: (i, delay = 0, speed = 0.68) =>
        ease(((frame - a[Math.min(i, a.length - 1)].begin) / plan.fps - delay) / speed),
      labels: labelsHere,
    };
    if (forcePoster || (!k && t < 1.793)) {
      titleScreen(t, forcePoster);
      return;
    }
    box(0, 0, W, H, 0, C.ink);
    const show = ease((localSeconds - (k ? 0.065 : 1.824)) / 0.584);
    const firstContent = k === 0 ? 2.16 : 0.76;
    top(k, frame);
    const movingTitle = order === 0 && localSeconds < firstContent + 1.2;
    const gap = (1 - show) * 47;
    fade(movingTitle ? show : 1, () =>
      move(99, 151 + gap, () => {
        txt(two(md + 1) + '   /   ' + two(k + 1), 0, 49, 32, C.cyan, 'mono');
        txt(labelsHere[0], 223, 54, 70, C.light, 'display', 'left', 1490);
      }),
    );
    line(99, 252, 1812, 252, C.line, 1.5);
    move(97, 287 + 16 * (1 - show), () => {
      windowed(-15, -12, 1756, 598, 0, () => drawCase(d, p));
    });
    line(100, 884, 1814, 884, C.line, 1.5);
    // Reserve the bottom strip for the external closed captions on narrow players.
    const light = ease((local + 0.225) / 0.477);
    fade(light, () =>
      move(99, 933 + 12 * (1 - light), () => {
        icon('arrow', 21, -3, 44, C.cyan);
        txt(p.cue, 68, 9, 38, C.cyan, 'bold', 'left', 1030);
      }),
    );
    txt('Caso de práctica', 1817, 943, 25, C.muted, 'mono', 'right');
    const into = k === 0 ? map(t, 1.78, 2.38) : map(localSeconds, 0, 0.556);
    if (into < 1) {
      const cover = 1920 * (1 - smooth(into));
      if (k === 0) windowed(0, 0, cover, H, 0, () => titleScreen(t));
      else box(0, 0, cover, H, 0, C.ink);
      box(cover - 21, 0, 25, H, 0, C.cyan);
    }
    const remain = (shot.stop - frame) / plan.fps;
    if (k < 4 && remain < 0.332) box(0, 0, W * smooth(1 - remain / 0.332), H, 0, C.ink);
    const tail = 2.32 + (plan.padding ?? 0) / plan.fps;
    if (k === 4 && remain < tail) {
      const x = smooth((tail - remain) / 0.751);
      fade(x, () => {
        box(0, 0, W, H, 0, C.ink);
        move(960, 426 + (1 - x) * 62, () => {
          photo('/brand/latech-logo.webp', -109, -137, 218, 122, 'contain');
          txt(
            md === 5 ? 'Empieza el ensayo final.' : 'Tu turno.',
            0,
            95,
            111,
            C.light,
            'display',
            'center',
            1491,
          );
          txt(
            md === 5 ? '24 preguntas  /  5 decisiones' : 'Abre el ejercicio que hay debajo del vídeo.',
            0,
            204,
            49,
            C.cyan,
            'bold',
            'center',
          );
        });
      });
    }
    if (t > duration - 0.28) fade(smooth((t - duration + 0.28) / 0.28), () => box(0, 0, W, H, 0, C.ink));
  }
  return { frame, pulse, clamp, smooth, PI, TWO, mix };
}
module.exports = { design };
