import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import test from 'node:test'
import {PerspectiveCamera, Scene} from 'three'
import {bodyAt, Ground} from '../src/components/reflejo/ground'
import {vehiclePhysics} from '../src/components/reflejo/vehicles/physics'
import {trafficSpec} from '../src/components/reflejo/vehicles/traffic-physics'
import {kerbLayout, railFixtures, sidewalk, streetPaving} from '../src/components/reflejo/vega/aceras'
import {cabezas, footStone, lawnAt, parkWalk, sharedSpace} from '../src/components/reflejo/vega/adoquines'
import {field, inside, sector, type Shell, type Valley} from '../src/components/reflejo/vega/data'
import {exteriorPaving, exteriorSpans, indoors, parcelsNear, surveyReach} from '../src/components/reflejo/vega/deslinde'
import {furniture} from '../src/components/reflejo/vega/furniture'
import {Batch} from '../src/components/reflejo/vega/geometry'
import {neighbours} from '../src/components/reflejo/vega/neighbours'
import {originalLane} from '../src/components/reflejo/vega/peatonales'
import {walksNear} from '../src/components/reflejo/vega/promenade'
import {alignStreets} from '../src/components/reflejo/vega/replanteo'
import {schedules} from '../src/components/reflejo/vega/rush-routes'
import {foundations} from '../src/components/reflejo/vega/solid'
import {supplement} from '../src/components/reflejo/vega/supplement'

const data:Valley=JSON.parse(readFileSync('public/district/reflejo/vega/valle.json','utf8'))
supplement(data)
alignStreets(data)
const rows=Object.values(data.tiles).flatMap(tile=>tile[1])
const level=streetPaving(data)
const {abs,atan2,cos,sin,ceil,max,hypot}=Math
const town=([x,z]:number[])=>x>200000 && x<485000 && z> -175000 && z<207000

test('Deslinde · el índice local cubre hasta la última esquina de cada nave y vivienda',()=>{
  for(const [id,[shells]] of Object.entries(data.tiles)){
    const i=Math.floor(+id/1000),j=+id%1000-500
    for(const row of shells){
      const xy=row[6]
      for(let k=0;k<xy.length;k+=2)
        assert.ok(max(abs(field(xy[k]*.01)-i),abs(field(xy[k+1]*.01)-j))<=surveyReach)
    }
  }
})

test('Deslinde · la concavidad y el patio conservan exactamente su superficie transitable',()=>{
  const plot:Shell=[400,0,0,1,-1,[6,10],[
    0,0,1200,0,1200,600,900,600,900,900,0,900,
    300,300,300,500,500,500,500,300,
  ],[],[]]
  const sample:Valley={...data,tiles:{[sector(0,0)]:[[plot],[]]}}
  const lots=parcelsNear(sample,-1,-1,13,10,1)
  assert.equal(lots.length,1)
  assert.ok(indoors(lots,2,2))
  assert.ok(!indoors(lots,4,4) && !indoors(lots,10,8))
  assert.ok(!indoors(lots,.006,2) && indoors(lots,.015,2))
  assert.ok(indoors(lots,-.28,2,.32) && !indoors(lots,-.35,2,.32))
  const outside=exteriorPaving([[[-1,-1],[-1,10],[13,10],[13,-1]]],lots)
  let area=0
  for(const p of outside){
    for(let i=0,j=p.length-1;i<p.length;j=i++)
      area+=(p[i][0]*p[j][1]-p[j][0]*p[i][1])*.5
  }
  assert.ok(abs(area-(14*11-12*9+3*3+2*2))<1e-8)
})

test('Deslinde · un saliente entre las dos ruedas corta la banda completa, incluso desde otro sector',()=>{
  const wedge:Shell=[300,0,0,1,-1,[3],[7810,10,7815,26,7823,25],[0,1,2],[]]
  const sample:Valley={...data,tiles:{[sector(2,0)]:[[wedge],[]]}}
  const spans=exteriorSpans(parcelsNear(sample,74,0,83,0,.4),{x:74,z:0,dx:1,dz:0},0,9,-.35,.35,.4)
  assert.equal(spans.length,2)
  assert.ok(abs(spans[0][1]-3.7)<1e-8 && abs(spans[1][0]-4.63)<1e-8)
})

test('Deslinde · la calzada, las aceras y las marcas respetan los edificios de ambos pueblos',()=>{
  let checked=0
  const paving=new Set([1,3,6,8,14,16,18,25,26,27,footStone])
  for(const lane of rows.filter(town)){
    const [x,z,u,v]=lane
    const plots=parcelsNear(data,x*.01,z*.01,u*.01,v*.01,28)
    if(!plots.length)continue
    const b=new Batch()
    sidewalk(b,lane,[],data.places,undefined,data)
    const {pts,ids,uv}=b
    for(let i=0;i<ids.length;i+=3){
      const a=ids[i]*3,c=ids[i+1]*3,d=ids[i+2]*3, y=pts[a+1]
      if(y>.09||y!==pts[c+1]||y!==pts[d+1]||!paving.has(Math.round(uv[a+2])))continue
      const px=(pts[a]+pts[c]+pts[d])/3,pz=(pts[a+2]+pts[c+2]+pts[d+2])/3
      for(const p of plots){
        if(px<=p.left||px>=p.right||pz<=p.top||pz>=p.bottom)continue
        if(inside(p.row,px,pz))assert.fail(`Finca ${p.row[4]} bajo ${data.names[lane[6]]} en ${px}, ${pz}`)
      }
      checked++
    }
  }
  assert.ok(checked>1_000_000)
})

test('Peatonales · acera enrasada, paseo y jardín sin carriles de asfalto sobre la piedra',()=>{
  let park=0,grass=0,stone=0,concrete=0
  for(const row of rows.filter(r=>r!==originalLane(r))){
    const b=new Batch()
    sidewalk(b,row,[],data.places,undefined,data)
    const tags=new Set<number>()
    for(let j=2;j<b.uv.length;j+=3)
      if(b.pts[j-1]>0 && b.pts[j-1]<.09)tags.add(b.uv[j])
    assert.ok(!Array.from(tags).some(k=>Math.round(k)===3||k===25))
    if(tags.has(18))grass++
    if(tags.has(footStone))stone++
    if(tags.has(footStone+.25))concrete++
    if(parkWalk(row)){assert.ok(tags.has(1));park++}
    if(row[8]||tags.has(8))continue
    assert.equal(level((row[0]+row[2])*.005,(row[1]+row[3])*.005),.075)
  }
  assert.equal(park,6)
  assert.equal(grass,1)
  assert.equal(concrete,4)
  assert.ok(stone>15)
  const x=cabezas.x+cabezas.dx*50,z=cabezas.z+cabezas.dz*50
  assert.ok(lawnAt(x,z))
  assert.equal(level(x,z),.075)
})

test('Modesto Cabezas · dos alineaciones con cruces libres, copas y troncos sólidos en el césped',()=>{
  const lanes=rows.filter(parkWalk),b=new Batch(),trees:number[][]=[]
  for(const row of lanes)sidewalk(b,row,trees,data.places,undefined,data)
  const trunks=railFixtures(lanes,data,true).filter(p=>p.surface==='wood')
  const ground=new Ground([]),unload=ground.fixtures(trunks)
  assert.equal(trunks.length,32)
  assert.equal(trees.length,trunks.length)
  const east:number[]=[],west:number[]=[]
  for(const [i,{x,z,breakaway}] of trunks.entries()){
    assert.ok(lawnAt(x,z) && !ground.safe(bodyAt(x,z,.075)))
    assert.equal(breakaway,undefined)
    const [u,v,w,y,h,d]=trees[i]
    assert.ok(hypot(x-u,z-v)<.16 && w>2.7 && h>1.8 && d>2.6 && y-h*.6>1.43)
    const t=(x-cabezas.x)*cabezas.dx+(z-cabezas.z)*cabezas.dz
    const q=(z-cabezas.z)*cabezas.dx-(x-cabezas.x)*cabezas.dz
    assert.ok(t>4 && t<cabezas.length-6 && abs(q)>3.5 && abs(q)<4.7)
    ;(q<0?east:west).push(t)
  }
  for(const stations of [east,west]){
    assert.equal(stations.length,16)
    for(let i=1;i<stations.length;i++)assert.ok(abs(stations[i]-stations[i-1]-6.15)<.36)
  }
  for(const [x,z,u,v] of lanes){
    const dx=(u-x)*.01,dz=(v-z)*.01,len=hypot(dx,dz)
    for(const q of [-1.5,0,1.5])for(let t=0;t<len;t+=.1)
      assert.ok(ground.safe(bodyAt(x*.01+(t*dx-q*dz)/len,z*.01+(t*dz+q*dx)/len,.075)))
  }
  unload()
  for(const {x,z} of trunks)assert.ok(ground.safe(bodyAt(x,z,.075)))
})

test('Pintor Rosales y Luis Braille · la plataforma única mantiene los dos accesos de vehículos',()=>{
  const lanes=rows.filter(sharedSpace)
  assert.equal(lanes.length,7)
  for(const lane of lanes){
    const [x,z,u,v,w,k]=lane
    assert.equal(k,0)
    const len=hypot(u-x,v-z)
    for(const q of [-1,0,1]) {
      const d=q*(w*.005+.1)/len
      assert.equal(level((u+x)*.005-d*(v-z),(v+z)*.005+d*(u-x)),.075)
    }
  }
})

test('Pintor Murillo · se puede ir desde Silos a Rosales por la calzada y las dos aceras',()=>{
  const silos=rows.find(([x,z,u])=>x===268869 && z===96153 && u===268584)!
  const posts=railFixtures([silos],data,true).map(p=>[p.x,p.z,p.breakaway] as const)
  // Only the second bollard moves, from 2685.58,962.39 to the north kerb.
  assert.deepEqual(posts,[[2685.34,964.24,3219872],[2685.75,958.44,3219873]])
  const ground=new Ground([]),walls=foundations(data,ground),props=furniture(new Scene(),ground,data,true)
  try{
    const at={x:2667,z:959}
    walls.focus(at.x,at.z)
    props.focus(at.x,at.z)
    for(const [x,z] of posts){
      assert.equal(level(x,z),.075)
      assert.ok(!ground.safe(bodyAt(x,z,.075)))
    }
    assert.ok(ground.safe(bodyAt(2685.58,962.39,.02)))
    const car=vehiclePhysics(ground,trafficSpec({x:0,z:0,y:0,speed:0,id:5,yaw:0,steer:0,lights:0},5))
    for(const [start,end] of [[268869,265064],[265064,264677]]){
      const lane=rows.find(([x,,u])=>x===start && u===end)!
      const {s,zebra}=kerbLayout(lane,data)!
      if(start===268869)assert.ok(zebra>5 && zebra<6)
      for(let t=0;t<s.length;t+=.05){
        for(const q of [-1.13,0,1.13]){
          const x=s.x+t*s.dx-q*s.dz,z=s.z+t*s.dz+q*s.dx
          assert.equal(level(x,z),.02)
          assert.ok(car.free(x,z,atan2(s.dx,s.dz)+(q<0?Math.PI:0),.02))
        }
      }
    }
    const paths=walksNear(data,ground,at,30).filter(p=>p.key.startsWith('268869/96153/265064/'))
    assert.equal(paths.length,2)
    for(const p of paths){
      assert.ok(p.length>20)
      for(let t=0;t<p.length;t+=.05){
        const x=p.x+p.dx*t,z=p.z+p.dz*t,y=ground.surfaceHeight(x,z,0)
        assert.ok(y>=.074 && ground.safe(bodyAt(x,z,y)))
      }
    }
  }finally{
    props.dispose()
    walls.dispose()
  }
})

test('San Antonio · el paso de cebra se orienta hacia el dintel y baja ambos bordillos',()=>{
  const row=rows.find(([x,z])=>x===372809 && z===-59997)!
  const {s,zebra}=kerbLayout(row,data)!
  assert.ok(zebra>0)
  const t=zebra+1.21
  const at=(q:number)=>level(s.x+t*s.dx-q*s.dz,s.z+t*s.dz+q*s.dx)
  assert.ok(abs((3726.75-s.x)*s.dx+(-594.95-s.z)*s.dz-t)<1e-6)
  for(const side of [-1,1]){
    assert.equal(at(side*2.68),.02)
    assert.ok(at(side*2.95)>.04 && at(side*2.95)<.062)
    assert.equal(at(side*3.23),.075)
  }
})

test('Paseantes · sin muros cargados se respetan fachadas, portales y los dos bordes del jardín',()=>{
  const ground=new Ground([]),paths=new Set<string>()
  for(const [id,[,lanes]] of Object.entries(data.tiles)){
    if(!lanes.some(r=>town(r)&&r[5]!==3))continue
    const x=Math.floor(+id/1000)*80+40,z=(+id%1000-500)*80+40
    for(const p of walksNear(data,ground,{x,z},42)){
      if(paths.has(p.key)||!/^\d/.test(p.key))continue
      paths.add(p.key)
      const near=parcelsNear(data,p.x,p.z,p.x+p.dx*p.length,p.z+p.dz*p.length,.7)
      for(const q of [-.35,0,.35])for(let t=-.35;t<=p.length+.35;t+=.16){
        const u=p.x+t*p.dx-q*p.dz,v=p.z+t*p.dz+q*p.dx
        if(indoors(near,u,v)||lawnAt(u,v))assert.fail(`${p.key} en ${u}, ${v}`)
      }
    }
  }
  assert.ok(paths.size>1400)
})

test('Teide y Castelar · los paseantes pisan las losas bajas en la llegada a la plaza',()=>{
  const ground=new Ground([]),walls=foundations(data,ground)
  try{
    const at={x:3449,z:-761}
    walls.focus(at.x,at.z)
    const paths=walksNear(data,ground,at,57)
    for(const key of ['344164/-75896/342297/-73926/','345873/-73908/345704/-75059/'])
      assert.equal(paths.find(p=>p.key.startsWith(key))?.y,.029)
  }finally{walls.dispose()}
})

test('Los bancos, papeleras y postes se anticipan al reservar un paseo fuera del radio de colisión',()=>{
  const ground=new Ground([]),walls=foundations(data,ground),props=furniture(new Scene(),ground,data,true)
  try{
    const sites:[number,number,string][]=[
      [2954.6872,-1053.0084,'298576/-103994/295001/-105989/-1'],
      [3173.7614,-187.5522,'320010/-17867/316313/-19698/-1'],
      [4007.45,-978.61,'402408/-95125/400868/-98489/-1'],
    ]
    for(const [x,z,key] of sites){
      function route(distance:number){
        const view={x:x+distance,z}
        walls.focus(view.x,z)
        props.focus(view.x,z)
        const p=walksNear(data,ground,view,86).find(p=>p.key===key)!
        assert.ok(p)
        return p
      }
      const before=route(72)
      assert.ok(ground.safe(bodyAt(x,z,.075)))
      const after=route(0)
      assert.ok(!ground.safe(bodyAt(x,z,.075)))
      for(const field of ['x','z','length','phase','speed','pause'] as const)
        assert.ok(abs(before[field]-after[field])<1e-8)
      for(let t=0;t<=before.length;t+=.09)
        assert.ok(ground.safe(bodyAt(before.x+t*before.dx,before.z+t*before.dz,before.y)))
    }
  }finally{props.dispose();walls.dispose()}
})

test('Los vecinos pasan junto a las jardineras de Montijo y el muro de la iglesia de Puebla sin pararse',()=>{
  const scene=new Scene(),ground=new Ground([]),walls=foundations(data,ground)
  const props=furniture(scene,ground,data,true),crowd=neighbours(scene,ground,true)
  const camera=new PerspectiveCamera(73,1.8,.05,1100)
  try{
    for(const [x,z,id,start,end] of [[3469.19,-675.32,10,49,54],[3469.19,-675.32,12,68,76],[2722.25,876.75,25,19,24]]){
      walls.focus(x,z)
      props.focus(x,z)
      camera.position.set(x,1.63,z)
      let prev:{x:number,z:number}|undefined
      for(let time=start;time<=end;time+=.08){
        crowd.update(time*1000,camera)
        const person=crowd.people.find(p=>p.id===id)
        assert.ok(person && ground.safe(person.body))
        if(prev){
          const d=hypot(person.body.x-prev.x,person.body.z-prev.z)
          assert.ok(d>.05 && d<.16)
        }
        prev={x:person.body.x,z:person.body.z}
      }
    }
  }finally{crowd.dispose();props.dispose();walls.dispose()}
})

test('Tráfico · las carrocerías despejan las fachadas en cada curva y el desvío de Santa Eulalia',()=>{
  const trips=Array.from(new Set(Array.from(schedules(data).values()).flat()))
  const tracks=new Set(trips.map(trip=>trip.track))
  const turn=trips.find(t=>t.id===484)!
  assert.ok(!turn.bus && turn.track.length>200)
  const streets=rows.filter(([x,z])=>x>430000&&x<450000&&z< -25000&&z> -40000)
  let checks=0
  for(const track of tracks){
    const w=track.bus?1.23:.90,d=track.bus?4.91:2.11
    for(let i=1;i<track.line.length;i++){
      const a=track.line[i-1],b=track.line[i]
      const plots=parcelsNear(data,a.x,a.z,b.x,b.z,d+1)
      if(!plots.length && track!==turn.track)continue
      const yaw=atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))
      const n=max(1,ceil((b.arc-a.arc)/.12))
      for(let j=0;j<n;j++){
        const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t,angle=a.yaw+yaw*t
        const dx=sin(angle),dz=cos(angle)
        const spans=exteriorSpans(plots,{x,z,dx,dz},-d-.09,d+.09,-w-.09,w+.09)
        if(spans.length!==1||spans[0][0]!==-d-.09||spans[0][1]!==d+.09)
          assert.fail(`Carrocería junto a una fachada en ${x}, ${z}`)
        if(track===turn.track)for(const side of [-w,w])for(const end of [-d,d]){
          const u=x+side*dz+end*dx,v=z-side*dx+end*dz
          assert.ok(streets.some(([a,b,c,e,width,kind])=>{
            if(kind>1)return false
            const l=hypot(c-a,e-b),rx=u-a*.01,rz=v-b*.01
            const along=(rx*(c-a)+rz*(e-b))/l
            return along> -1.65 && along<l*.01+1.65 && abs(rx*(e-b)-rz*(c-a))/l<width*.005
          }))
        }
        checks++
      }
    }
  }
  assert.ok(checks>500000)
})
