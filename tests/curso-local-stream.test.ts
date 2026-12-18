import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, rm, writeFile } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { openLocalRange } from '../src/lib/curso-local-stream';

test('material local · respeta ambos límites de un fragmento al saltar de capítulo', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'repro-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'prueba.dat');
  const data = Buffer.alloc(240_000).map((_, i) => i % 251);
  await writeFile(path,data);
  const controller = new AbortController();
  for (const [from,to] of [[7,7],[254,190300],[239910,239999]]) {
    const body = await openLocalRange(path,from,to,controller.signal);
    const received = await new Response(body).arrayBuffer();
    assert.deepEqual(Buffer.from(received),data.subarray(from,to+1));
  }
  const short = await openLocalRange(path,239990,240000,controller.signal);
  await assert.rejects(new Response(short).arrayBuffer(),/lectura/);
});

test('material local · cerrar, cancelar y volver a pedir el vídeo durante una lectura', async (t) => {
  const dir = await mkdtemp(join(tmpdir(), 'repro-'));
  t.after(() => rm(dir, { recursive: true, force: true }));
  const path = join(dir, 'prueba.dat');
  await writeFile(path,Buffer.alloc(500_000));
  for (let i=0;i<24;i++) {
    const controller = new AbortController();
    const body = await openLocalRange(path,0,499999,controller.signal);
    const reader = body.getReader();
    if (i%2) await reader.read();
    const current = reader.read();
    if(i%3) {
      const canceled = reader.cancel();
      controller.abort();
      await canceled;
      assert.equal((await current).done,true);
    } else {
      controller.abort();
      await assert.rejects(current,{name:'AbortError'});
    }
    await assert.rejects(openLocalRange(path,0,23,controller.signal),{name:'AbortError'});
  }
});
