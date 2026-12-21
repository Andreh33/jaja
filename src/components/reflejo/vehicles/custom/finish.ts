import * as T from 'three';
import { paint, calipers, neon, type Tuning } from './catalog';
import { wear } from '../abrasion';

const optics = `
varying vec4 vTrimPanel;
uniform vec3 colour,finish,lightTone,padTone,contrast;
uniform vec4 specPanel;
uniform vec2 drive;
#ifdef CUSTOMER_PROBE
 uniform samplerCube streetReflection;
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
  float groundTint=mix(.43,1.,smoothstep(.085,.619,vTrimPanel.y));
  float bloom=1.-incidence;
  diffuseColor.rgb=colour*groundTint*(.83-.32*bloom*bloom);
  roughnessFactor=.284;
  metalnessFactor=.486;
  clearDepth=.96;
 }
 else if(face==2.){diffuseColor.rgb=finish;roughnessFactor=.201;metalnessFactor=.529;clearDepth=.611;}
 else if(face==4.){
  diffuseColor.rgb=lightTone;
  totalEmissiveRadiance+=lightTone*(.29+drive.x*2.85);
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
  diffuseColor.rgb=lightTone*.168;
  totalEmissiveRadiance+=lightTone*(.062+drive.x*.594);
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
  diffuseColor.rgb=vec3(.071,.002,.003);
  totalEmissiveRadiance+=vec3(.341,.004,.002)*(.036+drive.y*.43+.15*drive.x);
  roughnessFactor=.151;metalnessFactor=.286;clearDepth=.695;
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
 if(body&&specPanel.x>.5){
  float x=abs(loc.x),z=loc.z;
  float pattern=specPanel.x;
  float d=100.;
  if(pattern==1.)d=min(x-.153,abs(x-.192)-.012);
  else if(pattern==2.)d=abs(x-.145)-.091;
  else if(pattern==3.)d=min(abs(loc.x-.281)-.097,abs(loc.x-.139)-.013);
  else {
   float chamfer=abs(loc.x-.181*z);
   d=min(abs(chamfer-.152)-.046,abs(chamfer-.231)-.013);
   if(x>.713)d=min(d,abs(loc.y+.115*z-.477)-.086);
  }
  float k=1.-smoothstep(-.0014,.002+fwidth(d),d);
  if(loc.y>.301)diffuseColor.rgb=mix(diffuseColor.rgb,contrast,k);
 }
 `;
const polish = `
 #include <lights_physical_fragment>
 #if defined(USE_CLEARCOAT)
 material.clearcoat=clearDepth;
 material.clearcoatRoughness=.078+geometryRoughness;
 #endif
`;
const reflection = `
 vec3 rayCar=inverseTransformDirection(reflect(-vCarRay,normal),viewMatrix);
 float rimCar=1.-clamp(dot(normal,vCarRay),0.,1.);
 float fresnelCar=.052+.948*pow(rimCar,4.81);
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
 imageCar=textureCube(streetReflection,rayCar).rgb*(2.14-drive.x*.88);
 #endif
 #endif
 float silkCar=1.-smoothstep(.003,.051+fwidth(rayCar.y),abs(rayCar.y-.198));
 float horizon=1.-smoothstep(.021,.11,abs(rayCar.y+.077));
 totalEmissiveRadiance+=(imageCar*(.042+.231*fresnelCar)+silkCar*vec3(.028,.049,.072)+horizon*vec3(.033,.035,.038))*clearDepth;
`;
const glassFragment =
  `
 #include <normal_fragment_begin>
 vec3 vCarRay=normalize(vViewPosition);
 float clearDepth=gl_FrontFacing?.985:.153;
 ` +
  reflection +
  `

 diffuseColor.a=gl_FrontFacing?min(.95,diffuseColor.a+fresnelCar*.633):min(.213,diffuseColor.a*.391);
 roughnessFactor=.124;
 metalnessFactor=.24;
`;
const glassPaint = [0x1e3540, 0x1a232a, 0x214664, 0x6b4432, 0x0b121a];
const windowDepth = [0.401, 0.579, 0.493, 0.509, 0.791];
const trimPaint = [0x848887, 0x191b21, 0xd4dae1, 0xc3894b, 0x35373a];
const lamps = [0xffe6be, 0xf3ffff, 0xffac37, 0x88d2ff, 0xdff4fd];

export function finish(probe?: T.CubeTexture, mobile = false) {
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
    pad = new T.Color(),
    lamp = new T.Color(),
    contrast = new T.Color();
  const drive = new T.Vector2(),
    spec = new T.Vector4();
  const damage = { value: 0 };
  for (const mat of [surface, glass]) {
    const pane = mat === glass;
    mat.customProgramCacheKey = () =>
      'vega-paint-8-' + Number(pane) + '-' + Number(!!probe) + '-' + Number(!!probe?.isRenderTargetTexture);
    mat.onBeforeCompile = (s) => {
      if (probe) {
        s.defines = { ...s.defines, CUSTOMER_PROBE: 1 };
        if (probe.isRenderTargetTexture) s.defines.CUSTOMER_BAY = 1;
        s.uniforms.streetReflection = { value: probe };
      }
      Object.assign(s.uniforms, {
        colour: { value: colour },
        finish: { value: film },
        lightTone: { value: lamp },
        padTone: { value: pad },
        specPanel: { value: spec },
        contrast: { value: contrast },
        drive: { value: drive },
      });
      s.vertexShader =
        'attribute float detail;varying vec4 vTrimPanel;\n' +
        s.vertexShader.replace(
          '#include <begin_vertex>',
          '#include <begin_vertex>\n vTrimPanel=vec4(position,detail);',
        );
      s.fragmentShader =
        optics +
        s.fragmentShader.replace(
          '#include <normal_fragment_begin>',
          pane ? glassFragment : panel + reflection + '\nif(face==13.)totalEmissiveRadiance+=imageCar*.632;',
        );
      if (!pane) s.fragmentShader = s.fragmentShader.replace('#include <lights_physical_fragment>', polish);
    };
    wear(mat, damage, pane, 'car');
  }
  function tune(t: Tuning) {
    colour.setHex(paint[t.paint]);
    pad.setHex(calipers[t.calipers]);
    lamp.setHex(lamps[t.lights]);
    film.setHex(trimPaint[t.trim]);
    glass.color.setHex(glassPaint[t.glass]);
    glass.opacity = windowDepth[t.glass];
    contrast.setHex(t.paint === 3 || t.paint === 4 ? 0x191c21 : 0xf2eee6);
    spec.set(t.stripe, t.roof, t.trim, t.bonnet);
    under.setHex(neon[t.neon]);
  }
  return { surface, glass, tune, drive, damage, under };
}
