import * as T from 'three';
import { bounds } from '../ground';
import { Batch } from './batch';
import { flotilla } from './boats';
import { harbour } from './dock';
import { foothills, type Scenery } from './land';
import { navigationLights } from './lights';
import { pigments } from './sun';
import { harbourTown } from './quarters';
import { shade } from './shade';
import { revetment, shoals } from './rocks';
import { orchard } from './trees';
import { wash } from './wash';
import { whitecaps } from './surf';

/** The outer ports and ridges are exclusively scenery, independent of the playable city. */
export function horizon(scene: T.Scene, mobile: boolean, renderer?: T.WebGLRenderer, direction?: T.Vector3) {
  const root = new T.Group();
  root.name = 'El puerto exterior';
  const sun = pigments();
  if (direction) sun.uniforms.uSun.value.copy(direction).normalize();
  const trees = orchard(root, sun);
  const lights = navigationLights(root, sun);
  const detailSets:T.BufferGeometry[] = [];
  const at=new T.Vector3();
  const context: Scenery = {
    compact: mobile, edges: bounds, trees,
    build(name, draw) {
      const batch = new Batch();
      draw(batch);
      const mesh = batch.mesh(sun.paint, name);
      lights.add(name, batch.lamps, mesh);
      if(mesh.geometry.userData.basicCount) detailSets.push(mesh.geometry);
      root.add(mesh);
      return mesh;
    },
  };
  foothills(context);
  harbourTown(context);
  harbour(context);
  const edge = wash(root, sun);
  revetment(context,edge);
  shoals(context);
  trees.finish();
  const shadow = renderer && shade(renderer, root, sun, context);
  const fleet = flotilla(root, sun, context);
  const foam = whitecaps(root, sun, context);
  lights.finish();
  scene.add(root);
  return {
    atlas(sheet: Parameters<typeof sun.atlas>[0], leaf?: T.Texture) {
      sun.atlas(sheet);
      if (leaf) trees.atlas(leaf);
    },
    update(_dt: number, time: number, cam: T.Camera, dusk: number, wet: number) {
      sun.update(time, dusk, wet);
      at.copy(cam.position);
      for(const set of detailSets) {
        const far = set.boundingBox!.distanceToPoint(at) > (mobile ? 64 : 105);
        set.setDrawRange(0,far ? set.userData.basicCount : Infinity);
      }
      edge.update(cam);
      fleet.move(time, wet);
      lights.update(dusk);
    },
    dispose() {
      root.removeFromParent();
      root.traverse(node => { if (node instanceof T.Mesh) node.geometry.dispose(); });
      trees.dispose();
      lights.dispose();
      edge.dispose();
      foam.dispose();
      fleet.dispose();
      shadow?.dispose();
      sun.dispose();
    },
  };
}
