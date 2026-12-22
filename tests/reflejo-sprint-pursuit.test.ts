import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import type { VehiclePose } from '../src/components/reflejo/network/types';
import type { Lane, Valley } from '../src/components/reflejo/vega/data';
import { questions, qualifies } from '../src/components/reflejo/vehicles/licence';
import { ignition, pursuit } from '../src/components/reflejo/vehicles/pursuit';
import { along, courseAt, grid, sprint, traceCourse } from '../src/components/reflejo/vehicles/sprint';

const valley: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'));
const pose = (x = 0, z = 0, yaw = 0): VehiclePose =>
  ({ id: 0, x, z, y: 0, yaw, speed: 0, steer: 0, lights: 0 });
const autosRS = () => pose(3046.92, -702.12, -0.764);
const gap = (a: Pick<VehiclePose, 'x' | 'z'>, b: Pick<VehiclePose, 'x' | 'z'>) => Math.hypot(a.x - b.x, a.z - b.z);
const straight = (length: number, width = 480, kind = 1, quiet = 0): Lane =>
  [0, 0, 0, length * 100, width, kind, 0, 0, quiet];

test('the licence accepts exactly four or five correct valid responses across all 243 combinations', () => {
  assert.equal(questions.length, 5);
  for (let n = 0; n < 3 ** 5; n++) {
    const answers = questions.map((_, i) => Math.floor(n / 3 ** i) % 3);
    const correct = answers.filter((answer, i) => answer === questions[i].correct).length;
    assert.equal(qualifies(answers), correct >= 4);
  }
  const key = questions.map(q => q.correct);
  assert.equal(qualifies(key.slice(1)), false);
  assert.equal(qualifies([...key, 0]), false);
  for (const invalid of [-1, 3, 0.1, NaN, Infinity]) assert.equal(qualifies([...key.slice(1), invalid]), false);
});

test('an unlicensed driver stalls once after 15 seconds, with a fresh timer after restarting or changing car', () => {
  const motor = ignition();
  assert.equal(motor.start(), false);
  assert.equal(motor.step(14.99, 0, false), false);
  assert.equal(motor.seconds, 1);
  assert.equal(motor.step(0.01, 0, false), true);
  assert.equal(motor.stalled, true);
  assert.equal(motor.seconds, 0);
  assert.equal(motor.step(2, 0, false), false);
  assert.ok(motor.start());
  assert.equal(motor.seconds, 15);
  for (let i = 0; i < 900; i++) assert.equal(motor.step(1 / 60, 0, false), i === 899);
  assert.equal(motor.step(1, 2, false), false);
  assert.equal(motor.seconds, 14);
  assert.equal(motor.step(300, 2, true), false);
  assert.equal(motor.seconds, 15);
  assert.equal(motor.step(15, 2, false), true);
  assert.equal(motor.step(0, undefined, false), false);
  assert.equal(motor.stalled, false);
});

test('sprint grid excludes short, pedestrian, narrow and duplicate roads and rejects a bad starting angle', () => {
  const lanes = [straight(300), straight(300), straight(200, 479), straight(90, 500, 2), straight(110, 510, 0, 1), straight(0.09)];
  const roads = grid(lanes);
  assert.equal(roads.size, 2);
  assert.equal(roads.get('0/0')?.links.length, 1);
  assert.equal(traceCourse(pose(0, 0, Math.PI / 2), roads), undefined);
  assert.equal(traceCourse(pose(4.501), roads), undefined);
  assert.equal(traceCourse(pose(4.5), roads)?.length, 210);
  assert.equal(traceCourse(pose(), grid([straight(83.99)])), undefined);
  assert.equal(traceCourse(pose(), grid([straight(84)]))?.length, 84);
  assert.equal(courseAt(autosRS()), undefined);
  const local = courseAt(pose(0, 12, Math.PI / 2));
  assert.ok(local && local.length > 200 && local.length <= 210);
  assert.ok(local.line.every((point, i, line) => !i || point.at > line[i-1].at));
});

test('real Autos RS frontage and both kerb lines at all delivery offsets have a usable route', () => {
  const car = autosRS();
  const c = Math.cos(car.yaw), s = Math.sin(car.yaw);
  for (const shift of [0, 5.72, -5.72, 11.44, -11.44, 17.16, -17.16, 22.88, -22.88, 28.6, -28.6, 34.32, -34.32]) {
    for (const side of shift === 0 ? [0, 1.79, 1.35] : [1.79, 1.35]) {
      const start = pose(car.x + s * shift - c * side, car.z + c * shift + s * side, car.yaw);
      const course = courseAt(start, valley);
      assert.ok(course);
      assert.ok(course.length > 209 && course.length <= 210);
      assert.equal(course.gates.length, 7);
      assert.ok(gap(start, course.line[0]) < 2);
      assert.ok(Math.cos(course.line[0].yaw - start.yaw) > 0.99);
      assert.ok(gap(course.gates.at(-1)!, course.line.at(-1)!) < 1e-6);
      course.gates.forEach((g, i) => {
        assert.ok(Number.isFinite(g.yaw));
        assert.ok(g.at - (course.gates[i - 1]?.at ?? 0) <= 32);
        assert.ok(gap(g, along(course.line, g.at)) < 1e-6);
      });
      const race = sprint(course, start, 0);
      assert.equal(race.rivals.length, 2);
      assert.ok(race.rivals.every(r => gap(r.pose, start) > 2.2));
      assert.ok(gap(race.rivals[0].pose, race.rivals[1].pose) > 2.2);
    }
  }
});

test('a different vehicle, rolling start and shortcut to the final gate cannot earn a win', () => {
  const car = pose();
  const route = traceCourse(car, grid([straight(210)]))!;
  assert.equal(sprint(route, car, 0).step(0.1, { ...car, id: 1 }), 'lost');
  assert.equal(sprint(route, car, 0).step(1, pose(0, 5.01)), 'lost');
  const race = sprint(route, car, 0);
  for (const count of [3, 2, 1]) {
    assert.equal(race.status(car).countdown, count);
    assert.ok(race.atStart);
    assert.equal(race.step(1, car), undefined);
  }
  assert.equal(race.atStart, false);
  assert.equal(race.step(0.05, pose(0, route.length)), undefined);
  assert.equal(race.status(car).gate, 1);
  assert.equal(race.step(0.05, pose(0, race.next.z - 5.5)), undefined);
  assert.equal(race.status(car).gate, 1);
  while (!race.final) assert.equal(race.step(0.05, pose(0, race.next.z)), undefined);
  assert.equal(race.step(0.05, pose(0, route.length - 3.41)), undefined);
  assert.equal(race.step(0.05, pose(0, route.length - 3.39)), 'won');
});

test('real Montijo sprint orders gates, caps difficulty and awards the win only ahead of the rivals', () => {
  for (const speed of [0, 12, 21]) {
    const car = autosRS();
    const route = courseAt(car, valley)!;
    const race = sprint(route, car, 70);
    assert.deepEqual(race.rivals.map(r => r.top), sprint(route, car, 10).rivals.map(r => r.top));
    race.step(3, car);
    let result: ReturnType<typeof race.step>;
    let seen = 0;
    for (let tick = 0; tick < 1200 && !result; tick++) {
      const p = along(route.line, speed * tick / 20);
      Object.assign(car, p, { speed });
      const status = race.status(car);
      assert.ok(status.rank >= 1 && status.rank <= 3);
      assert.ok(Number.isFinite(status.turn) && status.metres >= 0);
      assert.ok(status.gate === seen || status.gate === seen + 1);
      seen = status.gate;
      result = race.step(0.05, car);
    }
    assert.equal(result, speed > 20 ? 'won' : 'lost');
    if (result === 'won') assert.equal(seen, route.gates.length);
  }
});

test('a patrol can ram a slow car in Montijo without arresting its driver and can lose fast cars', () => {
  for (const speed of [5, 28]) {
    const car = autosRS();
    const route = courseAt(car, valley)!;
    const guard = pursuit(car, () => true);
    assert.ok(guard.deployed);
    assert.ok(Math.abs(gap(car, guard.patrol) - 38) < 1e-6);
    let result: ReturnType<typeof guard.step>,hits=0;
    let fastest=0;
    for (let tick = 0; tick < (speed === 5 ? 400 : 800) && !result; tick++) {
      const p = along(route.line, speed * tick / 20);
      Object.assign(car, p, { speed });
      result = guard.step(0.05, car, true);
      if (guard.hit) { hits++; car.damage=(car.damage??0)+guard.hit; }
      assert.equal(guard.officer, undefined);
      assert.equal(guard.arrest, 0);
      fastest=Math.max(fastest,guard.patrol.speed);
      assert.ok(guard.patrol.speed >= 0 && guard.patrol.speed <= Math.max(19.8,speed));
      assert.ok(guard.arrest >= 0 && guard.arrest <= 1);
    }
    if(speed===28)assert.ok(fastest>=speed*.95,'A máxima velocidad la patrulla sigue de cerca al jugador');
    assert.equal(result, speed === 5 ? undefined : 'lost');
    assert.ok(speed === 5 ? hits>0 && hits<=4 : hits===0);
    assert.equal(guard.id, 0);
  }
});

test('deployment respects obstructions, reverse motion, vertical separation and the escape radius', () => {
  const car = pose();
  const waiting = pursuit(car, () => false);
  assert.equal(waiting.deployed, false);
  waiting.step(0.1, pose(0, 16), true);
  assert.equal(waiting.deployed, false);
  waiting.step(0.1, pose(0, 16.1), true);
  assert.equal(waiting.deployed, true);
  assert.equal(gap(waiting.patrol, car), 0);
  assert.equal(waiting.step(6, pose(0, 17), true), 'lost');
  const reverse = pursuit({ ...car, speed: -1 }, () => true);
  assert.equal(reverse.patrol.z, 38);
  const far = pursuit(car, () => true);
  assert.equal(far.step(0, pose(0, 142), true), undefined);
  assert.equal(far.step(0, pose(0, 142.1), true), 'lost');
  const elevated = pursuit(car, () => true);
  for (let i = 0; i < 150; i++) assert.equal(elevated.step(0.1, { ...car, y: 2.2 }, true), undefined);
  assert.equal(elevated.arrest, 0);
});

test('on-foot arrest requires continuous sight of the target and retains the original vehicle ID', () => {
  const car = { ...pose(), id: 71 };
  let visible = true;
  const guard = pursuit(car, () => visible);
  for (let tick = 0; tick < 200 && guard.arrest === 0; tick++) guard.step(0.1, car, false);
  assert.ok(guard.arrest > 0 && guard.arrest < 1);
  visible = false;
  guard.step(0.1, car, false);
  assert.equal(guard.arrest, 0);
  visible = true;
  for (let i = 0; i < 10; i++) assert.equal(guard.step(0.1, car, false), undefined);
  assert.equal(guard.step(0.1, car, false), 'caught');
  assert.equal(guard.id, 71);
});

test('stalling does not cause an arrest, only sustained contact can disable the car',()=>{
  const car={...pose(),damage:0,tuning:'player-style'};
  const chase=pursuit(car,()=>true);
  assert.equal(chase.patrol.tuning,undefined);
  for(let n=0;n<600;n++){
    assert.equal(chase.step(.05,car,true),undefined);
    if(n===310)car.z+=22;
    if(chase.hit){
      assert.ok(gap(car,chase.patrol)<4.53);
      car.damage+=chase.hit;
    }
    assert.equal(chase.officer,undefined);
  }
  assert.ok(car.damage>0&&car.damage<1);
});

test('a blocked door forces the officer to use the other side and changing cars cancels an arrest',()=>{
  const car={...pose(),damage:1};
  const chase=pursuit(car,()=>true,pose(0,-6),{height:()=>0,walkable:p=>p.x<0});
  for(let n=0;n<150&&!chase.arrest;n++)chase.step(.05,car,true);
  assert.equal(chase.officer?.side,-1);
  assert.ok(chase.arrest>0);
  const replacement={...pose(0,12),id:32};
  for(let n=0;n<150&&chase.officer;n++){
    assert.equal(chase.step(.05,replacement,true),undefined);
    assert.equal(chase.arrest,0);
    assert.equal(chase.patrol.speed,0);
  }
  assert.equal(chase.id,32);
  assert.equal(chase.officer,undefined);
});

test('a car out of sight or on another level receives no patrol damage',()=>{
  const car=pose();
  for(const height of [0,4]){
    let clear=true;
    const chase=pursuit(car,()=>clear,pose(0,-4.47));
    clear=height>0;
    for(let n=0;n<50;n++){
      chase.step(.05,{...car,y:height},true);
      assert.equal(chase.hit,0);
    }
  }
});
