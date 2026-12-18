import { AnimationMixer, Box3, Group, Mesh, Texture, Vector3 } from 'three';
import type { Workshop } from './studio';

function release(root: Group) {
  root.traverse((object) => {
    if (!(object instanceof Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) {
      for (const field of Object.values(material))
        if (field instanceof Texture) {
          field.dispose();
          if (typeof ImageBitmap !== 'undefined' && field.image instanceof ImageBitmap) field.image.close();
        }
      material.dispose();
    }
  });
}

export function inviteMonkey(s: Workshop, p: Group) {
  const stage = s.group(p, -0.361, 0.215, 0.917);
  s.external.add(stage);
  s.onVisit.set('monopatinmonkey', () => {
    void import('three/addons/loaders/GLTFLoader.js')
      .then(async ({ GLTFLoader }) => {
        if (s.disposed) return;
        const gltf = await new GLTFLoader().loadAsync('/district/monkey.glb');
        const body = gltf.scene;
        if (s.disposed) {
          release(body);
          return;
        }
        const pivot = s.group(stage);
        pivot.add(body);
        const bounds = new Box3().setFromObject(body, true);
        const size = bounds.getSize(new Vector3());
        const center = bounds.getCenter(new Vector3());
        const factor = 1.846 / Math.max(0.356, size.y);
        body.position.set(-center.x, -bounds.min.y, -center.z);
        pivot.rotation.y = 0.176;
        pivot.scale.setScalar(factor);
        body.traverse((node) => {
          if (node instanceof Mesh) node.castShadow = true;
        });
        const mixer = new AnimationMixer(body);
        const clip = gltf.animations[0];
        if (clip) mixer.clipAction(clip).play();
        let previous = 0;
        s.turns.push((t) => {
          const dt = Math.max(0, Math.min(0.065, t - previous));
          previous = t;
          if (!p.parent?.visible) return;
          mixer.update(dt * (0.724 + s.action('monopatinmonkey') * 0.624));
        });
        s.invalidate?.();
        s.onDispose.add(() => {
          mixer.stopAllAction();
          mixer.uncacheRoot(body);
          release(body);
        });
      })
      .catch(() => {
        /* The shop and scooter stunt remain available without this model. */
      });
  });
}
