import * as T from 'three';
import { railPoint, siding } from './rail-corridor';

// A strip on each polished rail head. Both strips share a draw, follow
// the switch independently and stop at the dark tunnel entrance.
export function railGlint(parent: T.Group) {
  const geo = new T.BufferGeometry();
  const lengths = [28.8,31,34,38,43,50,59,68];
  const weights = [0,.45,.94,1,.71,.37,.11,0];
  const positions = new T.BufferAttribute(new Float32Array(lengths.length * 12),3);
  positions.setUsage(T.DynamicDrawUsage);
  const index:number[] = [], color:number[] = [];
  for (let side=0;side<2;side++) for (let j=0;j<lengths.length;j++) {
    const k = 2*(j+lengths.length*side), w=weights[j];
    color.push(w,w*.85,w*.55,w,w*.85,w*.55);
    if (j) index.push(k-2,k-1,k,k,k-1,k+1);
  }
  geo.setAttribute('position',positions);
  geo.setAttribute('color',new T.Float32BufferAttribute(color,3));
  geo.setIndex(index);
  const mat = new T.MeshBasicMaterial({
    vertexColors:true,transparent:true,blending:T.AdditiveBlending,depthWrite:false,side:T.DoubleSide,
  });
  mat.forceSinglePass = true;
  const mesh = new T.Mesh(geo,mat);
  mesh.name = 'Fenfe · luz sobre el carril';
  mesh.frustumCulled = false;
  parent.add(mesh);
  let previous = -1;
  return {
    update(d:number, heading:number, dusk:number, range:number) {
      mesh.visible = d > 147 && range < 155;
      if (!mesh.visible) return;
      mat.opacity = (.19+.72*dusk) * Math.min(1,(155-range)/46);
      if (previous === d * heading) return;
      previous = d * heading;
      const s=Math.sin(parent.rotation.y),c=Math.cos(parent.rotation.y);
      let k=0;
      for (const side of [-1,1]) for (const length of lengths) {
        const at = d + length*heading;
        const lateral = (heading < 0 ? siding(at) : 0) + side*.8735;
        for (const offset of [-.037,.037]) {
          const p=railPoint(at,1,lateral+offset);
          const x=p.x-parent.position.x, z=p.z-parent.position.z;
          positions.setXYZ(k++, x*c-z*s, .252, x*s+z*c);
        }
      }
      positions.needsUpdate = true;
    },
    dispose() { mesh.removeFromParent(); geo.dispose(); mat.dispose(); }
  };
}
