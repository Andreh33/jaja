import test from 'node:test';
import assert from 'node:assert/strict';
import { Object3D, PerspectiveCamera, Vector3 } from 'three';
import { Ground, bodyAt } from '../src/components/reflejo/ground';
import type { Person } from '../src/components/reflejo/paseantes/rig';
import { crossings } from '../src/components/reflejo/paseantes/crossings';
import { traffic, launchSpeed, deflect, type Car } from '../src/components/reflejo/paseantes/traffic';
import { motion } from '../src/components/reflejo/paseantes/motion';
import { propel } from '../src/components/reflejo/force';
import { validHit } from '../src/components/reflejo/network/street';
import { avoidCars } from '../src/components/reflejo/vega/promenade';

const walker = (id=0, yaw=0):Person => ({
  id, yaw, body: bodyAt(0, 0), speed: 0, distance: 0, look: 0, talk: 0, scale: 1, stunned: false,
});
const car = (vz=12, z=-10):Car => ({
  id: 0, x: 0, y: 0, z, vx: 0, vz, yaw: 0, width: 1.8, length: 4.3, active: true,
});
const wall = { x: 0, y: 3, z: 5, w: 12, h: 6, d: .26, surface: 'brick' as const, color: '#bbb' };

test('Unos peatones se tiran a un lado si ven el coche. Una pared o ir de espaldas impiden anticiparlo', () => {
  const people = [walker(), walker(1), walker(2, Math.PI)];
  const run = (world: Ground) => {
    const flow = traffic(world), events: number[] = [];
    flow.sample(.05, [car()]);
    for (let i=0; i<5; i++) flow.collide(.05, 1 + .05*i, people, (person, v, point, speed) => {
      events.push(person.id);
      assert.equal(speed, 0);
      assert.ok(Math.abs(v.x) > 4 && v.y > 3 && v.z === 0 && point.y > 1);
    });
    return events;
  };
  assert.deepEqual(run(new Ground([])), [0]);
  assert.deepEqual(run(new Ground([{...wall, z: -4}])), []);
  assert.deepEqual(run(new Ground([{...wall, z: 0, x: -1, w: .2, d: 2}])), []);
  assert.equal(avoidCars(people[2].body, [car()], Math.PI, 1), 0);
});

test('Los dos sentidos del atropello cuentan, el vuelo fuerte exige superar 70 km/h y cabe en la réplica', () => {
  const flow = traffic(new Ground([])), front = walker(), back = walker(1, Math.PI);
  const struck: number[] = [];
  flow.sample(.05, [car(25, -2.2)]);
  flow.collide(.05, 1, [front, back], (p, v) => { struck.push(p.id); assert.ok(v.z > 18); });
  assert.deepEqual(struck, [0, 1]);
  const kick = (speed:number) => deflect(car(speed), front.body, Math.abs(speed), 0, new Vector3());
  assert.ok(kick(launchSpeed+.01).y > kick(launchSpeed).y+3);
  assert.ok(kick(-7).z < 0);
  const v = kick(54);
  propel(v);
  assert.ok(validHit({id:0,x:0,y:0,z:0,yaw:0,vx:v.x,vy:v.y,vz:v.z,dx:0,dy:.62,dz:-.15}));
});

test('El cuerpo articulado transmite un solo choque de torso al edificio y se recupera', () => {
  const world = new Ground([wall]);
  const p = walker(), rig = motion(world,p), strikes:number[] = [];
  const road = crossings(world, bodyAt(), (point, radius, energy, piece) => {
    strikes.push(piece.id);
    assert.ok(point.z > 4.6 && point.z < 5.2 && point.y > 0);
    assert.ok(radius > .8 && energy > .35);
    world.set(piece.id,true);
    return 1;
  }, () => []);
  rig.launch(new Vector3(0,9,24), new Vector3(0,.62,-.15), road.wall);
  for (let i=0; i<600 && p.stunned; i++) rig.update(1/60, i/60, 2);
  assert.deepEqual(strikes,[0]);
  assert.equal(p.stunned,false);
  assert.ok(world.safe(p.body));
});

test('El jugador a pie recibe impulso, reacciona en cámara y en tercera persona, y rompe al contactar', () => {
  const world = new Ground([wall, {
    x:0, y:.62, z:-3.56, w:1.8, h:1, d:4, automobile:'school', color:'#eee', surface:'steel',
  }]);
  const body = bodyAt(0,0), camera = new PerspectiveCamera(), model = new Object3D();
  let count = 0;
  const road = crossings(world, body, (_at, _radius, _energy, piece) => {
    assert.equal(piece.id,0);
    count++;
    return 1;
  }, () => []);
  const chassis = world.pieces[1];
  world.moveVehicle(chassis, chassis.matrix.clone().setPosition(0,.62,-2.36));
  assert.ok(road.sample(.05, true));
  assert.ok(body.vz > 18 && body.vy > 8 && !body.grounded);
  assert.equal(count,0);
  for (let i=0; i<9; i++) assert.ok(road.step(1/120));
  road.camera(camera,false);
  road.pose(model,0);
  assert.ok(Math.abs(camera.rotation.x) > .05 && Math.abs(model.rotation.x) > .2);
  for (let i=0; i<360 && road.step(1/120); i++) assert.ok(body.z < wall.z);
  assert.equal(count,1);
  assert.ok(body.grounded);
  assert.equal(road.step(1/120),false);
  road.reset();
  road.pose(model,0);
  assert.ok(Math.abs(model.rotation.x) < 1e-6);
});

test('El tráfico de las Vegas Bajas usa su velocidad real y respeta pausa, altura y reinicio', () => {
  const body = bodyAt(3090,200);
  const target = {id:65, x:3090, y:0, z:197.8, yaw:0, w:1.8, h:1.6, d:4.3, speed:0, bus:false};
  const road = crossings(new Ground([]),body,()=>0,()=>[target]);
  assert.equal(road.sample(.05,true),false);
  target.speed = 9;
  assert.equal(road.sample(.05,false),false);
  target.y = 5;
  assert.equal(road.sample(.05,true),false);
  target.y = 0;
  assert.ok(road.sample(.05,true));
  assert.equal(road.ambient.length,1);
  assert.ok(body.vz > 5);
  road.reset();
  assert.equal(road.ambient.length,0);
  assert.equal(road.step(.01),false);
});
