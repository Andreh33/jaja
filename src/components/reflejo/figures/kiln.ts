import {shelter} from './shelter'
import {fibreSurface,moisture,visorFinish} from './maritime'
import * as T from 'three'

/** Surface presets, packed into one normalized material attribute. */
export const enamel=0, metal=1, rubber=2, glass=3, lamp=4, charge=5, energy=6, paper=7
export const cloth=8,leather=9,carbon=10,reflector=11,webbing=12,chrome=13,shield=14
const finish=[
  [.27,.09,0,0], [.29,.74,0,0], [.79,.05,0,0],
  [.14,.27,.012,0], [.24,.12,.95,0], [.21,.27,.06,.42],[.2,.1,.06,1],[.73,.02,.025,0],
  [.82,0,0,0],[.48,.06,0,0],[.32,.37,0,0],[.24,.43,.115,0],[.73,.18,0,0],[.255,.91,0,0],[.119,.64,.019,0]
]
export const ink='#102737',joint='#1a3540',ivory='#ffefd2',brass='#e7a248',gold='#ffd581',lens='#092030',aqua='#8df8eb'
export const H=Math.PI/2, TAU=2*Math.PI
type Point=[number,number,number]
// Y, horizontal radii, optional X and Z centreline offsets, seam skew.
type Row=[number,number,number,number?,number?,number?]
const zero: Point=[0,0,0]
const power=(v:number,n:number)=>Math.sign(v)*Math.pow(Math.abs(v),n)

/** The cloth lining stays dark after the outer water film runs off.
 * Accumulation and drying are exponential in real time, independent of FPS. */
export function dampness(weather:T.Vector3,dt:number,time:number,rain=0,swim=false){
 const target=swim?1:T.MathUtils.clamp(rain,0,1)
 const d=Math.max(0,dt)
 weather.x=T.MathUtils.damp(weather.x,target,swim?8.23:target>weather.x?.519:.121,d)
 weather.y=T.MathUtils.damp(weather.y,target,swim?11.2:target>weather.y?2.36:.357,d)
 weather.z=time
}

function coating(lumen?:T.Texture){
  const m=new T.MeshStandardMaterial({vertexColors:true, roughness:1})
  const humidity={value:new T.Vector3()}
  const pulse={value:0}, tint={value:new T.Color(aqua)}
  if(lumen)m.defines={...m.defines,FIELD_CEILING:1}
  m.customProgramCacheKey=()=> 'expedition-v5'
  m.onBeforeCompile=s=>{
    if(lumen)s.uniforms.fieldCeiling={value:lumen}
    s.uniforms.humidity=humidity
    s.uniforms.uPower=pulse
    s.uniforms.uSignal=tint
    s.vertexShader='attribute vec4 glaze; varying vec4 vGlaze; varying vec3 vClay;\n'+s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\n vGlaze=glaze; vClay=position;')
    s.fragmentShader=`
      ${shelter}
      varying vec4 vGlaze;
      varying vec3 vClay;
      uniform float uPower;
      uniform vec3 humidity;
      uniform vec3 uSignal;

      // Object-space textile thread and hide grain persist while the joints move.
      float grain(vec3 uv) {
        vec3 p=fract(uv*.1031);
        p+=dot(p,p.zyx+31.32);
        return fract((p.x+p.y)*p.z);
      }

      // Local-space value noise fades before the thread falls below a pixel.
      float pebble(vec3 x){
        vec3 a=floor(x);
        vec3 q=fract(x); q=q*q*(3.-2.*q);
        return mix(
          mix(mix(grain(a),grain(a+vec3(1.,0.,0.)),q.x),
              mix(grain(a+vec3(0.,1.,0.)),grain(a+vec3(1.,1.,0.)),q.x),q.y),
          mix(mix(grain(a+vec3(0.,0.,1.)),grain(a+vec3(1.,0.,1.)),q.x),
              mix(grain(a+vec3(0.,1.,1.)),grain(a+vec3(1.)),q.x),q.y),q.z)-.5;
      }

      // Surface-gradient bump mapping. Tangents are recovered from position
      // derivatives so the grain remains continuous around elbows and fingers.
      vec3 textureNormal(vec3 N,vec3 p,float height){
        vec3 a=dFdx(p),b=dFdy(p);
        vec3 s=cross(b,N),t=cross(N,a);
        float det=dot(a,s);
        vec3 gradient=dFdx(height)*s+dFdy(height)*t;
        return normalize(N-clamp(sign(det)*gradient/max(abs(det),1.e-10),vec3(-.25),vec3(.25)));
      }
    `+s.fragmentShader.replace(
      '#include <metalnessmap_fragment>',
      `#include <metalnessmap_fragment>
      metalnessFactor=vGlaze.g;
      roughnessFactor=vGlaze.r;
      totalEmissiveRadiance=diffuseColor.rgb*vGlaze.b + uSignal*(uPower*vGlaze.a*2.15);
      float cloth=step(.803,roughnessFactor);
      float strap=1.-step(.012,abs(metalnessFactor-.18));
      float carbon=1.-step(.012,abs(metalnessFactor-.37));
      float leather=1.-step(.006,abs(metalnessFactor-.06));
      float chrome=step(.657,metalnessFactor);
      float visor=1.-step(.008,abs(roughnessFactor-.119));
      float lens=1.-step(.01,abs(roughnessFactor-.14));
      float paint=1.-step(.012,abs(metalnessFactor-.09));
      vec3 uvw=vClay*320.;
      float pixel=max(length(fwidth(uvw)),.001);
      float r=grain(floor(uvw));
      float noise=r-.5;
      float detail=1.-smoothstep(.83,2.96,pixel);
      float ribs=sin(uvw.y*3.1+sin(uvw.x+uvw.z)*.36);
      float weave=cos((uvw.x-uvw.z)*3.1)*ribs;
      float hide=pebble(vClay*515.7);
      float stain=pebble(vClay*81.);
      float fibre=sin((uvw.z+uvw.x)*4.6-.41*ribs)*cos(uvw.y*5.7);
      float grainAmp=(.082*cloth+.048*paint+.057*carbon+.072*metalnessFactor)*noise+
        leather*(hide*.48+noise*.1)+stain*(leather*.174+carbon*.116+cloth*.119+strap*.142);
      float relief=.082*cloth*weave+.195*carbon*fibre+.163*strap*ribs+.021*chrome*weave;
      float spacing=1.-smoothstep(.75,2.1,pixel);
      float worn=pebble(vClay*21.)*(leather+carbon+cloth);
      float height=detail*(.00021*leather*hide+.000033*paint*noise+.000019*chrome*ribs+
             .000046*strap*ribs+.000046*cloth*weave+.000064*carbon*fibre)
             +.00024*stain*max(leather,cloth)+.00013*worn;
      vec3 p=abs(vClay);
      // Local contact occlusion on the base layers under the harness, collar and load belt.
      float textile=max(cloth,leather);
      float jacket=textile*smoothstep(.97,1.08,p.y)*(1.-smoothstep(1.38,1.48,p.y))*(1.-smoothstep(.143,.186,p.x));
      float strapLine=.09+(p.y-1.11)*.064;
      float behindWebbing=1.-smoothstep(.022,.048,abs(p.x-strapLine));
      float inCollar=1.-smoothstep(.072,.164,length(vec2(p.x,p.y-1.46)));
      float underPack=smoothstep(.05,.13,vClay.z);
      float belt=1.-smoothstep(.015,.096,abs(p.y-.984));
      float seam=1.-smoothstep(.004,.012,p.x);
      float insideLegs=(1.-smoothstep(.012,.079,p.x))*(1.-smoothstep(.876,.972,p.y))*smoothstep(.32,.821,p.y);
      float wrist=1.-smoothstep(.035,.106,abs(p.y-.856));
      float knee=1.-smoothstep(.056,.123,abs(p.y-.478));
      float limb=max(wrist*smoothstep(.15,.16,p.x),knee);
      ${fibreSurface}
      ${moisture}
      float darken=jacket*(behindWebbing*.28+inCollar*.53+underPack*.47+seam*.34)
                  +textile*(belt*.37+insideLegs*.49+limb*.29);
      float weaveGrid=step(.93,fract(uvw.x*.19+uvw.z*.21))+step(.935,fract(uvw.y*.194));
      float stitch=1.-smoothstep(.004,.021,abs(p.x-.082));
      #ifdef FIELD_GAUNTLET
        // The wrist closure, clock and webbing occlude the glover's hide.
        float throat=1.-smoothstep(.002,.013,abs(vClay.y+.038));
        float bezel=1.-smoothstep(.024,.035,length(vec2(vClay.x*1.02,vClay.y-.039)));
        float flex=1.-smoothstep(.0016,.008,abs(vClay.y-.116));
        float finger=1.-smoothstep(.0008,.0038,abs(mod(vClay.x+.044,.022)-.011));
        darken=(leather+strap*.37)*(.47*throat+bezel*.61*smoothstep(.011,.029,vClay.z)
                +flex*.29+finger*.21*smoothstep(.069,.085,vClay.y));
      #endif
      diffuseColor.rgb*=max(.25,1.-darken)+cloth*weaveGrid*.032*(1.-smoothstep(1.,4.,pixel))+strap*stitch*.035;
      diffuseColor.rgb*=1.+detail*grainAmp+spacing*relief+.082*worn;
      roughnessFactor=clamp(roughnessFactor+(detail*grainAmp+spacing*relief)*.36+.043*worn,.085,1.);
      `
    ).replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      normal=textureNormal(normal,-vViewPosition,height);
      vec3 eye=isOrthographic?vec3(0.,0.,1.):normalize(vViewPosition);
      float grazing=1.-clamp(dot(normal,eye),0.,1.);
      float rim=pow(grazing,2.);
      totalEmissiveRadiance+=vec3(.43,.62,.75)*rim*(.009+paint*.041+cloth*.022+strap*.019);
      totalEmissiveRadiance+=vec3(.081,.091,.102)*pow(rim,2.1)*(leather*.42+cloth*.3+strap*.28);
      diffuseColor.rgb*=1.-paint*.16*rim;
      #ifdef FIELD_GAUNTLET
        vec3 cool=vec3(.071,.083,.087);
        vec3 warm=vec3(.155,.085,.039);
        float bounce=max(0.,dot(normal,vec3(.32,-.68,.64)));
        float edgeLight=pow(max(0.,dot(normal,vec3(-.51,.819,.24))),4.);
        totalEmissiveRadiance+=(cool*edgeLight+warm*bounce*.61)*(.26*leather+.37*carbon+.18*cloth+.69*chrome);
      #endif
      // Watch crystal, camera and the frontal lens of the action light.
      if(lens>.5){
        vec3 ray=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float sky=smoothstep(-.085,.15,ray.y);
        float skyline=smoothstep(.03,.055,abs(ray.y-.058));
        float glare=smoothstep(.88,.996,dot(ray,normalize(vec3(.47,.36,-.73))));
        vec3 coating=mix(vec3(.088,.063,.045),vec3(.154,.234,.28),sky)*(.27+.73*skyline);
        totalEmissiveRadiance+=coating*(.29+.65*rim)+diffuseColor.rgb*(sky*.55+glare*.84);
      }
      vec3 roomPoint=cameraPosition-(vec4(vViewPosition,0.)*viewMatrix).xyz;
      float room=roofAt(roomPoint);
      vec3 glossRay=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
      vec3 indoor=reflectedRoom(roomPoint,glossRay);
      ${visorFinish}
      totalEmissiveRadiance+=indoor*room*(.138*visor+.072*chrome+.051*paint+.096*lens);
      `
    ).replace('#include <lights_fragment_end>',`
      #include <lights_fragment_end>
      reflectedLight.directSpecular*=1.-room*.812;
      reflectedLight.indirectSpecular*=1.-room*.617;
      reflectedLight.directDiffuse*=1.-room*.438;
      reflectedLight.indirectDiffuse+=room*diffuseColor.rgb*vec3(.117,.109,.084);
    `)
  }
  return {m,pulse,tint,weather:humidity.value}
}

/**
 * The moving pieces are rigid, so one bone per vertex suffices. Build the bind pose once in model
 * space with indexed normals, linear color and material data. Render as one mesh, including visor, pack, tools and gloves.
 */
export function workshop(compact=false){
 const bones:T.Bone[]=[]
 const rig=new T.Group()
 const positions:number[]=[],normals:number[]=[],colors:number[]=[],surfaces:number[]=[]
 const skin:number[]=[],weights:number[]=[],triangles:number[]=[]
 const c=new T.Color(), q=new T.Quaternion(),offset=new T.Vector3(),v=new T.Vector3(),rot=new T.Euler()

 function bone(parent:T.Object3D,name:string,x=0,y=0,z=0){
  const b=new T.Bone()
  b.name=name
  b.position.set(x,y,z)
  parent.add(b)
  bones.push(b)
  return b
 }

 /** Rings are wound around Y, from bottom to top. Adjacent rings give soft lathe normals. */
 function lathe(b:T.Bone,paint:string,f:number,at:Point,rows:Row[],turn:Point=zero,n=16,exponent=1,drape=0){
  // Dense tailoring only on cloth shells close enough to expose silhouette creases.
  if(drape>0&&!compact){
    const seam:Row[]=[]
    for(let i=0;i<rows.length;i++){
      const row=rows[i],next=rows[i+1]
      seam.push(row)
      if(!next||row[1]===0||next[1]===0)continue
      const count=Math.floor((next[0]-row[0])/.013)
      for(let j=1;j<=count;j++){
        const f=j/(count+1)
        const mix=(k:number)=>T.MathUtils.lerp(row[k]??0,next[k]??0,f)
        seam.push([mix(0),mix(1),mix(2),mix(3),mix(4),mix(5)])
      }
    }
    rows=seam
  }
  if(compact)n=n>=26?16:n>=16?10:n>=12?8:6
  const index=bones.indexOf(b)
  const start=positions.length/3
  let previous=0
  c.set(paint)
  const cr=Math.round(c.r*65535),cg=Math.round(c.g*65535),cb=Math.round(c.b*65535)
  const [rough,metal,glow,powerScale]=finish[f].map(v=>Math.round(v*255))
  q.setFromEuler(rot.set(...turn))
  b.getWorldPosition(offset)
  offset.x+=at[0];offset.y+=at[1];offset.z+=at[2]
  for(let j=0;j<rows.length;j++){
    const [y,rx,rz,ax=0,az=0,skew=0]=rows[j],before=rows[Math.max(j-1,0)],after=rows[Math.min(j+1,rows.length-1)]
    const rise=after[0]-before[0], dx=after[1]-before[1], dz=after[2]-before[2]
    const shiftX=(after[3]??0)-(before[3]??0),shiftZ=(after[4]??0)-(before[4]??0)
    const base=positions.length/3
    // Share the centre of each cap. A puck has only two poles, irrespective of its circumference.
    const count=rx===0 ? 1 : n
    for(let i=0;i<count;i++){
      const a=i*TAU/n, cx=Math.cos(a),sz=Math.sin(a)
      const xx=power(cx,exponent),zz=power(sz,exponent)
      let volume=0, dye=1
      if(drape&&rx>0){
        const {sin,cos}=Math
        const baseY=y+skew*zz
        const seed=index*.76
        const twist=sin(26*baseY+seed)*.72
        const phi=twist+a
        const hem=(1-Math.abs(zz))*.45+.55
        const grain=sin(7*phi+seed)*.42+sin(11*a+seed+27*baseY)*.25
        const lengthwise=34*baseY+cos(a+seed+baseY*.3)*1.76
        const ridge=sin(2.4*lengthwise+grain+cos(3*a)*1.92)
        const valleys=sin(3.21*lengthwise+cos(2*phi+seed)*1.41)
        const gather=Math.max(0,cos(lengthwise*.52+seed))**2
        const fold=grain*.34+(ridge*.52+valleys*.48)*(.48+gather*.84)
        volume=drape*hem*fold
        dye=.949+Math.min(.05,.074*fold)-Math.max(0,-fold)**2*.14
      }
      v.set(ax+xx*(rx+volume),y+skew*zz,az+zz*(rz+volume)).applyQuaternion(q).add(offset)
      positions.push(v.x,v.y,v.z)
      const nx=power(cx,2-exponent)*(rz||before[2]||after[2]), nz=power(sz,2-exponent)*(rx||before[1]||after[1])
      if(count===1)v.set(0,j ? 1 : -1,0)
      else {
        const height=rise+zz*((after[5]??0)-(before[5]??0))
        const ny=-nx*(xx*dx+shiftX)-nz*(zz*dz+shiftZ)
        v.set(nx*height,ny,nz*height-ny*skew/rz).normalize()
      }
      v.applyQuaternion(q)
      normals.push(Math.round(v.x*32767),Math.round(v.y*32767),Math.round(v.z*32767))
      colors.push(Math.round(cr*dye),Math.round(cg*dye),Math.round(cb*dye))
      surfaces.push(rough,metal,glow,powerScale)
      skin.push(index,0,0,0)
      weights.push(255,0,0,0)
    }
    if(j){
      for(let i=0;i<n;i++){
        const next=(i+1)%n
        if(before[1]) triangles.push(previous+i,rx?base+i:base,previous+next)
        if(rx) triangles.push(before[1]?previous+next:previous,base+i,base+next)
      }
    }
    previous=base
  }
  if(drape){
   // Find the limiting edge frame after fabric deformation, sharing normals at every seam.
   const radial=new T.Vector3(),along=new T.Vector3(),pivot=new T.Vector3()
   for(let j=1;j<rows.length-1;j++){
    const ring=start+1+(j-1)*n
    for(let i=0;i<n;i++){
      const lower=j===1?start:ring+i-n,upper=j===rows.length-2?ring+n:ring+i+n
      radial.fromArray(positions,(ring+(i+1)%n)*3).sub(pivot.fromArray(positions,(ring+(i+n-1)%n)*3))
      along.fromArray(positions,upper*3).sub(pivot.fromArray(positions,lower*3))
      along.cross(radial).normalize()
      const index=(ring+i)*3
      normals[index]=Math.round(along.x*32767)
      normals[index+1]=Math.round(along.y*32767)
      normals[index+2]=Math.round(along.z*32767)
    }
   }
  }
 }

 function oval(b:T.Bone,paint:string,f:number,at:Point,size:Point,turn:Point=zero,n=12,steps=6){
   const [x,y,z]=size
   if(compact)steps=4
   const rows: Row[]=[]
   for(let j=0;j<=steps;j++){
     const a=j*Math.PI/steps,r=j===0||j===steps?0:Math.sin(a)
     rows.push([-Math.cos(a)*y,r*x,r*z])
   }
   lathe(b,paint,f,at,rows,turn,n)
 }

 function puck(b:T.Bone,paint:string,f:number,at:Point,size:Point,turn:Point=zero,n=12,shape=1,bevel=.12){
   const [x,y,z]=size,r=Math.min(y*.68,Math.min(x,z)*bevel)
   if((compact&&n<18)||n<9){
    lathe(b,paint,f,at,[[-y,0,0],[-y,x,z],[y,x,z],[y,0,0]],turn,n,shape)
    return
   }
   lathe(b,paint,f,at,[
     [-y,0,0],[-y,x-r,z-r],[-y+r,x,z],[y-r,x,z],[y,x-r,z-r],[y,0,0],
   ],turn,n,shape)
 }

 function hoop(b:T.Bone,paint:string,f:number,at:Point,r:number,width:number,turn:Point=zero,n=20){
   const rows: Row[]=[]
   const steps=compact?4:6
   for(let j=0;j<=steps;j++){
     const a=j*TAU/steps, radius=r+width*Math.cos(a)
     rows.push([width*Math.sin(a),radius,radius])
   }
   lathe(b,paint,f,at,rows,turn,n)
 }

 /** A single origami facet, labelled from tip to fold. The reverse can carry a different print. */
 function sheet(b:T.Bone,paint:string,f:number,p:Point,r:Point,s:Point){
  b.getWorldPosition(offset)
  const base=positions.length/3, index=bones.indexOf(b)
  const normal=new T.Vector3().fromArray(r).sub(v.fromArray(p))
  normal.cross(new T.Vector3().fromArray(s).sub(v)).normalize()
  const values=finish[f].map(a=>Math.round(a*255))
  c.set(paint)
  for(const vertex of [p,r,s]){
    v.fromArray(vertex).add(offset)
    positions.push(v.x,v.y,v.z)
    normals.push(Math.round(normal.x*32767),Math.round(normal.y*32767),Math.round(normal.z*32767))
    colors.push(Math.round(c.r*65535),Math.round(c.g*65535),Math.round(c.b*65535))
    surfaces.push(...values)
    skin.push(index,0,0,0)
    weights.push(255,0,0,0)
  }
  triangles.push(base,base+1,base+2)
 }

 /** A shaped panel wound around the forward (-Z) side of a garment or helmet.
  * Columns span an arc, rows can tailor a non-horizontal seam at either edge.
  * Compute normals over the smooth surface, avoiding specular steps between facets. */
 function panel(b:T.Bone,paint:string,f:number,at:Point,n:number,rows:number,shape:(t:number,u:number)=>Point){
  if(compact)n=Math.max(4,n>>1)
  b.getWorldPosition(offset)
  const index=bones.indexOf(b)
  const values=finish[f].map(a=>Math.round(a*255))
  const tang=new T.Vector3(),bitang=new T.Vector3()
  c.set(paint)
  for(let j=0;j<=rows;j++){
   const u=j/rows
   for(let i=0;i<=n;i++){
     const t=2*i/n-1
     tang.fromArray(shape(t+.001,u)).sub(v.fromArray(shape(t-.001,u)))
     bitang.fromArray(shape(t,u+.001)).sub(v.fromArray(shape(t,u-.001)))
     bitang.cross(tang).normalize()
     v.fromArray(shape(t,u)).add(offset)
     positions.push(v.x+at[0],v.y+at[1],v.z+at[2])
     normals.push(Math.round(bitang.x*32767),Math.round(bitang.y*32767),Math.round(bitang.z*32767))
     colors.push(Math.round(c.r*65535),Math.round(c.g*65535),Math.round(c.b*65535))
     surfaces.push(...values)
     skin.push(index,0,0,0)
     weights.push(255,0,0,0)
     if(j&&i){
       const end=positions.length/3-1,row=end-n-1
       triangles.push(row-1,end-1,row,end-1,end,row)
     }
   }
  }
 }

 // Place a rod, load strap or hose on any 3D segment. Width and depth are half extents.
 function bar(b:T.Bone,paint:string,f:number,from:Point,to:Point,width:number,depth=width,flat=false){
   const dx=to[0]-from[0],dy=to[1]-from[1],dz=to[2]-from[2]
   const length=Math.hypot(dx,dy,dz)
   const turn:Point=[Math.atan2(dz,dy),0,Math.asin(-dx/length)]
   const at:Point=[from[0]+dx/2,from[1]+dy/2,from[2]+dz/2]
   lathe(b,paint,f,at,[[-length/2,0,0],[-length/2,width,depth],[length/2,width,depth],[length/2,0,0]],turn,8,flat?.31:1)
 }

 /** Stitch the two tones of a shell directly into its vertex colours.
  * The inset shares the parent's draw, normals and skin weights. */
 function inset(bone:T.Bone,build:()=>void,dye:string,pattern:(x:number,y:number,z:number)=>number){
   const first=positions.length/3
   build()
   bone.getWorldPosition(offset)
   c.set(dye)
   for(let i=first;i<positions.length/3;i++){
     const j=i*3
     const f=T.MathUtils.clamp(pattern(positions[j]-offset.x,positions[j+1]-offset.y,positions[j+2]-offset.z),0,1)
     if(!f)continue
     colors[j]=Math.round(T.MathUtils.lerp(colors[j],65535*c.r,f))
     colors[j+1]=Math.round(T.MathUtils.lerp(colors[j+1],65535*c.g,f))
     colors[j+2]=Math.round(T.MathUtils.lerp(colors[j+2],65535*c.b,f))
   }
 }

 /** Skin a continuous fabric shell around an articulated chain. The
  * callback assigns a second joint only in the area that actually bends. */
 function sleeve(b:T.Bone,build:()=>void,joint:(x:number,y:number,z:number)=>[T.Bone,T.Bone,number]){
   const first=positions.length/3
   build()
   b.getWorldPosition(offset)
   for(let i=first;i<positions.length/3;i++){
     const [a,d,u]=joint(positions[i*3]-offset.x,positions[i*3+1]-offset.y,positions[i*3+2]-offset.z)
     const w=Math.min(255,Math.max(0,Math.round(u*255)))
     skin[i*4]=bones.indexOf(a)
     skin[i*4+1]=bones.indexOf(d)
     weights[i*4]=255-w
     weights[i*4+1]=w
   }
 }

 function fire(radius=1.22,lumen?:T.Texture){
  const g=new T.BufferGeometry()
  g.setAttribute('position',new T.Float32BufferAttribute(positions,3))
  g.setAttribute('normal',new T.Int16BufferAttribute(normals,3,true))
  g.setAttribute('color',new T.Uint16BufferAttribute(colors,3,true))
  g.setAttribute('glaze',new T.Uint8BufferAttribute(surfaces,4,true))
  g.setAttribute('skinIndex',new T.Uint8BufferAttribute(skin,4))
  g.setAttribute('skinWeight',new T.Uint8BufferAttribute(weights,4,true))
  g.setIndex(triangles)
  rig.updateMatrixWorld(true)
  const {m,pulse,tint,weather}=coating(lumen),mesh=new T.SkinnedMesh(g,m)
  mesh.name='Traje'
  mesh.bind(new T.Skeleton(bones))
  mesh.boundingSphere=new T.Sphere(new T.Vector3(0,.84,0),radius)
  mesh.castShadow=mesh.receiveShadow=true
  rig.add(mesh)
  return {root:rig,pulse,tint,weather,dispose(){
    rig.removeFromParent()
    mesh.skeleton.dispose()
    g.dispose()
    m.dispose()
    rig.clear()
  }}
 }
 return {bone,rig,lathe,oval,puck,hoop,fire,compact,sheet,panel,bar,sleeve,inset}
}
export type Kiln=ReturnType<typeof workshop>
