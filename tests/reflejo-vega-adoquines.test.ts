import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import * as T from 'three'
import { sidewalk, streetPaving } from '../src/components/reflejo/vega/aceras'
import { Batch, finish, type Textures } from '../src/components/reflejo/vega/geometry'
import type { Lane, Valley } from '../src/components/reflejo/vega/data'

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'))
const rows=Object.values(data.tiles).flatMap(tile=>tile[1])
const paving=streetPaving(data)
const square=rows.filter(r=>r[6]===291 && r[0]!==347987)
const carrasco=rows.find(r=>r[0]===281801 && r[1]===94472 && r[2]===281230)!
function build(row:Lane) {
  const b=new Batch()
  sidewalk(b,row,[],data.places)
  return b
}

test('Both sett finishes are confined to the measured stretches and only tag horizontal faces',()=>{
  assert.equal(square.length,6)
  assert.ok(carrasco)
  for(const row of rows.filter(r=>[291,367,435,330,103,433].includes(r[6]))){
    const b=build(row)
    const expected=row===carrasco?27:square.includes(row)?26:0
    const heights=new Set<number>()
    for(let i=0;i<b.uv.length;i+=3) {
      const pattern=b.uv[i+2]
      if(pattern!==26 && pattern!==27)continue
      assert.equal(pattern,expected)
      heights.add(b.pts[i+1])
      const [x,z,u,v]=pattern===26 ? [3491.48,-883.99,3501.18,-861.25] : [2818.01,944.72,2812.30,908.89]
      const d=Math.hypot(u-x,v-z)
      assert.ok(Math.abs((b.pts[i]-x)*(u-x)+(b.pts[i+2]-z)*(v-z)-b.uv[i]*d)<1e-7)
      assert.ok(Math.abs((b.pts[i+2]-z)*(u-x)-(b.pts[i]-x)*(v-z)-b.uv[i+1]*d)<1e-7)
    }
    if(expected)assert.deepEqual(heights,new Set([.02]))
    else assert.equal(heights.size,0)
  }
})

test('Parking divisions follow the same stone courses across Bravo Murillo, with a walkable apron',()=>{
  const length=Math.hypot(9.7,22.74), dx=9.7/length,dz=22.74/length
  for(let i=0;i<=7;i++){
    const t=3.38+2.46*i
    for(let u=1.58;u<6.12;u+=.05){
      assert.equal(paving(3491.48+dx*t+dz*u,-883.99+dz*t-dx*u),.075)
    }
  }
  assert.equal(paving(3501.56,-882.77),.02)
  assert.equal(paving(2815.16,926.81),.02)
  const d=Math.hypot(5.71,35.83)
  assert.equal(paving(2818.01-21.1*5.71/d,944.72-21.1*35.83/d),.02)
})

test('The standard Vega shader adds both local finishes without replacing rain or painted markings',()=>{
  const material=finish({atlasSet:{},wet:{value:0},sunset:{value:0}} as Textures)
  const shader={...T.ShaderLib.standard,uniforms:{}} as T.WebGLProgramParametersWithUniforms
  material.onBeforeCompile(shader,{} as T.WebGLRenderer)
  const source=shader.fragmentShader
  assert.ok(source.includes('pattern==26.') && source.includes('pattern==27.'))
  assert.match(source,/trafficPaint\(/)
  assert.match(source,/#include <lights_physical_fragment>/)
  assert.doesNotMatch(source,/NaN|undefined/)
  material.dispose()
})
