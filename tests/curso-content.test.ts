import { test } from 'node:test';
import assert from 'node:assert/strict';
import { LESSONS } from '../src/lib/curso-content';
import { ASSESSMENT } from '../src/lib/curso-assessment';
import { QUOTE_CATALOG, QUOTE_TAX_LABEL, formatEUR } from '../src/lib/quotes/catalog';

test('Course has six practical lessons and a complete balanced assessment bank', () => {
  assert.equal(LESSONS.length, 6);
  assert.equal(ASSESSMENT.length, 6);
  assert.ok(ASSESSMENT.every((module) => module.length === 20));
  const cases = ASSESSMENT.flat();
  assert.equal(cases.length, 120);
  const practices = new Set(LESSONS.flatMap((l) => l.practice.map((q) => q.prompt)));
  assert.ok(cases.every((q) => !practices.has(q.prompt)));
  assert.equal(new Set(cases.map((q) => q.prompt)).size, 120);
  for (const q of cases) {
    assert.equal(q.options.length, 4);
    assert.equal(new Set(q.options).size, 4);
    assert.ok(q.correctIndex >= 0 && q.correctIndex < 4);
    assert.ok(q.explanation.length > 30);
  }
  assert.equal(new Set(cases.map((q) => q.correctIndex)).size, 4);
});
test('Current quotation amounts and taxes reach the lesson without copying legacy billing', () => {
  const offer = LESSONS[2].points.join(' ');
  assert.ok(offer.includes(formatEUR(QUOTE_CATALOG.creation.amount)));
  assert.ok(offer.includes(formatEUR(QUOTE_CATALOG.maintenance.amount)));
  assert.ok(offer.includes(QUOTE_TAX_LABEL));
});
import { CASEBOOK, DECISIONS, gradePractical } from '../src/lib/curso-practical';
import { FILMS } from '../src/lib/curso-films';
import { projects } from '../src/lib/projects';
import { WORKSHOPS } from '../src/lib/curso-workshop';

test('The five decisions score 0–10, require 8 and veto unsupported promises', () => {
  const choices = (points: number[]) =>
    Object.fromEntries(DECISIONS.map((d, i) => [d.id, d.options.findIndex((o) => o.points === points[i])]));
  assert.equal(gradePractical({}), null);
  assert.equal(gradePractical({ ...choices([2, 2, 2, 2, 2]), extra: 1 }), null);
  assert.equal(gradePractical(choices([2, 2, 2, 2, 2]))?.total, 10);
  assert.equal(gradePractical(choices([2, 1, 1, 2, 2]))?.passed, true);
  assert.equal(gradePractical(choices([1, 1, 1, 2, 2]))?.passed, false);
  assert.equal(gradePractical(choices([2, 2, 0, 2, 2]))?.passed, false);
  assert.equal(gradePractical(choices([2, 0, 2, 2, 2]))?.passed, true);
});
test('Every film and workshop uses real references and has a complete transcript', () => {
  assert.equal(FILMS.length, 6);
  assert.equal(WORKSHOPS.length, 6);
  const known = new Set(projects.map((p) => p.id));
  for (const [i, film] of FILMS.entries()) {
    assert.equal(film.length, 5);
    assert.ok(WORKSHOPS[i].projectIds.every((id) => known.has(id)));
    assert.equal(LESSONS[i].practice.length, 4);
    for (const s of film) {
      assert.ok(known.has(s.project));
      assert.ok(s.lines.length >= 3 && s.lines.every((x) => x.length > 35));
    }
  }
});

import { CHANGES, CONTACT, DIAGNOSIS, CRM_FIELDS, LABS, OFFERS, estimate } from '../src/lib/curso-lab';
import { lineCues } from '../src/lib/curso-captions';

test('Six labs use coherent prompts and the quotation catalogue in cents', () => {
  assert.equal(LABS.length, 6);
  assert.equal(DIAGNOSIS.filter((i) => i.fact).length, 3);
  assert.equal(CHANGES.length, 5);
  assert.equal(CRM_FIELDS.length, 5);
  for (const [index, line] of CONTACT.entries()) {
    for (const reply of line.replies) {
      if (reply.next !== undefined) assert.ok(reply.next > index && CONTACT[reply.next]);
    }
  }
  assert.ok(CRM_FIELDS.every((f) => f.choices[f.correct]));
  const start = estimate([], 0);
  assert.deepEqual(start, {
    once: QUOTE_CATALOG.creation.amount,
    monthly: QUOTE_CATALOG.maintenance.amount,
    surplus: [],
    missing: [],
  });
  const shop = estimate(['shop', 'shop', 'social'], 1);
  assert.equal(shop.monthly, start.monthly + QUOTE_CATALOG.shop.amount + QUOTE_CATALOG.social.amount);
  assert.deepEqual(shop.missing, []);
  assert.deepEqual(estimate(['aiWeb'], 1).surplus, ['aiWeb']);
  assert.deepEqual(estimate([], 1).missing, OFFERS[1].requested);
});

test('WebVTT cuts long transcripts without dropping words or leaving timing gaps', () => {
  const spoken = FILMS.flat(1).flatMap((shot) => shot.lines);
  for (const line of spoken) {
    const cues = lineCues(line, 1, 6);
    assert.equal(cues[0].begin, 1);
    assert.equal(cues.at(-1)?.end, 7);
    assert.equal(cues.map((c) => c.text.replaceAll('\n', ' ')).join(' '), line);
    for (const [i, c] of cues.entries()) {
      assert.ok(c.end > c.begin);
      if (i) assert.equal(c.begin, cues[i - 1].end);
      assert.ok(c.text.split('\n').every((l) => l.length <= 38));
      assert.ok(c.text.split('\n').length <= 2, c.text);
    }
  }
});

test('All six practicals share a scoring scale and have distinct scenarios', () => {
  assert.equal(CASEBOOK.length, 6);
  const questions = CASEBOOK.flatMap((c) => c.decisions.map((d) => d.task));
  assert.equal(new Set(questions).size, 30);
  for (const c of CASEBOOK) {
    assert.equal(c.decisions.length, 5);
    const good = Object.fromEntries(
      c.decisions.map((d) => [d.id, d.options.findIndex((o) => o.points === 2)]),
    );
    for (const d of c.decisions) {
      assert.deepEqual(d.options.map((o) => o.points).sort(), [0, 1, 2]);
      assert.equal(new Set(d.options.map((o) => o.text)).size, 3);
      if (d.options.some((o) => o.critical)) {
        const invalid = { ...good, [d.id]: d.options.findIndex((o) => o.critical) };
        const result = gradePractical(invalid, c.id);
        assert.equal(result?.total, 8);
        assert.equal(result?.passed, false);
      }
    }
    assert.equal(gradePractical(good, c.id)?.total, 10);
    assert.equal(gradePractical(good, c.id)?.review[0].caseId, c.id);
  }
  assert.equal(gradePractical({}, 'bad'), null);
});
