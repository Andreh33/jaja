import { InstancedBufferAttribute, Matrix4, Vector3 } from 'three';
import type { Ground } from '../ground';

/**
 * Each print sees daylight through the facing shop window. Record the
 * opening in the print's local metric frame so the reflected patch of sky
 * has parallax, without an extra environment camera for each store.
 */
export function daylight(ground: Ground, count:number) {
  const aperture = new InstancedBufferAttribute(new Float32Array(count*4),4);
  const position = new Vector3(), across = new Vector3(), normal = new Vector3();
  const sight = new Vector3(), towards = new Vector3();
  const spans = new Vector3();
  const lights:Array<{centre:Vector3;axis:'x'|'z';halfWidth:number;halfHeight:number}> = [];
  for (const pane of ground.pieces) {
    if (pane.part.surface !== 'glass' || pane.part.opaque || pane.part.h < 1.2) continue;
    pane.box.getSize(spans);
    if (Math.min(spans.x,spans.z)>.24 || Math.max(spans.x,spans.z)<.78) continue;
    lights.push({
      centre:pane.box.getCenter(new Vector3()),
      axis:spans.x>spans.z?'z':'x',
      halfWidth:.5*Math.max(spans.x,spans.z), halfHeight:spans.y*.5,
    });
  }

  function project(index:number, panel:Matrix4){
    position.setFromMatrixPosition(panel);
    across.setFromMatrixColumn(panel,0).normalize();
    normal.setFromMatrixColumn(panel,2).normalize();
    const candidates = [];
    for (const light of lights) {
      if (Math.abs(normal[light.axis])<.98) continue;
      towards.subVectors(light.centre,position);
      const depth = towards.dot(normal);
      const shift = towards.dot(across);
      if (depth < 2.4 || depth > 22 || Math.abs(shift)>depth*.76 || Math.abs(towards.y)>1.65) continue;
      const weight = depth + 1.25*Math.abs(shift) - light.halfWidth;
      candidates.push({...light, shift, depth, weight});
    }
    candidates.sort((a,b)=>a.weight-b.weight);
    for (let i=0;i<Math.min(3,candidates.length);i++) {
      const window = candidates[i];
      sight.subVectors(window.centre,position);
      const distance = sight.length();
      if (ground.ray(position,sight.multiplyScalar(1/distance),distance-.08,'camera').item) continue;
      aperture.setXYZW(index,window.shift,window.centre.y-position.y,window.depth,window.halfWidth);
      return window.halfHeight;
    }
    return 0;
  }
  return {aperture,project};
}
