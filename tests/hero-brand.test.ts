import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

const source = (file: string) => readFileSync(new URL(`../src/components/${file}`, import.meta.url), 'utf8');

describe('Home brand and Studio sizing', () => {
  it('uses the requested design and SEO motto while keeping the service-led page heading', () => {
    const hero = source('home/Hero.tsx');
    assert.match(hero, /En diseño y SEO, nadie nos gana\./);
    assert.doesNotMatch(hero, /Tu próxima ventaja empieza aquí/);
    assert.match(hero, /<h1 id="hero-title"/);
    assert.match(hero, /Diseño web\./);
  });

  it('shares the embedded viewport height with the contained project browser', () => {
    const preview = source('home/HeroPreview.module.css');
    const browser = source('home/StudioBrowser.module.css');
    assert.match(preview, /\.screen\{[^}]*height:var\(--studio-screen-height\)/);
    assert.match(browser, /height:calc\(var\(--studio-screen-height\) \+ var\(--studio-nav-height\)\)/);
    assert.match(preview, /data-expanded=true[^}]*--studio-screen-height:min\(740px,calc\(100dvh - 190px\)\)/);
  });

  it('keeps the previous secondary labels hidden without removing the pulse control', () => {
    const hero = source('home/Hero.tsx');
    const css = source('home/Hero.module.css');
    assert.match(hero, /className=\{styles\.desktopHidden\}>ESTUDIO DIGITAL INDEPENDIENTE/);
    assert.match(hero, /className=\{styles\.desktopHidden\}>LA MISMA MARCA\. OTRO MUNDO\./);
    assert.match(css, /\.desktopHidden\{display:none\}/);
    assert.match(hero, /className=\{styles\.pulseControl\}/);
    assert.match(css, /\.copy\{[^}]*container-type:inline-size\}/);
    assert.match(css, /font:700 clamp\(72px,21cqw,170px\)/);
  });

  it('reduces only mobile menu background alpha, leaving the whole panel opaque', () => {
    const nav = source('layout/Navbar.module.css');
    const mobile = nav.slice(nav.indexOf('@media (max-width: 767px)'));
    assert.match(mobile, /\.surface \{ background: rgb\(20 28 39 \/ \.837\)/);
    assert.match(mobile, /\.panel \{[^}]*background: rgb\(20 28 39 \/ \.9\)/);
    assert.doesNotMatch(mobile, /\.panel \{[^}]*\bopacity:/);
  });

  it('insets the laptop composition and sizes it against available height', () => {
    const hero = source('home/Hero.module.css');
    const preview = source('home/HeroPreview.module.css');
    assert.match(hero, /width:min\(1720px,calc\(100% - 112px\)\)/);
    assert.match(hero, /@media\(min-width:1024px\) and \(max-height:801px\)/);
    assert.match(preview, /--studio-screen-height:clamp\(240px,calc\(100svh - 570px\),500px\)/);
  });

  it('reserves a height-aware QHD stage and a larger expanded screen without changing mobile', () => {
    const hero = source('home/Hero.module.css');
    const preview = source('home/HeroPreview.module.css');
    const qhd = hero.split('\n').find(line => line.startsWith('@media(min-width:1801px)')) ?? '';
    assert.match(qhd, /@media\(min-width:1801px\)/);
    assert.match(qhd, /padding-top:clamp\(150px,12svh,200px\)/);
    assert.match(qhd, /width:min\(1280px,calc\(100vw - 120px\)\)/);
    assert.match(preview, /--studio-screen-height:clamp\(380px,calc\(100svh - 670px\),650px\)/);
    assert.match(preview, /--studio-screen-height:clamp\(300px,calc\(100svh - 620px\),420px\)/);
    assert.match(preview, /data-expanded=true[^}]*--studio-screen-height:min\(740px,calc\(100dvh - 190px\)\)/);
    assert.match(hero,/\.previewDialog\{width:calc\(100vw - 20px\)/);
  });
});
