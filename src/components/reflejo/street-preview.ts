import * as T from 'three';

// The first compile runs before the requested plaza has mounted. Draw the
// actual materials into a tiny target while the opaque title still covers
// the canvas. A separate camera keeps input, shadows and sound untouched.
export function streetPreview(renderer:T.WebGLRenderer, scene:T.Scene, camera:T.PerspectiveCamera, light:boolean) {
  const lens = new T.PerspectiveCamera(84, 1.75, .12, 340);
  const heading = new T.Euler();
  const angles = [0, Math.PI / 2, Math.PI, -Math.PI / 2];
  let step = angles.length, nextAt = 0;
  let target:T.WebGLRenderTarget | undefined;
  function dispose() {
    step = angles.length;
    target?.dispose();
    target = undefined;
  }
  return {
    reset(active:boolean) {
      dispose();
      if (active && !light) step = 0;
      nextAt = 0;
    },
    get pending(){return step < angles.length},
    step(now:number) {
      if (now < nextAt || step >= angles.length) return;
      const before = renderer.getRenderTarget();
      // The main lens just drew the same world. Reuse its light-space maps
      // for this hidden 112×64 frame and leave the next real update untouched.
      const shadows = renderer.shadowMap;
      const automatic = shadows.autoUpdate, pending = shadows.needsUpdate;
      try {
        shadows.autoUpdate = shadows.needsUpdate = false;
        target ??= new T.WebGLRenderTarget(112, 64, {
          type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
        });
        lens.position.copy(camera.position);
        lens.rotation.set(-.04, heading.setFromQuaternion(camera.quaternion, 'YXZ').y + angles[step], 0, 'YXZ');
        renderer.setRenderTarget(target);
        renderer.render(scene,lens);
        step++;
        nextAt=now+180;
      } finally {
        shadows.autoUpdate = automatic;
        shadows.needsUpdate = pending;
        renderer.setRenderTarget(before);
        if (step === angles.length) dispose();
      }
    },
    dispose,
  };
}
