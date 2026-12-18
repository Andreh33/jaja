/** Local-only sales journey regression. Set LOCAL_PLAYWRIGHT to a local Playwright installation if needed. */
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const { chromium } = require(process.env.LOCAL_PLAYWRIGHT || 'playwright');
const origin = 'http://127.0.0.1:3028';
const routes = [
  ['/tienda/seo', 'seo', '/fr/services'],
  ['/tienda/online', 'tienda', '/fr/services/boutique-en-ligne'],
  ['/tienda/web', 'web', '/fr/services/creation-site-web'],
  ['/tienda/agente-ia', 'ia', '/fr/services/automatisation-ia'],
];

async function quote(page, width) {
  await page.goto(origin + '/propuesta#vivienda', { waitUntil: 'domcontentloaded' });
  await page.getByText(/Vi la demostración de inmobiliaria/).waitFor();
  for (const [scene, sector] of [
    ['motor', 'automoción'],
    ['moda', 'moda'],
    ['vivienda', 'inmobiliaria'],
  ]) {
    await page.goto(origin + '/propuesta#' + scene);
    await page.getByText('Vi la demostración de ' + sector, { exact: false }).waitFor();
  }
  assert.equal(
    await page.locator('header .language-switcher a[lang="fr"]').getAttribute('href'),
    '/fr/contact',
  );
  assert.equal(
    await page.locator('header .language-switcher a[aria-current]').getAttribute('href'),
    '/propuesta',
  );
  assert.equal(await page.locator('nav[aria-label="Contacto rápido"]').count(), 0);
  assert.equal(await page.locator('a[aria-label="Contacto por WhatsApp"]').count(), 0);
  for (let step = 1; step <= 5; step++) {
    const active = page.locator('nav[aria-label="Etapas del presupuesto"] button[aria-current]');
    await active.filter({ hasText: '0' + step }).waitFor();
    assert.equal(await page.evaluate(() => document.body.scrollWidth), width);
    if (step === 5) break;
    const action = page.getByRole('button', {
      name: step === 4 ? 'Ver presupuesto' : 'Continuar',
      exact: true,
    });
    const box = await action.boundingBox();
    assert.ok(box && box.x >= 0 && box.x + box.width <= width && box.height >= 44, 'Quote step ' + step);
    if (step === 4) {
      const phone = page.locator('#quote-phone');
      const mail = page.locator('#quote-email');
      await phone.fill('x');
      await action.click();
      await page.waitForFunction(() => document.activeElement?.id === 'quote-phone');
      await mail.fill('test@');
      await page.locator('nav[aria-label="Etapas del presupuesto"] button').nth(4).click();
      await page.waitForFunction(() => document.activeElement?.id === 'quote-email');
      await mail.fill('');
      await phone.fill('');
    }
    await action.click();
  }
  const link = page.getByRole('link', { name: 'Enviar presupuesto por WhatsApp' });
  const prepared = new URL(await link.getAttribute('href'));
  assert.equal(prepared.hostname, 'wa.me');
  assert.ok(prepared.searchParams.get('text').includes('inmobiliaria'));
  assert.ok(prepared.searchParams.get('text').includes('viviendas'));
  await page.getByRole('button', { name: 'Editar tu contexto' }).click();
  const notes = page.locator('#quote-notes');
  const custom = 'Mi propuesta personalizada';
  await notes.fill(custom);
  await page.goto(origin + '/propuesta#motor');
  await page.waitForFunction(() => location.hash === '#motor');
  assert.equal(await notes.inputValue(), custom);
}

async function enquiry(page, width) {
  const sticky =
    width < 768
      ? page.locator('nav[aria-label="Contacto rápido"]')
      : page.locator('a[aria-label="Contacto por WhatsApp"]');
  for (const [path, type, fr] of routes) {
    await page.goto(origin + path);
    // Wait for the compact header to respond to scrolling before a tap on its dialog.
    await page.evaluate(() => window.scrollTo({ top: 240, behavior: 'instant' }));
    await page.locator('header[data-compact="true"]').waitFor();
    const contact = '/contacto?tipo=' + type + '#proyecto';
    assert.equal(await page.locator('header .language-switcher a[lang="fr"]').getAttribute('href'), fr);
    const primary = page.locator('header a[href*="contacto"]').first();
    assert.equal(await primary.getAttribute('href'), contact);
    await page.getByRole('button', { name: 'Abrir menú de navegación' }).click();
    const menu = page.locator('[role=dialog] a[href*="contacto"]');
    await menu.first().waitFor();
    assert.deepEqual(await menu.evaluateAll((links) => links.map((a) => a.getAttribute('href'))), [
      contact,
      contact,
    ]);
    await page.getByRole('button', { name: 'Cerrar menú' }).click();
    const inquiry = page.locator('form[data-project-inquiry]').first();
    if (type !== 'ia' || (await inquiry.count())) {
      await inquiry.locator('input[autocomplete=name]').fill('Nombre prueba');
      await inquiry.locator('textarea').fill('Hola quiero una tienda para mis productos');
      await inquiry.locator('button[type=submit]').scrollIntoViewIfNeeded();
      await sticky.waitFor({ state: 'hidden' });
      await page.evaluate(() => {
        document.activeElement?.blur();
        window.scrollTo({ top: document.documentElement.scrollHeight, behavior: 'instant' });
      });
      await sticky.waitFor({ state: 'visible' });
    }
    await primary.click();
    await page.waitForURL(origin + contact);
    await page
      .locator('form[data-project-inquiry] input[value="' + type + '"]:checked')
      .waitFor({ state: 'attached' });
    await page.waitForFunction(() => {
      const pos = document.querySelector('#proyecto')?.getBoundingClientRect();
      const bottom = document.querySelector('header nav')?.getBoundingClientRect().bottom ?? 0;
      return pos && pos.top >= bottom && pos.top < innerHeight * 0.45;
    });
  }
}
const browser = await chromium.launch({ channel: 'chrome', headless: true });
try {
  for (const width of [320, 390, 1370]) {
    const context = await browser.newContext({
      viewport: { width, height: width < 360 ? 568 : width < 768 ? 844 : 920 },
      isMobile: width < 768,
      hasTouch: width < 768,
      locale: 'es-ES',
      serviceWorkers: 'block',
    });
    try {
      const page = await context.newPage();
      page.setDefaultTimeout(15000);
      const failures = [];
      page.on('pageerror', (error) => failures.push(error.message.slice(0, 250)));
      // Never launch an external application or send a real message during this test.
      await context.route('**/*', (r) =>
        new URL(r.request().url()).origin === origin && ['GET', 'HEAD'].includes(r.request().method())
          ? r.continue()
          : r.abort(),
      );
      await quote(page, width);
      await enquiry(page, width);
      assert.deepEqual(failures, []);
      console.log(
        width,
        'PASS proposal, field validation, campaign navigation, languages and contextual contact',
      );
    } finally {
      await context.close();
    }
  }
} finally {
  await browser.close();
}
