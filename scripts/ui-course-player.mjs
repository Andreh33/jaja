/** Local QA only. Uses the course demo and never saves progress or bookmarks. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LOCAL_COURSE_PLAYWRIGHT || 'playwright');
const origin = 'http://127.0.0.1:3028';
const browser = await chromium.launch({ channel: 'chrome', headless: true });

async function checkPlayer(width, order, options = {}) {
  const page = await browser.newPage({ viewport: { width, height: width < 600 ? 800 : 920 } });
  page.setDefaultTimeout(15000);
  const issues = [];
  const saves = [];
  let blocked = true;
  let offline = options.offline;
  const label = String(order + 1).padStart(2, '0');
  const path = '/cursos/modulo-' + order;
  const button = (name) => page.getByRole('button', { name, exact: true });
  const capture = async (label) => {
    const frame = page.locator('#clase');
    await page.evaluate(() => document.fonts.ready);
    await frame.scrollIntoViewIfNeeded();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    if (process.argv.includes('--screenshots')) {
      await page.waitForTimeout(500);
      await frame.screenshot({ path: '.local/tmp/player-' + width + '-' + label + '.png' });
    }
  };
  page.on('pageerror', (err) => issues.push(err.message));
  await page.route('**/*', (route) => {
    const req = route.request();
    const url = new URL(req.url());
    if (url.origin !== origin) return route.abort();
    if (url.pathname === '/api/cursos/progress') {
      saves.push(req.postDataJSON());
      if (offline) return route.fulfill({ status: 503 });
      return route.fulfill({ json: { ok: true } });
    }
    if (url.pathname.endsWith('.mp4') && blocked) return route.fulfill({ status: 503 });
    if (url.pathname.endsWith('.vtt') && options.failTrack) return route.fulfill({ status: 503 });
    if (req.method() !== 'GET' && req.method() !== 'HEAD' && url.pathname !== '/api/cursos/login')
      return route.abort();
    return route.continue();
  });
  try {
    await page.goto(origin + '/cursos' + (options.personal ? '?clase=' + (order + 1) : ''));
    const preview = page.getByRole('region', { name: 'Vista previa de las seis clases' });
    await preview.getByRole('button', { name: 'Vista previa ' + label }).click();
    const openDemo = preview.getByRole('button', { name: 'Abrir clase ' + label + ' de prueba' });
    await openDemo.waitFor();
    if (options.personal) {
      await button('Acceder con mi perfil').click();
      const phone = page.getByRole('textbox', { name: 'Teléfono' });
      assert.equal(await phone.evaluate((input) => document.activeElement === input), true);
      await button('Quitar selección').click();
      await button('Acceder con mi perfil').click();
      await page.getByText('Abriremos la clase ' + label).waitFor();
      // Only the local-only demo identity is allowed. No new profiles, no real user data.
      await phone.fill('00000002612');
      await page.locator('input[autocomplete=current-password]').fill('prueba-del-estudio');
      await page.locator('form button[type=submit]').click();
    } else await openDemo.click();
    await page.waitForURL(origin + path);
    const video = page.locator('#clase video');
    await button('Reintentar').waitFor();
    await capture('unavailable');
    if (options.bookmark) {
      await page.goto(origin + path + '?frase=9');
      await button('Reintentar').waitFor();
      const lineTimes = page.locator('#clase button time');
      const current = page.locator('#clase button[aria-current=step] time');
      assert.equal(await current.innerText(), await lineTimes.nth(8).innerText());
      assert.notEqual(await current.innerText(), '0:00');
    }
    await button('Ver transcripción').click();
    const search = page.getByRole('searchbox', { name: 'Buscar en la transcripción' });
    await search.fill('texto de prueba');
    await button('Reintentar').click();
    await button('Reintentar').waitFor({ state: 'visible' });
    await page.getByText('No se pudo cargar el vídeo', { exact: true }).waitFor();
    blocked = false;
    await button('Reintentar').click();
    await button('Reintentar').waitFor({ state: 'hidden' });
    assert.equal(await search.inputValue(), 'texto de prueba');
    if (options.bookmark) {
      await page.waitForFunction(() => {
        const v = document.querySelector('#clase video');
        return v.currentTime > 5 && v.paused && !v.seeking;
      });
      await search.clear();
      const current = page.locator('#clase button[aria-current=step] time');
      assert.equal(await current.innerText(), await page.locator('#clase button time').nth(8).innerText());
    }
    await button('Volver a los capítulos').click();
    await page.getByRole('combobox', { name: 'Velocidad de reproducción' }).selectOption('1.5');
    await button('Silenciar').click();
    await button('Subtítulos').click();
    await button('Ir al capítulo 3').click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#clase video');
      return v.currentTime > 5 && !v.paused && !v.seeking;
    });
    await button('Guardar frase actual').click();
    const saved = await button('Guardar frase actual').getAttribute('aria-pressed');
    if (offline) {
      await button('Reintentar guardar frases').waitFor();
      await button('Reintentar guardar posición').waitFor();
      const position = saves.findLast((x) => x.watchedSeconds).watchedSeconds;
      const marks = saves.findLast((x) => x.bookmarks).bookmarks;
      offline = false;
      await button('Reintentar guardar frases').click();
      await button('Reintentar guardar posición').click();
      await button('Reintentar guardar frases').waitFor({ state: 'hidden' });
      await button('Reintentar guardar posición').waitFor({ state: 'hidden' });
      assert.deepEqual(saves.findLast((x) => x.bookmarks).bookmarks, marks);
      assert.equal(saves.filter((x) => x.watchedSeconds === position).length, 2);
    }
    const before = await video.evaluate((v) => {
      const t = v.currentTime;
      v.dispatchEvent(new Event('error'));
      return t;
    });
    await button('Reintentar').click();
    await button('Reintentar').waitFor({ state: 'hidden' });
    await page.waitForFunction(() => {
      const v = document.querySelector('#clase video');
      return !v.paused && !v.seeking;
    });
    await button('Pausar').click();
    const restored = await video.evaluate((v) => ({
      muted: v.muted, rate: v.playbackRate, second: v.currentTime, captions: v.textTracks[0].mode,
    }));
    assert.equal(restored.muted, true);
    assert.equal(restored.rate, 1.5);
    assert.ok(restored.second >= before - 0.1 && restored.second < before + 4, JSON.stringify({ before, restored }));
    assert.equal(restored.captions, 'disabled');
    assert.equal(await button('Guardar frase actual').getAttribute('aria-pressed'), saved);
    await video.evaluate((v) => v.dispatchEvent(new Event('error')));
    await button('Reintentar').click();
    await button('Reintentar').waitFor({ state: 'hidden' });
    assert.equal(await video.evaluate((v) => v.paused), true);
    await video.evaluate((v) => {
      v.currentTime = v.duration - 0.25;
      return v.play();
    });
    const next = order < 2 ? '#pizarra' : '#ensayo';
    await button('Repetir').waitFor();
    await capture('finish');
    await button('Repetir').click();
    await page.waitForFunction(() => {
      const v = document.querySelector('#clase video');
      return !v.paused && !v.seeking && v.currentTime < 3;
    });
    await video.evaluate((v) => { v.currentTime = v.duration - 0.25; });
    await button('Repetir').waitFor();
    await page.locator('#clase a[href="' + next + '"]').click();
    await page.waitForURL((url) => url.origin === origin && url.pathname === path && url.hash === next);
    assert.equal(await page.locator(next).count(), 1);
    assert.ok(saves.some((x) => x.bookmarks));
    assert.deepEqual(issues, []);
    console.log('OK', width, path, next);
  } finally {
    await page.close();
  }
}

try {
  await checkPlayer(360, 5, { personal: true, bookmark: true, failTrack: true });
  await checkPlayer(390, 1, { offline: true });
  await checkPlayer(1280, 3);
  await checkPlayer(320, 0);
} finally {
  await browser.close();
}
