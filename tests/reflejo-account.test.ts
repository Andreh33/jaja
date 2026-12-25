import assert from 'node:assert/strict';
import test, { type TestContext } from 'node:test';
import { account, trunkCapacity, racePrize } from '../src/components/reflejo/vehicles/account';
import { decodeStyle, models, order } from '../src/components/reflejo/vehicles/custom/catalog';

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

test('buy, modify and restore local cars without charging twice for the same model', t => {
  memory(t);
  const a = account();
  const base = order[0];
  const tuning = decodeStyle(undefined, base);
  assert.equal(a.balance, 2000);
  assert.equal(a.licensed, false);
  assert.deepEqual(order.filter(a.canBuy), [base]);
  assert.equal(a.buy(order[1], tuning, 11), false);
  assert.equal(a.buy(base, tuning, -1), false);
  assert.equal(a.buy(-1, tuning, 11), false);
  a.pass();
  assert.ok(a.buy(base, tuning, 0));
  const style = { ...tuning, paint: 24, kit: 4, stripe: 2, mirror: 1 };
  assert.ok(a.buy(base, style, 0));
  assert.equal(a.balance, 800);
  a.win();
  assert.equal(a.buy(order[1], tuning, 0), false);
  const b = account();
  assert.equal(b.licensed, true);
  assert.equal(b.wins, 1);
  assert.equal(b.balance, 800 + racePrize);
  assert.ok(b.owns(base, 0));
  assert.equal(b.owns(base, 1), false);
  assert.deepEqual(b.style(base), style);
  assert.equal(b.style(order[1]), undefined);
  assert.ok(b.buy(order[1], tuning, 1));
  assert.equal(b.balance, 800);
  for (let i = 0; i < 9; i++) b.fine();
  assert.equal(account().balance, 0);
  assert.ok(account().owns(base));
});

test('round awards, bag and separate trunks survive reload, transfer and the correct arrest', t => {
  memory(t);
  const a = account();
  assert.deepEqual(models.map((_, i) => trunkCapacity(i)), [2,3,3,4,2,2,4,3,4,2,4]);
  assert.equal(a.award(-2, 'one'), false);
  assert.equal(a.award(1.5, 'one'), false);
  assert.equal(a.award(5, ''), false);
  assert.equal(a.award(8, 'one'), true);
  assert.equal(a.award(8, 'one'), false);
  const model = order[0], style = decodeStyle(undefined, model);
  assert.ok(a.buy(model, style, 0));
  assert.equal(a.store(0, trunkCapacity(model)), 2);
  assert.equal(a.store(0, trunkCapacity(model)), 0);
  assert.equal(a.store(1, trunkCapacity(3)), 4);
  assert.equal(a.bag, 2);
  const b = account();
  assert.equal(b.award(8, 'one'), false);
  assert.equal(b.award(1, 'two'), true);
  assert.equal(b.cargo(0), 2);
  assert.equal(b.cargo(1), 4);
  assert.equal(b.store(2, 2), 2);
  assert.ok(b.buy(model, style, 2));
  assert.equal(b.balance, 800);
  assert.equal(b.cargo(0), 0);
  assert.equal(b.cargo(2), 2);
  assert.equal(b.bag, 3);
  assert.equal(b.retrieve(1), 4);
  assert.equal(b.retrieve(1), 0);
  b.fine(2);
  const c = account();
  assert.equal(c.cargo(2), 2);
  assert.equal(c.owns(model), true);
  assert.equal(c.title(2)?.depot, true);
  assert.equal(c.balance, 700);
  assert.equal(c.bag, 7);
});

test('malformed saves and unavailable storage do not break a session', t => {
  const storage = memory(t);
  storage.raw = '{bad';
  assert.equal(account().balance, 2000);
  storage.raw = JSON.stringify({ balance: -4, wins: 'yes', cars: [null, {}], loads: [[0, 9]], bag: 1.7 });
  const a = account();
  assert.equal(a.wins, 0);
  assert.equal(a.balance, 2000);
  assert.equal(a.bag, 0);
  assert.equal(a.cargo(0), 0);
  storage.setItem = () => { throw new Error('quota'); };
  storage.getItem = () => { throw new Error('denied'); };
  const b = account();
  b.win();
  assert.equal(b.balance, 2000 + racePrize);
});

test('Registrar dos coches del mismo modelo conserva sus llaves y sus estilos', t => {
  memory(t);
  const a=account(), before=a.balance;
  const style=decodeStyle(undefined,10);
  assert.ok(a.buy(10,style,701,true));
  assert.ok(a.buy(10,{...style,paint:1},702,true));
  assert.equal(a.balance,before);
  assert.equal(a.ownedId(10),702);
  assert.ok(a.owns(10,701));
  assert.ok(!a.owns(10,703));
  assert.equal(a.titles.length,2);
  assert.equal(account().titles.length,2);
});

test('El abono se concede una sola vez y el depósito mantiene las matrículas de dos coches iguales', t=>{
  memory(t);
  const a=account();
  assert.ok(a.welcomeCredit());
  assert.equal(a.balance,50000);
  assert.equal(account().welcomeCredit(),false);
  assert.equal(a.spendHouse(-3),false);
  assert.equal(a.spendHouse(50001),false);
  assert.ok(a.spendHouse(1000));
  a.rewardService(350);
  a.rewardService(50000);
  assert.equal(a.balance,49350);
  for(const id of [3,4])assert.ok(a.buy(10,decodeStyle(undefined,10),id,true));
  assert.ok(a.setPlate(3,'  andres  '));
  assert.equal(a.setPlate(4,'ANDRES'),false);
  assert.equal(a.setPlate(4,'BAD LINK'),false);
  assert.ok(a.setPlate(4,'LA2026'));
  a.mud(3,.65,true);a.setLock(3,true);a.fine(3);
  const b=account();
  assert.equal(b.title(3)?.depot,true);
  assert.equal(!!b.title(4)?.depot,false);
  assert.equal(b.title(4)?.plate,'LA2026');
  assert.equal(b.title(3)?.mud,.65);
  assert.equal(b.title(3)?.locked,true);
  assert.equal(b.title(3)?.plate,'ANDRES');
  assert.ok(b.recover(3));
  assert.equal(!!account().title(3)?.depot,false);
  assert.equal(account().title(3)?.plate,'ANDRES');
});

test('Los saldos anteriores suben a 50.000 una vez y se conservan los ahorros mayores', t => {
  const storage = memory(t);
  for (const balance of [0, 17000, 32000, 74000]) {
    storage.raw = JSON.stringify({ balance, creditReceived: true, wins: 3 });
    const wallet = account();
    assert.ok(wallet.welcomeCredit());
    assert.equal(wallet.balance, Math.max(balance, 50000));
    assert.ok(wallet.spendHouse(1200));
    const reloaded = account();
    assert.equal(reloaded.welcomeCredit(), false);
    assert.equal(reloaded.balance, Math.max(balance, 50000) - 1200);
    assert.equal(reloaded.wins, 3);
  }
});
