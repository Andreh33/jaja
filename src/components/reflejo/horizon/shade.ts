import * as T from 'three';
import { shoreline, type Scenery } from './land';
import type { Palette } from './sun';

/** A single depth exposure for the quays, balconies and rooftops. The active sun
 * need only render shadows of the game itself. Moving vessels are added later. */
export function shade(renderer: T.WebGLRenderer, source: T.Group, sun: Palette, context: Scenery) {
  const { x, z, w, d } = shoreline(context.edges);
  const span = Math.hypot(w + 68, d + 56);
  const rise = span * .32 + 35;
  const eye = new T.OrthographicCamera(-span, span, rise, -rise, .01, 2 * span + 100);
  const target = new T.Vector3(x, 15, z - 14);
  eye.position.copy(target).addScaledVector(sun.uniforms.uSun.value, span + 50);
  eye.lookAt(target);
  eye.updateMatrixWorld(true);
  const scale = Math.min(renderer.capabilities.maxTextureSize, context.compact ? 1536 : 3072);
  const h = Math.ceil(scale * rise / span);
  const texture = new T.DepthTexture(scale, h, T.UnsignedShortType);
  texture.compareFunction = T.LessEqualCompare;
  texture.magFilter = texture.minFilter = T.LinearFilter;
  const buffer = new T.WebGLRenderTarget(scale, h, {
    format: T.RedFormat, depthTexture: texture, generateMipmaps: false,
  });
  const scene = new T.Scene();
  const depth = new T.MeshDepthMaterial({ side: T.DoubleSide, colorWrite: false });
  source.updateMatrixWorld(true);
  source.traverse(item => {
    if (!(item instanceof T.Mesh) || item.material !== sun.paint || item.name.startsWith('Sierra')) return;
    const mesh = new T.Mesh(item.geometry, depth);
    mesh.matrixAutoUpdate = false;
    mesh.matrix.copy(item.matrixWorld);
    scene.add(mesh);
  });
  const previous = renderer.getRenderTarget();
  try {
    renderer.setRenderTarget(buffer);
    renderer.clear();
    renderer.render(scene, eye);
  } finally {
    renderer.setRenderTarget(previous);
    scene.clear();
    depth.dispose();
  }
  sun.paint.defines = { ...sun.paint.defines, BAKE_HARBOR: 1 };
  sun.paint.uniforms.uSunMap = { value: texture };
  sun.paint.uniforms.uShadowOffset = { value: 1.37 * span / scale };
  sun.paint.uniforms.uShadow = {
    value: new T.Matrix4().set(.5,0,0,.5, 0,.5,0,.5, 0,0,.5,.5, 0,0,0,1)
      .multiply(eye.projectionMatrix).multiply(eye.matrixWorldInverse),
  };
  return buffer;
}
