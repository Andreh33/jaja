import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import test from 'node:test'
import * as T from 'three'
import { Ground, bodyAt } from '../src/components/reflejo/ground'
import { sidewalk } from '../src/components/reflejo/vega/aceras'
import type { Valley } from '../src/components/reflejo/vega/data'
import { Batch } from '../src/components/reflejo/vega/geometry'
import { montijo } from '../src/components/reflejo/vega/montijo'
import { localPoint, sueloMontijo } from '../src/components/reflejo/vega/montijo-suelo'
import { foundations } from '../src/components/reflejo/vega/solid'

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'))
const [ox,oz]=data.plazas[0].at
const row=Object.values(data.tiles).flatMap(tile=>tile[1]).find(r=>r[0]===349371 && r[1]===-67580)!
const length=Math.hypot(row[2]-row[0],row[3]-row[1])*.01
const dx=(row[2]-row[0])*.01/length, dz=(row[3]-row[1])*.01/length
const at=(t:number,q:number)=>[row[0]*.01+t*dx-q*dz,row[1]*.01+t*dz+q*dx]

test('Ramón y Cajal starts flush with the square and hands back to asphalt at the bend',()=>{
  const batch=new Batch()
  sidewalk(batch,row,[],data.places)
  let apron=0
  for(let i=0;i<batch.pts.length;i+=3) {
    if(batch.pts[i+1]<0)continue
    const t=(batch.pts[i]-row[0]*.01)*dx+(batch.pts[i+2]-row[1]*.01)*dz
    assert.ok(t>=length-.00001,'asphalt overlaps the setts')
    apron++
  }
  assert.ok(apron>=4)
  for(const mobile of [false,true]) {
    const plaza=montijo(mobile)
    const floor=plaza.getObjectByName('Solería') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>
    const ray=new T.Raycaster()
    ray.ray.direction.set(0,-1,0)
    // Project the whole painted area, both dropped kerbs and both joins.
    for(const t of [3,5.641,5.96,8.95,10.45,11.95,12.41,13.95,26.326,35.14,40.5,length-.001]) {
      for(const q of [-2.7,-2,-1,0,1,2,2.4,2.99]) {
        const [u,v]=at(t,q),x=u-ox,z=v-oz
        const height=sueloMontijo(x,z)
        if(!height && Math.abs(q)>2.56)continue
        ray.ray.origin.set(x,1,z)
        const hit=ray.intersectObject(floor)[0]
        assert.ok(hit && Math.abs(hit.point.y-height)<.00001)
        if(t<6)continue
        const id=floor.geometry.attributes.pavingId.getX(hit.face!.a)
        assert.equal(id,Math.abs(q)<=2.56 ? 6 : 7)
        assert.ok(Math.hypot(hit.uv!.x/.82-t,hit.uv!.y/.82-q)<.00001)
        if(t<=11.95)assert.equal(height,.052)
      }
    }
    const shader={...T.ShaderLib.standard} as T.WebGLProgramParametersWithUniforms
    floor.material.onBeforeCompile(shader,{} as T.WebGLRenderer)
    assert.match(shader.fragmentShader,/trafficPaint\(/)
    assert.doesNotMatch(shader.fragmentShader,/NaN|undefined/)
    assert.equal(floor.material.userData.vegaPaving,true)
    floor.geometry.dispose()
    floor.material.map?.dispose()
    floor.material.dispose()
  }
})

test('All five painted bands, grate and south pavement can be traversed without a step or collision',()=>{
  const ground=new Ground([]),base=foundations(data,ground)
  base.focus(3518.51,-684.65)
  function walk(t:number,q:number,along:number,across:number,n:number){
    const [x,z]=at(t,q)
    const body=bodyAt(x,z,ground.floor(x,z))
    body.vx=3*(dx*along-dz*across)
    body.vz=3*(dz*along+dx*across)
    for(let i=0;i<n;i++) {
      const y=body.y
      ground.advance(body,1/60)
      assert.ok(body.grounded && ground.safe(body))
      assert.ok(Math.abs(body.y-y)<.0012)
    }
    const [u,v]=at(t+.05*along*n,q+.05*across*n)
    assert.ok(Math.hypot(body.x-u,body.z-v)<.0001)
  }
  try {
    for(const q of [-2,-1,0,1,2])walk(42.85,q,-1,0,807)
    for(const t of [9.18,10.45,11.81])walk(t,-2.69,0,1,113)
    walk(8,3.07,1,0,687)
    // Turn towards the lowered kerb, between the bollards and past the
    // planting bed. The route reaches the inner promenade in both directions.
    const plaza=(u:number,v:number)=>{
      const [x,z]=localPoint(u,v)
      return [ox+x,oz+z]
    }
    const route=[at(42.85,0),at(10.45,0),plaza(26.3,.35),plaza(23.198,.38),plaza(17,.12),plaza(8.7,0)]
    for(const points of [route,route.slice().reverse()]){
      const [u,v]=points[0],body=bodyAt(u,v,ground.floor(u,v))
      for(const [x,z] of points.slice(1)){
        const n=Math.ceil(Math.hypot(body.x-x,body.z-z)/.05)
        body.vx=60*(x-body.x)/n
        body.vz=60*(z-body.z)/n
        for(let i=0;i<n;i++){
          const y=body.y
          ground.advance(body,1/60)
          assert.ok(body.grounded && ground.safe(body))
          assert.ok(Math.abs(body.y-y)<.0012)
        }
        assert.ok(Math.hypot(body.x-x,body.z-z)<.0001)
      }
    }
  } finally { base.dispose() }
})
