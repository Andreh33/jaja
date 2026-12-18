import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { runInNewContext } from 'node:vm';
import { INTRO_BOOTSTRAP, INTRO_SEEN_KEY } from '../src/components/effects/intro-bootstrap';

function guard({
  seen = false,
  hash = '',
  pathname = '/',
  navigation = 'navigate',
  storageError = false,
} = {}) {
  const dataset: Record<string, string> = {};
  runInNewContext(INTRO_BOOTSTRAP, {
    location: { pathname, hash },
    document: { documentElement: { dataset } },
    performance: { getEntriesByType: () => [{ type: navigation }] },
    sessionStorage: {
      getItem: (key: string) => {
        assert.equal(key, INTRO_SEEN_KEY);
        if (storageError) throw new Error('Storage disabled');
        return seen ? '1' : null;
      },
    },
  });
  return dataset.skipBrandOpening;
}

describe('opening parser-time guard', () => {
  it('lets a first homepage visit ignite', () => assert.equal(guard(), undefined));
  it('skips before paint on repeat, hash and browser history', () => {
    assert.equal(guard({ seen: true }), 'true');
    assert.equal(guard({ hash: '#proyectos' }), 'true');
    assert.equal(guard({ navigation: 'back_forward' }), 'true');
  });
  it('preserves direct links and browser history with blocked storage', () => {
    assert.equal(guard({ storageError: true, hash: '#vivienda' }), 'true');
    assert.equal(guard({ storageError: true, navigation: 'back_forward' }), 'true');
  });
  it('does not set global suppression on other routes', () =>
    assert.equal(guard({ pathname: '/contacto', seen: true }), undefined));
  it('tolerates blocked browser storage', () => assert.equal(guard({ storageError: true }), undefined));
});
