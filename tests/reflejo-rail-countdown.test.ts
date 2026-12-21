import { test } from 'node:test';
import assert from 'node:assert/strict';
import { firstStopMs, visitMs } from '../src/components/reflejo/metro-tags';
import { railCountdown, railPlatform, service } from '../src/components/reflejo/vega/rail-service';
import { railPoint, stops } from '../src/components/reflejo/vega/rail-corridor';
import { railPlaces } from '../src/components/reflejo/vega/rail-stops';
const calls = [
  { id: 'molino', start: 92, end: 102, next: 218 },
  { id: 'montijo', start: 148, end: 172, next: 448 },
  { id: 'molino', start: 218, end: 228, next: 392 },
] as const;
for (const { id, start, end, next } of calls) {
  test(id + ' platform time and cab agree on half-open stop window at ' + start + 's', () => {
    for (const n of [-1, 0, 1, 5990041]) {
      const base = firstStopMs + n * visitMs;
      const inAt = base + start * 1000,
        outAt = base + end * 1000;
      const seconds = next - end;
      const clock =
        Math.floor(seconds / 60)
          .toString()
          .padStart(2, '0') +
        ':' +
        String(seconds % 60).padStart(2, '0');
      assert.equal(service(inAt - 1).station, '');
      assert.equal(railCountdown(id, inAt - 1), 'Fenfe · Llega en 00:01');
      assert.equal(service(inAt).station, id);
      assert.equal(service(inAt).open, 0);
      assert.equal(railCountdown(id, inAt), 'Fenfe · Sale en 00:' + (end - start));
      assert.equal(service(inAt + 3000).open, 1);
      assert.equal(service(outAt - 1).station, id);
      assert.equal(railCountdown(id, outAt - 1), 'Fenfe · Sale en 00:01');
      assert.equal(service(outAt).station, '');
      assert.equal(service(outAt).open, 0);
      assert.equal(railCountdown(id, outAt), 'Fenfe · Llega en ' + clock);
      assert.equal(service(inAt).d, service(outAt).d);
    }
  });
}
test('Both platform clocks count down on the shared epoch across the complete loop and its wrap', () => {
  for (const s of stops) {
    const events = calls.filter((c) => c.id === s.id);
    for (let offset = 0; offset <= visitMs + 1; offset += 199) {
      const epoch = firstStopMs + offset;
      const call = events.find((c) => offset >= c.start * 1000 && offset < c.end * 1000);
      const reading = railCountdown(s.id, epoch);
      assert.equal(reading.includes('Sale'), !!call);
      assert.equal(service(epoch).station === s.id, !!call);
      const next = events.find((c) => offset < c.start * 1000);
      const due = call ? call.end * 1000 : next ? next.start * 1000 : events[0].start * 1000 + visitMs;
      const [minutes, seconds] = reading.slice(-5).split(':').map(Number);
      assert.equal(minutes * 60 + seconds, Math.ceil((due - offset) / 1000));
    }
  }
});
test('Station HUD covers both platform ends, arrivals and hall but stops at adjacent streets', () => {
  for (const s of stops) {
    const [place] = railPlaces().filter((p) => p.id === 'vega-tren-' + s.id);
    assert.equal(railPlatform(place.x, place.z), s);
    const detected = (distance: number, lateral: number) => {
      const p = railPoint(distance, 1, lateral);
      return railPlatform(p.x, p.z);
    };
    for (const d of [s.start, s.distance, s.end])
      for (const offset of [1.79, 4, 6.1]) assert.equal(detected(d, offset), s);
    assert.equal(detected(s.distance, s.id === 'montijo' ? 19 : 10), s);
    for (const z of [-6, 26]) assert.equal(detected(s.distance, z), undefined);
    assert.equal(detected(s.end + 14, 4), undefined);
  }
  assert.equal(railPlatform(0, 0), undefined);
});
