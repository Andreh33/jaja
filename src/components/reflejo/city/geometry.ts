import { altoMesh } from './alto-mesh';
import { bronzeWork } from './town/copper';
import { westSculpt } from '../poniente/mesh';
import { dockSculpt } from './extensions/dock-mesh';
import { specimen } from './extensions/roots';
import { chiselled } from './extensions/stone';
import { marble } from './town/cuts';
import { artifact } from '../scenery';
import { harbourSteel } from './hoist-mesh';
import { tilework } from './tilework';
import { repair } from './repair-mesh';
import { shipwright } from './shipwright';
import { harbourMesh } from './harbour-mesh';
import { foundry } from './foundry';
import { streetSculpt } from './street-mesh';
import { fittings } from './drapery';
import type { BufferGeometry } from 'three';
import type { Part } from './types';
import { ironwork } from './ironwork';
import { coachwork } from './panels';

export function sculpt(shape: NonNullable<Part['shape']>): BufferGeometry | undefined {
  return (
    coachwork(shape) ??
    ironwork(shape) ??
    fittings(shape) ??
    streetSculpt(shape) ??
    foundry(shape) ??
    harbourMesh(shape) ??
    shipwright(shape) ??
    repair(shape) ??
    tilework(shape) ??
    harbourSteel(shape) ??
    altoMesh(shape) ??
    bronzeWork(shape) ??
    westSculpt(shape) ??
    chiselled(shape) ??
    specimen(shape) ??
    dockSculpt(shape) ??
    marble(shape) ??
    artifact(shape)
  );
}
