import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { bodyAt, Ground, radius } from '../src/components/reflejo/ground'
import { entry, portals, thresholdOffset } from '../src/components/reflejo/vega/access'
import { roadside } from '../src/components/reflejo/vega/aceras'
import { continues, railSolid, type Rail } from '../src/components/reflejo/vega/barandillas'
import type { Valley } from '../src/components/reflejo/vega/data'
import { facades } from '../src/components/reflejo/vega/facades'
import { frontage } from '../src/components/reflejo/vega/geometry'
import { supplement } from '../src/components/reflejo/vega/supplement'
import { driveway, omitirReja } from '../src/components/reflejo/vega/umbrales'

const source = readFileSync('public/district/reflejo/vega/valle.json','utf8')
function load() {
  const data: Valley = JSON.parse(source)
  supplement(data)
  portals(data)
  return data
}
const data = load()
const plots = Object.values(data.tiles).flatMap(tile=>tile[0])
const rails = Object.values(data.tiles).flatMap(tile=>tile[1].flatMap(row=>roadside(row,data)))
const ground = new Ground([])
ground.fixtures(rails.map(railSolid))

function clear(x: number, z: number) {
  assert.ok(ground.safe(bodyAt(x,z,.075)), 'cierre ante el acceso en '+x+', '+z)
}

test('El tablero ferroviario, los vados de los aparcamientos y las puertas del parque quedan libres',()=>{
  let posts=0
  for (const r of rails) {
    // Include both finials, not just the centre of a long guardrail.
    const n=Math.ceil(r.length/.12)
    for (let i=0;i<=n;i++) {
      const x=r.x+r.dx*i*r.length/n, z=r.z+r.dz*i*r.length/n
      assert.equal(omitirReja(x,z),false)
      assert.ok(Math.abs(x-4436.12)>8 || Math.abs(z+1293.41)>5.22)
      assert.ok(Math.abs(x-4538.46)>12.5 || Math.abs(z+1295.68)>5.22)
      posts++
    }
  }
  assert.ok(posts>80000)
  for(const z of [186,215]) for(let x=3107;x<=3124;x+=.25) clear(x,z)
  for(const x of [2917.85,2959,2971.27]) for(let z=1329;z<1335;z+=.125) clear(x,z)
})

test('Todos los rebajes de entrada tienen libre el ancho del vado',()=>{
  let checked=0
  for (const tile of Object.values(data.tiles)) for (const row of tile[1]) for (const side of [-1,1]) {
    const interval=driveway(row,side)
    if (!interval) continue
    const [a,b]=interval, length=Math.hypot(row[2]-row[0], row[3]-row[1])
    const dx=(row[2]-row[0])/length, dz=(row[3]-row[1])/length
    const q=side*(row[4]*.005+.37)
    const n=Math.ceil((b-a)/.1)
    for (let i=0;i<=n;i++) {
      const t=a+(b-a)*i/n
      clear(row[0]*.01+t*dx-q*dz, row[1]*.01+t*dz+q*dx)
    }
    checked++
  }
  assert.ok(checked>=11)
})

test('Un corte de fachada no se refleja al otro lado de la calzada',()=>{
  // Projected kerb positions at the verified frontages. The service road
  // opposite the park and the east handrail on Avenida de la Paz remain.
  for(const [x,z,u,v] of [
    [2896.39,-1138.09,2895.11,-1135.82], [3042.24,586.51,3041.96,580.6],
    [2871.01,1280.92,2871.84,1285.76], [3245,-958.89,3242.38,-955.41],
  ]) for(let i=0;i<=20;i++) clear(x+(u-x)*i/20,z+(v-z)*i/20)
  assert.ok(!ground.safe(bodyAt(2879.01,1289.47,.075)))
  assert.ok(!ground.safe(bodyAt(2829.37,-1005.72,.075)))
})

test('Se puede caminar de frente desde el umbral hasta el bordillo próximo',()=>{
  // Formerly obstructed street entrances in both municipalities.
  const examples = new Set([
    30, 2276, 2308, 2546, 2548, 2554, 2848, 2909, 3183, 3248, 3249, 3283,
    3388, 3391, 3394, 3398, 3400, 3744, 3745, 3804, 3806, 3873, 3877, 3880,
    3881, 3883, 3970, 3976, 3977, 4448, 4449, 4694, 4967, 5327, 6476, 6553,
    6555, 7508, 10033, 10044, 10608, 10612, 11963, 12178, 12238, 12243, 12653, 12702,
    12703, 12984, 16255, 16264, 16265, 16550, 16554, 16555, 16560, 16562, 16568, 16889,
    16895, 16897, 16906, 16915, 18122, 18173, 18366, 18552, 18560, 18562, 18571, 18639,
    18642, 18840, 18841, 18842, 18887, 18964, 19133,
  ])
  let checked=0
  for (const row of plots) {
    if (!examples.has(row[4])) continue
    const door=entry(row)
    assert.ok(door)
    const c=Math.cos(door.yaw), s=Math.sin(door.yaw)
    const x=door.x+c*thresholdOffset(row[4]), z=door.z-s*thresholdOffset(row[4])
    for(const offset of [0,door.half-radius,radius-door.half]) {
      for(let d=.47;d<=4.54;d+=.08) clear(x+c*offset+s*d,z-s*offset+c*d)
    }
    checked++
  }
  assert.equal(checked,examples.size)
})

test('Los garajes de viviendas y talleres conservan la anchura real de la persiana',()=>{
  // Inspect the actual emitted garage panels instead of copying the driveway
  // table into the test. The centre of a shutter need not match the doorway.
  const lots = new Set([
    776, 788, 2827, 2918, 3188, 3246, 3281, 3312, 3401, 3753, 3806, 5367,
    6556, 12720, 12981, 13008, 13009, 13111, 13133, 13250, 13297, 13300, 13317, 13325,
    13335, 13376, 13383, 14337, 14341, 14347, 14348, 14349, 14972, 14981, 15040, 15787,
    15790, 15798, 15809, 16828, 16918, 18087, 18286, 18542, 18806, 18836, 18837, 18855,
    19007, 19085,
  ])
  const fronts = frontage(plots.filter(row=>lots.has(row[4])),data)
  const pose = new T.Matrix4()
  for (const mobile of [true,false]) {
    const group=facades(fronts,mobile)
    const mesh=group.getObjectByName('Paños y carpintería') as T.InstancedMesh
    const finish=mesh.geometry.attributes.finish
    let inspected=0
    for(let i=0;i<mesh.count;i++){
      if (![8,33,34].includes(finish.getX(i))) continue
      mesh.getMatrixAt(i,pose)
      const e=pose.elements
      const w=Math.hypot(e[0],e[2]), c=e[0]/w, s=-e[2]/w
      if (w<2 || e[5]<1.4) continue
      inspected++
      for (const r of rails) {
        const x=r.x-e[12], z=r.z-e[14]
        if(Math.abs(x)>r.length+20 || Math.abs(z)>r.length+20)continue
        const dot=c*r.dx-s*r.dz
        if(dot*r.side>-.83)continue
        const t=-(c*x-s*z)/dot
        const depth=s*(x+t*r.dx)+c*(z+t*r.dz)
        if(depth<0 || depth>16.5)continue
        const reach=(w*.5+.12)/Math.abs(dot)
        assert.ok(t+reach<0 || t-reach>r.length, 'persiana en '+e[12]+', '+e[14])
      }
    }
    assert.ok(inspected>=80)
    for (const part of group.children) if(part instanceof T.Mesh){
      part.geometry.dispose()
      part.material.dispose()
    }
  }
})

test('La continuidad junto a una farola respeta aristas invertidas y el orden de carga',()=>{
  const first: Rail={x:0,z:0,dx:1,dz:0,length:3.34,side:1,style:'town',ink:0}
  const opposite={...first,x:10,dx:-1,length:4.7}
  assert.equal(continues(first,opposite),false)
  assert.ok(continues(first,{...opposite,side:-1}))
  const other=load()
  const reversed=Object.values(other.tiles).reverse().flatMap(tile=>[...tile[1]].reverse().flatMap(row=>roadside(row,other)))
  const keys=(set:Rail[])=>set.map(r=>[r.x,r.z,r.length,r.side].join('/')).sort()
  assert.deepEqual(keys(reversed),keys(rails))
})
