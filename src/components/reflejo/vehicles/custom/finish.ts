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
 if(body){diffuseColor.rgb=colour;roughnessFactor=.264;metalnessFactor=.397;clearDepth=1.;}
 else if(face==2.){diffuseColor.rgb=finish;roughnessFactor=.201;metalnessFactor=.529;clearDepth=.611;}
 else if(face==4.){
  diffuseColor.rgb=lightTone;
  totalEmissiveRadiance+=lightTone*(.47+drive.x*4.74);
  roughnessFactor=.143;
 }
 else if(face==5.){
  diffuseColor.rgb=vec3(.538,.019,.022);
  totalEmissiveRadiance+=vec3(.971,.017,.007)*(.201+drive.x*.543+drive.y*3.1);
  roughnessFactor=.232;
 }
 else if(face==6.){diffuseColor.rgb=padTone;roughnessFactor=.327;metalnessFactor=.32;}
 else if(face==8.){diffuseColor.rgb=vec3(.423,.456,.497);roughnessFactor=.221;metalnessFactor=.74;clearDepth=.986;}
 else if(face==13.){diffuseColor.rgb=vec3(.039,.042,.054);roughnessFactor=.107;metalnessFactor=.83;clearDepth=1.;}
 else if(face==9.){diffuseColor.rgb=vec3(.141,.241,.287);totalEmissiveRadiance+=vec3(.344,.689,.844)*.62;}
 else if(face==12.){diffuseColor.rgb=vec3(.044,.075,.097);roughnessFactor=.096;metalnessFactor=.377;clearDepth=.949;}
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
 material.clearcoatRoughness=.113+geometryRoughness;
 #endif
`;
const reflection = `
 vec3 rayCar=inverseTransformDirection(reflect(-vCarRay,normal),viewMatrix);
 float rimCar=1.-clamp(dot(normal,vCarRay),0.,1.);
 float fresnelCar=.052+.948*pow(rimCar,4.81);
 vec3 imageCar=vec3(.14,.211,.31)*smoothstep(-.032,.22,rayCar.y);
 #ifdef CUSTOMER_PROBE
 imageCar=textureCube(streetReflection,rayCar).rgb*2.85;
 #endif
 float silkCar=1.-smoothstep(.003,.051+fwidth(rayCar.y),abs(rayCar.y-.198));
 totalEmissiveRadiance+=(imageCar*(.027+.48*fresnelCar)+silkCar*vec3(.095,.111,.134))*(1.-drive.x*.66)*clearDepth;
`;
const glassFragment =
  `
 #include <normal_fragment_begin>
 vec3 vCarRay=normalize(vViewPosition);
 float clearDepth=.919;
 ` +
  reflection +
  `

 diffuseColor.a*=gl_FrontFacing?.891+.796*fresnelCar:.407;
 roughnessFactor=.124;
 metalnessFactor=.24;
`;
const glassPaint = [0x4c6972, 0x26373e, 0x376989, 0x805843, 0x11151e];
const windowDepth = [0.217, 0.37, 0.31, 0.324, 0.539];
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
    mat.customProgramCacheKey = () => 'vega-paint-6-' + Number(pane) + '-' + Number(!!probe);
    mat.onBeforeCompile = (s) => {
      if (probe) {
        s.defines = { ...s.defines, CUSTOMER_PROBE: 1 };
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
