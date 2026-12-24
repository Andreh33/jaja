import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { voicePacks, unpackVoices } from '../src/components/reflejo/voice-packs.ts';

// Only the already published catalogue is eligible. No access to the private booth.
const root = new URL('../public/district/reflejo/voces/', import.meta.url);
const { clips } = JSON.parse(readFileSync(new URL('index.json', root), 'utf8'));
const dest = new URL('batches/', root);
mkdirSync(dest, {recursive:true});
const batches = voicePacks(clips);
for (const {name, files} of batches) {
  const chunks = files.map(file => {
    if (!/^v-[a-f0-9]{16}-[a-f0-9]{16}\.mp3$/.test(file)) throw Error('Nombre no válido');
    return readFileSync(new URL(file, root));
  });
  const header = Buffer.from(JSON.stringify(files.map((file,i)=>[file,chunks[i].length])));
  const size = Buffer.alloc(4);
  size.writeUInt32LE(header.length);
  const bytes = Buffer.concat([size,header,...chunks]);
  const parts = unpackVoices(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),files);
  if (!parts.every((part,i)=>Buffer.from(part).equals(chunks[i]))) throw Error('Paquete corrupto');
  writeFileSync(new URL(name,dest),bytes);
}
console.log('Reflejo · '+clips.length+' voces en '+batches.length+' paquetes verificados');
