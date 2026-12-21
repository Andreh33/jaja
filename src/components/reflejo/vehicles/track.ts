import {waterAt} from '../geography'
import {DynamicDrawUsage,MathUtils,InstancedMesh,Matrix4,PlaneGeometry,ShaderMaterial,type Scene} from 'three'
import {sea,type Piece,type Ground} from '../ground'

/** Tyre contact is only a few centimetres across. Project a tight patch
 * onto the local pavement independently of the larger directional shadow.
 * Separate wheel centres avoid projecting anything through a broken axle. */
export function tyreContact(scene:Scene,ground:Ground,tyres:Piece[]){
 if(!tyres.length)return
 const geometry=new PlaneGeometry(1,1)
 const material=new ShaderMaterial({
   transparent:true,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1,
   vertexShader:`
    varying vec2 offset;
    varying float opacity;
    void main(){
      offset=uv*2.-1.;
      opacity=instanceMatrix[2].y;
      gl_Position=projectionMatrix*modelViewMatrix*instanceMatrix*vec4(position,1.);
    }`,
   fragmentShader:`
    varying vec2 offset;
    varying float opacity;
    void main(){
      vec2 p=offset*offset;
      float shade=exp(-4.9*(p.x+p.y));
      float contact=exp(-27.*p.x*p.x-18.*p.y);
      gl_FragColor=vec4(.008,.009,.012,(.39*shade+.52*contact)*opacity);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`
 })
 const mesh=new InstancedMesh(geometry,material,tyres.length)
 mesh.name='Contacto · Neumáticos'
 mesh.instanceMatrix.setUsage(DynamicDrawUsage)
 mesh.renderOrder=-2
 scene.add(mesh)
 const m=new Matrix4()
 const ids=new Map(tyres.map((tyre,index)=>[tyre.id,index]))
 const hide=new Matrix4().makeScale(.0001,.0001,.0001).setPosition(0,-510,0)
 function stamp(owner:Piece,matrix?:Matrix4){
  const i=ids.get(owner.id)
  if(i===undefined)return
  let value=hide
  let contact=0
  if(matrix){
   const e=matrix.elements
   const x=e[12],z=e[14]
   const floor=ground.surfaceHeight(x,z,ground.floor(x,z,e[13]))
   const delta=e[13]-owner.part.w*.5-floor
   if((floor>sea||!waterAt(x,z))&&Math.abs(delta)<.31){
    contact=(1-MathUtils.smoothstep(Math.abs(delta),.024,.084))*(delta+.009)
    const norm=Math.hypot(e[4],e[6])||1
    const a=e[4]/norm,b=e[6]/norm
    const strength=1-Math.max(0,Math.abs(delta)-.027)/.283
    const w=owner.part.h*(2.25-strength*.26)
    const l=owner.part.w*(1.9-strength*.66)
    value=m.set(a*w,b*l,0,x, 0,0,strength,floor+.003, b*w,-a*l,0,z, 0,0,0,1)
   }
  }
  mesh.setMatrixAt(i,value)
  mesh.instanceMatrix.needsUpdate=true
  mesh.boundingSphere=null
  return contact
 }
 for(const tyre of tyres)stamp(tyre,tyre.dead?undefined:tyre.matrix)
 return {
   stamp,
   dispose(){mesh.removeFromParent();mesh.dispose();geometry.dispose();material.dispose();ids.clear()}
 }
}
