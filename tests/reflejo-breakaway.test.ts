import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import test from 'node:test'
import { Mesh, MeshBasicMaterial, Scene, Texture, Vector3 } from 'three'
import type { Part } from '../src/components/reflejo/city'
import { Frame } from '../src/components/reflejo/city/kit'
import { ridingSchool } from '../src/components/reflejo/city/ranch'
import { square } from '../src/components/reflejo/city/square'
import { Ground } from '../src/components/reflejo/ground'
import type { VehiclePose } from '../src/components/reflejo/network/types'
import { validDamageId } from '../src/components/reflejo/network/wire'
import { firstMotor } from '../src/components/reflejo/vehicles/force-impact'
import { vehiclePhysics } from '../src/components/reflejo/vehicles/physics'
import { trafficSpec } from '../src/components/reflejo/vehicles/traffic-physics'
import { railFixtures, roadside } from '../src/components/reflejo/vega/aceras'
import { almendroSolids } from '../src/components/reflejo/vega/almendro'
import { barrierBase, barriers, firstBarrier } from '../src/components/reflejo/vega/barriers'
import { bridgeSolids, cabrillas } from '../src/components/reflejo/vega/cauces-cabrillas'
import { closures } from '../src/components/reflejo/vega/cierres'
import { avenidaColon } from '../src/components/reflejo/vega/colon'
import { colonSolids } from '../src/components/reflejo/vega/colon-plano'
import { getValley } from '../src/components/reflejo/vega/data'
import { furniture, furniturePlan } from '../src/components/reflejo/vega/furniture'
import { gasolinera, gasolineraSolids } from '../src/components/reflejo/vega/gasolinera'
import { fabric } from '../src/components/reflejo/vega/geometry'
import { glorietas } from '../src/components/reflejo/vega/glorietas'
import { linderos, linderosSolids } from '../src/components/reflejo/vega/linderos'
import { masking } from '../src/components/reflejo/vega/masking'
import { montijo, montijoSolids } from '../src/components/reflejo/vega/montijo'
import { parques, parquesSolids } from '../src/components/reflejo/vega/parques'
import { pozoSolids } from '../src/components/reflejo/vega/pozoquebrao'

const landmarks = () => [
  ...colonSolids(), ...montijoSolids(), ...gasolineraSolids(), ...linderosSolids(),
  ...almendroSolids(), ...parquesSolids(),
]
const wall: Part = { x: 0, y: 1, z: -56.45, w: 6, h: 2, d: .18, color: '#ddd', surface: 'stone', fixed: true }
function drive(parts: Part[], speed: number, hz: number) {
  const ground = new Ground(parts)
  const pose: VehiclePose = { x: 0, y: 0, z: -60, yaw: 0, speed, steer: 0, lights: 0, id: 44, damage: .12 }
  const hits: number[] = []
  const solver = vehiclePhysics(ground, trafficSpec(pose, 5), false, (point, _radius, _energy, piece) => {
    assert.ok(piece.box.distanceToPoint(point) < 1e-5)
    hits.push(piece.id)
    ground.set(piece.id, true)
    return 1
  })
  for (let i = 0; i < .78 * hz; i++) solver.step(pose, 1 / hz, 1, 0, false)
  return { pose, hits }
}

test('Distrito · ni los bolardos de la plaza ni la valla del picadero frenan o dañan el coche', () => {
  const f = new Frame({ parts: [], places: [] })
  square(f)
  ridingSchool(f)
  const obstacles = f.city.parts.filter(p => p.breakaway === 0)
  const post = obstacles.find(p => p.shape === 'turning')!
  const fence = obstacles.find(p => p.w > 2)!
  assert.ok(post && fence && !post.fixed && !fence.fixed)
  const parts = [{ ...post, x: 0, z: -57.25 }, { ...fence, x: 0, z: -56.85, ry: 0 }]
  for (const hz of [20, 60, 120]) for (const speed of [.1, 8, 24]) {
    const run = drive(parts, speed, hz)
    assert.deepEqual(run.hits, [0, 1])
    assert.deepEqual(run.pose, drive([], speed, hz).pose)
  }
  const blocked = drive([...parts, wall], 12, 60)
  assert.deepEqual(blocked.hits, [0, 1])
  assert.ok(blocked.pose.z < wall.z && blocked.pose.damage! > .12)
})

test('Vega · las vallas y los bolardos comparten ID entre dibujo, colisión y guardado, sin tocar muros ni motores', async t => {
  const json = readFileSync('public/district/reflejo/vega/valle.json', 'utf8')
  t.mock.method(globalThis, 'fetch', async () => new Response(json))
  const data = await getValley()
  const rows = Object.values(data.tiles).flatMap(tile => tile[1])
  const registered = new Set<number>()
  for (const part of [...railFixtures(rows, data, true), ...landmarks(), ...bridgeSolids()]) {
    const id = part.breakaway
    if (id === undefined) continue
    assert.ok(id >= firstBarrier && id < firstMotor && validDamageId(id))
    assert.ok(!registered.has(id))
    registered.add(id)
  }
  assert.ok(registered.size > 6500)
  const seen = new Set<string>()
  const ground = new Ground([]), masks = masking(), manager = barriers(ground, masks)
  const material = new MeshBasicMaterial()
  for (const row of rows) {
    const kinds = [...roadside(row, data).map(r => r.style), ...closures(row).map(r => r.kind)]
    if (!kinds.some(k => !seen.has(k))) continue
    const parts = railFixtures([row], data, true)
    const release = manager.fixtures(parts)
    const mesh = fabric([[], [row]], material, data.places, masks).body
    const indices = mesh.geometry.index!.array
    const original = indices.slice()
    for (const [i, kind] of kinds.entries()) {
      if (seen.has(kind)) continue
      seen.add(kind)
      const part = parts[i], id = part.breakaway!
      if (kind === 'wall') {
        assert.equal(id, undefined)
        assert.deepEqual(manager.crash(part), [])
        continue
      }
      const solid = () => ground.local(part.x, part.z, 1).some(piece => piece.part === part)
      assert.ok(solid())
      assert.deepEqual(manager.crash(part), [id])
      assert.deepEqual(manager.crash(part), [])
      assert.ok(!solid() && masks.has(id))
      assert.notDeepEqual(indices, original)
      manager.sync(new Set([firstMotor]))
      assert.ok(!masks.has(firstMotor) && !masks.has(id) && solid())
      assert.deepEqual(indices, original)
    }
    release()
    mesh.geometry.dispose()
    const next = parts.find(p => p.breakaway)
    if (next) {
      const id = next.breakaway!
      manager.sync(new Set([id]))
      const remove = manager.fixtures(railFixtures([row], data, true))
      const reloaded = fabric([[], [row]], material, data.places, masks).body
      assert.ok(!ground.local(next.x, next.z, 1).some(p => p.part.breakaway === id))
      assert.notDeepEqual(reloaded.geometry.index!.array, original)
      manager.sync(new Set())
      assert.deepEqual(reloaded.geometry.index!.array, original)
      reloaded.geometry.dispose()
      remove()
    }
  }
  material.dispose()
  for (const kind of ['garden', 'yard', 'rail', 'bollard', 'loading', 'wall', 'town', 'guard', 'cross']) assert.ok(seen.has(kind), kind)
  const spot = furniturePlan(data).find(s => s.kind === 'bollard')!
  const props = furniture(new Scene(), ground, data, true)
  props.focus(spot.x, spot.z)
  const target = ground.local(spot.x, spot.z, 1).find(p => p.part.x === spot.x && p.part.z === spot.z)!
  assert.equal(target.part.breakaway, 0)
  assert.deepEqual(props.crash(target.part, new Vector3(spot.x, .5, spot.z), 4, 1), [spot.id])
  props.dispose()
})

test('Pozoquebrao · se rompe un tramo corto. La señal de fin de carril cae con su soporte', () => {
  const parts = pozoSolids().filter(p => p.breakaway)
  assert.ok(parts.length > 80 && parts.every(p => p.w <= 2.95))
  for (const mobile of [true, false]) {
    const masks = masking(), crossing = cabrillas(mobile, { value: 0 }, undefined, masks)
    const deck = crossing.group.getObjectByName('Calle Cabrilla · paso y carril bici') as Mesh
    const index = deck.geometry.index!, original = index.array.slice()
    const ground = new Ground([]), manager = barriers(ground, masks)
    const release = manager.fixtures(parts)
    const [sign, next] = parts
    assert.deepEqual(manager.crash(sign), [barrierBase.pozoquebrao])
    assert.equal(index.updateRanges.length, 2)
    assert.ok(ground.local(next.x, next.z, 3).some(p => p.part === next))
    assert.ok(!masks.has(next.breakaway!))
    manager.sync(new Set())
    assert.deepEqual(index.array, original)
    for (const p of bridgeSolids()) if (p.breakaway) {
      index.clearUpdateRanges()
      masks.set(p.breakaway, true)
      assert.ok(index.updateRanges.length > 0)
    }
    release()
    crossing.dispose()
  }
})

test('Colón, Carrasco, plaza, parques y gasolinera · cada colisión oculta solo su propia malla', async t => {
  const json = readFileSync('public/district/reflejo/vega/valle.json', 'utf8')
  t.mock.method(globalThis, 'fetch', async () => new Response(json))
  const data = await getValley()
  for (const mobile of [false, true]) {
    const masks = masking(), canopy = new Texture()
    const groups = [
      ...avenidaColon(mobile, canopy, masks), ...linderos(data, mobile, canopy, masks),
      ...gasolinera(data, mobile, canopy, masks), montijo(mobile, canopy, masks),
      ...glorietas(mobile, canopy, masks), ...parques(data, mobile, canopy, undefined, masks),
    ]
    const meshes: Mesh[] = []
    for (const group of groups) group.traverse(o => { if (o instanceof Mesh && o.geometry.index) meshes.push(o) })
    for (const p of landmarks()) {
      if (!p.breakaway) continue
      for (const mesh of meshes) mesh.geometry.index!.clearUpdateRanges()
      masks.set(p.breakaway, true)
      const changed = meshes.filter(m => m.geometry.index!.updateRanges.length)
      const shaded = p.breakaway >= barrierBase.montijo && p.breakaway < barrierBase.carrasco
      const wire = p.breakaway >= barrierBase.isaac && p.d !== .082
      assert.equal(changed.length, shaded || wire ? 2 : 1)
      masks.set(p.breakaway, false)
    }
    for (const group of groups) group.userData.dispose?.()
    for (const mesh of meshes) {
      mesh.geometry.dispose()
      for (const mat of [mesh.material].flat()) mat.dispose()
    }
    canopy.dispose()
  }
})
