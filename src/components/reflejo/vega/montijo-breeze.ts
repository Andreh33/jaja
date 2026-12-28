import * as T from 'three';

// Both the baked tree crowns at Montijo and the instanced trees at Puebla
// use the same local leaf coordinates for the colour and sun shadow passes.
// The terrain and rain hooks still need the standard project vertex chunk.
export function plazaBreeze(
  material: T.MeshStandardMaterial | T.MeshLambertMaterial,
  clock: T.IUniform<T.Vector2>,
) {
  const depth = new T.MeshDepthMaterial({
    map: material.map,
    alphaTest: material.alphaTest,
    side: T.DoubleSide,
  });
  material.shadowSide = T.DoubleSide;
  for (const mat of [material, depth]) {
    const key = mat.customProgramCacheKey() + '-vega-breeze-2';
    const previous = mat.onBeforeCompile;
    mat.customProgramCacheKey = () => key;
    mat.onBeforeCompile = (shader, renderer) => {
      previous.call(mat, shader, renderer);
      shader.uniforms.plazaWind = clock;
      if (mat===material) {
        shader.fragmentShader='uniform vec2 plazaWind;\n'+shader.fragmentShader.replace(
          '#include <normal_fragment_begin>',`#include <normal_fragment_begin>
           vec3 leafSun=mat3(viewMatrix)*normalize(vec3(.72,.389,.52));
           float transmitted=pow(max(0.,dot(-normalize(vViewPosition),leafSun)),3.);
           float wrapLeaf=.46+.54*abs(dot(leafSun,normal));
           float foil=(.058+.822*transmitted)*wrapLeaf*(1.-.94*plazaWind.y);
           totalEmissiveRadiance+=vec3(1.52,1.11,.47)*diffuseColor.rgb*foil;
           `);
      }
      shader.vertexShader =
        'attribute float flex; uniform vec2 plazaWind;\n' +
        shader.vertexShader.replace(
          '#include <begin_vertex>',
          `#include <begin_vertex>
          #ifdef USE_INSTANCING
            vec3 leafSite = (instanceMatrix * vec4(position, 1.)).xyz;
          #else
            vec3 leafSite = position;
          #endif
          float timeWind = plazaWind.x;
          float gust = sin(timeWind*1.41 + dot(leafSite.xz, vec2(.37, -.28)));
          float waft = sin(timeWind*2.35 + leafSite.z*.81 + leafSite.y*.47);
          float flutter = sin(timeWind*4.68 + dot(leafSite, vec3(2.07, 1.31, 2.45)));
          vec3 shift = vec3(.82*gust+.31*flutter, .37*flutter+.22*waft, -.38*gust+.43*waft);
          #ifdef USE_INSTANCING
            // Project the wind onto the local tree axes, so a change of
            // instance yaw never reverses the direction of a passing gust.
            shift.xz = vec2(dot(shift.xz, normalize(instanceMatrix[0].xz)),
                            dot(shift.xz, normalize(instanceMatrix[2].xz)));
          #endif
          transformed += flex * shift;
          `,
        );
    };
  }
  material.addEventListener('dispose', () => depth.dispose());
  return depth;
}
