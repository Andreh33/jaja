import { DoubleSide, MeshBasicMaterial, PerspectiveCamera, Vector3, WebGLRenderTarget, type Group } from 'three';
import type { Coachwork } from './vehicles-kit';
import { face } from './vehicles-trim';

const height = 0.892;
const slope = 0.55;
const aspect = 0.259 / 0.157;
const fov = 76;

// A reversing camera has a different projection to the hatch mirror. Trace
// each pixel through its pinhole onto the floor and compare the ground point
// to the two curved tyre paths. This also handles a completely straight rack.
export function parkingCamera(c: Coachwork, world: Group) {
  const target = new WebGLRenderTarget(384, 232);
  c.studio.onDispose.add(() => target.dispose());
  const curvature = { value: 0 };
  const image = c.studio.material(c.prefix + '/parking', () => {
    const mat = new MeshBasicMaterial({ map: target.texture, side: DoubleSide, toneMapped: false });
    mat.customProgramCacheKey = () => 'parking-guides';
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.tyreCurvature = curvature;
      shader.fragmentShader =
        'uniform float tyreCurvature;\n' +
        shader.fragmentShader.replace(
          '#include <map_fragment>',
          `
        vec2 screen = vMapUv;
        diffuseColor *= texture2D(map, vec2(1.0-screen.x,screen.y));
        vec2 plane = (2.0*screen-1.0)*vec2(${aspect},1.0)*${Math.tan((fov * Math.PI) / 360)};
        vec2 tilt = vec2(${Math.cos(slope)},${Math.sin(slope)});
        float path = ${height} / max(.05,tilt.y-plane.y*tilt.x);
        float back = path*(tilt.x+plane.y*tilt.y);
        float side = path*plane.x;
        vec2 fromAxle=vec2(back+.989,side);
        float chord=2.0*side-tyreCurvature*dot(fromAxle,fromAxle);
        float offset=chord/(1.0+sqrt(max(.0,1.0-tyreCurvature*chord)));
        float rail=abs(abs(offset)-.874);
        float bars=max(abs(offset)-.882,min(abs(back-.55),min(abs(back-1.22),abs(back-2.17))));
        float line=min(rail,bars);
        float aa=clamp(fwidth(line),.008,.049);
        float mask=1.0-smoothstep(.031-aa,.031+aa,line);
        vec3 guide=back<.73?vec3(1.,.017,.026):back<1.38?vec3(1.,.52,.04):vec3(.06,1.,.44);
        if(back>.313 && back<2.71)diffuseColor.rgb=mix(diffuseColor.rgb,guide,mask*.94);
        if(screen.y>.966)diffuseColor.rgb=vec3(.93,.09,.04);
      `,
        );
    };
    return mat;
  });
  image.visible = false;
  face(c, image, [0.445, 0.9, 0], 0.259, 0.157, 0.28);
  const camera = new PerspectiveCamera(fov, aspect, 0.075, 10);
  return {
    d: 2,
    camera,
    target,
    previous: new Vector3(1e9, 1e9, 1e9),
    distance: -1,
    at: -1,
    enable: () => {
      image.visible = world.userData.gear === 'R';
      curvature.value = world.userData.curvature ?? 0;
      return image.visible;
    },
    position: (aim: Vector3) => {
      camera.position.set(-2.482, height, 0);
      aim.set(-3.482, height - Math.tan(slope), 0);
    },
  };
}
