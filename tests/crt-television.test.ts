import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createElement } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import CrtTelevision from '../src/components/home/CrtTelevision';

const read = (name: string) => readFileSync(new URL(`../src/components/home/${name}`, import.meta.url), 'utf8');
const css = read('CrtTelevision.module.css');

describe('Responsive CRT television surround', () => {
  it('keeps one live child, not an image or duplicate responsive experience', () => {
    const html = renderToStaticMarkup(createElement(CrtTelevision, {
      paused: false, onNavigate() {}, onExpand() {},
    }, createElement('div', { 'data-test-live-screen': true }, 'Interactive Studio')));
    assert.equal((html.match(/data-test-live-screen/g) ?? []).length, 1);
    assert.match(html, /data-tube="true"/);
    assert.match(html, /aria-label="Efecto de tubo" aria-pressed="true"/);
    assert.match(html, /aria-label="Abrir Latech Studio"/);
    assert.match(html, /aria-label="Explorar los proyectos de Studio"/);
    assert.match(html,/aria-label="Ampliar la pantalla de la televisión"/);
    assert.equal((html.match(/data-crt-corner=/g) ?? []).length,4);
  });

  it('keeps physical controls on mobile and decorative layers out of hit testing', () => {
    const mobile = css.slice(css.indexOf('@media(max-width:767px)'));
    assert.match(css, /\.controls\{display:flex/);
    assert.match(mobile, /\.television\{--case-edge:15px/);
    assert.match(mobile, /\.channels button\{width:44px;height:44px/);
    assert.match(mobile, /\.power\{\s*width:44px;\s*height:44px/);
    assert.match(mobile, /\.side\{display:none/);
    assert.doesNotMatch(mobile,/\.controls\{display:none/);
    assert.match(css, /\.glass\{display:block;position:absolute;pointer-events:none\}/);
    assert.match(css, /\.glass>span\{[^}]*pointer-events:none/);
    assert.match(read('Hero.module.css'), /\.copy\{[^}]*z-index:2/);
    assert.match(read('Hero.module.css'), /\.visual\{[^}]*z-index:1/);
  });

  it('keeps full analog motion, manual pause and immediate keyboard feedback', () => {
    assert.match(css, /data-paused=true[^}]+animation-play-state:paused/);
    assert.doesNotMatch(css, /prefers-reduced-motion/);
    assert.match(css, /data-keyboard=true[^}]+transition:none/);
    assert.doesNotMatch(css, /transition:all|@keyframes[^}]+(?:width|height|top|left):/);
  });

  it('routes physical channels through the live preview navigation and restores expansion focus', () => {
    const preview = read('HeroPreview.tsx');
    const hero = read('Hero.tsx');
    assert.match(preview, /useImperativeHandle\(navigationRef/);
    assert.match(preview, /studio\.setBrowsing\(false\);\s*navigate\(next, keyboardInput\)/);
    assert.match(hero, /previewRef\.current\.navigate\(page,\s*keyboard\);\s*else studio\.navigate\(page\)/);
    assert.match(hero, /onCloseAutoFocus=/);
    assert.match(hero, /trigger\.focus\(\{ preventScroll: true \}\)/);
  });
});
