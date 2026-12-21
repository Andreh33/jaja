import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync } from 'node:fs';
import {
  advanceRound,
  areasToReview,
  choiceOrder,
  contactPurposes,
  planContact,
  beginRound,
  comparePilot,
  evaluatePilot,
  example,
  exercises,
  misses,
  practiceMargin,
  type Entries,
  type Round,
} from '../src/lib/ventas/prospeccion';
import { projects } from '../src/lib/projects';
import { caseFrom, salesUrl } from '../src/lib/ventas/routing';
import { decodeScreen } from '../src/lib/showroom';
import {
  laws,
  lawNotes,
  protections,
  sources,
  week,
} from '../src/app/(es)/cursos/ventas/prospeccion/field-guide';

test('La práctica tiene doce decisiones completas y no da pistas por posición ni longitud', () => {
  assert.equal(exercises.length, 12);
  assert.equal(new Set(exercises.map((q) => q.title)).size, 12);
  const slots = [0, 0, 0];
  let longest = 0;
  for (const { choices, answer, cue, reflection, line } of exercises) {
    assert.equal(choices.length, 3);
    assert.equal(new Set(choices.map((c) => c.action)).size, 3);
    assert.equal(new Set(choices.map((c) => c.why)).size, 3);
    assert.ok(choices.every((c) => c.why.length > 45));
    assert.ok(cue.length > 50 && line.length > 40 && reflection.endsWith('?'));
    assert.ok(choices[answer]);
    slots[answer]++;
    if (choices[answer].action.length === Math.max(...choices.map((c) => c.action.length))) longest++;
  }
  assert.deepEqual(slots, [4, 4, 4]);
  assert.ok(longest <= 6);
});

test('El intento bloquea dobles clics, saltos y respuestas de una pantalla anterior', () => {
  const first = beginRound();
  const answer = { type: 'answer', exercise: 0, choice: 1 } as const;
  const next = { type: 'next', exercise: 0 } as const;
  assert.equal(advanceRound(first, next), first);
  assert.equal(advanceRound(first, { ...answer, choice: 3 }), first);
  assert.equal(advanceRound(first, { ...answer, choice: -1 }), first);
  assert.equal(advanceRound(first, { ...answer, exercise: 1 }), first);
  const ready = advanceRound(first, answer);
  assert.equal(ready.decisions.length, 1);
  assert.equal(first.decisions.length, 0);
  assert.equal(advanceRound(ready, { ...answer, choice: 2 }), ready);
  const second = advanceRound(ready, next);
  assert.equal(advanceRound(second, answer), second);
  assert.equal(advanceRound(second, next), second);
  assert.equal(advanceRound(second, { type: 'retry' }), second);
});

function complete(round: Round, wrong: number[]) {
  for (const exercise of round.order) {
    const correct = exercises[exercise].answer;
    const choice = wrong.includes(exercise) ? (correct + 1) % 3 : correct;
    round = advanceRound(round, { type: 'answer', exercise, choice });
    round = advanceRound(round, { type: 'next', exercise });
  }
  assert.equal(round.order.length, round.cursor);
  return round;
}

test('Cada repaso conserva solo los fallos anteriores y la vuelta completa limpia el intento', () => {
  const first = complete(beginRound(), [0, 5, 11]);
  const second = advanceRound(first, { type: 'retry' });
  assert.deepEqual(second.order, [0, 5, 11]);
  assert.equal(second.pass, 1);
  const third = advanceRound(complete(second, [5]), { type: 'retry' });
  assert.deepEqual(third.order, [5]);
  const done = complete(third, []);
  assert.deepEqual(misses(done), []);
  assert.equal(advanceRound(done, { type: 'retry' }), done);
  assert.deepEqual(advanceRound(done, { type: 'start' }), beginRound());
});

test('El repaso prioriza los fallos por habilidad y varía las posiciones en rondas sucesivas', () => {
  const finished = complete(beginRound(), [0, 2, 6, 9, 10, 3]);
  const review = areasToReview(finished);
  assert.deepEqual(
    review.map((group) => group.cases),
    [[0, 3, 10], [2, 6], [9]],
  );
  const retry = advanceRound(finished, { type: 'retry' });
  assert.deepEqual(areasToReview(retry), []);
  assert.deepEqual(choiceOrder(0), [0, 1, 2]);
  assert.deepEqual(choiceOrder(retry.pass), [1, 2, 0]);
  const last = advanceRound(complete(retry, [0]), { type: 'retry' });
  assert.deepEqual(choiceOrder(last.pass), [2, 0, 1]);
  assert.deepEqual(areasToReview(complete(last, [])), []);
});

test('Semana con proyectos publicados, demo válida, material local y referencias oficiales', () => {
  assert.equal(week.length, 5);
  assert.equal(new Set(week.map((day) => day.day)).size, 5);
  for (const { image, link, practice, replies, task, review } of week) {
    assert.ok(task.length > 65);
    assert.equal(new Set(review).size, 3);
    assert.equal(caseFrom(practice), practice);
    assert.equal(salesUrl('ensayo', practice), '/cursos/ventas?via=ensayo&caso=' + practice);
    assert.equal(replies.length, 2);
    assert.ok(
      replies.every(
        (item) => item.cue.startsWith('«') && item.reply.startsWith('«') && item.reason.length > 32,
      ),
    );
    assert.ok(existsSync('public' + image), image);
    if (link.startsWith('/demo/')) assert.ok(decodeScreen(link.slice(6)));
    else
      assert.ok(
        projects.some((p) => link === '/proyectos/' + p.id),
        link,
      );
  }
  assert.equal(protections.length, 3);
  assert.ok(protections.every((item) => item.rules.length === 3));
  for (const note of [...protections, ...lawNotes]) {
    for (const n of note.refs) {
      assert.ok(laws[n]);
      const url = new URL(sources[n]);
      assert.equal(url.protocol, 'https:');
      assert.ok(['www.boe.es', 'www.aepd.es', 'www.cnmc.es'].includes(url.hostname));
    }
  }
});

function valid(data: Entries, rate = '24') {
  const cal = evaluatePilot(data, rate);
  assert.equal(cal.ok, true);
  return cal.results;
}

test('El ejemplo atribuye el coste y el margen cobrado correctos en céntimos', () => {
  const call = valid(example.call);
  const visit = valid(example.visit);
  assert.deepEqual(
    [call.cost, call.meetingCost, call.qualifiedCost, call.signedCost, call.net],
    [6000, 1000, 1500, 6000, 19000],
  );
  assert.deepEqual(
    [visit.cost, visit.meetingCost, visit.qualifiedCost, visit.signedCost, visit.net],
    [21000, 2625, 3500, 10500, 29000],
  );
  assert.deepEqual(comparePilot(call, visit), {
    sameSize: true,
    additionalCost: 15000,
    additionalSales: 1,
    incremental: 15000,
    sharedMargin: 15000,
    pending: 0,
    net: 10000,
  });
});

test('El punto de empate es 150 €. Si cambia el margen o no se cobra la venta el resultado se invierte', () => {
  const lower = (data: Entries, margin: string) => valid({ ...data, margin });
  assert.equal(comparePilot(lower(example.call, '150'), lower(example.visit, '150')).net, 0);
  assert.equal(lower(example.call, '100').net, 4000);
  assert.equal(lower(example.visit, '100').net, -1000);
  const unpaid = valid({ ...example.visit, paid: '0' });
  assert.equal(unpaid.net, -21000);
  assert.equal(comparePilot(valid(example.call), unpaid).pending, 2);
});

test('No muestra rentabilidad por firma sin contratos ni coste adicional con muestras distintas', () => {
  const empty = valid({
    ...example.call,
    planned: '0',
    held: '0',
    qualified: '0',
    offered: '0',
    signed: '0',
    paid: '0',
    minutes: '0',
  });
  assert.deepEqual(
    [empty.cost, empty.meetingCost, empty.qualifiedCost, empty.signedCost, empty.net],
    [0, null, null, null, 0],
  );
  const usual = valid(example.call),
    different = valid({ ...example.visit, planned: '11' });
  for (const first of [empty, usual]) {
    const delta = comparePilot(first, different);
    assert.equal(delta.sameSize, false);
    assert.equal(delta.incremental, null);
  }
  assert.equal(comparePilot(usual, usual).incremental, null);
  assert.equal(comparePilot(valid(example.visit), usual).incremental, null);
  assert.equal(
    comparePilot(usual, valid({ ...example.visit, minutes: '10', extra: '0' })).incremental,
    null,
  );
});

test('El umbral usa cobros y redondea hacia arriba para cubrir el desplazamiento', () => {
  const call = valid(example.call);
  const visit = valid({ ...example.visit, signed: '4', paid: '4', extra: '30,01' });
  const delayed = valid({ ...example.visit, signed: '4', paid: '1' });
  assert.equal(visit.requiredMargin, 5251);
  assert.equal(comparePilot(call, visit).sharedMargin, 5001);
  assert.equal(comparePilot(call, delayed).sharedMargin, null);
  assert.equal(comparePilot(call, delayed).incremental, 5000);
  assert.equal(comparePilot(call, valid({ ...example.visit, planned: '9' })).sharedMargin, null);
  assert.equal(valid({ ...example.visit, paid: '0' }).requiredMargin, null);
});

test('Acepta comas, puntos y márgenes negativos. Redondea una sola vez por grupo', () => {
  const cal = valid({ ...example.call, minutes: '61', extra: '2,35', margin: '-12.31' }, '15,90');
  assert.equal(cal.cost, 1852);
  assert.equal(cal.net, -3083);
  const exact = valid({ ...example.call, minutes: '1' }, '0,30');
  assert.equal(exact.cost, 1);
});

test('Los valores parciales, desordenados o imposibles señalan la casilla concreta', () => {
  for (const [field, value] of [
    ['planned', ''],
    ['held', '6.0'],
    ['held', '-1'],
    ['qualified', '7'],
    ['offered', '5'],
    ['signed', '3'],
    ['paid', '2'],
    ['minutes', '0'],
    ['minutes', '1e2'],
    ['extra', '-1'],
    ['extra', '1.009'],
    ['margin', '1.234,56'],
    ['margin', '12,'],
    ['margin', 'NaN'],
  ]) {
    const cal = evaluatePilot({ ...example.call, [field]: value }, '24');
    assert.equal(cal.ok, false);
    assert.equal(cal.field, field);
  }
  for (const rate of ['', '0', '0,00', '-14', '∞', '2O', '3.1.1', '1000000']) {
    const cal = evaluatePilot(example.call, rate);
    assert.equal(cal.ok, false);
    assert.equal(cal.field, 'rate');
  }
});

test('La gráfica cruza los importes de los grupos a 150 € solo si la segunda firma se cobra', () => {
  assert.deepEqual(practiceMargin(10000, false), { callNet: 4000, visitNet: -1000, difference: -5000 });
  assert.equal(practiceMargin(15000, false).difference, 0);
  assert.equal(practiceMargin(25000, false).difference, 10000);
  for (let amount = 0; amount <= 30000; amount += 500) {
    const held = practiceMargin(amount, true);
    assert.equal(held.difference, -15000);
    assert.equal(held.callNet, practiceMargin(amount, false).callNet);
    assert.equal(held.visitNet, practiceMargin(amount, false).visitNet - amount);
  }
});

test('Una negativa, una referencia o una petición escrita limitan la respuesta en los veinte casos', () => {
  for (const [purpose] of contactPurposes) {
    for (const origin of ['decline', 'referral'] as const) {
      const advice = planContact(origin, purpose);
      assert.equal(advice.mode, 'stop');
      assert.equal(advice.sample, undefined);
    }
    assert.equal(planContact('written', purpose).mode, 'written');
  }
  for (const source of ['open', 'call'] as const) {
    assert.equal(planContact(source, 'none').mode, 'stop');
    assert.equal(planContact(source, 'premises').mode, 'visit');
    assert.equal(planContact(source, 'screens').mode, 'video');
  }
  assert.equal(planContact('call', 'question').mode, 'call');
  assert.equal(planContact('open', 'question').mode, 'question');
  assert.match(planContact('call', 'premises').step, /Respeta la llamada/);
});
