import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {BufferGeometry, DoubleSide, Float32BufferAttribute, Mesh, MeshBasicMaterial, Raycaster, Scene, Vector3} from 'three'
import {bodyAt, Ground} from '../src/components/reflejo/ground'
import {roadInk} from '../src/components/reflejo/road-wear'
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics'
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics'
import {kerbLayout, railFixtures, sidewalk, streetPaving, type Street} from '../src/components/reflejo/vega/aceras'
import {entry, portals, thresholdOffset} from '../src/components/reflejo/vega/access'
import {garageSurface} from '../src/components/reflejo/vega/adoquines'
import {addresses, survey, type Valley} from '../src/components/reflejo/vega/data'
import {indoors, parcelsNear} from '../src/components/reflejo/vega/deslinde'
import {lots} from '../src/components/reflejo/vega/fracture'
import {furniture} from '../src/components/reflejo/vega/furniture'
import {Batch, fabric} from '../src/components/reflejo/vega/geometry'
import {ironwork} from '../src/components/reflejo/vega/ironwork'
import {guideTo} from '../src/components/reflejo/vega/map-route'
import {masking} from '../src/components/reflejo/vega/masking'
import {approach, crossingWidth, skew} from '../src/components/reflejo/vega/pasos'
import {alignStreets} from '../src/components/reflejo/vega/replanteo'
import {schedules} from '../src/components/reflejo/vega/rush-routes'
import {postHeight, signPosts} from '../src/components/reflejo/vega/senales-acceso'
import {foundations} from '../src/components/reflejo/vega/solid'
import {supplement} from '../src/components/reflejo/vega/supplement'

const read=(file:string)=>JSON.parse(readFileSync('public/district/reflejo/vega/'+file+'.json','utf8'))
const data:Valley=read('valle')
survey(data,read('alturas-v1'))
supplement(data)
alignStreets(data)
portals(data)
const lanes=Object.values(data.tiles).flatMap(t=>t[1]),level=streetPaving(data)
const crossings=lanes.filter(row=>approach(row)?.bars)
const at=(s:Street,t:number,q:number)=>[s.x+t*s.dx-q*s.dz,s.z+t*s.dz+q*s.dx]
const material=new MeshBasicMaterial({side:DoubleSide})
function mesh(b:Batch){
  const g=new BufferGeometry()
  g.setAttribute('position',new Float32BufferAttribute(b.pts,3))
  g.setIndex(b.ids)
  return new Mesh(g,material)
}

function town(){
  const ground=new Ground([]),walls=foundations(data,ground,masking()),props=furniture(new Scene(),ground,data,true)
  function focus(x:number,z:number){
    walls.focus(x,z)
    props.focus(x,z)
  }
  function walk(points:number[][]){
    const [a,b]=points[0]
    focus(a,b)
    const person=bodyAt(a,b,ground.surfaceHeight(a,b,0))
    for(let i=1;i<points.length;i++){
      const [x,z]=points[i-1],[u,v]=points[i],n=Math.ceil(Math.hypot(u-x,v-z)/.08)
      for(let j=0;j<n;j++){
        focus(person.x,person.z)
        person.vx=(u-x)*60/n
        person.vz=(v-z)*60/n
        ground.advance(person,1/60)
        assert.ok(person.grounded && ground.safe(person),person.x+', '+person.z)
      }
      assert.ok(Math.hypot(person.x-u,person.z-v)<.001,u+', '+v)
    }
  }
  return {ground,focus,walk,dispose(){props.dispose(); walls.dispose()}}
}

test('Pasos señalizados · se cruzan los 15 pasos en ambos sentidos, entre cierres, postes y fachadas',()=>{
  assert.equal(crossings.length,15)
  const {walk,dispose}=town()
  try{
    for(const lane of crossings){
      const {s,zebra}=kerbLayout(lane,data)!
      assert.ok(zebra>=0 && zebra+crossingWidth(s)<=s.length)
      for(const d of [-1,0,1]){
        const from=zebra+crossingWidth(s)*.5+d,to=from+skew(s,1)
        const p=[at(s,from,-s.r-.58),at(s,from,-s.r),at(s,to,s.r),at(s,to,s.r+.58)]
        walk(p)
        walk(p.reverse())
      }
    }
    // Both sides of the original path remain accessible at the new sign.
    const path=[[3647.46,-427.93],[3612.62,-419.57]]
    for(const d of [-.5,0,.5]){
      const p=path.map(([x,z])=>[x-.233*d,z-.972*d])
      walk(p)
      walk(p.reverse())
    }
  }finally{dispose()}
})

test('Pasos señalizados · las treinta rampas coinciden con el suelo aun cargando las aceras de al lado',()=>{
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.14)
  let probes=0,blue=0
  for(const row of crossings){
    const {s,nearRoads,zebra}=kerbLayout(row,data)!
    const b=new Batch()
    sidewalk(b,row,[],data.places,undefined,data)
    const site=approach(row)!
    // Count the white bars and the inlaid blue paint in Silos and Nueva.
    let vertices=0
    for(let j=2;j<b.uv.length;j+=3)if(b.uv[j]===roadInk && b.pts[j-1]===.033)vertices++
    assert.ok(vertices>=4*site.bars!)
    if(site.blue){
      let tinted=0
      for(let j=2;j<b.uv.length;j+=3)if(b.uv[j]===roadInk && b.tint[j]>b.tint[j-2]+.1)tinted++
      assert.equal(tinted,4*(site.bars!-1))
      blue++
    }
    for(const o of nearRoads)sidewalk(b,o.row,[],data.places,undefined,data)
    const body=mesh(b)
    for(const side of [-1,1])for(const offset of [.025,.102,.193])for(const d of [-1,0,1]){
      const t=zebra+crossingWidth(s)*.5+skew(s,side)+d
      const [x,z]=at(s,t,side*(s.r+offset)),y=.031+.045*offset/.21
      ray.ray.origin.set(x,.14,z)
      const hit=ray.intersectObject(body)[0]
      assert.ok(hit && Math.abs(hit.point.y-y)<.001 && Math.abs(level(x,z)-y)<.001,x+', '+z)
      probes++
    }
    body.geometry.dispose()
  }
  assert.equal(probes,270)
  assert.equal(blue,2)
})

test('Señales · 13 postes apoyados fuera de las casas, visibles y sólidos, sin nuevas claves de daño',()=>{
  const {ground,focus,dispose}=town()
  let count=0
  try{
    for(const lane of lanes){
      const signs=signPosts(lane)
      if(!signs)continue
      const parts=railFixtures([lane],data,true)
      const b=new Batch()
      sidewalk(b,lane,[],data.places,undefined,data)
      const body=mesh(b)
      for(const [x,z,u,v,mark] of signs){
        const d=Math.hypot(u,v),nx=u/d,nz=v/d
        const h=mark==='crossingTurn'?1.77:postHeight(mark)-.17
        const ray=new Raycaster(new Vector3(x+nx,h,z+nz),new Vector3(-nx,0,-nz))
        const hit=ray.intersectObject(body)[0]
        assert.ok(hit && hit.distance>.88 && hit.distance<.94 && hit.face!.normal.dot(ray.ray.direction)<-.95)
        assert.ok(!indoors(parcelsNear(data,x,z,x,z,1),x,z,.45))
        assert.equal(level(x,z),.075)
        const pole=parts.filter(p=>p.x===x && p.z===z)
        assert.equal(pole.length,1)
        assert.equal(pole[0].breakaway,undefined)
        focus(x,z)
        assert.ok(!ground.safe(bodyAt(x,z,.075)))
        count++
      }
      body.geometry.dispose()
    }
  }finally{dispose()}
  assert.equal(count,13)
})

test('Gabriel y Galán · dos cruces distintos en la guía y paso libre desde Iglesia a Emigrante',()=>{
  const road=[[2912.33,820.54],[2912.86,811.49],[2912.91,803.72],[2921.46,804.31],[2920.64,786.45]]
  const route=guideTo({x:2920.64,z:786.45},data.network)({x:2912.33,z:820.54})
  assert.equal(route.direct,false)
  assert.ok(route.distance>43 && route.distance<44)
  assert.ok(route.line.some(p=>p.x===2912.9 && p.z===803.7))
  assert.ok(route.line.some(p=>p.x===2921.5 && p.z===804.3))
  const {walk,dispose}=town()
  try{
    walk(road)
    walk(road.reverse())
  }finally{dispose()}
  const changed=railFixtures(lanes,data,true).filter(p=>
    p.breakaway===3220064 || p.breakaway===3220066 || p.breakaway===3256545)
  assert.deepEqual(changed.map(p=>p.breakaway).sort(),[3220064,3220066,3256545])
})

test('Antonio Rodas · la boca norte deja pasar al turismo junto a la esquina de la finca 9606',()=>{
  const {ground,focus,dispose}=town()
  const car=vehiclePhysics(ground,trafficSpec({x:0,z:0,y:0,speed:0,id:5,yaw:0,steer:0,lights:0},5))
  const row=lanes.find(r=>r[0]===363750&&r[2]===364746)!
  const {s}=kerbLayout(row,data)!
  assert.equal(data.network.filter(([,,,pts])=>pts.some((v,i)=>i%2===0&&v===36375&&pts[i+1]===-4679)).length,2)
  try{
    for(let t=0;t<s.length;t+=.1){
      const [x,z]=at(s,t,0)
      focus(x,z)
      assert.ok(car.free(x,z,Math.atan2(s.dx,s.dz),ground.surfaceHeight(x,z,0)))
      for(const q of [-.88,0,.88]){
        const [u,v]=at(s,t,q)
        assert.ok(level(u,v)>0 && ground.safe(bodyAt(u,v,level(u,v))))
      }
    }
  }finally{dispose()}
})

test('Señales · salida de los portales, llegadas y giros de tráfico sin obstáculos',()=>{
  const posts=lanes.flatMap(row=>signPosts(row)??[])
  const parts=railFixtures(lanes,data,true).filter(p=>posts.some(([x,z])=>p.x===x && p.z===z))
  const ground=new Ground([])
  ground.fixtures(parts)
  const near=(x:number,z:number,r:number)=>posts.some(([u,v])=>Math.hypot(u-x,v-z)<r)
  for(const a of addresses(data))assert.ok(ground.safe(bodyAt(a.x,a.z,.075)))
  for(const f of lots(data).rows){
    if(!f)continue
    const door=entry(f)
    if(!door||!near(door.x,door.z,8))continue
    const c=Math.cos(door.yaw),v=Math.sin(door.yaw)
    for(const side of [-1,0,1]){
      const along=thresholdOffset(f[4])+side*(door.half-.32)
      for(let d=.32;d<4.6;d+=.22){
        const x=door.x+along*c+d*v,z=door.z-along*v+d*c
        assert.ok(ground.safe(bodyAt(x,z,.075)),String(f[4]))
      }
    }
  }
  let samples=0
  const tracks=new Set([...schedules(data).values()].flatMap(trips=>trips.map(t=>t.track)))
  for(const {line,bus}of tracks)for(let i=1;i<line.length;i++){
    const a=line[i-1],b=line[i]
    if(!near(a.x,a.z,9)&&!near(b.x,b.z,9))continue
    const n=Math.max(Math.ceil((b.arc-a.arc)/.16),1)
    const rot=Math.atan2(Math.sin(b.yaw-a.yaw),Math.cos(b.yaw-a.yaw))
    for(let j=0;j<=n;j++){
      const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,yaw=a.yaw+rot*t
      const s=Math.sin(yaw),c=Math.cos(yaw),w=bus?1.23:.9,d=bus?4.91:2.11
      samples++
      for(const [u,v]of posts){
        const dx=u-x,dz=v-z
        assert.ok(Math.abs(dx*c-dz*s)>w+.14||Math.abs(dx*s+dz*c)>d+.14,x+', '+z)
      }
    }
  }
  assert.ok(samples>1000)
})

test('Plataforma única · acceso peatonal y de garajes en Alcazaba, San Isidoro y Miguel de Unamuno',()=>{
  const {ground,walk,focus,dispose}=town()
  const car=vehiclePhysics(ground,trafficSpec({x:0,z:0,y:0,speed:0,id:5,yaw:0,steer:0,lights:0},5))
  const names=new Map<string,number>()
  const ray=new Raycaster(new Vector3(),new Vector3(0,-1,0),0,.14)
  let drains=0
  try{
    for(const lane of lanes){
      const frame=garageSurface(lane)
      if(!frame)continue
      const {s,zebra,nearRoads}=kerbLayout(lane,data)!
      const name=data.names[s.i]
      names.set(name,(names.get(name)??0)+1)
      assert.equal(zebra,-1)
      assert.equal(s.k,0)
      const path=[at(s,0,0),at(s,s.length,0)]
      walk(path)
      walk(path.reverse())
      const b=new Batch()
      sidewalk(b,lane,[],data.places,undefined,data)
      // All slab owners share the same world-space stone pass at seams.
      assert.ok(b.uv.some((v,i)=>i%3===2 && v===1 && b.pts[i-1]===.075))
      assert.ok(!b.uv.some((v,i)=>i%3===2 && Math.round(v)===3))
      const first=b.pts.length
      ironwork(b,lane)
      if(first<b.pts.length){
        drains++
        for(let i=first+1;i<b.pts.length;i+=3)assert.ok(b.pts[i]>.075 && b.pts[i]<.083)
      }
      for(const o of nearRoads)sidewalk(b,o.row,[],data.places,undefined,data)
      const body=mesh(b)
      for(let t=0;t<s.length;t+=.15){
        const [u,v]=at(s,t,0)
        focus(u,v)
        assert.ok(car.free(u,v,Math.atan2(s.dx,s.dz),ground.surfaceHeight(u,v,0)),name)
        if(t<4.2||t>s.length-3)continue
        for(const q of [-.65,0,.65]){
          const [x,z]=at(s,t,q)
          assert.equal(level(x,z),.075)
          ray.ray.origin.set(x,.14,z)
          const hit=ray.intersectObject(body)[0]
          assert.ok(hit && Math.abs(hit.point.y-.075)<.008,x+', '+z)
        }
      }
      body.geometry.dispose()
    }
    assert.deepEqual(Object.fromEntries(names),{'Calle Alcazaba':4,'Calle San Isidoro':1,'Calle Miguel de Unamuno':3})
    assert.equal(drains,3)
  }finally{dispose()}
})

test('Señales de pared · se ven desde la calzada, incluso en la esquina sin ventanas de Cruz',()=>{
  const {rows}=lots(data)
  for(const [id,x,z,u,v,h] of [
    [17404,2917.64,802.99,2909.543,810.826,2.44],
    [17498,2920.92,802.1,2917.873,795.106,2.44],
    [17498,2920.92,802.1,2917.873,795.106,3.12],
    [18327,3083.30,944.53,3085.64,941.66,2.44],
    [17540,2885.71,769.3,2891.596,795.91,2.44],
    [11084,3616.19,-807.36,3610.56,-833.17,2.44],
  ]){
    const {body}=fabric([[rows[id]],[]],material,data.places)
    const from=new Vector3(x,1.65,z),centre=new Vector3(u,h,v)
    const ray=new Raycaster(from,centre.clone().sub(from).normalize())
    const hit=ray.intersectObject(body)[0]
    assert.ok(hit && hit.point.distanceTo(centre)<.03 && hit.face!.normal.dot(ray.ray.direction)<-.1,String(id))
    body.geometry.dispose()
  }
})
