import { gradeLot, roadInk, roadWear } from '../road-wear';
import * as T from 'three';
import { crown } from '../orchard';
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

export type Spray = [x: number, y: number, z: number, w: number, h: number, d: number, yaw: number, tint: number];

export function furnish(
  root: T.Group, yard: Yard, heads: Spray[], canopy: T.Texture, mobile: boolean,
) {
  const phase = { value: new T.Vector2() };
  const mat = new T.MeshStandardMaterial({ vertexColors: true, roughness: .861, side: T.DoubleSide });
  mat.userData.vegaPaving = true;
  mat.customProgramCacheKey = () => 'vega-avenidas-2';
  mat.onBeforeCompile = (s) => {
    s.uniforms.avenueTime = phase;
    s.vertexShader = surface + '\nattribute float coat;\n' + s.vertexShader.replace(
      '#include <begin_vertex>',
      '#include <begin_vertex>\n streetPoint=position;streetCoat=coat;',
    );
    s.fragmentShader = surface + pattern + roadWear + s.fragmentShader.replace(
      '#include <lights_physical_fragment>', finish + '\n#include <lights_physical_fragment>',
    );
  };
  gradeLot(yard, root.position.x, root.position.z, root.rotation.y);
  const furniture = new T.Mesh(yard.finish(), mat);
  furniture.name = 'Alcorques y mobiliario';
  furniture.castShadow = furniture.receiveShadow = true;
  root.add(furniture);
  root.userData.tick = (time: number, dusk: number) => phase.value.set(time, dusk);
  if (!heads.length) return;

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
}
