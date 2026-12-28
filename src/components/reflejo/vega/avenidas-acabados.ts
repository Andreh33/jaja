import { gradeLot, roadInk, roadWear } from '../road-wear';
import * as T from 'three';
import { crown } from '../orchard';
import { boundaryFinish } from './stone-finish';
import type { Yard } from './puebla';

// All stone, timber, ironwork and light sources in a street share one draw.
// Local +Z points from the shop to the opposite side of the road.
export const zinc = 1, lens = 2, timber = 3, brick = 4, bark = 5, tile = 6, stone = 7;

const surface = `
  varying vec3 streetPoint;
  varying float streetCoat;
  uniform vec2 avenueTime;
`;
const pattern = `
  float kiln(vec2 p) {
    vec3 a=fract(vec3(p.xyx)*vec3(.1321,.1717,.1893));
    a+=dot(a,a.yzx+17.83);
    return fract((a.x+a.y)*a.z);
  }
  float groove(vec2 p,vec2 w) {
    vec2 gap=abs(fract(p+.5)-.5);
    vec2 blur=.65*fwidth(p)+.0001;
    vec2 edge=(1.-smoothstep(w-blur,w+blur,gap))*(1.-smoothstep(.16,.42,blur));
    return max(edge.x,edge.y);
  }
`;
const finish = `
  int layer=int(streetCoat+.5);
  vec2 ground=streetPoint.xz;
  float fine=1.-smoothstep(8.,39.,length(vViewPosition));
  if(layer==${roadInk})diffuseColor.rgb=trafficPaint(diffuseColor.rgb,streetPoint.xz);
  if(layer==1){
    metalnessFactor=.48;
    roughnessFactor=.356;
  }else if(layer==2){
    totalEmissiveRadiance+=vec3(1.,.692,.342)*(.117+3.33*avenueTime.y);
    roughnessFactor=.22;
  }else if(layer==3){
    float fibre=streetPoint.z*116.+streetPoint.y*73.+1.8*sin(streetPoint.x*5.);
    diffuseColor.rgb*=1.+fine*(.049*sin(fibre)+.038*sin(fibre*2.7));
    roughnessFactor=.553;
  }else if(layer==4){
    vec2 st=vec2(ground.x+ground.y,streetPoint.y)/vec2(.241,.068);
    st.x+=mod(floor(st.y),2.)*.5;
    float joint=groove(st,vec2(.017,.062));
    diffuseColor.rgb=mix(diffuseColor.rgb*(.82+.352*kiln(floor(st))),vec3(.394,.305,.221),joint*.83);
  }else if(layer==5){
    vec2 p=vec2(ground.x+ground.y,streetPoint.y)*vec2(26.,9.);
    vec2 id=floor(p+.286*sin(p.yx*1.72));
    float patchTone=smoothstep(.57,.84,kiln(id));
    diffuseColor.rgb*=.91+fine*(.21*patchTone+.071*kiln(floor(p*4.)));
  }else if(layer==6||layer==7){
    vec2 st=ground*(layer==6?vec2(3.33333):vec2(1.66667,2.5));
    float joint=groove(st,vec2(.009));
    float firing=kiln(floor(st));
    float grit=1.-smoothstep(.006,.026,max(fwidth(st.x),fwidth(st.y)));
    float grain=(kiln(floor(st*61.))-.5)*grit;
    float scoring=layer==6?groove(st*4.,vec2(.024)):0.;
    diffuseColor.rgb*=.993+fine*((firing-.5)*.149+grain*.064)-.382*joint-.134*scoring;
    roughnessFactor=.792;
    // The pair of lamps over the central walk leaves a soft amber edge
    // on either side of the tiles. No extra light is added to the scene.
    if(abs(ground.y-20.05)<1.44){
      float dx=mod(ground.x-2.474+13.343,26.686)-13.343;
      float dz=3.763-abs(ground.y-20.05);
      float spill=max(0.,1.-(dx*dx+dz*dz)/43.);
      totalEmissiveRadiance+=diffuseColor.rgb*vec3(.373,.25,.134)*spill*spill*avenueTime.y;
    }
  }
`;

// Vertical surfaces use the local facade coordinates so joints do not
// shear on skew streets. This variant is only compiled for boundary walls.
export const block = 8, plaster = 9, sheet = 10, greenLed = 11, glazing = 12, wild = 13, earth = 14;
const facadeCoat = `
  if(layer==8||layer==9){
    vec2 face=vec2(streetPoint.x+streetPoint.z,streetPoint.y);
    float rain=0.;
    #ifdef VEGA_STEPS
      rain=valleyRain;
    #endif
    normal=boundaryNormal(face,layer==8,rain,dFdx(-vViewPosition),dFdy(-vViewPosition),
                          normal,diffuseColor.rgb,roughnessFactor);
  }else if(layer==10){
    // Narrow folded troughs on metal gates with an oxidised bottom edge.
    float rib=streetPoint.x*11.;
    float footprint=fwidth(rib);
    float closeup=1.-smoothstep(.105,.438,footprint);
    float grooveWidth=abs(fract(rib+.5)-.5);
    float seam=1.-smoothstep(.036,.154+.21*footprint,grooveWidth);
    float wear=mineralPatch(vec2(streetPoint.x*12.,streetPoint.y*5.));
    float rust=(1.-smoothstep(.012,.148,streetPoint.y))*smoothstep(.32,.997,wear);
    float height=-4.61*seam-.81*rust;
    normal=reliefNormal(dFdx(-vViewPosition),dFdy(-vViewPosition),normal,
                        vec2(dFdx(height),dFdy(height))*closeup);
    diffuseColor.rgb*=1.+closeup*(.063-.447*seam)+.083*fine*(wear-.5);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.193,.074,.031),rust*.66);
    roughnessFactor=.477+.211*rust;
    metalnessFactor=.404;
  }else if(layer==11){
    totalEmissiveRadiance+=vec3(.026,.65,.124)*(.76+1.52*avenueTime.y);
  }else if(layer==12||layer==15){
    vec3 mirrored=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
    float sky=smoothstep(-.15,.42,mirrored.y+.079*sin(19.*mirrored.x));
    float glint=smoothstep(.11,.47,abs(mirrored.x+.1*mirrored.y));
    diffuseColor.rgb+=mix(vec3(.019,.024,.023),vec3(.122,.221,.275),sky)*(.45+.66*glint);
    roughnessFactor=.22;
    if(layer==15){
      // A recessed run of shelves behind the produce, with a continuous
      // tiled threshold. Eye parallax is confined to this fitted window.
      vec3 eye=inverseTransformDirection(normalize(vViewPosition),viewMatrix);
      vec2 back=streetPoint.xy-1.48*vec2(.503*eye.x-.864*eye.z,eye.y)/max(.26,abs(dot(eye.xz,vec2(.864,.503))));
      float shelf=1.-smoothstep(.012,.036,abs(fract(back.y*2.35)-.5));
      float product=kiln(floor(back*vec2(8.,2.35)));
      vec3 wall=mix(vec3(.051,.042,.034),vec3(.243,.133,.067),product);
      wall*=.64+.36*smoothstep(.04,.22,fract(back.y*2.35+.5));
      vec3 insideShop=back.y<.09?vec3(.124,.107,.079)*(1.-.33*groove(back*1.6,vec2(.015))):
        mix(wall,vec3(.245,.159,.079),shelf);
      totalEmissiveRadiance+=insideShop*(.78+.22*fine)*(1.-.7*avenueTime.y);
    }
  }else if(layer==16){
    float slat=streetPoint.y*13.9;
    float closeup=1.-smoothstep(.124,.451,fwidth(slat));
    float joint=1.-smoothstep(.04,.16,abs(fract(slat)-.5));
    diffuseColor.rgb*=1.-closeup*(.45*joint+.052*sin(87.34*streetPoint.y));
    normal=reliefNormal(dFdx(-vViewPosition),dFdy(-vViewPosition),normal,
                        vec2(dFdx(joint),dFdy(joint))*(-3.27*closeup));
    roughnessFactor=.473;
    metalnessFactor=.436;
  }else if(layer==13||layer==14){
    float fleck=kiln(floor(ground*vec2(47.,28.)));
    float cover=sin(ground.x*1.72+sin(ground.y*3.1))+sin(ground.y*2.35+ground.x*.381);
    float crop=smoothstep(.25,1.96,cover+.85*fleck);
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.149,.198,.041),crop*(layer==13?.97:.42));
    diffuseColor.rgb*=.75+.53*fleck+.11*sin(ground.x*.633);
    roughnessFactor=.996;
  }
`;

export type Spray = [x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number];

export function furnish(
  root: T.Group, yard: Yard, heads: Spray[], canopy: T.Texture, mobile: boolean, masonry = false,
) {
  const phase = { value: new T.Vector2() };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .861, side: T.DoubleSide });
  mat.userData.vegaPaving = true;
  mat.customProgramCacheKey = () => masonry ? 'vega-tapias-2' : 'vega-avenidas-2';
  mat.onBeforeCompile = (s) => {
    s.uniforms.avenueTime = phase;
    s.vertexShader = surface + '\nattribute float coat;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n streetPoint=position;streetCoat=coat;',
    );
    s.fragmentShader = surface + pattern + roadWear + (masonry ? boundaryFinish : '') + s.fragmentShader.replace(
      '#include <lights_physical_fragment>', finish + (masonry ? facadeCoat : '') + '\n#include <lights_physical_fragment>',
    );
  };
  gradeLot(yard, root.position.x, root.position.z, root.rotation.y);
  const furniture = new T.Mesh(yard.finish(), mat);
  furniture.name = 'Alcorques y mobiliario';
  furniture.castShadow = furniture.receiveShadow = true;
  root.add(furniture);
  root.userData.tick = (time: number, dusk: number) => phase.value.set(time, dusk);
  if (!heads.length) return furniture;

  // Build asymmetrical crowns by overlapping separate limbs, with smaller
  // sprays for the dark undersides and the regrowth around pruning cuts.
  const geometry = crown({
    x: -1, y: 0, z: 0, w: 1, h: 1, d: 1, foliage: 'orange', color: '#728847', surface: 'plant',
  }, true);
  const leaves = new T.MeshLambertMaterial({
    vertexColors: true, side: T.DoubleSide, alphaTest: .316, map: canopy,
  });
  leaves.customProgramCacheKey = () => 'vega-avenidas-copa-1';
  leaves.onBeforeCompile = (s) => {
    s.uniforms.avenueTime = phase;
    s.vertexShader = 'uniform vec2 avenueTime;attribute float flex;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      `#include <begin_vertex>
      vec3 here=(instanceMatrix*vec4(position,1.)).xyz;
      float breeze=sin(avenueTime.x*1.696+.74*here.x-.224*here.z);
      float rustle=sin(4.16*avenueTime.x+here.z*4.24+here.y*1.4);
      transformed.xz+=flex*vec2(.934*breeze+.28*rustle,.379*breeze);
      transformed.y+=.32*flex*rustle;`,
    );
  };
  const green = new T.InstancedMesh(geometry, leaves, heads.length);
  if (!mobile) {
    const depth = new T.MeshDepthMaterial({
      depthPacking: T.RGBADepthPacking, side: T.DoubleSide, alphaTest: .316, map: canopy,
    });
    depth.customProgramCacheKey = () => 'vega-avenidas-sombra-1';
    depth.onBeforeCompile = leaves.onBeforeCompile;
    green.customDepthMaterial = depth;
  }
  const m = new T.Matrix4(), scale = new T.Vector3(), color = new T.Color();
  let i = 0;
  for (const [x, y, z, w, h, d, a, tint] of heads) {
    m.makeRotationY(a).scale(scale.set(w, h, d)).setPosition(x, y, z);
    green.setMatrixAt(i, m);
    green.setColorAt(i++, color.setHex(tint));
  }
  green.name = 'Copas de avenida';
  green.castShadow = !mobile;
  green.receiveShadow = true;
  green.computeBoundingSphere();
  root.add(green);
  root.userData.dispose = () => {
    green.customDepthMaterial?.dispose();
    green.dispose();
  };
  return furniture;
}
