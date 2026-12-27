import {roadDirt,windscreen} from './owner';
import {streetLight,streetReflection} from '../street-reflection';
import * as T from 'three';
import { paint, calipers, glowColors, glowIndex, layers, maxLayers, rimColors, vinylColor, widths, type Tuning } from './catalog';
import {trafficPaint, type trafficWrap} from './trafico';
import { wear } from '../abrasion';

const optics = `
varying vec4 vTrimPanel;
uniform vec2 weatherYard;
#ifdef TRAFFIC_WRAP
 uniform sampler2D trafficAtlas;
 uniform float wrapMirror;
#endif
uniform vec3 colour,finish,lightTone,padTone,contrast;
uniform vec4 specPanel;
uniform vec4 wraps[${maxLayers}];
uniform vec2 cuts[${maxLayers}];
uniform vec3 alloy,underLight;
uniform vec3 drive;
#ifdef CUSTOMER_PROBE
 uniform samplerCube streetReflection;
 #ifndef CUSTOMER_BAY
  varying vec3 vCarSite;
  ${streetLight}
 #endif
#endif
`;
const panel = `
 #include <normal_fragment_begin>
 vec3 vCarRay=normalize(vViewPosition);
 float face=floor(vTrimPanel.w+.5);
 bool body=face==1.||face==3.||face==10.||face==11.;
 float clearDepth=0.;
 if(body){
  float incidence=clamp(dot(normal,vCarRay),0.,1.);
  // Pigment deepens on the grazing edge of curved wings. Diffuse paint,
  // metallic base and clear varnish react to the same changing light.
  float groundTint=mix(.33,1.,smoothstep(.074,.686,vTrimPanel.y));
  float bloom=1.-incidence;
  diffuseColor.rgb=colour*groundTint*(.91-.39*bloom*bloom);
  roughnessFactor=.318;
  metalnessFactor=.446;
  #ifdef CUSTOMER_FINE
   // Body-local flakes only on resolved paint. Fade them out before a
   // pixel covers multiple flakes, leaving a continuous clearcoat above.
   float resolved=1.-smoothstep(.0012,.0045,length(fwidth(vTrimPanel.xyz)));
   if(resolved>.0){
    vec3 grain=fract(floor(vTrimPanel.xyz*361.)*.1031);
    grain+=dot(grain,grain.yzx+33.33);
    float flake=(fract((grain.x+grain.y)*grain.z)-.5)*resolved;
    diffuseColor.rgb*=1.+.117*flake;
    roughnessFactor-=.136*flake;
   }
  #endif
  clearDepth=.96;
 }
 else if(face==2.){diffuseColor.rgb=finish;roughnessFactor=.201;metalnessFactor=.529;clearDepth=.611;}
 else if(face==4.){
  diffuseColor.rgb=lightTone;
  float cellPhase=(abs(vTrimPanel.x)+vTrimPanel.y*.42)*51.;
  float diffuser=smoothstep(.327,.489,abs(fract(cellPhase)-.5))*(1.-smoothstep(.22,.67,fwidth(cellPhase)));
  totalEmissiveRadiance+=lightTone*(.321+drive.x*2.85)*(1.-.33*diffuser);
  roughnessFactor=.143;
 }
 else if(face==5.){
  diffuseColor.rgb=vec3(.538,.019,.022);
  totalEmissiveRadiance+=vec3(.971,.007,.003)*(.101+drive.x*.565+drive.y*2.96);
  roughnessFactor=.232;
 }
 else if(face==6.){diffuseColor.rgb=padTone;roughnessFactor=.327;metalnessFactor=.32;}
 else if(face==8.){diffuseColor.rgb=vec3(.423,.456,.497);roughnessFactor=.221;metalnessFactor=.74;clearDepth=.986;}
 else if(face==13.){diffuseColor.rgb=vec3(.039,.042,.054);roughnessFactor=.107;metalnessFactor=.83;clearDepth=1.;}
 else if(face==9.){diffuseColor.rgb=vec3(.141,.241,.287);totalEmissiveRadiance+=vec3(.344,.689,.844)*.62;}
 else if(face==12.){diffuseColor.rgb=vec3(.044,.075,.097);roughnessFactor=.096;metalnessFactor=.377;clearDepth=.949;}
 else if(face==14.){
  // Local tyre coordinates rotate with the rim. Groove pitch is in metres,
  // filtered before it falls below one pixel in distant views.
  vec3 p=vTrimPanel.xyz;
  float r=length(p.yz);
  float aa=clamp(fwidth(r),.001,.018);
  float a=atan(p.y,p.z);
  float channel=abs(abs(abs(p.x)-.048)-.026);
  float marks=abs(fract(a*9.5493+abs(p.x)*4.5)-.5);
  float notch=(1.-smoothstep(.086,.181+aa*13.,marks))*smoothstep(.053,.102,abs(p.x));
  float cuts=max(notch,1.-smoothstep(.002,.003+aa,channel))*smoothstep(.302,.327,r);
  float border=abs(abs(r-.282)-.014);
  float rib=1.-smoothstep(.0008,.0011+aa,border);
  float knurl=smoothstep(.72,.914,sin(a*182.))*smoothstep(.294,.309,r)*(1.-smoothstep(.31,.318,r));
  float ink=.014+.009*knurl+.015*rib-.011*cuts;
  diffuseColor.rgb=ink*vec3(.853,.914,1.);
  roughnessFactor=.633+.315*cuts-.108*rib;
  metalnessFactor=.061;
 }
 else if(face==15.){
  vec2 p=vTrimPanel.yz;
  float r=length(p);
  float ring=abs(r-.146);
  float holes=length(vec2(ring,abs(fract(atan(p.y,p.x)*3.8197)-.5)*.038));
  float bore=1.-smoothstep(.002,.0045+fwidth(r)*.33,holes);
  float steel=(.182+.021*sin(677.1*r)*(1.-smoothstep(.002,.006,fwidth(r))))*(1.-.94*bore);
  diffuseColor.rgb=vec3(steel)*vec3(.941,.938,1.);
  roughnessFactor=.422+.457*bore;
  metalnessFactor=.633;
 }
 else if(face==16.){diffuseColor.rgb=vec3(.034,.04,.055);roughnessFactor=.293;metalnessFactor=.513;clearDepth=.376;}
 else if(face==17.){
  float aiming=smoothstep(.45,.99,dot(normal,vCarRay));
  diffuseColor.rgb=mix(vec3(.021,.055,.107),lightTone*.171,aiming);
  totalEmissiveRadiance+=lightTone*(.052+drive.x*(.371+aiming*1.336));
  roughnessFactor=.102;metalnessFactor=.622;clearDepth=.96;
 }
 else if(face==18.){
  vec2 t=vec2(abs(vTrimPanel.x)+.43*vTrimPanel.z,vTrimPanel.y)*vec2(53.,69.);
  vec2 q=vec2(t.x+t.y,t.x-t.y);
  vec2 cell=abs(fract(q)-.5);
  float gap=1.-smoothstep(.314,.44,max(cell.x,cell.y));
  float cover=mix(gap,.55,smoothstep(.37,.95,fwidth(q.x)));
  diffuseColor.rgb=vec3(.028,.033,.039)*(1.-.959*cover);
  roughnessFactor=.426+.479*cover;
  metalnessFactor=.433;
 }
 else if(face==19.){
  vec2 cells=vTrimPanel.xy*vec2(118.,142.);
  float prism=(1.-smoothstep(.27,.49,length(fract(cells)-.5)))*(1.-smoothstep(.21,.62,fwidth(cells.x)));
  diffuseColor.rgb=vec3(.101,.002,.003)*(1.+prism*.92);
  totalEmissiveRadiance+=vec3(.341,.004,.002)*(.036+drive.y*.53+.15*drive.x)*(1.+prism*.64);
  roughnessFactor=.151;metalnessFactor=.286;clearDepth=.695;
 }
 else if(face==20.){
  float t=vTrimPanel.x*132.;
  float prism=abs(fract(t)-.5)*(1.-smoothstep(.14,.55,fwidth(t)));
  diffuseColor.rgb=vec3(.341,.353,.349)*(1.-prism);
  totalEmissiveRadiance+=vec3(.984,.966,.902)*(3.1-prism)*drive.z;
  roughnessFactor=.153;metalnessFactor=.544;clearDepth=.947;
 }
 else if(face==23.){
  diffuseColor.rgb=alloy;
  roughnessFactor=.237;metalnessFactor=.698;clearDepth=.863;
 }
 else if(face==24.){
  diffuseColor.rgb=vec3(.012,.014,.017);
  totalEmissiveRadiance+=underLight*3.1;
 }
 vec3 loc=vTrimPanel.xyz;
 if(face==3.){
  if(specPanel.y==1.){diffuseColor.rgb=vec3(.032,.076,.098);metalnessFactor=.676;roughnessFactor=.129;}
  if(specPanel.y==2.)diffuseColor.rgb=vec3(.011,.013,.018);
  if(specPanel.y==3.)diffuseColor.rgb=contrast;
 }
 if(face==7.||(face==2.&&specPanel.z==4.)||(face==3.&&specPanel.y==4.)||(face==11.&&specPanel.w==4.)){
  float a=loc.x+loc.y*.421;
  float b=loc.z+loc.y;
  vec2 weave=vec2(a+b,a-b)*236.;
  float stripe=sin(weave.x)*sin(weave.y);
  float mask=1.-smoothstep(.962,3.98,fwidth(weave.x));
  diffuseColor.rgb=vec3(.029,.031,.034)*(1.+stripe*.526*mask);
  metalnessFactor=.378;roughnessFactor=.297;clearDepth=.78;
 }
 // Paint-space masks remain registered across the opening door, bonnet
 // and roof. Composite bottom to top without decals or z-fighting.
 if(body&&specPanel.x>.5&&loc.y>.301){
  for(int n=0;n<${maxLayers};n++){
   if(float(n)>=specPanel.x)break;
   float pattern=wraps[n].w;
   float z=loc.z;
   float shift=cuts[n].x,scaleVinyl=cuts[n].y;
   float u=(loc.x-shift)/scaleVinyl;
   float x=abs(u);
   float sideDist=.708-abs(loc.x);
   float d=100.,inkMask=1.;
   if(pattern==1.)d=min(x-.153,abs(x-.192)-.012);
   else if(pattern==2.)d=abs(x-.145)-.091;
   else if(pattern==3.)d=min(abs(u-.281)-.097,abs(u-.139)-.013);
   else if(pattern==4.){
    float chamfer=abs(u-.181*z);
    d=min(abs(chamfer-.152)-.046,abs(chamfer-.231)-.013);
    if(sideDist<-.005)d=min(d,abs((loc.y+.115*z-.477-shift*.45)/scaleVinyl)-.086);
   }
   else if(pattern==5.||pattern==9.){
    bool flank=pattern==9.;
    vec2 grid=flank?vec2(z,(loc.y-.51-shift*.39)/scaleVinyl):vec2(u,z);
    d=flank?max(sideDist,abs(grid.y)-.132):abs(grid.x)-.27;
    grid*=flank?11.36:7.407;
    vec2 aa=clamp(fwidth(grid),.0001,1.);
    vec2 squares=clamp((abs(fract(grid*.5)-.5)-.25)*4./aa,-1.,1.);
    inkMask=.5+.5*squares.x*squares.y*(1.-smoothstep(.42,.98,max(aa.x,aa.y)));
   }
   else if(pattern==6.){
    float v=z+.61*x-1.315;
    d=max(x-.647,min(abs(v)-.076,abs(v+.149)-.018));
   }
   else if(pattern==7.){
    float h=(loc.y-.44+.051*z-shift*.34)/scaleVinyl;
    d=max(sideDist,min(abs(h)-.066,abs(h-.107)-.014));
   }
   else if(pattern==8.){
    float cut=(z+.72*loc.y-.125-1.92*shift)/scaleVinyl;
    d=max(sideDist,min(abs(cut)-.103,min(abs(cut-.182)-.032,abs(cut+.215)-.063)));
   }
   else {
    vec2 badge=vec2(z-.037-1.91*shift,loc.y-.612)/scaleVinyl;
    float r=length(badge);
    float slash=abs(abs(badge.x-.438*badge.y)-.041)-.019;
    d=max(sideDist,min(abs(r-.211)-.009,max(r-.184,-slash)));
   }
   float k=(1.-smoothstep(-.0014,.002+fwidth(d),d))*inkMask;
   diffuseColor.rgb=mix(diffuseColor.rgb,wraps[n].rgb,k);
   metalnessFactor=mix(metalnessFactor,.15,k);
   roughnessFactor=mix(roughnessFactor,.369,k);
  }
 }
 `;
const polish = `
 #include <lights_physical_fragment>
 #if defined(USE_CLEARCOAT)
 material.clearcoat=clearDepth;
 material.clearcoatRoughness=.096+geometryRoughness;
 #endif
`;
const reflection = `
 vec3 rayCar=inverseTransformDirection(reflect(-vCarRay,normal),viewMatrix);
 float rimCar=1.-clamp(dot(normal,vCarRay),0.,1.);
 float fresnelCar=.047+.953*pow(rimCar,4.81);
 float skyCar=1.;
 vec3 imageCar=vec3(.14,.211,.31)*smoothstep(-.032,.22,rayCar.y);
 #ifdef CUSTOMER_PROBE
 #ifdef CUSTOMER_BAY
 // The workshop is a one-off cubemap capture. Extend its narrow fluorescent
 // fixtures with diffused overhead soft boxes and slim side strip lights.
 imageCar=textureCube(streetReflection,rayCar).rgb*1.656;
 vec3 direction = abs(rayCar);
 float edgeCar=clamp(fwidth(direction.y),.004,.146);
 float box=1.-smoothstep(.159,.216+edgeCar,abs(rayCar.y-.701));
 float rail=1.-smoothstep(.019,.048+edgeCar,abs(rayCar.y-.217));
 float ceiling=1.-smoothstep(.004,.031+edgeCar,abs(direction.x-.593*rayCar.y));
 imageCar+=vec3(.462,.628,.855)*box+vec3(1.861,1.779,1.603)*rail+vec3(1.921,2.047,2.177)*ceiling;
 #else
 // The lane capture is stored in sRGB at 1/3.14 exposure. Match the sky
 // light instead of fading the reflections when headlights switch on.
 #if NUM_HEMI_LIGHTS > 0
 skyCar=clamp(dot(hemisphereLights[0].skyColor,vec3(.314,.866,.167)),.158,1.085);
 #endif
 imageCar=textureCube(streetReflection,rayCar,roughnessFactor*1.51).rgb*3.14;
 imageCar=streetLight(imageCar,vCarSite,rayCar,1.-clamp(skyCar,0.,1.));
 #endif
 #endif
 float silkCar=1.-smoothstep(.003,.051+fwidth(rayCar.y),abs(rayCar.y-.198));
 float horizon=1.-smoothstep(.021,.11,abs(rayCar.y+.077));
 totalEmissiveRadiance+=(imageCar*(.036+.251*fresnelCar)+silkCar*vec3(.024,.043,.062)+horizon*vec3(.031,.035,.039))*clearDepth*skyCar;
`;
const glassFragment =
  `
 #include <normal_fragment_begin>
 vec3 vCarRay=normalize(vViewPosition);
 float clearDepth=gl_FrontFacing?1.19:.108;
 roughnessFactor=.103;
 ` +
  reflection +
  `

 vec2 panelUV=vTrimPanel.xy;
 vec2 edgeDist=min(panelUV,1.-panelUV);
 float seam=min(edgeDist.x*2.,edgeDist.y);
 float gasket=1.-smoothstep(.022,.034+min(.045,fwidth(seam)),seam);
 float alphaCar=diffuseColor.a;
 if(vTrimPanel.w>21.5){
  float band=smoothstep(.761,.975,panelUV.y);
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.008,.047,.061),band*.858);
  alphaCar=mix(alphaCar*.798,.762,band);
 }else if(vTrimPanel.w>20.5){
  float t=panelUV.y*12.;
  float aa=fwidth(t);
  float wire=(1.-smoothstep(.008,.021+.43*aa,abs(fract(t)-.5)))*(1.-smoothstep(.143,.476,aa));
  diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.204,.091,.044),wire*.597);
  alphaCar=mix(alphaCar,.836,wire*.759);
 }
 diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.009,.011,.014),gasket);
 diffuseColor.a=mix(gl_FrontFacing?min(.959,alphaCar+fresnelCar*.659):min(.213,alphaCar*.354),.953,gasket);
 metalnessFactor=.184;
`;
const glassPaint = [0x1e3540, 0x1a232a, 0x214664, 0x6b4432, 0x0b121a];
const windowDepth = [0.401, 0.579, 0.493, 0.509, 0.791];
const trimPaint = [0x848887, 0x191b21, 0xd4dae1, 0xc3894b, 0x35373a];
const lamps = [0xffe6be, 0xf3ffff, 0xffac37, 0x88d2ff, 0xdff4fd];

export function finish(probe?: T.CubeTexture, mobile = false, wrap?: ReturnType<typeof trafficWrap>) {
  const surface = mobile
    ? new T.MeshStandardMaterial({ roughness: 0.72, side: T.DoubleSide, vertexColors: true })
    : new T.MeshPhysicalMaterial({ roughness: 0.72, side: T.DoubleSide, vertexColors: true, clearcoat: 1 });
  const glass = new T.MeshStandardMaterial({
    transparent: true,
    side: T.DoubleSide,
    depthWrite: false,
    roughness: 0.172,
  });
  glass.forceSinglePass = true;
  const colour = new T.Color(),
    film = new T.Color(),
    under = new T.Color(),
    alloy = new T.Color(),
    wraps = Array.from({ length: maxLayers }, () => new T.Vector4()),
    cuts = Array.from({ length: maxLayers }, () => new T.Vector2()),
    pad = new T.Color(),
    lamp = new T.Color(),
    contrast = new T.Color();
  const drive = new T.Vector3(),
    spec = new T.Vector4();
  const damage = { value: 0 };
  const zones={ends:new T.Vector4(0,0,0,0),doors:new T.Vector2(),code:0};
  const weatherYard = new T.Vector2();
  for (const mat of [surface, glass]) {
    const pane = mat === glass;
    mat.customProgramCacheKey = () =>
      'vega-paint-12-' + Number(!!wrap) + '-' + Number(pane) + '-' + Number(mobile) + '-' + Number(!!probe) + '-' + Number(!!probe?.isRenderTargetTexture);
    mat.onBeforeCompile = (s) => {
      if(wrap&&!pane){
        s.defines={...s.defines,TRAFFIC_WRAP:1};
        s.uniforms.trafficAtlas={value:wrap.texture};
        s.uniforms.wrapMirror=wrap.mirror;
      }
      if (!mobile && !pane) s.defines = { ...s.defines, CUSTOMER_FINE: 1 };
      if (probe) {
        s.defines = { ...s.defines, CUSTOMER_PROBE: 1 };
        if (probe.isRenderTargetTexture) s.defines.CUSTOMER_BAY = 1;
        else {
          Object.assign(s.uniforms,streetReflection(probe));
          s.vertexShader='varying vec3 vCarSite;\n'+s.vertexShader.replace('#include <project_vertex>',`
            #include <project_vertex>
            #ifdef USE_INSTANCING
              vCarSite=(modelMatrix*instanceMatrix*vec4(transformed,1.)).xyz;
            #else
              vCarSite=(modelMatrix*vec4(transformed,1.)).xyz;
            #endif
          `);
        }
        s.uniforms.streetReflection = { value: probe };
      }
      Object.assign(s.uniforms, {
        weatherYard: {value:weatherYard},
        colour: { value: colour },
        finish: { value: film },
        lightTone: { value: lamp },
        padTone: { value: pad },
        specPanel: { value: spec },
        alloy: { value: alloy },
        wraps: { value: wraps },
        cuts: { value: cuts },
        underLight: { value: under },
        contrast: { value: contrast },
        drive: { value: drive },
      });
      s.vertexShader =
        'attribute float detail;varying vec4 vTrimPanel;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vTrimPanel=vec4(' + (pane ? 'uv,position.y' : 'position') + ',detail);',
        );
      s.fragmentShader =
        optics +
        s.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          pane ? glassFragment + windscreen : panel + trafficPaint + roadDirt + reflection + '\nif(face==13.)totalEmissiveRadiance+=imageCar*(.518*skyCar);',
        );
      if (!pane) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', polish);
    };
    wear(mat, damage, pane, 'car',zones);
  }
  function tune(t: Tuning) {
    colour.setHex(paint[t.paint]);
    pad.setHex(calipers[t.calipers]);
    lamp.setHex(lamps[t.lights]);
    film.setHex(trimPaint[t.trim]);
    glass.color.setHex(glassPaint[t.glass]);
    glass.opacity = windowDepth[t.glass];
    contrast.setHex(t.paint === 3 || t.paint === 4 ? 0x191c21 : 0xf2eee6);
    const decals = layers(t);
    spec.set(decals.length, t.roof, t.trim, t.bonnet);
    for (let i = 0; i < decals.length; i++) {
      const { color, pattern, width, offset } = decals[i];
      alloy.setHex(vinylColor(t, color));
      wraps[i].set(alloy.r, alloy.g, alloy.b, pattern);
      cuts[i].set((offset - 4) * 0.115, widths[width] / 100);
    }
    alloy.setHex(t.rim ? rimColors[t.rim] : [0xaeb4bb, 0xab8856, 0x343a44, 0xaeb4bb, 0x343a44][t.wheels]);
    under.setHex(glowColors[glowIndex(t)]);
  }
  return { surface, glass, tune, drive, damage, under, weatherYard, zones };
}
