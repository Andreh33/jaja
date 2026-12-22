import test from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { Ground, bodyAt } from '../src/components/reflejo/ground'
import { entry, portals, thresholdOffset } from '../src/components/reflejo/vega/access'
import { kerbLayout, railFixtures, sidewalk, streetPaving } from '../src/components/reflejo/vega/aceras'
import { closureSolid, closures, paintClosure } from '../src/components/reflejo/vega/cierres'
import { bollards, colonSolids } from '../src/components/reflejo/vega/colon-plano'
import layout from '../src/components/reflejo/vega/cierres.json'
import { addresses, field, getValley, outerLanes, sector, survey, type Valley } from '../src/components/reflejo/vega/data'
import { Batch } from '../src/components/reflejo/vega/geometry'
import { schedules } from '../src/components/reflejo/vega/rush-routes'
import { supplement } from '../src/components/reflejo/vega/supplement'
import { driveway, omitirReja } from '../src/components/reflejo/vega/umbrales'

const read=(file:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'))
const data:Valley=read('valle')
survey(data,read('alturas-v1'))
outerLanes(data,read('vias-v1'))
supplement(data)
portals(data)
const tiles=Object.values(data.tiles)
const lanes=tiles.flatMap(t=>t[1])
const streets=lanes.filter(l=>closures(l).length)
const pieces=streets.flatMap(closures)
const ground=new Ground([])
ground.fixtures(pieces.map(closureSolid))
const level=streetPaving(data)
const {min,max,cos,sin,abs,hypot}=Math

test('Cierres · cada pieza tiene un único dueño, apoyo continuo y separación de todos los viales',()=>{
  assert.equal(streets.length,layout.lanes.length)
  assert.equal(pieces.length,layout.lanes.reduce((sum,row)=>sum+(row.length-4)/5,0))
  assert.ok(new Set(streets.map(r=>r[6])).size>300)
  for(const town of [0,1]){
    const rows=streets.filter(r=>r[7]===town).flatMap(closures)
    for(const kind of ['bollard','yard','garden','rail','wall','loading'])
      assert.ok(rows.some(p=>p.kind===kind))
    assert.ok(rows.filter(r=>!r.length).length >= (town ? 600 : 1450))
    assert.ok(rows.filter(r=>r.kind==='wall').length >= (town ? 160 : 330))
    assert.ok(rows.reduce((sum,r)=>sum+r.length,0)>(town ? 5500 : 13500))
  }
  const sheds=streets.filter(r=>data.names[r[6]]==='Calle Zona Indust -1').flatMap(closures)
  assert.ok(sheds.filter(r=>r.kind==='loading').length>=12)
  let checks=0
  for(const r of pieces){
    const n=max(1,Math.ceil(r.length/.12))
    for(let i=0;i<=n;i++){
      const t=r.length*i/n, x=r.x+r.dx*t,z=r.z+r.dz*t
      assert.ok(level(x,z)>=.073 && !omitirReja(x,z),'fuera de acera en '+x+', '+z)
      assert.ok(hypot(x-3274,z+394)>44)
      for(let u=field(x)-1;u<=field(x)+1;u++)for(let v=field(z)-1;v<=field(z)+1;v++)
        for(const [a,b,c,d,w] of data.tiles[sector(u,v)]?.[1]??[]){
          const dx=c-a,dz=d-b,px=x*100-a,pz=z*100-b
          const f=min(1,max(0,(px*dx+pz*dz)/(dx*dx+dz*dz||1)))
          assert.ok(hypot(px-f*dx,pz-f*dz)>w*.5+28,'en calzada en '+x+', '+z)
        }
      checks++
    }
  }
  assert.ok(checks>100000)
})

test('Cierres · los portales, llegadas, pasos, rebajes y vados siguen transitables',()=>{
  const free=(x:number,z:number)=>assert.ok(ground.safe(bodyAt(x,z,.075)),'acceso cortado en '+x+', '+z)
  for(const p of addresses(data))free(p.x,p.z)
  for(const [shells] of tiles)for(const row of shells){
    const door=entry(row)
    if(!door)continue
    const c=cos(door.yaw), s=sin(door.yaw)
    for(const side of [-1,0,1]){
      const along=thresholdOffset(row[4])+side*(door.half-.32)
      for(let d=.32;d<4.6;d+=.22)free(door.x+along*c+d*s,door.z-along*s+d*c)
    }
  }
  let crossings=0
  for(const lane of lanes){
    if(lane[5]>1)continue
    const p=kerbLayout(lane,data)
    if(!p)continue
    const {s,zebra}=p
    const check=(t:number,q:number)=>free(s.x+t*s.dx-q*s.dz,s.z+t*s.dz+q*s.dx)
    if(zebra>=0){
      crossings++
      for(let t=zebra;t<=zebra+2.42;t+=.3)for(let q=-s.r-2.6;q<s.r+2.6;q+=.16)check(t,q)
    }
    for(const side of [-1,1]){
      const slot=driveway(lane,side)
      if(!slot)continue
      for(let t=slot[0];t<=slot[1];t+=.16)for(let q=s.r;q<s.r+5;q+=.16)check(t,side*q)
    }
  }
  assert.ok(crossings>1500)
})

test('Cierres · la caja completa de cada coche y autobús pasa sin tocar los postes en los giros',()=>{
  const lower=bollards.filter(p=>p.z> -150)
  assert.ok(lower.length>=20)
  const remove=ground.fixtures(colonSolids().filter(p=>lower.some(q=>p.x===q.x&&p.z===q.z)))
  const tracks=new Set([...schedules(data).values()].flatMap(trips=>trips.map(t=>t.track)))
  let checked=0
  for(const {line,bus}of tracks)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i],n=Math.ceil((b.arc-a.arc)/.24)
    const rot=Math.atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))
    for(let j=0;j<n;j++){
      const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,yaw=a.yaw+rot*t
      const s=sin(yaw),c=cos(yaw),w=bus?1.23:.9,d=bus?4.91:2.11
      checked++
      for(const {part:p} of ground.local(x,z,d+.4)){
        const dx=p.x-x,dz=p.z-z,ps=sin(p.ry??0),pc=cos(p.ry??0)
        const dot=abs(ps*s+pc*c),cross=abs(s*pc-c*ps)
        if(abs(dx*c-dz*s)>w+p.w*.5*dot+p.d*.5*cross+.08||abs(dx*s+dz*c)>d+p.w*.5*cross+p.d*.5*dot+.08)continue
        assert.ok(abs(dx*pc-dz*ps)>p.w*.5+w*dot+d*cross+.08||abs(dx*ps+dz*pc)>p.d*.5+w*cross+d*dot+.08,
          'obstáculo al girar en '+x+', '+z)
      }
    }
  }
  assert.ok(checked>350000)
  remove()
})

test('Cierres · modelos y colisiones comparten posición, altura y ciclo de carga',async t=>{
  const seen=new Set<string>()
  const local=new Ground([])
  t.mock.method(globalThis,'fetch',async()=>new Response(JSON.stringify(data)))
  await getValley()
  for(const [,rows] of tiles){
    const b=new Batch()
    for(const row of rows)for(const r of closures(row)){
      const p=closureSolid(r)
      const first=b.pts.length
      paintClosure(b,r)
      assert.ok(b.pts.length>first)
      for(let i=first;i<b.pts.length;i+=3){
        const x=b.pts[i]-p.x,z=b.pts[i+2]-p.z
        assert.ok(abs(x*r.dx+z*r.dz)<=p.w/2+.065)
        assert.ok(abs(z*r.dx-x*r.dz)<=p.d/2+.065)
        assert.ok(b.pts[i+1]<=p.h+.065)
      }
      if(seen.has(r.kind))continue
      seen.add(r.kind)
      const surface=new Batch()
      sidewalk(surface,row,[],data.places)
      const mesh=new Batch()
      for(const q of closures(row))paintClosure(mesh,q)
      assert.deepEqual(surface.pts.slice(-mesh.pts.length),mesh.pts)
      const release=local.fixtures(railFixtures([row],data))
      assert.ok(!local.safe(bodyAt(p.x,p.z,.075)))
      release()
      assert.ok(local.safe(bodyAt(p.x,p.z,.075)))
    }
    assert.ok(b.ids.length<3*8000)
    assert.ok(b.ids.every(i=>i>=0 && i*3<b.pts.length))
  }
  assert.equal(seen.size,6)
})
