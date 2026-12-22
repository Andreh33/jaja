import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Ground } from '../src/components/reflejo/ground'
import { railFixtures, roadside, streetPaving } from '../src/components/reflejo/vega/aceras'
import { paintRail, railSolid } from '../src/components/reflejo/vega/barandillas'
import { addresses, field, sector, type Valley, type Lane } from '../src/components/reflejo/vega/data'
import { ex209Solids } from '../src/components/reflejo/vega/ex209'
import { Batch } from '../src/components/reflejo/vega/geometry'
import { supplement } from '../src/components/reflejo/vega/supplement'

const data: Valley = JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'))
supplement(data)
const lanes = Object.values(data.tiles).flatMap(tile=>tile[1])
const rails = lanes.flatMap(row=>roadside(row,data))
const paving = streetPaving(data)
const arrivals = addresses(data)

function separation(x: number, z: number, row: Lane) {
  const u = x-row[0]*.01, v = z-row[1]*.01, dx = (row[2]-row[0])*.01, dz = (row[3]-row[1])*.01
  const t = Math.max(0, Math.min(1, (u*dx+v*dz)/(dx*dx+dz*dz||1)))
  return Math.hypot(u-t*dx, v-t*dz)-row[4]*.005
}

function clear(x: number, z: number) {
  for (let i=field(x)-1; i<=field(x)+1; i++)
    for (let j=field(z)-1; j<=field(z)+1; j++)
      for (const road of data.tiles[sector(i,j)]?.[1]??[]) {
        if (road[5]>1) continue
        assert.ok(separation(x,z,road)>.12, 'railing in ' + data.names[road[6]] + ' at ' + x + ', ' + z)
      }
}

test('Barrier runs follow the footway and preserve junctions, dropped kerbs and travel points in both towns', () => {
  assert.deepEqual(new Set(rails.map(r=>r.style)),new Set(['cross','town','guard']))
  for (const town of [0,1]) assert.ok(lanes.filter(row=>row[7]===town && roadside(row,data).length).length>80)
  for (const r of rails) {
    for (const point of arrivals) {
      const dx=point.x-r.x,dz=point.z-r.z
      if (Math.abs(dx)>r.length+2 || Math.abs(dz)>r.length+2) continue
      const t=Math.max(0,Math.min(r.length,dx*r.dx+dz*r.dz))
      assert.ok(Math.hypot(dx-r.dx*t,dz-r.dz*t)>1.9,point.id)
    }
    const n=Math.ceil(r.length/.46)
    for (let i=0;i<=n;i++) {
      const x=r.x+r.dx*r.length*i/n,z=r.z+r.dz*r.length*i/n
      clear(x,z)
      assert.ok(paving(x,z)>=.073, 'footing off pavement at ' + x + ', ' + z)
    }
  }
})

test('The EX-209 fence clears the widened road before its two kerbs diverge', () => {
  const pieces=ex209Solids().filter(p=>p.w>1 && p.d<.08)
  assert.ok(pieces.length>12)
  for (const p of pieces) {
    const n=Math.ceil(p.w/.16)
    for(let i=0;i<=n;i++){
      const t=p.w*(i/n-.5)
      clear(p.x+Math.cos(p.ry??0)*t,p.z-Math.sin(p.ry??0)*t)
    }
  }
})

test('Rail meshes and collision shapes share one owner and streaming removes them together', () => {
  const ground=new Ground([])
  const row=lanes.find(row=>roadside(row,data).some(r=>r.style==='guard'))!
  const pieces=railFixtures([row],data)
  const drop=ground.fixtures(pieces)
  const batch=new Batch()
  for (const [i,r] of roadside(row,data).entries()) {
    const p=pieces[i]
    assert.deepEqual(p,railSolid(r))
    const start=batch.pts.length
    paintRail(batch,r)
    for(let j=start;j<batch.pts.length;j+=3){
      const x=batch.pts[j]-p.x,z=batch.pts[j+2]-p.z
      assert.ok(Math.abs(x*r.dx+z*r.dz)<=p.w/2+.065)
      assert.ok(Math.abs(z*r.dx-x*r.dz)<=p.d/2+.065)
    }
    assert.ok(ground.local(p.x,p.z,.12).some(hit=>hit.part===p))
  }
  assert.ok(batch.ids.length>0 && batch.ids.every(i=>i>=0 && i*3<batch.pts.length))
  drop()
  for(const p of pieces)assert.ok(!ground.local(p.x,p.z,.12).some(hit=>hit.part===p))
})
