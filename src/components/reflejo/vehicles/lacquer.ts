import {wear} from './abrasion'
import {streetLight,streetReflection} from './street-reflection'
import {dashboardAtlas,dashboardGLSL,panelVarying} from './instruments'
import {shelter} from '../figures/shelter'
import * as T from 'three'

/** One UNORM8 quartet per vertex. A projector cup, its polished bezel
 * and its running lamp share a draw, but never share a BRDF. */
export const role={
 pearl:0,dark:1,bright:2,black:3,day:4,stop:5,signal:6,reverse:7,
 glass:8,alloy:9,tyre:10,seat:11,dash:12,hide:13,lining:14,brushed:15,
 screen:16,stitch:17,ruby:18,beam:19,mirror:20,vinyl:21,plastic:22
} as const
const finishes=[
 [.263,.37,.93], [.746,.018,.02], [.162,.88,.29], [.243,.19,.82],
 [.134,.23,.997], [.137,.27,.917], [.164,.21,.952], [.132,.21,.926],
 [.081,.26,.921], [.228,.79,.51], [.718,.016,.006], [.816,.018,.022],
 [.684,.038,.038], [.524,.047,.124], [.827,.02,.012], [.286,.748,.17],
 [.138,.232,.779], [.69,.032,.024], [.193,.24,.89], [.092,.49,.87],
 [.091,.971,.992], [.311,.141,.71], [.438,.038,.07]
] as const
const recipes=finishes.map(([r,m,c],i)=>Math.round(r*255)|(Math.round(m*255)<<8)|(Math.round(c*255)<<16)|(i<<24))
export const trimCode=(value:number)=>recipes[value]??recipes[role.plastic]

const hue=new T.Color()
const indigo=new T.Color('#1f2c47')
const pearl=new T.Color('#d4edff')
const red=new T.Color('#bc1826')
const mirror=new T.Color('#91afba')
const beam=new T.Color('#426887')
const backup=new T.Color('#b5dbef')
const amber=new T.Color('#d5582c')

function close(tone:T.Color){
 return Math.abs(hue.r-tone.r)<.0025&&Math.abs(hue.g-tone.g)<.0025&&Math.abs(hue.b-tone.b)<.0025
}

/** Cast components use per-vertex pigments. Material families with
 * identical colours may supply a more specific code at authoring time. */
export function surfaceCodes(g:T.BufferGeometry,shape:string){
 const src=g.attributes.color
 if(!src||g.attributes.motor)return
 const alloy=shape.startsWith('alloy-')
 const bits=new Uint32Array(src.count)
 for(let i=0;i<src.count;i++){
  const h=hue.fromBufferAttribute(src,i)
  const l=h.r*.2126+h.g*.7152+h.b*.0722
  const tag=alloy?(l<.008?role.dark:l>.21?role.bright:role.alloy)
    :close(backup)?role.reverse:close(amber)?role.signal:close(beam)?role.beam:close(mirror)?role.mirror:close(indigo)?role.pearl:close(pearl)?role.day:close(red)?role.stop:
     h.r>.08&&h.g<h.r*.12?role.ruby:l>.34?role.bright:l>.09?role.brushed:l<.0074?role.dark:role.black
  bits[i]=trimCode(tag)
 }
 g.setAttribute('motor',new T.BufferAttribute(new Uint8Array(bits.buffer),4,true))
}

const optics=`
${shelter}
uniform float carWet;
uniform float carDusk;
uniform float carTime;
varying vec3 vMetal;
varying vec3 vOrigin;
varying vec3 vDrive;
varying vec4 vTrim;
#ifdef CAR_CUBEMAP
 ${streetLight}
 uniform samplerCube carProbe;
 vec3 showroom(vec3 direction){
  // The probe is captured in linear space from the street once. Glass
  // and bodywork use the same handedness and the same district horizon.
  vec3 colour=textureCube(carProbe,direction).rgb*3.14;
  colour=min(vec3(3.14),colour);
  return streetLight(colour*mix(1.,.139,carDusk),vOrigin,direction,carDusk);
 }
#endif
float grit(vec3 p){
 p=fract(p*vec3(.1031,.11369,.13787));
 p+=dot(p,p.yzx+19.19);
 return fract((p.x+p.y)*p.z);
}
float contour(vec3 r){
 // Narrow reflected strips on the shoulder and the upper quarter,
 // filtered so the line stays stable on a receding panel.
 float coord=r.y+.023*r.x-.014*r.z;
 float w=max(.001,fwidth(coord));
 return 1.-smoothstep(.004,.023+w,abs(coord-.169));
}
`

const surface=`
 #include <normal_fragment_begin>
 float room=roofAt(vOrigin);
 float part=floor(vTrim.w*255.+.5);
 bool coat=part==0.||part==21.;
 bool textile=part==11.||part==14.||part==17.;
 bool cockpit=part>=11.&&part<=17.;
 vec3 viewDir=normalize(vViewPosition);
 float facing=clamp(dot(viewDir,normal),0.,1.);
 float grazing=1.-facing;
 float distanceToLens=length(vViewPosition);
 float detail=1.-smoothstep(1.38,4.7,distanceToLens);
 float textureSpan=max(length(dFdx(vMetal)),length(dFdy(vMetal)));
 float speckle=1.-smoothstep(.00048,.0021,textureSpan);
 float textureScale=textile?503.:687.;
 vec3 pos=floor(vMetal*textureScale);
 float salt=(grit(pos)-.5)*speckle;
 roughnessFactor=vTrim.x;
 metalnessFactor=vTrim.y;
 float dew=carWet*step(.14,vTrim.z)*(1.-room);
 float highlight=vTrim.z;
 float emission=0.;
 if(coat){
   bool solid=part==0.;
   float lightBase=smoothstep(.33,.79,diffuseColor.g);
   // A dark metallic basecoat is more reflective than a white pearl.
   roughnessFactor=mix(.291,.361,lightBase);
   metalnessFactor=solid?mix(.459,.135,lightBase):.126;
   diffuseColor.rgb*=mix(1.+salt*.24,1.+salt*.103,lightBase);
   diffuseColor.rgb*=mix(1.04-.348*grazing,1.-.249*grazing,lightBase);
   float flake=smoothstep(.29,.48,salt);
   vec3 tint=mix(vec3(.79,.893,1.),vec3(1.,.909,.843),facing);
   diffuseColor.rgb+=tint*flake*.0075;
   roughnessFactor+=.09*salt;
   normal=normalize(normal+vec3(salt,grit(pos.zxy)-.5,0.)*.004*speckle);
 }else if(cockpit){
   float texel=salt;
   if(textile){
    vec2 weave=vMetal.xy+vec2(.327,-.527)*vMetal.z;
    vec2 threads=sin(weave*2543.8)*.5;
    texel+=threads.x*threads.y*1.36*speckle;
   }
   normal=normalize(normal+vec3(salt,grit(pos.zxy)-.5,0.)*speckle*(textile?.089:.043));
   diffuseColor.rgb*=1.+texel*(textile?.64:.29);
   roughnessFactor+=.1*texel;
   if(part==16.)emission=.61+carDusk*.26;
 }else if(part==4.)emission=.264+vDrive.x*2.35;
 else if(part==19.)emission=.059+vDrive.x*5.31;
 else if(part==5.)emission=.114+vDrive.x*.741+vDrive.y*3.47;
 else if(part==18.)emission=.021+vDrive.x*.181+vDrive.y*.283;
 else if(part==7.)emission=step(vDrive.z,-.24)*1.32;
 else if(part==6.)emission=.06;
 else if(part==15.||part==9.){
   roughnessFactor+=salt*.094;
   diffuseColor.rgb*=1.+salt*.131;
 }
 roughnessFactor=mix(roughnessFactor,.143,dew*.384);
 float dim=1.-.74*carDusk;
 totalEmissiveRadiance+=diffuseColor.rgb*(emission+dim*(cockpit?.032:.019));
 vec3 polished=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
 if(part==20.)polished=normalize(polished*vec3(1.,.51,1.));
 float fresnel=.042+.958*pow(grazing,5.);
 float band=contour(polished);
 float mirror=part==20.?1.:0.;
 vec3 finishGlint=vec3(.851,.921,1.)*band*dim*highlight*min(.193,.024+fresnel*.792);
 #ifdef CAR_CUBEMAP
  vec3 imprint=showroom(polished);
  finishGlint+=imprint*mix(highlight*(.036+.57*fresnel),.936,mirror);
 #endif
 vec3 showroomLamps=reflectedRoom(vOrigin,polished);
 float opening=smoothstep(.058,.271,-polished.z)*(1.-smoothstep(.249,.653,polished.y));
 float covered=room*(1.-opening*.79);
 finishGlint=mix(finishGlint,showroomLamps*highlight*(.103+.529*fresnel),covered);
 if(part==2.||part==15.||part==9.){
  float horizon=smoothstep(-.21,.028,polished.y);
  float reflection=.086+.103*horizon;
  finishGlint+=diffuseColor.rgb*reflection*dim;
 }
 totalEmissiveRadiance+=finishGlint;
`
const windowCoating=`
 #include <normal_fragment_begin>
 float room=roofAt(vOrigin);
 vec3 viewDir=normalize(vViewPosition);
 float facing=abs(dot(viewDir,normal));
 float fresnel=.051+.949*pow(1.-facing,4.65);
 vec3 polished=inverseTransformDirection(reflect(-viewDir,normal),viewMatrix);
 bool cabin=gl_FrontFacing==false;
 bool cover=vTrim.a>.5;
 float lateral=1.-smoothstep(.73,.987,abs(vNormal.z));
 float shade=clamp(.268+fresnel*.642+.086*lateral,.186,.855);
 diffuseColor.rgb=vec3(.024,.043,.049);
 diffuseColor.a=cover?.123+.19*fresnel:cabin?.094:shade;
 roughnessFactor=.114;
 metalnessFactor=.22;
 vec3 reflection=vec3(.838,.931,1.)*contour(polished)*.31;
 #ifdef CAR_CUBEMAP
  reflection+=showroom(polished)*.812;
 #endif
 vec3 fluorescent=reflectedRoom(vOrigin,polished);
 float towardStreet=smoothstep(.071,.274,-polished.z)*(1.-smoothstep(.215,.599,polished.y));
 reflection=mix(reflection,fluorescent,room*(1.-.779*towardStreet));
 totalEmissiveRadiance+=reflection*mix(.381,.876,fresnel)*(cover?1.316:cabin?.26:1.);
`

export function coachFinish(factory:T.Material,probe:T.CubeTexture|undefined,lumen?:T.Texture){
 const attributes=(factory as T.ShaderMaterial).uniforms??{}
 const jacket=new T.MeshPhysicalMaterial({
  vertexColors:true,clearcoat:1,clearcoatRoughness:.121,roughness:1,metalness:0,
  side:T.DoubleSide
 })
 const dash=jacket.clone()
 const instruments=dashboardAtlas()
 const glass=new T.MeshStandardMaterial({
  transparent:true,depthWrite:false,roughness:.117,metalness:.183,side:T.DoubleSide
 })
 glass.forceSinglePass=true
 function decorate(mat:T.MeshStandardMaterial,pane:boolean){
  const screen=mat===dash&&instruments
  if(lumen)mat.defines={...mat.defines,FIELD_CEILING:1}
  if(probe)mat.defines={...mat.defines,CAR_CUBEMAP:1}
  mat.onBeforeCompile=shader=>{
   shader.uniforms.carWet=attributes.wet??{value:0}
   shader.uniforms.carDusk=attributes.dusk??{value:0}
   shader.uniforms.carTime=attributes.time??{value:0}
   if(screen)shader.uniforms.carDisplays={value:screen}
   if(probe)Object.assign(shader.uniforms,streetReflection(probe),{carProbe:{value:probe}})
   if(lumen)shader.uniforms.fieldCeiling={value:lumen}
   const head='varying vec3 vDrive;varying vec3 vMetal;varying vec3 vOrigin;varying vec4 vTrim;\n'
   shader.vertexShader=head+(screen?panelVarying+'attribute float display;\n':'')+(pane?'':'attribute vec4 motor;attribute vec4 signals;\n')+shader.vertexShader.replace(
    '#include <begin_vertex>',`
     #include <begin_vertex>
     ${screen?'vPanel=vec3(uv,display);vAwake=signals.w;vBearing=normalize(instanceMatrix[2].xz);':''}
     vOrigin=(instanceMatrix*vec4(position,1.)).xyz;
     vMetal=position*vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
     ${pane?'vDrive=vec3(0.);vTrim=vec4(instanceColor,step(.31,instanceColor.r));':'vDrive=signals.xyz;vTrim=motor;'}
    `
   )
   shader.fragmentShader=optics+(screen?dashboardGLSL:'')+shader.fragmentShader.replace('#include <normal_fragment_begin>',pane?windowCoating:surface)
   shader.fragmentShader=shader.fragmentShader.replace('#include <lights_fragment_end>',`
    #include <lights_fragment_end>
    reflectedLight.directSpecular*=1.-room*.93;
    reflectedLight.directDiffuse*=1.-room*.674;
    reflectedLight.indirectSpecular*=1.-room*.637;
    reflectedLight.indirectDiffuse+=room*diffuseColor.rgb*vec3(.123,.127,.144);
    #ifdef USE_CLEARCOAT
     clearcoatSpecularDirect*=1.-room*.95;
     clearcoatSpecularIndirect*=1.-room*.824;
    #endif
   `)
   if(screen)shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>',`
     if(vPanel.z>.5){
      vec3 lcd=mountedDisplay(vPanel.xy,vPanel.z,vOrigin.xz,vDrive);
      outgoingLight=lcd*(.121+vAwake*(.997-.59*carDusk))+finishGlint*.149;
     }
     #include <opaque_fragment>
   `)
   if(!pane)shader.fragmentShader=shader.fragmentShader.replace('#include <lights_physical_fragment>',`
      #include <lights_physical_fragment>
      material.clearcoat=highlight;
      material.clearcoatRoughness=clamp(.091+geometryRoughness+.022*salt,.089,.744);
   `)
  }
  mat.customProgramCacheKey=()=>screen?'car-dash-v1':pane?'car-glass-v2':'car-enamel-v2'
 }
 decorate(jacket,false)
 decorate(dash,false)
 decorate(glass,true)
 wear(jacket,undefined,false,'car')
 wear(glass,undefined,true,'car')
 return {jacket,dash,glass,dispose(){jacket.dispose();dash.dispose();glass.dispose();instruments?.dispose()}}
}
