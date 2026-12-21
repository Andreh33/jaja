import * as T from 'three';
import { bounds } from '../ground';
import { jetties } from './berths';
import { Batch } from './batch';
import { innerBay } from './bay';
import { shipShade } from './cabins';
import { flotilla } from './boats';
import { harbour } from './dock';
import { foothills, type Scenery } from './land';
import { navigationLights } from './lights';
import { pigments } from './sun';
import { promenade } from './promenade';
import { harbourTown } from './quarters';
import { shade } from './shade';
import { revetment, shoals } from './rocks';
import { orchard } from './trees';
import { swash } from './swash';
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
  const detailSets:T.Mesh[] = [];
  const at=new T.Vector3();
  const context: Scenery = {
    compact: mobile, edges: bounds, trees,
    build(name, draw) {
      const batch = new Batch();
      draw(batch);
      const mesh = batch.mesh(sun.paint, name);
      lights.add(name, batch.lamps, mesh);
      if(mesh.geometry.userData.basicCount) detailSets.push(mesh);
      root.add(mesh);
      return mesh;
    },
  };
  foothills(context);
  const walks=harbourTown(context);
  harbour(context);
  const edge = wash(root, sun);
  revetment(context,edge);
  innerBay(context);
  shoals(context);
  jetties(context);
  trees.finish();
  const shadow = renderer && shade(renderer, root, sun, context);
  const passers=promenade(root,sun,walks,mobile);
  const fleet = flotilla(root, sun, context);
  const dockShadow = renderer && shipShade(renderer,root,sun,context);
  const beach = swash(root, sun);
  const foam = whitecaps(root, sun, context);
  lights.finish();
  scene.add(root);
  return {
    atlas(sheet: Parameters<typeof sun.atlas>[0], leaf?: T.Texture) {
      sun.atlas(sheet);
      if (leaf) trees.atlas(leaf);
    },
    update(_dt: number, time: number, cam: T.Camera, dusk: number, wet: number) {
      root.visible=cam.position.x<760;
      if(!root.visible)return;
      sun.update(time, dusk, wet);
      passers.move(time,cam);
      fleet.move(time, wet, cam);
      for(const mesh of detailSets) {
        const set = mesh.geometry;
        // Mobile meshes use hull-space geometry. Their enclosing sphere
        // stays valid through a yaw change, unlike the local bounding box.
        const far = mesh.userData.mobileHull ?
          at.copy(cam.position).sub(mesh.position).lengthSq() > (mobile ? 29*29 : 53*53) :
          set.boundingBox!.distanceToPoint(cam.position) > (mesh.userData.near ?? (mobile ? 64 : 105));
        set.setDrawRange(0,far ? set.userData.basicCount : Infinity);
      }
      edge.update(cam);
      beach.update(cam);
      lights.update(dusk);
    },
    dispose() {
      root.removeFromParent();
      root.traverse(node => { if (node instanceof T.Mesh) node.geometry.dispose(); });
      trees.dispose();
      lights.dispose();
      edge.dispose();
      beach.dispose();
      foam.dispose();
      passers.dispose();
      fleet.dispose();
      shadow?.dispose();
      dockShadow?.dispose();
      sun.dispose();
    },
  };
}
