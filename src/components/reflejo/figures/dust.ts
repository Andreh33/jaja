import * as T from 'three'
import {clamp} from '../ground'

const capacity=164
function fleck(){
 return {p:new T.Vector3(),v:new T.Vector3(),age:0,life:0,r:0,alpha:0,color:new T.Color()}
}

/** Fracture dust has a short lift, turbulent drag and slower settling. A single reusable point cloud. */
export function dust(scene:T.Scene){
 const motes=Array.from({length:capacity},fleck)
 const g=new T.BufferGeometry()
 const position=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const color=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 const grain=new T.BufferAttribute(new Float32Array(capacity*3),3).setUsage(T.DynamicDrawUsage)
 g.setAttribute('position',position)
 g.setAttribute('color',color)
 g.setAttribute('grain',grain)
 const mat=new T.PointsMaterial({vertexColors:true,transparent:true,opacity:.8,depthWrite:false,size:1})
 mat.customProgramCacheKey=()=> 'fine-dust-1'
 mat.onBeforeCompile=s=>{
   s.vertexShader='attribute vec3 grain; varying vec2 cloud;\n'+s.vertexShader.replace('#include <logdepthbuf_vertex>',`
     #include <logdepthbuf_vertex>
     gl_PointSize=clamp(gl_PointSize*grain.x*abs(projectionMatrix[1][1]),1.,188.);
     cloud=grain.yz;
   `)
   s.fragmentShader=`
     varying vec2 cloud;
     float quartz(vec2 p){
       vec3 h=fract(p.xyx*.1031);
       h+=dot(h,h.yzx+33.33);
       return fract((h.x+h.y)*h.z);
     }
     float aerosol(vec2 p){
       vec2 i=floor(p);
       vec2 f=fract(p);
       f=f*f*(3.-2.*f);
       return mix(mix(quartz(i),quartz(i+vec2(1.,0.)),f.x),
         mix(quartz(i+vec2(0.,1.)),quartz(i+vec2(1.)),f.x),f.y);
     }
   `+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     vec2 cell=gl_PointCoord*2.-1.;
     float d=dot(cell,cell);
     if(d>1.) discard;
     float plume=aerosol(cell*2.7+cloud.y);
     float particulate=quartz(floor(cell*54.+cloud.y));
     float alpha=cloud.x*(1.-d)*(.23+.94*plume+.33*particulate);
     diffuseColor.a*=min(.62,alpha);
     diffuseColor.rgb*=.87+.23*plume;
   `)
 }
 const cloud=new T.Points(g,mat)
 cloud.frustumCulled=false
 cloud.name='Polvo mineral'
 cloud.visible=false
 cloud.renderOrder=2
 scene.add(cloud)
 let cursor=0,last=-1,volume=0
 const warm=new T.Color('#dac6a8')
 return {
  puff(center:T.Vector3,energy:number,tone:T.Color,time:number,strength:number){
    if(strength<.17)return
    if(time-last>.035){volume=0;last=time}
    if(volume>=25)return
    const n=Math.min(25-volume,2+Math.floor(strength*energy*7))
    volume+=n
    for(let i=0;i<n;i++){
      const m=motes[cursor++%capacity],phase=cursor*2.39996323
      const u=.5+.5*Math.sin(phase*3.1)
      const r=.1+.39*energy*u
      m.p.copy(center)
      m.p.y=Math.max(m.p.y+.12,.09)
      m.p.x+=r*Math.cos(phase)
      m.p.z+=r*Math.sin(phase)
      m.v.set(Math.cos(phase)*2.1,.42+u*1.72,Math.sin(phase)*2.1).multiplyScalar(.69+.72*energy)
      m.age=0;m.life=.77+strength*.74+u*.44
      m.r=(.54+u*1.07)*(.61+energy*.91)
      m.alpha=strength*(.37+.39*energy)
      m.color.copy(tone).lerp(warm,.43+u*.19)
    }
  },
  update(dt:number,time:number){
    let n=0
    const drag=Math.exp(-dt*3.2)
    for(let i=0;i<motes.length;i++){
      const m=motes[i]
      if(m.age>=m.life)continue
      m.age+=dt
      if(m.age>=m.life)continue
      const u=clamp(m.age/m.life,0,1)
      m.p.addScaledVector(m.v,dt)
      m.v.multiplyScalar(drag)
      m.v.y+=dt*(.93-1.6*u)
      m.v.x+=dt*(.52+.42*Math.cos(i+time*2.4))
      m.v.z+=dt*.23*Math.sin(i+time)
      position.setXYZ(n,m.p.x,m.p.y,m.p.z)
      color.setXYZ(n,m.color.r,m.color.g,m.color.b)
      grain.setXYZ(n,m.r*(.18+1.38*Math.sqrt(u)),m.alpha*(1-u)**1.37*Math.min(1,u*19),i+u*.51)
      n++
    }
    cloud.visible=n>0
    g.setDrawRange(0,n)
    if(n){position.needsUpdate=color.needsUpdate=grain.needsUpdate=true}
  },
  clear(){
    for(const m of motes)m.life=0
    cloud.visible=false;g.setDrawRange(0,0);cursor=volume=0;last=-1
  },
  dispose(){
    cloud.removeFromParent()
    g.dispose();mat.dispose()
  }
 }
}
