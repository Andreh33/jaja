import test from 'node:test';
import assert from 'node:assert/strict';
import * as T from 'three';
import { Ground } from '../src/components/reflejo/ground';
import { lowTide } from '../src/components/reflejo/pools';
import { afterRain } from '../src/components/reflejo/vega/after-rain';
import type { Valley } from '../src/components/reflejo/vega/data';

const empty: Valley = {
  tiles: {}, plazas: [], names: [], places: [], streets: [], squares: [], network: [],
};

function compile(material: T.MeshStandardMaterial) {
  const shader = { ...T.ShaderLib.standard, defines: {}, uniforms: {} } as T.WebGLProgramParametersWithUniforms;
  material.onBeforeCompile(shader, {} as T.WebGLRenderer);
  return shader;
}

for (const mobile of [false, true]) {
  test(`Paving and footstep water follow rainfall, retention and evaporation on ${mobile ? 'mobile' : 'desktop'}`, () => {
    const wet = { value: 0 };
    const water = lowTide(new Ground([]), mobile, wet);
    const noise = new T.DataTexture();
    const canopy = new T.Texture<HTMLImageElement>();
    const slot = { value: canopy };
    const active = { value: 0 };
    const rain = afterRain(empty, mobile, {
      wet, sunset: { value: 0 },
      canopy, atlasSet: { albedo: slot, normalSheet: slot, active, heightActive: active, dispose() {} },
      rainSurface: { noise, uniforms: water.uniforms },
    })!;
    const city = new T.MeshStandardMaterial();
    // The district's paint pass provides the two insertion points used by lowTide.
    city.onBeforeCompile = shader => {
      shader.fragmentShader='uniform sampler2D finishNormal;\nvec2 groundInfo=vec2(0.);\n#include <opaque_fragment>';
    };
    water.bind(city);
    const street = new T.MeshStandardMaterial();
    const plaza = new T.MeshStandardMaterial();
    rain.bind(street, true);
    rain.bind(plaza);
    const film = water.uniforms.flooded;
    try {
      for (const mat of [city, street, plaza]) {
        const shader = compile(mat);
        assert.equal(shader.uniforms.flooded, film);
        const src = shader.fragmentShader;
        assert.match(src, /puddleLight\(outgoingLight,totalSpecular,/);
        if (mat === city) {
          assert.match(src, /float openAir=flooded\*/);
          assert.match(src, /smoothstep\(\.81,\.985,vBasis\.y\)/);
        } else {
          assert.match(src, /float valleyFade=flooded\*/);
          assert.match(src, /abs\(vRainSite\.w\)>\.99/);
        }
      }

      let step = 0;
      function advance(seconds: number) {
        for (let i=0; i<seconds*20; i++) water.update(++step/20);
      }
      // Include both depressions and crowns of the pavement in Herradores.
      function sample() {
        let hits = 0;
        for (let i=0; i<32; i++) for (let j=0; j<32; j++) {
          const v = water.contact(2773.7+i*.41, .05, 1003.26+j*.41, step/20, 1);
          assert.ok(v>=0 && v<=film.value);
          if (v>.23) hits++;
        }
        return hits;
      }
      water.update(0);
      assert.equal(film.value, 0);
      assert.equal(sample(), 0);
      assert.equal(water.uniforms.rings.value, 0);
      wet.value=1;
      advance(1);
      assert.ok(film.value>0 && film.value<1);
      advance(9);
      const count = sample();
      assert.ok(count>0 && count<1024);
      assert.equal(water.uniforms.rings.value, mobile ? 4 : 10);
      wet.value=0;
      advance(10);
      assert.ok(film.value>0 && film.value<1);
      const fading = sample();
      assert.ok(fading>0 && fading<count);
      advance(35);
      assert.equal(film.value, 0);
      assert.equal(sample(), 0);
      assert.equal(water.uniforms.rings.value, 0);
    } finally {
      city.dispose();
      street.dispose();
      plaza.dispose();
      rain.dispose();
      water.dispose();
      canopy.dispose();
      noise.dispose();
    }
  });
}
