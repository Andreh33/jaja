import {
  DoubleSide,
  type Group,
  MeshBasicMaterial,
  PerspectiveCamera,
  Vector3,
  WebGLRenderTarget,
  type Scene,
  type WebGLRenderer,
} from 'three';
import { type Coachwork, type XYZ } from './vehicles-kit';
import { mirrorShape } from './vehicles-details';
import { parkingCamera } from './vehicles-parking';

// Each lens has its own projection. The rear camera sees the actual seats
// through the hatch. The wing cameras look along the doors to the rear tyres.
// Refresh alternate lenses on movement, never three extra passes per frame.
export function rearView(c: Coachwork, world: Group, glass: Group, golf: boolean, traffic = false) {
  const s = c.studio;
  const x = 0.344,
    y = golf ? 1.427 : 1.463,
    z = -0.044;
  const { x: wingX, z: wingZ, y: centerY, lens: wing } = mirrorShape(golf, traffic);
  const views = (traffic ? [-1, 0] : [0, -1, 1]).map((d) => {
    const target = d ? new WebGLRenderTarget(220, 124) : new WebGLRenderTarget(432, 144);
    s.onDispose.add(() => target.dispose());
    const lens = s.material(
      c.prefix + '/mirror/' + d,
      () =>
        new MeshBasicMaterial({
          map: target.texture,
          color: '#bfdaef',
          toneMapped: false,
          side: DoubleSide,
        }),
    );
    if (d) {
      const start = c.batch(lens).uv.length;
      c.patch(lens, 12, 16, (u, v) => wing(d, d > 0 ? u : 1 - u, v, 0.009, 0.009));
      // Cylindrical glass must not warp the reflected street at its corners.
      const uv = c.batch(lens).uv;
      for (let j = start; j < uv.length; j += 2) {
        const angle = (uv[j + 1] - 0.5) * Math.PI;
        uv[j] = 0.5 + (0.5 - uv[j]) * Math.cos(angle);
        uv[j + 1] = 0.5 + 0.5 * Math.sin(angle);
      }
    } else {
      const start = c.batch(lens).uv.length;
      const at = (u: number, v: number): XYZ => [
        x + (0.5 - u) * 0.0605,
        y + (v - 0.5) * 0.084,
        z + (u - 0.5) * 0.238,
      ];
      c.patch(lens, 6, 2, at);
      const uv = c.batch(lens).uv;
      for (let j = start; j < uv.length; j += 2) uv[j] = 1 - uv[j];
    }
    const camera = new PerspectiveCamera(d ? 35 : 25, target.width / target.height, 0.093, traffic ? 49 : 8.35);
    const previous = new Vector3(1e9, 1e9, 1e9);
    return { d, target, camera, previous, at: -1, distance: -1 };
  });
  const aim = new Vector3();
  const parking = golf && !traffic ? parkingCamera(c, world) : null;
  let active = 0,
    frame = -1,
    lastWasParking = false;
  return (renderer: WebGLRenderer, scene: Scene, t: number) => {
    if (!glass.visible || !glass.parent?.visible || s.disposed) return;
    const reversing = parking?.enable() ?? false;
    const firstReverse = reversing && parking?.at === -1;
    const starting = firstReverse || views.some((view) => view.at === -1);
    if (!starting && t >= frame && t - frame < (reversing ? 0.046 : 0.071)) return;
    world.updateWorldMatrix(true, false);
    // A single render pass is shared by the parking camera and mirrors,
    // with priority given to the reversing screen when the car backs up.
    const view = reversing && parking && !lastWasParking ? parking : views[active];
    lastWasParking = view === parking;
    if (!lastWasParking) active = (active + 1) % views.length;
    const { d, previous, target, camera } = view;
    if (d === 2 && parking) {
      parking.position(aim);
    } else if (d) {
      camera.position.set(wingX - 0.114, centerY, d * (wingZ + 0.032));
      aim.set(-1.972, 0.862, d * 1.691);
    } else {
      camera.position.set(x, y, z);
      aim.set(-1.962, 1.311, 0.018);
    }
    camera.position.applyMatrix4(world.matrixWorld);
    aim.applyMatrix4(world.matrixWorld);
    if (
      view.at >= 0 &&
      t >= view.at &&
      t - view.at < 1.383 &&
      previous.distanceToSquared(aim) < 0.000013 &&
      (!traffic || Math.abs(s.distance.value - view.distance) < 0.006)
    )
      return;
    previous.copy(aim);
    frame = t;
    view.at = t;
    view.distance = s.distance.value;
    camera.lookAt(aim);
    const oldTarget = renderer.getRenderTarget();
    const update = renderer.shadowMap.autoUpdate;
    const pending = renderer.shadowMap.needsUpdate;
    glass.visible = false;
    try {
      renderer.shadowMap.autoUpdate = false;
      renderer.shadowMap.needsUpdate = false;
      renderer.setRenderTarget(target);
      renderer.render(scene, camera);
    } finally {
      renderer.setRenderTarget(oldTarget);
      renderer.shadowMap.autoUpdate = update;
      renderer.shadowMap.needsUpdate = pending;
      glass.visible = true;
    }
  };
}
