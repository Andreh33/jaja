import { createClient } from '@libsql/client';
import test from 'node:test';
import assert from 'node:assert/strict';
import { visitHandler, visitLog } from '../src/lib/reflejo-red/visitas';

const sample = {id: 'afacab0123456789'.repeat(2), seq: 1, status: 'portada', share: false, mode: 'solo'};
const origin = 'https://reflejo.example';
function request(body: unknown = sample, headers = {}) {
  return new Request(origin + '/api/distrito/visita', {
    method: 'POST',
    headers: {'Content-Type':'application/json', origin, 'user-agent':'Android Mobile',
      'x-vercel-ip-country':'ES', 'x-vercel-ip-city':'M%C3%A9rida', 'x-forwarded-for':'192.0.2.5', ...headers},
    body: JSON.stringify(body)
  });
}

test('Las visitas rechazan falsificaciones, señales excesivas y preferencias de exclusión antes de abrir la base', async () => {
  const client = createClient({url:'file::memory:'});
  try {
    const post = visitHandler(visitLog(client), async () => { throw Error('Se intentó leer la sesión'); });
    for (const headers of [{origin:'null'}, {origin:'https://otro.example'}, {'sec-fetch-site':'cross-site'}])
      assert.equal((await post(request(sample, headers))).status, 403);
    assert.equal((await post(request(sample, {'Content-Type':'text/plain'}))).status, 415);
    assert.equal((await post(request('x'.repeat(395)))).status, 413);
    for (const invalid of [{seq:-1}, {seq:0.1}, {id:'anon'}, {share:'true'}, {played:1}, {mode:'admin'}, {status:'visible'}])
      assert.equal((await post(request({...sample,...invalid}))).status, 400);
    for (const headers of [{dnt:'1'}, {'sec-gpc':'1'}])
      assert.equal((await post(request({...sample,share:true},headers))).status, 204);
    assert.equal((await client.execute("SELECT name FROM sqlite_master WHERE name='reflejo_visits'")).rows.length,0);
  } finally { client.close(); }
});

test('Una visita cuenta una sola vez, oculta la identidad al salir y caduca incluso sin despedida', async () => {
  const client = createClient({url:'file::memory:'});
  let now = Date.UTC(2026,11,22,10), lookups = 0;
  const before = process.env.VERCEL;
  try {
    process.env.VERCEL='1';
    const log = visitLog(client, () => now);
    const post = visitHandler(log, async () => ++lookups===1 ? 'Alicia' : 'alias@example.invalid');
    const ping = async (delta: Partial<typeof sample>) => {
      const result = await post(request({...sample,...delta}));
      assert.equal(result.status,204);
      assert.equal(result.headers.get('cache-control'),'private, no-store');
    };
    assert.equal((await log.report()).online,0);
    await ping({});
    await ping({});
    let r = await log.report();
    assert.equal(lookups,0);
    assert.deepEqual([r.visits24,r.playing,r.online,r.players24,r.visits7],[1,0,1,0,1]);
    assert.deepEqual([r.rows[0].name,r.rows[0].city,r.rows[0].country,r.rows[0].device],[null,null,'ES','Móvil']);
    await ping({seq:2,status:'jugando',mode:'sala',share:true});
    r=await log.report();
    assert.deepEqual([r.playing,r.players24,r.rows[0].city,r.rows[0].name],[1,1,'Mérida','Alicia']);
    await ping({seq:4,status:'fuera'});
    await ping({seq:3,status:'jugando',share:true});
    r=await log.report();
    assert.deepEqual([r.visits24,r.playing,r.online,r.players24,r.rows[0].name,r.rows[0].city],[1,0,0,1,null,null]);
    await ping({seq:5,status:'jugando',share:true});
    await ping({id:'b'.repeat(32)});
    r=await log.report();
    assert.equal(r.rows[0].name,null);
    assert.deepEqual([r.online,r.playing,r.visits24,r.byDay[6].players,r.countries[0].visits],[2,1,2,1,2]);
    assert.doesNotMatch(JSON.stringify(r), /192\.0\.2\.5|@|0123456789/);
    now+=90_000;
    r=await log.report();
    assert.equal(r.online,0);
    assert.ok(r.rows.every(p=>!p.name&&!p.city));
    now+=86_400_000;
    r=await log.report();
    assert.deepEqual([r.visits24,r.visits7,r.byDay[5].visits],[0,2,2]);
    const stored=await client.execute('SELECT * FROM reflejo_visits');
    assert.doesNotMatch(JSON.stringify(stored.rows),/192\.0\.2\.5|@|Mérida|Alicia/);
    now+=6*86_400_000;
    assert.equal((await log.report()).visits7,0);
    assert.equal((await client.execute('SELECT * FROM reflejo_visits')).rows.length,0);
  } finally {
    if (before===undefined) delete process.env.VERCEL;
    else process.env.VERCEL=before;
    client.close();
  }
});

test('La despedida conserva partidas breves aunque el aviso de juego se pierda o llegue después',async()=>{
  const c=createClient({url:'file::memory:'});
  try {
    let now=Date.UTC(2026,11,15,20);
    const log=visitLog(c,()=>now), post=visitHandler(log,async()=> 'Alicia');
    const signal=async (id:string,seq:number,status:string,played?:boolean)=>{
      const response=await post(request({...sample,id:id.repeat(32),seq,status,played,share:status==='jugando'}));
      assert.equal(response.status,204);
    };
    await signal('a',1,'portada'); // Within 168 h but outside the seven UTC calendar days.
    now=Date.UTC(2026,11,16,0);
    await signal('b',1,'portada');
    now=Date.UTC(2026,11,22,10);
    await signal('c',1,'portada');
    await signal('c',3,'fuera',true);
    await signal('d',1,'portada');
    await signal('d',3,'fuera');
    const left=now;
    now+=1000;
    await signal('d',2,'jugando');
    const r=await log.report();
    assert.deepEqual([r.visits7,r.visits24,r.players24,r.online,r.playing],[3,2,2,0,0]);
    assert.equal(r.visits7,r.byDay.reduce((n,x)=>n+x.visits,0));
    assert.equal(r.visits7,r.countries.reduce((n,x)=>n+x.visits,0));
    assert.equal(r.byDay[6].players,2);
    assert.ok(r.rows.filter(x=>x.played).every(x=>x.seen===left && x.status==='fuera' && !x.name));
  } finally {c.close();}
});
