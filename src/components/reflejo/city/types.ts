import type { HarbourSteel } from './hoist-mesh';
import type { Tilework } from './tilework';
import type { Repair } from './repair-mesh';
import type { Shell } from './shipwright';
import type { HarbourShape } from './harbour-mesh';
import type { Foundry } from './foundry';
import type { StreetMesh } from './street-mesh';
import type { Pattern } from './drapery';
import type { CraneId } from './cranes';
import type { Ironwork } from './ironwork';
import type { Coachwork } from './coachwork';

export type Surface =
  | 'lime' | 'stone' | 'brick' | 'wood' | 'steel' | 'glass' | 'gold' | 'slate'
  | 'cloth' | 'plant' | 'rubber' | 'light' | 'tile';

export type SurfaceMap =
  | 'cal'|'plaza'|'ladrillo'|'calzada'|'roble'|'acero'|'losa'|'teja'|'adoquin'
  | 'azulejo'|'tela'|'cubierta'|'corteza'|'corcho'|'granito'|'bronce'|'esmalte';

export type Part = {
  x: number; y: number; z: number;
  w: number; h: number; d: number;
  color: string;
  surface: Surface;
  /** Yields to vehicles on contact. Zero uses the part's existing damage ID. */
  breakaway?: number;
  map?: SurfaceMap;
  automobile?: 'school'|'kuga'|'occasion'|'motorcycle';
  /** Zero-based service slot: 0–4 buses, 5–12 district cars, 13–31 town cars. */
  traffic?: number;
  /** Chassis ID for movable members of one vehicle. */
  carrier?: number;
  /** Visibility hint for purely ornamental geometry. The host still collides. */
  detail?: 'near'|'medium'|'far';
  serif?: boolean;
  shape?: 'box' | 'cylinder' | 'disc' | 'sphere' | 'cone' | 'dome' | 'wedge' | 'moto-frame' | 'moto-fork' | 'moto-stand' | Coachwork | Ironwork | Pattern | StreetMesh | Foundry | HarbourShape | Shell | Repair | Tilework | HarbourSteel | import('../scenery').Artifact | import('./alto-mesh').AltoShape | import('./town/cuts').PalaceCut | import('./town/copper').Metalwork | import('../poniente/types').WestShape | import('./extensions/stone').Workpiece | import('./extensions/roots').Herbarium | import('./extensions/dock-mesh').DockProfile;
  rx?: number; ry?: number; rz?: number;
  solid?: boolean;
  /** Rise in metres. Straight flights ascend along local -Z. */
  tread?: number;
  /** Physical top plane follows the local roll of this roof panel. */
  roof?: true;
  /** Vertical climbing line in place of a rigid obstacle. */
  rope?: true;
  canvas?: 'sheet'|'hem';
  /** Run of an annular tread, measured inward from its outer radius. */
  annulus?: number;
  fixed?: boolean;
  text?: string;
  brand?: string;
  /** One address marker per storefront, shared with the interaction ray. */
  entrance?: true;
  decal?: true;
  showroom?:{project:string;slot?:number;side?:'front'|'back'|'left'|'right'};
  ink?: string;
  group?: string;
  screen?: boolean;
  opaque?: boolean;
  crane?: CraneId;
  control?: CraneId;
  /** Controls are independent from the counterweight and slew pivot. */
  lever?: CraneId;
  lift?: 'magnet' | 'cable';
  hook?: true;
  foliage?: 'orange'|'cypress'|'palm'|'bush'|'pot'|'vine'|'pinar'|'jara';
  /** World-space trim that follows its physical host without a separate ID. */
  extra?: Part[];
  /** Articulated details only; base transform is always the authored one. */
  motion?: {
    pivot:[number,number,number];
    axis:'x'|'y'|'z';
    rate:number;
    swing?:number;
    phase?:number;
  };
};

export type Place = {
  id: string;
  name: string;
  zone: string;
  railTime?: string;
  x: number;
  z: number;
  yaw: number;
  y?: number;
  project?: string;
  hint: string;
};

export type City = { parts: Part[]; places: Place[] };
