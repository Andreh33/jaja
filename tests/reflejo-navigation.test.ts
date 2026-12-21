import { test } from 'node:test';
import assert from 'node:assert/strict';
import { bodyAt, Ground } from '../src/components/reflejo/ground';
import { navigation, type Heading, type Position } from '../src/components/reflejo/navigation';

const groundWithWall = () => new Ground([
  { x: 0, y: 2, z: 5, w: 16, h: 4, d: .35, color: '#b67d50', surface: 'brick' },
]);
const goal = { x: 0, y: 0, z: 0 };
const eye = { ...goal, y: 1.55 };
const gaze = { x: 0, z: 1 };
type Nav = ReturnType<typeof navigation>;

function compute(nav: Nav) {
  // Budget work over multiple ticks just as in a slow mobile browser.
  for (let i=0; i<128; i++) nav.update(goal, 1/30, 2.5);
  assert.equal(nav.ready, true);
}

function walk(nav: Nav, ground: Ground, point: Position, id: number) {
  const b = bodyAt(point.x,point.z,point.y);
  let speed: Heading | null = null;
  let excursion = 0;
  for (let i=0; i<30*35; i++) {
    if (i%3===0) speed=nav.heading(b,id);
    if (!speed) break;
    b.vx=speed.x*2.91;
    b.vz=speed.z*2.91;
    if (speed.jump&&b.grounded) { b.vy=6.9; b.grounded=false; }
    ground.advance(b,1/30);
    excursion=Math.max(excursion,Math.abs(b.x));
    if (Math.hypot(b.x,b.z)<1.86&&Math.abs(b.y)<1.63) return excursion;
  }
  assert.fail('No route from '+JSON.stringify(point));
}

test('Reflejo · shared routes change after a wall is broken and repaired', () => {
  const ground=groundWithWall(), nav=navigation(ground);
  const point={ x: 0, y: 0, z: 10 };
  assert.equal(nav.heading(point,1),null);
  for (const dead of [false,true,false]) {
    ground.set(0,dead);
    compute(nav);
    assert.equal(nav.hidden(point,eye,gaze),!dead);
    const excursion=walk(nav,ground,point,1);
    assert.ok(dead ? excursion<1 : excursion>8);
  }
  nav.dispose();
  nav.update(goal,1/30);
  assert.equal(nav.ready,false);
  assert.equal(nav.heading(point,1),null);
  assert.deepEqual(nav.spawns(12,eye,gaze,17),[]);
});

test('Reflejo · concealed spawns are deterministic, collision-safe, grounded and reachable', () => {
  const ground=groundWithWall(),nav=navigation(ground);
  compute(nav);
  const list=nav.spawns(50,eye,gaze,7125);
  assert.equal(list.length,14);
  assert.deepEqual(nav.spawns(14,eye,gaze,7125),list);
  assert.deepEqual(nav.spawns(NaN,eye,gaze,7125),[]);
  for (const [i,point] of list.entries()) {
    assert.ok(ground.safe(point,true));
    assert.ok(nav.hidden(point,eye,gaze));
    assert.ok(Math.abs(ground.footHeight(point.x,point.z,point.y)-point.y)<.29);
    assert.ok(list.every(p=>p===point||Math.hypot(p.x-point.x,p.z-point.z)>=1.96));
    walk(nav,ground,point,i);
  }
  nav.dispose();
});

test('Reflejo · an exposed runner sidesteps along the parapet and notices the support being destroyed', () => {
  const ground=new Ground([
    { x: 0, y: 9.9, z: 0, w: 2, h: .2, d: 18, color: '#b67d50', surface: 'brick' },
  ]);
  const nav=navigation(ground);
  nav.update({ x: 0, y: 10, z: 6 },1/30);
  const position={ x: .85, y: 10, z: 0 };
  const slide=nav.guard(position,1,0);
  assert.ok(slide.z>0&&slide.x<=0);
  assert.deepEqual(nav.guard(position,0,1),{x:0,z:1});
  ground.set(0,true);
  assert.deepEqual(nav.guard(position,0,1),{x:0,z:0});
  ground.set(0,false);
  assert.deepEqual(nav.guard(position,0,1),{x:0,z:1});
  nav.dispose();
});
