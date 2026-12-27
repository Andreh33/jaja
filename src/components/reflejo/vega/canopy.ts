import * as T from 'three';

// Keep the same instances and the district leaf atlas. Both passes bend
// branch tips from the same world-space wind field, including their shadows.
export function canopy(
  base: T.MeshStandardMaterial,
  clock: T.IUniform<number>,
  wet: T.IUniform<number>,
  sunset: T.IUniform<number>,
) {
  const material = base.clone();
  material.name = 'Vegas Bajas · Copas al viento';
  const depth = new T.MeshDepthMaterial({
    depthPacking: T.RGBADepthPacking,
    map: base.map,
    alphaTest: base.alphaTest,
    side: T.DoubleSide,
  });
  material.customProgramCacheKey = () => 'vega-copas-8k-1';
  depth.customProgramCacheKey = () => 'vega-sombra-copas-8k-1';
  function bend(shader: T.WebGLProgramParametersWithUniforms) {
    shader.uniforms.vegaWind = clock;
    shader.uniforms.vegaRain = wet;
    shader.vertexShader =
      'attribute float flex; uniform float vegaWind,vegaRain;\n' +
      shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec3 crown=(instanceMatrix*vec4(position,1.)).xyz;
      float gust=sin(crown.x*.75+crown.z*.43+vegaWind*1.6)+.5*sin(crown.z*.347-vegaWind*2.7);
      float flutter=sin(dot(crown,vec3(4.32,4.8,2.94))+vegaWind*4.4);
      float push=flex*(.79+vegaRain*.81);
      vec2 wind=vec2(gust+.39*flutter,.35*gust+.46*flutter);
      // A street's trees share a wind direction despite randomized yaw.
      vec2 local=vec2(dot(wind,normalize(instanceMatrix[0].xz)),dot(wind,normalize(instanceMatrix[2].xz)));
      transformed+=push*vec3(local.x,.46*flutter,local.y);
      `);
  }
  depth.onBeforeCompile = bend;
  material.onBeforeCompile = shader => {
    bend(shader);
    shader.uniforms.vegaDusk = sunset;
    // Vary the tint per tree, never per frame or patch. Lower leaves stay
    // cooler, while leaf transmission fades with the last daylight.
    shader.vertexShader = shader.vertexShader.replace('#include <color_vertex>', `
      #include <color_vertex>
      float tint=.5+.5*sin(dot(instanceMatrix[3].xz,vec2(.781,.543)));
      vColor.rgb*=mix(vec3(.83,.96,1.08),vec3(1.13,1.04,.84),tint);
      vColor.rgb*=mix(vec3(.81,.86,.92),vec3(1.12,1.08,1.),smoothstep(-.4,.42,position.y));
    `);
    shader.fragmentShader = 'uniform float vegaDusk,vegaRain;\n' + shader.fragmentShader
      .replace('#include <roughnessmap_fragment>', `
        #include <roughnessmap_fragment>
        roughnessFactor-=.26*vegaRain;
      `)
      .replace('#include <color_fragment>', `
        #include <color_fragment>
        totalEmissiveRadiance+=diffuseColor.rgb*vec3(.11,.14,.08)*(1.-.91*vegaDusk)*(1.-.58*vegaRain);
      `);
  };
  return { material, depth };
}
