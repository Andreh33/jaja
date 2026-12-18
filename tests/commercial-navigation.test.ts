import { test } from 'node:test';
import assert from 'node:assert/strict';
import { projectDestination, commercialFallback } from '../src/lib/commercial-navigation';
import { pagePath, locales } from '../src/lib/international-routes';

test('La navegación conserva el tipo de encargo al pasar al formulario de contacto', () => {
  for (const [path, kind] of [
    ['/tienda/online', 'tienda'],
    ['/tienda/seo', 'seo'],
    ['/tienda/web', 'web'],
    ['/tienda/agente-ia', 'ia'],
    ['/diseno-web/badajoz', 'web'],
    ['/tienda-online/merida', 'tienda'],
    ['/agente-ia/montijo', 'ia'],
  ]) {
    assert.equal(projectDestination(path), '/contacto?tipo=' + kind + '#proyecto');
  }
  for (const path of [
    '/',
    '/tienda',
    '/propuesta',
    '/demo/motor-0-1-compare-0',
    '/mando',
    '/sala',
    '/contacto',
    '/tienda/desconocido',
  ]) {
    assert.equal(projectDestination(path), '/contacto#proyecto');
  }
});

test('El selector de idioma ofrece una alternativa comercial si no existe la ruta traducida', () => {
  for (const lang of locales.filter((code) => code !== 'es')) {
    for (const [path, key] of [
      ['/tienda/seo', 'services'],
      ['/propuesta', 'contact'],
      ['/proyectos/autos-rs-montijo', 'projects'],
      ['/tienda-online/merida', 'shop'],
      ['/agente-ia/montijo', 'ai'],
      ['/diseno-web/badajoz', 'web'],
    ] as const) {
      const fallback = commercialFallback(path);
      assert.equal(fallback, key);
      assert.notEqual(pagePath(lang, fallback), pagePath(lang, 'home'));
    }
  }
  assert.equal(pagePath('fr', commercialFallback('/propuesta')!), '/fr/contact');
  assert.equal(pagePath('fr', commercialFallback('/tienda/seo')!), '/fr/services');
  assert.equal(commercialFallback('/sala'), undefined);
  assert.equal(commercialFallback('/mando'), undefined);
});
