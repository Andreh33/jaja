import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  apps, conducting, programs, readProgram, retroCommand, rotateWire, scrambled,
  solution, tapePosition, tapeRating, tapeTargets, wireLevels,
} from '../src/lib/lab-retro';
import {
  dailyTrack, echoLength, echoLink, readTrack, reflectGate, studioTrack,
} from '../src/lib/lab-echo';

describe('El fantasma de ayer', () => {
  it('solo admite seis pasos con al menos dos posiciones diferentes', () => {
    assert.deepEqual(readTrack('021012'), studioTrack);
    for (const bad of [null, 100000, [1,2], '', '111111', '000000', '222222', '0210120', '21012', '012310', '120210\n']) {
      assert.equal(readTrack(bad), null);
    }
    assert.throws(() => echoLink('https://latech.example', [0,0,0,0,0,0]));
  });

  it('guarda el patrón en el fragmento y descarta rutas y parámetros anteriores', () => {
    const url = new URL(echoLink('https://latech.example/lab?source=test', studioTrack));
    assert.equal(url.href, 'https://latech.example/lab/eco#021012');
    assert.deepEqual(readTrack(url.hash.slice(1)), studioTrack);
  });

  it('usa la misma secuencia en cada fecha y espejo simétrico para responder', () => {
    for (let day = 1; day <= 31; day++) {
      const date = '2026-12-' + String(day).padStart(2, '0');
      const track = dailyTrack(date);
      assert.equal(track.length, echoLength);
      assert.deepEqual(readTrack(track.join('')), track);
      assert.deepEqual(dailyTrack(date), track);
      assert.deepEqual(track.map(reflectGate).map(reflectGate), track);
      assert.ok(track.every((gate, index) => !index || gate !== track[index-1]));
    }
    assert.deepEqual(studioTrack.map(reflectGate), [2,0,1,2,1,0]);
  });
});

describe('Latech 1998', () => {
  it('limita el terminal y los enlaces a acciones conocidas', () => {
    assert.equal(readProgram('constructor'), null);
    assert.equal(readProgram('__proto__'), null);
    assert.equal(retroCommand('  AbrIR   TomaS ').app, 'tomas');
    assert.equal(retroCommand('MAR').theme, 'mar');
    assert.equal(retroCommand('CANAL   404').link, '/lab/senal');
    assert.equal(retroCommand('ECO').link, '/lab/eco');
    assert.equal(retroCommand('GATOS').link, '/distrito#gatos');
    assert.equal(retroCommand('DRON').link, '/distrito#dron');
    assert.equal(retroCommand('99').link, '/#arcade');
    assert.equal(retroCommand('https://example.com').link, undefined);
    assert.equal(retroCommand('DIR && SALIR').link, undefined);
  });

  it('abre cada icono por su nombre sin perder los atajos ni la ayuda', () => {
    for (const id of apps) {
      assert.equal(retroCommand('ABRIR ' + programs[id].name.toUpperCase()).app, id);
      if (id !== 'ayuda') assert.equal(retroCommand(id).app, id);
    }
    assert.equal(retroCommand('Léeme.txt').app, 'ayuda');
    assert.match(retroCommand('AYUDA').output,/DIR/);
    assert.match(retroCommand('DIR').output,/ECO/);
  });

  it('conserva los cuatro conectores al hacer una vuelta completa', () => {
    for (let value = 0; value < 16; value++) {
      assert.equal(rotateWire(rotateWire(rotateWire(rotateWire(value)))), value);
    }
  });

  it('todas las placas empiezan apagadas y se resuelven solo con giros de piezas', () => {
    for (const [level, { width, path }] of wireLevels.entries()) {
      const tiles = scrambled(level);
      const target = solution(level);
      assert.equal(tiles.length, width * width);
      assert.ok(!conducting(tiles, width).has(tiles.length-1));
      for (let index = 0; index < tiles.length; index++) {
        for (let turn = 0; turn < 3 && tiles[index] !== target[index]; turn++) {
          tiles[index] = rotateWire(tiles[index]);
        }
      }
      assert.deepEqual(tiles, target);
      assert.deepEqual(conducting(tiles, width), new Set(path));
    }
  });

  it('no conduce a través de un borde ni de una unión abierta', () => {
    assert.deepEqual(conducting([2,10,10,8], 2), new Set([0,1]));
    assert.deepEqual(conducting([2,4,0,1], 2), new Set([0]));
    assert.deepEqual(conducting([6,12,3,9], 2), new Set([0,1,2,3]));
  });

  it('permite conseguir la máxima puntuación en todos los cortes de Rebobina', () => {
    for (const [round, target] of tapeTargets.entries()) {
      assert.equal(tapeRating(target, round), 2);
      assert.equal(tapeRating(target+5, round), 1);
      assert.equal(tapeRating(target+16, round), 0);
      let reachable = false;
      for (let t = 0; t <= 1250; t += 16) {
        const pos = tapePosition(t, round);
        assert.ok(pos >= 4 && pos <= 96);
        if (tapeRating(pos, round) === 2) reachable = true;
      }
      assert.ok(reachable);
    }
  });
});
