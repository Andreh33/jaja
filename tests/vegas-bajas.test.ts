import { test } from 'node:test';
import assert from 'node:assert/strict';
import { approvedUrl, recommend } from '../src/app/(es)/distrito/vegas-bajas/platforms';

test('Las recomendaciones no confunden iPad en modo escritorio con Mac', () => {
  assert.equal(recommend('Macintosh', 5), 'iOS');
  assert.equal(recommend('Macintosh', 0), null);
  assert.equal(recommend('iPhone', 5), 'iOS');
  assert.equal(recommend('Windows NT 10.0', 0), 'Windows');
  assert.equal(recommend('Linux Android', 5), 'Android');
});

test('No publicar una URL sin aprobación independiente y específica para la plataforma', () => {
  const valid = 'https://serviciosonlineweb.com/descargas/vegas-bajas/test.exe';
  assert.equal(approvedUrl('Windows'), null);
  assert.equal(approvedUrl('Windows', valid), null);
  assert.equal(approvedUrl('Windows', valid, valid + '2'), null);
  assert.equal(approvedUrl('Windows', valid, valid), valid);
  assert.equal(approvedUrl('Android', valid, valid), null);
  for (const bad of [valid.replace('https:', 'http:'), valid.replace('.com/', '.com.example.org/'), valid + '?r=1', valid + '/..']) {
    assert.equal(approvedUrl('Windows', bad, bad), null);
  }
});
