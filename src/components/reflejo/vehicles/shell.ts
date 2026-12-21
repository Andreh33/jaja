import {BufferAttribute,BufferGeometry,Color,MeshBasicMaterial, MeshStandardMaterial,Vector3} from 'three'
import {Workshop} from '../../district/studio'
import {Coachwork} from '../../district/vehicles-kit'
import {body,dimensions,type Finishes} from '../../district/vehicles-body'
import {badges} from '../../district/vehicles-markings'
import {lights} from '../../district/vehicles-optics'
import {fittings} from '../../district/vehicles-details'
import {ink,signature} from './ink'
import {frameBoxes,type Body,type Envelope,type Shell} from './bounds'

/**
 * Make independently breakable, indexed skins out of the original
 * Distrito parametric surfaces. All trim colours are baked per vertex.
 * A given paint family takes one instanced draw per part, irrespective of
 * the number of badges, headlight rings, shut lines or chrome mouldings.
 */
class Panel {
 points:number[]=[]
 normals:number[]=[]
 tint:number[]=[]
 index:number[]=[]
 build([x0,y0,z0,x1,y1,z1]:Envelope){
  const n=new Vector3()
  const pos=new Float32Array(this.points.length)
  const norm=new Int16Array(pos.length)
  const colors=new Uint8Array(pos.length)
  const w=x1-x0,h=y1-y0,d=z1-z0
  for(let i=0;i<pos.length;i+=3){
   pos[i]=(-this.points[i+2]-x0)/w-.5
   pos[i+1]=(this.points[i+1]-y0)/h-.5
   pos[i+2]=(this.points[i]-z0)/d-.5
   n.set(-this.normals[i+2]*w,this.normals[i+1]*h,this.normals[i]*d)
   if(n.lengthSq()<1e-10)n.set(Math.sign(pos[i])||1,0,0)
   n.normalize().multiplyScalar(32767).round().toArray(norm,i)
   for(let k=i;k<i+3;k++)colors[k]=Math.min(255,Math.round(this.tint[k]*255))
  }
  const geo=new BufferGeometry()
  geo.setAttribute('position',new BufferAttribute(pos,3))
  geo.setAttribute('normal',new BufferAttribute(norm,3,true))
  geo.setAttribute('color',new BufferAttribute(colors,3,true))
  geo.setIndex(this.index)
  return geo
 }
}

function cut(model:Body){
 const m=dimensions(model==='golf'?'agora':'autosrs')
 const w=new Workshop()
 const c=new Coachwork(w,'distrito')
 const enamel=c.paint('enamel',m.golf?'#f2f4f4':'#24292f',.28,.19)
 const smoked=c.paint('smoke','#ffffff',.1,.2)
 const trim=c.paint('trim','#ffffff',.1,.41)
 const gloss=c.paint('gloss','#14191e',.1,.21)
 const lamp=new MeshStandardMaterial({color:'#e4faff'})
 const red=new MeshStandardMaterial({color:'#ef0b21'})
 const signal=new MeshBasicMaterial({color:'#ff9d43'})
 const reverse=new MeshBasicMaterial({color:'#ebf8ff'})
 const f:Finishes={shell:enamel,glass:smoked,dark:trim,trim,bright:trim,gloss,lamp,led:lamp,signal,reverse,red,stop:red}
 body(c,m,f,false)
 fittings(c,m,f,false)
 badges(c,m,f,true)
 if(!m.golf)signature(c,m,trim)
 lights(c,m,f,false)
 const wrap=c.paint('ink','#ffffff',.13,.37)
 if(m.golf)ink(c,m,wrap)
 const panels=new Map<Shell,Panel>()
 for(const [mat,b] of c.batches){
  if(mat.transparent)continue
  const tint='color' in mat&&mat.color instanceof Color?mat.color:new Color()
  const {indices,position:p,normal,color}=b
  const mapping=new Map<Shell,Int32Array>()
  for(let i=0;i<indices.length;i+=3){
   const a=indices[i]*3,j=indices[i+1]*3,k=indices[i+2]*3
   const x=(p[a]+p[j]+p[k])/3,y=(p[a+1]+p[j+1]+p[k+1])/3
   const mirror=y>.98&&x>.38&&x<1.01&&Math.abs((p[a+2]+p[j+2]+p[k+2])/3)>1.011
   const part:Shell=mat===wrap?'golf-wrap':model+'-'+(
    mat===smoked?'windows':y>1.125||mirror?'cabin':x>1.836?'front':x< -1.834?'rear':'skin'
   ) as Shell
   let panel=panels.get(part)
   if(!panel){panel=new Panel();panels.set(part,panel)}
   let table=mapping.get(part)
   if(!table){table=new Int32Array(p.length/3).fill(-1);mapping.set(part,table)}
   for(let t=i;t<i+3;t++){
    const vert=indices[t]
    const n=vert*3
    if(table[vert]===-1){
     table[vert]=panel.points.length/3
     panel.points.push(p[n],p[n+1],p[n+2])
     panel.normals.push(normal[n],normal[n+1],normal[n+2])
     panel.tint.push(color[n]*tint.r,color[n+1]*tint.g,color[n+2]*tint.b)
    }
    panel.index.push(table[vert])
   }
  }
 }
 for(const light of [lamp,red,signal,reverse])light.dispose()
 w.dispose()
 for(const [name,panel] of panels)fresh.set(name,panel.build(frameBoxes[name]))
}

// Geometry is only cached while structures() sets up this scene. The
// renderer owns each buffer from then on, including disposal on route exit.
const fresh=new Map<Shell,BufferGeometry>()
export function panelShape(name:string){
 if(!Object.hasOwn(frameBoxes,name))return
 const shape=name as Shell
 if(!fresh.has(shape)){
  cut(name.startsWith('golf')?'golf':'kuga')
  queueMicrotask(()=>fresh.clear())
 }
 const geo=fresh.get(shape)!
 fresh.delete(shape)
 return geo
}
