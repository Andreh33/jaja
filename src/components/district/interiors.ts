import type { Group } from 'three';
import type { Workshop } from './studio';
import { collections } from './interiors-fashion';
import { restaurant } from './interiors-food';
import { salon } from './interiors-salon';

/** Detailed fixtures are positioned relative to the centre of each shop's floor. */
export function boutique(s: Workshop, p: Group, id: string) {
  const fixtures = s.group(p);
  fixtures.name = 'Interior · ' + id;
  if (id === 'jdc-gallery' || id === 'los-leones-nuptiae') collections(s, fixtures, id);
  if (id === 'my-special-hair') salon(s, fixtures, id);
  if (id === 'gigantes-street-food') restaurant(s, fixtures, id);
}
