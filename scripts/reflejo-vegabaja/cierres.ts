// Run from the repository root with
// node --require ./tests/register-assets.cjs --import tsx scripts/reflejo-vegabaja/cierres.ts
// Only the approved spans enter the browser bundle. Rebuild when a street,
// shutter, access, crosswalk or street furniture layout changes.
import { readFileSync, writeFileSync } from 'node:fs'
import { Matrix4, Mesh, type InstancedMesh } from 'three'
import { Ground } from '../../src/components/reflejo/ground'
import { entry, portals, thresholdOffset } from '../../src/components/reflejo/vega/access'
import { kerbLayout, roadside, streetPaving, type Street } from '../../src/components/reflejo/vega/aceras'
import { nearPlot, plantBoulevard } from '../../src/components/reflejo/vega/bulevar'
import { addresses, edge, outerLanes, survey, type Shell, type Valley } from '../../src/components/reflejo/vega/data'
import { edition } from '../../src/components/reflejo/vega/edition'
import { facades } from '../../src/components/reflejo/vega/facades'
import { furniturePlan } from '../../src/components/reflejo/vega/furniture'
import { Batch, frontage } from '../../src/components/reflejo/vega/geometry'
import { schedules } from '../../src/components/reflejo/vega/rush-routes'
import { foundations } from '../../src/components/reflejo/vega/solid'
import { supplement } from '../../src/components/reflejo/vega/supplement'
import { driveway, omitirReja } from '../../src/components/reflejo/vega/umbrales'

const read = (file: string) => JSON.parse(readFileSync('public/district/reflejo/vega/' + file + '.json', 'utf8'))
const data: Valley = read('valle')
survey(data, read('alturas-v1'))
outerLanes(data, read('vias-v1'))
supplement(data)
portals(data)
const ground = new Ground([])
const town = foundations(data, ground)
const level = streetPaving(data)
const { min, max, abs, sin, cos, hypot, round, ceil, floor } = Math
const blocks = Object.values(data.tiles)
// A large plot at the edge of town can have its first vertex outside the
// working rectangle and its actual entrance well inside the last street.
const overlaps=(l:number,r:number,t:number,b:number) =>
  r>155000 && l<565000 && b> -211000 && t<203000
const buildings = blocks.flatMap(t => t[0]).filter(row => {
  const p=row[6]
  let l=Infinity,r=-Infinity,t=Infinity,b=-Infinity
  for(let i=0;i<p.length;i+=2){
    l=min(l,p[i]);r=max(r,p[i]);t=min(t,p[i+1]);b=max(b,p[i+1])
  }
  return overlaps(l,r,t,b)
})
const roads = blocks.flatMap(t => t[1]).filter(([x,z,u,v])=>overlaps(min(x,u),max(x,u),min(z,v),max(z,v)))

// All barriers are tested in the local frame of the obstacle, even if it
// belongs to a different sector. Test the entire route swept by turning buses.
type Check = (x: number, z: number, margin: number) => boolean
const bucket = (p: number) => floor(p/10)
const cells = new Map<number, Check[]>()
function reserve(x: number, z: number, w: number, d: number, hit: Check) {
  for (let i=bucket(x-w-2); i<=bucket(x+w+2); i++)
    for (let j=bucket(z-d-2); j<=bucket(z+d+2); j++) {
      const key=i*8192+j
      const group=cells.get(key)
      if (group) group.push(hit)
      else cells.set(key,[hit])
    }
}
function box(x: number, z: number, dx: number, dz: number, a: number, b: number) {
  reserve(x,z,abs(dx)*a+abs(dz)*b,abs(dz)*a+abs(dx)*b,
    (u,v,r) => abs((u-x)*dx+(v-z)*dz)<a+r && abs((v-z)*dx-(u-x)*dz)<b+r)
}
function keep(x: number,z: number,r: number) {
  reserve(x,z,r,r,(u,v,p)=>(u-x)**2+(v-z)**2 < (r+p)**2)
}
for (const p of addresses(data)) keep(p.x,p.z,p.id.startsWith('vega-calle-') ? 2.45 : 5)
for (const [,,,,,,p] of data.places) if (p) keep(p.x,p.z,p.span*.5+3)
for (const p of furniturePlan(data))
  keep(p.x,p.z,p.kind==='bench' || p.kind==='wall' ? 1.25 : p.kind==='bollard' ? 1.44 : .91)
const circuits = new Set([...schedules(data).values()].flatMap(trips=>trips.map(t=>t.track)))
for (const {line,bus} of circuits) for (let i=1;i<line.length;i++) {
  const a=line[i-1], b=line[i], steps=ceil((b.arc-a.arc)/.55)
  const turn=Math.atan2(sin(b.yaw-a.yaw),cos(b.yaw-a.yaw))
  for(let n=0;n<steps;n++){
    const t=n/steps, yaw=a.yaw+turn*t
    box(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,cos(yaw),-sin(yaw),bus?1.39:1.04,bus?5.25:2.43)
  }
}
for (const row of buildings) {
  const p = row[6]
  let l=Infinity,r=-Infinity,b=-Infinity,t=Infinity
  for(let j=0;j<p.length;j+=2){
    l=min(l,p[j]); r=max(r,p[j]); t=min(t,p[j+1]); b=max(b,p[j+1])
  }
  reserve((l+r)*.005,(t+b)*.005,(r-l)*.005,(b-t)*.005,(x,z,d)=>nearPlot(row,x*100,z*100,d*100))
  const door=entry(row)
  if (door) {
    const s=sin(door.yaw), c=cos(door.yaw), shift=thresholdOffset(row[4])
    const depth=row[1]===1 ? 9 : 3.6
    box(door.x+shift*c+depth*s,door.z-shift*s+depth*c,c,-s,row[1]===1 ? 3.6 : door.half+.53,depth+.2)
  }
}
// Use actual panels, including garage shutters that aren't centred on the
// portal. Compile in small batches to avoid building two towns in memory.
const matrix=new Matrix4()
const loadingBays:{x:number,z:number,c:number,s:number,w:number}[]=[]
for (let i=0;i<buildings.length;i+=72) {
  const faces=frontage(buildings.slice(i,i+72),data)
  const group=facades(faces,false)
  const mesh=group.getObjectByName('Paños y carpintería') as InstancedMesh | undefined
  if (mesh) for (let k=0;k<mesh.count;k++) {
    if (![8,33,34].includes(mesh.geometry.attributes.finish.getX(k))) continue
    mesh.getMatrixAt(k,matrix)
    const e=matrix.elements, w=hypot(e[0],e[2])
    if (w<2 || e[5]<1.4) continue
    const c=e[0]/w,s=-e[2]/w
    box(e[12]+8.5*s,e[14]+8.5*c,c,-s,w*.5+.35,8.65)
    if (w>3.74) loadingBays.push({x:e[12],z:e[14],c,s,w})
  }
  for(const part of group.children) if(part instanceof Mesh) {
    part.geometry.dispose()
    part.material.dispose()
  }
}
function at(s:Street,t:number,q:number) {
  return {x:s.x+s.dx*t-s.dz*q,z:s.z+s.dz*t+s.dx*q}
}
const streets: {s:Street,zebra:number}[]=[]
for (const row of roads) {
  const [a,b,u,v,w]=row, len=hypot(u-a,v-b)
  if (!len) continue
  box((a+u)*.005,(b+v)*.005,(u-a)/len,(v-b)/len,len*.005+min(1.65,w*.0031),w*.005+.1)
  if (row[5]>1 || row[7]>1) continue
  const layout=kerbLayout(row,data)
  if (!layout) continue
  const {s,zebra,nearRoads,around,avenue}=layout
  if (zebra>=0) {
    const p=at(s,zebra+1.21,0)
    box(p.x,p.z,s.dx,s.dz,1.96,s.r+3.1)
    for(const side of [-1,1]){
      const sign=at(s,zebra+1.21-side*1.72,side*(s.r+.95))
      keep(sign.x,sign.z,.72)
    }
  }
  for(const side of [-1,1]){
    const slot=driveway(row,side)
    if(!slot)continue
    const p=at(s,(slot[0]+slot[1])*.5,side*(s.r+5))
    box(p.x,p.z,s.dx,s.dz,(slot[1]-slot[0])*.5+.65,5.5)
  }
  for(const rail of roadside(row,data))
    box(rail.x+rail.dx*rail.length*.5,rail.z+rail.dz*rail.length*.5,rail.dx,rail.dz,rail.length*.5+.89,.37)
  if(s.length>12 && s.w>=4.4 && (avenue || s.k===1)){
    const trees:number[][]=[]
    plantBoulevard(new Batch(),s,nearRoads,around,trees,data.places,data,avenue,zebra)
    for(const [x,z] of trees)keep(x,z,1.18)
  }
  if(s.w>=4.2 && s.length>9 && s.mx>1630 && s.mx<5560 && s.mz> -2010 && s.mz<1940)
    streets.push({s,zebra})
}
// Leave all hand-built decks, park gates, cycle paths, loading bays, train
// tracks, special intersections and real approach roads to their own meshes.
const protectedAreas=[
  [2650,3125,330,496],[2980,3230,47,357],[2750,3060,1140,1350],[3158,3293,553,644],
  [2530,5360,-1358,-1271],[2644,2772,749,795],[3410,3490,-1403,-1240],
  [3119,3159,-835,-805],[3250,3357,-1301,-1276],[3172,3374,-445,112],
  [2223,2239,1170,1260],[2500,2514,1180,1234],[2580,2614,1180,1226],
]
function clear(x:number,z:number,r:number){
  if(hypot(x-3274,z+394)<44.4)return false
  if (level(x,z)<.073 || omitirReja(x,z))return false
  for(const [a,b,c,d] of protectedAreas)if(x>a&&x<b&&z>c&&z<d)return false
  for(const hit of cells.get(bucket(x)*8192+bucket(z))??[]) if(hit(x,z,r))return false
  for(const {box} of ground.local(x,z,r+.8))
    if(box.min.y<2.1 && box.max.y>.11 && x>=box.min.x-r-.7 && x<=box.max.x+r+.7 &&
        z>=box.min.z-r-.7 && z<=box.max.z+r+.7)return false
  return true
}

// A run is owned by a directed lane, stored as endpoints in centimetres.
// Trim the geometric checks by the terminal pier radius only at a physical
// house corner. A new wall may meet a facade but it can't traverse a house.
type Point={x:number,z:number}
type Run={s:Street,type:number,a:Point,b:Point}
const runs:Run[]=[]
function add(s:Street,type:number,a:Point,b:Point) {
  const d=hypot(b.x-a.x,b.z-a.z)
  if(d)box((a.x+b.x)*.5,(a.z+b.z)*.5,(b.x-a.x)/d,(b.z-a.z)/d,d*.5+.58,.64)
  else keep(a.x,a.z,1.42)
  runs.push({s,type,a,b})
}
function walk(a:Point,b:Point,margin:number,from=0,to=0){
  if(level(a.x,a.z)<.073 || level(b.x,b.z)<.073)return false
  const length=hypot(b.x-a.x,b.z-a.z),n=ceil(length/.14)
  for(let i=0;i<=n;i++){
    const t=(from+(length-from-to)*i/n)/length
    if(!clear(a.x+(b.x-a.x)*t,a.z+(b.z-a.z)*t,margin))return false
  }
  return true
}
function works(s:Street){
  return (s.town===1 && s.mx>2050 && s.mx<2580 && s.mz>1430) ||
    (s.town===0 && s.mx>4180 && s.mz< -320 && s.mz> -1650)
}
const sites=buildings.flatMap(row=>row[8].flatMap(([face,place])=>{
  if(place!==-1 || row[1]>1)return []
  const f=edge(row,face,(face+1)%row[5][0])
  if(f.w<2.8 || f.h<2.4)return []
  return [{...f,row,c:cos(f.yaw),s:sin(f.yaw)}]
}))
type End=Point & {row:Shell,t:number,q:number}
const fronts=new Map<number,typeof sites>()
const workshopFronts = new Set<number>()
const shoulders:Run[]=[]
const returns:{s:Street,type:number,a:Point,turn:Point,sign:number,span:number,along:number,q:number}[]=[]
for(const f of sites){
  const key=floor(f.x/55)*4096+floor(f.z/55)
  const list=fronts.get(key)
  if(list)list.push(f)
  else fronts.set(key,[f])
}
for(const [id,{s}] of streets.entries())for(const side of [-1,1]){
  const heads:End[]=[], tails:End[]=[]
  const reach=s.length*.5+69
  for(let i=floor((s.mx-reach)/55);i<=floor((s.mx+reach)/55);i++)
    for(let j=floor((s.mz-reach)/55);j<=floor((s.mz+reach)/55);j++)
      for(const f of fronts.get(i*4096+j)??[]){
        if((s.dx*f.c-s.dz*f.s)*side>-.92 || abs(f.x-s.mx)>reach || abs(f.z-s.mz)>reach)continue
        if(f.row[1]===1 && f.w>=7){
          const t=(f.x-s.x)*s.dx+(f.z-s.z)*s.dz, q=side*((f.z-s.z)*s.dx-(f.x-s.x)*s.dz)-s.r
          if(t> -f.w*.5-8 && t<s.length+f.w*.5+8 && q>0 && q<24)workshopFronts.add(2*id+(side>0?1:0))
        }
        for(const sign of [-1,1]){
          const x=f.x+sign*f.c*f.w*.5,z=f.z-sign*f.s*f.w*.5
          const t=(x-s.x)*s.dx+(z-s.z)*s.dz, q=side*((z-s.z)*s.dx-(x-s.x)*s.dz)-s.r
          if(t< -32||t>s.length+32||q<1.78||q>13.6)continue
          const corners=sign===side ? heads : tails
          corners.push({row:f.row,x,z,t,q})
        }
      }
  heads.sort((a,b)=>a.t-b.t)
  for(const a of tails){
    const b=heads.find(p=>p.t>a.t+.5 && abs(p.q-a.q)<min(3.2,.37+(p.t-a.t)*.17))
    if(!b || a.row===b.row)continue
    const centre=(a.t+b.t)*.5, width=hypot(b.x-a.x,b.z-a.z)
    const industrial=a.row[1]===1 || b.row[1]===1 || works(s)
    if(centre<0 || centre>=s.length || width<4.64 || width>(industrial?54:31))continue
    const type=industrial ? 3 : width>12 ? 2 : 1
    const dx=(b.x-a.x)/width,dz=(b.z-a.z)/width
    // A gate, footpath or ramp through the centre of a plot need not rule
    // out both boundary walls. Test these individually after the main pass.
    const wing=min(industrial?9:5.6,(width-(industrial?7.4:width<7.2?2.12:4.24))*.5)
    if(wing>=1.24){
      shoulders.push({s,type,a,b:{x:a.x+dx*wing,z:a.z+dz*wing}},
        {s,type,a:b,b:{x:b.x-dx*wing,z:b.z-dz*wing}})
    }
    if(width<5.4)continue
    const gap=industrial ? 6.64 : width<7.2 ? 1.86 : 3.84
    const run=(width-gap)*.5
    if(run<1.64)continue
    const left={x:a.x+dx*run,z:a.z+dz*run}, right={x:b.x-dx*run,z:b.z-dz*run}
    // Keep an open approach to the plot between adjacent buildings. Require
    // both shoulders to be empty and both ends to meet real building corners.
    if(!walk(a,b,.25,.32,.32))continue
    add(s,type,a,left)
    add(s,type,right,b)
  }
  // Returns on forecourts. Start at the end of the actual building and
  // follow the line perpendicular to the street. Leave a full driveway on
  // the inside, limiting each front run to the unobstructed apron.
  for(const [sign,corners] of [[1,heads],[-1,tails]] as const)for(const a of corners){
    if(a.t<0 || a.t>=s.length || a.q<3.66)continue
    const industrial=a.row[1]===1 || works(s)
    const end=(sign===1?tails:heads).find(p=>p.row===a.row && sign*(p.t-a.t)>0)
    if(!end)continue
    const opening=industrial?7.4:4.15
    const span=min(15,(abs(end.t-a.t)-opening)*.5)
    if(span<1.34)continue
    if(a.q>=(industrial?4.38:3.66)){
      const offset=side*(s.r+(industrial?2.79:2.16))
      returns.push({s,type:industrial?3:2,a,turn:at(s,a.t,offset),sign,span:min(span,6.6),along:a.t,q:offset})
    }
    if(a.q<4.88 || span<1.72)continue
    const q=side*(s.r+(industrial ? 2.92 : 2.36))
    const turn=at(s,a.t,q)
    if(!walk(a,turn,.27,.39))continue
    for(let d=span;d>=1.64;d-=.4){
      const tip=at(s,a.t+sign*d,q)
      if(!walk(turn,tip,.27))continue
      add(s,industrial?3:2,a,turn)
      add(s,industrial?3:2,turn,tip)
      break
    }
  }
}

// Short steel guards at either jamb of a loading shutter. Use the actual
// gate offset and normal, not the midpoint of the building or the kerb.
for (const bay of loadingBays) {
  const street=streets.find(({s})=>{
    if(abs(s.mx-bay.x)>48 || abs(s.mz-bay.z)>48 || abs(s.dx*bay.c-s.dz*bay.s)<.91)return false
    const t=(bay.x-s.x)*s.dx+(bay.z-s.z)*s.dz
    const q=(bay.z-s.z)*s.dx-(bay.x-s.x)*s.dz
    return q*(s.dx*bay.c-s.dz*bay.s)<0 && t>=0 && t<s.length && abs(q)-s.r>2.65 && abs(q)-s.r<13
  })
  if(!street)continue
  for(const sign of [-1,1]){
    const u=sign*(bay.w*.5+.89)
    const p={x:bay.x+u*bay.c+.81*bay.s,z:bay.z-u*bay.s+.81*bay.c}
    if(clear(p.x,p.z,.32))add(street.s,5,p,p)
  }
}

// Guard the side of a ramp opposite the blue sign. Keep a pedestrian route
// behind every bollard, testing from the edge of its socket to 1.6 m inland.
for(const {s,zebra} of streets) {
  if(zebra<0 || s.w<4.6 || s.i<0)continue
  for(const side of [-1,1]){
    const along=zebra+1.21+side*2.6
    const spots:Point[]=[]
    for(let i=0;i<(works(s)||s.w>6.2 ? 3 : 2);i++){
      const t=along+side*i*1.67
      if(t<.5 || t>s.length-.5)break
      const p=at(s,t,side*(s.r+.47))
      if(!walk(p,at(s,t,side*(s.r+1.94)),.26))break
      spots.push(p)
    }
    if(spots.length>1)for(const p of spots)add(s,0,p,p)
  }
}

// Secondary streets have no continuous barriers. Shield the stretch
// downstream of a crossing where a broad walkway and enough rail length
// remain between entries, or guard a workshop's open road frontage.
for (const [id,{s,zebra}] of streets.entries()) {
  if(s.w<5.1 || s.length<18)continue
  for(const side of [-1,1]) {
    const industrial=workshopFronts.has(2*id+(side>0?1:0))
    if(!industrial && (zebra<0 || s.i<0))continue
    const start=max(2,zebra>=0?zebra+4.18:0)
    const finish=min(s.length-2,start+(industrial ? 34 : 15))
    const q=side*(s.r+.46)
    let from=start
    for(let t=start;t<=finish+.21;t+=.2){
      const p=at(s,t,q)
      if(t<finish && walk(p,at(s,t,side*(s.r+1.97)),.27))continue
      const until=t-.2
      if(until-from>=(industrial ? 5.2 : 4.8)){
        add(s,4,at(s,from,q),at(s,until,q))
        if(!industrial)break
      }
      from=t+.2
    }
  }
}
// Preserve the original uninterrupted runs first. Add only short, attached
// wings and recessed returns; no detached wall is inferred from a long gap.
// Bound the extra detail per streamed tile, including the denser metalwork.
const owner=new Map(blocks.flatMap(([,lanes],i)=>lanes.map(l=>[l,i] as const)))
const used=new Uint16Array(blocks.length)
function room(s:Street,cost:number){
  const tile=owner.get(s.row)!
  if(used[tile]+cost>1620)return false
  used[tile]+=cost
  return true
}
for(const {s,type,a,b} of shoulders){
  const len=hypot(b.x-a.x,b.z-a.z)
  for(let d=len;d>=1.24;d-=.33){
    const tip={x:a.x+(b.x-a.x)*d/len,z:a.z+(b.z-a.z)*d/len}
    if(!walk(a,tip,.29,.39))continue
    if(room(s,ceil(75+d*(type===1?14:44))))add(s,type,a,tip)
    break
  }
}
for(const {s,type,a,turn,sign,span,along,q} of returns){
  if(!walk(a,turn,.29,.39))continue
  for(let width=span;width>=1.34;width-=.29){
    const tip=at(s,along+sign*width,q)
    if(!walk(turn,tip,.29))continue
    if(room(s,ceil(150+(width+hypot(a.x-turn.x,a.z-turn.z))*44))){
      add(s,type,a,turn)
      add(s,type,turn,tip)
    }
    break
  }
}

// Two bollards on the sign side of a crossing or outside an open junction.
// Check the entire walkable strip, not just the two sockets. The bollards
// sit 1.86 m apart and the signed crossing has a separate clear approach.
function pair(s:Street,side:number,start:number,dir:number){
  const end=start+dir*1.86
  if(min(start,end)<.69 || max(start,end)>s.length-.69)return
  const p=at(s,start,side*(s.r+.48)), q=at(s,end,side*(s.r+.48))
  for(let i=0;i<=6;i++){
    const t=start+dir*1.86*i/6
    if(!walk(at(s,t,side*(s.r+.48)),at(s,t,side*(s.r+2.06)),.29))return
  }
  if(!room(s,264))return
  add(s,0,p,p)
  add(s,0,q,q)
}
for(const {s,zebra} of streets){
  if(s.i<0 || s.w<4.9 || s.length<12)continue
  const civic=/Plaza|Avenida|Ronda|Paseo|Bulevar|Colegio|Escuela|Parque|Iglesia|Mercado|Estación|Cajal|Amigo/.test(data.names[s.i])
  if(zebra>=0)for(const side of [-1,1]){
    pair(s,side,zebra+1.21-side*3.48,-side)
  }
  if(!civic && !works(s) && s.k!==1)continue
  const layout=kerbLayout(s.row,data)
  if(!layout)continue
  for(const dir of [1,-1]){
    const start=dir===1 ? 0 : s.length
    const end=at(s,start,0)
    const corner=layout.nearRoads.some(r=>r.k<=1 && abs(s.dx*r.dz-s.dz*r.dx)>.54 &&
      min(hypot(r.x-end.x,r.z-end.z),hypot(r.mx*2-r.x-end.x,r.mz*2-r.z-end.z))<1.4)
    if(!corner)continue
    for (const side of [-1,1])pair(s,side,start+dir*6.14,dir)
  }
}

// In front of a long industrial or civic setback use a short guardrail to
// protect the pedestrian side, leaving both ends open for pavement access.
for(const [id,{s}] of streets.entries()){
  if(s.w<5.15 || s.length<19 || s.i<0)continue
  for(const side of [-1,1]){
    const industrial=works(s)||workshopFronts.has(2*id+(side>0?1:0))
    if(!industrial && s.k!==1 && !/Avenida|Paseo|Parque|Ronda|Colegio|Escuela|Iglesia|Carretera/.test(data.names[s.i]))continue
    const q=side*(s.r+.48)
    let start=3.1
    for(let t=start;t<s.length-2.85;t+=.21){
      const usable=t<s.length-3.1 && walk(at(s,t,q),at(s,t,side*(s.r+2.3)),.3)
      if(usable && t-start<(industrial?12:7))continue
      const end=t-.21
      if(end-start>=4.2 && walk(at(s,start,q),at(s,end,q),.3)){
        if(room(s,ceil(105+20*(end-start))))add(s,4,at(s,start,q),at(s,end,q))
        break
      }
      start=t+.21
    }
  }
}
town.dispose()
const result=new Map<string,number[]>()
for(const {s,type,a,b} of runs){
  const key=s.row.slice(0,4).join(',')
  const row=result.get(key)??s.row.slice(0,4)
  row.push(type,round(100*a.x),round(100*a.z),round(100*b.x),round(100*b.z))
  result.set(key,row)
}
for (const [label,select] of [
  ['Montijo',(s:Street)=>!s.town],['Puebla',(s:Street)=>!!s.town],
  ['Zona de naves de Montijo',(s:Street)=>!s.town && works(s)],
  ['Zona de naves de Puebla',(s:Street)=>!!s.town && works(s)],
] as const) {
  console.log(label,[0,1,2,3,4,5].map(t=>{
    const rows=runs.filter(r=>r.type===t && select(r.s))
    return [rows.length,round(rows.reduce((sum,{a,b})=>sum+hypot(a.x-b.x,a.z-b.z),0))]
  }))
}
const file='src/components/reflejo/vega/cierres.json'
writeFileSync(file,'{"edition":"'+edition+'","lanes":[\n'+[...result.values()].map(q=>JSON.stringify(q)).join(',\n')+'\n]}\n')
