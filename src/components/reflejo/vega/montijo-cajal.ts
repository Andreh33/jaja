// Calle Ramón y Cajal, Montijo. Local coordinates in metres from the
// bandstand. Station increases away from the square. Positive side is south.
type Pair = [number, number]
type Point = [number, number, number]
type Panel = (a:Point,b:Point,c:Point,d:Point,kind:number,colour:number)=>void

const length=Math.hypot(39.29,14.02), dx=39.29/length, dz=-14.02/length
const half=2.56
export function cajalUV(x:number,z:number):Pair {
  const u=x-24.52,v=z+.48
  return [dx*u+dz*v,dx*v-dz*u]
}
const point=(t:number,q:number):Pair=>[24.52+t*dx-q*dz,-.48+t*dz+q*dx]
const start=cajalUV(31.33,.93)[0]
const chamfer:Pair=[32.96,-6.97]
const corner=cajalUV(...chamfer)
// Key the centre course into the plaza. The shallow V keeps the two
// meshes on identical edges when the terrain lifts their shared vertices.
const seam=(q:number)=>start-.32*Math.max(0,1-Math.abs(q)/half)
export const cajalMouth:Pair[]=[chamfer,point(start,corner[1]),point(start,-half),
  point(seam(0),0),point(start,half),[31.33,.93]]

// Offsets at each change of the building line. The narrow end beside 9077
// and the setback at 9844 have different widths on the two pavements.
const north:Pair[]=[[start,corner[1]],corner,cajalUV(39.49,-9.35),cajalUV(50.72,-13.45),
  cajalUV(54.82,-14.94),cajalUV(55.36,-14.33),cajalUV(63.19,-17.07)]
const south:Pair[]=[cajalUV(31.33,.93),cajalUV(47.79,-4.53),cajalUV(49.61,-5.13),
  cajalUV(54.35,-6.71),cajalUV(54.66,-7.34),cajalUV(71.85,-13.05)]
function frontage(line:Pair[],t:number) {
  for(let i=1;i<line.length;i++){
    const [u,v]=line[i]
    if(t>u)continue
    const [a,b]=line[i-1]
    return b+(v-b)*(t-a)/(u-a)
  }
  return line[line.length-1][1]
}

// Stop at the actual angled leading edge of the next sidewalk in aceras.ts
// (4.80 m wide carriageway, 31% overrun plus the 33 cm apron).
const bend=Math.atan2(-2.45,4.54)-Math.atan2(dz,dx)
const join=(q:number)=>length-(4.8*.31+.33+q*Math.sin(bend))/Math.cos(bend)
const endOfKerb=length-1.6
const road=(t:number)=>t<=endOfKerb?.052:.02+.032*(length-t)/1.6
const walk=(t:number)=>.052+.023*Math.min(1,Math.max(0,t-12))

export function cajalLevel(x:number,z:number) {
  const [t,q]=cajalUV(x,z)
  if (t<seam(q)-1e-8 || t>length) return 0
  if (Math.abs(q)<=half) return road(t)
  if (t>join(q) || q<frontage(north,t) || q>frontage(south,t)) return 0
  return walk(t)
}

export function cajalPaving(panel:Panel) {
  const at=(t:number,q:number,y:number):Point=>[24.52+t*dx-q*dz,y,-.48+t*dz+q*dx]
  // Keep the relief smooth under the paint without adding a decal surface.
  const stations=[start,corner[0],12,13,16,19,22,25,28,31,34,37,endOfKerb,length]
  for(let i=1;i<stations.length;i++){
    const a=stations[i-1],b=stations[i]
    for(const side of [-1,1]){
      const q=half*side
      const l=Math.min(q,0),r=Math.max(q,0)
      const left=i===1 ? seam(l) : a,right=i===1 ? seam(r) : a
      panel(at(left,l,road(a)),at(right,r,road(a)),at(b,r,road(b)),at(b,l,road(b)),6,0xa27b58)
      if (b>12) panel(at(a,q,road(a)),at(a,q,walk(a)),at(b,q,walk(b)),at(b,q,road(b)),2,0x897e70)
    }
  }
  for(const line of [north,south]){
    const q=line===north?-half:half
    const end=join(q)
    const points=[...stations,...line.map(p=>p[0])]
    const stops=[...new Set(points.filter(t=>t<end))].sort((a,b)=>a-b)
    stops.push(end)
    for(let i=1;i<stops.length;i++){
      const a=stops[i-1],b=stops[i]
      const u=frontage(line,a),v=frontage(line,b)
      // Intersect the last facade span with the slanting joint.
      const k=b===end ? (join(u)-a)/(b-a+join(u)-join(v)) : 1
      const t=a+k*(b-a),w=u+k*(v-u)
      const inner=at(a,q,walk(a)),outer=at(a,u,walk(a))
      const innerEnd=at(b,q,walk(b)),outerEnd=at(t,w,walk(t))
      if (q<0) panel(outer,inner,innerEnd,outerEnd,7,0xbfb1a2)
      else panel(inner,outer,outerEnd,innerEnd,7,0xbfb1a2)
      if (line===north && b<=corner[0]) continue
      panel(at(a,u,-.018),at(t,w,-.018),outerEnd,outer,2,0x897e70)
    }
  }
}
