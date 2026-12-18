/** One envelope sample per 50 ms, measured on the public cut. No second decoder or
 * MediaElementAudioSourceNode: a browser always owns the original audio output. */
export function readEnvelope(wave: string) {
  return Float32Array.from([...wave], (char) => parseInt(char, 36) / 35);
}

export function timeline(wave: Float32Array, bars = 120) {
  return Array.from({ length: bars }, (_, i) => {
    const start = Math.floor((i * wave.length) / bars);
    const end = Math.floor(((i + 1) * wave.length) / bars);
    let sum = 0;
    for (let j = start; j < end; j++) sum += wave[j] * wave[j];
    return Math.sqrt(sum / Math.max(1, end - start));
  });
}

export function sample(wave: Float32Array, time: number) {
  const pos = Math.max(0, time * 20);
  const i = Math.floor(pos);
  const f = pos - i;
  return (wave[i] ?? 0) * (1 - f) + (wave[i + 1] ?? 0) * f;
}

export function cueAt(cues: readonly { at: number }[], time: number) {
  return Math.max(
    0,
    cues.findLastIndex((cue) => cue.at <= time),
  );
}

export function positionForKey(key: string, time: number, duration: number) {
  switch (key) {
    case 'Home':
      return 0;
    case 'End':
      return duration;
    case 'ArrowLeft':
    case 'ArrowDown':
      return Math.max(0, time - 5);
    case 'ArrowRight':
    case 'ArrowUp':
      return Math.min(duration, time + 5);
  }
}

// A continuous bank of fibres wraps a ring. Angular displacement and the thread
// spacing respond independently to the speaker's amplitude and its recent tail.
const turn = Math.PI * 2;
const steps = 192;
const sin = Math.sin,
  cos = Math.cos;
const unit = Array.from({ length: steps }, (_, i) => {
  const a = (i * turn) / steps;
  return { a, x: cos(a), y: sin(a) };
});

function render(canvas: HTMLCanvasElement, wave: Float32Array) {
  const surface = canvas.getContext('2d');
  if (!surface) return null;
  const ctx = surface;
  let width = 0,
    height = 0;
  let ink: CanvasGradient;

  function resize() {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    if (!width || !height) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, (width * dpr) / 2, (height * dpr) / 2);

    // A CanvasGradient accepts literal colours, never a CSS var() reference.
    const color = window.getComputedStyle(canvas).color;
    const accent = /^rgba?\(/.test(color) ? color : '#52d9f5';
    ink = ctx.createLinearGradient(-height * 0.36, -height * 0.42, height * 0.44, height * 0.35);
    ink.addColorStop(0, '#426588');
    ink.addColorStop(0.24, accent);
    ink.addColorStop(0.48, '#ecfbff');
    ink.addColorStop(0.71, accent);
    ink.addColorStop(1, '#3066a1');
  }

  function paint(time: number) {
    if (!width || !height) return;
    const g = ctx;
    const scale = Math.min(width * 0.6, height) * 0.448;
    g.clearRect(-width / 2, -height / 2, width, height);
    const amplitude =
      sample(wave, time) * 0.48 + sample(wave, time - 0.07) * 0.32 + sample(wave, time - 0.16) * 0.2;
    const phase = time * 0.52 + 0.82;
    const threads = width < 500 ? 58 : 78;
    const thickness = 0.24 + amplitude * 0.085;

    const frame = unit.map(({ a, x, y }) => {
      const flow = 2 * a - phase * 0.63 + sin(a + phase * 0.6) * 0.91;
      const echo = sample(wave, time - 0.38 * (1 - y));
      const radius =
        0.68 +
        0.086 * cos(3 * a + phase) +
        0.05 * sin(5 * a - phase) +
        echo * 0.048 * sin(a * 13 + phase * 6) +
        0.035 * amplitude;
      return {
        x,
        y,
        radius,
        bias: sin(3 * a + phase * 0.86) * 0.38,
        twist: cos(flow) * thickness,
        lift: sin(flow) * thickness,
        shift: 0.12 * cos(3 * a - phase * 0.3) + 0.03 * sin(a + phase * 0.5),
      };
    });

    g.globalCompositeOperation = 'lighter';
    g.lineJoin = 'round';
    g.strokeStyle = ink;
    for (let i = 0; i < threads; i++) {
      const u = i / (threads - 1);
      const ph = u * turn;
      const sx = cos(ph),
        sy = sin(ph);
      g.beginPath();
      for (const { x, y, radius, bias, twist, lift, shift } of frame) {
        const r = radius + sx * twist + sy * lift * 0.52;
        const z = shift + sy * twist - sx * lift;
        const k = scale * (1 + z * 0.22);
        const px = (x * r * 1.17 + y * z * 0.32) * k;
        const py = (y * r * 0.89 + x * bias * z * 0.6 + z * 0.22) * k;
        g.lineTo(px, py);
      }
      g.closePath();
      g.globalAlpha = 0.16 + 0.49 * Math.pow(Math.max(0, cos(ph + phase * 0.39)), 6);
      g.lineWidth = width < 500 ? 0.74 : 0.91;
      g.stroke();
    }
    g.globalCompositeOperation = 'source-over';
    g.globalAlpha = 1;
  }
  return { resize, paint };
}

/** Keep at most one frame queued. Seeking and resizes also refresh the still. */
export function attachVoiceArt(canvas: HTMLCanvasElement, audio: HTMLAudioElement, wave: Float32Array) {
  const renderer = render(canvas, wave);
  if (!renderer) return;
  const { paint, resize: resizeArt } = renderer;
  let frame: number | undefined;
  let disposed = false;
  let visible = true;
  let running = !audio.paused && audio.readyState >= 3;
  let last = -1;
  let lastFrame = -1;
  function cancel() {
    if (frame !== undefined) cancelAnimationFrame(frame);
    frame = undefined;
  }
  function tick(now: number) {
    frame = undefined;
    if (disposed || !running || !visible || document.hidden || audio.paused || audio.ended) return;
    const time = audio.currentTime;
    if (time !== last && now - lastFrame >= 1000 / 45) {
      paint(time);
      last = time;
      lastFrame = now;
    }
    frame = requestAnimationFrame(tick);
  }
  function refresh() {
    cancel();
    if (!disposed && visible && !document.hidden) {
      if (last !== audio.currentTime) {
        paint(audio.currentTime);
        last = audio.currentTime;
      }
      if (running && !audio.paused && !audio.ended) frame = requestAnimationFrame(tick);
    }
  }
  function resize() {
    if (!disposed) {
      resizeArt();
      last = -1;
      refresh();
    }
  }
  function play() {
    running = true;
    refresh();
  }
  function stop() {
    running = false;
    refresh();
  }
  const size = typeof ResizeObserver === 'undefined' ? null : new ResizeObserver(resize);
  const view =
    typeof IntersectionObserver === 'undefined'
      ? null
      : new IntersectionObserver((entries) => {
          visible = entries[entries.length - 1].isIntersecting;
          refresh();
        });
  const listeners: Record<string, () => void> = {
    playing: play,
    pause: stop,
    waiting: stop,
    ended: stop,
    error: stop,
    emptied: stop,
    seeked: refresh,
  };
  Object.entries(listeners).forEach(([name, listener]) => audio.addEventListener(name, listener));
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('resize', resize);
  resize();
  size?.observe(canvas);
  view?.observe(canvas);
  return () => {
    disposed = true;
    cancel();
    size?.disconnect();
    view?.disconnect();
    window.removeEventListener('resize', resize);
    document.removeEventListener('visibilitychange', refresh);
    Object.entries(listeners).forEach(([name, listener]) => audio.removeEventListener(name, listener));
  };
}
