import * as T from 'three';
import { edge, type Valley } from './data';
import type { Part } from '../city';
import { Yard } from './puebla';
import { furnish, type Spray } from './avenidas-acabados';

export const glazing = 21, folded = 22, slats = 23, macadam = 24;
export type Pose = { x: number; z: number; yaw: number };

export function surveyed(data: Valley, tile: number, id: number, side: number) {
  const row = data.tiles[tile]?.[0].find(r => r[4] === id);
  if (!row) return;
  return { ...edge(row, side, (side + 1) % row[5][0]), id };
}

export function fixture(origin: Pose, x: number, z: number, w: number, d: number, h: number, turn = 0): Part {
  const c = Math.cos(origin.yaw), s = Math.sin(origin.yaw);
  return {
    x: origin.x + c * x + s * z, z: origin.z - s * x + c * z, y: h * .5, w, h, d,
    ry: origin.yaw + turn, fixed: true, color: '#505559', surface: 'steel',
  };
}

export function groupAt(name: string, origin: Pose, shell?: number) {
  const g = new T.Group();
  g.position.set(origin.x, 0, origin.z);
  g.rotation.y = origin.yaw;
  g.name = name;
  if (shell !== undefined) g.userData.shellId = shell;
  return g;
}

// Keep wet-pavement lighting and the existing street clock. Metal ribs
// smaller than a pixel fade to the sheet colour instead of shimmering.
export function bake(g: T.Group, f: Yard, shrubs: Spray[], canopy: T.Texture, mobile: boolean) {
  furnish(g, f, shrubs, canopy, mobile);
  const mesh = g.getObjectByName('Alcorques y mobiliario') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  mesh.name = g.name + ' · obra';
  const mat = mesh.material;
  const previous = mat.onBeforeCompile;
  mat.customProgramCacheKey = () => 'vega-cabrillas-frentes-1';
  mat.onBeforeCompile = (shader, renderer) => {
    previous.call(mat, shader, renderer);
    shader.fragmentShader = shader.fragmentShader.replace('#include <lights_physical_fragment>', `
      if(layer==21){
        float grazing=1.-clamp(abs(dot(normal,normalize(vViewPosition))),0.,1.);
        grazing*=grazing;
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.55,.68),.085+.43*grazing);
        roughnessFactor=.22;
        totalEmissiveRadiance+=vec3(.185,.113,.051)*avenueTime.y*step(.61,kiln(floor(streetPoint.xy*.47)));
      }else if(layer==22||layer==23){
        float rib=layer==22?(streetPoint.x+streetPoint.z)*5.35:streetPoint.y*4.68;
        float phase=fract(rib);
        float relief=smoothstep(.03,.13,phase)-smoothstep(.15,.43,phase);
        float fineRib=1.-smoothstep(.18,.67,fwidth(rib));
        diffuseColor.rgb*=1.+fineRib*(.07-.31*relief);
        roughnessFactor=.62;
      }else if(layer==24){
        float grit=kiln(floor(streetPoint.xz*87.))-.5;
        diffuseColor.rgb*=1.+.139*grit*(1.-smoothstep(.25,1.3,fwidth(streetPoint.x*87.)));
      }
      #include <lights_physical_fragment>
    `);
  };
}

export function board(
  group: T.Group, x: number, y: number, z: number, w: number, h: number,
  paint: (ctx: CanvasRenderingContext2D) => void,
) {
  if (typeof document === 'undefined') return;
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 256;
  const ctx = canvas.getContext('2d');
  if (!ctx) return;
  paint(ctx);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const face = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshLambertMaterial({ map, alphaTest: .39 }));
  face.name = group.name + ' · letras';
  face.position.set(x, y, z);
  group.add(face);
}
