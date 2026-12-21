import {CanvasTexture,LinearMipmapLinearFilter,RepeatWrapping,type Material} from 'three'

/** One shared height field. Each sidewall has its own reading direction,
 * so the same mesh can be installed left or right without mirroring text. */
function relief(){
 const c=document.createElement('canvas')
 c.width=2048
 c.height=512
 const g=c.getContext('2d')!
 g.fillStyle='#777'
 g.fillRect(0,0,c.width,c.height)
 g.textAlign='center'
 g.textBaseline='middle'
 for(const side of [-1,1]){
  g.save()
  if(side===-1){
   g.translate(c.width,c.height)
   g.rotate(Math.PI)
  }
  g.fillStyle='#292929'
  for(const z of [8,29,81,101,156,217])g.fillRect(0,z,c.width,z>150?10:2)
  g.fillStyle='#aaa'
  for(const z of [13,26,84,104])g.fillRect(0,z,c.width,1)
  g.save()
  g.translate(0,110);g.scale(1,-1)
  g.font='800 24px Arial'
  for(let i=0;i<4;i++){
   const x=512*i
   g.fillStyle='#ececec'
   g.fillText(['RADIAL   •   TUBELESS','XL    /    M + S','ROAD     SPORT','TWI    65   2A'][i],x+256,55)
   g.fillStyle='#b8b8b8'
   for(let j=0;j<7;j++){
    const a=x+69+8*j
    g.beginPath();g.moveTo(a,39);g.lineTo(a+4,39);g.lineTo(a-4,71);g.lineTo(a-8,71);g.fill()
   }
   g.beginPath();g.moveTo(x+412,44);g.lineTo(x+422,67);g.lineTo(x+402,67);g.fill()
   for(let j=0;j<4;j++)g.fillRect(x+404+17*j,70,10,2)
  }
  g.restore()
  g.fillStyle='#515151'
  for(let j=0;j<328;j++)g.fillRect(j*c.width/328,13,2,11)
  g.lineJoin='round'
  for(let j=-1;j<66;j++){
   const x=32*j+(side>0?4:14)
   g.strokeStyle='#151515'
   g.lineWidth=5
   g.beginPath();g.moveTo(x,111);g.lineTo(x+1.6,129);g.lineTo(x+9,159);g.stroke()
   g.lineWidth=4
   g.beginPath();g.moveTo(x+1,167);g.lineTo(x+15,189);g.lineTo(x+17,221);g.stroke()
   g.lineWidth=2
   g.beginPath();g.moveTo(x+18,125);g.lineTo(x+23,151);g.moveTo(x+16,164);g.lineTo(x+26,195);g.stroke()
   g.beginPath();g.moveTo(x+4,226);g.lineTo(x+13,241);g.lineTo(x+17,250);g.stroke()
  }
  g.restore()
 }
 const texture=new CanvasTexture(c)
 texture.wrapS=RepeatWrapping
 texture.anisotropy=4
 texture.minFilter=LinearMipmapLinearFilter
 texture.flipY=false
 return texture
}

export function radial(base:Material){
 if(typeof document==='undefined')return
 const texture=relief()
 const mat=base.clone()
 mat.customProgramCacheKey=()=>base.customProgramCacheKey()+'-radial'
 mat.onBeforeCompile=(shader,renderer)=>{
  base.onBeforeCompile(shader,renderer)
  shader.uniforms.tread={value:texture}
  shader.vertexShader='attribute float pressure; varying vec2 treadUV;\n'+shader.vertexShader.replace('#include <begin_vertex>', `
   #include <begin_vertex>
   treadUV=uv;
   // Contact flattens the footprint, with a slight bulge near the bead.
   // Transform the road normal into local tyre space; this remains valid
   // while the wheel turns and the suspension moves under a load.
   vec3 size=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
   vec3 up=vec3(instanceMatrix[0].y,instanceMatrix[1].y,instanceMatrix[2].y);
   float lift=dot(up,position)+.5*size.x;
   float footprint=1.-smoothstep(.0,.171*size.x,lift);
   float pushing=smoothstep(.0001,.004,abs(pressure));
   float flatten=max(0.,.009-lift);
   float sink=footprint*pressure-flatten*pushing;
   transformed-=up/max(size*size,vec3(.000001))*sink;
   transformed.y*=1.+pushing*.036*footprint;
  `)
  shader.fragmentShader='varying vec2 treadUV; uniform sampler2D tread;\n'+shader.fragmentShader
   .replace('#include <normal_fragment_maps>',`
    #include <normal_fragment_maps>
    float pattern=texture(tread,treadUV).r-.467;
    float sidewall=1.-smoothstep(.15,.26,min(treadUV.y,1.-treadUV.y));
    float falloff=1.-smoothstep(3.,16.,length(vViewPosition));
    float relief=pattern*mix(.0031,.00164,sidewall);
    normal=normalize(mix(normal,microNormal(-vViewPosition,normal,relief),falloff));
    diffuseColor.rgb*=1.+pattern*falloff*1.45;
    roughnessFactor=.715-.09*pattern;
   `)
 }
 return {material:mat,dispose(){mat.dispose();texture.dispose()}}
}
