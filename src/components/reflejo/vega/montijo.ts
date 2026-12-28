import * as T from 'three'
import type { Part } from '../city'
import { barrierBase } from './barriers'
import { claim, type Masking, type Slice } from './masking'
import { roadWear } from '../road-wear'
import { paneCoordinates, panelLight, panelVertex } from './miradores'
import { stoneFinish } from './stone-finish'
import { cajalMouth, cajalPaving, cajalUV } from './montijo-cajal'
import { plazaBreeze } from './montijo-breeze'
import { montijoCentre, montijoPalms } from './montijo-palms'
import { angle, bandstandApothem, arcade as porchRing, gardens, localPoint, outerRing, paving as grade, northBay, sueloMontijo } from './montijo-suelo'

// A single filtered stone surface, including hairline joints. No stacked
// stripe geometry, narrow floating drain slots or texture-sized depth bias.
function graniteFinish(map:T.Texture) {
  const mat = new T.MeshStandardMaterial({
    map,vertexColors:true,roughness:.805,side:T.DoubleSide,
    polygonOffset:true,polygonOffsetFactor:0,polygonOffsetUnits:-1,
  })
  mat.userData.vegaPaving=true
  mat.customProgramCacheKey=()=> 'montijo-pavement-3'
  mat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute float pavingId; varying vec4 vStone;\n'+shader.vertexShader
      .replace('#include <begin_vertex>',`#include <begin_vertex>
        vStone=vec4(uv/.82,position.y,pavingId);`)
    shader.fragmentShader=`
      varying vec4 vStone;
      ${stoneFinish}
      ${roadWear}
      float stoneRandom(vec2 cell) {
        vec3 p=fract(vec3(cell.xyx)*vec3(.1031,.11369,.13787));
        p+=dot(p,p.yzx+19.19);
        return fract((p.x+p.y)*p.z);
      }
      float stoneMark(float d,float radius,float pixel) {
        return 1.-smoothstep(radius-pixel*.54,radius+pixel*.54,d);
      }
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec2 st=vStone.xy, p=st;
        vec2 metre=max(fwidth(st),vec2(.0002));
        float pixel=max(metre.x,metre.y);
        float type=vStone.w;
        vec2 pitch=vec2(.79,.385);
        float edge=.0038, grain=.116, cut=.0, grate=0.;
        vec2 seam=metre;
        if(type<.5){
          // Pale staggered setts, small brass drain strainers by each edge.
          p+=vec2(.19,.084);
          float ax=abs(st.x),az=abs(st.y);
          bool across=${grade.halfDepth.toFixed(3)}-az<${grade.halfWidth.toFixed(3)}-ax;
          float d=across?${grade.halfDepth.toFixed(3)}-az:${grade.halfWidth.toFixed(3)}-ax;
          float q=across?ax:az;
          float u=abs(q-(across?8.23:6.44));
          vec2 off=vec2(u,abs(d-.228));
          float r=max(off.x-.291,off.y-.093);
          float rim=stoneMark(r,.018,pixel);
          grate=stoneMark(r,0.,pixel);
          float slots=step(.49,fract(u*23.))*(1.-smoothstep(.007,.036,pixel));
          float bars=slots*stoneMark(off.y,.078,pixel);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.083,.074,.063),rim);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115-.098*bars),grate);
          cut=stoneMark(abs(d-.409),.017,pixel);
        }else if(type<1.5){
          // Narrow running bond in the lanes beyond the main promenade.
          pitch=vec2(.211,.112);
          edge=.0049; grain=.313;
        }else if(type<2.5){
          if(abs(p.x)>${grade.halfWidth.toFixed(3)}){p=p.yx;seam=metre.yx;}
          pitch=vec2(.971,48.);
          p.y+=23.;
          edge=.0036;
        }else if(type<3.5){
          p=st.yx;
          seam=metre.yx;
          pitch=vec2(.769,.333);
          edge=.002;
        }else if(type<4.5){
          pitch=vec2(.716,.36);
          edge=.0021;
        }else if(type>5.5){
          // The street axis is oblique to the plaza. Run the short
          // courses across the carriageway and the kerbs along it.
          if(type<6.5){
            p=st.yx; seam=metre.yx;
            pitch=vec2(.197,.103);
            edge=.0046; grain=.377;
            diffuseColor.rgb*=mix(vec3(.83,1.33,2.36),vec3(1.),smoothstep(11.95,14.4,st.x));
          }else{
            float k=abs(st.y)-2.56;
            p.y=k;
            pitch=k<.184?vec2(.769,1.):vec2(.337,.335);
            if(k>=.184)p.y-=.184;
            cut=stoneMark(abs(k-.184),.006,metre.y);
          }
        }else{
          if(abs(p.x)>abs(p.y)){p=p.yx;seam=metre.yx;}
          pitch=vec2(.543,48.);
          p.y+=22.;
          edge=.002;
          float t=abs(p.y-22.)-4.128;
          float grooves=abs(fract((t-.076)/.302)-.5);
          cut=max(stoneMark(abs(grooves-.041)*.302,.003,pixel),cut);
        }
        vec2 tile=p/pitch;
        tile.x+=.5*mod(floor(tile.y),2.);
        vec2 cell=floor(tile);
        vec2 gap=(.5-abs(fract(tile)-.5))*pitch;
        vec2 fade=1.-smoothstep(.12*pitch,.7*pitch,seam);
        vec2 joint=(1.-smoothstep(vec2(edge)-.52*seam,vec2(edge)+.52*seam,gap))*fade;
        joint*=clamp(vec2(2.1*edge)/seam,0.,1.);
        float lip=max(joint.x,joint.y)*(1.-grate);
        float bevel=stoneMark(min(gap.x,gap.y),edge+.0047,pixel)*(1.-smoothstep(.004,.03,pixel));
        float tone=stoneRandom(cell)-.5;
        float warmth=stoneRandom(cell.yx+1.241)-.5;
        vec3 tint=vec3(1.+grain*tone)+warmth*vec3(.053,.014,-.029);
        diffuseColor.rgb*=mix(vec3(1.),tint,fade.x*fade.y);
        diffuseColor.rgb*=1.+.076*bevel-.58*lip-.342*cut*(1.-smoothstep(.021,.11,pixel));
        if(type>.5 && type<1.5){
          // The light bands are inlaid in the running bond at the north
          // steps and across the south-eastern entry on San Juan de Ribera.
          vec2 n=st-vec2(-4.41,-17.272);
          vec2 s=mat2(.9659,-.2588,.2588,.9659)*(st-vec2(16.862,19.643));
          vec2 offset=n.y<12.?n:s;
          float span=stoneMark(abs(offset.x),1.697,pixel)*stoneMark(abs(offset.y),2.251,pixel);
          float bar=stoneMark(abs(fract(offset.y*1.141+.5)-.5),.227,pixel);
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.764,.715,.583)*tint*(1.-.52*lip),span*bar*.79);
        }
        if(type>5.5 && type<6.5){
          // Five three-metre bands and the parking restriction are dyed
          // directly into the stones. Recessed mortar shows through both.
          float bar=stoneMark(abs(st.x-10.45),1.5,metre.x)
            *stoneMark(abs(st.y),2.33,metre.y)
            *stoneMark(abs(fract(st.y+.5)-.5),.248,metre.y);
          float saw=1.-abs(2.*fract(max(st.x-31.7,0.)/2.42)-1.);
          float stripe=stoneMark(abs(st.y-2.347+.51*saw),.054,metre.y+.43*metre.x)
            *stoneMark(abs(st.x-30.55),8.43,metre.x);
          float loss=stoneRandom(floor(st*vec2(5.71,10.4)));
          float flecks=mix(.51,smoothstep(.22,.77,loss),1.-smoothstep(.028,.16,pixel));
          vec3 enamel=trafficPaint(mix(vec3(.93,.545,.031),vec3(.891,.876,.825),bar),st);
          diffuseColor.rgb=mix(diffuseColor.rgb,enamel*(1.-.39*lip),
            max(.94*bar,.85*stripe*flecks));

          // 40 cm square cast iron catch basin, two metres upstream of
          // the first band. Subpixel slits converge to dark metal.
          vec2 offset=abs(st-vec2(13.95,0.));
          float d=max(offset.x,offset.y);
          grate=stoneMark(d,.2,pixel);
          float frame=stoneMark(abs(d-.183),.007,pixel);
          float inset=stoneMark(d,.155,pixel);
          float slit=stoneMark(abs(fract(st.y*25.+.5)-.5)*.04,.011,metre.y);
          float ribs=mix(.52,slit,1.-smoothstep(.005,.036,pixel));
          float slots=ribs*inset*(1.-stoneMark(offset.x,.012,metre.x));
          float bolts=stoneMark(length(offset-.171),.008,pixel);
          vec3 metal=vec3(.092,.086,.073)*(1.+frame*.68-.864*slots+.71*bolts);
          diffuseColor.rgb=mix(diffuseColor.rgb,metal,grate);
        }
      `)
      .replace('#include <roughnessmap_fragment>',`#include <roughnessmap_fragment>
        roughnessFactor=clamp(.742+lip*.182+.11*tone*fade.x*fade.y-.362*grate,.31,1.);
      `)
      .replace('#include <normal_fragment_begin>',`#include <normal_fragment_begin>
        float depthFade=1.-smoothstep(.008,.038,pixel);
        float joins=-3.13*lip-1.55*bevel-2.75*cut;
        float quartz=dot(sampledDiffuseColor.rgb-vec3(.67),vec3(.29,.57,.14));
        float finishLift=(joins+.74*quartz-4.1*grate+tone*.62)*depthFade;
        normal=dressedStone(-vViewPosition,normal,finishLift,st,1.-grate,diffuseColor.rgb,roughnessFactor);
        roughnessFactor=clamp(roughnessFactor-quartz*.26*depthFade,.28,1.);
      `)
  }
  return mat
}

// Plaza de España · Montijo. ETRS89 29N [706669.19,4309308.32]. +X east, +Z south.
// Ground plans from Catastro INSPIRE (BU). Edges index the surveyed street frontage.
type Pair = [number, number]
type Point = [number, number, number]
const plots: [number, number, Pair[]][] = [
  [8106,3,[[-31.37,-9.23],[-40.98,-4.07],[-48.15,-15.54],[-46.52,-16.41],[-48.69,-20.69],[-47.73,-21.21],[-49.81,-25.08],[-45.03,-28.77],[-40.84,-24.34],[-43.46,-22.76],[-43.11,-22.1],[-47.07,-19.97],[-45.46,-16.98],[-40.09,-19.86]]],
  [8120,3,[[-24.03,-14.8],[-31.37,-9.23],[-38.22,-17.57],[-31.75,-22.49]]],
  [8127,2,[[-62.29,10.24],[-48.02,5.55],[-41.45,2.88],[-30.52,1.06],[-27.67,15.38],[-41.16,17.31],[-42.54,10.73],[-46.5,12.11],[-45.55,15.49],[-57,16.26],[-56.37,21.63],[-64.23,23.22],[-65.96,18.95],[-61.14,18.01],[-61.63,13.56]]],
  [8580,2,[[16.18,34.47],[4.3,34.93],[4.08,30.53],[5.31,30.19],[4.93,25.59],[14.68,25.78],[16.27,28.07]]],
  [8583,3,[[-7.63,43.72],[-11.78,44.44],[-11.44,49.43],[-14.9,54.34],[-16.05,67.02],[-30.34,64.07],[-27.18,37.79],[-26.28,24.99],[-15.75,25.19],[-15.46,33.11],[-10.32,33.56],[-10.31,35.06],[-8.06,35.84],[-8.24,40.7]]],
  [8584,2,[[-15.75,25.19],[-10.39,25.29],[-10.32,33.56],[-15.46,33.11]]],
  [8586,2,[[-8.09,36.56],[-8.06,35.84],[-10.31,35.06],[-10.39,25.29],[-2.8,25.44],[-2.89,36.58]]],
  [8589,2,[[2.51,39.09],[2.47,37.03],[-2.89,36.58],[-2.8,25.44],[4.93,25.59],[5.31,30.19],[4.08,30.53],[4.3,34.93],[5.8,34.87],[5.85,37.96],[6.86,37.97],[6.88,39.16]]],
  [8606,2,[[8.54,-35.86],[25.21,-36.53],[25.52,-33.32],[24.33,-31.84],[23.24,-32.17],[10.49,-28.29]]],
  [8610,2,[[-1.56,-25.93],[-3.4,-40.81],[5.76,-42.52],[6.34,-37.56],[5.72,-37.27],[6.12,-35.76],[8.54,-35.86],[10.49,-28.29],[-0.19,-25.03]]],
  [8617,3,[[-19.96,-32.24],[-18.71,-31.73],[-16.25,-30.14],[-14.88,-32.43],[-8.31,-29.39],[-7.75,-25.74],[-10.94,-22.43],[-19.04,-19.57],[-25.47,-26.03]]],
  [9081,3,[[32.96,-6.97],[32.29,-7.52],[30.57,-27.67],[37.33,-29.9],[39.49,-9.35]]],
  [9835,2,[[41.04,30.43],[41.74,34.58],[27.5,37.68],[23.68,21.29],[27.8,20.11],[30.08,29.35],[32.55,28.87],[33.69,32.61]]],
  [9836,2,[[27.8,20.11],[34.48,18.21],[35.69,22.92],[44.89,20.64],[45.22,21.28],[47.35,28.55],[33.69,32.61],[32.55,28.87],[30.08,29.35]]],
  [9839,3,[[48.74,15.22],[34.48,18.21],[31.33,0.93],[47.79,-4.53],[49.39,1.09],[45.29,2.48]]],
]
const trees = [[-18.7,-8.4],[-20.3,-4.25],[-14.3,13.75],[-9.65,14.4],[-1.8,15.2],[13.4,11.7],[17.6,9.5],[21,4.7],[22.7,-0.36],[15.65,-17.35],[11,-17.25],[-4.5,-14.5]]
const lamps = [[-17,-1],[-13.8,9.3],[-1.85,13.55],[13.2,9.35],[17.1,-0.15],[13.5,-11.2],[1.2,-11.8],[-12.6,-9.6]]
const pi = Math.PI
const { sin, cos, hypot, atan2 } = Math
const iron = 0x292a2b, ivory = 0xf8f2e9, stone = 0xc3b7a4, ash = 0x8e8070
const ochre = 0xc78962, wood = 0x59311f, glass = 0x34454e

// Coordinates in the paving frame. The planting bed and both railings
// use these same centres for rendering and physical contact.
const pavingYaw=angle
const seatingBeds=[
  [22.20,-4.55,6.32,pi/2,1],
  [22.08,4.59,4.93,pi/2,0],
  [-20.67,3.8,7.2,-pi/2,1],
  [3.71,14.68,7.4,0,1],
  [-7.417,15.2,5.1,0,0],
  [5.1,-15.644,6.12,pi,0],
  [-9.714,-15.218,6.14,pi,0],
] as const
const eastPosts=[-12.97,-8.13,-.78,1.59,7.99]
const southPosts=[-18.353,-16.316,-14.279,9.214,11.31]
const squarePosts=[...eastPosts.map(z=>[23.198,z]),...southPosts.map(x=>[x,16.171])]
// M77 and M78, February 2025. Tables, nested chairs and windbreaks share
// their centres with the physical furniture. Keep the two zebra crossings
// and the aisle between the eastern garden and the awning open.
const tubs=[[23.13,-20.4],[24.42,-8.07],[27.73,-7.97],[-15.27,18.384]]
const screen = { x:26.415, z:-8.51, width:3.16, yaw:.1, top:2.4 }
const canvasRun = 6.792
const stacks = [[31.19,-8.83,-1.62,7],[31.1,-9.455,-1.50,6],[31.01,-10.07,-1.58,8],
  [15.38,20.07,1.42,6],[15.51,20.75,1.55,5]]
const terraces=Array.from({length:4},(_,i)=>[
  {x:3.21+3.269*i,z:20.204,yaw:.014,shade:false},
  {x:25.239+.344*i,z:-20.408+3.411*i,yaw:1.672,shade:i<2}
]).flat()
const southPanel={x:14.91,z:23.424,yaw:.015,width:4.869,depth:2.441}
export function montijoSolids():Part[]{
  const parts:Part[]=[]
  const fixture=(x:number,z:number,w:number,d:number,h:number,ry:number,round=false)=>{
    parts.push({x:montijoCentre[0]+x,y:h/2,z:montijoCentre[1]+z,w,d,h,ry,color:'#c3b7a4',surface:'stone',fixed:true,
      ...(round?{shape:'cylinder' as const}:{})})
  }
  const local=(u:number,v:number,length:number,depth:number,top:number,angle=0,round=false)=>{
    fixture(u*cos(pavingYaw)+v*sin(pavingYaw),v*cos(pavingYaw)-u*sin(pavingYaw),
      length,depth,top,angle+pavingYaw,round)
  }
  for(const [x,z,length,angle,bin] of seatingBeds){
    const row=(d:number,w:number,depth:number,h:number)=>local(x+sin(angle)*d,z+cos(angle)*d,w,depth,h,angle)
    row(0,length,1.28,.334)
    row(-.87,length,.513,.521)
    row(-.638,length-.052,.058,.953)
    row(.565,length-.052,.058,.714)
    if(bin){
      const u=bin*(length/2+.36)
      local(x+u*cos(angle)-.91*sin(angle),z-u*sin(angle)-.91*cos(angle),.546,.342,.846,angle+bin*.48)
    }
  }
  for(let i=0;i<2;i++)local(20.309+i*.378,-9.75,3.12,.378,.15-i*.047,pi/2)
  for(const [i,[x,z]] of squarePosts.entries()){
    local(x,z,.203,.203,.609,0,true)
    parts[parts.length-1].breakaway=barrierBase.montijo+i
  }
  for(let i=0;i<4;i++)fixture(23.393+.178*i,-18.938+1.778*i,1.29,.056,.8,-1.471)
  for(const [x,z] of tubs)fixture(x,z,.673,.673,.624,0,true)
  for(const [x,z,yaw,n] of stacks)fixture(x,z,.498,.545,.934+.081*(n-1),yaw)
  for(const {x,z,yaw} of terraces)for(const k of [-.702,.702]){
    fixture(x+k*cos(yaw),z-k*sin(yaw),.767,.767,.861,0,true)
  }
  fixture(screen.x, screen.z, screen.width, .061, screen.top, screen.yaw)
  for(const v of [-canvasRun*.5,-canvasRun])for(const u of [-1,1]){
    const a=screen.yaw,b=u*(screen.width/2-.04)
    fixture(screen.x+b*cos(a)+v*sin(a),screen.z-b*sin(a)+v*cos(a),.067,.067,2.38,a)
  }
  const {x,z,width,depth,yaw}=southPanel
  fixture(x+sin(yaw)*depth/2,z+cos(yaw)*depth/2,.067,depth,2.24,yaw)
  fixture(x-cos(yaw)*width/2,z+sin(yaw)*width/2,width,.065,2.24,yaw)
  return parts
}

// Batch by material rather than building. Duplicate only vertices at flat creases.
class Layer {
  constructor(private compact=false){}
  positions: number[] = []
  colors: number[] = []
  indices: number[] = []
  uv: number[] = []
  finish?: number[]
  panes:number[]=[]
  private color = new T.Color()
  vertex(p: Point, color: number, light = 1) {
    this.positions.push(...p)
    if(this.finish) {
      const tile = color===0xbc6c49||color===0xc98668
      this.finish.push(color===glass?1:tile?2:color===stone||color===ash?4:color===iron||color===wood?0:3)
    }
    const c = this.color.setHex(color)
    this.colors.push(c.r * light, c.g * light, c.b * light)
    return this.positions.length / 3 - 1
  }
  quad(a: Point, b: Point, c: Point, d: Point, color: number, foot = 1) {
    const i = this.vertex(a, color, foot)
    if(this.finish&&color===glass&&Math.hypot(b[0]-a[0],b[2]-a[2])>.16&&c[1]-b[1]>.19)this.panes.push(i)
    this.vertex(b, color, foot)
    this.vertex(c, color)
    this.vertex(d, color)
    this.indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
  }
  bake(parent: T.Group, name: string, material: T.Material, shadow = false) {
    const g = new T.BufferGeometry()
    g.setAttribute('position', new T.Float32BufferAttribute(this.positions, 3))
    // Preserve the full linear range in dark ironwork. The mobile path
    // stores RGB and unit normals in half the bytes, keeping positions
    // and UVs at full precision for surveyed joints and blade edges.
    if(this.compact){
      const rgb=new Uint16Array(this.colors.length)
      for(let i=0;i<rgb.length;i++)rgb[i]=Math.round(65535*Math.min(1,this.colors[i]))
      g.setAttribute('color',new T.BufferAttribute(rgb,3,true))
    }else g.setAttribute('color',new T.Float32BufferAttribute(this.colors,3))
    paneCoordinates(g,this.panes)
    if(this.finish){g.setAttribute('finishId',new T.Uint8BufferAttribute(this.finish,1)); this.finish.length=0}
    if (this.uv.length) g.setAttribute('uv', new T.Float32BufferAttribute(this.uv, 2))
    g.setIndex(this.indices)
    g.computeVertexNormals()
    if(this.compact){
      const normal=g.getAttribute('normal').array, packed=new Int16Array(normal.length)
      for(let i=0;i<normal.length;i++)packed[i]=Math.round(32767*normal[i])
      g.setAttribute('normal',new T.BufferAttribute(packed,3,true))
    }
    const mesh = new T.Mesh(g, material)
    mesh.name = name
    mesh.castShadow = shadow
    mesh.receiveShadow = true
    parent.add(mesh)
    this.positions.length = this.indices.length = this.colors.length = this.uv.length = 0
    return mesh
  }
}

function plaster(sunset:{value:number}, rain:T.IUniform<number>){
  const mat = new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.869})
  mat.customProgramCacheKey=()=> 'montijo-fronts-6'
  mat.onBeforeCompile=shader=>{
    shader.uniforms.uDusk=sunset
    shader.uniforms.glassRain=rain
    shader.vertexShader=panelVertex+'varying vec3 vLocal; attribute float finishId; varying float coating;\n'+shader.vertexShader
      .replace('#include <begin_vertex>','#include <begin_vertex>\n vLocal=position;coating=finishId;vPane=pane;')
    shader.fragmentShader=panelLight+`
      varying vec3 vLocal;
      varying float coating;
      uniform float uDusk, glassRain;
      float mottling(vec2 xy) {
        vec3 p=fract(vec3(xy.xyx)*vec3(.113,.097,.117));
        p+=dot(p,p.yzx+17.51);
        return fract((p.x+p.y)*p.z);
      }
      float pebble(vec2 p) {
        vec2 st=fract(p),k=floor(p); st=st*st*(3.-2.*st);
        return mix(mix(mottling(k),mottling(k+vec2(1.,0.)),st.x),mix(mottling(k+vec2(0.,1.)),mottling(k+1.),st.x),st.y);
      }
    `+shader.fragmentShader
      .replace('#include <color_fragment>',`
        #include <color_fragment>
        vec3 worldN=inverseTransformDirection(normalize(vNormal),viewMatrix);
        vec2 face = abs(worldN.y)>.68 ? vLocal.xz : vec2(dot(vLocal.xz,normalize(worldN.zx*vec2(1.,-1.)+.00001)),vLocal.y);
        float detail=1.-smoothstep(42.,116.,length(vViewPosition));
        if (coating>.5 && coating<1.5) {
          diffuseColor.rgb*=.21;
          if(vPane.z>0.)totalEmissiveRadiance+=windowLight(vLocal,worldN,vViewPosition,uDusk,glassRain);
        }else if(coating>1.5&&coating<2.5) {
          vec2 uv=face*vec2(5.48,2.911);
          float grain=mottling(floor(uv));
          float rib=.905+.091*cos(6.283*uv.x)+.137*grain;
          float lips=smoothstep(.009,.051,fract(uv.y));
          diffuseColor.rgb*=mix(.897,rib*(.68+.34*lips),detail);
        }else if(coating>6.5){
          // Project around the trunk, never along the screen. A complete
          // revolution spans an integer number of overlapping leaf bases.
          vec2 hub=vLocal.x< -6.?vec2(-19.45,7.45):vLocal.x>12.?vec2(21.,-8.55):
                   vLocal.z<0.?vec2(1.,-16.1):vec2(5.,13.55);
          vec2 p=vLocal.xz-hub;
          float height=vLocal.y;
          float angle=atan(p.y,p.x)*2.228169;
          vec2 uv=vec2(angle+.174*height,height*7.7);
          float detailMask=1.-smoothstep(.07,.34,max(fwidth(uv.x),fwidth(uv.y)));
          float fibre=pebble(vec2(uv.x*13.,uv.y*2.7));
          uv.y+=.284*fibre;
          uv.x+=.253*pebble(uv*vec2(4.5,12.));
          vec2 tile=vec2(uv.x-uv.y,uv.x+uv.y);
          vec2 seam=abs(fract(tile+.5)-.5);
          float crack=1.-smoothstep(.013,.113,min(seam.x,seam.y));
          float base=dot(fract(tile),vec2(-.5,.5));
          float tone=.754+.631*base+.471*fibre-.332*crack+.422*(mottling(floor(tile))-.5);
          diffuseColor.rgb*=mix(.9,tone,detailMask);
        }else if(coating>2.5){
          float base=pebble(face*vec2(1.7,.91));
          float grit=pebble(face*27.);
          float rain=pebble(face*vec2(19.,2.429));
          float rising=(1.-smoothstep(.028,.566+.761*rain,vLocal.y));
          diffuseColor.rgb*=.878+.096*base+detail*(.091*grit+.053*rain-.16*rising);
          if(coating>3.5)diffuseColor.rgb*=.868+.159*rain+.087*pebble(face*7.5);
          if(coating>4.5){
            float close=1.-smoothstep(3.1,10.4,length(vViewPosition));
            float rake=1.-abs(dot(normalize(vNormal),normalize(vViewPosition)));
            float side=coating>5.5?1.:-1.;
            diffuseColor.rgb*=1.+close*(-.214+side*(.29+.17*rake));
            totalEmissiveRadiance+=vec3(.076,.047,.021)*close*max(0.,side)*rake*sin(3.14159*uDusk);
          }
        }
      `)
      .replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n if(coating>.5&&coating<1.5)roughnessFactor=.242;')
  }
  return mat
}

export function montijo(mobile: boolean, foliage?: T.Texture, masks?: Masking, rain:T.IUniform<number>={value:0}): T.Group {
  const posts:Slice[]=[],postShadows:Slice[]=[]
  const town = new T.Group()
  town.name = 'Plaza de España · Montijo'
  const solid = new Layer(mobile), detail = new Layer(mobile), sign = new Layer(), bulbs = new Layer(), sails = new Layer()
  solid.finish=[]
  const smooth = {value:0}
  let seed = 1988
  const random = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296
  let cx = 0, cz = 0, c = 1, s = 0
  const pt = (x: number, y: number, z: number): Point => [cx + x*c + z*s, y, cz - x*s + z*c]
  const at = (x: number, z: number, angle: number, draw: () => void) => {
    const [X,Z,C,S] = [cx,cz,c,s]
    cx += x*C + z*S
    cz += z*C - x*S
    c = C*cos(angle) - S*sin(angle)
    s = C*sin(angle) + S*cos(angle)
    draw()
    cx=X; cz=Z; c=C; s=S
  }
  let onFacade=true
  function box(x:number,y:number,z:number,w:number,h:number,d:number,col:number,l=solid) {
    const x0=x-w/2,x1=x+w/2,y0=y-h/2,y1=y+h/2,z0=z-d/2,z1=z+d/2
    // A shutter slat projects only 9 mm from its backing. Keep the same
    // front face and colour on touch screens, and the long returns on
    // projecting mouldings. Leave freestanding objects fully enclosed.
    if(mobile&&onFacade&&d<=.051){
      l.quad(pt(x0,y0,z1),pt(x1,y0,z1),pt(x1,y1,z1),pt(x0,y1,z1),col,.88)
      if(d>.019){
        if(w>=h){
          for(const y of [y0,y1])l.quad(pt(x0,y,z0),pt(x0,y,z1),pt(x1,y,z1),pt(x1,y,z0),col,.91)
        }else{
          for(const x of [x0,x1])l.quad(pt(x,y0,z0),pt(x,y0,z1),pt(x,y1,z1),pt(x,y1,z0),col,.88)
        }
      }
      return
    }
    const a=pt(x0,y0,z0),b=pt(x1,y0,z0),p=pt(x1,y0,z1),q=pt(x0,y0,z1)
    const A=pt(x0,y1,z0),B=pt(x1,y1,z0),P=pt(x1,y1,z1),Q=pt(x0,y1,z1)
    l.quad(a,q,Q,A,col,.88); l.quad(q,p,P,Q,col,.88)
    l.quad(p,b,B,P,col,.88); l.quad(b,a,A,B,col,.88)
    l.quad(A,Q,P,B,col); l.quad(a,b,p,q,col)
  }
  // Polygonal or tapered columns in the current x/z frame.
  function post(x:number,y:number,z:number,r:number,h:number,col:number,top=r,n=mobile?6:9,l=detail,offset=0) {
    const start=l.positions.length/3
    for(let i=0;i<n;i++) {
      const t=offset+2*i*pi/n,u=sin(t),v=cos(t)
      const k=l.vertex(pt(x+r*u,y,z+r*v),col,.79)
      l.vertex(pt(x+top*u,y+h,z+top*v),col)
      const j=i===n-1?start:k+2
      l.indices.push(k,j,j+1,k,j+1,k+1)
      if(i>1)l.indices.push(start,k,k-2,start+1,k-1,k+1)
    }
  }
  // Solid beams with a square cross section. 'a' and 'b' are in the local frame.
  function rod(a:Point,b:Point,r:number,col=iron,l=detail) {
    const x=b[0]-a[0],y=b[1]-a[1],z=b[2]-a[2],d=hypot(x,z),len=hypot(x,y,z)
    if(len<.0001)return
    const u=d>.0001?-z*r/d:r,v=d>.0001?x*r/d:0
    const dx=y*v/len,dy=(z*u-x*v)/len,dz=-y*u/len
    const side=(p:Point,i:number,j:number):Point=>pt(p[0]+u*i+dx*j,p[1]+dy*j,p[2]+v*i+dz*j)
    if(r < (mobile?.035:.016)) {
      // Tiny iron rails retain their profile with two crossing ribbons.
      l.quad(side(a,1,1),side(a,-1,-1),side(b,-1,-1),side(b,1,1),col,.89)
      l.quad(side(a,-1,1),side(a,1,-1),side(b,1,-1),side(b,-1,1),col,.89)
      return
    }
    let p=side(a,-1,-1),q=side(b,-1,-1)
    for(const [i,j] of [[1,-1],[1,1],[-1,1],[-1,-1]]) {
      const P=side(a,i,j),Q=side(b,i,j)
      l.quad(p,P,Q,q,col,.9)
      p=P;q=Q
    }
  }
  function line(a:Point,b:Point,r:number,col=iron) {
    rod(a,b,r,col)
  }
  function poly(points:Pair[],y:number,col:number) {
    const triangles=T.ShapeUtils.triangulateShape(points.map(([x,z])=>new T.Vector2(x,z)),[])
    const start=solid.positions.length/3
    for(const [x,z] of points)solid.vertex(pt(x,y,z),col)
    for(const [i,j,k] of triangles)solid.indices.push(start+i,start+k,start+j)
  }
  const canvas = typeof document === 'undefined' ? null : document.createElement('canvas')
  const labels = canvas?.getContext('2d')
  if (canvas) { canvas.width=1024; canvas.height=1024 }
  let labelCount = 0
  function lettering(text:string,x:number,y:number,z:number,w:number,h:number,bg:string,ink:string,font='bold 80px Georgia') {
    if(!labels)return
    const col = labelCount%2, row=Math.floor(labelCount/2)
    if(row>7)return
    labelCount++
    const u=col*512,v=row*128
    labels.fillStyle=bg
    labels.fillRect(u,v,512,128)
    labels.font=font; labels.fillStyle=ink
    labels.textAlign='center';labels.textBaseline='middle'
    labels.fillText(text,u+256,v+68,490)
    sign.quad(pt(x-w/2,y-h/2,z),pt(x+w/2,y-h/2,z),pt(x+w/2,y+h/2,z),pt(x-w/2,y+h/2,z),0xffffff)
    const x0=(u+3)/1024,x1=(u+509)/1024,y0=1-(v+125)/1024,y1=1-(v+3)/1024
    sign.uv.push(x0,y0,x1,y0,x1,y1,x0,y1)
  }

  function spindles(x:number,y:number,z:number,width:number,h:number,n:number) {
    box(x,y+.08,z,width,.16,.29,ivory)
    box(x,y+h-.07,z,width,.14,.29,ivory)
    for(let j=0;j<n;j++){
      const u=x-width/2+(j+.5)*width/n
      if(mobile){
        at(u,z,0,()=>turning(0,[[y+.12,.051],[y+.12+(h-.24)*.46,.097],[y+h-.12,.042]],ivory,5))
        continue
      }
      post(u,y+.12,z,.051,(h-.24)*.46,ivory,.097,6)
      post(u,y+.12+(h-.24)*.46,z,.097,(h-.24)*.54,ivory,.042,6)
    }
  }
  function ironwork(x:number,y:number,z:number,width:number,h=.92,ornate=false) {
    const n=Math.max(2,Math.round(width/.128))
    for(const dy of [.09,h-.055,h]){
      if(mobile)line([x-width/2,y+dy,z],[x+width/2,y+dy,z],.015)
      else box(x,y+dy,z,width,.028,.032,iron,detail)
    }
    for(let j=0;j<=n;j++){
      const u=x-width/2+j*width/n
      line([u,y,z],[u,y+h,z],j===0||j===n?.023:.011)
      if(ornate&&j<n&&j%2===0) {
        const d=width/n
        line([u,y+.1,z],[u+d,y+.32,z],.007)
        line([u+d,y+.32,z],[u+2*d,y+.1,z],.007)
      }
    }
  }
  function balcony(x:number,y:number,z:number,w:number,marble=false) {
    box(x,y-.07,z+.21,w,.12,.58,stone)
    box(x,y-.01,z+.21,w+.04,.047,.63,ivory)
    if(marble) {
      spindles(x,y,z+.45,w,.83,Math.ceil(w/.21))
      for(const i of [-1,1])box(x+i*(w/2-.095),y+.41,z+.23,.19,.82,.46,ivory)
    }else{
      ironwork(x,y,z+.48,w,.86,true)
      for(const i of [-1,1])at(x+i*w/2,z+.24,pi/2,()=>ironwork(0,y,0,.49,.86))
    }
  }
  function opening(x:number,y:number,z:number,w:number,h:number,blind:number,trim=ivory,bars=false) {
    box(x,y+h/2,z,w+.19,h+.18,.115,trim)
    box(x,y+h/2,z+.063,w+.052,h+.05,.048,wood)
    box(x,y+h/2,z+.094,w,h,.018,blind>.8?0x23211f:glass)
    box(x,y+h/2,z+.114,.065,h,.034,wood)
    box(x,y+h*.68,z+.115,w,.061,.035,wood)
    if(blind>0){
      const tint=blind>.74?0x92745e:0xd9cdb7
      box(x,y+h*(1-blind/2),z+.145,w+.02,h*blind,.032,tint)
      for(let j=.1;j<h*blind;j+=.102)box(x,y+h-j,z+.166,w,.012,.009,ash,detail)
    }
    if(bars){
      const n=Math.ceil(w/.138)
      for(let i=0;i<=n;i++) line([x-w/2+w*i/n,y,z+.195],[x-w/2+w*i/n,y+h,z+.195],.014)
      for (let j=.15;j<h;j+=.44) box(x,y+j,z+.196,w+.06,.029,.038,iron,detail)
    }
    box(x,y+h+.09,z+.045,w+.34,.105,.281,trim)
    box(x,y-.049,z+.045,w+.19,.094,.22,stone)
  }

  // Cloth strips share one dynamic buffer, including the town hall flagpoles.
  const wind: [number,number,number,number][] = []
  function cloth(a:Point,b:Point,d:Point,e:Point,col:number,sag:number,wave:number) {
    const nx=mobile?4:8, ny=mobile?5:9
    for(let i=0;i<=nx;i++)for(let j=0;j<=ny;j++){
      const u=i/nx, v=j/ny
      const f=(t:number)=>((1-u)*a[t]+u*b[t])*(1-v)+((1-u)*d[t]+u*e[t])*v
      const k=sails.vertex(pt(f(0),f(1)-sag*sin(v*pi),f(2)),col,.87+.13*cos(v*5+u*.28))
      wind.push([k*3, wave>0?wave*sin(pi*v):(-wave)*u,f(0)*.47+f(2)*.24+v*5,c])
      if(i>0&&j>0)sails.indices.push(k-ny-2,k-1,k,k-ny-2,k,k-ny-1)
    }
  }
  function flag(x:number,y:number,z:number,stripes:number[]) {
    line([x,y,z],[x,y+2.42,z+.68],.022)
    post(x,y+2.42,z+.68,.055,.09,0xb38f4f,.02)
    for(let j=0;j<stripes.length;j++){
      const v=y+2.39-j/stripes.length*.97,h=.97/stripes.length,q=z+.66-j*.27/stripes.length
      cloth([x,v,q],[x+.43,v-.77,q+.96],[x,v-h,q-.27/stripes.length],[x+.43,v-.77-h,q+.96-.27/stripes.length],stripes[j],0,-.076)
    }
  }

  const clock = new T.Group()
  const clockFace = new T.MeshStandardMaterial({color:0xfffdf9,emissive:0xffcc88,emissiveIntensity:0})
  const hands: T.Mesh[]=[]
  function bellClock() {
    clock.position.set(...pt(0,10.94,1.56))
    clock.rotation.y=atan2(s,c)
    town.add(clock)
    const dial=typeof document==='undefined'?null:document.createElement('canvas')
    if(dial){dial.width=512;dial.height=512}
    const ctx=dial?.getContext('2d')
    if(ctx) {
      ctx.fillStyle='#efece3';ctx.fillRect(0,0,512,512)
      ctx.translate(256,256);ctx.fillStyle='#1f2429'
      const hours=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI']
      ctx.textAlign='center';ctx.textBaseline='middle'
      for(let j=0;j<60;j++){
        const big=j%5===0
        ctx.fillRect(big?-4:-2,-240,big?8:4,big?18:10)
        if(big) {
          ctx.font='bold 54px "Times New Roman"'
          ctx.fillText(hours[j/5],0,-185,88)
        }
        ctx.rotate(pi/30)
      }
    }
    const texture=dial?new T.CanvasTexture(dial):null
    if(texture)texture.colorSpace=T.SRGBColorSpace
    clockFace.map=texture
    clockFace.emissiveMap=texture
    const dialMesh=new T.Mesh(new T.CircleGeometry(.65,48),clockFace)
    dialMesh.name='Esfera romana'
    dialMesh.position.z=.131
    clock.add(dialMesh)
    for(const len of [.34,.546]){
      const arm=new T.Mesh(new T.BoxGeometry(len>.42?.029:.045,len+.135,.032).translate(0,len/2-.067,0),new T.MeshBasicMaterial({color:iron}))
      arm.position.z=.16
      clock.add(arm)
      hands.push(arm)
    }
    function curvedBar(a:number,b:number,n:number,fn:(v:number)=>Point,r=.014) {
      let p=fn(a)
      for(let i=1;i<=n;i++){
        const q=fn(a+(b-a)*i/n)
        line(p,q,r)
        p=q
      }
    }
    for(const z of [1.46,1.675])curvedBar(0,pi*2,36,v=>[sin(v)*.672,10.94+cos(v)*.672,z],.024)
    for(let i=0;i<4;i++){
      for(const h of [11.53,12.12])curvedBar(-.81,.81,12,v=>[v,h+i*.04+.15*cos(v*2.35),1.53],.016)
      for(const j of [-1,1])curvedBar(0,1.96,12,v=>[j*(.625+i*.034-.111*cos(v*3.47)),10.244+v,1.525],.013)
    }
    post(0,11.74,1.56,.103,.124,iron,.062)
    line([0,11.83,1.56],[0,12.19,1.56],.017)
    for(const j of [-1,1]){
      const x=j*.244
      post(x,11.83,1.56,.083,.176,iron,.047)
      post(x,12.006,1.56,.048,.077,iron,.048)
      line([x,11.812,1.56],[x+j*.161,12.021,1.56],.013)
      line([x,12.087,1.56],[x+j*.066,12.106,1.56],.018)
    }
    box(0,10.2,1.51,1.66,.14,.63,ochre)
    box(0,10.287,1.51,1.76,.045,.67,ash)
  }
  function arcade() {
    // At ground level the municipal porch is open, including its side entrances.
    // The stone laid below all six bays is continuous with the side lanes.
    box(0,2.1,-1.62,14.66,4.2,.26,0xa46238)
    box(0,.43,-1.466,14.66,.67,.085,0x897864)
    for (const x of [-4.6,4.6])opening(x,.31,-1.405,1.23,2.19,0,0x815132,true)
    opening(-.82,.199,-1.398,1.72,2.6,0,0x885532)
    box(-.82,.141,-1.13,1.91,.116,.36,0x776b61)
    for(const i of [-1,1])for(const y of [.64,1.52,2.36]){
      box(-.82+i*.419,y,-1.263,.756,.77,.056,wood)
      box(-.82+i*.419,y,-1.224,.612,.62,.034,y<1?0x704326:0x242625)
    }
    for(const x of [-6.25,-2.83,1.27,2.89,6.21]){
      box(x,1.744,-1.367,1.336,.942,.125,wood)
      box(x,1.744,-1.29,1.241,.834,.03,0x7d6953)
      for(let i=-1;i<=1;i++)box(x+i*.369,1.77+random()*.04,-1.253,.293,.48+random()*.18,.012,i===1?0xccb28a:0xe9dece,detail)
    }
    for(let j=-3;j<=3;j++){
      const x=j*2.34
      for(const [w,y,h] of [[.606,.1,.132],[.552,.232,.58],[.566,.812,.08],[.503,.892,.093],[.455,.985,1.55],[.419,2.535,1.086],[.515,3.621,.075],[.588,3.696,.084],[.639,3.78,.086]]) {
        box(x,y+h/2,1.46,w,h,w,stone)
      }
      // Narrow paired facets recall sharpening knives on the porch piers.
      // Uneven wear, kept below the moulding and out of the walking path.
      if (j===-2 || j===0 || j===1) for (let k=0;k<(j===1?2:4);k++) {
        const u=x-.136+.078*k+.012*cos(j*5+k);
        const lo=.32+.036*sin(j+4*k), hi=.669+.082*cos(j*3+k);
        const shift=.033*sin(j-3*k);
        for(const side of [-1,1]){
          const start=solid.positions.length/3;
          solid.quad(pt(u,lo,1.739),pt(u+side*.007,lo+.027,1.743),
            pt(u+shift+side*.004,hi-.019,1.743),pt(u+shift,hi,1.739),stone);
          solid.finish?.fill(side>0?6:5,start);
        }
      }
      if(j===3)continue
      const mx=x+1.17
      const r=.945, base=2.54
      box(mx,3.966,.102,2.343,.708,3.33,ivory)
      const n=mobile?12:21
      for(let i=0;i<n;i++) {
        const a=pi*i/n,b=pi*(i+1)/n
        const arch=(q:number,v:number,z:number)=>pt(mx-v*cos(q),base+v*sin(q),z)
        const A=arch(a,r,1.72),B=arch(b,r,1.72)
        solid.quad(A,B,pt(mx-r*cos(b),3.657,1.72),pt(mx-r*cos(a),3.657,1.72),ivory,.82)
        solid.quad(arch(a,r,-1.41),arch(b,r,-1.41),B,A,0xd1c6b7,.58)
        solid.quad(arch(a,r,1.735),arch(b,r,1.735),arch(b,r+.13,1.735),arch(a,r+.13,1.735),ochre)
      }
      for(const i of [-1,1])box(mx+i*1.059,2.532,1.47,.342,.074,.54,stone)
      if(j===-2||j===1){
        line([mx,3.47,.15],[mx,3.068,.15],.012)
        post(mx,2.803,.15,.082,.256,0xffe6be,.113,6,bulbs)
        post(mx,3.05,.15,.136,.092,iron,.025,6)
      }
    }
    // The municipal porch has its own dark plinth and green ceramic pots.
    for(const x of [-6.31,6.31]) {
      post(x,.123,.735,.183,.309,0x386559,.304,11)
      post(x,.429,.735,.322,.082,0x3e7361,.291,11)
      post(x,.494,.735,.281,.189,0x304b27,.319,8)
      for(let j=0;j<8;j++){
        const a=j*2.399
        post(x+.137*sin(a),.611,.735+.137*cos(a),.175,.593+.062*cos(a*3),0x46603c,.019,6)
      }
      post(x,.616,.735,.2,.79,0x576332,.071,7)
    }
    box(0,6.229,.412,14.58,4.67,2.6,ivory)
    for(const [y,h,d] of [[4.068,.056,.17],[4.155,.079,.253],[7.816,.066,.094],[8.351,.088,.14],[8.455,.097,.241],[8.534,.072,.296]]) {
      box(0,y,1.731,14.681+d,h,d,ochre)
    }
    for(let j=-3;j<=3;j++) {
      const x=j*2.34
      box(x,6.253,1.737,.186,4.282,.097,ochre)
      box(x,4.061,1.738,.276,.218,.14,ochre)
      if(j===3)continue
      const u=x+1.17
      if(Math.abs(u)>2&&Math.abs(u)<4.2){
        box(u,6.436,1.748,1.062,1.36,.108,ochre)
        box(u,6.436,1.801,.886,1.168,.034,0xe8e5da)
        for(const i of [-1,1]){
          line([u+i*.301,6.676,1.844],[u+i*.283,6.166,1.844],.021,stone)
          line([u+i*.283,6.166,1.844],[u,5.984,1.844],.022,stone)
          line([u+i*.301,6.675,1.844],[u,6.611,1.844],.019,stone)
          for(let k=0;k<3;k++)post(u+i*(k+.5)*.084,6.759,1.841,.037,.113,stone,.018,5)
        }
        line([u-.261,6.405,1.844],[u+.261,6.405,1.844],.016,stone)
        line([u,6.048,1.844],[u,6.587,1.844],.018,stone)
        continue
      }
      opening(u,4.32,1.697,1.116,2.785,.297,ivory)
      balcony(u,4.232,1.734,1.6)
      for(let i=0;i<14;i++){
        const a=u-.851+i*.1215,b=a+.1215,t=(i%2===0?.054:-.054)
        line([a,7.44-t,1.815],[b,7.44+t,1.815],.048,ochre)
        if(i<10)for(const side of [-1,1])line([u+side*.86-t,7.44-i*.123,1.815],[u+side*.86+t,7.317-i*.123,1.815],.043,ochre)
      }
    }
    const stripes=[[0xa8143e],[0xba1b18,0xf5c11f,0xf5c11f,0xba1b18],[0x31884c,0xf9f5e1,0x252326],[0x183e89]]
    for(let i=0;i<4;i++)flag((i-1.5)*1.288,5.12,2.19,stripes[i])
    for(const j of [-1,1]){
      spindles(j*4.68,8.562,1.556,4.69,.783,16)
      for(const x of [2.34,4.68,7.016]){
        box(x*j,8.949,1.544,.26,.801,.272,ochre)
        post(x*j,9.342,1.544,.072,.264,ochre,.178)
        post(x*j,9.606,1.544,.164,.099,ochre,.04)
        post(x*j,9.704,1.544,.032,.069,iron,.012)
      }
    }
    const gable=(x:number)=>9.309+.81*Math.pow(Math.max(0,cos(x/2.36*pi/2)),.64)+.086*cos(4.04*x)
    for(let i=-18;i<18;i++) {
      const a=i*.13,b=a+.13
      for(const z of [1.372,1.724]){
        solid.quad(pt(a,8.569,z),pt(b,8.569,z),pt(b,gable(b),z),pt(a,gable(a),z),ivory)
      }
      solid.quad(pt(a,gable(a),1.724),pt(b,gable(b),1.724),pt(b,gable(b),1.372),pt(a,gable(a),1.372),ochre)
      line([a,gable(a)-.041,1.747],[b,gable(b)-.041,1.747],.075,ochre)
    }
    box(0,9.421,1.75,1.25,.78,.12,ochre)
    box(0,9.421,1.812,1.067,.593,.042,stone)
    box(0,8.832,1.781,.903,.444,.133,ochre)
    box(0,8.832,1.851,.772,.388,.058,stone)
    lettering('MONTIJO',0,9.419,1.84,.979,.296,'#c9bba8','#88725f')
    bellClock()
  }

  function canopy(x:number,y:number,width:number,depth:number,colour:number,stripe=colour) {
    const n=stripe===colour?4:Math.ceil(width/.136)
    for(let i=0;i<n;i++){
      const a=x-width/2+i*width/n,b=a+width/n
      solid.quad(pt(a,y,.108),pt(b,y,.108),pt(b,y-.68,depth),pt(a,y-.68,depth),i%2===0?colour:stripe)
      solid.quad(pt(a,y-.928,depth),pt(b,y-.928,depth),pt(b,y-.68,depth),pt(a,y-.68,depth),i%2===0?colour:stripe)
    }
    for (const j of [-1,1]) {
      const px=x+j*(width/2-.095)
      line([px,y-.823,.107],[px,y-.694,depth],.023,stone)
      line([px,y-.694,depth],[px,y,.1],.017,ivory)
    }
    box(x,y,.19,width+.08,.093,.23,stone)
  }

  // Low relief objects recessed in display cases, behind the metal crossbar.
  function merchandise(x:number,w:number,toys=false) {
    for(const y of [.511,1.173,1.836]) {
      box(x,y,.192,w,.046,.069,ash)
      for(let j=0;j<4;j++){
        const u=x+w*((j-1.5)/4),v=y+.032
        const hue=[0x986d43,0x76848f,0x854138,0xbb9268,0x617776][Math.floor(random()*5)]
        if(toys){
          const h=.121+random()*.282
          box(u,v+h/2,.196,w*.208,h,.034,hue)
          box(u,v+h*.72,.216,w*.189,.035,.01,ivory)
          box(u,v+h*.168,.216,w*.122,.043,.01,stone)
        }else{
          box(u,v+.115,.202,w*.2,.211,.039,hue)
          for(let k=0;k<4;k++)box(u,v+.043*k,.224,w*.195,.009,.009,wood)
        }
      }
    }
  }
  function doors(x:number,w:number,colour=wood,y=2.86) {
    box(x,1.56,.036,w,2.77,.144,colour)
    for (const i of [-1,1]){
      box(x+i*w*.237,1.63,.127,w*.438,y-.601,.087,glass)
      box(x+i*.094,1.139,.185,.034,.365,.059,0xbda16b,detail)
      box(x+i*w*.237,.338,.178,w*.446,.253,.057,colour)
    }
    box(x,y-.366,.17,w,.074,.056,colour)
    box(x,.13,.117,w+.064,.112,.51,stone)
  }
  function nave(w:number,front:boolean,h:number) {
    for(const i of [-1.5,-.5,.5,1.5]){
      const x=(w-.45)*i/3
      box(x,6.897,.1,.414,6.896,.168,ivory)
      for(const [y,width] of [[3.861,.524],[4.044,.46],[9.73,.491],[9.89,.587],[10.13,.651]])box(x,y,.159,width,.118,.218,ivory)
      if(front||Math.abs(i)===1.5){
        box(x,h+.483,.103,.38,.99,.382,ivory)
        post(x,h+.97,.1,.145,.284,stone,.078)
        post(x,h+1.254,.1,.119,.192,stone,.014)
      }
    }
    for(let j=-1;j<2;j++){
      const x=j*(w-.61)/3
      if(front&&j===0)doors(0,1.861)
      else opening(x,.35,.08,1.291,2.29,.109,stone,true)
      opening(x,4.031,.057,1.363,2.362,j===0&&front?.078:.05,ivory,true)
      if(j===0?front:!front)balcony(x,3.951,.192,2.212)
      else box(x,3.871,.173,1.214,.36,.25,ivory)
      if(front){
        opening(x,8.107,.023,.852,1.029,0,ivory,true)
        spindles(x,h+.111,.035,(w-.934)/3,.854,Math.floor(w*1.14))
      }
    }
    for(const [y,d] of [[3.432,.131],[10.172,.154],[10.235,.208],[10.317,.278]])box(0,y,.077,w+.15,.098,d,ivory)
    if(front){
      flag(-.451,4.711,.682,[0xae4033])
      flag(.157,4.711,.728,[0x23864b,ivory,0x262724])
      flag(.761,4.711,.682,[0xbc2023,0xfbc73b,0xfbc73b,0xbc2023])
      lettering('PLAZA DE ESPAÑA',-w*.428,3.029,.184,1.161,.366,'#e1e1dc','#29354c')
      lettering('CASA DEL NAVEGANTE',1.867,1.928,.157,1.146,.217,'#4e4b46','#fff1d0')
    }
  }
  function yellowBuilding(w:number,h:number) {
    for(const side of [-1,1])box(side*(w*.5-.194),h/2,.055,.376,h,.25,ivory)
    for(const y of [3.43,6.671,h-.047])box(0,y,.092,w+.093,.149,.271,ivory)
    for(let i=0;i<6;i++){
      const x=(i-2.5)*(w-1.024)/6
      doors(x,i===5?1.645:2.271)
      opening(x,3.649,.054,1.247,2.162,.891,ivory)
      balcony(x,3.632,.14,1.771)
      opening(x,7.028,.051,1.397,1.917,.115,ivory)
      balcony(x,7.01,.14,2.084,true)
      for(const y of [6.097,9.073]){
        const top=y<7?.166:.131
        let a:Point=[x-.827,y,.154]
        for(let k=1;k<=10;k++){
          const v=-1+2*k/10
          const b:Point=[x+.827*v,y+top*(1-v*v),.154]
          line(a,b,.061,ivory);a=b
        }
      }
      post(x,6.539,.31,.05,.334,ivory,.123)
      box(x,h+.382,0,.331,.784,.391,ivory)
    }
    for(const y of [h+.25,h+.714])box(0,y,.02,w,.031,.047,iron)
    canopy(-1.28,3.16,w-3.74,2.166,0xe5cc9d)
    for(const x of [-w*.44,0,w*.309])post(x,.073,2.1,.035,2.448,ivory)
  }

  function sideStreet(id:number,w:number,h:number,floors:number) {
    if(id===9836){ // Window gallery and burgundy awning of Confecciones Menayo.
      for(const j of [-1,0,1]){
        doors(j*2.091,j===0?1.497:2.047)
        if(j!==0)merchandise(j*2.091,1.851)
        opening(j*1.851,3.723,.129,1.77,1.749,.132,stone)
        for(let k=-4;k<=4;k++)box(j*1.851+k*.187,4.501,.251,.153,1.447,.061,k%2?0xb7b8b2:0xbfc4c1)
      }
      box(0,3.413,.098,w,.119,.785,ivory)
      canopy(0,3.24,w-.118,1.512,0x86232f)
      lettering('Menayo',-1.361,2.427,1.532,2.674,.313,'#791f2d','#fff8e4','italic bold 109px Georgia')
      lettering('CONFECCIONES',1.591,2.427,1.532,2.432,.303,'#791f2d','#fff4e6','bold 89px Arial')
      for(const [label,x,y,width] of [['CONFECCIONES',-1.063,6.642,4.29],['menayo',-1.896,5.992,2.384]] as const) {
        box(x,y,.246,width+.05,.628,.311,stone)
        lettering(label,x,y,.412,width,.564,'#fff7e6','#aa2020','900 111px Arial')
      }
      box(2.121,3.872,.611,.781,.567,.496,stone)
      for(let j=-3;j<=3;j++)box(2.121,3.872+.062*j,.87,.641,.019,.016,ash)
      return
    }
    if(id===9835){
      doors(-.82,1.363)
      doors(.76,1.314)
      merchandise(.76,1.144,true)
      canopy(.061,2.955,3.76,1.372,ivory,0xc3a682)
      box(0,3.242,.18,4,.485,.272,iron)
      lettering('Juguetes    Agudo    Regalos',0,3.238,.323,3.855,.428,'#302c2c','#f1ad6b','italic bold 95px Georgia')
      opening(0,3.874,.082,1.29,2.541,.827)
      balcony(0,3.787,.183,3.754)
      opening(0,6.892,.024,.772,.675,0,ivory,true)
      for(const j of [-1,1]) {
        box(j*1.843,4.04,.098,.244,7.96,.29,ivory)
        post(j*1.843,h+.201,.13,.072,.417,stone,.146)
        post(j*1.843,h+.618,.13,.14,.196,stone,.021)
      }
      return
    }
    if(id===8580){
      for(const j of [-1.5,-.5,.5,1.5]){
        opening(j*2.208,3.679,.112,2.021,1.704,0,0x82482b)
        doors(j*2.208,1.912,iron)
        if(Math.abs(j)>1)box(j*2.208,1.767,.163,1.525,.879,.062,0x37423c)
      }
      canopy(0,3.142,w-.24,.84,0x363436)
      lettering('BLANCO',0,2.382,.872,1.911,.341,'#353435','#fdf7e7')
      for(const j of [-1.5,-.5,.5,1.5])box(j*(w-.29)/3,h+.333,.06,.296,.722,.311,0xc99458)
      for(const y of [h+.37,h+.641])box(0,y,.043,w,.042,.062,iron)
      return
    }
    if(id===8589){
      opening(-.87,.691,.029,3.397,1.819,.08,stone,true)
      doors(2.549,1.215,0xa98353)
      for(const j of [-1,1])opening(j*2.873,3.403,.044,.952,2.031,.274)
      for(let j=-3;j<=3;j++){
        const a=j*.204
        at(3.23*sin(a),3.24*cos(a)-2.601,a,()=>{
          box(0,4.639,0,.68,2.719,.631,ivory)
          box(0,4.796,.321,.566,1.763,.119,glass)
          box(0,5.474,.388,.63,.036,.027,ivory)
          box(0,5.998,.064,.709,.129,.791,stone)
        })
      }
      lettering('English Academy',-.861,2.926,.252,3.496,.471,'#f1e7d4','#64463c','bold 93px Georgia')
      return
    }
    const bays=Math.max(2,Math.round(w/3.035))
    for(let j=0;j<bays;j++){
      const x=(j-(bays-1)/2)*(w-.467)/bays
      const width=Math.min(1.47,(w-.547)/bays-.568)
      doors(x,Math.min((w-.436)/bays-.291,2.136),id===8586?iron:wood)
      for(let k=1;k<floors;k++){
        const y=k*3.153+.271
        opening(x,y,.078,width,2.149,.119+random()*.753)
        if(id===8617||id===8120||k===1)balcony(x,y-.056,.13,width+.354)
      }
    }
    if(id===8106||id===8120) canopy(0,3.214,w-.34,1.386,id===8106?0xead8b8:0xa08c74)
    if(id===8106)lettering('NUEVO PLAZA',0,2.41,1.407,2.569,.29,'#e8d7b6','#563c2b')
    if(id===8586||id===8617) canopy(0,3.27,w-.261,1.43,id===8586?0x282526:0xa93838)
  }
  const styles: Record<number,[number,number,number]> = {
    8106:[0xf2e5d2,9.76,0],8120:[0xe6ccac,9.3,0],8127:[ivory,8.02,3],
    8580:[0xcfaa72,6.364,4],8583:[ivory,9.81,7],8584:[0xe8c578,6.78,0],
    8586:[0xf3da9f,6.972,3],8589:[0xf5ecd1,6.25,3],8606:[0xeee4d9,6.2,4],
    8610:[0xeddcc4,6.478,7],8617:[0xf3e7d2,9.89,6],9081:[0xf2d6a1,10.38,1],
    9835:[0xf9eed5,8.013,3],9836:[0xe7d097,7.048,0],9839:[0xf0e3c9,10.373,1]
  }
  for(const [id,floors,pts] of plots){
    const [paint,h,front]=styles[id]
    poly(pts,h,id===8127?0xbc6c49:id===9839?0xa29885:0xc98668)
    pts.forEach(([x,z],i)=>{
      const [X,Z]=pts[(i+1)%pts.length],dx=X-x,dz=Z-z,w=hypot(dx,dz)
      at((x+X)/2,(z+Z)/2,atan2(dz,-dx),()=>{
        if(id===8127&&i===3){arcade();return}
        const cut=id===8127&&(i===2||i===4)?1.676:0
        const a=-w/2+(i===2?cut:0),b=w/2-(i===4?cut:0)
        const top=cut?3.891:h
        solid.quad(pt(a,.016,0),pt(b,.016,0),pt(b,top,0),pt(a,top,0),id===8127?0xd7ad87:paint,.643)
        if(cut)solid.quad(pt(-w/2,top,0),pt(w/2,top,0),pt(w/2,h,0),pt(-w/2,h,0),ivory)
        if(id===8127){
          if(w>8)for(let k=a+1.6;k<b-.993;k+=2.763){
            opening(k,.951,.054,1.018,1.739,.19,ivory,true)
            opening(k,4.761,.044,1.211,1.831,.35)
          }
          box(0,h,.031,w,.174,.329,ochre)
          return
        }
        const hero=i===front||id===9839&&i===2
        if(hero){
          box(0,.468,.029,w,.828,.087,stone)
          box(0,h+.053,.002,w+.124,.146,.414,ivory)
          box(0,h-.071,.014,w+.055,.125,.283,stone)
          if(id===9839)nave(w,i===1,h)
          else if(id===9081)yellowBuilding(w,h)
          else sideStreet(id,w,h,floors)
        }else if(w>5.3&&(id===9835&&i===2||id===8617&&i===7||id===8580&&i===5||id===8106&&i===1)){
          for(let k=-w/2+1.5;k<w/2-.831;k+=3.015)for(let j=0;j<floors;j++)opening(k,j*3.01+.716,.024,1.017,1.771,.45,ivory,j===0)
        }
      })
    })
  }

  onFacade=false
  // Carve the promenade and the covered porch out of the sett field.
  // Joints, grates and inlay live in the stone shader so their depth is
  // identical to the walking surface at every distance.
  const paving = new Layer()
  const pavingIds:number[] = []
  function paver(p:Point,type:number,color:number) {
    const [x,y,z]=p
    const [u,v]=type>=6 ? cajalUV(x,z) : [x*cos(angle)-z*sin(angle),x*sin(angle)+z*cos(angle)]
    paving.uv.push(u*.82,v*.82)
    pavingIds.push(type)
    return paving.vertex([x,y,z],color)
  }
  function plain(path:Pair[],holes:Pair[][],height:number,type:number,col:number) {
    const ring=(p:Pair[])=>p.map(([x,z])=>new T.Vector2(x,z))
    const faces=T.ShapeUtils.triangulateShape(ring(path),holes.map(ring))
    const first=paving.positions.length/3
    for(const points of [path,...holes])
      for(const [x,z] of points)paver([x,height,z],type,col)
    for(const [u,v,w] of faces)paving.indices.push(first+u,first+w,first+v)
  }
  function slab(a:Point,b:Point,q:Point,d:Point,type:number,col:number) {
    const j=paver(a,type,col)
    // A tapered kerb has only one vertex at its flush end.
    if(a[0]===b[0] && a[1]===b[1] && a[2]===b[2]){
      paver(q,type,col); paver(d,type,col)
      paving.indices.push(j,j+1,j+2)
      return
    }
    paver(b,type,col); paver(q,type,col); paver(d,type,col)
    paving.indices.push(j,j+1,j+2,j,j+2,j+3)
  }
  const {halfWidth:a,halfDepth:b,kerb,walk,cobbles,coping,porch,dropLength} = grade
  const gap = 1.6
  const core:Pair[]=[localPoint(-a,-b),localPoint(a,-b),localPoint(a,b),localPoint(-a,b)]
  const fieldEdge:Pair[]=[]
  plain(core,[],walk,0,0xcac0b4)
  for(let i=0;i<4;i++) {
    const across=i%2===0
    const half=across?a:b, dist=across?b:a
    at(0,0,angle+i*pi/2,()=>{
      const u=half+kerb,w=dist+kerb,r=w+dropLength
      const edge=(x:number,z:number,y:number)=>pt(x,y,z)
      for(const [x,z] of [[-u,w],[-gap,w],[-gap,r],[gap,r],[gap,w]]) {
        const p=edge(x,z,0)
        fieldEdge.push([p[0],p[2]])
      }
      const ramp=edge(-gap,r,cobbles),lip=edge(gap,r,cobbles)
      slab(edge(-gap,dist,walk),ramp,lip,edge(gap,dist,walk),2,0xb4a692)
      for(const k of [-1,1]){
        const left=gap*k
        slab(edge(left,dist,coping),edge(left,w,coping),edge(u*k,w,coping),edge(half*k,dist,coping),2,0xb4a692)
        slab(edge(left,w,cobbles),edge(u*k,w,cobbles),edge(u*k,w,coping),edge(left,w,coping),2,0x897d70)
        slab(edge(left,dist,walk),edge(half*k,dist,walk),edge(half*k,dist,coping),edge(left,dist,coping),2,0x92867f)
        slab(edge(left,dist,walk),edge(left,w,cobbles+(walk-cobbles)*dropLength/(kerb+dropLength)),edge(left,w,coping),edge(left,dist,coping),2,0x817366)
        const m=paver(edge(left,w,cobbles+(walk-cobbles)*dropLength/(kerb+dropLength)),2,0x817366)
        paver(edge(left,w,cobbles),2,0x817366)
        paver(edge(left,r,cobbles),2,0x817366)
        paving.indices.push(m,m+1,m+2)
      }
    })
  }
  // Match the physical surface in northLevel, with actual risers so the
  // approach reads correctly at walking height and in a grazing shadow.
  const {u,half,landing,run,lower,upper}=northBay
  at(0,0,angle,()=>{
    const point=(side:number,d:number,y:number)=>pt(u+side*half,y,-b-d)
    const top=(start:number,end:number,lo:number,hi:number,col:number)=>{
      slab(point(-1,start,lo),point(1,start,lo),point(1,end,hi),point(-1,end,hi),2,col)
    }
    top(-landing,0,walk,upper,0xcac0b4)
    for(const k of [-1,1]){
      const p=point(k,-landing,walk),q=point(k,0,upper),r=point(k,0,walk)
      solid.quad(p,q,r,p,0xa69b8a)
    }
    for(const i of [0,1]){
      const start=i*run,end=start+run,y=i?lower:upper
      const next=i?cobbles:lower
      top(start,end-.036,y,y,0xd4cab8)
      top(end-.036,end,y,y,0xeee6d4)
      slab(point(-1,end,y),point(1,end,y),point(1,end,next),point(-1,end,next),2,0x786859)
      for(const k of [-1,1])
        slab(point(k,start,cobbles),point(k,start,y),point(k,end,y),point(k,end,cobbles),2,0x897562)
    }
  })
  // The colonnade replaces a section of the western outline, with the
  // tall side facing the old town hall, and no overlapping ground faces.
  const ring=outerRing
  plain(ring,[fieldEdge],cobbles,1,0x988e87)
  cajalPaving(slab)
  plain(porchRing,[],porch,3,0x898581)
  function skirt(path:Pair[],level:number) {
    for(let i=0;i<path.length;i++){
      const [x,z]=path[i],[u,v]=path[(i+1)%path.length]
      slab([x,-.018,z],[u,-.018,v],[u,level,v],[x,level,z],2,0x867c74)
    }
  }
  for(let i=0;i<ring.length;i++){
    const [x,z]=ring[i],[u,v]=ring[(i+1)%ring.length]
    if(porchRing.includes(ring[i])&&porchRing.includes(ring[(i+1)%ring.length]))continue
    if(cajalMouth.includes(ring[i])&&cajalMouth.includes(ring[(i+1)%ring.length]))continue
    slab([x,-.018,z],[u,-.018,v],[u,cobbles,v],[x,cobbles,z],2,0x867c74)
  }
  skirt(porchRing,porch)
  const glows:[Point,number][]=[]
  // A shallow catenary between steel ties. Cable vertices coincide with
  // socket positions so the pendants stay attached at both detail levels.
  function festoon(x0:number,x1:number,z:number,y0:number,y1:number,sag:number){
    const steps=Math.round(Math.abs(x1-x0)/.924)
    const facets=mobile?4:6
    let last:Point=[x0,y0,z]
    for(let i=1;i<=steps;i++){
      const u=i/steps,x=x0+(x1-x0)*u
      const drop=(Math.cosh(.78)-Math.cosh(.78*(2*u-1)))/(Math.cosh(.78)-1)
      const y=y0+(y1-y0)*u-sag*drop
      const next:Point=[x,y,z]
      line(last,next,.0085,0x35312d)
      last=next
      if(i===steps)continue
      const b=y-.124-.009*sin(i*4.771+z)
      line(next,[x,b+.047,z],.0145,0x282728)
      const col=i%4===0?0xffead0:0xfff0d7
      const top=bulbs.vertex(pt(x,b+.052,z),col,.78)
      const foot=bulbs.vertex(pt(x,b-.058,z),col)
      for(let j=0;j<facets;j++){
        const angle=j*pi*2/facets
        const v=bulbs.vertex(pt(x+.047*sin(angle),b,z+.047*cos(angle)),col)
        const following=j+1<facets?v+1:foot+1
        bulbs.indices.push(v,following,top,v,foot,following)
      }
      glows.push([pt(x,b,z),.196])
    }
  }
  function bandstand(){
    const d=bandstandApothem,half=d*Math.tan(pi/8)
    const levels=[.767,.593,.420,.246]
    const path:Pair[]=[]
    for(let i=0;i<8;i++){
      const t=angle+pi/8+i*pi/4
      path.push([d*sin(t)/cos(pi/8),d*cos(t)/cos(pi/8)])
    }
    plain(path,[],.76,4,0xc3bfb9)
    for(let j=0;j<8;j++){
      at(0,0,j*pi/4,()=>{
        const width=1.62, entrance=j===2||j===6
        const panel=(start:number,end:number)=>{
          for(let row=0;row<2;row++){
            const lower=row===0?walk:.413,upper=row===0?.413:.723
            const count=Math.ceil((end-start)/.91)
            for(let k=0;k<count;k++){
              const a=start+k*(end-start)/count, b=start+(k+1)*(end-start)/count
              const colour=(k+row)%2===0?0xc1bfb9:0xb6b5b1
              solid.quad(pt(a,lower,d),pt(b-.007,lower,d),pt(b-.007,upper-.006,d),pt(a,upper-.006,d),colour,.873)
              solid.quad(pt(b-.007,lower,d),pt(b,lower,d),pt(b,upper-.006,d),pt(b-.007,upper-.006,d),0x726c61)
            }
            solid.quad(pt(start,upper-.006,d),pt(end,upper-.006,d),pt(end,upper,d),pt(start,upper,d),0x777069)
          }
          solid.quad(pt(start,.723,d),pt(end,.723,d),pt(end,.76,d),pt(start,.76,d),0xd6d2cd)
          const u=(start+end)/2,w=end-start-.027
          const v=d-.068,h=1.697
          for(const y of [.824,h])box(u,y,v,w,.032,.048,iron,detail)
          for(const k of [-1,1]){
            const a=u+k*(w*.5-.034)
            post(a,.76,v,.047,.968,iron)
            post(a,1.724,v,.066,.059,iron,.052)
            post(a,1.783,v,.052,.04,iron,.013)
          }
          if(w<1.6){
            const n=Math.floor(w/.121)
            for(let k=1;k<n;k++){
              const a=u+(k/n-.5)*w
              line([a,.766,v],[a,h,v],.009)
            }
          }else{
            // Wrought-iron circular medallions in a crossed frame.
            for(let k=0;k<4;k++){
              const mid=u+((k+.5)/4-.5)*w
              const bars=mobile?12:21
              for(const i of [-1,1]){
                const a=mid+i*w/8
                if(i>0||k===0)line([a,.76,v],[a,h,v],.016)
                line([a,.833,v],[mid-.043*i,1.26,v],.011)
                line([a,h,v],[mid-.043*i,1.26,v],.011)
              }
              for(const radius of [0.252,0.193]){
                if(mobile&&radius<.2)continue
                for(let l=0;l<bars;l++){
                  const t=l*2*pi/bars,q=(l+1)*2*pi/bars
                  line([mid+radius*sin(t),1.26+radius*cos(t),v+.012],
                    [mid+radius*sin(q),1.26+radius*cos(q),v+.012],.012)
                }
              }
              post(mid,1.21,v+.013,.046,.078,iron)
            }
          }
        }
        if(!entrance){panel(-half,half);return}
        panel(-half,-width/2); panel(width/2,half)
        // Four exposed stone risers. The front edge of each tread meets
        // the next riser directly. No hidden lid behind the entrance.
        solid.quad(pt(-width/2,.76,d),pt(width/2,.76,d),pt(width/2,levels[0],d),pt(-width/2,levels[0],d),0xb9b5b1)
        for(let i=0;i<4;i++){
          const top=levels[i],bottom=levels[i+1]??walk
          const a=d+i*.302, b=a+.302, w=width/2
          slab(pt(-w,top,a),pt(-w,top,b-.012),pt(w,top,b-.012),pt(w,top,a),5,0xd1cdc7)
          slab(pt(-w,top,b-.012),pt(-w,top-.012,b),pt(w,top-.012,b),pt(w,top,b-.012),5,0xe5e1d8)
          solid.quad(pt(-w,bottom,b),pt(w,bottom,b),pt(w,top-.012,b),pt(-w,top-.012,b),0xc7c5c0,.765)
          for(const k of [-1,1]){
            solid.quad(pt(w*k,walk,a),pt(w*k,walk,b),pt(w*k,top-.012,b),pt(w*k,top,a),0xb9b5b1,.787)
          }
        }
        for(const k of [-1,1]){
          const u=k*width*.5
          line([u,1.717,d-.068],[u,1.193,d+1.191],.019)
          post(u,.071,d+1.191,.026,1.122,iron)
          for(let i=0;i<4;i++){
            const z=d+.18+i*.302
            line([u,levels[i],z],[u,1.613-i*.126,z],.007)
          }
        }
        box(-1.215,.483,d+.021,.44,.247,.037,iron)
        for(const k of [-1,1])for(const l of [-1,1])
          box(-1.215+k*.186,.483+l*.094,d+.047,.013,.013,.016,0xb29571,detail)
      })
    }
    // The central frame remains open to the sky. Long strings span it
    // east to west. Shorter bays share anchors with the southern awnings.
    const dyes=[0xa82222,0xe5641b,0xf5c93c,0x187646,0x243b84,0x573480]
    for(const k of [-1,1]){
      const x=k*18.136
      line([x,5.364,-4.045],[x,5.364,4.045],.012)
      festoon(-18.136,18.136,k*1.847,5.364,5.364,k<0?.476:.534)
    }
    for(const k of [-1,1])for(const j of [-1,1]){
      const x=k*1.683,z=j*4.045
      post(x,.77,z,.073,4.52,iron,.054)
      post(x,5.29,z,.061,.084,stone,.034)
      const target=j*14.139
      post(x,target>0?.063:.059,target,.086,5.367,iron,.054)
      const a=x,b=k*18.136
      const z0=z,z1=z0+j*6.86
      line([x,5.238,z],[x,5.35,target],.01)
      line([x,5.349,target],[b,5.39,target],.009)
      post(b,.069,z0,.064,5.41,iron,.044)
      line([a,5.232,z0],[b,5.364,z0],.011)
      line([b,5.364,z0],[b,5.39,target],.012)
      post(b,.069,target,.058,5.346,iron,.043)
      if(j<0){
        const t=.491
        festoon(a,b,z0+(target-z0)*t,5.238+.112*t,5.364+.026*t,.239)
        continue
      }
      const t=(z1-z0)/(target-z0)
      const y1=5.238+.112*t,y2=5.364+.026*t
      line([a,y1,z1],[b,y2,z1],.011)
      for(let p=0;p<6;p++){
        const a0=k*(8.764+p*1.217),a1=a0+k*1.076
        const level=(u:number,y:number,Y:number)=>y+(u-a)*(Y-y)/(b-a)
        cloth([a0,level(a0,5.232,5.364),z0],[a1,level(a1,5.232,5.364),z0],
          [a0,level(a0,y1,y2),z1],[a1,level(a1,y1,y2),z1],dyes[p],.666+.075*sin(p*1.652),.074)
      }
    }
  }
  at(0,0,angle,bandstand)

  // Cast-iron turned pieces. Adjacent collars share their rings to avoid
  // stacks of hidden caps. The flutes catch sunlight along the shaft.
  function turning(x:number,profile:[number,number][],colour:number,n:number,flute=0){
    let bottom=detail.positions.length/3
    for(let i=0;i<profile.length;i++){
      const [y,radius]=profile[i]
      for(let j=0;j<n;j++){
        const a=pi*2*j/n,r=radius*(j%2===0?1:1-flute)
        const v=detail.vertex(pt(x+r*sin(a),y,r*cos(a)),colour,j%2===0?1:.86)
        if(!i)continue
        const u=bottom+j,q=bottom+(j+1)%n
        detail.indices.push(u,q,q+n,u,q+n,v)
      }
      bottom=detail.positions.length/3-n
    }
  }
  function lamp() {
    const enamel=0x32353a,bronze=0x665342,edging=0x4c4946
    const n=mobile?6:10
    turning(0,[[.064,.235],[.121,.245],[.163,.226],[.213,.199],[.843,.186],[.881,.22],
      [.95,.239],[1.031,.197],[1.111,.154],[1.178,.159],[1.33,.105]],enamel,n)
    turning(0,[[1.31,.111],[1.445,.096],[3.851,.067],[3.944,.074]],enamel,n*2,.104)
    turning(0,[[3.93,.077],[3.985,.128],[4.086,.164],[4.171,.116],[4.243,.083],
      [4.405,.111],[4.48,.142],[4.54,.088],[4.669,.131],[4.72,.083],[4.771,.114],
      [4.86,.074],[4.988,.091],[5.077,.052]],enamel,n)
    // Moulded beads at the plinth and the brass bobbin below the top lantern.
    for(const [h,r] of [[.217,.21],[.799,.197],[1.132,.174],[1.384,.119],[3.794,.083],[4.33,.116]]){
      if(!mobile||h<1.38)turning(0,[[h-.018,r*.9],[h,r],[h+.018,r*.89]],edging,n)
    }
    turning(0,[[4.833,.069],[4.889,.102],[4.964,.112],[5.018,.083],[5.044,.061]],bronze,n)
    const cup=(x:number,y:number)=>{
      // Open cradle, frosted taper, stepped rain cap and leaf crown.
      turning(x,mobile?[[y,.054],[y+.059,.042],[y+.147,.115]]:
        [[y,.054],[y+.044,.071],[y+.062,.042],[y+.129,.107],[y+.147,.115]],enamel,6)
      post(x,y+.139,0,.104,.312,0xffefd7,.158,6,bulbs)
      for(let i=0;i<6;i+=mobile?2:1){
        const t=i*pi/3
        line([x+.108*sin(t),y+.115,.108*cos(t)],[x+.164*sin(t),y+.45,.164*cos(t)],.0078,enamel)
      }
      turning(x,mobile?[[y+.443,.155],[y+.489,.198],[y+.577,.063],[y+.651,.012]]:
        [[y+.443,.155],[y+.463,.191],[y+.489,.198],[y+.513,.159],
          [y+.567,.086],[y+.594,.054],[y+.618,.069],[y+.651,.012]],enamel,n)
      for(let i=0;i<4;i++){
        const a=i*pi/2,dx=sin(a),dz=cos(a)
        detail.quad(pt(x+.035*dx,y+.56,.035*dz),pt(x+.085*dx-.032*dz,y+.632,.085*dz+.032*dx),
          pt(x+.091*dx,y+.681,.091*dz),pt(x+.085*dx+.032*dz,y+.632,.085*dz-.032*dx),edging)
      }
      glows.push([pt(x,y+.287,0),.682])
    }
    cup(0,5.04)
    for(let k=0;k<4;k++){
      at(0,0,k*pi/2,()=>{
        const high=k%2===0, reach=high?.581:.498
        const base=high?4.278:4.052, rise=high?.588:.298
        const segments=mobile?5:8
        let p:Point=[.085,base,0]
        for(let i=1;i<=segments;i++){
          const u=i*pi/(2*segments)
          const q:Point=[.085+(reach-.085)*sin(u),base+rise*(1-cos(u)),0]
          line(p,q,.038-.009*i/segments,enamel)
          p=q
        }
        // Each C-scroll grows out of its own branch and curls back inward.
        const span=high?.165:.114, turns=mobile?9:14
        p=[reach*.524,base+rise*.088,0]
        for(let i=1;i<=turns;i++){
          const t=i/turns,a=t*pi*2.35-pi/2,r=span*(1-.79*t)
          const q:Point=[reach*.524+r*cos(a),base+rise*.088+span+r*sin(a),0]
          line(p,q,.014,edging)
          p=q
        }
        if(!mobile)post(p[0],p[1]-.023,0,.027,.046,bronze,.019,5)
        turning(reach,[[base+rise-.09,.048],[base+rise-.043,.079],[base+rise,.053]],edging,6)
        cup(reach,base+rise)
      })
    }
  }
  for(const [x,z] of lamps)at(x,z,.2,lamp)
  // Stone inlay at the foot of the west lamp, flush with the pavers.
  at(lamps[0][0],lamps[0][1]+.55,.2,()=>{
    const inset=(ax:number,az:number,bx:number,bz:number)=>{
      const w=.013/hypot(bx-ax,bz-az),u=w*(bz-az),v=w*(ax-bx)
      detail.quad(pt(ax-u,.074,az-v),pt(bx-u,.074,bz-v),pt(bx+u,.074,bz+v),pt(ax+u,.074,az+v),0x433f3a)
    }
    inset(-.299,-.122,-.245,-.177)
    inset(-.245,-.177,-.245,.177)
    inset(-.306,.177,-.184,.177)
    for(let i=0;i<3;i++){
      const x=-.067+i*.185
      for(const z of [-.177,0,.177])inset(x-.057,z,x+.057,z)
      for(const k of [-1,1]){
        const edge=x+k*.068
        inset(edge,-.169,edge,-.008)
        if(k===1||i>0)inset(edge,.008,edge,.169)
      }
    }
  })

  const shade=new Layer(),crown=new Layer(mobile)
  // The coffee service shares the furniture mesh. Keep its silhouette on
  // mobile without paying for the small chrome fittings or the cutlery.
  function coffee(x:number,side:number) {
    const z=.203*side
    post(x,.861,z,.081,.013,0xeee9da,.091)
    post(x,.874,z,.032,.069,0xfffcf4,.049)
    post(x,.943,z,.042,.001,0x693416)
    if(mobile)return
    rod([x+.035,.884,z],[x+.069,.904,z],.007,ivory)
    rod([x+.069,.904,z],[x+.071,.927,z],.007,ivory)
    rod([x+.071,.927,z],[x+.045,.93,z],.007,ivory)
    rod([x-.056,.88,z-.045],[x-.072,.881,z+.083],.006,0xb7aaa0)
  }
  function bistro(x:number,z:number,angle:number,colour:number,silver=false,parasol=true) {
    at(x,z,angle,()=>{
      const frame=silver?0xe1e0d9:0x393834
      shadow(0,0,1.56,.058,.32)
      if(parasol){
        post(0,.051,0,.145,.128,frame,.062)
        post(0,.179,0,.041,2.811,frame,.029)
      }
      for(let j=0;parasol&&j<8;j++) {
        const a=j*pi/4,b=a+pi/4
        const p=pt(1.66*sin(a),2.461,1.66*cos(a)),q=pt(1.66*sin(b),2.461,1.66*cos(b))
        solid.quad(p,q,pt(.07*sin(b),2.952,.07*cos(b)),pt(.07*sin(a),2.952,.07*cos(a)),colour,.871)
        solid.quad(pt(1.66*sin(a),2.324,1.66*cos(a)),pt(1.66*sin(b),2.324,1.66*cos(b)),q,p,colour,.787)
        line([0,2.891,0],[1.62*sin(a),2.432,1.62*cos(a)],.012,stone)
      }
      for(const k of [-1,1]){
        post(k*.702,.052,0,.185,.07,frame)
        post(k*.702,.122,0,.039,.693,frame)
        post(k*.702,.815,0,.391,.046,silver?ivory:wood,.391,10)
        shadow(k*.702,0,.51,.058,.49)
        if(silver||k===1){
          const index=Math.round(Math.abs(z*7+x*3))+k
          if(index%3) {
            const u=k*.702-.191
            box(u,.918,0,.078,.114,.135,0xb95a37,detail)
            box(u,.977,0,.073,.01,.129,ivory,detail)
            box(u,.997,.01,.008,.036,.089,ivory,detail)
          }
          if(index%4===0)coffee(k*.702,1)
          if(index%5===1)coffee(k*.702,-1)
        }
        for (const j of [-1,1])at(k*.701,j*(.619+random()*.19),j===1?.087:3.18,()=>chair(frame))
      }
    })
  }
  function chair(frame:number,count=1){
    shadow(0,0,.441,.057,count>1?.53:.36)
    for(let i=0;i<count;i++){
      const base=i*.081
      // Only the upper rim and one slat are visible in a nested stack.
      const upper=i===count-1
      if(upper||!mobile)box(0,.512+base,0,.454,.034,.424,frame,detail)
      else detail.quad(pt(-.225,.49+base,-.211),pt(.225,.49+base,-.211),
        pt(.225,.529+base,-.211),pt(-.225,.529+base,-.211),frame)
      for(const k of [-1,1]){
        if(upper||!i||!mobile){
          line([k*.242,.052+base,.236],[k*.216,.527+base,.184],.018,frame)
          line([k*.248,.052+base,-.241],[k*.218,.506+base,-.19],.018,frame)
        }
        if(!upper)continue
        line([k*.216,.522+base,.185],[k*.223,.953+base,.254],.017,frame)
        if(mobile)continue
        line([k*.219,.516+base,-.178],[k*.23,.713+base,-.163],.013,frame)
        line([k*.23,.713+base,-.163],[k*.223,.718+base,.218],.018,frame)
      }
      for(let j=upper?0:3;j<=3;j++){
        const z=.209+j*.016,y=.681+base+j*.082
        if(mobile)detail.quad(pt(-.222,y-.03,z),pt(.222,y-.03,z),pt(.222,y+.03,z+.008),pt(-.222,y+.03,z+.008),frame,.8)
        else for(const k of [-1,1])rod([k*.222,y,z],[0,y,z+.035],.023,frame)
      }
    }
  }
  for(let i=0;i<4;i++){
    const south=terraces[2*i],east=terraces[2*i+1]
    bistro(south.x,south.z,south.yaw,ivory,true,south.shade)
    bistro(-30.8+1.77*i,-7.278+2.811*i,.564,0xffeed3)
    bistro(east.x,east.z,east.yaw,0xe7d3b1,true,east.shade)
  }
  for(const [x,z,yaw,count] of stacks)at(x,z,yaw,()=>chair(0xecebe6,count))
  const clearPanel=new Layer()
  const cafeLight:Point[]=[]
  // Bracket between the shutters on the east facade, above the fixed
  // awning. The retaining scroll, shade and light belong to the same bay.
  at(31.43,-17.595,-1.4856,()=>{
    box(0,4.421,.089,.147,.464,.161,iron,detail)
    line([0,4.59,.138],[0,4.59,1.108],.035,iron)
    let a:Point=[0,4.207,.128]
    for(let i=1;i<=12;i++){
      const t=i/12,turn=t*pi*2.15
      const b:Point=[0,4.379-.174*cos(turn)*(1-.66*t),.548+.188*sin(turn)*(1-.66*t)]
      line(a,b,.016,iron)
      a=b
    }
    line([0,4.234,.137],[0,4.579,.946],.021,iron)
    at(0,1.069,0,()=>{
      turning(0,[[4.528,.036],[4.612,.065],[4.728,.123],[4.764,.124]],iron,6)
      post(0,4.757,0,.118,.334,0xffefd7,.176,6,bulbs)
      for(let j=0;j<6;j++){
        const a=pi*j/3
        line([.123*cos(a),4.752,.123*sin(a)],[.18*cos(a),5.099,.18*sin(a)],.011,iron)
      }
      turning(0,[[5.08,.187],[5.117,.242],[5.251,.084],[5.324,.053],[5.402,.006]],iron,6)
      glows.push([pt(0,4.928,0),.795])
    })
  })
  at(screen.x, screen.z, screen.yaw, ()=>{
    const w=screen.width, half=w/2, canvas=0xf5ebd7
    box(0,.347,0,w,.584,.044,canvas,detail)
    box(0,2.284,0,w,.232,.063,canvas,detail)
    box(0,.087,0,w,.065,.058,0x928979,detail)
    clearPanel.quad(pt(-half,.61,0),pt(half,.61,0),pt(half,2.18,0),pt(-half,2.18,0),0xc7d7e5,.48)
    for(let i=-6;i<=6;i++){
      const u=i*w/12, upright=i%6===0
      box(u,1.396,0,upright?.047:.011,1.576,upright?.061:.009,canvas,detail)
      if(upright)for(const y of [.65,2.143])box(u,y,0,.064,.043,.071,0x797972,detail)
    }
    for(let j=0;j<=6;j++)box(0,.626+j*.258,0,w,.012,.012,canvas,detail)
    for(const k of [-1,1]){
      box(k*(half-.04),.073,0,.147,.045,.36,iron,detail)
      shadow(k*(half-.04),0,.41,.058,.38)
    }
    // Two bays of canvas. Wire, gussets and gutter stay stationary as the
    // fabric between rafters flexes. End hoops land on the paving, clear
    // of the route from the gardens into Ramón y Cajal.
    const ridge=2.829,edge=2.442
    for(let i=0;i<3;i++){
      const z=-i*canvasRun/2
      box(0,edge-.071,z,w,.071,.052,0xe6e1d7,detail)
      for(const k of [-1,1]){
        const x=k*(half-.04)
        line([x,edge,z],[0,ridge,z],.038,ivory)
        line([x*.46,edge-.097,z],[x*.11,ridge-.084,z],.018,stone)
        if(i){
          box(x,1.228,z,.063,2.369,.063,ivory,detail)
          box(x,.077,z,.151,.046,.319,iron,detail)
          shadow(x,z,.45,.057,.52)
        }
        if(i===2)continue
        const next=z-canvasRun/2
        cloth([0,ridge,z],[x,edge,z],[0,ridge,next],[x,edge,next],0xfff9eb,.039,.012)
        box(x,2.314,(z+next)*.5,.034,.26,canvasRun/2,canvas)
        box(x,2.173,(z+next)*.5,.04,.018,canvasRun/2,0xb6a88f,detail)
      }
      if(i<2){
        const centre=z-canvasRun/4
        box(0,2.623,centre,.057,.072,1.58,0xb2aba1,detail)
        box(0,2.579,centre,.05,.024,1.55,0xffddb4,bulbs)
        glows.push([pt(0,2.547,centre),.751])
        cafeLight.push(pt(0,.067,centre))
      }
    }
    const tip=solid.vertex(pt(0,ridge,.007),canvas)
    solid.vertex(pt(-half+.04,edge,.007),canvas,.85)
    solid.vertex(pt(half-.04,edge,.007),canvas,.85)
    solid.indices.push(tip,tip+1,tip+2)
    box(0,2.408,0,w,.079,.055,canvas)
  })
  at(southPanel.x,southPanel.z,southPanel.yaw,()=>{
    const {width,depth}=southPanel
    function panel(w:number,n:number){
      for(let i=0;i<=n;i++)box(-i*w/n,1.149,0,.055,2.194,.058,ivory,detail)
      box(-w/2,.287,0,w,.468,.052,ivory,detail)
      box(-w/2,.079,0,w,.045,.064,ash,detail)
      box(-w/2,.525,0,w,.038,.061,0xc0b29f,detail)
      box(-w/2,2.056,0,w,.382,.058,0xb1a599,detail)
      box(-w/2,1.882,0,w,.024,.072,ivory,detail)
      clearPanel.quad(pt(-w,.54,0),pt(0,.54,0),pt(0,1.874,0),pt(-w,1.874,0),0xb2cedd,.62)
      for(let i=0;i<n;i++)shadow(-(i+.5)*w/n,0,1.139,.058,.32)
    }
    panel(width,4)
    at(0,0,pi/2,()=>panel(depth,2))
    for(let i=0;i<4;i++){
      const a=-width*i/4,b=a-width/4
      solid.quad(pt(a,2.227,0),pt(a,2.466,depth),pt(b,2.466,depth),pt(b,2.227,0),0xbfb8ab,.841)
      line([a,2.198,0],[a,2.436,depth],.033,ivory)
    }
    box(-width/2,2.24,depth*.53,1.4,.046,.048,0xffe6bc,bulbs)
    cafeLight.push(pt(-width/2,.067,depth*.53))
    glows.push([pt(-width/2,2.17,depth*.53),.672])
  })

  function shadow(x:number,z:number,r:number,y=.075,opacity=.39) {
    const n=mobile?12:18
    const a=shade.vertex(pt(x,y,z),0xffffff)
    shade.uv.push(opacity,0)
    for(let i=0;i<n;i++){
      const v=2*pi*i/n
      shade.vertex(pt(x+r*sin(v),y,z+r*cos(v)),0xffffff)
      shade.uv.push(0,0)
      shade.indices.push(a,a+1+i,a+1+(i+1)%n)
    }
  }
  for(const [x,z] of lamps)shadow(x,z,.92)
  shadow(0,0,6.43,.076,.527)
  function palm(h:number){
    // Continuous stem with interlocking leaf scars. Reuse each ring once
    // and avoid the stack of overlapping octagonal caps along the trunk.
    const rows=Math.floor(h/(mobile?.172:.137)), n=mobile?10:16
    let previous=0
    for(let i=0;i<=rows;i++){
      const t=i/rows, shaft=.266+.047*cos(t*5.96)+.064*Math.pow(t,6)+.042*Math.exp(-t*18)
      const first=solid.positions.length/3
      for(let j=0;j<n;j++){
        const a=pi*(2*j+(i%2))/n+.005*i
        const ridge=.5+.5*cos(j*57.1+i*31.7)
        const r=shaft+.024*ridge+.012*sin(4*a+i*.29)
        const color=[0x866349,0x967559,0x83624b,0x725441,0x9b7758][(3*i+7*j)%5]
        const y=t*h+Math.sin(j*23.4+i*8.46)*.021
        const id=solid.vertex(pt(r*sin(a),y,r*cos(a)),color,.82+ridge*.25)
        solid.finish![id]=7
        if(!i)continue
        const bottom=previous+(j+(i%2))%n, right=first+(j+1)%n
        const corner=previous+(j+(i%2)+1)%n
        solid.indices.push(first+j,bottom,right,bottom,corner,right)
      }
      previous=first
    }
    const leaves=mobile?23:33
    for(let i=0;i<leaves;i++){
      const outer=(i+.5)/leaves
      const len=2.385+outer*1.634+random()*.783
      const green=[0x69723d,0x6f874b,0x46603f,0x64743f,0x8a944c,0x38553a][i%6]
      at(0,0,i*2.399+.271*sin(cx+cz),()=>{
        const f=(t:number):Point=>[.46*t*t*sin(i),h+.161-outer*.539+4.291*t-(1.062+outer*5.831)*t*t,len*t*(.539+.577*outer)]
        const n=foliage?(mobile?5:9):(mobile?16:26)
        for(let j=0;j<n;j++){
          const a=j/n,b=(j+1)/n
          const p=f(a),q=f(b)
          if(foliage) {
            for(const sign of [-1,1]){
              const w=sign*(.592-.21*a),d=sign*(.592-.21*b)
              const v0=.006+.487*a,v1=.006+.487*b,u=.25+.241*sign
              crown.quad(pt(p[0]+w,p[1]-.189,p[2]),pt(...p),pt(...q),pt(q[0]+d,q[1]-.189,q[2]),0xd4e090,.733)
              crown.uv.push(u,v0,.25,v0,.25,v1,u,v1)
            }
            continue
          }
          if(j%2===0)rod(p,f(Math.min(a+2/n,1)),.029-.024*a,outer>.789?0x766336:0x85854a,crown)
          if(j<2)continue
          for(const k of [-1,1]){
            const w=(.079+.419*Math.pow(sin(pi*a),.721))*(.804+random()*.399)
            const u=p[1]-.28*w-.1*random()
            const z=p[2]+w*(.633+a*.631)
            crown.quad(pt(...p),pt(...q),pt(p[0]+k*w*.931,u-.134,z+.079),pt(p[0]+k*w,u-.146,z),green,.685)
          }
        }
      })
    }
    for(let k=0;k<8;k++)post(.308*sin(k*2.399),h-.813+random()*.39,.308*cos(k*2.399),.069,.394,0xb67522,.178,6)
  }
  const flex:number[]=[]
  function sway(x:number,z:number,palm:boolean){
    // Shared blade edges use the same bend. The collar around the trunk
    // stays fixed, and the long leaf tips carry the full movement.
    for(let i=flex.length*3;i<crown.positions.length;i+=3){
      const dx=crown.positions[i]-x,dz=crown.positions[i+2]-z
      const t=palm&&foliage?(crown.uv[2*i/3+1]-.006)/.487:
        Math.min(1,Math.max(0,(hypot(dx,dz)-.29)/(palm?3.72:2.63)))
      flex.push(t*t*(palm?.197:.077))
    }
  }
  for(const [x,z,h] of montijoPalms){
    at(x,z,0,()=>palm(h))
    sway(x,z,true)
    shadow(x,z,3.567,.078,.267)
    shadow(x,z,1.121,.079,.493)
  }
  function planeTree(){
    const trunk=0x8c816e
    post(0,.063,0,.209,2.54,trunk,.141)
    for(let k=0;k<5;k++)at(0,0,k*2.399,()=>{
      const h=3.866+random()*1.726,z=.833+random()*.693
      line([0,2.31,0],[.177,3.01,z*.48],.098,trunk)
      line([.177,3.01,z*.48],[0,h,z],.081,trunk)
      for(const sign of [-1,1]){
        const x=sign*(.482+random()*.494),y=h+.083+random()*1.133
        line([0,h-.23,z],[x,y,z+.591],.048,trunk)
        for(let j=0;j<(mobile?26:53);j++){
          const t=j*2.399
          const v=random()*2-1,d=Math.sqrt(1-v*v)*(.74+random()*.684)
          const u=x+d*sin(t),b=y+v*1.47,p=z+cos(t)*d
          const size=(foliage?(mobile?.793:.594):(mobile?.457:.36))+random()*.283
          const tone=foliage?(v>.63?0xe1e18e:v<-.47?0x839791:[0xd6cda6,0xc0cf97,0xacbf99,0xb9c998][j%4])
            :(v>.63?0x8b9b52:v<-.47?0x395636:[0x587041,0x748641,0x66793e,0x486439][j%4])
          if(foliage)crown.uv.push(.005,.505,.494,.505,.494,.994,.005,.994)
          const dx=size*cos(t),dz=size*sin(t)
          crown.quad(pt(u-dx,b-size*.952,p+dz),pt(u+dx,b-size*.41,p-dz),pt(u+dx*.484,b+size,p-dz*.43+size*.169),pt(u-dx*.81,b+size*.722,p+dz*.874+size*.116),tone,.58)
        }
      }
    })
  }
  for(const [x,z] of trees){
    at(x,z,0,planeTree)
    sway(x,z,false)
    shadow(x,z,4.218,.08,.223);shadow(x,z,1.9,.081,.472)
  }
  // Back-to-back ironwork. The street side sits on the low garden wall,
  // the square side carries a slatted seat above the cream stone plinth.
  const charcoal=0x26282a, limestone=0xe3d5bb
  function grille(length:number,z:number,y:number,height:number) {
    const half=length/2,bays=Math.ceil(length/1.53)
    for(const level of [y,y+height])line([-half,level,z],[half,level,z],.019,charcoal)
    for(let i=0;i<=bays;i++){
      const x=-half+length*i/bays
      line([x,y-.068,z],[x,y+height+.05,z],.029,charcoal)
      const top=y+height
      at(x,z,0,()=>{
        turning(0,[[top+.003,.029],[top+.048,.051],[top+.074,.036],
          [top+.131,.06],[top+.166,.048],[top+.213,.002]],charcoal,mobile?5:8,.19)
      })
      if(i===bays)continue
      const n=Math.ceil(length/bays/.246),pitch=length/bays/n
      for(let j=0;j<n;j++){
        const a=x+j*pitch,b=a+pitch
        line([a,y,z],[b,y+height,z],.0105,charcoal)
        line([b,y,z],[a,y+height,z],.0105,charcoal)
      }
    }
  }
  function basket(){
    const n=mobile?9:15, r=.236
    // A flat back, rolled upper lip and open D-section facing the approach.
    for(let i=0;i<n;i++){
      const a=pi*i/n,b=pi*(i+1)/n
      const edge=(t:number,y:number,size:number)=>pt(size*cos(t),y,-size*sin(t))
      const A=edge(a,.242,.19),B=edge(b,.242,.19),C=edge(b,.807,r),D=edge(a,.807,r)
      detail.quad(A,B,C,D,i%2?0x303235:charcoal,.63)
      detail.quad(D,C,edge(b,.842,r+.012),edge(a,.842,r+.012),0x494944)
      detail.quad(edge(a,.8,r-.003),edge(b,.8,r-.003),edge(b,.84,r+.012),edge(a,.84,r+.012),0x161717)
      const k=detail.vertex(pt(0,.248,0),0x111212)
      detail.vertex(A,0x111212);detail.vertex(B,0x111212)
      detail.indices.push(k,k+1,k+2)
      if(!mobile||i%2===0)line([.196*cos(a),.259,-.196*sin(a)],[.239*cos(a),.768,-.239*sin(a)],.005,0x424240)
    }
    detail.quad(pt(-.19,.242,0),pt(.19,.242,0),pt(r,.83,0),pt(-r,.83,0),charcoal)
    for(const side of [-1,1]){
      post(side*.259,.007,0,.027,.887,charcoal,.023,6)
      post(side*.259,.873,0,.038,.06,0x414039,.008,6)
      line([side*.186,.42,0],[side*.259,.42,0],.021)
    }
    line([-.259,.802,0],[.259,.802,0],.027)
    shadow(0,-.106,.478,.084,.55)
  }
  function garden(length:number,bin:number){
    const half=length/2
    box(0,.155,0,length,.303,1.238,stone)
    box(0,.287,0,length+.036,.066,1.28,limestone)
    box(0,.314,0,length-.21,.041,1.058,0x56633b,detail)
    const blocks=Math.round(length/.953)
    for(let i=0;i<blocks;i++){
      const span=length/blocks,x=-half+(i+.5)*span
      box(x,.365,-.87,span-.009,.244,.513,i%3===0?0xd4c4a8:limestone)
      box(x,.189,-.863,span-.009,.356,.41,stone)
      box(x,.292,.562,span-.009,.08,.139,0xe2d6c3)
      // Blades and short tufts break the straight highlight at the kerb.
      for(let j=0;j<(mobile?4:9);j++){
        const a=x+.39*sin(i*4.211+j*3.67),z=.413*cos(i*8.15+j*2.39)
        const h=.375+.094*(.5+.5*cos(j*57.17+i*3.08))
        const col=[0x82914d,0x788749,0x505e32,0x687841][j%4]
        detail.quad(pt(a-.064,.332,z),pt(a+.043,.332,z+.023),pt(a+.067,h,z+.009),pt(a-.02,h-.04,z),col,.64)
      }
    }
    for(let j=0;j<6;j++){
      const z=-1.074+.08*j
      box(0,.504,z,length,.034,.059,charcoal,detail)
    }
    grille(length-.102,-.638,.532,.406)
    grille(length-.102,.565,.369,.329)
    for(const side of [-1,1]){
      const x=side*(half-.051)
      line([x,.531,-.637],[x,.741,-.652],.021)
      line([x,.741,-.652],[x,.71,-1.039],.021)
      line([x,.71,-1.039],[x,.488,-1.058],.021)
    }
    if(bin)at(bin*(half+.36),-.825,bin*.48,basket)
    for(let j=0;j<blocks;j++)shadow((j+.5)*length/blocks-half,-.682,.84,.081,.376)
  }
  function eastAccess(){
    // The survey datum here is flat. Blend back to the existing paving
    // over the upper landing, keeping the north corner clear at grade.
    const width=3.12
    for(let i=0;i<2;i++){
      const y=.15-.047*i,z=.189+i*.378
      for(let j=-1;j<=1;j++){
        const x=j*width/3
        box(x,(y-.03)/2,z,width/3-.004,y-.036,.378,0xbcb8af)
        box(x,y-.018,z+.009,width/3-.002,.036,.387,0xddd8cf)
        for(const offset of [.105,.135])line([x-.49,y+.001,z+offset],[x+.49,y+.001,z+offset],.0025,ash)
      }
    }
    for(let i=-1;i<=1;i++){
      const x=i*width/3,w=width/6-.002
      solid.quad(pt(x-w,.071,-1.31),pt(x-w,.15,0),pt(x+w,.15,0),pt(x+w,.071,-1.31),0xccc8bf)
    }
    for(const side of [-1,1]){
      const x=side*width*.5
      solid.quad(pt(x,.069,-1.31),pt(x,.069,0),pt(x,.15,0),pt(x,.071,-1.31),stone,.8)
    }
    // A lighter stone return signals the step-free bay beside the treads.
    for(let j=0;j<5;j++){
      const x=width/2+.24+j*.451
      box(x,.058,.24,.446,.034,1.077,j%2?0xbdb9b2:0xcac5bb)
    }
    for(let j=0;j<6;j++)line([1.62+.051*j,.076,-.26],[1.62+.051*j,.076,.755],.004,0x8c8173)
  }
  function bollard(){
    turning(0,[[.003,.113],[.083,.116],[.129,.085],[.404,.064],
      [.466,.092],[.502,.069],[.545,.083],[.586,.054],[.609,.001]],charcoal,mobile?6:9)
    turning(0,[[.381,.07],[.406,.072]],0xbcb9a7,7)
    shadow(0,0,.332)
  }
  function planter(length:number){
    box(0,.24,0,length,.384,.628,stone)
    box(0,.434,0,length+.046,.079,.695,0xe5d6c6)
    box(0,.47,0,length-.24,.031,.416,0x71503a)
    ironwork(0,.459,.228,length-.207,.434,true)
    for(let i=0;i<length/.33;i++){
      const x=.25+i*.323-length*.5,h=random()*.243+.158
      if(!foliage){
        post(x,.479,0,.134,h,i%2?0x475834:0x526539,.166,5)
        continue
      }
      for(let j=0;j<(mobile?3:5);j++){
        const a=i*2.39+j*1.217, u=.216*cos(a), v=.18*sin(a)
        const y=.547+h*(.97+.16*sin(a*3))
        crown.uv.push(.005,.505,.494,.505,.494,.994,.005,.994)
        flex.push(0,0,.017,.024)
        crown.quad(pt(x-u*.56,.467,-v*.56),pt(x+u*.56,.467,v*.56),
          pt(x+u-v*.4,y,v+u*.4),pt(x-u-v*.4,y-.014,-v+u*.4),
          [0xc1db90,0xa9d2ac,0xe3e49c][(i+j)%3],.53)
      }
    }
  }
  function guard(){
    const red=0xad302c
    line([-.531,.774,0],[.531,.774,0],.026,red)
    for(const k of [-1,1]){
      line([k*.626,.008,0],[k*.626,.679,0],.026,red)
      post(k*.626,.004,0,.064,.076,0x78312e,.047,6)
      for(let j=0;j<4;j++){
        const bend=(t:number):Point=>[k*(.531+.095*cos(t)),.679+.095*sin(t),0]
        line(bend(j*pi/8),bend((j+1)*pi/8),.026,red)
      }
    }
  }
  function pot(topiary=false){
    if(topiary){
      // Wide glazed bowl on three feet and a clipped shrub. The sprays
      // share the canopy and its wind pass with the rest of the square.
      for(let j=0;j<3;j++){
        const a=j*pi*2/3
        post(.189*sin(a),.052,.189*cos(a),.067,.106,0x53744d,.057,6)
      }
      turning(0,[[.139,.195],[.179,.247],[.285,.361],[.317,.392],[.345,.386],[.35,.359]],0x819858,mobile?9:15)
      post(0,.307,0,.354,.029,0x463321,.35,9)
      post(0,.336,0,.041,.687,0x59402b,.02,6)
      shadow(0,0,.631,.057,.59)
      for(let j=0;j<(mobile?16:31);j++){
        const a=2.39996*j,b=(j%5)/5
        const v=sin(a),u=cos(a),r=.301-.172*b
        const x=u*.65*r,z=v*.65*r,y=.387+.745*b,h=y+.387+.066*sin(j*4.8)
        const tint=[0xaec284,0xc0da8d,0xc4c88d,0x8db18a][j%4]
        if(foliage)crown.uv.push(.005,.505,.494,.505,.494,.994,.005,.994)
        flex.push(.004,.003,.026,.031)
        crown.quad(pt(x-v*r,y,z+u*r),pt(x+v*r,y,z-u*r),
          pt(x*.73+v*r*.91,h,z*.73-u*r*.91),pt(x*.73-v*r*.91,h-.011,z*.73+u*r*.91),
          foliage?tint:0x517041,.56)
      }
      return
    }
    const green=0x315747
    turning(0,[[.001,.246],[.089,.247],[.116,.225],[.516,.338],[.554,.367],[.623,.36],[.629,.302]],green,mobile?8:12,.043)
    post(0,.594,0,.318,.04,0x443626,.318,8)
    for(let i=0;i<17;i++){
      const a=i*2.399,x=.13*sin(a),z=.13*cos(a),h=.89+.179*cos(i*3.51)
      const tone=[0x557040,0x728348,0x435f32][i%3]
      // Individual sprays in the ceramic pots use the same leaf atlas as
      // the plane trees. The root stays embedded in the potting soil.
      if(foliage)crown.uv.push(.005,.505,.494,.505,.494,.994,.005,.994)
      const reach=.021+.015*(1+sin(a))
      flex.push(0,0,reach,reach)
      crown.quad(pt(x,.614,z),pt(x+.067,.616,z+.018),pt(x*2.42+.083,h,z*2.42),pt(x*2.42-.083,h-.023,z*2.42-.02),
        foliage?(i%4?0xd4e5ac:0xa9d2b3):tone,.754)
    }
    shadow(0,0,.634)
  }
  at(0,0,pavingYaw,()=>{
    at(20.12,-9.75,pi/2,eastAccess)
    for(const [x,z,length,angle,bin] of seatingBeds)at(x,z,angle,()=>garden(length,bin))
    for(const [i,[x,z]] of squarePosts.entries()){
      const first=detail.indices.length, shadowStart=shade.indices.length
      at(x,z,0,bollard)
      claim(posts,barrierBase.montijo+i,first,detail.indices.length)
      claim(postShadows,barrierBase.montijo+i,shadowStart,shade.indices.length)
    }
  })
  // The terrace runs on the building line, slightly skew to the paving.
  for(let i=0;i<4;i++)at(23.393+.178*i,-18.938+1.778*i,-1.471,guard)
  for(const [x,z] of tubs)at(x,z,0,()=>pot(x>24))
  for(const [x,z,yaw,length] of gardens)at(x,z,yaw,()=>planter(length))
  for(const [x,z,a] of [[-10.21,-11.96,.21],[-2.612,13.114,pi],[19.899,5.314,-1.23],[-16.4,8.514,1.866]]){
    at(x,z,a,()=>{
      for(let j=0;j<4;j++){
        box(0,.478,-.221+j*.144,1.989,.051,.116,0x834f35,detail)
        box(0,.6+j*.119,-.24-.028*j,1.989,.087,.043,0x915e3c,detail)
      }
      for(const k of [-1,1]) {
        const u=k*.753
        line([u,.072,-.291],[u,.938,-.308],.03)
        line([u,.072,.258],[u,.639,.202],.03)
        line([u,.628,.201],[u,.677,-.288],.021)
      }
    })
    shadow(x,z,1.385)
  }
  // Quartz, warm feldspar and flakes of dark mica. The two coarse fields
  // wrap independently, allowing the same mipmapped stone to be cut at
  // arbitrary offsets across the square without a grid in the texture.
  const side=256, pixels=new Uint8ClampedArray(side*side*4)
  const field=(size:number)=>{
    const grid=Float32Array.from({length:size*size},()=>random()-.5)
    return (x:number,y:number)=>{
      const u=x*size/side,v=y*size/side,i=Math.floor(u),j=Math.floor(v)
      const row=(n:number)=>grid[n*size+i]*(1-u+i)+grid[n*size+(i+1)%size]*(u-i)
      return row(j)*(1-v+j)+row((j+1)%size)*(v-j)
    }
  }
  const mineral=field(91),vein=field(13)
  for(let y=0;y<side;y++)for(let x=0;x<side;x++){
    const i=4*(x+y*side), salt=random(), grain=mineral(x,y)
    const rose=vein(x,y)*17, quartz=grain>.21?22:0
    const mica=salt<.034||grain<-.357?52:0
    const v=207+42*grain+23*salt+quartz-mica
    pixels[i]=v+rose;pixels[i+1]=v;pixels[i+2]=v-rose*.57;pixels[i+3]=255
  }
  const granite=new T.DataTexture(new Uint8Array(pixels.buffer),side,side)
  granite.wrapS=granite.wrapT=T.RepeatWrapping
  granite.generateMipmaps=true
  granite.minFilter=T.LinearMipmapLinearFilter
  granite.magFilter=T.LinearFilter
  granite.anisotropy=4
  granite.needsUpdate=true
  const floor=paving.bake(town,'Solería',graniteFinish(granite))
  floor.geometry.setAttribute('pavingId',new T.Float32BufferAttribute(pavingIds,1))
  const finish = {vertexColors:true,side:T.DoubleSide}
  const film=new T.MeshStandardMaterial({...finish,transparent:true,depthWrite:false,opacity:.27,roughness:.27})
  film.forceSinglePass=true
  film.customProgramCacheKey=()=> 'wind-panel-1'
  film.onBeforeCompile=(shader)=>{
    shader.uniforms.evening=smooth
    shader.vertexShader='varying vec3 vWindPanel;\n'+shader.vertexShader.replace(
      '#include <begin_vertex>','#include <begin_vertex>\n vWindPanel=position;')
    shader.fragmentShader='varying vec3 vWindPanel; uniform float evening;\n'+shader.fragmentShader.replace(
      '#include <normal_fragment_begin>',`
        #include <normal_fragment_begin>
        vec3 eye=normalize(vViewPosition);
        float glancing=1.-abs(dot(normal,eye));
        float fold=sin(dot(vWindPanel,vec3(3.1,14.4,1.18))+.57*sin(vWindPanel.x*4.));
        vec3 reflected=inverseTransformDirection(reflect(-eye,normal),viewMatrix);
        float horizon=smoothstep(.04,.19,reflected.y+.047*fold+.061*sin(reflected.x*11.));
        float tint=mix(.17,.61,horizon);
        float seam=sin(dot(vWindPanel,vec3(1.7,112.,1.4)));
        diffuseColor.a=clamp(.171+glancing*glancing*.42+.041*fold+.018*seam,.1,.79);
        totalEmissiveRadiance+=mix(vec3(.69,.78,.9)*tint,vec3(.31,.144,.041),evening);
      `)
  }
  clearPanel.bake(town,'Cortavientos de la terraza',film)
  solid.bake(town,'Casas de la plaza',plaster(smooth,rain),true)
  const furniture=detail.bake(town,'Forja y mobiliario',new T.MeshStandardMaterial({...finish,roughness:.712,metalness:.129}),!mobile)
  masks?.indexed(furniture,posts)
  const breeze={value:new T.Vector2()}
  const fronds=new T.MeshLambertMaterial({...finish,map:foliage??null,alphaTest:.315})
  const grove=crown.bake(town,'Palmerales y sombra',fronds,true)
  grove.geometry.setAttribute('flex',new T.Float32BufferAttribute(flex,1))
  grove.customDepthMaterial=plazaBreeze(fronds,breeze)
  const duskLights=new T.MeshStandardMaterial({...finish,emissive:0xffbb60,emissiveIntensity:0})
  bulbs.bake(town,'Luminarias',duskLights)
  const strips=sails.bake(town,'Toldos y banderas',new T.MeshLambertMaterial(finish),true)
  // Bake the very local spill of the three awning tubes into one byte
  // per vertex. Light follows the cloth and chairs with no extra pass.
  for(const item of [furniture,strips]){
    const xyz=item.geometry.getAttribute('position')
    const warmth=new Uint8Array(xyz.count)
    for(let i=0;i<xyz.count;i++){
      const x=xyz.getX(i),y=xyz.getY(i),z=xyz.getZ(i)
      if(y>3.1||x<9)continue
      let light=0
      for(const [a,,b] of cafeLight){
        const d=(x-a)**2+(z-b)**2*.81+(y-2.43)**2*.53
        if(d<9)light+=(1-d/9)/(1+.42*d)
      }
      warmth[i]=Math.round(255*Math.min(light,1))
    }
    item.geometry.setAttribute('lampSpill',new T.Uint8BufferAttribute(warmth,1,true))
    const material=item.material
    material.customProgramCacheKey=()=> 'montijo-warm-1'
    material.onBeforeCompile=(shader)=>{
      shader.uniforms.cafeDusk=smooth
      shader.vertexShader='attribute float lampSpill; varying float vSpill;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>','#include <begin_vertex>\n vSpill=lampSpill;')
      shader.fragmentShader='uniform float cafeDusk; varying float vSpill;\n'+shader.fragmentShader.replace(
        '#include <emissivemap_fragment>',`#include <emissivemap_fragment>
           totalEmissiveRadiance+=vec3(.557,.305,.135)*diffuseColor.rgb*vSpill*smoothstep(.23,.72,cafeDusk);`)
    }
  }
  const pos=strips.geometry.getAttribute('position') as T.BufferAttribute
  pos.setUsage(T.DynamicDrawUsage)
  const start=new Float32Array(pos.array)
  if(canvas){
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=4
    sign.bake(town,'Rótulos locales',new T.MeshLambertMaterial({map}))
  }
  const shadowMat=new T.MeshBasicMaterial({transparent:true,vertexColors:true,color:0x32291f,depthWrite:false,side:T.DoubleSide,polygonOffset:true,polygonOffsetUnits:-3})
  const alpha=new Float32Array(shade.positions.length/3*4)
  for(let i=0;i<alpha.length/4;i++)alpha.set([1,1,1,shade.uv[i*2]],i*4)
  const shadows=shade.bake(town,'Contacto',shadowMat)
  shadows.geometry.setAttribute('color',new T.Float32BufferAttribute(alpha,4))
  masks?.indexed(shadows,postShadows)

  const lightPool = new Layer()
  for(const [x,h,z] of cafeLight){
    const center=lightPool.vertex([x,h,z],0xfec17d)
    for(let i=0;i<14;i++){
      const a=i*pi/7
      lightPool.vertex([x+2.35*cos(a),h,z+2.644*sin(a)],0)
      lightPool.indices.push(center,center+1+i,center+1+(i+1)%14)
    }
  }
  for (const [x,z] of lamps) {
    const n=20
    const centre=lightPool.vertex(pt(x,sueloMontijo(x,z)+.013,z),0xffb762)
    for(let i=0;i<n;i++){
      const a=i*2*pi/n
      const u=x+5.164*sin(a),v=z+5.164*cos(a)
      lightPool.vertex(pt(u,sueloMontijo(u,v)+.013,v),0)
      lightPool.indices.push(centre,centre+i+1,centre+(i+1)%n+1)
    }
  }
  // Project the glass diffusion in the same additive pass as the ground
  // pools. Face the lens in the vertex shader without one sprite per lamp.
  const offsets:number[]=Array(lightPool.positions.length).fill(0)
  for(const [[x,y,z],r] of glows){
    const steps=mobile?6:10
    const centre=lightPool.vertex([x,y,z],0xffcc79,r>.5?.77:.91)
    const depth=r*.255
    offsets.push(0,0,depth)
    for(let j=0;j<steps;j++){
      const dx=r*cos(2*pi*j/steps),dy=r*sin(2*pi*j/steps)
      lightPool.vertex([x+dx,y+dy,z],0)
      offsets.push(dx,dy,depth)
      lightPool.indices.push(centre,centre+j+1,centre+(j+1)%steps+1)
    }
  }
  // Floor fans and camera-facing glows have opposite winding. Both must
  // be visible from above the pavement, even on a shallow approach.
  const lampMat = new T.MeshBasicMaterial({vertexColors:true,transparent:true,opacity:0,depthWrite:false,blending:T.AdditiveBlending,side:T.DoubleSide})
  lampMat.forceSinglePass=true
  lampMat.customProgramCacheKey=()=> 'montijo-evening-1'
  lampMat.onBeforeCompile=shader=>{
    shader.vertexShader='attribute vec3 diffusion;\n'+shader.vertexShader.replace('#include <project_vertex>',`
      transformed.xy-=diffusion.xy;
      #include <project_vertex>
      mvPosition.xyz+=diffusion;
      gl_Position=projectionMatrix*mvPosition;
    `)
  }
  const spill=lightPool.bake(town,'Luz sobre el granito',lampMat)
  spill.geometry.setAttribute('diffusion',new T.Float32BufferAttribute(offsets,3))
  let lastTime=-1, nextClock=-1
  const localClock = new Intl.DateTimeFormat('es-ES',{timeZone:'Europe/Madrid',hour:'2-digit',minute:'2-digit',hourCycle:'h23'})
  town.userData.tick=(elapsed:number,dusk:number)=>{
    smooth.value=dusk
    breeze.value.set(elapsed,dusk)
    clockFace.emissiveIntensity=.537*dusk
    spill.visible=dusk>.066
    lampMat.opacity=dusk*.247
    duskLights.emissiveIntensity=.042+Math.min(1,dusk*1.7)*3.428
    if(elapsed>=nextClock||elapsed<lastTime){
      const [hour,minute]=localClock.format(new Date()).split(':').map(Number)
      hands[0].rotation.z=-(hour+minute/60)*pi/6
      hands[1].rotation.z=-minute*pi/30
      nextClock=elapsed+5
    }
    if(elapsed>=lastTime&&elapsed-lastTime<(mobile?1/20:1/36))return
    lastTime=elapsed
    for(let i=0;i<wind.length;i++){
      const [k,amount,phase,dir]=wind[i]
      const f=amount*(sin(2.07*elapsed+phase)+.29*sin(3.094*elapsed+phase*.671))
      pos.array[k]=start[k]+f*dir
      pos.array[k+1]=start[k+1]+f*.65
      pos.array[k+2]=start[k+2]-f*.371
    }
    pos.needsUpdate=true
  }
  town.userData.tick(0,0)
  return town
}
