/** QA fixture only. Access is explicitly restricted to the loopback origin. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LOCAL_COURSE_PLAYWRIGHT || 'playwright');
(async () => {
  let b = await chromium.launch({
    channel: 'chrome',
    headless: true,
    args: ['--enable-unsafe-swiftshader'],
  });
  let url = 'http://127.0.0.1:3028';
  try {
    const wait = (ms) => new Promise((r) => setTimeout(r, ms)),
      shot = (p, id = 'now') =>
        p.screenshot({ path: '.local/' + id + '.png', caret: 'hide', timeout: 18000 });
    const start = async (w = 1440, h = 940, route = '/cursos') => {
      let p = await b.newPage({ viewport: { width: w, height: h }, hasTouch: w < 768, isMobile: w < 768 });
      const errors = [];
      p.on('pageerror', (e) => errors.push(e.message));
      p.on('close', () => assert.deepEqual(errors, []));
      p.setDefaultTimeout(15500);
      await p.route('**/*', (r) => (new URL(r.request().url()).origin === url ? r.continue() : r.abort()));
      await p.goto(url + route, { waitUntil: 'domcontentloaded', timeout: 65000 });
      await p.evaluate(() => document.fonts.ready);
      return p;
    };
    const click = async (p, name) => p.getByRole('button', { name, exact: true }).first().click();
    const enter = async (p) => {
      await click(p, 'Explorar el curso completo');
      await p.getByText('Cambiar de perfil', { exact: true }).first().waitFor();
      await wait(430);
    };

    let p = await start(390, 844);
    p.setDefaultTimeout(45000);
    let target = '/cursos/ventas';
    let mp = '/api/cursos/ventas/';
    let hash = require('node:crypto').createHash;
    let clips = require('../src/lib/ventas/sonido.json');
    let anon = await p.request.get(url + target, { maxRedirects: 0 });
    assert([307, 308].includes(anon.status()));
    let noauth = await p.request.get(url + mp + 'web-0-q.mp3');
    assert.equal(noauth.status(), 401);
    await enter(p);
    let c = p.request;
    for (let [f, status, headers] of [
      ['unknown.mp3', 404, {}],
      ['web-0-q.mp3', 416, { Range: 'bytes=3-1' }],
      ['web-0-q.mp3', 206, { Range: 'bytes=5-52' }],
    ]) {
      let r = await c.get(url + mp + f, { headers });
      assert.equal(r.status(), status);
      if (status === 206) assert.equal((await r.body()).length, 48);
    }
    let all = Object.keys(clips);
    await Promise.all(
      Array.from({ length: 5 }, async () => {
        while (all.length) {
          let k = all.shift();
          let r = await c.get(url + mp + k + '.mp3');
          assert.equal(r.status(), 200, k);
          assert.equal(
            hash('sha256')
              .update(await r.body())
              .digest('hex'),
            clips[k].sha256,
            k,
          );
        }
      }),
    );
    console.log('all 188 private clips serve, match, reject invalid');
    await p.goto(url + target + '?via=prospeccion#comprobaciones');
    await p.getByText('Cómo terminar una llamada solicitada', { exact: true }).click();
    await click(p, 'Pide que pares');
    await p.getByText('Tramita la oposición', { exact: false }).first().waitFor();
    await click(p, 'Ahora no puede');
    await click(p, 'Quiere verlo');
    await wait(600);
    await shot(p, 'call-ends');
    console.log('call OK');
    await p.goto(url + target + '?via=ensayo&caso=shop');
    let data = require('../src/lib/ventas/shop.json');
    for (let i = 0; i < 5; i++) {
      await click(p, 'Ver las tres respuestas');
      await p.getByText(data.turns[i].options[i % 3].label, { exact: true }).click();
      await click(p, i === 4 ? 'Ver el balance' : 'Siguiente decisión');
    }
    await p.reload();
    await click(p, 'Repetir solo las pendientes (3)');
    for (let i of [1, 2, 4]) {
      await click(p, 'Ver las tres respuestas');
      await p.getByText(data.turns[i].options[0].label, { exact: true }).click();
      await click(p, i === 4 ? 'Ver el balance' : 'Siguiente decisión');
    }
    await p.getByText('5 / 5', { exact: true }).first().waitFor();
    console.log('practice OK');
    await p.goto(url + target);
    await p.getByText('Borrar mis ensayos', { exact: true }).click();
    await click(p, 'Sí, borrar');
    await click(p, 'Web con tienda');
    await p.locator('#estimate').selectOption('12');
    let money = await p.locator('output').innerText();
    console.log('web shop', money);
    assert(money.includes('1760'));
    await p.goto(url + target + '?via=dudas');
    let links = Array.from(
      new Set(
        [...require('../src/lib/ventas/dudas.json'), ...require('../src/lib/ventas/objeciones.json')].map(
          (o) => o.href,
        ),
      ),
    );
    for (let l of links) {
      let r = await c.get(url + l, { maxRedirects: 0 });
      console.log(l, r.status());
      assert([200, 307, 308].includes(r.status()));
    }
  } finally {
    await b.close();
  }
})().catch((e) => {
  console.error(e);
  process.exitCode = 1;
});
