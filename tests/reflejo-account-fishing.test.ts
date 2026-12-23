import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { account, bagCapacity } from '../src/components/reflejo/vehicles/account';
import { decodeStyle } from '../src/components/reflejo/vehicles/custom/catalog';
import { basicGear, fishFor, rods, lures, lines, reels, methods } from '../src/components/reflejo/pesca-reglas';

function memory(t: TestContext) {
  const prior = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  const storage = {
    raw: null as string | null,
    getItem() { return this.raw; },
    setItem(key: string, value: string) { this.raw = value; },
  };
  Object.defineProperty(globalThis, 'localStorage', { configurable: true, value: storage });
  t.after(() => {
    if (prior) Object.defineProperty(globalThis, 'localStorage', prior);
    else Reflect.deleteProperty(globalThis, 'localStorage');
  });
  return storage;
}
const carp = fishFor(0, 29, false)!;
const legendary = fishFor(0, 29, true)!;

test('a free beginner setup at zero balance can earn money, with one payment per fish ID', t => {
  memory(t);
  const a = account();
  while (a.balance > 0) a.fine();
  assert.equal(a.upgrade('rod'), false);
  assert.deepEqual(a.gear, basicGear);
  assert.equal(a.catchFish({ ...carp, species: 999 }), false);
  assert.ok(a.catchFish(carp));
  assert.ok(a.catchFish(legendary));
  assert.ok(a.catchFish(carp));
  assert.equal(legendary.price, 100 * carp.price);
  const [first, second, third] = a.fish;
  assert.equal(a.sellFish(second.id), legendary.price);
  assert.equal(a.sellFish(second.id), 0);
  assert.deepEqual(a.fish.map(f => f.id), [first.id, third.id]);
  const b = account();
  assert.equal(b.sellFish(second.id), 0);
  assert.equal(b.sellFish(), 2 * carp.price);
  assert.equal(b.sellFish(), 0);
  assert.equal(b.balance, 102 * carp.price);
  const c = account();
  assert.ok(c.catchFish(carp));
  assert.ok(c.fish[0].id > third.id);
  assert.equal(c.sellFish(first.id), 0);
  assert.equal(c.dropFish(c.fish[0].id), true);
  assert.equal(c.free, bagCapacity);
  assert.equal(account().balance, 102 * carp.price);
});

test('each upgrade charges exactly once and only matching, purchased tackle can be equipped', t => {
  memory(t);
  const a = account();
  assert.equal(a.levels.method, methods.length - 1);
  assert.equal(a.equip('method', 1), false);
  assert.equal(a.equip('method', 3), true);
  assert.equal(a.equip('method', 0), true);
  assert.equal(a.equip('rod', 3), false);
  assert.equal(a.upgrade('method'), false);
  for (const item of ['lure', 'rod', 'reel', 'line'] as const) {
    const list = { lure: lures, rod: rods, line: lines, reel: reels }[item];
    for (let i = 1; i < list.length; i++) {
      if (a.balance < list[i].price) a.win();
      const before = a.balance;
      assert.ok(a.upgrade(item));
      assert.equal(a.balance, before - list[i].price);
      assert.equal(a.gear[item], i);
      assert.equal(a.levels[item], i);
      assert.ok(methods[a.gear.method].lures.includes(a.gear.lure));
      assert.ok(a.equip(item, 0));
      assert.equal(a.levels[item], i);
    }
    const before = a.balance;
    assert.equal(a.upgrade(item), false);
    assert.equal(a.balance, before);
  }
  assert.ok(a.equip('method', 1));
  assert.equal(a.gear.lure, 2);
  assert.ok(a.equip('lure', 1));
  assert.equal(a.gear.method, 2);
  assert.ok(a.equip('rod', 2));
  assert.ok(a.equip('line', 3));
  assert.ok(a.equip('reel', 1));
  const b = account();
  assert.deepEqual(b.levels, a.levels);
  assert.deepEqual(b.gear, a.gear);
  assert.equal(b.balance, a.balance);
});

test('twelve shared spaces, partial retrieval and persisted hunting awards without duplicate claims', t => {
  memory(t);
  const a = account();
  assert.ok(a.catchFish(carp));
  assert.equal(a.award(17, 'abc'), true);
  assert.equal(a.award(17, 'abc'), false);
  assert.equal(a.bag, 11);
  assert.equal(a.free, 0);
  assert.equal(a.pending, 6);
  assert.equal(a.catchFish(legendary), false);
  assert.equal(a.store(0, 4), 4);
  assert.equal(a.collect(), 4);
  assert.equal(a.pending, 2);
  const b = account();
  assert.equal(b.retrieve(0), 0);
  assert.equal(b.drop(), true);
  assert.equal(b.retrieve(0), 1);
  assert.equal(b.cargo(0), 3);
  assert.equal(b.free, 0);
  assert.equal(b.store(1, 4), 4);
  assert.equal(b.collect(), 2);
  assert.equal(b.collect(), 0);
  assert.equal(b.retrieve(0), 2);
  assert.equal(b.cargo(0), 1);
  const c = account();
  assert.equal(c.award(17, 'abc'), false);
  assert.equal(c.pending, 0);
  assert.equal(c.free, 0);
  assert.equal(c.fish.length, 1);
  assert.equal(c.bag + c.cargo(0) + c.cargo(1), 16);
});

test('four independent slots keep equipped items out of bulk sales and car storage', t => {
  memory(t);
  const a = account();
  assert.deepEqual(a.slots, [null, null, null, null]);
  assert.equal(a.equipSlot(0, 'game'), false);
  assert.equal(a.equipSlot(0, 'fish-37'), false);
  assert.equal(a.equipSlot(0, 'unlisted'), false);
  assert.equal(a.equipSlot(4, 'gun'), false);
  assert.equal(a.equipSlot(-1, 'rod'), false);
  assert.ok(a.catchFish(legendary));
  assert.ok(a.catchFish(carp));
  const first = a.fish[0];
  const key = 'fish-' + first.id;
  assert.ok(a.award(10, 'round'));
  for (const [i, name] of [key, 'game', 'game', 'rod'].entries()) assert.ok(a.equipSlot(i, name));
  assert.equal(a.free, 3);
  assert.equal(a.bag, 8);
  assert.equal(a.sellFish(first.id), 0);
  assert.equal(a.dropFish(first.id), false);
  const b = account();
  assert.deepEqual(b.wornFish, [first]);
  assert.deepEqual(b.slots, a.slots);
  assert.ok(b.equipSlot(3, key));
  assert.deepEqual(b.slots, ['rod', 'game', 'game', key]);
  assert.equal(b.sellFish(), carp.price);
  assert.equal(b.store(100, 4), 4);
  assert.equal(b.store(200, 4), 4);
  assert.equal(b.store(300, 4), 0);
  assert.equal(b.bag, 0);
  assert.ok(b.award(12, 'second'));
  assert.equal(b.equipSlot(3, null), false);
  assert.equal(b.equipSlot(1, null), false);
  assert.ok(b.equipSlot(3, 'game'));
  assert.equal(b.free, 0);
  assert.equal(b.wornFish.length, 0);
  assert.equal(b.fish[0].price, legendary.price);
  assert.ok(b.equipSlot(0, key));
  assert.ok(b.equipSlot(1, null));
  assert.equal(b.free, 0);
  const c = account();
  assert.equal(c.wornFish.length, 1);
  assert.equal(c.bag, 12);
  assert.deepEqual(c.slots, [key, null, 'game', 'game']);
  assert.ok(c.drop());
  assert.ok(c.equipSlot(0, null));
  assert.equal(c.sellFish(), legendary.price);
  assert.equal(c.sellFish(), 0);
});

test('unique equipment requires earned credentials and keys follow the last purchased car', t => {
  memory(t);
  const a = account();
  assert.equal(a.equipSlot(1, 'license'), false);
  assert.equal(a.equipSlot(1, 'keys'), false);
  a.pass();
  assert.ok(a.buy(5, decodeStyle(undefined, 5), 0));
  assert.deepEqual(a.keys, [5]);
  assert.ok(a.equipSlot(0, 'keys'));
  assert.ok(a.equipSlot(1, 'license'));
  for (const name of ['rod', 'gun', 'line', 'reel', 'lure', 'radio']) {
    assert.ok(a.equipSlot(2, name));
    assert.ok(a.equipSlot(3, name));
    assert.equal(a.slots.filter(key => key === name).length, 1);
  }
  const b = account();
  assert.deepEqual(b.slots, a.slots);
  b.fine(0);
  assert.equal(b.slots[0], 'keys');
  assert.equal(b.slots[1], 'license');
  assert.deepEqual(account().keys, [5]);
});

test('restore validates gear levels, fish values and duplicate slot keys before any transaction', t => {
  const storage = memory(t);
  storage.raw = JSON.stringify({
    slots: ['fish-1', 'fish-1', 'keys', 'gun'],
    fish: [{...carp, id: 1, price: 999999}, {...carp, id: 1}, {...legendary, id: 2, price: 1}],
    gear: {rod: 3, line: 42, method: 1}, levels: {rod: 99, line: -1, lure: 0},
  });
  const a = account();
  assert.deepEqual(a.slots, ['fish-1', null, null, 'gun']);
  assert.equal(a.wornFish.length, 1);
  assert.equal(a.fish.length, 1);
  assert.deepEqual(a.gear, basicGear);
  assert.equal(a.sellFish(), legendary.price);
  assert.ok(a.equipSlot(0, null));
  assert.equal(a.sellFish(), carp.price);
});
