import * as T from 'three';
import { Batch } from './geometry';
import { bindFields } from './parcelas';
const steel = 0x385253;
export function pass(material: T.Material) {
  const b = new Batch();
  // Dry land begins beyond the last crane. The viaduct sits at the same
  // elevation as the quays, with the original harbour visible either side.
  b.strip(219, 87, 350.08, 87, -0.009, 12.58, 0x90918a, 6);
  for (const dz of [-1, 1]) {
    const z = 87 + dz * 6.2;
    b.wall(222, z, 350, z, -0.49, 0, 0x696159, 6);
    b.column(244, z, -2, 2, 0.61, 0.83, 0x71685c, 6);
    b.strip(222, z, 350, z, 1.1, 0.185, steel);
    for (const height of [0.09, 0.42, 0.76, 1.08]) b.wall(222, z, 350, z, height - 0.06, height, steel, 16);
    for (let i = 222; i < 350; i += 2.9) b.column(i, z, 0, 1.11, 0.043, 0.039, 0x304346);
    for (let i = 233; i < 350; i += 24) {
      b.column(i, z, -1.7, 1.7, 0.62, 0.9, 0x918479, 6);
      b.column(i, z, 0, 5.1, 0.1, 0.049, steel);
      b.column(i, z, 5.1, 0.24, 0.124, 0.24, 0xffddb4, 17);
      b.column(i, z, 5.34, 0.09, 0.276, 0.042, steel);
    }
  }
  const plain = new Batch();
  // All rings stay on the 10 m terrain lattice as the camera moves. Keep
  // the full street draw range (360 m plus the sector margin) inside the
  // middle ring so the coarse outer triangles never cut through the road.
  const vertices = new Map<number, number>();
  const vertex = (x:number,z:number) => {
    const key=x*4096+z, old=vertices.get(key);
    if(old!==undefined) return old;
    const id=plain.pts.length/3;
    vertices.set(key,id);
    plain.point(x,-.036,z,0xffffff,0,0,18);
    return id;
  };
  const streets=460, horizon=560, coarse=40;
  function grid(radius:number,step:number,inner=0) {
    for(let x=-radius;x<radius;x+=step)for(let z=-radius;z<radius;z+=step) {
      if(x>=-inner&&x<inner&&z>=-inner&&z<inner) continue;
      const u=x+step,v=z+step;
      const a=vertex(x,z),b=vertex(x,v),c=vertex(u,v),d=vertex(u,z);
      if(!inner) {
        // The middle of a bilinear cell can be several centimetres above
        // or below a corner diagonal. Sample the saddle at its true height
        // and avoid a moving near/far seam under the visible street tiles.
        const m=vertex(x+step/2,z+step/2);
        plain.ids.push(a,b,m,b,c,m,c,d,m,d,a,m);
        continue;
      }
      // Split only the triangle bordering the finer ring. Adjacent LODs
      // are 2:1 and reuse the exact midpoint, including at the four corners.
      if(x===inner&&z>=-inner&&z<inner) {
        const m=vertex(x,z+step/2);
        plain.ids.push(a,m,c,m,b,c);
      } else if(v===-inner&&x>=-inner&&x<inner) {
        const m=vertex(x+step/2,v);
        plain.ids.push(a,b,m,a,m,c);
      } else plain.ids.push(a,b,c);
      if(u===-inner&&z>=-inner&&z<inner) {
        const m=vertex(u,z+step/2);
        plain.ids.push(a,c,m,a,m,d);
      } else if(z===inner&&x>=-inner&&x<inner) {
        const m=vertex(x+step/2,z);
        plain.ids.push(a,c,m,m,c,d);
      } else plain.ids.push(a,c,d);
    }
  }
  // Background terrain does not cast shadows, preventing a full-map shadow
  // pass for every update of the local sun.
  const bridge = b.build(material);
  const ground = new T.Group();
  ground.add(bridge);
  grid(streets,10);
  grid(horizon,20,streets);
  grid(1000,coarse,horizon);
  const land = plain.build(material);
  const fields = bindFields(land);
  land.castShadow = false;
  land.name='Terreno · Vegas Bajas';
  ground.add(land);
  const panel = document.createElement('canvas');
  panel.width = 1024;
  panel.height = 284;
  const ctx = panel.getContext('2d')!;
  ctx.fillStyle = '#175342';
  ctx.fillRect(0, 0, 1024, 284);
  ctx.strokeStyle = '#fbf7da';
  ctx.lineWidth = 7;
  ctx.strokeRect(10, 10, 1004, 264);
  ctx.fillStyle = '#fcf8e6';
  ctx.font = 'bold 80px Arial';
  ctx.fillText('Montijo', 168, 117);
  ctx.font = 'bold 73px Arial';
  ctx.fillText('Puebla de la Calzada', 168, 225);
  ctx.beginPath();
  ctx.moveTo(81, 222);
  ctx.lineTo(81, 62);
  ctx.moveTo(38, 109);
  ctx.lineTo(81, 62);
  ctx.lineTo(124, 109);
  ctx.lineWidth = 14;
  ctx.stroke();
  const map = new T.CanvasTexture(panel);
  map.colorSpace = T.SRGBColorSpace;
  const sign = new T.Mesh(
    new T.PlaneGeometry(5.2, 1.44),
    new T.MeshStandardMaterial({ map, roughness: 0.57 }),
  );
  sign.position.set(224, 5.1, 87);
  sign.rotation.y = -Math.PI * 0.5;
  sign.castShadow = true;
  ground.add(sign);
  const rail = new Batch();
  for (const dz of [-1, 1]) rail.column(224.09, 87 + 5.25 * dz, 0, 5.37, 0.132, 0.093, steel);
  rail.wall(224.08, 81.7, 224.08, 92.3, 4.92, 5.25, steel, 16);
  ground.add(rail.build(material));
  return {
    ground,
    update(x:number,z:number){
      land.position.set(Math.round(x/coarse)*coarse,0,Math.round(z/coarse)*coarse);
      fields();
    },
    dispose() {
      ground.removeFromParent();
      ground.traverse((o) => {
        if (o instanceof T.Mesh) o.geometry.dispose();
      });
      map.dispose();
      sign.material.dispose();
    },
  };
}
