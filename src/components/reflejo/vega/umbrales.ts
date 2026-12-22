// Shared by railings, trees and breakable furniture. Keep the two entrances
// on Avenida de la Puebla and the north side of Confederación clear.
export function marketAccess(x:number,z:number){
  return x>3107 && x<3124 && ((z>181 && z<193) || (z>210 && z<220))
}

// Distances along the selected kerb of each directed carriageway. The apron,
// the bevel in the pavement and the player use the very same intervals.
export function driveway(row:number[],side:number):[number,number]|undefined {
  const [x,z,u,v]=row
  if(side>0){
    if(x===295911 && z===49567)return [5.04,8.39]
    // Paz, Puente and Calzada Romana. The latter two gates straddle a seam.
    if(x===290828 && z===-115265)return [23,26.034]
    if(x===271587 && z===75202)return [30.622,31.846]
    if(x===271869 && z===72030)return [0,2.054]
    if(x===320722 && z===121146)return [36.706,40.06]
    if(x===324704 && z===120709)return [0,2.882]
    return
  }
  if(x===311474 && u===310723 && z===16875)return [14.984,22.154]
  if(x===310723 && u===310481 && z===20327)return [7.4,15.486]
  // Two neighbouring garage aprons and the in-line bay between them.
  if(x===315605 && u===314222 && z===-83536)return [16.897,Math.hypot(u-x,v-z)*.01]
  if(x===314222 && u===312838 && z===-81695)return [0,8.292]
  if(x===323843 && v===-128571)return [17.12,30.08]
  if(x===326825 && v===-128177)return [0,30.08]
  if(x===329807 && v===-127751)return [0,32.759]
  if(x===333055 && v===-127325)return [0,21.32]
}

export function omitirReja(x:number,z:number){
  if(marketAccess(x,z))return true
  // Parallel bays on the southeast side of Ronda del Valle. The opposite
  // pavement has its own rail, on the other side of the centreline.
  if(x>3135 && x<3156 && z> -827 && z< -805){
    const u=x-3142.22,v=z+816.95
    const t=-.601*u+.799*v,q=.799*u+.601*v
    if(t> -9 && t<8.14 && q>2.91 && q<3.86)return true
  }
  if(x<3250 || x>3357 || z< -1301 || z> -1276)return false
  const u=x-3305.2,v=z+1303.39
  const along=.9958932*u+.0905357*v, across=.9958932*v-.0905357*u
  return Math.abs(along)<51 && across>8 && across<22
}
