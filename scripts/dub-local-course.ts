/** Local voice for the workshop and branching call. Requires Piper + DaveFX in .local/voz. */
import { spawnSync } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { COURSE_VERSION } from '../src/lib/curso-content';
import { WORKSHOPS } from '../src/lib/curso-workshop';
import { CONTACT } from '../src/lib/curso-lab';
import { RECALL } from '../src/lib/curso-recall';

const output = resolve('.local/curso-media', COURSE_VERSION);
const build = resolve('.local/curso-build/voice');
const voice = resolve('.local/voz');
const tasks = WORKSHOPS.flatMap((w, i) =>
  w.dialogue.map(([role, text], j) => ({ name: 'modulo-' + i + '-turno-' + j, role, text })),
);
tasks.push({ name: 'modulo-1-voz-0', text: CONTACT[0].client, role: 'Cliente' });
for (const [i, step] of CONTACT.entries()) {
  for (const [j, row] of step.replies.entries()) {
    tasks.push({ name: 'modulo-1-voz-' + (1 + i * 2 + j), text: row.answer, role: 'Cliente' });
  }
}

for (const [i, group] of RECALL.entries()) {
  for (const [j, row] of group.entries()) {
    const root = 'modulo-' + i + '-repaso-';
    tasks.push({ name: root + j * 2, role: 'Locución', text: row.lead + ' ' + row.ask });
    tasks.push({ name: root + (j * 2 + 1), role: 'Locución', text: row.reply });
  }
}

const script = `# Local dubbing only. Scripts/dub-local-course.ts produces this file.
from pathlib import Path
import wave, json, subprocess
from piper_tts import PiperVoice, SynthesisConfig
root = Path(__file__).parent
manifest = json.loads((root/'manifest.json').read_text(encoding='utf8'))
model = Path(manifest['model'])
voice = PiperVoice.load(model)
output = Path(manifest['output'])
config = SynthesisConfig(length_scale=1.03,noise_scale=.538,noise_w_scale=.615,sentence_silence=.15)
for item in manifest['tasks']:
    filename = item['name']
    wav = root/(filename+'.wav')
    line = item['text'].replace('Latech','Látec').replace('CRM','ce erre eme')
    line = line.replace('800 €','ochocientos euros').replace('80 €','ochenta euros').replace('IVA no incluido.','El iva se calcula aparte.').replace('IVA','iva')
    line = line.replace('800 apariciones, 40 clics y 2 consultas','ochocientas apariciones, cuarenta clics y dos consultas')
    with wave.open(str(wav),'wb') as f:
        voice.synthesize_wav(line,f,syn_config=config)
    with wave.open(str(wav),'rb') as f:
        duration=f.getnframes()/f.getframerate()
        if duration < .55 or duration > 42:
            raise RuntimeError(filename+' - Unexpected speech length')
    chain='highpass=f=78,lowpass=f=8900,loudnorm=I=-17:TP=-2:LRA=9,aresample=44100'
    if item['role']=='Cliente':
        chain='highpass=f=210,lowpass=f=4500,loudnorm=I=-17:TP=-2:LRA=9,aresample=44100'
    subprocess.run(['ffmpeg','-hide_banner','-loglevel','error','-y','-threads','1','-i',str(wav),'-af',chain,'-codec:a','libmp3lame','-b:a','96k','-ac','1',str(output/(filename+'.mp3'))],check=True)
    print(filename,round(duration,2))
`;

mkdirSync(output, { recursive: true });
mkdirSync(build, { recursive: true });
writeFileSync(resolve(build, 'dub.py'), script);
const selected =
  process.argv.length === 2
    ? tasks
    : tasks.filter(
        (row) =>
          process.argv.slice(2).includes(row.name) ||
          (process.argv.includes('--repaso') && row.name.includes('-repaso-')),
      );
if (!selected.length) throw Error('No matching clips');
writeFileSync(
  resolve(build, 'manifest.json'),
  JSON.stringify({
    model: resolve(voice, 'es_ES-davefx-medium.onnx'),
    output,
    tasks: selected,
  }),
);
const result = spawnSync('python', [resolve(build, 'dub.py')], {
  env: {
    ...process.env,
    PYTHONPATH: resolve(voice, 'lib'),
    PYTHONUTF8: '1',
    OMP_NUM_THREADS: '2',
    MKL_NUM_THREADS: '2',
  },
  stdio: 'inherit',
});
if (result.error) throw result.error;
if (result.status !== 0) throw Error('Local voice rendering interrupted');
console.log(selected.length + ' clips generated in ' + output);

if (selected.some((row) => row.name.includes('-repaso-'))) {
  const tracks: Record<string, number[]> = {};
  for (const entry of tasks.filter((row) => row.name.includes('-repaso-'))) {
    const wav = readFileSync(resolve(build, entry.name + '.wav'));
    const chunk = wav.indexOf('data', 12, 'ascii') + 8;
    if (chunk < 20 || wav.readUInt16LE(22) !== 1 || wav.readUInt16LE(34) !== 16)
      throw Error('Expected mono 16-bit WAV');
    const count = Math.floor((wav.length - chunk) / 2);
    const envelope = Array.from({ length: 104 }, (_, n) => {
      let sum = 0;
      const start = Math.floor((count * n) / 104),
        end = Math.floor((count * (n + 1)) / 104);
      for (let index = start; index < end; index++) sum += wav.readInt16LE(chunk + 2 * index) ** 2;
      return Math.sqrt(sum / (end - start));
    });
    const peak = Math.max(1, ...envelope);
    tracks[entry.name] = envelope.map((value) => Math.round(100 * Math.sqrt(value / peak)));
  }
  writeFileSync(resolve(output, 'amplitudes.json'), JSON.stringify(tracks));
}
