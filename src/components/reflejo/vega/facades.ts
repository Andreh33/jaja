import { doorHead, streetCoat, type DoorHead, type Rect } from './revestimiento'
import { carriageAt, returnGate, type Carriage } from './portones'
import { isBarbano } from './atlas'
import { cafes } from './hosteleria'
import { civicLogo } from '../city/town/seal'
import { esquinaPuente } from './puente'
import { rondaPaint, rondaVigara } from './ronda-vigara'
import { colonFacade, colonPaint } from './colon-edificios'
import { aljucen, patioAljucen } from './aljucen'
import { casaPozoquebrao, fachadaPozo } from './casa-pozoquebrao'
import { roomFor, thresholdOffset } from './access'
import { groundBays, randomFor, windowGrid } from './hogar-vanos'
import { warehouse } from './naves'
import * as T from 'three'
import {comercios} from './comercios'
import {escaparates} from './escaparates'
import type {atlas} from '../surfaces'
import {pigment} from '../pigment'
import {reflectedSky} from '../horizon/reflected'
import {parallax} from '../parallax'
import {firedClay,metricRelief} from './stone-finish'
import {claim,type Masking,type Slice} from './masking'

/** One street-facing cadastral edge. The photometric front lies along +Z
 * when yaw is zero. Keep x,z relative to the district origin in metres. */
export type Front={
 shellId?:number;edgeId?:number;threshold?:number
 x:number;z:number;yaw:number;w:number;h:number;floors:number;town:0|1;seed:number;kind:number;place?:string;project?:string;address?:string
}

const {min,max,sin,round,floor,PI}=Math
const plaster=1,plinth=2,brick=3,shutter=4,wood=5,pane=6,ribbed=7,gate=8,iron=9,canvas=10,
 leaf=11,shadow=12,metal=13,tiles=14,stone=15,cladding=16,flute=17,arch=18,foyer=19
const ashlar=20,medallion=21,screen=22,fanlight=23,frond=24,bark=25,square=26,lamp=27
const rubble=42,ceramic=43,checker=44,mosaic=45,frieze=46,turned=47,officeGlass=48
const voussoirs=49,chevron=50
const rosarioBank=(f:Front)=>f.shellId===17018&&f.edgeId===8&&!!f.threshold
const skirts={wash:plaster,granite:plinth,brick,rubble,ceramic,checker,mosaic}
function coatFor(f:Front){
 if(f.shellId===undefined||f.place||f.project||(f.kind!==0&&f.kind!==3)||isBarbano(f.x,f.z))return
 if(colonPaint(f.shellId)||rondaPaint(f.shellId)!==undefined||aljucen(f.shellId)||casaPozoquebrao(f.shellId))return
 if(f.shellId===16744||f.shellId===9030||f.shellId===9031)return
 return streetCoat(f.town,f.shellId,f.floors)
}
const black=0x232627,rail=0x282926,ochre=0xc59145,white=0xf2eee3,slate=0x6a6964
const warm=[0xece7da,0xe9e8e1,0xeeeae0,0xe0ceba,0xf1dfb6,0xe9be96,0xe6e1d3,0xf3efdf,0xe5e6db,0xd3c2a8]
const lime=[0xf1ede3,0xf2eee2,0xeedbc1,0xece8e1,0xf0dda8,0xf5eddc,0xe9e5d7,0xeeeae6,0xdaaa95,0xe4d8c9]
const granite=[0x8d8982,0x92867d,0x8a8180,0x706961,0xb7afa4,0xb9967a,0x8d908c]
const stained=[0x613e28,0x57352b,0x76472b,0x405449,0x562e20,0x3e3027,0x673423]
const painted=[0xe2dfd3,0xcac0ad,0x434d52,0x37534f,0x4d5650,0x666960,0xb7b8b1]
const blind=[0xeae3d5,0xdad7cb,0xdfd5c5,0x598573,0xc6beb1,0x6c7869]
const cloth=[0x75463b,0x345947,0x465964,0xaf692e,0x28484a,0x84392e,0x867355]
const side=[-1,1]
const low=(a:number,b:number,x:number)=>max(a,min(b,x))
const vertex=`
attribute vec4 finish;
#ifdef PRESERVE_PANEL
attribute vec4 intactPanel;
#endif
varying vec3 vHousePoint;
varying vec3 vHouseAxis;
varying vec4 vField;
varying vec4 vPanel;
varying vec4 vPanelAxis;
`
const setup=`
 vec3 span=vec3(length(instanceMatrix[0].xyz),length(instanceMatrix[1].xyz),length(instanceMatrix[2].xyz));
 vField=finish;
 // Project side faces in their own plane, including soffits and the
 // returns of cornices. The colour and the relief use the same metre scale.
 vec2 panel=position.xy;
 vec2 panelSize=span.xy;
 if(abs(normal.x)>.5){panel=vec2(-position.z*normal.x,position.y);panelSize=span.zy;}
 if(abs(normal.y)>.5){panel=vec2(position.x,-position.z*normal.y);panelSize=span.xz;}
 vPanel=vec4((panel+.5)*panelSize,panelSize);
 float within=position.y+.5;
 #ifdef PRESERVE_PANEL
 // The tile, streaks, painted edges and ambient shading all use the
 // original uncut dimensions. A new cut must not restart the pattern.
 if(intactPanel.z>0.){
   within=(intactPanel.y+within*span.y)/intactPanel.w;
   if(abs(normal.z)>.5)vPanel=vec4(vPanel.xy+intactPanel.xy,intactPanel.zw);
   if(abs(normal.x)>.5)vPanel.yw=vec2(vPanel.y+intactPanel.y,intactPanel.w);
   if(abs(normal.y)>.5)vPanel.xz=vec2(vPanel.x+intactPanel.x,intactPanel.z);
 }
 #endif
 vPanelAxis=vec4(normalize(mat3(modelMatrix)*instanceMatrix[0].xyz),normal.z);
 vHousePoint=(modelMatrix*instanceMatrix*vec4(position,1.)).xyz;
 vHouseAxis=normalize(mat3(modelMatrix)*instanceMatrix[2].xyz);
 // Diffuse falloff at ground level, behind ledges and inside mouldings.
 float lowJoint=mix(finish.z,finish.w,within);
 float tucked=1.-.296*max(0.,-position.z+.5)*(1.-max(0.,normal.z));
 vColor.rgb*=lowJoint*tucked*(1.+min(0.,normal.y)*.19);
`
const relief=`
 // Relief of limewash, render, limestone, granite and timber. Both textures
 // are the existing shared district atlases. Do not retain a per-tile map.
 vec2 pav=frontFace?vec2(dot(vHousePoint,vPanelAxis.xyz),vHousePoint.y):p;
 float recipe=-1.;
 float grainWeight=1.;
 float strength=.72;
 bool masonry=id==1.||id==3.||id==15.||id==2.||id==20.||id==${ceramic}.||id==${rubble}.;
 if(id==1.){
   recipe=0.;pav*=.493;grainWeight=1.285;strength=.674;
 }else if(id==2.){
   recipe=14.;pav*=.651;grainWeight=.824;strength=.403;
 }else if(id==${ceramic}.||id==${rubble}.){
   // Fine aggregate only. The slab scan would put a second, incompatible
   // pattern of granite joints across the fired tiles.
   recipe=0.;pav*=1.38;
   grainWeight=id==${ceramic}.?.553:1.266;
   strength=id==${ceramic}.?.212:.715;
 }else if(id==3.||id==31.||id==32.){
   // A shadow sheet must preserve the mortar course behind it. Project the
   // wall and all of its contact shadows in the same facade-aligned frame.
   if(frontFace)pav=vec2(dot(vHousePoint.xz,vec2(vHouseAxis.z,-vHouseAxis.x)),vHousePoint.y);
   recipe=2.;pav/=vec2(1.016,1.136);grainWeight=.927;strength=.886;
 }else if(id==15.||id==20.){
   recipe=6.;pav*=.631;grainWeight=.906;strength=.559;
 }else if(id==5.||id==8.||id==25.||id==40.){
   recipe=4.;pav=vec2(p.y*.54,p.x*.817);grainWeight=1.187;strength=.717;
 }else if(id==14.){
   recipe=7.;pav*=vec2(.673,.56);grainWeight=.593;
 }else if(id==29.||id==12.){
   recipe=0.;pav*=.493;grainWeight=.858;strength=.622;
 }else if(id==30.){
   // A reflection-only layer on the display case, drawn after the stock.
   // Sorted independently from opaque relief in a single batch per sector.
   float graze=1.-abs(dot(viewRay,normalize(vHouseAxis)));
   vec3 spec=laneInGlass(viewRay,glance,p.y,salt,px);
   float seal=1.-smoothstep(.004,.029,edge);
   float glimmer=smoothstep(.979,.999,cos(dot(st,vec2(.66,.27))+glance.x*1.126-.84));
   float film=paneDust(p,edge,salt,nearField);
   diffuseColor.rgb=vec3(.004,.006,.007)+film*vec3(.071,.061,.048);
   totalEmissiveRadiance+=spec*(.446+.172*graze)*(1.-.53*film)+vec3(.019,.024,.054)*glimmer*(1.-vegaDusk);
   diffuseColor.a=clamp(.19+.455*graze*graze+.091*seal+.152*film,.117,.629);
   roughnessFactor=.156+.263*film;
   metalnessFactor=.22;
 }else if(id==10.||id==36.||id==37.){
   recipe=10.;pav*=1.636;grainWeight=.731;
 }else if(id==13.||id==4.||id==16.||id==7.||id==33.||id==34.){
   recipe=5.;pav*=.96;grainWeight=.583;strength=.249;
 }
 // Anchor tile seams in the building's local frame. Neighbouring lots may
 // align at street level, but will not repeat a stain at identical height.
 pav+=vec2(salt*2.83,salt*1.669);
 vec2 gradX=dFdx(pav),gradY=dFdy(pav);
 vec2 metreX=dFdx(p),metreY=dFdy(p);
 vec3 dU=dFdx(-vViewPosition),dV=dFdy(-vViewPosition);
 vec2 rise=vec2(dFdx(panelHeight),dFdy(panelHeight));
 float reliefMix=1.-smoothstep(.012,.065,px);
 vec2 bump=vec2(0.);
 float range=length(vViewPosition);
 #ifdef HOUSE_ATLAS
 range/=1.+.49*houseCinema;
 if(recipe>=0.&&mapped>.001&&range<116.){
   float power=mapped*(1.-smoothstep(42.,116.,range));
   if((recipe==2.||recipe==7.) && uReliefSteps>0. && range<8.5 && bumpOn>.5){
     mat3 frame=reliefBasis(dU,dV,normal,gradX,gradY);
     float height=(recipe==7.?.028/1.65:.012/1.05)*.69;
     float reliefFade=(1.-smoothstep(2.4,8.5,range))*reliefMix;
     vec3 shiftedUV=reliefHitUV(facadeRelief,recipe,pav,gradX,gradY,frame,normalize(vViewPosition),height*reliefFade);
     pav=shiftedUV.xy;
     diffuseColor.rgb*=mix(shiftedUV.z,1.,max(vegaDusk,vegaRain));
   }
   vec3 tint=readPigment(recipe,pav,gradX,gradY);
   float lift=detailValue(recipe,tint);
   vec3 grained=grainColour(recipe,tint,lift,power*grainWeight);
   diffuseColor.rgb*=max(vec3(.286),grained);
   roughnessFactor-=lift*power*.122;
   clayFinish(diffuseColor.rgb,roughnessFactor,recipe,tint,power,vegaRain);
   #ifdef HOUSE_MOBILE
     float bumpRange=1.-smoothstep(6.,17.,range);
   #else
     float bumpRange=1.-smoothstep(16.,40.,range);
   #endif
   float fidelity=power*reliefMix*bumpOn*bumpRange;
   if(fidelity>.006){
    vec3 fields=surfaceSample(facadeRelief,recipe,pav,gradX,gradY);
    float cavity=clamp(.65-fields.b,0.,.6)*fidelity;
    vec2 grainNormal=(fields.rg*2.-1.)*strength*fidelity;
    bump=recipe==4.?grainNormal.yx:grainNormal;
    diffuseColor.rgb*=1.-cavity*(recipe==2.?.58:.327);
    roughnessFactor+=cavity*.27;
    if(id==2.){
     float felspar=fidelity*smoothstep(.138,.496,lift);
     roughnessFactor=mix(roughnessFactor,.23,felspar);
     diffuseColor.rgb+=vec3(.047,.048,.052)*felspar;
    }
   }
 }
 // Match the albedo of the observed paint. The scan provides variation and
 // normals in a common metre grid that continues across disconnected slabs.
 if(scansOn>.5&&range<55.&&(id==1.||id==2.||id==29.)){
   bool base=id==2.;
   float proximity=1.-smoothstep(20.,55.,range);
   // Returns and soffits have their own face plane. Projecting the
   // frontage onto them smears a single column across the full depth.
   vec2 coord=frontFace?vec2(dot(vHousePoint,vPanelAxis.xyz),vHousePoint.y)*.5:p*.5;
   vec2 a=metreX*.5,b=metreY*.5;
   vec2 scanReady=mod(floor(scansOn*(base?vec2(.5,.125):vec2(1.,.25))),2.);
   if(scanReady.x>.5){
    vec3 scan=base?textureGrad(houseStone,coord,a,b).rgb:textureGrad(houseLime,coord,a,b).rgb;
    vec3 tone=base?scan*vec3(6.11,7.77,10.69):1.+(scan*vec3(1.47,1.55,1.598)-1.)*2.85;
    diffuseColor.rgb*=mix(vec3(1.),clamp(tone,.32,1.52),proximity*(base?.805:.73));
   }
   if(scanReady.y>.5&&reliefMix>.01){
    vec2 reliefMap=base?textureGrad(houseStoneN,coord,a,b).xy:textureGrad(houseLimeN,coord,a,b).xy;
    bump=mix(bump,(reliefMap*2.-1.)*(base?.72:1.04),proximity*.804);
    // A second grain scale reveals the fine pores on the painted render
    // without shrinking the broad stains or the seams of the stone base.
    if(uReliefSteps>=12.&&!base&&px<.008){
      mat2 turn=mat2(.6,-.8,.8,.6);
      mat2 fine=3.79*turn;
      vec2 textureSlope=(textureGrad(houseLimeN,fine*coord,fine*a,fine*b).rg*2.-1.)*turn;
      float weight=proximity*(.71+.29*houseCinema)*(1.-smoothstep(.001,.008,px));
      bump+=textureSlope*.29*weight;
      roughnessFactor+=weight*.073*min(1.,dot(textureSlope,textureSlope)*5.);
    }
   }
 }
 #endif
 // A signed groove bends the light on either side of the panel seam.
 if(reliefMix>.009){
   normal=reliefNormal(dU,dV,normal,rise*reliefMix);
   if(id==4.||id==7.||id==16.){
    float pitch=id==4.?.043:id==7.?.094:.226;
    float phase=fract((id==16.?p.x:p.y)/pitch);
    float slope=(smoothstep(.748,.94,phase)-1.+smoothstep(.01,.18,phase))*.227*(1.-smoothstep(.101,.291,px/pitch));
    bump+=id==16.?vec2(slope,0.):vec2(0.,slope);
   }
   if(id==33.||id==34.||id==${chevron}.){
    float axis=id==${chevron}.?(abs(p.x-.5*extent.x)+p.y)*.7071:p.x;
    float a=fract(id==34.?p.y/.132:axis/.145);
    float roll=(1.-smoothstep(.0,.11,a))-(1.-smoothstep(.0,.18,1.-a));
    vec2 fold=id==${chevron}.?vec2(sign(st.x-.5),1.)*.7071:id==34.?vec2(0.,1.):vec2(1.,0.);
    bump+=fold*roll*.094*(1.-smoothstep(.016,.054,px));
   }
   if(masonry||id==5.||id==8.||id==13.){
    float size=id==13.?.0038:.0083;
    vec2 bevel=1.-smoothstep(vec2(0.),vec2(size+min(px,.006)),rim);
    bump+=bevel*sign(st-.5)*.484;
   }
   if(dot(bump,bump)>.00001){
    vec3 sx=cross(dV,normal),sy=cross(normal,dU);
    vec3 dx=sx*metreX.x+sy*metreY.x;
    vec3 dy=sx*metreX.y+sy*metreY.y;
    float scale=inversesqrt(max(1.e-17,max(dot(dx,dx),dot(dy,dy))));
    normal=normalize(normal+scale*(dx*bump.x+dy*bump.y)*reliefMix);
   }
 }
 roughnessFactor=clamp(roughnessFactor,.086,1.);
`
const surface=`
varying vec3 vHousePoint;
varying vec3 vHouseAxis;
varying vec4 vField;
varying vec4 vPanel;
varying vec4 vPanelAxis;
float granule(vec2 p){
 vec3 t=fract(vec3(p.xyx)*vec3(.1123,.1797,.1213));
 t+=dot(t,t.yxz+32.429);
 return fract((t.x+t.y)*t.z);
}
float stain(vec2 p){
 vec2 a=floor(p),u=fract(p);
 u=u*u*(3.-2.*u);
 return mix(mix(granule(a),granule(a+vec2(1.,0.)),u.x),mix(granule(a+vec2(0.,1.)),granule(a+1.),u.x),u.y);
}
float lineAt(float d,float w,float e){
 return (1.-smoothstep(w-e,w+e,abs(d)))*min(1.,w*1.72/max(.0001,e));
}
float repeatAt(float x,float stepSize,float width,float aa){
 float d=abs(fract(x/stepSize+.5)-.5)*stepSize;
 return lineAt(d,width,aa)*(1.-smoothstep(.19,.62,aa/stepSize));
}
#ifdef HOUSE_ATLAS
uniform sampler2D facadeRelief;
uniform sampler2D houseLime,houseStone,houseLimeN,houseStoneN;
uniform float scansOn,houseCinema;
uniform float bumpOn;
#endif
uniform float vegaDusk;
uniform float vegaRain;
uniform float neighbourhoodTime;
// The same low-resolution cadastral elevation used by the wet street is
// projected into each window. No capture passes and no readback per frame.
#ifdef HOUSE_SKYLINE
uniform sampler2D glassProfile;
uniform vec2 glassOrigin;
#endif
vec3 laneInGlass(vec3 incoming,vec2 glance,float paneY,float salt,float pixel){
 vec3 axis=normalize(vHouseAxis);
 vec3 ray=reflect(incoming,axis);
 float height=vHousePoint.y;
 vec3 sky=skyRadiance(ray,vegaDusk,vegaRain,.38)*vec3(.68,.73,.77);
 vec3 sunDirection=normalize(vec3(.72,.389,.52));
 sky+=3.2*solarLobe(ray,vegaDusk,vegaRain,193.);
 float floorHit=height/max(.001,-ray.y);
 float floorNoise=stain(vHousePoint.xz*.19+ray.xz*min(floorHit,17.));
 vec3 lane=mix(vec3(.238,.207,.185),vec3(.512,.458,.403),floorNoise)*(.92-.317*vegaRain);
 sky=mix(sky,mix(lane,vec3(.024,.039,.066),vegaDusk),smoothstep(.03,.31,-ray.y));
 float cover=0.;
 vec3 wall=vec3(0.);
 float depth=0.;
 #ifdef HOUSE_SKYLINE
 float distanceHere=length(vHousePoint-cameraPosition);
 vec2 region=(vHousePoint.xz-glassOrigin)/128.;
 float limit=max(abs(region.x-.5),abs(region.y-.5));
 float activeArea=(1.-smoothstep(.272,.421,limit))*(1.-smoothstep(25.,47.,distanceHere));
 #ifdef HOUSE_MOBILE
 const int count=5;
 #else
 const int count=8;
 #endif
 if(activeArea>.01){
  for(int j=0;j<count;j++){
   float q=float(j)/float(count-1);
   float path=1.34+8.1*q+14.2*q*q;
   vec2 lookup=region+ray.xz*(path/128.);
   vec4 layer=textureLod(glassProfile,lookup,0.);
   float rise=layer.a*42.5;
   float reach=height+ray.y*path;
   float part=(1.-cover)*smoothstep(.12,1.74,rise)*smoothstep(-.12,.33,rise-reach)
                *smoothstep(.01,.66,reach);
   wall+=layer.rgb*layer.rgb*part;
   depth+=path*part;
   cover+=part;
   if(cover>.987||reach<-.18)break;
  }
 }
 #else
 float activeArea=0.;
 #endif
 // A soft distant line prevents a hard horizon when no profile is loaded.
 vec2 side=vec2(axis.z,-axis.x);
 float start=dot(vHousePoint.xz,side);
 float afar=granule(vec2(floor(.171*(start+glance.x*14.)),.66));
 float backdrop=(1.-smoothstep(-.21,.31,height+ray.y*14.-3.72-afar*5.91))
               *smoothstep(11.,17.,floorHit);
 float surveyed=cover*activeArea;
 float fallback=backdrop*(1.-activeArea);
 float reach=depth/max(cover,.0001);
 vec2 block=vec2(start+dot(ray.xz,side)*mix(13.,reach,surveyed),height+ray.y*mix(13.,reach,surveyed));
 vec2 bay=block/vec2(2.891,3.124);
 float room=granule(floor(bay));
 vec2 frame=abs(fract(bay)-vec2(.5,.529));
 float spread=min(.125,.013+pixel*1.18);
 float opening=(1.-smoothstep(.2-spread,.2+spread,frame.x))*(1.-smoothstep(.285-spread,.285+spread,frame.y));
 float cornice=lineAt(frame.y-.326,.025,spread)*(1.-smoothstep(.228,.265,frame.x));
 float shutter=smoothstep(.284,.347,room)*smoothstep(.32+.45*room,.369+.45*room,fract(bay.y));
 float iron=repeatAt(block.x,.16,.019,max(.018,pixel*2.7))*smoothstep(.16,.29,frame.y);
 float unlit=opening*(1.-shutter);
 vec3 plaster=mix(mix(vec3(.62,.44,.28),vec3(.819,.756,.646),afar),wall/max(cover,.001),surveyed);
 float solar=clamp(dot(-axis,sunDirection),0.,1.)*(1.-vegaRain*.83);
 vec3 day=plaster*(.291+.662*solar)*(1.-.86*unlit-.17*opening*iron+.16*cornice);
 day+=vec3(.062,.066,.089)*unlit;
 vec3 night=plaster*.052+vec3(.96,.44,.12)*smoothstep(.46,.79,room)*unlit;
 float occupied=min(1.,surveyed+fallback);
 vec3 reflected=mix(sky,mix(day,night,vegaDusk),occupied);
 // Horizontal divisions: a narrow pavement, a carriageway and the
 // opposite kerb. Keep the centre of the glazing darker than its rim.
 float kerb=smoothstep(1.43,1.52,floorHit)*(1.-smoothstep(6.52,6.91,floorHit));
 reflected*=1.-kerb*.399*(1.-occupied);
 float fresnel=1.-abs(dot(axis,incoming));
 float wave=sin((glance.x+paneY*.052+salt)*18.);
 return reflected*vec3(.898,.953,1.)*(.795+fresnel*fresnel*1.257+wave*.018);
}
// Deposits at the sill and in the seals. Streaks remain on the pane
// while the reflected street and the furnishings move in opposite ways.
float paneDust(vec2 p,float edge,float salt,float proximity){
 if(proximity<.005)return 0.;
 float run=stain(p*vec2(23.,1.44)+salt*13.);
 float grime=(1.-smoothstep(.0,.109,edge))+.51*(1.-smoothstep(.04,.31,p.y));
 return proximity*min(1.,grime*(.18+.48*run)+.29*smoothstep(.71,.95,run));
}
// Trace the view from the aperture into a shallow room in metres. The
// side wall, floor and ceiling stop the ray before the back wall. A second
// plane puts the furniture in front of it, without a mesh per window.
vec3 roomLight(vec2 p,vec2 extent,vec2 glance,float seed,float choice,float aa,float house){
 vec2 origin=vec2(p.x-.5*extent.x,p.y+(extent.y>1.82?.12:.79));
 vec2 slope=glance*inversesqrt(max(.036,1.-dot(glance,glance)));
 float width=max(.5*extent.x+.26,1.52+.8*choice);
 float height=max(origin.y+.01,max(2.72,extent.y+.96));
 float depth=2.46+seed*1.48;
 vec2 bound=mix(vec2(-width,0.),vec2(width,height),step(vec2(0.),slope));
 vec2 exitAt=abs(bound-origin)/max(abs(slope),vec2(.0001));
 float d=min(depth,min(exitAt.x,exitAt.y));
 vec2 wall=origin+d*slope;
 float floorLine=1.-smoothstep(.06,.14,wall.y);
 float side=step(exitAt.x,depth);
 float edge=min(width-abs(wall.x),min(wall.y,height-wall.y));
 float shade=(.56+.44*smoothstep(.0,.29,edge))*(1.-.33*side);
 vec3 plaster=mix(vec3(.86,.64,.41),vec3(.44,.67,.67),choice);
 vec3 room=mix(plaster,vec3(.22,.14,.088),floorLine)*shade;
 if(d>=depth-.001){
   bool lounge=choice>.73&&seed>.23;
   vec2 point=wall-vec2((choice-.5)*1.3,lounge?1.32:1.58);
   vec2 rim=abs(point)-(lounge?vec2(.722,.406):vec2(.48,.345));
   float art=max(rim.x,rim.y);
   room=mix(room,vec3(.11,.065,.037),1.-smoothstep(-aa,aa,art));
   if(lounge){
     // Keep the picture on the back wall. Cut fragments retain the same
     // room phase, unlike view-space noise which slides as the player turns.
     float phase=neighbourhoodTime*(.48+.31*house)+37.11*house;
     float hue=.5+.46*sin(phase+.42*cos(phase*2.7));
     vec3 screen=mix(vec3(.316,1.65,3.8),vec3(3.43,1.085,.414),hue);
     float scene=.58+.42*smoothstep(-.2,.45,sin(phase*2.3+point.x*4.)+point.y*3.);
     room=mix(room,screen*scene,1.-smoothstep(-.03-aa,-.03+aa,art));
     room+=screen*.083*vegaDusk*(1.-smoothstep(0.,.61,art));
   }else{
     room=mix(room,mix(vec3(.13,.21,.17),vec3(.69,.49,.271),smoothstep(1.43,1.72,wall.y)),
       1.-smoothstep(-.07-aa,-.07+aa,art));
   }
   #ifndef HOUSE_MOBILE
    // Narrow bookshelf with varied rows beside the picture, where the
    // view actually reaches the rear wall instead of a side reveal.
    if(choice<.56&&wall.x>.55&&wall.x<1.46&&wall.y<2.08){
      vec2 slot=floor(wall*vec2(13.,2.501));
      float book=granule(slot+seed);
      float spine=1.-smoothstep(.26+.098*book-aa,.26+.098*book+aa,mod(wall.y,.4));
      room=mix(vec3(.127,.072,.054),mix(vec3(.13,.22,.21),vec3(.69,.34,.151),book),spine);
      room*=1.-.52*repeatAt(wall.x,1./13.,.004,aa);
    }
   #endif
 }
 vec2 q=origin+1.35*slope;
 q.x*=choice>.5?1.:-1.;
 if(d>1.35){
   float seat=max(abs(q.x+.34)-.81,q.y-.892+.114*abs(q.x+.34));
   room=mix(room,vec3(.096,.128,.139),1.-smoothstep(-aa,aa,seat));
   float post=lineAt(q.x-.734,.016,aa)*(1.-smoothstep(1.45,1.51,q.y));
   room*=1.-post*.83;
   float shadeEdge=max(abs(q.x-.734)-.217+.41*(q.y-1.42),abs(q.y-1.54)-.134);
   room=mix(room,vec3(1.54,1.078,.57),1.-smoothstep(-aa,aa,shadeEdge));
 }
 return room;
}
float arcTrim(vec2 st,float edge){
 float rise=1.-pow(abs(st.x-.5)*2.,2.);
 return smoothstep(-edge,edge,rise-st.y);
}
`
const colour=`
 vec2 p=vPanel.xy;
 vec2 extent=max(vec2(.001),vPanel.zw);
 vec2 st=p/extent;
 vec2 rim=min(p,extent-p);
 float edge=min(rim.x,rim.y);
 float px=max(.0004,.56*length(fwidth(p)));
 float grain=(granule(floor(p*436.))-.5)*(1.-smoothstep(.00067,.00246,px));
 float nearField=1.-smoothstep(.003,.018,px);
 float panelHeight=0.;
 float code=floor(vField.x+.5);
 bool squares=code==${checker}.;
 bool tesserae=code==${mosaic}.;
 float id=squares?${ceramic}.:tesserae?${rubble}.:code;
 float salt=(id==6.||id==18.)?fract(vField.y):vField.y;
 float prop=1.;
 bool frontFace=vPanelAxis.w>.5;
 // Resolve the eye ray at the fragment, after the grade change. A cut
 // creates new vertices but cannot move the room or the street in glass.
 vec3 viewRay=normalize(-vViewPosition)*mat3(viewMatrix);
 vec2 glance=vec2(dot(viewRay,vPanelAxis.xyz),viewRay.y);
 if(id==1.||id==2.||id==3.||id==15.||id==${ceramic}.){
   // A doorway also splits the skin before damage is applied. Use the
   // continuous frontage coordinate so the two jambs never mirror a stain.
   vec2 world=(frontFace?vec2(dot(vHousePoint,vPanelAxis.xyz),vHousePoint.y):p)+salt*13.;
   float bloom=stain(world*vec2(1.7,.916));
   float grit=mix(stain(world*19.),.5,smoothstep(.011,.05,px));
   float stainLow=1.-smoothstep(.0,.576,vHousePoint.y+bloom*.201);
   float baseShadow=1.-smoothstep(.011,.313,vHousePoint.y);
   float rimShadow=1.-smoothstep(.014,.219,extent.y-p.y);
   float weathering=stain(world*vec2(.616,.433));
   float gutter=stain(world*vec2(8.13,.438));
   float streak=(.72*gutter+.28*grit)*rimShadow;
   float fade=(1.-smoothstep(.0,.915,extent.y-p.y))*(.21+.53*weathering+.26*gutter);
   prop*=1.+(weathering-.5)*.156-baseShadow*.36;
   prop*=1.-(.246*streak+.126*fade)*smoothstep(.145,.657,extent.y);
   diffuseColor.rgb*=mix(vec3(1.),vec3(.858,.842,.784),stainLow*(1.+vegaRain*.283));
   prop*=1.+(bloom-.5)*.084+(grit-.5)*.061+(grain*.137)*nearField;
   prop*=1.-stainLow*.19;
   if(frontFace){
    if(id==1.){
      float drip=mix(stain(world*vec2(29.,1.641)),.5,smoothstep(.009,.034,px));
      float runoff=(1.-smoothstep(0.,.542,extent.y-p.y))*(.48+drip);
      prop*=1.-.139*runoff;
      prop*=.811+.189*smoothstep(0.,.079,rim.x);
      // Old lime shows through at splash height. The same patches lose
      // thickness, take on water and soften into a broad stain from afar.
      float corner=1.-smoothstep(.035,.46,rim.x);
      float splash=1.-smoothstep(.14,.81,vHousePoint.y);
      float worn=max(stainLow,corner*.77)*(1.-smoothstep(.18,1.34,vHousePoint.y));
      worn=max(worn,splash*(1.-smoothstep(.74,1.24,extent.y)));
      float chalk=smoothstep(.61,.752,grit*.34+bloom*.43+drip*.12+weathering*.11);
      float chip=worn*chalk*smoothstep(.25,.55,extent.y)*(1.-smoothstep(.028,.114,px));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.342,.249,.174),chip);
      prop*=1.-.214*worn*vegaRain;
      roughnessFactor+=.053*(grit-.5)-.132*vegaRain*(runoff+worn);
      panelHeight=.83*(grit-.5)-1.77*chip-.29*runoff;
    }else if(id==${ceramic}.){
      // Two or three courses of gres. The quoin and the threshold leave
      // the horizontal datum intact on both sides of an open portal.
      float course=extent.y/max(1.,ceil(extent.y/(squares?.131:.314)));
      float along=dot(vHousePoint,vPanelAxis.xyz)+salt*1.72;
      float stagger=squares?0.:step(.49,salt)*.5*mod(floor(p.y/course),2.);
      float span=squares?course:mix(.353,.425,step(.49,salt));
      vec2 uv=vec2(along/span+stagger,p.y/course);
      float joint=max(repeatAt(uv.x,1.,.0028/span,px/span),repeatAt(p.y,course,.0031,px));
      float firing=(granule(floor(uv))-.5)*(1.-smoothstep(.045,.147,px));
      if(squares){
       float alternating=mod(floor(uv.x)+floor(uv.y),2.)-.5;
       prop*=1.+.479*alternating*(1.-smoothstep(.133,.638,px/span));
      }
      float fleck=(grit-.5)*.084+grain*.172;
      prop*=1.+.179*firing+fleck-.557*joint;
      roughnessFactor=.398+.092*firing+.437*joint-.14*fleck;
      panelHeight=-2.76*joint+firing*.65+.39*fleck;
    }else if(id==15.||id==2.){
      float slab=id==2.?.661:.479;
      float along=id==2.?dot(vHousePoint,vPanelAxis.xyz):p.x;
      float fleck=granule(floor(p*161.));
      float quartz=granule(floor(p*251.+salt));
      float course=extent.y/ceil(extent.y/.484);
      float joint=max(repeatAt(along,slab,.0026,px),id==2.?repeatAt(p.y,course,.0026,px):.0);
      float cut=granule(vec2(floor(along/slab),id==2.?floor(p.y/course):0.)+salt)-.5;
      float flecks=(fleck-.5)*.182*(1.-smoothstep(.0017,.006,px))
        +(quartz-.5)*.119*(1.-smoothstep(.001,.0039,px));
      prop*=1.+flecks+.117*cut*(1.-smoothstep(.053,.169,px));
      prop*=1.-joint*.49;
      roughnessFactor=.576+.17*joint-.093*cut-.28*flecks;
      panelHeight=-2.85*joint+.74*cut+.92*flecks;
    }else if(id==3.){
      vec2 b=vec2(dot(vHousePoint,vPanelAxis.xyz),vHousePoint.y)/vec2(.254,.071);
      b.x+=.5*mod(floor(b.y),2.);
      float join=max(repeatAt(b.x,1.,.017,px/.254),repeatAt(b.y,1.,.068,px/.071));
      #ifdef HOUSE_ATLAS
       join*=1.-mapped;
      #endif
      prop*=.992+.146*(granule(floor(b))-.5)*(1.-smoothstep(.013,.054,px));
      diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.495,.401,.337),join*.819);
      panelHeight=-4.6*join;
    }
   }
 }else if(id==4.||id==7.||id==16.){
   float k=id==4.?.043:id==7.?.094:.226;
   float u=id==16.?p.x:p.y;
   float join=repeatAt(u,k,k*.065,px);
   float lift=repeatAt(u+.006,k,k*.038,px);
   float blade=fract(u/k);
   float shine=(smoothstep(.001,.158,blade)-smoothstep(.234,.921,blade))*.135;
   float fade=1.-smoothstep(.105*k,.43*k,px);
   prop=1.-join*.729+lift*.142+(shine-.082)*fade;
   prop*=1.-.19*(1.-smoothstep(.0,.175,rim.y));
   prop*=.67+.33*smoothstep(0.,.055,edge);
   if(id==4.){
     // Woven pull slots on every blade. Suppress subpixel repetition
     // before it turns into a crawling stripe in the distance.
     float gap=repeatAt(p.x,.056,.016,px)*repeatAt(u-.004,.043,.0019,px)*nearField;
     prop*=1.-.66*gap;
     totalEmissiveRadiance+=vec3(.29,.144,.051)*gap*vegaDusk*smoothstep(.39,.75,salt);
   }
   roughnessFactor=.457;
   metalnessFactor=.162;
 }else if(id==5.||id==8.){
   float u=fract(st.x*2.);
   float x=min(u,1.-u)*extent.x*.5;
   float weld=repeatAt(p.x,id==5.?.084:.165,.0033,px);
   float key=1.-smoothstep(.003,.012,x);
   float grainWood=sin(233.*p.x+sin(5.*p.y+salt)*.61);
   prop*=1.-key*.649-.284*weld+nearField*grainWood*.107;
   prop*=.53+.47*smoothstep(0.,.077,edge);
   if(id==5.){
    float band=st.y>.39?.659:.39;
    float y=(st.y>.39?min(1.-st.y,st.y-.39):min(st.y,.39-st.y))*extent.y;
    float raised=min(x,y)-.071;
    prop*=1.-lineAt(raised,.008,px)*.624+lineAt(raised-.012,.006,px)*.32;
    prop*=1.-smoothstep(0.,.04,raised)*band*.34;
   }else{
    prop*=1.-.415*repeatAt(p.y,.486,.009,px);
   }
   roughnessFactor=.431;
 }else if(id==6.||id==18.){
   if(id==18.&&arcTrim(st,px/max(.001,extent.y))<.5)discard;
   float roomSeed=granule(vec2(salt,.441));
   float decor=granule(vec2(salt,.231));
   float screenDoor=step(.73,decor);
   vec2 sight=p+glance*vec2(.39,.27);
   float shades=sin(sight.x*35.+salt*3.1+sin(sight.y*1.72)*.43);
   // The top hem stays pinned. Only the free cloth drifts, not the
   // glazing, jambs or blinds, and every fragment keeps its house phase.
   float air=neighbourhoodTime*(.86+.44*roomSeed)+salt*13.9;
   float flutter=(1.-st.y)*(1.-st.y)*nearField*(1.-screenDoor)
     *(.028+.017*vegaRain)*sin(air+st.y*2.7+.3*shades);
   float foldEdge=abs((sight.x+flutter)/extent.x-.5+decor*.11);
   float curtain=smoothstep(.043+.164*decor,.221+.279*decor,foldEdge+.186*roomSeed);
   float fold=cos((sight.x+flutter)*51.+salt*3.1+sin(sight.y*1.22))*(1.-smoothstep(.02,.059,px));
   shades*=1.-smoothstep(.029,.086,px);
   float shadowFrame=smoothstep(.008,.127,min(edge,.66*rim.y));
   prop*=.54+.46*smoothstep(0.,.052,edge);
   float outside=smoothstep(.052,.37,glance.y+.091*st.y);
   float split=extent.x>1.349&&decor<.286?extent.x/3.:extent.x*.5;
   float mullion=max(repeatAt(p.x,split,.023,px),lineAt(p.y-.773*extent.y,.019,px)*(1.-screenDoor));
   float recess=.42+.58*smoothstep(.03,.16,edge);
   vec3 cloth=mix(vec3(.146,.131,.111),vec3(.059,.071,.071),roomSeed);
   vec3 glass=vec3(.031,.048,.061);
   float house=fract(floor(vField.y)*.618034);
   float depthMix=(1.-smoothstep(12.,34.,length(vViewPosition)))*(1.-curtain);
   vec3 furnishings=vec3(.54,.42,.29);
   if(depthMix>.002){
     furnishings=roomLight(p,extent,glance,roomSeed,decor,max(.005,px*1.63),house);
     glass=mix(glass,furnishings*.137,depthMix);
   }
   float light=(.761+.193*shades+.123*fold)*(.53+.54*roomSeed);
   cloth=mix(cloth,mix(vec3(.453,.387,.284),vec3(.153,.221,.244),roomSeed),screenDoor*.831);
   vec3 interior=mix(glass,cloth*light,curtain);
   float valance=1.-smoothstep(.042,.285,extent.y-p.y);
   interior*=1.-.741*valance;
   float strip=repeatAt(sight.y,.069,.009,px);
   interior*=1.-.271*strip*screenDoor;
   float ceiling=smoothstep(.876,.937,decor)*lineAt(sight.y-1.742,.074,px);
   interior+=ceiling*vec3(.188,.128,.071);
   float g=max(.0,abs(glance.x)-.4);
   float bar=smoothstep(.34,.359,abs(fract((st.x-glance.x)*.76)-.5));
   interior+=mix(vec3(.022,.025,.024),vec3(.097,.154,.205),outside)*(.621+bar*.09+g*.479);
   interior+=vec3(.037,.022,.006)*smoothstep(.81,.902,roomSeed);
   float frame=max(mullion,1.-smoothstep(.041-px,.048+px,edge));
   float seal=max(1.-smoothstep(.005,.017,abs(edge-.049)),1.-smoothstep(.005,.016,abs(abs(p.x-.5*extent.x)-.022)));
   diffuseColor.rgb=mix(interior*recess*shadowFrame,diffuseColor.rgb*(1.-.677*seal),frame);
   vec3 reflected=laneInGlass(viewRay,glance,p.y,salt,px);
   vec3 hearth=vec3(.519,.287,.133)*smoothstep(.373,.763,roomSeed)
     *(1.-.555*curtain)*(.664+shades*.175);
   // A slow shift of activity behind the curtains. Avoid camera-space
   // flicker and give each neighbouring room a different phase.
   float phase=neighbourhoodTime*(.018+.016*house)+19.71*house+.42*salt;
   float sleeping=smoothstep(.83,.88,sin(phase));
   float tvGlow=.54+.29*sin(phase*25.)+.17*cos(phase*49.);
   float screen=step(.73,decor)*smoothstep(.23,.66,roomSeed);
   // Occlude the light behind the glass. Use the same jamb coordinates
   // for the restored house after a demolition and for the intact version.
   float passingShadow=0.;
   if(depthMix>.001&&roomSeed>.35){
     float visit=smoothstep(.31,.71,cos(phase*4.11));
     vec2 localWindow=sight-.5*extent;
     localWindow.x-=.33*extent.x*sin(phase*6.2)+.035*sin(air);
     localWindow.y-=.036*cos(air*.8);
     float blurEdge=max(.014,px*2.);
     float headShape=length((localWindow-vec2(.014,.081))*vec2(1.13,.91))-.115;
     vec2 shoulders=vec2(localWindow.x*.78,max(0.,localWindow.y+.221));
     float shape=min(headShape,length(shoulders)-.208);
     passingShadow=visit*(1.-smoothstep(-blurEdge,blurEdge,shape))*depthMix;
     diffuseColor.rgb*=1.-.39*passingShadow*(1.-frame);
   }
   hearth*=1.-.81*sleeping;
   hearth*=mix(vec3(1.21,.77,.57),vec3(.78,1.31,1.72),house);
   hearth*=mix(vec3(1.),furnishings*1.71,depthMix);
   vec3 tvTint=mix(vec3(.072,.171,.35),vec3(.366,.126,.055),
     .5+.46*sin(neighbourhoodTime*(.48+.31*house)+37.11*house));
   hearth=mix(hearth,tvTint*tvGlow,screen*.67);
   hearth*=1.-.45*passingShadow;
   float glint=(.094+.249*decor+.094*g+.043*vegaRain)*(1.-frame)*recess*(1.-.52*valance);
   float film=paneDust(p,edge,salt,nearField)*(1.-frame);
   diffuseColor.rgb+=film*vec3(.055,.041,.032);
   totalEmissiveRadiance+=reflected*glint*(1.-.49*film);
   totalEmissiveRadiance+=(hearth*vegaDusk+interior*(.337-.283*vegaDusk))*(1.-frame)*recess;
   roughnessFactor=mix(.127+.235*film,.481,frame);
   metalnessFactor=.127;
 }else if(id==9.){
   roughnessFactor=.47;
   metalnessFactor=.416;
   prop*=1.+grain*nearField*.268;
 }else if(id==19.||id==${officeGlass}.){
   bool office=id==${officeGlass}.;
   float chain=step(4.,extent.y);
   float horizontal=repeatAt(p.y,.083,.013,px)*smoothstep(1.43,1.46,p.y)*chain;
   float post=repeatAt(p.x,chain>.5?.641:extent.x*.5,.014,px);
   vec2 parallax=p+glance*1.247;
   float people=granule(vec2(floor(parallax.x*1.664),salt));
   vec2 shades=vec2(fract(parallax.x*.884),parallax.y);
   vec2 mullion=vec2(lineAt(shades.x-.287,.027,px),lineAt(parallax.y-.458,.043,px));
   float counters=(1.-smoothstep(.146,.253,parallax.y))*(.427+people*.67);
   float mask=max(post,horizontal);
   float cavity=smoothstep(.011,.09,edge);
   float cone=smoothstep(.776,1.,cos(parallax.x*3.93))*(.35+.65*smoothstep(.05,.87,st.y));
   float lantern=smoothstep(.936,1.,cos(parallax.x*3.93))*lineAt(parallax.y-1.51,.114,px);
   vec3 chamber=office?mix(vec3(.032,.071,.089),vec3(.136,.194,.218),cone)
                      :mix(vec3(.058,.041,.028),vec3(.223,.148,.085),cone);
   chamber*=1.-.419*counters-.206*mullion.x-.236*mullion.y;
   float alpha=smoothstep(.39,.91,abs(glance.x));
   vec3 reflection=laneInGlass(viewRay,glance,p.y,salt,px)*(.292+.201*alpha);
   vec3 glass=chamber*(.431+.337*vegaDusk)+reflection*.265;
   float tint=1.-smoothstep(.014,.17,rim.y);
   glass*=1.-.285*tint;
   float silhouette=smoothstep(.89,.97,cos(parallax.x*7.27))*smoothstep(.07,.53,p.y)*(1.-smoothstep(.54,.91,p.y));
   glass*=1.-.296*silhouette;
   if(office){
     // Frosted safety stripes stay aligned along the whole frontage.
     float band=lineAt(vHousePoint.y-1.11,.043,px)+lineAt(vHousePoint.y-1.19,.008,px);
     glass=mix(glass,vec3(.316,.383,.409),.68*min(1.,band));
   }
   float grille=max(mask,1.-cavity);
   float ceiling=smoothstep(.86,.99,st.y);
   glass*=1.-.54*ceiling;
   float seal=lineAt(edge-.034,.009,px);
   grille=max(grille,seal*.72);
   diffuseColor.rgb=mix(glass,vec3(.019,.017,.014),grille);
   totalEmissiveRadiance+=(reflection*.848+chamber*(.19+1.285*vegaDusk)
    +vec3(.65,.327,.072)*lantern*(.287+1.279*vegaDusk))*(1.-grille);
   roughnessFactor=.182;
   metalnessFactor=.183;
 }else if(id==20.){
   float baked=mix(stain(p*9.+salt),.5,smoothstep(.032,.108,px));
   float band=repeatAt(p.y,.379,.014,px);
   float join=repeatAt(p.x+.43*mod(floor(p.y/.379),2.),1.291,.006,px);
   prop*=1.+(baked-.5)*.212+nearField*grain*.268;
   prop*=1.-band*.369-join*.141;
   panelHeight=1.86*(baked-.5)-4.3*max(band,join);
 }else if(id==21.){
   vec2 c=st-.5;
   if(dot(c,c)>.246)discard;
   prop*=.76+.26*(1.-abs(c.x)*1.734)+.094*sin(29.*atan(c.y,c.x));
   roughnessFactor=.397;
 }else if(id==${turned}.){
   // Blackened collars on the bars of the projecting window guard. Use
   // whole divisions, so each horizontal brace reaches both jambs.
   float pitch=extent.x/clamp(floor(extent.x/.114+.5),4.,14.);
   float rod=abs(fract(p.x/pitch+.5)-.5)*pitch;
   float crossbar=abs(fract(st.y*3.+.5)-.5)*extent.y/3.;
   float brace=lineAt(crossbar,.011,px);
   float collar=lineAt(rod+.29*abs(crossbar-.031),.021,px);
   float post=lineAt(rod,.0086,px);
   float scroll=0.;
   if(salt>1.5){
    vec2 local=abs(p-.5*extent);
    float petal=length(local-vec2(.097,.079));
    scroll=max(lineAt(petal-.081,.008,px),lineAt(local.x+local.y-.218,.008,px));
   }
   float cover=max(scroll,max(brace,max(post,collar)))*(1.-smoothstep(.023,.054,px));
   if(cover<.267)discard;
   prop*=.76+.268*st.y+.493*collar+.153*brace;
   roughnessFactor=.417;
   metalnessFactor=.393;
 }else if(id==22.){
   float bar=max(repeatAt(p.x,.126,.008,px),repeatAt(p.y,.281,.008,px));
   float r=fract(p.y/.281);
   float g=fract(p.x/.252);
   float scroll=lineAt(length((vec2(g,r)-.5)*vec2(.158,.168))-.042,.0041,px);
   float alpha=max(bar,scroll);
   if(alpha<.26||px>.038)discard;
   prop*=.84+.24*st.y;
   roughnessFactor=.418;
   metalnessFactor=.291;
 }else if(id==23.){
   if(arcTrim(st,px/max(.001,extent.y))<.5)discard;
   prop*=1.-repeatAt(p.x,.122,.003,px)*.426;
 }else if(id==24.){
   float axial=(st.y+salt)*.5;
   float spread=max(.0,sin(axial*3.14159265));
   float vein=abs(st.x-.5);
   float flares=vein*.224;
   float rachis=axial-flares*1.17+.014*st.x;
   float pinna=abs(fract(rachis*51.)-.5);
   float blade=pow(spread,.594)*(.397+.063*sin(floor(rachis*51.)*13.172));
   float notch=(1.-smoothstep(.0,.36,vein))*.1+.323+.096*granule(vec2(floor(rachis*51.),salt));
   if(vein>.018&&(vein>blade||pinna>notch))discard;
   prop*=1.32-.693*vein+nearField*grain*.23;
   prop*=.76+.509*pinna;
   if(vein<.018)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.247,.202,.093),.619);
   totalEmissiveRadiance+=diffuseColor.rgb*.14*(1.-vegaDusk);
 }else if(id==25.){
   vec2 scars=vec2(p.x/.171,p.y/.164);
   scars.x+=mod(floor(scars.y),2.)*.5;
   float slip=granule(floor(scars));
   vec2 ridge=abs(fract(scars)-.5);
   prop*=.69+.561*slip+.323*nearField*grain;
   prop*=.449+(.644+.33*ridge.y)*smoothstep(.0,.21,.576-ridge.x*.513-ridge.y);
 }else if(id==26.){
   vec2 tile=p*vec2(1.43,2.86);
   tile.x+=mod(floor(tile.y),2.)*.5;
   float seams=max(repeatAt(tile.x,1.,.006,px*1.43),repeatAt(tile.y,1.,.013,px*2.86));
   vec2 at=abs(vec2(p.x-7.15,p.y-3.15));
   prop*=.814+.247*granule(floor(tile))-.392*seams+.22*nearField*grain;
   prop*=1.-.494*(1.-smoothstep(.237,.933,length(at-vec2(6.45,.9))));
   prop*=1.-.427*(1.-smoothstep(.0,.418,length(at-vec2(4.31,1.09))));
   prop*=.814+.186*smoothstep(.03,1.,edge);
   float radius=length(at-vec2(4.31,1.09));
   totalEmissiveRadiance+=vec3(.229,.16,.067)*vegaDusk*(1.-smoothstep(.13,2.809,radius));
 }else if(id==27.){
   prop*=.426+.634*smoothstep(.01,.097,edge);
   totalEmissiveRadiance+=vec3(1.,.686,.32)*(.137+2.886*vegaDusk);
 }else if(id==28.){
   // Lacquered glass and raked windscreens with a moving sky highlight.
   float roof=1.-pow(max(0.,abs(st.x-.5)*2.-.54)/.46,1.48);
   if(salt>.5&&st.y>roof)discard;
   vec2 ray=glance+vec2(.082*st.x,.321*st.y);
   vec3 light=laneInGlass(viewRay,ray,p.y,salt,px)*(.28+.306*st.y);
   float glint=1.-smoothstep(.007,.032,abs(fract(st.x*.68+st.y*.22+glance.x*.594)-.318));
   diffuseColor.rgb+=light+vec3(.066,.082,.107)*glint*(1.-vegaDusk);
   roughnessFactor=.163;
   metalnessFactor=.24;
 }else if(id==10.){
   float stripe=mix(.49,step(.51,fract((p.x+.032)/.226)),1.-smoothstep(.024,.098,px));
   if(salt>.554)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.692,.617,.469),stripe*.891);
   prop*=.947+grain*nearField*.144;
 }else if(id==11.){
   vec2 pt=st-.5;
   if(dot(pt,pt)>.246)discard;
   prop*=.854+st.y*.323;
 }else if(id==${voussoirs}.){
   // A shallow brick segment or a taller stone fanlight. Work in metres
   // on the uncut plane so a hit never recentres the arch or the keystone.
   float u=2.*st.x-1.;
   float drop=p.y-extent.y+u*u*(extent.y-.094);
   if(drop>0.)discard;
   if(salt>1.5){
    // Paired chalk and blue-grey mouldings follow the same curve as
    // the fanlight, with a white bead and a deeper lower shadow.
    float rimBand=lineAt(drop+.168,.061,px);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.785,.761,.715),rimBand);
    prop*=1.-.317*lineAt(drop+.248,.013,px)+.208*lineAt(drop+.099,.012,px);
    roughnessFactor=.835;
   }else{
   float bed=min(rim.x,-drop);
   float centre=p.x-extent.x*.5;
   float wedge=centre/(1.+.49*p.y);
   float course=salt>.5?.084:.224;
   float joints=repeatAt(wedge+.5*course,course,.0041,px);
   float key=1.-smoothstep(.092-px,.105+px,abs(wedge));
   float rimWidth=salt>.5?.127:.125+.039*key;
   float border=1.-smoothstep(rimWidth-px,rimWidth+px,bed);
   float blades=repeatAt(centre/(1.+st.y*.421),.127,.0091,px);
   float bead=lineAt(bed-.019,.007,px)+lineAt(bed-rimWidth+.019,.006,px);
   float block=granule(vec2(floor(wedge/course+.5),.291));
   float patina=(block-.5)*.212*(1.-smoothstep(.019,.065,px));
   vec3 dressed=diffuseColor.rgb*(.929+patina+bead*.327-joints*.434+grain*.21);
   vec3 transom=mix(vec3(.024,.031,.034),vec3(.096,.122,.147),st.y);
   float glint=smoothstep(.38,.96,glance.x+.676*st.y);
   transom+=glint*vec3(.079,.081,.099);
   diffuseColor.rgb=mix(transom*(1.-.81*blades),dressed,border);
   roughnessFactor=mix(.325,.798,border);
   prop*=1.-.456*lineAt(bed-rimWidth,.013,px);
   }
 }else if(id==33.||id==34.||id==${chevron}.){
   // Lacquered sectional doors. Punched strips, folded metal edges and
   // fasteners have a measured pitch and filter out beyond the driveway.
   vec2 sheet=id==34.?vec2(.38,.132):vec2(.145,.53);
   vec2 folded=id==${chevron}.?vec2((abs(p.x-.5*extent.x)+p.y)*.7071,p.y):p;
   vec2 cell=folded/sheet;
   vec2 toEdge=abs(fract(cell+.5)-.5)*sheet;
   float join=id==34.?toEdge.x:toEdge.y;
   float r=fract(id==34.?cell.y:cell.x);
   float dark=lineAt(join,.0063,px);
   float roll=((1.-smoothstep(.0,.11,r))-(1.-smoothstep(.0,.18,1.-r)))*(1.-smoothstep(.017,.056,px));
   float shadow=1.-smoothstep(.0,.119,edge);
   float stud=lineAt(length(vec2(join-.018,abs(r-.5)*.167)),.0056,px);
   float rib=repeatAt(id==34.?p.y:folded.x,id==34.?.132:.145,.0058,px);
   prop*=1.-.259*dark+.121*lineAt(join-.012,.004,px)+.293*roll-.427*shadow-.271*rib;
   float sheen=abs(fract(p.y/.5333+.5)-.5);
   float channel=(1.-smoothstep(.012,.046,sheen))*(1.-smoothstep(.031,.153,px));
   float edgeFade=1.-smoothstep(.0,.552,rim.x);
   prop*=1.-.551*stud-.108*(1.-smoothstep(.0,.416,p.y));
   prop*=1.-.137*channel-.077*edgeFade+.043*grain*nearField;
   float sunwash=smoothstep(.35,1.,glance.x);
   diffuseColor.rgb+=vec3(.008,.009,.012)*sunwash;
   roughnessFactor=.462;
   metalnessFactor=.205;
 }else if(id==35.){
   // Cast iron harp, including a handrail and both ground supports.
   // A narrow profile remains continuous at oblique camera angles, until
   // it collapses into the handrail at subpixel spacing.
   vec2 aa=min(vec2(.054),fwidth(p)*.533);
   float posts=repeatAt(p.x,.114,.009,min(.018,aa.x))*(1.-smoothstep(.021,.047,aa.x));
   float rail=max(lineAt(rim.y-.035,.013,aa.y),lineAt(p.y-extent.y+.157,.009,aa.y));
   float foot=1.-smoothstep(.016,.022,rim.x);
   float crown=1.-smoothstep(.016,.024,extent.y-p.y);
   float rimBand=abs(p.y-extent.y*.481);
   float finial=lineAt(abs(fract(p.x/.114+.5)-.5)*.114+rimBand*.422-.035,.006,min(.014,aa.x));
   float wire=max(max(rail,posts),max(finial,max(foot,crown)));
   if(wire<.17)discard;
   diffuseColor.rgb+=vec3(.033,.035,.041)*(1.-wire);
   prop*=.76+.25*st.y+finial*.317;
   roughnessFactor=.382;
   metalnessFactor=.382;
 }else if(id==36.||id==37.){
   float pitch=.296+floor(salt*3.)*.03;
   float t=(p.x+.083)/pitch;
   float arc=sin(t*6.2831853);
   float seam=repeatAt(p.x+.083,pitch,.004,px);
   if(id==37.&&p.y<.023+.048*(1.-arc*arc))discard;
   float stripe=smoothstep(-.03,.03,arc);
   if(salt>.167)diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.768,.701,.558),stripe*.891);
   prop*=(.86+.13*st.y)*(.94+.041*arc-.153*seam);
   prop*=.74+.26*smoothstep(.011,.096,rim.x);
   prop+=.28*lineAt(rim.y-.009,.003,px);
   roughnessFactor=.848;
 }else if(id==38.){
   // Painted lattice balcony screen with a solid lower fascia.
   float aperture=max(lineAt(rim.y-.049,.021,px),step(rim.x,.046));
   float column=repeatAt(p.x,.87,.024,px);
   float band=step(p.y,.181);
   float frame=max(max(aperture,band),column);
   vec3 tint=laneInGlass(viewRay,glance,p.y,salt,px)*.239;
   diffuseColor.rgb=mix(tint,diffuseColor.rgb,frame);
   totalEmissiveRadiance+=tint*.347*(1.-frame);
   roughnessFactor=.192;
   metalnessFactor=.193;
 }else if(id==${frieze}.){
   // A narrow rendered band above the openings. Fit whole diamonds from
   // corner to corner, retaining the original span after a fracture.
   float crosswork=salt;
   float count=max(1.,floor(extent.x/mix(2.36,.63,crosswork)+.5));
   vec2 cell=abs(vec2(fract(st.x*count),st.y)-.5);
   float axis=cell.x*mix(3.21,1.,crosswork)+cell.y;
   float gap=(axis-mix(.31,.5,crosswork))*extent.y;
   float border=max(lineAt(rim.y-.019,.018,px),repeatAt(p.x,extent.x/count,.035,px));
   float lozenge=crosswork>.5?lineAt(gap,.019,px):1.-smoothstep(-px,px,gap);
   float motif=max(lozenge,border)*(1.-smoothstep(.036,.163,px));
   diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.873,.737,.524),crosswork>.5?motif:1.-motif);
   prop*=1.+grain*.116-.122*lineAt(abs(gap)-.015,.007,px);
   roughnessFactor=.806;
   panelHeight=motif*3.1;
 }else if(id==41.||id==${rubble}.){
   // Retain the honey-coloured landmark and vary the local stone dressing
   // separately. Do the cell search only where the individual stones resolve.
   vec2 face=frontFace?vec2(dot(vHousePoint,vPanelAxis.xyz),vHousePoint.y):p;
   vec2 wall=face*vec2(4.3,5.1);
   float jointFocus=1.-smoothstep(.029,.105,px);
   float bed=0.;
   if(tesserae){
    // The broken-stone mosaic is a stamped module, repeated within each
    // large square. Separate its pale grout from the darker fieldstone.
    float unit=extent.y/max(1.,floor(extent.y/.322+.5));
    wall=fract(vec2(face.x,p.y)/unit)*vec2(4.44,4.12);
    bed=max(repeatAt(face.x,unit,.005,px),repeatAt(p.y,unit,.005,px));
    jointFocus=1.-smoothstep(.008,.043,px);
   }
   float grout=.892,mineral=.5,weathered=.5;
   if(jointFocus>.001){
    weathered=stain(wall*2.33);
    if(id==${rubble}.)wall+=.136*(vec2(weathered,stain(wall*1.72+3.173))-.5);
    vec2 tile=floor(wall),at=fract(wall),winner=tile;
    float nearest=8.,second=9.;
    for(int i=-1;i<=1;i++)for(int j=-1;j<=1;j++){
     vec2 delta=vec2(float(i),float(j)),cell=tile+delta;
     vec2 site=delta+.12+.76*vec2(granule(cell),granule(cell+vec2(.45,11.)));
     float r=dot(site-at,site-at);
     if(r<nearest){second=nearest;nearest=r;winner=cell;}
     else second=min(second,r);
    }
    float blur=min(.196,px*(tesserae?17.:7.4));
    float jointWidth=tesserae?.072:.0;
    grout=mix(grout,smoothstep(.018+jointWidth-blur,.083+jointWidth+blur,second-nearest),jointFocus);
    mineral=mix(mineral,granule(winner+vec2(14.,5.)),jointFocus);
   }
   panelHeight=-6.1*(1.-grout)+2.46*(mineral-.5);
   roughnessFactor=.824+.12*(1.-grout);
   if(id==41.)diffuseColor.rgb=mix(vec3(.128,.078,.051),
    mix(vec3(.45,.235,.093),vec3(.886,.722,.53),mineral),grout);
   else if(tesserae){
    float groutLine=max(bed,1.-grout);
    diffuseColor.rgb*=mix(vec3(.386+.634*mineral),vec3(1.71,1.67,1.54),groutLine);
    panelHeight=panelHeight*.16-1.42*bed;
    roughnessFactor=.517+.223*groutLine;
   }else{
    vec3 chips=mix(vec3(.511,.623,.724),vec3(1.438,1.331,1.27),mineral);
    diffuseColor.rgb*=mix(vec3(.675,.723,.745),chips,grout);
    panelHeight+=(weathered-.5)*1.97;
   }
   prop*=.915+.413*(weathered-.5)*jointFocus+.21*grain*nearField;
 }else if(id==39.){
   // The evaporator grille, intake shadow and impeller behind a wire guard.
   vec2 local=(st-vec2(.393,.49))*extent;
   float r=length(local);
   float guard=repeatAt(r,.025,.0029,px);
   float grille=repeatAt(local.x,.042,.0024,px);
   float blades=sin(atan(local.y,local.x+.0002)*5.+r*7.3+neighbourhoodTime*(7.+5.*salt)*step(.36,salt));
   float vent=smoothstep(.206,.269,local.x)*lineAt(st.y-.293,.056,px);
   float fan=mix(.072+.063*blades,.55,max(guard,grille));
   prop*=mix(fan,.956,smoothstep(.197,.211,r))-.49*vent;
   prop*=.71+.29*smoothstep(.0,.054,edge);
   prop+=.212*(1.-smoothstep(.013,.031,r));
   roughnessFactor=.551;
 }else if(id==40.){
   // Low wooden casement panels, recessed mouldings and a lacquer highlight.
   vec2 uv=st*vec2(2.,3.);
   vec2 gap=abs(fract(uv+.5)-.5)*extent/vec2(2.,3.);
   float fillet=min(gap.x,gap.y);
   float bevel=smoothstep(.052,.073,fillet)-smoothstep(.073,.094,fillet);
   float valley=lineAt(fillet-.098,.008,px);
   float wood=stain(p*vec2(71.,1.614)+salt);
   prop*=.731+.274*wood+bevel*.613-.62*valley;
   prop*=1.-.715*lineAt(p.x-extent.x*.5,.0067,px);
   prop*=.46+.54*smoothstep(.0,.113,edge);
   float diamond=abs(st.x-.5)*1.45+abs(st.y-.529);
   float mail=lineAt(st.y-.425,.012,px)*(1.-smoothstep(.042,.126,abs(st.x-.237)));
   diffuseColor.rgb+=vec3(.042,.033,.016)*(lineAt(diamond-.332,.003,px)+mail);
   roughnessFactor=.368;
 }else if(id==29.||id==31.){
   // Short-range occlusion at the stone reveal, strongest on the underside.
   float overhang=1.-smoothstep(.0,.129,extent.y-p.y);
   float dampFoot=1.-smoothstep(.012,.566,vHousePoint.y);
   prop*=1.-(.338+.198*overhang+.114*dampFoot)*smoothstep(.0,.082,edge);
   prop*=1.-.042*stain(p*9.);
 }else if(id==13.){
   roughnessFactor=.336;
   metalnessFactor=.58;
 }else if(id==14.){
   prop*=.81+sin(p.x*39.65)*.31*(1.-smoothstep(.021,.071,px));
   prop*=1.-.523*repeatAt(p.x,.1585,.009,px);
 }else if(id==17.){
   prop*=.911+.133*sin(p.x*117.)*(1.-smoothstep(.006,.026,px));
 }
 float damp=vegaRain*(.182+.742*(1.-smoothstep(.0,.631,vHousePoint.y)));
 diffuseColor.rgb*=max(.11,prop)*(1.-.139*damp);
 roughnessFactor=max(.082,roughnessFactor-.169*damp);
`

type Weather={clock?:T.IUniform<number>;paving?:ReturnType<typeof import('./paving').paving>;sunset:T.IUniform<number>;wet:T.IUniform<number>;atlasSet?:ReturnType<typeof atlas>}
type Skyline={profile:T.Texture;origin:T.Vector2}
const clearWeather:Weather={sunset:{value:0},wet:{value:0}}

function finish(weather:Weather,mobile:boolean,skyline?:Skyline){
 const material=new T.MeshStandardMaterial({roughness:.892})
 const sheet=weather.atlasSet
 material.customProgramCacheKey=()=> 'vega-alzado-16-'+Number(!!sheet)+Number(!!skyline)+Number(mobile)
 material.onBeforeCompile=s=>{
  const options=sheet?'#define HOUSE_ATLAS\n'+pigment+parallax+firedClay:''
  if(sheet)Object.assign(s.uniforms,{
   uReliefSteps:sheet.reliefSteps??{value:0},
   houseCinema:weather.paving?.cinema??{value:0},
   finishSheet:sheet.albedo,mapped:sheet.active,facadeRelief:sheet.normalSheet,bumpOn:sheet.heightActive,
   scansOn:weather.paving?.faces??{value:0},houseLime:weather.paving?.lime??sheet.albedo,houseStone:weather.paving?.granite??sheet.albedo,
   houseLimeN:weather.paving?.limeN??sheet.normalSheet,houseStoneN:weather.paving?.graniteN??sheet.normalSheet,
  })
  if(skyline)Object.assign(s.uniforms,{
   glassProfile:{value:skyline.profile},glassOrigin:{value:skyline.origin},
  })
  s.uniforms.vegaDusk=weather.sunset
  s.uniforms.vegaRain=weather.wet
  s.uniforms.neighbourhoodTime=weather.clock??{value:0}
  s.vertexShader=vertex+s.vertexShader.replace('#include <color_vertex>','#include <color_vertex>\n'+setup)
  s.fragmentShader=options+(skyline?'\n#define HOUSE_SKYLINE\n':'')+(mobile?'\n#define HOUSE_MOBILE\n':'')+reflectedSky+metricRelief+surface+s.fragmentShader
    .replace('#include <metalnessmap_fragment>','#include <metalnessmap_fragment>\n'+colour)
    .replace('#include <normal_fragment_maps>','#include <normal_fragment_maps>\n'+relief)
 }
 return material
}


interface Lettering{
 logo?:{project:string;aspect:number;back:number};text:string; style:'civic'|'cafe'|'brass'|'neon'|'tile'|'orange'|'indigo'|'vigara'|'gold'|'maroon';
}

/** Only sectors with specific venues have a third draw. Each word occupies
 * its own strip in a local sign atlas. Branches reuse the district artwork. */
function signs(b:Batch,names:Lettering[],weather:Weather){
 if(!names.length||typeof document==='undefined')return
 const canvas=document.createElement('canvas')
 const width=768,count=names.length,row=Math.min(208,Math.floor(4096/count))
 canvas.width=width
 canvas.height=row*count
 const ctx=canvas.getContext('2d')
 if(!ctx)return
 ctx.textAlign='center'
 ctx.textBaseline='middle'
 for(let i=0;i<count;i++){
  const {style,text,logo}=names[i]
  ctx.save()
  ctx.translate(width*.5,row*(i+.5))
  if(logo){
   ctx.fillStyle='#'+logo.back.toString(16).padStart(6,'0')
   ctx.fillRect(-width*.5,-row*.5,width,row)
   ctx.restore()
   continue
  }
  ctx.scale(1,row/128)
  const civic=style==='civic',cafe=style==='cafe',light=style==='neon'
  ctx.font=civic?'900 103px Arial,sans-serif':cafe?'italic bold 109px Georgia,serif':light?'italic 102px Arial,sans-serif':'bold 94px Georgia,serif'
  if(style==='indigo'||style==='orange')ctx.font='bold 101px Arial,sans-serif'
  if(style==='vigara')ctx.font='900 110px Arial,sans-serif'
  ctx.scale((width-61)/max(10,ctx.measureText(text).width),1)
  ctx.fillStyle=civic?'#272625':cafe?'#20211b':light?'#ffc795':style==='orange'?'#ed772d':style==='indigo'?'#3845ae':style==='tile'?'#345275':'#fff0c3'
  if(style==='vigara')ctx.fillStyle='#fffef9'
  if(style==='gold')ctx.fillStyle='#ffd248'
  if(style==='maroon')ctx.fillStyle='#8c243a'
  if(light){
   ctx.lineWidth=7
   ctx.strokeStyle='#ff4931'
   ctx.strokeText(text,0,3)
  }
  ctx.fillText(text,0,3)
  ctx.restore()
 }
 const texture=new T.CanvasTexture(canvas)
 texture.colorSpace=T.SRGBColorSpace
 texture.anisotropy=4
 const pending:HTMLImageElement[]=[]
 for(let i=0;i<count;i++){
  const logo=names[i].logo
  if(!logo)continue
  const image=new Image()
  pending.push(image)
  image.onload=()=>{
   // Panelex paints the triangle alone on the gate, with the two lines
   // of the wordmark above the opening. Crop the existing logo in memory.
   const crest=logo.project==='panelex'
   const x0=crest?image.naturalWidth*.224:0
   const sw=image.naturalWidth*(crest?.523:1),sh=image.naturalHeight*(crest?.612:1)
   const factor=sw/sh/logo.aspect
   const w=.938*width*min(1,factor),h=.938*(row-4)*min(1,1/factor)
   ctx.drawImage(image,x0,0,sw,sh,(width-w)*.5,(i+.5)*row-h*.5,w,h)
   texture.needsUpdate=true
  }
  image.src=logo.project==='latech'?civicLogo:'/district/brands/'+logo.project+'.webp'
 }
 texture.addEventListener('dispose',()=>{for(const image of pending)image.onload=null;pending.length=0})
 const m=new T.MeshStandardMaterial({roughness:.648,map:texture,alphaTest:.22,polygonOffset:true,polygonOffsetUnits:-2})
 m.customProgramCacheKey=()=> 'vega-text-2'
 m.onBeforeCompile=s=>{
  s.uniforms.vegaDusk=weather.sunset
  s.vertexShader='attribute vec4 lettering; varying float litText;\n'+s.vertexShader
    .replace('#include <uv_vertex>','#include <uv_vertex>\n vMapUv.y=lettering.x+lettering.y*vMapUv.y; litText=lettering.z;')
  s.fragmentShader='uniform float vegaDusk; varying float litText;\n'+s.fragmentShader
    .replace('#include <emissivemap_fragment>','#include <emissivemap_fragment>\n totalEmissiveRadiance+=litText*diffuseColor.rgb*(1.+vegaDusk*.811);')
 }
 const g=new T.PlaneGeometry()
 const strips=new Float32Array(count*4)
 for(let i=0;i<count;i++)strips.set([1-(i+1)/count+2/(row*count),(1-4/row)/count,names[i].style==='neon'?1.93:names[i].logo?.project==='latech'?.53:.143,0],4*i)
 g.setAttribute('lettering',new T.InstancedBufferAttribute(strips,4))
 const mesh=new T.InstancedMesh(g,m,count)
 mesh.instanceMatrix.array.set(b.matrices)
 mesh.receiveShadow=true
 mesh.name='Rótulos locales'
 g.addEventListener('dispose',()=>mesh.dispose())
 mesh.computeBoundingSphere()
 return mesh
}

export interface Part{
 roof?:boolean
 x:number;y:number;z:number;w:number;h:number;d:number;colour:number;code:number;bottom:number;top:number;
 rz:number;rx:number;ry?:number;seed:number;label?:Lettering
}

type Keep=(front:Front,x:number,y:number,w:number,h:number,roof:boolean,split:boolean)=>boolean|Rect[]
type Batch={original?:number[];matrices:number[];finishes:number[];colours:number[];slices:Slice[]}
const batch=():Batch=>({matrices:[],finishes:[],colours:[],slices:[]})
function collection(weather:Weather,mobile:boolean,skyline?:Skyline,masks?:Masking,keep?:Keep){
 const wall=batch(),skin=batch(),letters=batch(),glass=batch(),names:Lettering[]=[]
 const compose=new T.Matrix4(),local=new T.Matrix4(),placement=new T.Matrix4()
 const q=new T.Quaternion(),rotate=new T.Euler(),vec=new T.Vector3(),scale=new T.Vector3()
 const palette=new Map<number,T.Color>()
 function insert(f:Front,parts:Part[]){
  placement.makeRotationY(f.yaw).setPosition(f.x,0,f.z)
  const wallStart=wall.matrices.length,skinStart=skin.matrices.length
  const glassStart=glass.matrices.length,signStart=letters.matrices.length
  function append(p:Part,source?:Part){
   // The front plane of a thin applied trim has exactly the same UVs as
   // the front of its box. Keep real reveals, projecting slabs and returns.
   // Keep cut panels in the wall batch, including their intact UV bounds.
   const trim=mobile&&!source&&!f.project&&!p.roof&&Math.min(p.w,p.h)<.42&&
     p.d>0&&p.d<=.065&&!p.ry&&!p.rx&&p.z>=p.d
   const b=p.label?letters:p.code===30?glass:p.d&&!trim?wall:skin
   if(source&&!b.original)b.original=new Array(b.finishes.length).fill(0)
   if(b.original){
    if(source)b.original.push(p.x-source.x+(source.w-p.w)*.5,p.y-source.y+(source.h-p.h)*.5,source.w,source.h)
    else b.original.push(0,0,0,0)
   }
   if(p.label)names.push(p.label)
   const c=palette.get(p.colour)??new T.Color(p.colour)
   palette.set(p.colour,c)
   vec.set(p.x,p.y,trim?p.z:p.z-p.d*.5)
   scale.set(p.w,p.h,trim?1:p.d||1)
   q.setFromEuler(rotate.set(p.rx,p.ry||0,p.rz,'YXZ'))
   local.compose(vec,q,scale)
   compose.multiplyMatrices(placement,local).toArray(b.matrices,b.matrices.length)
   b.colours.push(c.r,c.g,c.b)
   const residence=p.code===pane||p.code===arch?1+Math.abs(Math.trunc(f.shellId??f.seed))%251:0
   b.finishes.push(p.code,p.seed+residence,p.bottom,p.top)
  }
  for(const p of parts){
   const keepPart=keep?.(f,p.x,p.y,p.w,p.h,!!p.roof,!(p.rx||p.ry||p.rz||p.label))??true
   if(keepPart===true)append(p)
   else if(keepPart)for(const {left,right,bottom,top} of keepPart)
    append({...p,x:(left+right)*.5,y:(bottom+top)*.5,w:right-left,h:top-bottom},p)
  }
  if(masks){
   claim(wall.slices,f.shellId,wallStart,wall.matrices.length)
   claim(skin.slices,f.shellId,skinStart,skin.matrices.length)
   claim(glass.slices,f.shellId,glassStart,glass.matrices.length)
   claim(letters.slices,f.shellId,signStart,letters.matrices.length)
  }
 }
 function render(){
  const root=new T.Group()
  root.name='Vegas Bajas · Alzados'
  for(const b of [wall,skin,glass]){
   if(!b.matrices.length)continue
   const volume=b===wall
   const g=volume?new T.BoxGeometry():new T.PlaneGeometry()
   g.clearGroups()
   g.setAttribute('finish',new T.InstancedBufferAttribute(new Float32Array(b.finishes),4))
   const m=finish(weather,mobile,skyline)
   if(b.original){
    g.setAttribute('intactPanel',new T.InstancedBufferAttribute(new Float32Array(b.original),4))
    m.defines={...m.defines,PRESERVE_PANEL:1}
    const key=m.customProgramCacheKey()+'-cut'
    m.customProgramCacheKey=()=>key
   }
   if(!volume){
    m.side=T.DoubleSide
    m.polygonOffset=true
    m.polygonOffsetUnits=-1
   }
   if(b===glass){
    m.side=T.FrontSide
    m.transparent=true
    m.depthWrite=false
    m.forceSinglePass=true
   }
   const mesh=new T.InstancedMesh(g,m,b.matrices.length/16)
   mesh.instanceMatrix.array.set(b.matrices)
   mesh.instanceColor=new T.InstancedBufferAttribute(new Float32Array(b.colours),3)
   mesh.castShadow=volume
   mesh.receiveShadow=true
   mesh.name=volume?'Recercados y forja':b===glass?'Vitrinas':'Paños y carpintería'
   // The map disposes a streamed sector by walking geometries and materials.
   // Detach instance buffers at the same time as their geometry is released.
   g.addEventListener('dispose',()=>mesh.dispose())
   mesh.computeBoundingSphere()
   masks?.instances(mesh,b.slices)
   root.add(mesh)
  }
  const labels=signs(letters,names,weather)
  if(labels){
   masks?.instances(labels,letters.slices)
   root.add(labels)
  }
  return root
 }
 return {insert,render}
}

/** Assembles a building in architectural order. An ornament is accepted
 * as a whole unit so a crowded frontage never gets a partial balustrade.
 * Assembly is independent of sector order and random state in the game. */
function masonry(f:Front,mobile:boolean){
 const colon=colonFacade(f,mobile)
 if(colon)return colon
 const ronda=rondaVigara(f,mobile)
 if(ronda)return ronda
 const patio=patioAljucen(f,mobile)
 if(patio)return patio
 if(casaPozoquebrao(f.shellId))return fachadaPozo(f,mobile)
 if(f.shellId===16744&&(f.edgeId===8||f.edgeId===9))return esquinaPuente(f,mobile)
 const {w,h,town,kind}=f
 const {rng,habit,rooms,formal,modern,rhythm,border,inner,bay,count}=windowGrid(f)
 const small=randomFor(f.seed+42427)
 // Keep every draw in the original order. The inside of a house uses this
 // sequence to place the opposite faces of the same doors and windows.
 const choose=(set:number[],finish?:number)=>{
  const choice=set[floor(rng()*set.length)]
  return finish??choice
 }
 const levels=h/rooms
 const civil=kind===2
 const opening=kind===3
 const shed=kind===1
 const coat=coatFor(f)
 const body=shed?choose([0xd6d0bc,0xc0c4bd,0xb7af98,0xcecec7,0xadada8]):choose(town?lime:warm,coat?.col)
 const base=choose(granite,coat?.base)
 const accent=choose(formal?(town?[ochre,0xbc8344,0xd5a64e]:[white,0xe1d6b7,0xd8b583])
  :modern?[0xa89b89,0xe5e2d9,0xc7b29d]:[0xd6af7c,0xe3cfa9,white,0xe9e5db,base],coat?.trim)
 const ash=choose(stained),enamel=choose(painted,coat?.gate),slats=choose(blind,coat?.blind)
 const garnish=choose(cloth)
 const windowFrame=modern?choose([black,0x4b4c49,white]):choose([0xf0f0e2,ash,0xe1dacc])
 const salt=rng()
 const mass:Part[]=[]
 let plan=mass
 function put(x:number,y:number,z:number,width:number,height:number,depth:number,colour:number,code=0,bottom=1,top=1,rz=0,rx=0,seed=salt){
  if(width<.003||height<.003)return
  if(colour===rail&&coat?.iron&&(code===iron||code===screen||code===35))colour=coat.iron
  plan.push({x,y,z,w:width,h:height,d:depth,colour,code,bottom,top,rz,rx,seed})
 }
 function include(detail:Part[],fn:()=>void){
  const before=plan
  plan=detail
  fn()
  plan=before
 }
 const extras:Part[][]=[],fittings:Part[][]=[]
 function optional(fn:()=>void){
  const next:Part[]=[]
  include(next,fn)
  extras.push(next)
 }
 const shade=(x:number,y:number,z:number,width:number,height:number,colour:number,amount=.56)=>
  put(x,y-height*.5,z,width,height,0,colour,lining===brick?32:lining===rubble?rubble:shadow,.94,amount)
 const run=(x:number,y:number,z:number,width:number,height:number,depth:number,colour:number,code=0)=>
  put(x,y,z,width,height,depth,colour,code,.869,1.017)
 const post=(x:number,y:number,z:number,width:number,height:number,depth:number,colour:number,code=0)=>
  put(x,y,z,width,height,depth,colour,code,.779,.891)

 function label(x:number,y:number,z:number,width:number,height:number,text:string,style:Lettering['style']){
  put(x,y,z,width,height,0,white)
  plan[plan.length-1].label={text,style}
 }
 function blade(x:number,y:number,z:number,width:number,height:number,depth:number,colour:number,angle:number,code=0){
  run(x,y,z+depth*.5,width,height,depth,colour,code)
  plan[plan.length-1].ry=angle
 }
 // Arc formed from short stone voussoirs bounding a glazed transom.
 function archTop(x:number,y:number,r:number,rise:number,width:number,colour:number,z=.227,volume=true){
  put(x,y+rise*.5,z-.083,r*2,rise,0,white,arch,.643,.908)
  const n=volume?8:6
  for(let i=0;i<n;i++){
   const a=i*2/n-1,b=(i+1)*2/n-1
   const dy=rise*(a*a-b*b),dx=(b-a)*r
   put(x+(a+b)*.5*r,y+rise*(1-(a*a+b*b)*.5),z,Math.hypot(dx,dy)+.019,width,volume?.155:0,colour,stone,.68,1.03,Math.atan2(dy,dx))
  }
 }

 function plant(x:number,z:number,size:number,tall:number){
  const tone=0xb36a45
  run(x,.132,z+size*.5,size*.853,.261,size*.844,tone,stone)
  run(x,.264,z+size*.556,size,.078,size,tone,stone)
  for(let i=0;i<11;i++){
   const k=i*2.3999,arm=Math.sqrt((i+.36)/11)
   const dx=Math.cos(k)*arm,dz=sin(k)*arm
   const x0=x+size*.403*dx
   const z0=z+size*.403*dz
   const height=tall*(1.131-arm*.62)
   put(x0,.228+height*.5,z0,.174,height,0,i%3===0?0x4a692d:i%3===1?0x6a8242:0x314d29,leaf,.293,.916,-dx*.751,dz*.374)
   plan[plan.length-1].ry=k*.609
  }
 }

 function stage(){
  const alabaster=0xf0ede5,concrete=0xb3a99b,frame=0x332e2b,slat=0x544d46
  const head=h-.833,mezzanine=2.936
  const exterior=.047
  put(0,h*.5,exterior,w-.007,h,.045,alabaster,plaster,.762,.952)
  put(0,.492,.074,w-.005,.984,.039,concrete,plinth,.596,.97)
  run(0,head-.349,.38,w,.233,.361,alabaster,stone)
  put(0,head+.314,.174,w-.387,1.034,.149,slat,shutter)
  run(0,h-.059,.194,w-.181,.138,.17,frame,metal)
  for(let i=0;i<=14;i++)put((i/14-.5)*(w-.513),head+.306,.181,.078,1.031,0,frame,metal)
  // Recessed lobby and venetian screen behind the colonnade.
  put(0,head*.5-.092,.195,11.947,head-.37,0,frame,0,.49,.79)
  for(let i=0;i<6;i++){
   const x=(i-2.5)*1.944
   for(const base of [0,mezzanine]){
    const tall=base?head-base-.174:mezzanine-.138
    put(x,base+tall*.5+.052,.203,1.936,tall,0,frame,foyer,.68,.921,0,0,salt+i*.04)
   }
   put(x,mezzanine+.857,.218,.048,1.493,0,frame,iron)
   put(x,1.24,.247,.017,.441,0,white,metal)
   put(x,mezzanine+1.543,.229,1.965,.083,0,black,iron)
  }
  for(const s of side)run(s*5.932,head*.486,.32,.187,head-.317,.273,alabaster)
  run(-.337,mezzanine-.162,2.657,11.713,.319,2.573,alabaster,stone)
  shade(-.253,mezzanine-.305,.25,11.7,.646,0x382f25,.274)
  // Concave return at the corners of the golden cantilever.
  const steps=mobile?9:15,front=3.63,reach=6.677
  for(let i=0;i<steps;i++){
   const a=i*2/steps-1,b=(i+1)*2/steps-1
   const depth=front-1.177*(a*a+b*b)*.5
   blade((a+b)*reach*.5,head+.077,depth*.5,reach*(b-a)+.032,.294,depth,0xf3b13d,0,plaster)
   optional(()=>blade((a+b)*reach*.5,head+.184,depth,Math.hypot((b-a)*reach,1.177*(a*a-b*b))+.021,.111,.072,0xae6d22,Math.atan2(1.177*(b*b-a*a),reach*(b-a))))
  }
  for(let j=0;j<4;j++){
   const x=(j-1.5)*3.76
   run(x,head-.148,2.983,.428,.14,2.92,alabaster,stone)
   post(x,(head+7.86)*.5,2.723,.201,head-7.86,.209,frame,iron)
   post(x,3.98,2.901,.459,7.96,.561,alabaster,plaster)
   for(const s of side)blade(x+s*.205,3.981,2.866,.229,7.962,.085,alabaster,s*.414,stone)
   put(x-.336,7.817,2.693,.257,.311,0,frame,iron,.694,.904,.296)
  }
  // Divided staircase along the east end of the forecourt.
  const drop=.163,pace=.325,n=16
  const stairs=(i:number)=>7.792-(i+.5)*pace
  for(let i=0;i<n;i++){
   const height=mezzanine-drop*(n-i-1)
   run(stairs(i),height*.5,2.422,pace+.002,height,2.017,concrete,stone)
   put(stairs(i),height-.031,2.436,pace,.06,0,0xd3c4b8)
  }
  const pitch=Math.atan2(drop,pace)
  put(5.258,mezzanine-drop*7.42+.912,2.467,5.971,.054,.072,slate,metal,.65,.985,-pitch)
  for(let i=0;i<6;i++)post(stairs(i*3),mezzanine-drop*(15-i*3)+.481,2.468,.046,.948,.052,frame,iron)
  for(let i=0;i<11;i++){
   const x=-5.533+i*.749
   put(x,mezzanine+.429,2.549,.058,.89,0,black,iron)
   if(i<10)put(x+.372,mezzanine+.466,2.529,.727,.615,0,0x766c57,foyer,.64,.78)
  }
  run(-1.802,mezzanine+.895,2.582,7.632,.051,.056,slate,metal)
  for(let i=0;i<3;i++)run(0,.053*(i+1),3.24-.213*i,12.1,.106*(i+1),3.19-.213*i,concrete,stone)
  for(let i=0;i<3;i++){
   const x=-1.944*(1-i)
   put(x,1.384,.279,1.739,2.297,0,frame,pane,.371,.801)
   put(x,.931,.287,1.611,.061,0,0x71463d)
   put(x+.246,1.673,.288,.241,.328,0,white,shutter)
   put(x-.154,1.282,.296,.037,.431,0,white,metal)
  }
  for(const s of side){
   put(5.34+s*.157,2.878,.24,.307,.19,0,s>0?0xd89a38:0x8c3328)
  }
  for(const s of side){
   run(s*7.94,(head-.29)*.5,1.81,3.555,head-.29,1.785,alabaster,plaster)
   run(s*7.94,.492,1.829,3.579,.984,1.80,concrete,plinth)
   run(s*7.94,head-.301,2.073,3.878,.222,2.041,alabaster,stone)
   run(s*7.94,head+.286,1.642,3.423,1.023,1.606,slat,shutter)
   run(s*7.94,h-.051,1.721,3.553,.112,1.682,frame,metal)
   for(let j=0;j<4;j++)put(s*7.94+(j-1.5)*1.087,head+.309,1.649,.078,1.028,0,frame,metal)
  }
  for(const s of side)plant(s*3.68,3.637,.514,.991)
  // The building still carries the municipal name in the venue's exterior photograph.
  label(8.099,6.675,1.836,2.967,.487,'TEATRO MUNICIPAL','civic')
  put(8.03,5.994,1.878,.654,.593,.092,0x514b44,metal)
  put(8.03,5.807,1.892,.402,.402,0,0x52473b,iron,.61,1.053,PI/4)
  put(8.03,5.997,1.902,.307,.221,0,0x75654f,flute,.51,1.16)
  run(-8.119,1.73,1.917,1.918,1.275,.137,alabaster)
  put(-8.119,1.73,1.929,1.814,1.182,0,0x9ca9a5,metal,.56,.926)
  for(let j=0;j<3;j++){
   put(-8.119+(j-1)*.517,1.708,1.939,.465,.863,0,j?white:0xb38a5a)
   put(-8.119+(j-1)*.517,1.852,1.945,.36,.282,0,j?0xb49883:0x472d28,shutter)
  }
  label(-8.119,2.578,1.836,2.571,.256,'NUEVO CALDERÓN','civic')
 }
 function civicSide(){
  const plasterWhite=0xf0ede5
  const size=round(w/6.63)
  run(0,h*.5,.047,w-.006,h,.045,plasterWhite,plaster)
  put(0,.492,.075,w-.007,.984,.039,0xb3a99b,plinth,.596,.97)
  run(0,h-.84,.281,w,.178,.262,white,stone)
  put(0,h-.37,.071,w-.006,.723,0,slate,shutter)
  for(let i=0;i<size;i++){
   const x=(i+.5-size*.5)*w/size
   post(x-w/size*.5+.14,h*.457,.241,.287,h*.893,.216,white,stone)
   archTop(x,h-2.606,w/size*.383,.951,.137,black,.192,false)
   run(x,h-2.636,.191,w/size*.784,.083,.15,slate,iron)
  }
 }
 function culture(){
  const sandstone=0xe6c6a0,terracotta=0x9f553a
  const tower=f.place==='Torre de La Silera'
  const mezz=h*.456
  run(0,h*.5,.047,w-.005,h,.045,sandstone,plaster)
  run(0,.287,.084,w-.009,.575,.051,0xaaa19b,plinth)
  run(0,h-.122,.259,w,.169,.217,0xccb28f,stone)
  if(tower){
   run(-w*.26,h*.433,.099,w*.391,h*.865,.058,black,foyer)
   for(let j=0;j<10;j++)run(-w*.26,.774+j*.913,.187,w*.393,.069,.168,black,iron)
   for(let j=0;j<3;j++)post(-w*.26+(j-1)*.697,h*.428,.195,.054,h*.865,.163,black,iron)
   run(0,h-.994,.288,w,.167,.224,sandstone,stone)
   return
  }
  run(0,mezz,.546,w,.147,.497,0xe3c4a4,stone)
  put(0,mezz+1.483,.075,w-.063,1.836,0,0xddb794,ribbed)
  for(const s of side){
   put(s*w*.248,h+.476,.104,w*.509,.226,.615,slate,stone,.83,.917,-s*.117)
   for(let i=0;i<10;i++){
    const height=1.191-i*.118
    put(s*(i+.5)*w*.05,h+height*.5-.026,.086,w*.05+.001,height,0,sandstone,plaster,.766,.96)
   }
   for(let j=0;j<3;j++){
    const x=s*(2.628+j*2.406)
    put(x,1.232,.119,1.222,2.284,0,terracotta,pane)
    archTop(x,2.359,.611,.538,.101,sandstone)
   }
   const x=s*w*.257
   put(x,mezz+1.181,.128,5.488,2.093,0,terracotta,pane)
   archTop(x,mezz+2.227,2.761,.814,.142,sandstone)
   for(let i=-1;i<=1;i++)post(x+i*1.741,mezz+1.438,.22,.186,2.683,.133,sandstone,stone)
   for(let i=0;i<2;i++)post(s*(2.24+i*5.856),mezz-.373,.536,.091,.816,.473,terracotta,iron)
  }
  run(0,1.394,.128,2.057,2.608,.078,terracotta,pane)
  archTop(0,2.697,1.01,.329,.097,sandstone)
  put(0,mezz+1.142,.137,1.011,1.658,0,terracotta,pane)
  archTop(0,mezz+1.975,.508,.466,.083,sandstone)
  label(0,h-.661,.105,4.576,.348,'CASA DE LA CULTURA','civic')
  run(-1.591,1.741,.177,.793,.57,.119,0xd4a744)
  put(-1.591,1.741,.185,.762,.541,0,white)
  label(-1.591,1.789,.192,.671,.137,'Ana González Zoydo','tile')
 }
 function chapel(){
  // Portal set back 3.55 m between two projecting wings.
  const dune=0xd2af83,limestone=0xe7c487,sepia=0x956335,rock=0xaa906c
  const crest=8.037
  run(0,h*.5,.122,w-.002,h,.116,0xcfac80,ashlar)
  for(const s of side){
   const x=s*4.209
   run(x,3.988,3.638,3.218,7.976,.181,dune,plaster)
   run(x,2.012,3.644,3.215,4.024,.183,dune,ashlar)
   run(x,.243,3.687,3.239,.491,.263,rock,plinth)
   for(let i=0;i<3;i++)run(x+(i-1)*1.047,crest+.091,3.711,.621,.383,.262,dune,stone)
   run(x,crest-.191,3.824,3.248,.186,.381,rock,stone)
   post(x+s*1.31,4.349,3.792,.52,8.231,.446,dune,ashlar)
   post(x-s*1.271,4.74,3.825,.482,7.815,.49,dune,ashlar)
   put(x,2.175,3.674,1.465,2.246,0,limestone)
   for(const d of side){
    put(x+d*.362,2.354,3.707,.521,1.056,0,black,pane)
    archTop(x+d*.362,2.877,.269,.426,.05,rock,3.796,false)
   }
   run(x,1.02,3.862,1.636,.117,.287,rock,stone)
   run(x,4.104,3.867,3.246,.154,.352,rock,stone)
   run(s*2.479,h*.5,3.689,.432,h,3.704,dune,ashlar)
   post(s*1.575,2.131,3.791,.36,4.162,3.674,dune,ashlar)
   post(s*1.574,4.066,3.923,.487,.351,.433,rock,stone)
  }
  // The portal is against the front plane of the wings, beyond the
  // recessed cadastral doorway. The side piers carry the balcony.
  run(0,h*.5,3.54,w-.334,h,3.58,dune,plaster)
  run(0,1.546,3.603,2.574,3.086,.12,0x483022,wood)
  archTop(0,3.073,1.311,.834,.221,limestone,3.733)
  put(0,3.472,3.666,2.484,.845,0,0x4c3724,fanlight)
  for(let i=-6;i<=6;i++)put(i*.261,4.675,3.863,.027,.811,0,rail,iron)
  post(.126,1.1,3.674,.056,.326,.078,sepia,metal)
  run(0,4.199,3.984,4.037,.189,.495,limestone,stone)
  run(0,5.322,3.618,2.786,2.019,.087,black,pane)
  archTop(0,6.311,1.393,1.077,.132,limestone,3.772)
  for(const s of side)post(s*.421,5.852,3.799,.144,3.046,.238,limestone,ashlar)
  put(0,4.668,3.837,3.805,.804,0,black,screen)
  run(0,5.077,3.871,3.856,.046,.054,rail,iron)
  run(0,8.076,3.656,.602,1.157,.143,0x8c785a,flute)
  for(const s of side)post(s*.476,8.967,3.62,.147,.816,.313,dune,stone)
  for(let j=0;j<8;j++){
   const k=(j+.5)*PI/8
   put(.471*Math.cos(k),9.374+.416*sin(k),3.676,.226,.133,.364,dune,stone,.786,1.037,k-PI*.5)
  }
  post(0,10.031,3.561,.048,.719,.072,black,iron)
  run(0,10.089,3.572,.467,.04,.092,black,iron)
  run(0,9.238,3.609,.329,.349,.32,0x5c513e,metal)
  run(0,9.604,3.536,.062,.443,.068,black,iron)
  run(0,8.902,3.589,.071,.165,.075,black,iron)
  for(const s of side){
   post(s*2.568,6.432,3.919,.225,4.121,.496,rock,ashlar)
   put(s*.831,7.931,3.547,.703,.671,0,0xebc786,flute)
  }
  run(0,9.036,3.732,.464,.104,.457,0x726244,metal)
   put(0,.054,6.7,14.3,6.3,0,0xc0ad8e,square,.87,1,-0,-PI*.5)
  for(const s of side){
   palm(s*6.45,7.6)
   lantern(s*4.31,5.61)
  }
 }
 function palm(x:number,z:number){
  const high=5.602
  // Nine ribbons around the trunk, each less than one leaf scar wide.
  for(let i=0;i<9;i++){
   const k=i*2*PI/9
   blade(x+.235*sin(k),high*.5,z+.235*Math.cos(k),.179,high,0,0x806143,k,bark)
  }
  run(x,.122,z+.396,.789,.232,.785,0x847b64,stone)
  run(x,high-.275,z+.254,.463,.724,.49,0x6a5132,bark)
  for(let j=0;j<(mobile?16:21);j++){
   const k=j*2.39996+x*.273
   const age=j/21
   const length=2.094+1.385*age
   const width=.419+.578*age
   const dy1=1.971-age*2.582,dy2=.713-age*2.471
   const reach=length*(.511+.408*age)
   const pigment=j%3===0?0x739043:j%3===1?0x506c2b:0x566a31
   const strip=(y0:number,y1:number,start:number,tip:boolean)=>{
    const a=reach*.5
    const radius=start+.5*a
    const dy=y1-y0
    const len=Math.hypot(a,dy)
    const tx=x+sin(k)*radius,tz=z+Math.cos(k)*radius
    put(tx,(y0+y1)*.5,tz,width,len+.021,0,pigment,frond,tip?.922:.472,tip?.768:.893,0,Math.atan2(a,dy),tip?1.:0.)
    plan[plan.length-1].ry=k
   }
   strip(high,high+dy1,0,false)
   strip(high+dy1,high+dy1+dy2,reach*.5,true)
  }
 }
 function lantern(x:number,z:number){
  const steel=0x323532
  run(x,.234,z+.099,.213,.403,.204,steel,iron)
  post(x,1.763,z+.046,.086,3.126,.091,steel,iron)
  run(x,3.126,z+.151,.302,.073,.305,steel,iron)
  run(x,3.394,z+.169,.33,.447,.331,0xeedaab,lamp)
  run(x,3.651,z+.233,.471,.089,.467,steel,metal)
  run(x,3.717,z+.13,.258,.073,.262,steel,metal)
  post(x,3.789,z+.036,.055,.148,.055,steel,metal)
  for(const s of side)put(x+s*.161,3.401,z+.187,.032,.473,0,steel,iron)
 }
 function palace(){
  const ivory=0xfaf6e9,vanilla=0xf8d5ac,bronze=0x9a7848
  const tower=f.place==='Torre del Marqués'
  const floor=3.466,roof=7.111
  const count=tower?2:7
  const gap=w/count
  run(0,h*.5,.047,w-.006,h,.045,vanilla,plaster)
  put(0,.27,.078,w-.01,.542,0,0xaea49a,plinth)
  run(0,floor-.192,.197,w,.137,.157,ivory,stone)
  put(0,roof-.402,.092,w-.182,.57,0,ivory,flute,.642,.936)
  run(0,roof-.131,.263,w,.158,.232,ivory,stone)
  run(0,roof+.046,.386,w,.127,.361,ivory,stone)
  put(0,1.442,.052,w-.038,2.827,0,vanilla,ashlar,.901,.993)
  for(let j=0;j<count;j++){
   const x=(j+.5-count*.5)*gap
   if(!tower){
    put(x,roof+.242,.125,gap-.008,.334,0,vanilla,plaster)
    put(x,roof+.457,.161,gap-.203,.112,0,ivory,stone,.72,.993)
    put(x,roof+.489,.18,.584,.355,0,white,medallion)
    put(x+gap*.5-.132,roof+.384,.18,.239,.562,0,ivory,flute)
   }
  }
  if(tower){
   for(const s of side)post(s*(w*.5-.24),8.56,.189,.298,3.657,.23,ivory,flute)
   run(0,h-.291,.236,w,.821,.208,ivory,flute)
   run(0,h-.078,.39,w,.188,.437,ivory,stone)
   for(let j=-2;j<=2;j++){
    run(j*1.854,h+.148,.328,.476,.487,.337,ivory,stone)
    put(j*1.854,h+.417,.337,.306,.316,0,white,medallion)
   }
  }
  for(const s of side){
   put(s*(w*.5-.114),roof*.5,.1,.208,roof,0,ivory,stone)
   run(s*(w*.5-.146),roof-.617,.248,.291,.526,.227,ivory,flute)
  }
  for(let i=0;i<count;i++){
   const x=(i+.5-count*.5)*gap
   const door=!tower&&i===3
   const width=door?1.856:1.393
   const high=2.61
   put(x,1.591,.092,width+.221,2.067,0,ivory,stone)
   if(door){
    run(x,1.421,.159,width,2.644,.107,0x5c3726,wood)
    archTop(x,2.718,width*.5,.332,.125,ivory,.253)
    run(x,.105,.376,2.291,.209,.337,0xc0ad9d,stone)
    for(const s of side){
     post(s*1.157,1.598,1.272,.282,2.989,.348,ivory,flute)
     run(s*1.157,.327,1.331,.398,.487,.46,ivory,stone)
     run(s*1.157,2.984,1.387,.518,.259,.548,ivory,stone)
     put(s*1.157,3.024,1.392,.185,.19,0,ivory,medallion)
    }
   }else{
    put(x,1.57,.111,width,2.078,0,white,pane,.602,.783)
    put(x,1.519,.338,width+.017,2.219,0,black,screen)
    for(let i=-3;i<=3;i++)put(x+i*.166,1.541,.343,.023,2.159,0,rail,iron)
    put(x,1.733,.351,width,.029,0,rail,iron)
    put(x,.734,.351,width,.027,0,rail,iron)
    run(x,.418,.421,width+.231,.123,.387,ivory,stone)
    for(const s of side){
     put(x+s*(width*.5-.027),1.69,.351,.041,2.329,0,black,iron)
     put(x+s*.419,2.694,.351,.101,.16,0,black,iron,.6,1,PI/4)
    }
    put(x,2.647,.349,width,.033,0,black,iron)
   }
   put(x,floor+1.303,.091,width+.314,high+.07,0,ivory,stone)
   put(x,floor+1.279,.13,width,high-.065,0,ivory,pane,.733,.902,0,0,x)
   put(x,floor+2.301,.144,width-.073,.481,0,0xd4cabe,shutter)
   const z=door?1.397:.726
   const span=door?2.978:2.271
   run(x,floor-.087,z,span,.226,z-.022,ivory,stone)
   put(x,floor-.213,z+.021,span-.035,.095,0,ivory,flute)
   if(door){
    run(x,floor+.399,z,span,.777,.117,ivory,stone)
    run(x,floor+.861,z+.056,span+.09,.124,.236,ivory,stone)
    for(let i=-2;i<=2;i++)put(x+i*.492,floor+.419,z+.016,.421,.423,0,0xd8d5c9,medallion)
   }else{
    put(x,floor+.472,z,.933*span,.856,0,black,screen)
    for(let i=-5;i<=5;i++)put(x+i*.17,floor+.472,z+.01,.022,.854,0,rail,iron)
    run(x,floor+.904,z+.009,.948*span,.049,.043,black,iron)
   }
   for(const s of side){
    put(x+s*.466*span,floor+.467,z+.014,.049,.873,0,door?ivory:black,iron)
    blade(x+s*.456*span,floor+.46,(z+.145)*.5,z-.134,.889,0,door?ivory:black,s*PI*.5,door?stone:screen)
    put(x+s*width*.5,roof-.784,.212,.226,.347,0,ivory,flute)
    put(x+s*width*.5,roof-.981,.215,.183,.245,0,0xf1eada,medallion)
    if(!door)put(x+s*.649,floor-.46,.275,.298,.408,0,ivory,flute)
    for(let j=0;j<3;j++){
     const y=roof-.79+j*.067
     put(x+s*(.094+j*.173),y,.149,.174,.163,0,0xf7eedb,medallion)
    }
   }
   put(x,roof-.744,.198,.368,.466,0,door?bronze:ivory,medallion,.7,.944)
   optional(()=>{
    for(const s of side){
     post(x+s*.653,floor-.419,.527,.211,.49,.468,ivory,flute)
     put(x+s*.658,floor-.621,.537,.238,.247,0,ivory,medallion)
    }
   })
   if(tower){
    put(x,8.48,.152,1.985,2.01,0,ivory,stone)
    put(x,8.48,.161,1.614,1.909,0,ivory,pane)
    archTop(x,9.428,.819,.441,.14,ivory,.288)
    run(x,7.451,.31,2.121,.139,.254,ivory,stone)
   }
  }
 }

 function tavern(){
  const b2=f.place==='Bar B2',posada=f.place==='La Posada Gastro',cafe=f.place==='I&J Café Bar',corner=f.place==='Esquina 19/91'
  const n=b2?2:posada?4:cafe?3:corner?4:5
  const gap=(w-.393)/n
  const face=b2?0xf3efe6:posada?0xf3e7d2:cafe?0xe1dfd7:0xc3916e
  const sill=b2?0xc47856:posada?0x887667:cafe?0x785545:0x43433e
  const below=b2?0xf4f3e5:posada?0x9a6a47:cafe?0xe9ddc9:0x24352c
  const door=f.threshold?-1:b2?0:posada?1:corner?-1:cafe?1:3
  const joinery=posada?0x704637:0x363435
  const roof=levels-.127
  const lintel=roof-.663
  const base=b2?.871:posada?.672:cafe?.553:.347
  const railing=0x32342f
  const fabrics=b2?white:posada?0xd4b283:cafe?0x456565:0x344237
  const pavement=.054
  run(0,h*.5,.047,w-.004,h,.045,face,b2||posada?plaster:brick)
  run(0,roof*.5,.087,w-.002,roof,.055,below,b2||cafe?plaster:posada?wood:cladding)
  run(0,base*.5,.106,w-.005,base,.058,sill,b2?plinth:cafe?brick:plaster)
  run(0,roof,.367,w-.006,.191,.321,b2||posada?face:0xe8dfce,stone)
  run(0,h-.147,.23,w-.004,.196,.181,face,stone)
  run(0,h-.066,.316,w-.009,.109,.264,b2||posada?0xa35e40:white,b2||posada?tiles:stone)
  const joint=(x:number,y:number,span:number,skirt:boolean)=>{
   const size=min(1.217,span*.418)
   const top=y+.076,z=.194+size
   const overhang=b2?.402:.278
   put(x,top-overhang*.5,.194+size*.5,span,Math.hypot(size,overhang),0,fabrics,canvas,.913,1,0,-Math.atan2(size,overhang),.172)
   put(x,top-overhang-.079,z,span,.189,0,fabrics,canvas,.798,.96,0,0,.172)
   run(x,top-overhang-.161,z+.025,span,.025,.048,fabrics)
   for(const s of side)run(x+s*(span*.5-.056),top-overhang-.066,z,.025,.042,size+.033,black,iron)
   if(skirt)label(x,top-overhang-.066,z+.013,min(1.339,span*.73),.16,cafe?'I&J  CAFÉ BAR':'19 / 91','brass')
  }
  for(let i=0;i<n;i++){
   const x=(i+.5-n*.5)*gap,walk=i===door
   // The centre bay leads into the room. Keep its awning over the
   // entrance, and build complete display windows on the two flanks.
   if(f.threshold&&Math.abs(x)<.01){
    if(!b2&&!posada)joint(x,Math.max(lintel-.149,2.787),gap-.118,true)
    continue
   }
   const intended=b2?walk?1.352:1.518:walk?1.864:gap-.638
   const span=f.threshold?min(intended,2*(Math.abs(x)-f.threshold-.25)):intended
   const start=walk?.114:base
   const end=b2?lintel-.198:lintel-.185
   const y=(start+end)*.5
   run(x,y,.155,span+.103,end-start+.055,.088,joinery)
   put(x,y,.162,span-.016,end-start,0,joinery,walk?pane:b2?pane:foyer,.531,.911,0,0,rng())
   if(walk){
    run(x,.083,.42,span+.168,.167,.361,sill,stone)
    for(const s of side)post(x+s*.078,1.132,.213,.03,.508,.054,cafe?0xbd9a63:0xb8b5a9,metal)
    if(posada||cafe)archTop(x,end,span*.49,.352,.098,0x694e37,.237)
   }else if(b2){
    for(let j=-4;j<=4;j++)put(x+j*.147,y,.291,.034,end-start+.162,0,black,iron)
    for(const s of side){
     post(x+s*(span*.5+.013),y,.299,.051,end-start+.124,.164,black,iron)
     put(x,y+s*(end-start)*.362,.297,span,.027,0,black,iron)
    }
   }else{
    put(x,base+.231,.173,span-.124,.058,0,below,iron)
   }
   if(!b2&&!posada)joint(x,lintel-.149,gap-.118,true)
   if(posada&&!walk){
    put(x,end-.273,.205,.211,.292,0,0xeedeaf,flute)
    put(x,end-.065,.183,.017,.145,0,black,metal)
   }
   const shop=levels-.465
   if(!b2&&!posada)put(x,shop,.134,gap-.218,.119,0,fabrics,flute)
  }
  if(b2){
   joint(f.threshold?0:-gap*.452,lintel+.257,3.398,false)
   const mark=f.threshold?1.765:0
   if(f.threshold)run(mark,1.869,.356,1.317,1.46,.096,white,plaster)
   const print=f.threshold?.365:.121
   label(mark-.031,1.84,print,.955,.934,'B2','cafe')
   plan[plan.length-1].rz=-.092
   label(mark-.064,2.315,print+.001,1.031,.195,'café - bar','cafe')
   plan[plan.length-1].rz=.16
   label(mark+.016,1.321,print+.001,.714,.166,'Montijo','cafe')
   plan[plan.length-1].rz=-.131
   for(const s of side){
    run(s*3.294,1.681,.183,.632,1.124,.126,0x6a3225,wood)
    put(s*3.294,1.681,.192,.564,1.046,0,0x24262a)
    label(s*3.294,2.017,.196,.493,.122,'CAFÉ BAR','brass')
    for(let j=0;j<7;j++)put(s*3.294,1.357+j*.082,.198,.421-rng()*.187,.016,0,0xbfb8a4)
   }
  }else if(posada){
   const x=f.threshold?0:-gap*.5
   run(x,roof-.402,.276,4.63,.756,.172,0x583f30,wood)
   label(x,roof-.329,.281,3.731,.393,'LA POSADA','brass')
   label(x,roof-.618,.281,1.211,.159,'G A S T R O','brass')
  }else if(cafe){
   run(0,roof-.324,.254,5.28,.564,.224,0x395558,metal)
   label(0,roof-.324,.266,4.437,.42,'I&J  CAFÉ BAR','brass')
  }else{
   const x=corner||f.threshold?0:gap
   run(x,roof-.334,.264,3.972,.578,.223,0x243329,metal)
   label(x,roof-.342,.294,2.391,.468,'19/91','neon')
   put(x,roof-.352,.279,3.818,.027,0,0xffeadf)
  }
  // Upper floors keep their own residential scale above the retail frontage.
  for(let level=1;level<rooms;level++){
   const base=levels*level
   if(level>1)run(0,base-.119,.18,w-.012,.16,.139,face)
   for(let j=0;j<n;j++){
    const x=(j+.5-n*.5)*gap
    const width=b2?1.339:min(gap*.52,1.991)
    const walk=b2||posada||j%2===0
    const bottom=base+(walk?.11:.823),top=base+min(2.682,levels*.806)
    const height=top-bottom
    put(x,(bottom+top)*.5,.098,width+.142,height+.146,0,white,stone)
    put(x,(bottom+top)*.5,.113,width,height,0,posada?joinery:0xe5e2dc,pane,.641,.914,0,0,rng())
    const mask=.143+rng()*.415
    put(x,top-.5*height*mask,.138,width-.038,height*mask,0,b2?white:0xbcb5a7,shutter)
    const outward=walk?.676:.24,span=width+.318
    run(x,bottom-.055,outward,span,.128,outward-.028,face,stone)
    if(!walk)continue
    for(const s of side){
     put(x+s*(span*.5-.041),bottom+.463,outward,.048,.908,0,railing,iron)
     blade(x+s*(span*.5-.038),bottom+.448,outward*.5,outward-.017,.876,0,railing,PI*.5,screen)
    }
    put(x,bottom+.467,outward,span,.892,0,railing,screen)
    put(x,bottom+.912,outward+.014,span,.041,0,railing,iron)
    for(let j=-4;j<=4;j++)put(x+j*span*.102,bottom+.471,outward+.021,.028,.871,0,railing,iron)
   }
  }
  function terrace(x:number){
   const y=pavement+.691,z=b2?.864:.956
   const colour=b2?0x343b3c:cafe?0x57716e:0x463d33
   run(x,y,z+.331,.752,.071,.666,b2?0x84796b:0x9a744e,stone)
   post(x,pavement+.341,z+.043,.088,.684,.093,colour,metal)
   run(x,pavement,z+.216,.414,.081,.442,colour,metal)
   run(x,y+.112,z,.138,.152,.108,0xaa8857,wood)
   put(x,y+.187,z+.005,.102,.068,0,white,flute,.866,1.083)
   run(x+.162,y+.052,z+.22,.126,.031,.116,0x72644f,metal)
   for(const s of side){
    const u=x+s*.541
    run(u,.492,z+.221,.457,.067,.441,colour)
    put(u+s*.211,.698,z+.223,.043,.436,.449,colour,0,.62,.944,-s*.126)
    for(const d of side)put(u+d*.142,.239,z+.168,.029,.483,.033,colour,iron,.582,1,s*d*.067)
    for(const d of side)put(u+d*.142,.239,z-.168,.029,.483,.033,colour,iron,.582,1,s*d*.067)
   }
  }
  if(!posada)for(let i=0;i<n;i++)if(i!==door){
   const u=(i+.5-n*.5)*gap
   if(!f.threshold||Math.abs(u)>f.threshold+.892)optional(()=>terrace(u))
  }
  if(b2&&!f.threshold){
   optional(()=>terrace(.19))
   for(let j=0;j<4;j++)put(-gap*.5+(j-1.5)*.084,1.473,.177,.012,2.551,0,0x484742,iron)
  }
  if(posada||cafe||b2){
   const count=posada?2:1
   for(let i=0;i<count;i++)optional(()=>{
    const x=posada?(i===0?-1:1)*(w*.5-.396):b2?3.313:-w*.5+.594
    plant(x,.425,.416,.776)
   })
  }
 }

 const half=w*.5
 const zoc=min(levels*.217,.533+.413*rng())
 const stoneWall=kind===2||rng()>.41
 const ochreBrick=modern&&!shed&&rng()>.624
 const mainColour=f.shellId===7040?0xad5534:ochreBrick?choose([0xbd6d4c,0xa15942,0xc59266,0xb16a47],coat?.col):body
 const lining=f.shellId===7040||(coat?coat.brick:ochreBrick)?brick:coat?.stone?rubble:coat?.clad?plinth:shed&&rng()>.48?cladding:plaster

 if(f.project&&f.address){
  const {project,address}=f
  const logo=(x:number,y:number,z:number,width:number,height:number,back:number)=>{
    put(x,y,z,width,height,0,white)
    plan[plan.length-1].label={style:'civic',text:project,logo:{project,aspect:width/height,back}}
  }
  const shop={f:{...f,project,address},put,run,plant,label,logo,blade}
  if(escaparates(shop)||comercios(shop))return mass
 }
 if(f.shellId===13786||f.shellId===13483){
  const site=cafes.find(v=>v.id===f.shellId&&v.face===f.edgeId)
  if(site){
    const sw=min(w-.36,5.62),tone=site.colour
    put(0,h*.5,.047,w-.006,h,.045,0xf5f2e9,plaster,.731,1)
    run(0,.343,.095,w-.01,.686,.061,0x988b76,plinth)
    run(0,h-.107,.276,w-.01,.194,.324,0xb36643,tiles)
    run(0,2.753,.317,sw,.627,.214,tone,metal)
    label(0,2.751,.327,sw-.13,.456,site.name,'brass')
    for(const s of [-1,1]){
      const x=s*min(w*.325,2.334)
      run(x,1.487,.157,min(1.472,w*.216),1.565,.06,0x392d22,wood)
      put(x,1.49,.18,min(1.38,w*.202),1.442,0,0x5f7473,pane)
      run(x,1.481,.207,.04,1.468,.066,0x3e3224,wood)
      run(x,2.135,.207,min(1.445,w*.213),.054,.066,0x3e3224,wood)
      run(x,.692,.294,min(1.52,w*.23),.079,.232,0xa27b56,stone)
      if(w>12){
       run(s*4.76,2.447,.421,.731,.501,.334,0xd1c9b8,metal)
       put(s*4.76,2.447,.426,.713,.483,0,0xd2cfc0,39,.677,.918)
      }
    }
    return mass
  }
 }
 if(shed)return warehouse(f,mobile)
 const theatre=f.place==='Teatro Nuevo Calderón'&&h>=9&&w>=18.7
 if(theatre)stage()
 else if(f.place==='Costado del Calderón')civicSide()
 else if(f.place==='Casa de la Cultura'||f.place==='Torre de La Silera')culture()
 else if(f.place==='Ermita de la Inmaculada Concepción')chapel()
 else if(f.place==='Palacio del Marqués de la Vega'||f.place==='Torre del Marqués')palace()
 else if(f.place&&['Bar B2','La Posada Gastro','I&J Café Bar','Esquina 19/91','Restobar 19/91'].includes(f.place))tavern()
 else{
 // A thin projecting skin occludes the cadastral solid behind every reveal.
 put(0,h*.5,.047,w-.006,h,.045,mainColour,lining,.794,1)
 const groundCoat=f.shellId===7040?0xf2eee6:coat?.groundCoat
 if(groundCoat)put(0,levels*.5,.058,w-.012,levels,.009,groundCoat,plaster,.78,1)
 if(w<.88||h<1.38)return mass
 put(0,zoc*.5,.076,w-.01,zoc,.034,base,coat?skirts[coat.skirt]:stoneWall?plinth:plaster,.493,.994)
 run(0,zoc,.092,w-.01,.047,.049,base,stone)
 // One local architectural rhythm per block. Storey setbacks, loggias and
 // service cores line up across floors instead of a scattering of random props.
 const endPier=habit()>.5?-1:1
 const trimTone=modern?habit()>.55?black:slate:habit()>.5?0x573f2e:0xd9cdb6
 const shadeTone=cloth[floor(habit()*cloth.length)]
 const linen=habit()
 const slimProfile=modern&&rooms>=3
 const style=habit()
 const bank=modern?0x777e7f:0x9f8464
 const jack=habit()
 const narrowStone=habit()<.28
 const secondary=habit()>.5?base:accent
 function ledge(x:number,baseY:number,width:number,frame:number,balcony:boolean){
  const front=balcony?min(1.086,.764+.118*width):.284
  const depth=front-.092
  // Slab with the back embedded into the facade, accessible fascia and
  // a half-height handrail which wraps to the two wall returns.
  run(x,baseY-.026,front,width,.112,depth,frame,stone)
  put(x,baseY-.063,front+.011,width-.006,.036,0,bank,stone,.566,.831)
  if(!balcony)return
  const far=front-.047,span=width-.113
  const grille=modern&&style>.568?38:35
  put(x,baseY+.526,far,span,.989,0,trimTone,grille)
  for(const s of side){
   put(x+s*span*.5,baseY+.526,.5*(far+.131),far-.131,.989,0,trimTone,grille)
   plan[plan.length-1].ry=s*PI*.5
  }
  put(x,baseY+1.044,far+.011,width-.083,.034,0,rail,iron)
  if(habit()>.718){
   // A clothes rail with overlapping cloth, or planters on the ledge.
   if(habit()>.563){
    const swatch=habit()<.561?0xeed6aa:shadeTone
    put(x-.107,baseY+.843,far+.034,.593,.426,0,swatch,10,.543,.909,-.029,0,.131)
    put(x+.256,baseY+.791,far+.048,.332,.521,0,0xeee7db,10,.476,.948,.038,0,.133)
    put(x-.107,baseY+.681,far+.039,.551,.017,0,trimTone)
   }else{
    put(x,baseY+.353,far+.026,.683,.123,0,0xb15639,stone,.427,.974)
    for(let i=0;i<5;i++){
      const dx=(i-2)*.116
      put(x+dx,baseY+.473+habit()*.066,far+.048,.165,.22,0,i===2?0xa64c46:0x456331,leaf,.412,.963,dx*2.7)
    }
   }
  }
 }
 function filterLight(x:number,y:number,width:number,reach:number,shade:number){
  const down=.254+reach*.321
  const out=.211+reach
  const height=Math.hypot(reach,down)
  put(x,y-down*.5,out-reach*.5,width,height,0,shade,36,.779,1.016,0,-Math.atan2(reach,down),linen)
  put(x,y-down-.086,out,width,.194,0,shade,37,.657,.882,0,0,linen)
  run(x,y+.014,.239,width+.049,.073,.152,base,metal)
  put(x,y-down+.011,out+.008,width+.033,.033,0,white,metal)
  for(const s of side){
    put(x+s*(width*.5-.028),y-down-.053,out-reach*.5,reach+.021,.028,0,bank,metal)
    plan[plan.length-1].ry=PI*.5
  }
  shadePatch(x,y,width,down)
 }
 function shadePatch(x:number,top:number,width:number,drop:number){
   const face=lining===brick?32:lining===rubble?rubble:shadow
   put(x,top-.5*drop,.078,width,drop,0,mainColour,face,.631,.243)
 }
 function cooler(x:number,y:number){
   run(x,y,.421,.731,.501,.334,0xd1c9b8,metal)
   put(x,y,.426,.713,.483,0,0xd2cfc0,39,.677,.918)
   put(x,y-.265,.375,.807,.039,0,black,iron)
   put(x+.404,y-.073,.197,.037,.571,0,0xd1c6b5,metal)
   put(x+.289,y-.319,.228,.029,.153,0,slate,metal)
   put(x-.289,y-.319,.228,.029,.153,0,slate,metal)
   shadePatch(x,y-.226,.743,.177)
 }
 function rooftop(){
  if(h<3.19||w<3.57)return
  // A low parapet protects accessible roof terraces; recessed ventilation
  // stacks and antenna silhouettes stay behind the outer eaves.
  if(modern&&!shed&&rooms>1){
   put(0,h+.197,-.167,w-.14,.427,0,mainColour,lining,.727,1.043)
   run(0,h+.434,-.094,w-.082,.068,.272,secondary,stone)
   if(w>9.2&&style<.58){
    const x=endPier*w*.226
    const width=min(3.127,w*.287)
    run(x,h+.766,-.892,width,1.521,1.764,body,plaster)
    run(x,h+1.551,-.796,width+.173,.122,2.073,accent,stone)
    put(x,h+.99,-.879,.959,.389,0,rail,ribbed,.784,.983)
   }
  }
  if(!shed&&(style>.151||modern)){
    const x=-endPier*w*.314
    const rise=modern?1.138:.977
    run(x,h+.5*rise,-.801,.512,rise,.507,body,plaster)
    run(x,h+rise+.086,-.833,.413,.225,.431,slate,ribbed)
    run(x,h+rise+.183,-.763,.627,.073,.594,modern?bank:0xad5941,stone)
    if(rhythm>.475&&w>6.36){
     const u=x+.508
     put(u,h+.816,-1.03,.026,1.837,0,rail,metal)
     put(u,h+1.556,-1.054,.912,.029,0,rail,metal)
     for(let i=-1;i<=1;i++)put(u+i*.319,h+1.579,-1.052,.019,.412-i*.076,0,slate,metal,.616,.941,.432)
    }
  }
  if(!shed&&!modern){
    // Weathered clay drip edge, with the pitched tile returns facing up.
    put(0,h+.083,-.072,w-.03,.987,0,0xad5a3b,tiles,.657,.991,0,-1.308)
    put(0,h-.049,.406,w-.021,.069,0,0x5e4231,tiles,.471,.784)
  }
 }

 const parapet=!modern&&h>2.968&&rng()>.482
 const cap=h-(parapet?min(.461,h*.114):.091)
 const roofStart=mass.length
 rooftop()
 if(coat?.frieze&&w>3.64){
  const top=parapet?h-.091:cap-.149
  const bottom=parapet?cap+.039:max(h-levels*.212+.172,2.638)
  const height=min(.43,top-bottom)
  if(height>.161){
   const mode=coat.frieze==='lattice'?1:0
   optional(()=>put(0,top-height*.5,.087,w-.193,height,0,accent,frieze,.79,1,0,0,mode))
  }
 }
 shade(0,cap-.089,.072,w-.015,.17,mainColour,.368)
 run(0,cap-.032,.214,w-.004,.103,.188,accent,stone)
 if(!shed){
  run(0,cap-.103,.157,w-.012,.048,.114,accent,stone)
  put(0,cap-.066,.216,w-.014,.015,0,base,stone,.396,.73)
 }
 if(parapet){
  run(0,h-.041,.161,w-.005,.082,.141,accent,stone)
  optional(()=>{
   const posts=low(2,12,round(w/1.696))
   for(let j=0;j<=posts;j++){
    const x=(j/posts-.5)*(w-.231)
    run(x,(h+cap)*.5,.131,.148,h-cap-.047,.089,accent,flute)
    run(x,h-.087,.194,.211,.051,.172,white)
   }
  })
 }else{
  run(0,h-.045,modern?.224:.343,w-.007,.089,modern?.211:.317,modern?accent:0xb6603c,modern?metal:tiles)
 }
 // Roof-mounted pieces follow the slab as one assembly. A chimney or an
 // antenna can be entirely above the vertical extent of every broken bay.
 for(let i=roofStart;i<mass.length;i++)mass[i].roof=true
 for(const detail of extras)for(const p of detail)p.roof=true
 if(h<2.31||w<1.49)return mass
 if(!shed){
  for(let k=1;k<rooms;k++){
   const seam=k*levels
   if(formal||modern||k===1){
    run(0,seam-.029,.166,w-.012,.096,.137,accent,stone)
    shade(0,seam-.079,.072,w-.012,.137,mainColour,.427)
   }
  }
  if(formal||(!modern&&w>4.95&&rng()>.512)){
   for(const s of side){
    const x=s*(half-border*.59)
    post(x,h*.5,.126,border,h-.133,.092,accent,formal?flute:stone)
    run(x,.316,.145,border+.029,.632,.104,base,stone)
    run(x,cap-.198,.176,border+.033,.131,.137,accent)
   }
  }
 }


 function feature(fn:()=>void){
  const next:Part[]=[]
  include(next,fn)
  fittings.push(next)
 }

 // Projecting windows, a raised sill and the stone dust hood on the
 // street side. Deep jambs create an occlusion line even at shallow yaw.
 function surround(x:number,y:number,width:number,height:number,colour:number,wide=.093,shaped=false){
  const cross=width+wide*2
  const reveal=coat?.skirt==='wash'?plaster:stone
  if(!mobile||height>1.41){
   const amount=min(.091,wide*.761)
   put(x,y,.073,cross+amount*2,height+.15+amount*2,0,mainColour,lining===brick?31:lining===rubble?rubble:29,.92,.986)
  }
  put(x,y,.111,cross,height+.057,0,colour,reveal,.83,.97)
  put(x,y,.122,width+.017,height,0,black,0,.801,.462)
  for(const s of side){
   put(x+s*(width*.5+.003),y,.19,.152,height+.016,0,colour,reveal,.53,.746)
   plan[plan.length-1].ry=s*PI*.5
  }
  put(x,y+height*.5,.201,width+.014,.167,0,base,stone,.381,.568,0,PI*.5)
  feature(()=>{
   for(const s of side)post(x+s*(width+wide)*.5,y,.192,wide,height+.078,.152,colour,reveal)
   if(!shaped)run(x,y+height*.5+.039,.214,cross+.087,.087,.168,colour,reveal)
  })
 }
 function ironwork(x:number,y:number,width:number,height:number,depth:number,porch:boolean){
  const gap=max(.098,width/13)
  const n=low(4,14,round(width/gap))
  const outer=depth+.193
  const bottom=y+.073,top=y+height-.042,centre=(bottom+top)*.5
  const lift=top-bottom
  for(const s of side){
   run(x+s*width*.5,centre,outer,.028,lift,.031,rail,iron)
   run(x+s*width*.5,top,outer,.029,.037,depth+.059,rail,iron)
   if(porch)run(x+s*width*.5,bottom,outer,.025,.026,depth+.037,rail,iron)
  }
  run(x,top,outer+.018,width+.048,.044,.058,rail,iron)
  run(x,bottom,outer+.011,width+.031,.023,.032,rail,iron)
  if(coat?.iron&&!porch)return // The single grille plane is in the permanent set.
  for(let i=1;i<n;i++){
   const offset=(i/n-.5)*width
   put(x+offset,centre,outer,.019,lift,0,rail,iron,.579,.931)
  }
  if(!mobile){
   put(x,top-.168,outer+.009,width,.019,0,rail,iron)
   put(x,bottom+.158,outer+.009,width,.019,0,rail,iron)
   if(!porch)put(x,centre,outer+.011,width,.027,0,rail,iron)
   if(formal||porch){
    for(let i=1;i<n;i+=2){
     const u=x+(i/n-.5)*width
     put(u,centre,outer+.014,.067,.067,0,rail,iron,.53,1.14,PI/4)
     if(!porch)continue
     for(const sign of side){
      const offset=sign*.036
      put(u+offset,centre+.109,outer+.012,.015,.211,0,rail,iron,.76,.98,sign*.339)
      put(u+offset,centre-.109,outer+.012,.015,.211,0,rail,iron,.76,.98,-sign*.339)
     }
    }
   }
  }
 }
 function flowers(x:number,y:number,z:number){
  const tone=choose([0xa95032,0xc9794e,0x877151])
  run(x,y+.103,z,.438,.178,.14,tone)
  run(x,y+.183,z+.016,.482,.062,.157,tone)
  for(let k=0;k<8;k++){
   const dx=(k/7-.5)*.367
   const dy=rng()*.16
   put(x+dx,y+.203+dy,z+.027+rng()*.027,.098,.189,0,choose([0x4c6037,0x607a40,0x4d612f]),leaf,.52,.954,dx*3.623)
   if(k%2===0)put(x+dx,y+.307+dy,z+.057,.083,.061,0,choose([0xc53a31,0xb42c4d,0xe3725d]),leaf,.71,1.1)
  }
 }
 function porch(x:number,y:number,width:number){
  const outward=modern?.728:.627
  const size=width+.387
  run(x,y-.038,outward,size,.132,outward-.026,accent,stone)
  put(x,y-.068,outward+.004,size-.013,.025,0,base,stone,.427,.838)
  run(x,y+.015,outward+.022,size+.041,.044,outward-.009,modern?base:0xae805f,stone)
  shade(x,y-.107,.075,size+.043,.287,mainColour,.413)
  ironwork(x,y+.018,size-.107,.941,outward-.257,true)
  if(formal)for(const s of side)run(x+s*size*.306,y-.162,.348,.142,.155,.299,accent,stone)
  if(small()>.41)flowers(x-.186,y+.058,outward-.177)
 }
 // Keep the passage under the head rectangular. Only the space *above*
 // the lintel receives a fanlight, cut stone or sloping canopy.
 function lintel(x:number,y:number,width:number,head:DoorHead,colour:number,entry=false){
  const space=min(cap,levels)-y-.139
  const depth=entry?.352:.234
  if(space<.162)return
  if(head==='arch'||head==='segment'){
   const rise=min(space,head==='arch'?(entry?.583:.416):.314)
   put(x,y+rise*.5,depth,width+.224,rise,0,colour,voussoirs,.757,1.04,0,0,head==='segment'?1:0)
  }else if(head==='hood'){
   const reach=entry?.471:.376
   const span=width+.326
   const angle=-1.108
   put(x,y+.108,reach*.5+.094,span,.408,0,colour,tiles,.762,1,0,angle)
   run(x,y+.016,reach*.5+.279,span+.033,.042,.083,colour,stone)
   put(x,y-.018,reach*.5+.274,span+.022,.024,0,rail,iron)
  }else{
   const span=width+.314
   run(x,y+.063,depth+.014,span,.126,.143,colour,stone)
   put(x,y+.121,depth+.029,span+.079,.034,0,colour,stone)
   put(x,y+.073,depth+.034,.183,.154,0,colour,stone,.617,1.09)
  }
 }
 function windowAt(x:number,bottom:number,width:number,height:number,walk:boolean,guard:boolean){
  const top=bottom+height,y=(bottom+top)*.5
  const surroundColour=coat?.trim??(modern?base:accent)
  const head=bottom<1&&guard&&w>2.65&&min(levels,cap)>top+.358?coat?.head:undefined
  surround(x,y,width,height,surroundColour,formal?.119:.083,!!head)
  if(head)lintel(x,top,width,head,surroundColour)
  const openingWidth=width-.027
  put(x,y,.129,openingWidth,height-.018,0,windowFrame,pane,.66,.85,0,0,rng())
  const closure=rng()
  const fraction=closure<.151?.961:closure<.361?.526:closure<.753?.197:0
  if(fraction){
   const extent=(height-.081)*fraction
   put(x,top-.02-extent*.5,.146,openingWidth-.052,extent,0,slats,shutter,1,.729)
   put(x,top-.015-extent,.153,openingWidth-.038,.03,0,slats,metal)
   put(x,top-.041-extent,.148,openingWidth-.057,.023,0,rail,iron,.768,.584)
  }
  put(x,bottom-.027,.142,width+.237,.093,0,accent,stone)
  feature(()=>{
   run(x,bottom-.032,walk?.243:guard?.392:.259,width+.246,.083,guard?.358:.212,surroundColour,stone)
   if(guard&&!modern&&!head)run(x,top+.128,.338,width+.329,.053,.3,surroundColour)
  })
  if(!walk&&guard&&!shed&&width>1.02&&height>1.142&&style>.519&&rhythm>.415){
    const u=x+.142
    put(u,bottom+.119,.381,.472,.132,0,0xb26242,stone,.482,.996)
    put(u,bottom+.197,.398,.531,.036,0,0xc28265,stone,.751,.996)
    for(let i=0;i<6;i++)put(u+i*.073-.181,bottom+.272+.033*sin(i),.396,.123,.171,0,i===2?0xa0342b:0x42673a,leaf,.637,.961,(i-2.5)*.212)
  }
  if(walk&&height>1.732){
   ledge(x,bottom,width+.421,surroundColour,true)
   shadePatch(x,bottom-.079,width+.391,.262)
  }else if(walk)feature(()=>porch(x,bottom,width))
  else if(guard&&coat?.iron&&!shed){
   // Keep all the grilles, even on a long front where only the first
   // projecting box frames fit the mobile triangle budget.
   put(x,y,.37,width+.024,height-.025,0,coat.iron,turned,.69,.97,0,0,head==='arch'?2:salt)
   if(!narrowStone)feature(()=>ironwork(x,bottom,width+.032,height+.016,.177,false))
  }
  else if(guard&&narrowStone&&!shed)put(x,y,.347,width+.013,height,0,trimTone,screen)
  else if(guard&&slimProfile&&count>5)put(x,y,.277,width+.013,height,0,rail,35)
  else if(guard)feature(()=>ironwork(x,bottom,width+.032,height+.016,.177,false))
  else optional(()=>{
   run(x,top-.011,.178,width+.038,.061,.084,windowFrame)
  if(fraction<.6&&!shed&&small()<.221)flowers(x+.11,bottom,.247)
  })
 }
 function entrance(x:number,width:number,top:number,arched:boolean){
  const band=arched?.219:.056
  const sill=.136
  const height=top-sill-band
  const y=sill+height*.5
  const surroundColour=modern?coat?.trim??base:formal?accent:choose([base,base,accent],coat?.trim)
  surround(x,y,width,height,surroundColour,.148)
  const glazed=modern||opening||civil
  const leaves=glazed?(slimProfile||shed?foyer:pane):style>.364?40:wood
  put(x,y,.139,width-.042,height-.012,0,glazed?enamel:ash,leaves,.73,.697)
  const frame=glazed?trimTone:ash
  for(const s of side){
   put(x+s*(width*.5-.043),y,.161,.051,height-.012,0,frame,glazed?metal:wood)
  }
  if(height>1.92){
   put(x,top-band-.287,.159,width-.051,.041,0,frame,metal)
   if(!glazed)put(x,top-band-.167,.151,width-.087,.19,0,black,foyer,.297,.583)
  }
  if(!arched){
   run(x,top+.036,.347,width+.363,.086,.286,surroundColour,stone)
   shadePatch(x,top+.011,width+.338,.198)
   if(glazed&&slimProfile){
    const span=Math.min(width+.539,w-.182)
    run(x,top+.156,.654,span,.129,.55,secondary,stone)
    put(x,top+.089,.532,span*.451,.064,0,white,lamp,.846,.96)
    put(x,top+.112,.661,span-.038,.039,0,slate,metal)
   }
  }
  if(!glazed&&width>=1.076&&style>.353){
    for(const s of side){
      const u=x+s*width*.244
      put(u,y+.257,.156,width*.253,.735,0,trimTone,foyer,.47,.657)
      put(u,y+.257,.167,width*.249,.739,0,rail,screen)
      put(u,1.061,.165,.082,.117,0,0xb08a55,metal)
    }
  }
  if(!glazed&&style<=.353&&width>=.876){
   const u=x-width*.239
   put(u,1.392,.166,.18,.059,0,0x806039,metal)
   put(u,1.393,.171,.143,.017,0,black,iron)
   put(x+.092,1.056,.167,.112,.181,0,0xc7995a,metal)
   put(x+.091,1.042,.174,.033,.039,0,rail)
  }
  if(!modern&&!opening&&!shed&&x-width*.5-.407> -half&&rhythm<.685){
   const u=x-width*.5-.287,upper=Math.min(top-.039,2.095)
   put(u,upper,.191,.116,.221,0,black,iron)
   put(u,upper+.023,.284,.162,.213,0,0xffd69a,lamp,.647,.891)
   run(u,upper+.156,.313,.228,.057,.206,rail,iron)
   put(u,upper-.106,.297,.178,.033,0,black,iron)
   for(const s of side)put(u+s*.079,upper+.021,.296,.016,.218,0,rail,iron)
  }
  if(slimProfile&&x+width*.5+.436<half){
   const u=x+width*.5+.331
   put(u,1.331,.21,.286,.413,0,black,metal)
   for(let i=0;i<5;i++){
      put(u-.031,1.19+i*.069,.216,.139,.028,0,0xccc6b6,stone)
      put(u+.081,1.19+i*.069,.217,.022,.021,0,0xad8142,metal)
   }
  }
  run(x,sill*.5,.313,width+.245,sill+.002,.274,base,stone)
  if(arched){
   put(x,top-band*.5-.007,.146,width,.253,0,ash,arch,.583,.639)
   feature(()=>{
    for(let j=0;j<10;j++){
     const a=(j/10-.5)*2,b=((j+1)/10-.5)*2
     const e=a*width*.5,g=b*width*.5
     const u=top-.224*a*a+.046,v=top-.224*b*b+.046
     run(x+(e+g)*.5,(u+v)*.5,.216,Math.hypot(g-e,u-v)+.014,.099,.149,surroundColour,stone)
     plan[plan.length-1].rz=Math.atan2(v-u,g-e)
    }
    run(x,top+.043,.252,.161,.184,.174,surroundColour,stone)
   })
  }
  feature(()=>{
   run(x,y,.157,.033,height-.029,.046,glazed?enamel:ash,glazed?metal:0)
   const handle=glazed?.42:.204
   for(const s of side)run(x+s*.083,1.062,.193,.026,handle,.056,glazed?0xb7b9b8:0xb68b42,metal)
   if(!glazed){
    run(x,sill+.102,.158,width-.067,.179,.023,0x805930,metal)
    if(style>.353)run(x-.191,1.318,.16,.22,.047,.021,rail,iron)
   }
  })
  if(!mobile&&x+width*.5+.279<half)optional(()=>{
   const offset=width*.5+.218
   run(x+offset,1.46,.145,.115,.216,.109,0x67696b,metal)
   put(x+offset,1.469,.151,.078,.164,0,black,ribbed)
   for(let j=0;j<3;j++)put(x+offset,1.402+j*.021,.154,.045,.009,0,white)
   if(!formal)return
   for(const s of side)run(x+s*(width*.5+.079),.284,.234,.182,.446,.188,base,stone)
  })
 }
 // A closed carriage leaf replaces the complete window, never just the
 // central glass. Put the folds, lock and seam on the same retained panel.
 function carriage(x:number,width:number,top:number,panel:Carriage){
  const h=top-.057,y=top-h*.5
  const {colour,leaf}=panel
  const trim=coat?.trim??base
  const head=coat?.head==='segment'?'segment':undefined
  surround(x,y,width,h,trim,.114,true)
  const skin=leaf==='rib'?33:leaf==='roller'?34:leaf==='plank'?gate:chevron
  put(x,y,.137,width-.024,h-.024,0,colour,skin,.609,1.016)
  if(head)lintel(x,top,width,head,trim)
  else run(x,top+.019,.251,width+.289,.081,.087,trim,stone)
  run(x,.072,.191,width+.048,.066,.094,slate,metal)
  if(leaf!=='roller'){
   // Folded centre stile and a dark lock escutcheon.
   put(x,y,.151,.031,h-.033,0,colour,metal,.486,.72)
   put(x-.107,1.041,.155,.066,.131,0,rail,iron)
   put(x-.143,1.059,.168,.132,.022,0,0xb7af97,metal)
  }else put(x,.249,.152,.151,.049,0,rail,metal)
 }
 function garage(x:number,width:number,top:number){
  const height=top-.086
  const y=.086+height*.5
  const metalwork=modern||rng()>.62
  const colour=coat?.gate??(metalwork?enamel:ash)
  surround(x,y,width,height,base,.107)
  const doorSkin=metalwork?(rhythm>.625?34:33):gate
  put(x,y,.134,width-.022,height-.038,0,colour,doorSkin,.467,.814)
  const cap=.282
  run(x,top-.036,cap,width+.148,.153,cap-.092,bank,metal)
  put(x,top-.126,cap+.001,width+.161,.035,0,rail,iron)
  if(metalwork&&style>.291){
   const u=x+width*.264
   const doorW=min(.933,width*.354)
   const topInset=min(1.946,top-.313)
   put(u,topInset+.011,.154,doorW,.041,0,slate,metal)
   for (const s of side)put(u+s*doorW*.5,topInset*.5+.066,.157,.028,topInset-.083,0,slate,metal)
   put(u-.279,1.016,.163,.057,.144,0,rail,iron)
   put(u-.321,1.043,.184,.131,.021,0,0xb4b097,metal)
  }
  run(x,.094,.145,width+.055,.087,.109,slate,metal)
  run(x,top+.047,.234,width+.323,.112,.187,accent,stone)
  for(const s of side)put(x+s*(width*.5-.031),y,.149,.046,height-.028,0,metalwork?slate:ash,metal,.579,.814)
  put(x,y,.148,width-.081,.024,0,metalwork?slate:ash,metal,.648,.976)
  if(!metalwork)put(x,y,.155,.031,height-.016,0,rail,iron)
  feature(()=>{
   if(height>2.042){
    const count=max(3,min(7,round(width/.597)))
    for(let j=0;j<count;j++){
     const u=x+(j+.5-count*.5)*(width-.21)/count
     put(u,top-.386,.139,width/count*.713,.24,0,rail,pane,.794,.873)
    }
   }
  })
 }
 function awning(x:number,y:number,width:number){
  const fabric=choose([garnish,cloth[0],cloth[1],cloth[2]])
  const size=min(1.158,width*.42)
  const shadeLength=size*.43,z=.162+size
  put(x,y+shadeLength*.5,.162+size*.5,width,Math.hypot(size,shadeLength),0,fabric,canvas,.86,1,0,-Math.atan2(size,shadeLength))
  put(x,y-.077,z,width,.167,0,fabric,canvas,.66,.832)
  run(x,y-.155,z+.003,width,.018,.021,fabric)
  for(const s of side)run(x+s*(width*.5-.043),y,z,.025,.037,size+.088,black,iron)
  shade(x,y+shadeLength,.105,width,.516,mainColour,.383)
 }


 const gap=inner/count
 const windowWidth=low(.519,modern?1.687:1.365,gap*(modern?.507+style*.113:.413+style*.061))
 const narrow=gap<1.967
 const threshold=low(1.71,2.597,min(levels-.44,cap-.42))
 const garageWidth=min(3.616,max(2.237,inner*.39))
 const garageRight=rng()>.486
 const centerEntrance=formal?floor(count/2):Math.min(count-1,Math.floor(count*(.146+jack*.681)))
 const bays=Array.from({length:count},(_,i)=>(i+.5-count*.5)*gap)
 const principal=(i:number)=>i===centerEntrance||(modern&&count>=4&&i%3===(style>.5?0:1))
 const broad=slimProfile&&count>5&&!opening&&!shed
 if(broad){
  // Mark the lift and stairwell as a single vertical unit. Narrow shadow
  // reveals break up elongated fronts without imposing a new footprint.
  const x=bays[centerEntrance]
  run(x,(h+levels)*.5,.242,gap*.843,h-levels-.19,.212,trimTone,cladding)
  for(const s of side)run(x+s*gap*.429,(h+levels)*.5,.269,.098,h-levels-.184,.184,secondary,stone)
  put(x,levels-.217,.259,gap*.714,.131,0,slate,metal)
 }
 if(!shed&&rooms>1&&!narrow){
   const places=Math.min(3,Math.max(1,Math.floor(w/11)))
   for(let j=0;j<places;j++){
    const i=Math.floor((j+1)*(count-1)/(places+1))
    const x=(bays[i]+gap*.5)
    const v=(rooms>2?2:1)*levels+.472
    if(i===count-1||broad&&(i===centerEntrance||i===centerEntrance-1)||x+.467>half||gap-windowWidth<1.047)continue
    if(habit()>.173)cooler(x,v)
   }
 }
 function highWindows(level:number){
  const general=level*levels
  const top=min(general+levels*.788,cap-.314)
  const sill=min(.927,levels*.293)
  const place=level===1&&formal
  for(let i=0;i<count;i++){
   const lift=broad&&i===centerEntrance
   const walk=!narrow&&!lift&&((principal(i)&&(place||modern||rhythm>.261))||modern&&style>.681&&i%3===2)
   const bottom=general+(walk?.141:sill)
   if(top-bottom<.427)continue
   const x=bays[i]
   if(lift){
    const tall=levels-.686
    put(x,general+levels*.499,.263,gap*.613,tall,0,black,foyer,.363,.727,0,0,rng())
    put(x,general+.217,.311,gap*.722,.168,0,base,stone)
    for(const s of side)put(x+s*gap*.129,general+levels*.499,.278,.047,tall,0,rail,metal)
    continue
   }
   const hood=walk&&style>.19||!walk&&modern&&habit()<.183
   if(hood&&habit()<.687){
     const reach=walk?.687:.497
     filterLight(x,top+.077,min(windowWidth+.486,gap-.166),reach,shadeTone)
   }
   if(rooms>2&&level>1||rooms*count>11){
    const y=(bottom+top)*.5
    const wide=windowWidth*(walk?1.056:.998)
    put(x,y,.111,wide+.196,top-bottom+.197,0,accent,stone)
    put(x,y,.129,wide,top-bottom,0,windowFrame,pane,.498,.784,0,0,rng())
    const mask=rng()
    if(mask<.899){
      const frac=mask<.096?.961:mask<.38?.414:mask<.675?.121:0
      if(frac>0){
        put(x,top-(top-bottom)*frac*.5,.151,wide-.069,(top-bottom)*frac,0,slats,shutter)
        put(x,top-(top-bottom)*frac,.157,wide-.058,.037,0,trimTone,metal)
      }
    }
    const span=walk?min(wide+.637,gap-.19):wide+.181
    if(walk){
      ledge(x,bottom,span,accent,true)
      shadePatch(x,bottom-.06,span,.296)
    }else{
      put(x,bottom-.041,.161,span,.072,0,accent,stone)
      put(x,bottom-.021,.19,span,.221,0,secondary,stone,.716,1,0,-PI*.5)
    }
    put(x,top+.031,.176,wide+.123,.181,0,secondary,stone,.761,.943,0,-PI*.5)
   }else windowAt(x,bottom,windowWidth,top-bottom,walk,false)
  }
 }

 // Reserve the entire street door before choosing a ground-floor rhythm.
 // Cutting only its rectangle afterwards left a second leaf, a partial
 // garage shutter or half a window on either side of the real entrance.
 const jamb=f.threshold
 const service=!jamb&&!opening&&coat?returnGate(f.shellId,f.edgeId):undefined
 if(jamb&&rosarioBank(f)){
  // Six ground bays face the church. Leave the surveyed central opening
  // to openStore, including the returns and the folded door. Keep the
  // bracket and downpipe anchored to a pier, never across the entrance.
  const head=2.478, foot=.346, fascia=.573
  const middle=.5*(head+foot), tall=head-foot
  groundBays(inner,jamb,0,bay,false,(x,pitch,index)=>{
   const span=pitch-.336, frame=span-.302
   run(x,head*.5,.135,span,head,.089,base,plinth)
   put(x,middle,.141,frame+.102,tall+.071,0,0xcccac1,metal)
   put(x,middle,.154,frame,tall,0,black,officeGlass,.81,.967,0,0,salt+x*.37)
   put(x,middle,.176,.043,tall,0,0xa9a9a4,metal)
   run(x,foot-.047,.182,frame+.148,.072,.113,0x737576,stone)
   for(const s of [-1,1])put(x+s*(frame*.5+.064),middle,.163,.026,tall,.061,0x67696a,metal)
   if(Math.abs(index)===2)label(x,head+fascia*.5,.262,1.457,.443,'BBVA','vigara')
   if(index!==2)return
   const u=x-.5*pitch
   const mount=0x303334,lead=0x525555
   post(u-.079,1.226,.202,.064,2.452,.061,lead,metal)
   run(u-.079,.113,.231,.131,.137,.099,0x503f2f,metal)
   run(u,3.951,.152,.118,.334,.125,mount,iron)
   run(u,4.089,1.064,.051,.056,.982,mount,iron)
   put(u,3.907,.487,.036,.802,.041,mount,iron,.87,1,0,1.14)
   post(u,4.166,.958,.097,.192,.094,mount,iron)
   run(u,4.286,1.04,.264,.098,.26,mount,metal)
   run(u,4.543,1.047,.286,.419,.277,0xffe6be,lamp)
   for(const s of side)post(u+s*.145,4.554,1.061,.024,.434,.034,mount,iron)
   run(u,4.784,1.139,.464,.067,.461,mount,metal)
   run(u,4.87,1.059,.297,.114,.297,mount,metal)
   post(u,4.985,.954,.053,.172,.051,mount,metal)
   if(!mobile){
    for(const y of [.53,1.884,2.27])run(u-.079,y,.219,.109,.04,.087,black,iron)
    for(const s of side)run(u+s*.143,3.331,.178,.208,.246,.13,lead,metal)
    for(const j of [0,1])put(u+j*.05-.052,3.536,.186,.018,.95,.021,black,iron)
   }
  })
  const span=w-.166
  run(0,head+fascia*.5,.245,span,fascia,.186,0x49608a,metal)
  run(0,head+.006,.254,span,.031,.167,0x222a37,metal)
  run(0,head+fascia,.254,span,.036,.167,0x647185,metal)
  for(let i=1;i<7;i++)put((i/7-.5)*span,head+fascia*.5,.251,.013,fascia-.034,0,0x2a3956,metal)
 }else if(jamb){
  const centre=thresholdOffset(f.shellId)
  const top=min(cap-.16,2.48,max(2.167,threshold))
  const mouldings=f.shellId===18199&&f.edgeId===0
  if(mouldings){
   for(const y of [1.681,top-.051,top+.011])run(0,y,.098,inner,.047,.021,white,stone)
   for(const sign of side)run(sign*(inner*.5-.169),levels*.5,.105,.254,levels-.157,.026,accent,plaster)
  }
  groundBays(inner,jamb,centre,opening?2.957:bay,false,(x,pitch,index)=>{
    const bottom=opening?.334:.842
    const size=min(pitch-.514,opening?2.84:max(1.193,windowWidth))
    const guard=!opening&&(!modern||rng()>.354)
    const panel=!opening&&coat?carriageAt(f.shellId,f.edgeId,index,pitch):undefined
    if(panel){
     // Keep the two draws for glazing and the blind. Upper floors share
     // the window stream with the inside even where a gate replaces glass.
     rng();rng()
     carriage(x,min(pitch-.319,3.669),top,panel)
    }else{
     if(mouldings){
      put(x,top+.389,.089,pitch-.061,1.006,0,accent,voussoirs,.822,1,0,0,2)
      for(const sign of side)run(x+sign*(size*.5+.132),.5*(bottom+top),.092,.194,top-bottom+.028,.029,accent,plaster)
     }
     windowAt(x,bottom,size,top-bottom,false,guard||!!coat?.iron&&!opening)
    }
  })
  if(cap>2.65){
   const head=coat&&f.shellId!==undefined&&!opening&&inner>=2*jamb+.472&&min(cap,levels)>2.691?
    doorHead(town,f.shellId,f.floors):undefined
   if(head)lintel(centre,2.327,2*jamb,head,coat?.trim??base,true)
   else{
    const width=min(inner-.093,2*jamb+.591)
    run(centre,2.431,.316,width,.105,.242,modern?trimTone:accent,modern?metal:stone)
    put(centre,2.356,.186,width-.09,.038,0,base,stone,.567,.88)
   }
  }
  if(opening&&w>3.354&&cap>2.946){
   const width=min(inner-.057,8.774)
   run(0,2.71,.246,width,.284,.161,garnish,metal)
   feature(()=>awning(0,2.55,width))
  }
 }else if(service&&inner>2.26){
  const span=min(inner-.374,3.626)
  carriage(0,span,min(threshold,2.398),service)
  if(inner>7.87)entrance(-inner*.333,1.12,2.347,false)
 }else if(f.shellId===10113&&f.edgeId===1){
  // Four shallow brick heads and grilles on the return at M11.
  for(let i=0;i<4;i++)windowAt((i-1.5)*inner*.25,.811,1.346,1.492,false,true)
 }else if(opening){
  const n=low(1,7,round(inner/2.69))
  const span=inner/n
  const glassTop=min(threshold-.197,2.426)
  for(let i=0;i<n;i++){
   const x=span*(i+.5-n*.5)
   if(i===floor((n-1)*.5))entrance(x,min(1.813,span-.331),glassTop,false)
   else windowAt(x,.256,span-.243,glassTop-.256,false,false)
  }
  if(w>3.354&&glassTop>1.77){
   const size=min(inner-.057,8.774)
   const y=glassTop+.183
   run(0,y+.142,.246,size,.284,.161,garnish,metal)
   if(rng()>.347)feature(()=>awning(0,y-.178,size))
   else feature(()=>{
    run(0,y+.265,.303,size,.036,.201,accent)
    run(0,y+.008,.291,size,.019,.184,accent)
   })
  }
 }else if(!broad&&!formal&&w>=5.654&&rng()>(town?.462:.531)){
  const s=garageRight?1:-1
  garage(s*(inner-garageWidth-.294)*.5,garageWidth,threshold)
  const available=inner-garageWidth-.621
  const n=max(1,min(4,round(available/2.494)))
  const gap=available/n
  for(let i=0;i<n;i++){
   const x=s*(-inner*.5+(i+.5)*gap)
   if(i===n-1)entrance(x,min(1.24,gap-.331),threshold,false)
   else windowAt(x,.836,min(1.377,gap-.473),threshold-.836,false,true)
  }
 }else{
  const header=min(1.574,gap-.461)
  for(let i=0;i<count;i++){
   const x=bays[i]
   if(i===centerEntrance){
     entrance(x,header,threshold,!modern&&levels>2.872&&(formal||rng()>.583))
   }else if(broad&&(i===0||count>=8&&i===count-1)){
     garage(x,min(gap-.49,3.682),threshold)
   }else windowAt(x,.842,windowWidth,threshold-.842,false,!modern||rng()>.354)
  }
 }
 if(!shed){
  for(let i=1;i<rooms;i++)highWindows(i)
  // Narrow upper vents correspond to the grain loft above a single
  // floor house. Their axes follow the larger openings below.
  if(!modern&&!opening&&rooms===1&&cap-threshold>1.031){
   for(const x of bays){
    const v=(threshold+cap)*.5
    put(x,v,.123,.548,.316,0,accent,stone)
    put(x,v,.141,.428,.216,0,black,shutter,.396,.61)
    run(x,v-.155,.206,.581,.042,.173,accent)
   }
  }
 }

 if(w>2.914){
  const x=(half-.103)*(rng()>.5?1:-1)
  const y=cap*.5
  feature(()=>{
   put(x-.053,y,.134,.07,cap-.268,0,0x6a6560,0,.46,.74)
   post(x,y,.221,.067,cap-.185,.081,modern?slate:0x897865,metal)
   for(let i=.846;i<cap-.21;i+=2.402)run(x,i,.242,.085,.043,.124,black,metal)
   run(x,.317,.233,.084,.631,.104,0x504e49,metal)
  })
  if(!mobile&&!shed)optional(()=>{
   const x2=-x+(x<0?-.279:.279)
   run(x2,.492,.178,.261,.306,.122,0xb6b1a3,metal)
   put(x2,.536,.183,.131,.051,0,black,ribbed)
   run(x2,.298,.159,.044,.512,.096,slate,metal)
   // A narrow return at the eaves and oxidized sockets join the vertical
   // rainpipe. Flat applied details share the existing trim draw call.
   put(x,cap-.098,.242,.112,.166,0,modern?0x656969:0x695747,metal,.49,.96)
   put(x,cap-.028,.243,.142,.037,0,modern?slate:0x9a8b7b,metal)
   for(let i=1.96;i<cap-.4;i+=2.402){
    put(x,i,.232,.081,.081,0,modern?slate:0x706152,metal,.538,.951)
    put(x,i+.036,.237,.097,.016,0,0x535550,metal)
   }
   put(x,.206,.296,.057,.032,0,black,iron,.45,.57)
  })
 }
 if(w>4.5&&!shed&&h>3.049){
  optional(()=>{
   const y=min(3.196,h-.296)
   const n=mobile?5:8
   const droop=.054+.115*salt
   for(let j=0;j<n;j++){
    const s=j/n,t=(j+1)/n
    const a=sin(s*PI)*droop,b=sin(t*PI)*droop
    put((s+t-1)*half,y-.5*(a+b),.226,Math.hypot(w/n,b-a)+.006,.021,.022,0x4c4943,iron,.894,.791,Math.atan2(a-b,w/n))
    if(!mobile&&salt>.42)put((s+t-1)*half,y-.062-.64*(a+b),.23,Math.hypot(w/n,1.28*(b-a))+.006,.013,0,0x322f2d,iron,.78,.853,Math.atan2(1.28*(a-b),w/n))
   }
   const cableX=(rng()-.5)*(w-.72)
   run(cableX,y-sin((cableX/w+.5)*PI)*droop,.261,.223,.181,.113,0x696b65,metal)
   if(!mobile)for(const s of [-1,1])put(s*(half-.185),y-.067,.234,.046,.183,0,0x686b66,metal)
  })
 }

 }
 // Huerta de los Frailes at San Antonio. The two faces share their
 // jamb at [3595.17,-604.29]. Only the end bays of 9031 face the corner.
 const friary=f.edgeId===5 && f.shellId===9031
 const salmon=f.edgeId===5 && f.shellId===9030
 if(friary){
  const span=12.59,centre=(w-span)*.5-.006
  put(centre,(h+levels)*.5,.056,span,h-levels,.012,0xecc78d,plaster,.806,1)
  put(centre,levels*.5,.059,span,levels,.016,0xb35439,brick,.712,1)
  put(centre,.24,.085,span,.48,.022,0x96442f,brick,.673,1)
  // The striped blind rolls out beneath the balcony, over the end window.
  const x=w*.5-3.33,width=2.46,reach=1.104,fall=.46,lip=2.572
  const head=.149,front=head+reach,n=13
  for(let i=0;i<n;i++){
   const u=x+width*((i+.5)/n-.5),color=i%2?0xfff8e9:0xefbd33
   put(u,lip+fall*.5,head+reach*.5,width/n,Math.hypot(reach,fall),0,color,canvas,.92,1,0,-Math.atan2(reach,fall),.31)
   put(u,lip-.077,front,width/n,.154,0,color,canvas,.74,.96,0,0,.31)
  }
  run(x,lip+fall,head+.034,width+.078,.095,.135,white,metal)
  run(x,lip,front+.009,width+.042,.029,.028,white,metal)
  for(const s of [-1,1])run(x+s*(width*.5-.043),lip-.025,front,.029,.035,reach+.075,white,metal)
 }
 if(salmon){
  for(const s of [-1,1])run(s*(w*.5-.093),h*.5,.126,.165,h-.05,.091,white,stone)
 }
 const total=(set:Part[])=>set.reduce((n,p)=>n+(p.d?12:2),0)
 const result=mass.slice()
 let available=(mobile&&!f.place?896:1488)-total(mass)
 for(const set of [...fittings,...extras]){
  const cost=total(set)
  if(cost>available)continue
  available-=cost
  result.push(...set)
 }
 if(salmon)for(const p of result){
  if(p.code===plaster||p.code===shadow||p.code===29)p.colour=0xe6a28b
  if(p.code===stone&&!p.roof)p.colour=0xfffaf0
 }
 return result
}

function openStore(f:Front, parts:Part[]){
 const room=roomFor(f)
 if(!room&&!f.threshold)return parts
 const x=room?.[0]??thresholdOffset(f.shellId), half=f.threshold??1, lo=x-half, hi=x+half, top=f.threshold?2.29:2.36
 const out:Part[]=[]
 const bar=(x:number,y:number,z:number,w:number,h:number,d:number,colour:number,code:number)=>
  out.push({x,y,z,w,h,d,colour,code,bottom:.76,top:1,rz:0,rx:0,seed:.36})
 for(const p of parts){
  const a=p.x-p.w*.5,b=p.x+p.w*.5,y=p.y-p.h*.5,t=p.y+p.h*.5
  if(p.label&&room&&a<hi+.065&&b>lo-.065&&y<top+.06){
   // Preserve the complete wordmark, its original aspect and its kickplate.
   // Some originals are printed directly on the glass leaf we just opened.
   const logo=p.label.logo
   if(f.shellId===15695&&logo){
    out.push({...p,x:0,y:3.376,z:.244,w:p.w*.616,h:p.h*.616})
   }else if(f.shellId===9088){
    const level=logo?2.846:2.564
    bar(x,level,.357,1.966,.29,.097,0x535e43,metal)
    out.push({...p,x,y:level,z:.369,w:p.w*.824,h:p.h*.824})
   }else if(f.shellId===11681){
    bar(x,2.626,.309,1.489,.395,.103,0x183359,metal)
    out.push({...p,x,y:2.626,z:.318})
   }else if(logo){
    out.push({...p,x,y:top+.185,z:max(p.z,.355)})
   }else{
    const s=p.x<x?-1:1
    const u=x+s*(half+.167+p.w*.5)
    bar(u,p.y,.419,p.w+.065,p.h+.059,.061,p.label.style==='tile'?white:slate,metal)
    out.push({...p,x:u,z:.428})
   }
   continue
  }
  if(a>=hi||b<=lo||y>=top||p.roof){out.push(p);continue}
  if(p.rx||p.ry||p.rz||p.label)continue
  const glazing=p.code===pane||p.code===foyer||p.code===officeGlass||p.code===30||p.code===shutter||p.code===gate
  const clear=glazing?.071:0
  const minimum=glazing?.365:.01
  if(a<lo-clear-minimum)out.push({...p,w:lo-clear-a,x:(lo-clear+a)*.5})
  if(b>hi+clear+minimum)out.push({...p,w:b-hi-clear,x:(hi+clear+b)*.5})
  if(t>top+(glazing?.185:.01))out.push({...p,w:min(hi,b)-max(lo,a),x:(min(hi,b)+max(lo,a))*.5,h:t-top,y:(t+top)*.5})
 }
 // Return the same stone or painted surround into a playable doorway.
 // The black-and-brass frame stays on fitted shops and named landmarks.
 const coat=f.threshold&&f.kind===0?coatFor(f):undefined
 const casing=rosarioBank(f)?coat?.base:coat?.trim??coat?.base
 const jamb=!coat?metal:coat.skirt==='wash'?plaster:coat.skirt==='brick'?brick:coat.stone?rubble:stone
 const dressed=coat&&f.shellId!==undefined&&!rosarioBank(f)&&doorHead(f.town,f.shellId,f.floors)
 for(const s of [-1,1]){
  bar(x+s*half,top*.5,.34,.104,top,.51,casing??0x293139,jamb)
  bar(x+s*(half-.024),top*.5,coat?.iron ? .361 : .345,coat?.iron ? .023 : .015,top,.018,coat?coat.iron??rail:0xbf995f,metal)
  if(dressed){
   // Stop the raised plinth flush with the inner face of the stone jamb.
   bar(x+s*(half+.024),.171,.357,.144,.342,0,coat.base,skirts[coat.skirt])
   bar(x+s*(half+.024),.345,.369,.151,.034,0,casing??slate,stone)
  }
 }
 bar(x,top,.34,half*2+.104,.094,.51,casing??black,jamb)
 bar(x,top-.058,.19,half*2-.09,.019,.057,0xffecd4,lamp)
 bar(x,.014,.28,half*2-.09,.028,.44,0x998e80,stone)
 if(f.threshold){
   const side=f.seed%2===0?1:-1
   const woodTone=f.shellId===6481?0x1e2224:f.shellId===6508?0x244a59:coat?.gate??[0x674733,0x40554b,0x593426,0x4b5360][f.seed%4]
   const panel=(u:number,y:number,d:number,w:number,h:number,thick:number,cl:number,material:number)=>{
    bar(x+side*(half-.105-u),y,-d+thick*.5,w,h,thick,cl,material)
    out[out.length-1].ry=PI*.5
   }
   if(rosarioBank(f)){
    panel(0,top*.5,.637,1.25,top-.06,.063,0xa9a9a4,metal)
    panel(.037,top*.5,.637,1.108,top-.214,.028,0x66767d,officeGlass)
   }else if(f.kind===1){
    panel(0,top*.5,.637,1.25,top-.06,.063,0x48515b,metal)
    panel(.037,1.616,.637,1.087,.838,.028,0x7d939f,foyer)
   }else{
    panel(0,top*.5,.637,1.25,top-.06,.063,woodTone,wood)
    for(const y of [.51,1.615])panel(.037,y,.637,1.014,.772,.028,woodTone,wood)
   }
   panel(.096,1.052,1.127,.162,.042,.081,0xd7b276,metal)
 }
 return out
}

export function facades(edges:Front[],mobile:boolean,weather:Weather=clearWeather,skyline?:Skyline,masks?:Masking,keep?:Keep):T.Group{
 const draw=collection(weather,mobile,skyline,masks,keep)
 for(const front of edges){
  if(!Number.isFinite(front.x+front.z+front.w+front.h+front.yaw+front.floors+front.seed)||front.w<.26||front.h<.39)continue
  draw.insert(front,openStore(front,masonry(front,mobile)))
 }
 const root=draw.render()
 root.userData.fronts=edges.length
 return root
}
