/* eslint-disable @typescript-eslint/no-require-imports -- Local-only CLI, runs through render-local-course.ts. */
const { join, resolve } = require('node:path');
const fs = require('node:fs');
const { spawn, spawnSync } = require('node:child_process');
const { once } = require('node:events');
const { getJson, getAssets, createCanvas, kit, out, W, H, TWO } = require('./kit.cjs');
const { design } = require('./composition.cjs');
const args = new Set(process.argv.slice(3)),
  order = Number(process.argv[2]);
if (process.env.VERCEL || !Number.isInteger(order) || order < 0 || order > 5)
  throw new Error('Solo para montaje local');
const name = 'modulo-' + order;
const plan = getJson(name + '.plan.json');
const { fps, total } = plan;
const sampleRate = 44100;
const pathTo = (suffix) => join(out, name + suffix);
const release = resolve('.local/curso-media');
const gallery = resolve(out, 'pruebas');
for (const folder of [gallery, release]) fs.mkdirSync(folder, { recursive: true });
function run(program, args) {
  const result = spawnSync(program, args, { encoding: 'utf8', windowsHide: true });
  if (result.status !== 0) throw new Error('Fallo en ' + program + ' ' + (result.stderr || result.error));
  return result.stdout.trim();
}
function score() {
  const raw = Buffer.alloc(Math.round((total / fps) * sampleRate) * 2);
  const bus = new Float32Array(raw.length / 2);
  // A very low open fifth and a short struck-metal sound mark the chapter, not every slide.
  const notes = [220, 246.94, 293.665, 329.63, 369.99, 440, 493.88];
  const stamp = (start, freq, amp, decay) => {
    const at = Math.round(start * sampleRate);
    for (let j = 0; j < sampleRate * decay * 5 && j + at < bus.length; j++) {
      const t = j / sampleRate,
        ang = TWO * freq * t;
      bus[at + j] +=
        amp *
        (1 - Math.exp(-t * 136)) *
        Math.exp(-t / decay) *
        (0.71 * Math.sin(ang) +
          0.26 * Math.sin(ang * 1.998) +
          0.09 * Math.sin(ang * 4.08) * Math.exp(-t * 12));
    }
  };
  const amplitudes = [];
  const addVoice = (take) => {
    const wav = fs.readFileSync(join(out, take.id + '.wav'));
    const off = wav.indexOf('data') + 8;
    if (off < 8 || wav.readUInt32LE(24) !== 22050 || wav.readUInt16LE(22) !== 1)
      throw Error('Formato de locución no reconocido');
    const start = Math.round((take.begin / fps) * sampleRate);
    for (let j = 0; j < (wav.length - off) / 2; j++) {
      const sample = wav.readInt16LE(off + 2 * j) / 32768;
      const next = j + 1 >= (wav.length - off) / 2 ? 0 : wav.readInt16LE(off + 2 * j + 2) / 32768;
      bus[start + j * 2] += sample;
      bus[start + j * 2 + 1] += (next + sample) * 0.5;
    }
  };
  for (const [k, shot] of plan.shots.entries()) {
    const t = shot.start / fps;
    stamp(t + 0.07, notes[k % 4], 0.055, 0.27);
    stamp(t + 0.22, notes[(k % 4) + 2], 0.04, 0.337);
    if (k === 0) {
      stamp(t + 0.45, notes[5], 0.038, 0.42);
      stamp(t + 0.68, notes[2] / 2, 0.032, 0.64);
    }
    for (const take of shot.takes) addVoice(take);
  }
  stamp(total / fps - 1.812, notes[2], 0.065, 0.454);
  stamp(total / fps - 1.643, notes[5], 0.04, 0.428);
  for (let i = 0; i < bus.length; i++) {
    const frame = Math.floor((i * fps) / sampleRate);
    amplitudes[frame] = (amplitudes[frame] ?? 0) + bus[i] * bus[i];
    raw.writeInt16LE(Math.round(32767 * Math.min(0.992, Math.max(-0.992, bus[i]))), 2 * i);
  }
  fs.writeFileSync(pathTo('.pcm'), raw);
  return amplitudes.map((n) => Math.sqrt((n * fps) / sampleRate));
}
function command(version, ext) {
  const codec = args.has('--cpu')
    ? ['-c:v', 'libx264', '-preset', 'veryfast', '-crf', '16', '-threads', '3']
    : [
        '-c:v',
        'h264_nvenc',
        '-preset',
        'p5',
        '-rc',
        'vbr',
        '-cq',
        '17',
        '-b:v',
        '0',
        '-maxrate',
        '13M',
        '-bufsize',
        '26M',
      ];
  const common = [
    '-hide_banner',
    '-loglevel',
    'error',
    '-y',
    '-threads',
    '2',
    '-f',
    'rawvideo',
    '-pix_fmt',
    'rgba',
    '-s',
    W + 'x' + H,
    '-r',
    String(fps),
    '-i',
    'pipe:0',
    '-f',
    's16le',
    '-ar',
    String(sampleRate),
    '-ac',
    '1',
    '-i',
    pathTo('.pcm'),
  ];
  const color = [
    '-vf',
    'scale=out_color_matrix=bt709:out_range=tv,format=yuv420p',
    '-colorspace',
    'bt709',
    '-color_primaries',
    'bt709',
    '-color_trc',
    'bt709',
  ];
  const sound = [
    '-c:a',
    'aac',
    '-b:a',
    '160k',
    '-ac',
    '1',
    '-ar',
    '44100',
    '-af',
    'highpass=f=70,equalizer=f=2700:t=q:w=1:g=1.5,acompressor=threshold=0.16:ratio=1.4:attack=16:release=145,loudnorm=I=-16:TP=-1.7:LRA=7,aresample=44100,apad,atrim=end_sample=' +
      Math.round((sampleRate * total) / fps),
  ];
  return [
    ...common,
    ...color,
    ...codec,
    '-g',
    '60',
    '-profile:v',
    'high',
    ...sound,
    ...(args.has('--test') ? ['-t', '10'] : []),
    '-movflags',
    '+faststart',
    '-metadata',
    'title=' + plan.title,
    '-metadata',
    'artist=Latech',
    '-metadata',
    'comment=' + version,
    pathTo(ext),
  ];
}
async function render() {
  const canvas = createCanvas(W, H),
    images = await getAssets(plan);
  const d = kit(canvas, images, plan, args.has('--samples'));
  d.sound = score();
  const { frame } = design(d);
  frame(0, true);
  fs.writeFileSync(pathTo('.webp'), await canvas.encode('webp', 91));
  if (args.has('--samples')) {
    fs.writeFileSync(join(gallery, order + '-poster.jpg'), await canvas.encode('jpeg', 91));
    for (const [k, shot] of plan.shots.entries()) {
      for (const take of shot.takes) {
        frame(Math.floor(0.28 * take.begin + 0.72 * take.stop));
        fs.writeFileSync(join(gallery, take.id + '.jpg'), await canvas.encode('jpeg', 91));
      }
      console.log(order, k, shot.title, '✓');
    }
    return;
  }
  const quick = args.has('--test');
  const ext = quick ? '.review.mp4' : '.new.mp4',
    version = plan.info.edition;
  const target = quick ? Math.min(total, 10 * fps) : total;
  const ffmpeg = spawn('ffmpeg', command(version, ext), {
    stdio: ['pipe', 'ignore', 'pipe'],
    windowsHide: true,
  });
  let message = '';
  ffmpeg.stderr.on('data', (data) => {
    message += data.toString();
  });
  const done = once(ffmpeg, 'close');
  ffmpeg.stdin.on('error', () => {});
  const started = Date.now();
  for (let n = 0; n < target; n++) {
    try {
      frame(n);
    } catch (err) {
      ffmpeg.stdin.end();
      throw err;
    }
    if (!ffmpeg.stdin.write(canvas.data())) {
      try {
        await once(ffmpeg.stdin, 'drain');
      } catch {
        break;
      }
    }
    if (n % 600 === 599)
      console.log(name, n + 1, '/', total, (((n + 1) * 1000) / (Date.now() - started)).toFixed(1) + ' fps');
  }
  ffmpeg.stdin.end();
  if ((await done)[0] !== 0) throw new Error(message || 'FFmpeg no ha completado la película.');
  const results = JSON.parse(
    run('ffprobe', [
      '-v',
      'error',
      '-show_entries',
      'stream=codec_name,codec_type,width,height,nb_frames,duration',
      '-of',
      'json',
      pathTo(ext),
    ]),
  );
  const picture = results.streams.find((s) => s.codec_type === 'video'),
    audio = results.streams.find((s) => s.codec_type === 'audio');
  if (
    picture?.codec_name !== 'h264' ||
    picture.width !== W ||
    picture.height !== H ||
    Number(picture.nb_frames) !== target ||
    audio?.codec_name !== 'aac' ||
    Math.abs(Number(audio.duration) - target / fps) > 0.003
  )
    throw Error(JSON.stringify(results));
  console.log(
    name,
    Math.round((Date.now() - started) / 1000) + ' s',
    picture.nb_frames + ' frames',
    audio.duration + ' s de voz',
    Math.round(fs.statSync(pathTo(ext)).size / 1048576) + ' MiB',
  );
  if (quick) return;
  // New edition, saved only after picture, narration, subtitles and chapter numbers are verified.
  fs.writeFileSync(pathTo('.json'), JSON.stringify(plan.info, null, 2) + '\n');
  fs.copyFileSync(pathTo(ext), join(release, name + '.mp4'));
  for (const suffix of ['.webp', '.vtt', '.json'])
    fs.copyFileSync(pathTo(suffix), join(release, name + suffix));
}
render().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
