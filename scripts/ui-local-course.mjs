/** Run with tsx and a local Playwright install. All browser traffic stays on this QA host. */
import { resolve } from 'node:path';
import { createRequire } from 'node:module';
import { config } from 'dotenv';
import { LESSONS } from '../src/lib/curso-content';
import { FILMS } from '../src/lib/curso-films';
import { BOARDS } from '../src/lib/curso-charts';
import { ASSESSMENT } from '../src/lib/curso-assessment';
import { CASEBOOK } from '../src/lib/curso-practical';
import assert from 'node:assert/strict';

config({ path: '.env.local', quiet: true });
const req = createRequire(resolve('package.json'));
const { chromium } = req(process.env.LOCAL_COURSE_PLAYWRIGHT || 'playwright');
assert.equal(process.env.TURSO_DATABASE_URL, 'file:' + resolve('.local/qa.db'));
const origin = 'http://127.0.0.1:3028';
(async () => {
  const b = await chromium.launch({ channel: 'chrome', headless: true });
  const failures = [];
  try {
    const staged = process.argv.includes('--while-rendering');
    const width = Number(process.argv[2] || 390);
    const page = await b.newPage({ viewport: { width, height: width < 600 ? 844 : 920 } });
    page.setDefaultTimeout(15000);
    page.on('pageerror', (err) => {
      failures.push(err.message);
      console.log('Error', err.message.slice(0, 320));
    });
    page.on('console', (e) => {
      if (e.type() === 'error') {
        failures.push(e.text());
        console.log('Console error', e.text().slice(0, 250));
      }
    });
    page.on('response', (response) => {
      if (response.status() >= 400) console.log('Network', response.url(), response.status());
    });
    await page.route('**/*', (route) =>
      new URL(route.request().url()).origin === origin ? route.continue() : route.abort(),
    );
    const snap = async (key) => {
      await page.waitForTimeout(460);
      await page.evaluate(() => document.fonts.ready);
      const dims = await page.evaluate(() => [document.body.scrollWidth, innerWidth]);
      assert.equal(dims[0], dims[1]);
      await page.screenshot({ path: '.local/curso-flow-' + width + '-' + key + '.png' });
    };
    await page.goto(origin + '/cursos');
    await page.getByRole('button', { name: 'Empezar desde cero' }).click();
    await page.getByText('Cambiar de perfil').click();
    await page.getByText('Continuar mi prueba').click();
    await page.waitForSelector('a[href="/cursos/modulo-0"]');
    assert.equal(await page.locator('a[href="/cursos/modulo-1"]').count(), 0);
    await page.locator('a[href="/cursos/modulo-0"]').first().click();
    for (let i = 0; i < 6; i++) {
      await page.waitForURL('**/cursos/modulo-' + i);
      await page.getByRole('heading', { name: LESSONS[i].title, level: 1 }).waitFor();
      const section = page.locator('#datos');
      const chart = BOARDS[i];
      await section.getByText(chart.readings[1].text, { exact: true }).click();
      await section.getByText(chart.challenge[chart.correct], { exact: true }).click();
      await section.getByText(chart.conclusion, { exact: true }).waitFor();
      if (!staged || (await page.locator('video').count())) {
        await page
          .getByRole('navigation', { name: 'Capítulos del vídeo' })
          .getByRole('button')
          .nth(2)
          .click();
        await page.waitForFunction(
          () =>
            document.querySelector('video').currentTime > 2 &&
            document.querySelector('video').readyState >= 2,
        );
        await page
          .getByRole('navigation', { name: 'Capítulos del vídeo' })
          .locator('button[aria-current=step]')
          .filter({ hasText: FILMS[i][2].title })
          .waitFor();
        await page.evaluate(() => document.querySelector('video').pause());
        await page.getByRole('button', { name: 'Subtítulos' }).click();
        await page.waitForFunction(() => document.querySelector('video').textTracks[0].mode === 'disabled');
        await page.getByRole('button', { name: 'Subtítulos' }).click();
        await page.waitForFunction(() => document.querySelector('video').textTracks[0].mode === 'hidden');
        await page.getByRole('button', { name: 'Leer la transcripción' }).click();
        await page.getByRole('searchbox', { name: 'Buscar en la transcripción' }).fill('qwx123');
        await page.getByText('0 frases').waitFor();
        await page.getByRole('button', { name: 'Limpiar búsqueda' }).click();
        await page.getByRole('button', { name: 'Guardar frase actual' }).click();
        await page.getByText('Mis frases · 1').click();
        await page.getByText('Toda la transcripción').click();
        await page.getByLabel('Velocidad de reproducción').selectOption('1.5');
        assert.equal(await page.locator('video').evaluate((v) => v.playbackRate), 1.5);
        assert.ok((await page.locator('video').evaluate((v) => v.textTracks[0].cues.length)) >= 15);
        await page.getByRole('button', { name: 'Volver a los capítulos' }).click();
      }
      if (i === 0) {
        await page.getByRole('button', { name: 'Siguiente intervención' }).click();
        await page.locator('input[type="checkbox"]').first().check();
        await page.waitForSelector('text=/1 de 4 listas · Guardado/');
        await page.reload();
        await page.waitForSelector('text=/1 de 4 listas · Guardado/');
        assert.ok(await page.locator('input[type="checkbox"]').first().isChecked());
      }
      await page.getByRole('link', { name: 'Ensayo', exact: true }).click();
      const lab = page.locator('#ensayo');
      const hit = async (name) => lab.getByRole('button', { name }).click();
      const check = async (text) => lab.getByText(text).first().waitFor();
      if (i === 0) {
        await hit(/Qué pasó/);
        await hit(/Qué tendría/);
        await hit(/Quién revisa/);
        await check(/3 de las 3/);
        await hit(/Reiniciar/);
        await check(/Pregunta 1 de 3/);
      } else if (i === 1) {
        await hit(/Soy de Latech/);
        await hit(/Te interesa una web/);
        await hit(/Qué pregunta se repite/);
        await hit(/Te puedo enviar/);
        await check('Fin de la llamada');
      } else if (i === 2) {
        await hit(/Venta online/);
        await hit(/12 meses/);
        await hit(/Revisar propuesta/);
        await check(/Ajusta el alcance/);
        await hit(/Tienda online/);
        await hit(/Gestión de redes sociales/);
        await hit(/Revisar propuesta/);
        await check(/Las partidas encajan/);
        await lab.scrollIntoViewIfNeeded();
        await snap('oferta');
      } else if (i === 3) {
        await hit(/Bajo/);
        await hit(/Dúplex/);
        await hit(/Por la tarde/);
        await hit(/Preparar visita/);
        await check(/Listo para la demo/);
        assert.equal(await lab.locator('a').getAttribute('href'), '/demo/vivienda-0-3-compare-2');
        await lab.scrollIntoViewIfNeeded();
        await snap('vivienda');
      } else if (i === 4) {
        const values = ['Aprobado', 'Fuera del acuerdo', 'Por validar', 'Aprobado', 'Por validar'];
        for (let j = 0; j < values.length; j++) {
          await hit(values[j]);
          if (j < 4) await hit('Siguiente punto');
        }
        await check(/Has clasificado bien 5/);
      } else {
        const values = [1, 0, 2, 1, 0];
        for (let j = 0; j < 5; j++) {
          await lab.locator('#crm-value-' + j).click();
          await lab
            .locator('#crm-choices-' + j + ' button')
            .nth(values[j])
            .click();
        }
        await hit(/Comprobar ficha/);
        await check(/La ficha está lista/);
        await snap('crm');
      }
      await page.getByRole('link', { name: 'Práctica', exact: true }).click();
      for (const [j, test] of LESSONS[i].practice.entries()) {
        await page.locator('fieldset button').nth(test.correctIndex).click();
        if (j !== 3) await page.getByRole('button', { name: 'Siguiente caso' }).click();
      }
      await page.getByRole('button', { name: 'Completar guía' }).waitFor();
      if (i === 1) await snap('practica');
      await page.getByRole('button', { name: 'Completar guía' }).click();
      await page
        .locator('#practica')
        .getByRole('link', { name: i === 5 ? 'Ir al examen' : 'Siguiente clase' })
        .click();
      console.log('Clase', i + 1, 'completada');
    }
    await page.waitForURL('**/cursos/examen');
    for (let i = 0; i < 29; i++) {
      if (i === 1) await page.getByRole('button', { name: 'Marcar para repasar' }).click();
      if (i === 4) {
        await page.getByText('Guardado', { exact: true }).waitFor();
        const before = await page.locator('fieldset legend').innerText();
        await page.reload();
        await page.getByText('Guardado', { exact: true }).waitFor();
        assert.equal(await page.locator('fieldset legend').innerText(), before);
        assert.equal(await page.locator('button[data-marked=true]').count(), 1);
        await page.getByText('Volver al curso', { exact: true }).click();
        await page.waitForURL('**/cursos');
        await page.getByText('Reanudar examen', { exact: true }).first().click();
        await page.waitForURL('**/cursos/examen');
        assert.equal(await page.locator('fieldset legend').innerText(), before);
        console.log('Reanudación en la pregunta 5');
      }
      const prompt = await page.locator('fieldset legend').innerText();
      let correct;
      if (i < 24) {
        const answer = ASSESSMENT.flat().find((q) => q.prompt === prompt);
        assert.ok(answer, prompt);
        correct = answer.options[answer.correctIndex];
      } else {
        const scene = CASEBOOK.flatMap((record) => record.decisions).find((d) => d.task === prompt);
        assert.ok(scene, prompt);
        correct = scene.options.find((o) => o.points === 2).text;
        if (i === 25) await snap('caso');
      }
      await page.locator('fieldset button').filter({ hasText: correct }).first().click();
      await page
        .locator('fieldset')
        .locator('..')
        .getByRole('button', {
          name: i === 28 ? 'Revisar entrega' : i === 23 ? 'Ir al caso práctico' : 'Siguiente',
          exact: true,
        })
        .click();
    }
    await page.getByText('Guardado', { exact: true }).waitFor();
    await page.getByText('Tus marcas para repasar').waitFor();
    await snap('entrega');
    await page.getByRole('button', { name: 'Entregar examen' }).click();
    await page.waitForURL('**/cursos/historial/*');
    await page.getByText('¡Aprobado!', { exact: true }).waitFor();
    await snap('result');
    await page.getByRole('link', { name: 'Ver certificado' }).click();
    await page.waitForURL('**/cursos/historial/*/certificado');
    await page.getByText('Certificado de aprovechamiento').waitFor();
    await snap('certificate');
    await page.pdf({
      path: '.local/curso-certificate-' + width + '.pdf',
      preferCSSPageSize: true,
      printBackground: true,
    });
    await page.getByRole('link', { name: 'Volver a la corrección' }).click();
    await page.waitForURL('**/cursos/historial/*');
    await page.getByRole('link', { name: 'Repetir examen' }).click();
    await page.waitForURL('**/cursos/examen');
    await page.getByText('0/29', { exact: true }).waitFor();
    assert.equal(await page.locator('fieldset button[aria-pressed=true]').count(), 0);
    await page.getByText('Volver al curso', { exact: true }).click();
    await page.waitForURL('**/cursos');
    await page.getByText('Mis resultados', { exact: true }).first().click();
    await page.getByText('Mejor test actual · 24/24').waitFor();
    await snap('stats');
    console.log('Intento completo, aprobado 24/24 y 10/10, repetición y estadísticas');
    assert.deepEqual(failures, []);
    await page.close();
  } finally {
    await b.close();
  }
})().catch((err) => {
  console.error(err);
  process.exitCode = 1;
});
