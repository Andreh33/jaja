import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import * as T from 'three'
import { Ground } from '../src/components/reflejo/ground'
import { furniture, furniturePlan } from '../src/components/reflejo/vega/furniture'
import { enGlorieta } from '../src/components/reflejo/vega/glorietas'
import { onMarket, type Valley } from '../src/components/reflejo/vega/data'
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics'
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics'

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json', 'utf8'))
const list = furniturePlan(data)
type Spot = (typeof list)[number]
const sample = (kind: Spot['kind']) =>
  list.find((p) => p.kind === kind && p.x > 3050 && p.x < 3270 && p.z > -300 && p.z < 100)!
function world(mobile = false) {
  const ground = new Ground([]),
    scene = new T.Scene(),
    props = furniture(scene, ground, data, mobile)
  ground.extension = { roof: () => 0, blocked: () => false }
  const piece = (p: Spot) => ground.local(p.x, p.z, 0.12).find((i) => i.part.x === p.x && i.part.z === p.z)
  return { ground, scene, props, piece }
}

test('Both villages share reproducible furniture IDs without blocking arrivals and reserved squares', () => {
  const reordered = { ...data, tiles: Object.fromEntries(Object.entries(data.tiles).reverse()) }
  assert.deepEqual(furniturePlan(reordered), list)
  assert.ok(list.length > 4500 && list.length <= 7768)
  assert.equal(list.at(-1)!.id, 25000 + list.length - 1)
  const counts = new Set(list.map((p) => p.kind))
  assert.equal(counts.size, 6)
  const spawn = [
    ...data.places.map(([, , x, z]) => [x, z]),
    ...data.streets.map(([, , x, z]) => [x, z]),
    ...data.plazas.map((p) => p.arrival),
  ]
  for (const { x, z, id } of list) {
    assert.ok(!onMarket(x, z) && !enGlorieta(x, z), String(id))
    assert.ok(!spawn.some(([u, v]) => (x - u) ** 2 + (z - v) ** 2 < 4), 'blocked arrival ' + id)
  }
})
test('Mobile and desktop use the same IDs and clear and restore their colliders across streaming and sync', () => {
  const p = sample('wall'),
    a = world(),
    b = world(true)
  a.props.update(p.x, p.z, 1, 0.6)
  b.props.focus(p.x, p.z)
  const original = a.piece(p)!,
    position = new T.Vector3(p.x, 0.55, p.z)
  assert.ok(original.part.fixed)
  assert.equal(original.id, -1)
  assert.equal(b.piece(p)?.part.group, 'vega-mobiliario')
  assert.equal(a.props.crash({ ...original.part }, position, 3, 1).length, 0)
  const ids = a.props.crash(original.part, position, 2.1, 1)
  assert.ok(ids.includes(p.id) && ids.length >= 2)
  assert.equal(a.piece(p), undefined)
  assert.deepEqual(a.props.crash(original.part, position, 4, 1), [])
  b.props.sync(new Set([13, 32770, ...ids]))
  assert.equal(b.piece(p), undefined)
  for (const client of [a, b]) {
    client.props.update(0, 0, 2, 0)
    client.props.update(p.x, p.z, 3, 0)
    const rubble = client.scene.getObjectByName('rubble') as T.InstancedMesh
    assert.ok(rubble.count >= 2)
    assert.equal(client.piece(p), undefined)
    client.props.sync(new Set())
    const restored = client.piece(p)
    assert.equal(restored?.part.surface, 'brick')
    client.props.update(p.x, p.z, 4, 1)
    assert.equal(rubble.count, 0)
    client.props.dispose()
    assert.equal(client.piece(p), undefined)
    assert.equal(client.scene.children.length, 0)
  }
})
test('A direct vehicle hit breaks a streetlight at road speed, while a nudge leaves it standing', () => {
  const p = sample('column')
  for (const speed of [3.2, 21]) {
    const a = world(),
      impacts: number[] = []
    a.props.update(p.x, p.z, 1, 1)
    const pose = { id: 10, x: p.x, y: 0, z: p.z - 3.1, yaw: 0, speed, steer: 0, lights: 0, damage: 0 }
    const drive = vehiclePhysics(a.ground, trafficSpec(pose, 5), false, (point, radius, energy, piece) => {
      const ids = a.props.crash(piece.part, point, radius, energy)
      impacts.push(...ids)
      if (ids.length) piece.dead = true
      return ids.length
    })
    for (let i = 0; i < 60; i++) drive.step(pose, 1 / 60, 0, 0, false)
    a.props.update(p.x, p.z, 2.36, 1)
    if (speed > 10) {
      assert.ok(impacts.includes(p.id))
      assert.ok(pose.z > p.z + 0.3)
      assert.equal(a.piece(p), undefined)
    } else {
      assert.deepEqual(impacts, [])
      assert.ok(a.piece(p))
      assert.ok(pose.z < p.z - 2.1)
    }
    a.props.dispose()
  }
})
