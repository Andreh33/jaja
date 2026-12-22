import type * as T from 'three'
import { field, sector, valleyReady, type Valley } from './data'
import { riversReady, type Rivers } from './cauces'
import { channelEnd, channelStart, streamZ } from './cabrillas-lecho'

// The land in pass.ts samples corners and centres of the same 10 m cells.
// Its two unused UV channels carry the unploughed margins in metres and
// distinguish dry building plots from the green verge. No texture upload.
const { min, max, floor, ceil, abs, sqrt } = Math
const step = 5, size = 289, half = (size-1)/2
const clear = 12
const clamp = (n: number) => min(size-1,max(0,n))
const lo = (n: number) => clamp(ceil(n/step))
const hi = (n: number) => clamp(floor(n/step))

export function fieldMargins() {
  const edges = new Float32Array(size*size)
  const plots = new Float32Array(size*size)
  let left = Infinity, top = Infinity
  let roads: Valley | undefined, water: Rivers | undefined
  let west=0,east=0,north=0,south=0

  // Keep the overlap when the player crosses a 240 m boundary. The old
  // window and its successor are both aligned to the same 5 m grid.
  function move(dx: number,dz: number) {
    west=max(0,-dx)
    east=min(size,size-dx)
    north=max(0,-dz)
    south=min(size,size-dz)
    for (const plane of [edges,plots]) {
      if(west>=east || north>=south) {
        plane.fill(clear)
        continue
      }
      const offset=dz*size+dx
      plane.copyWithin(max(0,-offset),max(0,offset))
      plane.fill(clear,0,north*size)
      plane.fill(clear,south*size)
      if(dx!==0) for(let j=north;j<south;j++) {
        const begin=j*size
        plane.fill(clear,begin,begin+west)
        plane.fill(clear,begin+east,begin+size)
      }
    }
  }

  // Preserve a soft unplanted headland on each side of the road. Use
  // distance to the finite segment so the strips also turn at junctions.
  function border(x: number, z: number, u: number, v: number, setback: number) {
    const d = setback+clear
    const a=lo(min(x,u)-d), b=hi(max(x,u)+d)
    const c=lo(min(z,v)-d), e=hi(max(z,v)+d)
    if(a>=west && b<east && c>=north && e<south) return
    const dx=u-x, dz=v-z, inv=1/(dx*dx+dz*dz||1)
    for (let j=c;j<=e;j++) {
      const mz=j*step-z
      for (let i=a,k=j*size+a;i<=b;i++,k++) {
        const mx=i*step-x, t=max(0,min(1,(mx*dx+mz*dz)*inv))
        const px=mx-dx*t, pz=mz-dz*t
        edges[k]=min(edges[k],sqrt(px*px+pz*pz)-setback)
      }
    }
  }

  function plot(x: number, z: number, u: number, v: number, setback: number) {
    const d=setback+clear
    const a=lo(x-d), b=hi(u+d), c=lo(z-d), e=hi(v+d)
    if(a>=west && b<east && c>=north && e<south) return
    for (let j=c;j<=e;j++) {
      const dz=max(z-j*step,0,j*step-v)
      for (let i=a,k=j*size+a;i<=b;i++,k++) {
        if(plots[k]<=-setback) continue
        const dx=max(x-i*step,0,i*step-u)
        plots[k]=min(plots[k],sqrt(dx*dx+dz*dz)-setback)
      }
    }
  }

  function fill(x: number,z: number,data: Valley,rivers?: Rivers) {
    if (roads===data && water===rivers && abs(x-left-half*step)<=200 && abs(z-top-half*step)<=200) return false
    const x0=Math.round(x/80)*80-half*step, z0=Math.round(z/80)*80-half*step
    if(roads===data && water===rivers) move((x0-left)/step,(z0-top)/step)
    else move(size,size)
    roads=data
    water=rivers
    left=x0
    top=z0
    const right=left+2*half*step, bottom=top+2*half*step
    const ix=field(left), iz=field(top)
    for (let i=ix-1;i<=field(right)+1;i++) for (let j=iz-1;j<=field(bottom)+1;j++) {
      // Ignore fully preserved sectors with a halo for neighbouring plots.
      if ((i-2)*80>=left+west*step && (i+3)*80<left+east*step &&
          (j-2)*80>=top+north*step && (j+3)*80<top+south*step) continue
      const block=data.tiles[sector(i,j)]
      if (!block) continue
      for (const [a,b,u,v,w,kind,name] of block[1]) {
        border(a*.01-left,b*.01-top,u*.01-left,v*.01-top,w*.005+(kind===3?1.1:3.4))
        // Serviced plots along Vial A–F are still vacant industrial sites.
        if (data.names[name]?.startsWith('Calle Vial '))
          plot(min(a,u)*.01-left,min(b,v)*.01-top,max(a,u)*.01-left,max(b,v)*.01-top,42)
      }
      for (const shell of block[0]) {
        const ring=shell[6]
        let x=Infinity,z=Infinity,u=-Infinity,v=-Infinity
        for(let k=0;k<ring.length;k+=2) {
          x=min(x,ring[k]); z=min(z,ring[k+1]); u=max(u,ring[k]); v=max(v,ring[k+1])
        }
        // Yard, apron and any undeveloped strip between adjacent houses.
        plot(x*.01-left,z*.01-top,u*.01-left,v*.01-top,15)
      }
    }
    for (const {at:[u,v]} of data.plazas) plot(u-left,v-top,u-left,v-top,65)
    // Keep the forecourts between the clinic, shops and washing bays clear.
    plot(3044-left,137-top,3103-left,349-top,10)
    plot(3052-left,412-top,3096-left,464-top,8)

    // The local stream replaces part of the coarse valley centre line.
    // The grass extends at least 7 m beyond the lip of either bank.
    if (right>channelStart-45 && left<channelEnd+45 && top<525 && bottom>341) {
      for (let u=channelStart;u<channelEnd;u+=step) {
        const v=min(channelEnd,u+step)
        border(u-left,streamZ(u)-top,v-left,streamZ(v)-top,4.45+7)
      }
    }
    if (!rivers) return true
    for (const [name,kind,width,path] of rivers.rows) {
      if (kind>=4) continue
      const inset=width*.05+7
      for (let k=2;k<path.length;k+=2) {
        const x=path[k-2]*.1,z=path[k-1]*.1,u=path[k]*.1,v=path[k+1]*.1
        if (min(x,u)>right+inset+clear || max(x,u)<left-inset-clear ||
            min(z,v)>bottom+inset+clear || max(z,v)<top-inset-clear) continue
        if (width===31 && x>=2613.49 && x<=channelEnd+.01 && z>380 && z<523 &&
          u>=2613.49 && u<=channelEnd+.01 && rivers.names[name]==='Arroyo de las Cabrillas') continue
        border(x-left,z-top,u-left,v-top,inset)
      }
    }
    for (const [,ring] of rivers.lakes) {
      // Keep dry basins clear as well as shorelines. Scanline pairs
      // retain the actual inlets of concave lakes without using a box.
      let minZ=Infinity,maxZ=-Infinity,minX=Infinity,maxX=-Infinity
      for(let k=0;k<ring.length;k+=2) {
        minZ=min(minZ,ring[k+1]); maxZ=max(maxZ,ring[k+1])
        minX=min(minX,ring[k]); maxX=max(maxX,ring[k])
      }
      if(minX*.1>right+20 || maxX*.1<left-20 || minZ*.1>bottom+20 || maxZ*.1<top-20) continue
      if(maxZ-minZ>140 && maxX-minX>140) {
        const end=hi(maxZ*.1-top)
        for(let row=lo(minZ*.1-top);row<=end;row++) {
          const crossings:number[]=[]
          const z=(top+row*step)*10
          for(let k=0,j=ring.length-2;k<ring.length;j=k,k+=2) {
            const a=ring[j+1],b=ring[k+1]
            if ((z>a)!==(z>b)) crossings.push((ring[j]+(ring[k]-ring[j])*(z-a)/(b-a))*.1-left)
          }
          crossings.sort((a,b)=>a-b)
          for(let j=1;j<crossings.length;j+=2) {
            if(crossings[j]<0 || crossings[j-1]>right-left) continue
            edges.fill(-7,row*size+lo(crossings[j-1]),row*size+hi(crossings[j])+1)
          }
        }
      }
      for(let k=0,j=ring.length-2;k<ring.length;j=k,k+=2) {
        const x=ring[j]*.1,z=ring[j+1]*.1,u=ring[k]*.1,v=ring[k+1]*.1
        if (min(x,u)>right+32 || max(x,u)<left-32 || min(z,v)>bottom+32 || max(z,v)<top-32) continue
        border(x-left,z-top,u-left,v-top,7)
      }
    }
    return true
  }
  const index=(x:number,z:number) => clamp(Math.round((z-top)/step))*size+clamp(Math.round((x-left)/step))
  return {fill,edges,plots,index}
}

export function bindFields(mesh: T.Mesh) {
  const pos=mesh.geometry.getAttribute('position'), ref=mesh.geometry.getAttribute('surfaceRef')
  const margins=fieldMargins()
  let prevX=Infinity, prevZ=Infinity
  return ()=>{
    const {x,z}=mesh.position
    if (x>-240 && x<0 && abs(z)<680) return
    const data=valleyReady()
    if(!data) return
    const changed=margins.fill(x,z,data,riversReady())
    if(!changed && x===prevX && z===prevZ) return
    prevX=x
    prevZ=z
    for (let i=0;i<pos.count;i++) {
      const k=margins.index(x+pos.getX(i),z+pos.getZ(i))
      ref.setXY(i,margins.edges[k],margins.plots[k])
    }
    ref.needsUpdate=true
  }
}

/** Field edges are in metres, held fixed in the world through ring changes.
 * February views across Cabrillas place the ochre run between a meadow on
 * Manuel Piñero's side and fresh rows to the north-east. Remaining plots
 * are procedural, clipped against the same roads and banks as the player.
 */
export const fieldShader = `
vec3 vegasField(vec2 ground,vec2 margins,float fleck,float rain,out vec2 tilt){
  vec2 foot=fwidth(ground);
  float pixel=length(foot);
  float clodAA=1.-smoothstep(.012,.065,pixel);
  vec2 across=vec2(.777146,-.629320);
  vec2 along=vec2(-.629320,-.777146);
  vec2 delta=ground-vec2(2810.356,439.99);
  vec2 q=vec2(dot(delta,across),dot(delta,along));
  vec2 ripple=sin(q*.068+q.yx*.035);
  vec2 wave=sin(q*.021-q.yx*.008);
  float coarse=dot(wave,vec2(.067,.041))+dot(ripple,vec2(.032,.024));
  float grit=pigmentChip(floor(q*22.));
  float clay=clodAA*(grit-.5);
  float gritAA=1.-smoothstep(.054,.208,pixel);
  float tuft=(pigmentChip(floor(q*5.7+clay))-.5)*gritAA;
  float uneven=.33*tuft+.53*clay+.48*(fleck-.5);

  // Offset, unequal lengths and independent plough directions. Bent
  // boundaries follow the shoulders but furrows stay straight between them.
  float belt=(q.y+.166*q.x+7.*wave.x+1.63*ripple.y)/151.;
  float seed=pigmentChip(vec2(floor(belt),31.));
  float span=66.+68.*seed;
  float panel=(q.x+q.y*(.24-.49*seed)+3.36*wave.y+seed*357.)/span;
  float key=pigmentChip(floor(vec2(panel,belt)));
  vec2 internal=(.5-abs(fract(vec2(panel,belt))-.5))*vec2(span,151.);
  float rim=min(internal.x,internal.y);
  float furrow=step(.24,key);
  float sown=step(.56,key);
  vec2 axis=normalize(across+(.6-seed)*along);
  if(key>.76)axis=vec2(-axis.y,axis.x);
  float fieldTone=key;
  if(q.y> -14. && q.y<162. && q.x> -154. && q.x<107.){
    float edge=q.x+.32*ripple.y;
    float rimSide=min(abs(edge+59.),abs(edge-15.));
    rim=min(rimSide,min(min(q.y+14.,162.-q.y),min(q.x+154.,107.-q.x)));
    axis=across;
    furrow=step(-59.,edge);
    sown=step(15.,edge);
    fieldTone=.44+.34*sown;
  }
  float dither=.34*uneven+.16*ripple.x;
  float lip=min(margins.x-2.7,margins.y-1.6);
  float planted=smoothstep(.35,3.8,lip+dither)*smoothstep(.51,2.4,rim+dither)*furrow;
  float urban=1.-smoothstep(-2.,8.,margins.y);
  float hedge=1.-smoothstep(.46,2.43,rim+dither);
  vec3 meadow=mix(vec3(.108,.151,.041),vec3(.236,.282,.076),clamp(.47+coarse*2.7+uneven,0.,1.));
  meadow*=1.-.216*hedge;
  vec3 fallow=mix(vec3(.251,.191,.121),vec3(.362,.313,.228),.5+coarse*2.);
  vec3 verge=mix(meadow,fallow,urban);

  // A pair of compressed wheel lines every twelve passes. Filter the
  // row profile and its normal together before their width hits a pixel.
  float spacing=.438+.23*fieldTone;
  float stripe=dot(ground-vec2(2750.,410.),axis)/spacing+.064*ripple.y;
  float aa=dot(foot,abs(axis))/spacing;
  float detail=1.-smoothstep(.15,.55,aa);
  float phase=6.2831853*(stripe+.081*tuft+.035*clay);
  vec2 ridge=vec2(cos(phase),sin(phase))*detail;
  float wheel=abs(abs(fract(stripe/12.)-.5)-.121);
  float press=(1.-smoothstep(.009,.027,wheel))*(1.-smoothstep(.32,1.3,aa));
  float crop=smoothstep(-.03,.82,ridge.x+tuft*.39);
  vec3 loam=mix(vec3(.255,.145,.076),vec3(.399,.267,.151),fieldTone);
  loam*=1.+ridge.x*.168+clay*.19-.218*press;
  vec3 leaf=mix(vec3(.198,.271,.068),vec3(.355,.464,.122),crop);
  vec3 sprout=mix(leaf,mix(loam,leaf,crop),detail*.83);
  vec3 earth=mix(loam,sprout,sown*(1.-.79*press));
  tilt=axis*ridge.y*planted*.316+vec2(clay,tuft)*.114;
  return mix(verge,earth,planted)*(1.+coarse+.53*uneven)*(1.-rain*(.19+.108*planted));
}
`
