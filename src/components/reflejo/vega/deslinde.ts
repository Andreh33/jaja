import {forecourtShells,stationShells} from './access'
import {field,inside,sector,segments,type Shell,type Valley} from './data'

type Point = [number,number]
type Span = [number,number]
type Axis = {x:number; z:number; dx:number; dz:number}
export type Parcel = { row:Shell; left:number; right:number; top:number; bottom:number }
const {min,max,abs}=Math
const parcels = new WeakMap<Valley['tiles'],(i:number,j:number)=>Parcel[]>()
// Maximum distance in this survey from the registration tile to any
// facade vertex. The largest shed reaches three cells; most stay in one.
export const surveyReach=3

// The petrol canopy, railway and market have their own solids and their
// covered approaches stay traversable.
function measure(shells:Shell[]) {
  const rows:Parcel[]=[]
  function add(row:Shell) {
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    const xy=row[6]
    for(let i=0;i<xy.length;i+=2){
      left=min(left,xy[i]);right=max(right,xy[i])
      top=min(top,xy[i+1]);bottom=max(bottom,xy[i+1])
    }
    left*=.01; right*=.01; top*=.01; bottom*=.01
    rows.push({row,left,right,top,bottom})
  }
  for(const row of shells){
    if(row[1]===5 || stationShells.has(row[4]) || forecourtShells.has(row[4]))continue
    add(row)
    // At a folded return on Av. del Alcornoque two survey points are
    // just 1 cm apart. The ring crosses itself and the roof triangulator
    // drops one ear. Cover the actual roof too, without editing the wall.
    const tri=row[7], xy=row[6]
    if(row[5].length===1 && tri.length<3*(row[5][0]-2)){
      for(let j=0;j<tri.length;j+=3){
        const face=row.slice() as Shell
        face[5]=[3]
        face[6]=[]
        face[7]=[0,1,2]
        for(let i=j;i<j+3;i++)face[6].push(xy[2*tri[i]],xy[2*tri[i]+1])
        add(face)
      }
    }
  }
  return rows
}

// Measure a source tile only on the first walk in that neighbourhood.
// Always collect candidates in sector order, independent of render order.
function survey(tiles:Valley['tiles']) {
  const cached=parcels.get(tiles)
  if(cached)return cached
  const sources=new Map<number,Parcel[]>(),index=new Map<number,Parcel[]>()
  function at(i:number,j:number){
    const key=sector(i,j), ready=index.get(key)
    if(ready)return ready
    const rows:Parcel[]=[]
    for(let a=i-surveyReach;a<=i+surveyReach;a++)for(let b=j-surveyReach;b<=j+surveyReach;b++){
      const id=sector(a,b), shells=tiles[id]?.[0]
      if(!shells?.length)continue
      let candidates=sources.get(id)
      if(!candidates){
        candidates=measure(shells)
        sources.set(id,candidates)
      }
      for(const p of candidates){
        if(field(p.left)<=i && field(p.right)>=i && field(p.top)<=j && field(p.bottom)>=j)
          rows.push(p)
      }
    }
    index.set(key,rows)
    return rows
  }
  parcels.set(tiles,at)
  return at
}

export function parcelsNear(data:Valley,x:number,z:number,u:number,v:number,pad:number){
  const index=survey(data.tiles)
  const left=min(x,u)-pad, right=max(x,u)+pad, top=min(z,v)-pad, bottom=max(z,v)+pad
  const result:Parcel[]=[]
  const i0=field(left), j0=field(top)
  for(let i=i0;i<=field(right);i++)for(let j=j0;j<=field(bottom);j++){
    for(const p of index(i,j)){
      if(p.left>=right||p.top>=bottom||p.right<=left||p.bottom<=top)continue
      // Only the first shared cell owns this result.
      if((i>i0&&field(p.left)<i)||(j>j0&&field(p.top)<j))continue
      result.push(p)
    }
  }
  return result
}

export function indoors(plots:Parcel[],x:number,z:number,clearance=0){
  for(const p of plots){
    if(x<p.left-clearance||x>p.right+clearance||z<p.top-clearance||z>p.bottom+clearance)continue
    const within=inside(p.row,x,z)
    if(clearance && within)return true
    if(!clearance && !within)continue
    // Gates and garden walls end on the facade. Preserve their support
    // within one centimetre, the precision of the two independent surveys.
    let edge=false
    const xy=p.row[6],limit=clearance?clearance*100:1
    segments(p.row,(a,b)=>{
      const rx=x*100-xy[2*a],rz=z*100-xy[2*a+1]
      const dx=xy[2*b]-xy[2*a],dz=xy[2*b+1]-xy[2*a+1]
      const t=min(1,max(0,(rx*dx+rz*dz)/(dx*dx+dz*dz||1)))
      if((rx-t*dx)**2+(rz-t*dz)**2<limit*limit)edge=true
    })
    if(clearance?edge:!edge)return true
  }
  return false
}

// Split just the paving cells straddling a cadastral edge. The two
// convex halves share intersection vertices, so the existing terrain
// grid, texture derivatives and triangle winding survive the cut.
function split(poly:Point[],x:number,z:number,dx:number,dz:number,out:Point[][]){
  let low=Infinity,high=-Infinity,start=Infinity,end=-Infinity
  for(const p of poly){
    const u=p[0]-x,v=p[1]-z,d=u*dz-v*dx,t=u*dx+v*dz
    low=min(low,d); high=max(high,d)
    start=min(start,t); end=max(end,t)
  }
  if(end<=0||start>=dx*dx+dz*dz||low>=-1e-8||high<=1e-8){out.push(poly);return}
  const a:Point[]=[],b:Point[]=[]
  let p=poly[poly.length-1],prev=(p[0]-x)*dz-(p[1]-z)*dx
  for(const q of poly){
    const d=(q[0]-x)*dz-(q[1]-z)*dx
    if(prev*d<0){
      const t=prev/(prev-d)
      const cut:Point=[p[0]+t*(q[0]-p[0]),p[1]+t*(q[1]-p[1])]
      a.push(cut); b.push(cut)
    }
    if(d<=0)a.push(q)
    if(d>=0)b.push(q)
    p=q;prev=d
  }
  if(a.length>=3)out.push(a)
  if(b.length>=3)out.push(b)
}

export function exteriorPaving(cells:Point[][],plots:Parcel[]){
  if(!plots.length)return cells
  const output:Point[][]=[]
  for(const cell of cells){
    let left=Infinity,top=Infinity,right=-Infinity,bottom=-Infinity
    for(const p of cell){
      left=min(left,p[0]);right=max(right,p[0])
      top=min(top,p[1]);bottom=max(bottom,p[1])
    }
    let pieces=[cell]
    for(const plot of plots){
      if(plot.left>=right||plot.right<=left||plot.top>=bottom||plot.bottom<=top)continue
      const {row}=plot,xy=row[6]
      let first=0
      for(const end of row[5]){
        let x=xy[2*end-2]*.01,z=xy[2*end-1]*.01
        for(let i=first;i<end;i++){
          const u=xy[2*i]*.01,v=xy[2*i+1]*.01
          if(max(x,u)>left&&min(x,u)<right&&max(z,v)>top&&min(z,v)<bottom){
            const next:Point[][]=[]
            for(const p of pieces)split(p,x,z,u-x,v-z,next)
            pieces=next
          }
          x=u; z=v
        }
        first=end
      }
      // After splitting, each convex piece is entirely on one side of
      // the footprint. The even/odd test preserves all courtyard rings.
      let kept=0
      for(const poly of pieces){
        let x=0,z=0
        for(const p of poly){x+=p[0];z+=p[1]}
        if(!inside(row,x/poly.length,z/poly.length))pieces[kept++]=poly
      }
      pieces.length=kept
      if(!kept)break
    }
    for(const poly of pieces)output.push(poly)
  }
  return output
}

// Project the actual roof triangles onto the length of a narrow ribbon
// after clipping to its full width. This also catches a corner wholly
// inside a strip, which two centre/edge rays would miss.
export function exteriorSpans(plots:Parcel[],axis:Axis,start:number,end:number,lo:number,hi:number,cap=0){
  const spans:Span[]=[[start,end]]
  const {x,z,dx,dz}=axis
  for(const p of plots){
    const mx=(p.left+p.right)*.5-x,mz=(p.top+p.bottom)*.5-z
    const q=mz*dx-mx*dz,half=((p.right-p.left)*abs(dz)+(p.bottom-p.top)*abs(dx))*.5
    if(q-half>=hi||q+half<=lo)continue
    const xy=p.row[6],tri=p.row[7]
    for(let i=0;i<tri.length;i+=3){
      let left=Infinity,right=-Infinity
      let j=tri[i+2]*2
      let u=xy[j]*.01-x,v=xy[j+1]*.01-z
      let a=u*dx+v*dz,b=v*dx-u*dz
      for(let k=i;k<i+3;k++){
        j=tri[k]*2
        u=xy[j]*.01-x;v=xy[j+1]*.01-z
        const c=u*dx+v*dz,d=v*dx-u*dz
        if(d>=lo&&d<=hi){left=min(left,c);right=max(right,c)}
        if((b<lo)!==(d<lo)){
          const t=a+(c-a)*(lo-b)/(d-b)
          left=min(left,t);right=max(right,t)
        }
        if((b>hi)!==(d>hi)){
          const t=a+(c-a)*(hi-b)/(d-b)
          left=min(left,t);right=max(right,t)
        }
        a=c;b=d
      }
      left-=cap;right+=cap
      if(left>=right||left>=end||right<=start)continue
      for(let k=spans.length-1;k>=0;k--){
        const [u,v]=spans[k]
        if(left>=v||right<=u)continue
        spans.splice(k,1)
        if(right<v)spans.splice(k,0,[right,v])
        if(left>u)spans.splice(k,0,[u,left])
      }
      if(!spans.length)return spans
    }
  }
  return spans
}
