import { viaduct } from './alto-aqueduct';
import { bazaar } from './alto-market';
import { roofs } from './alto-homes';
import { furnaces } from './alto-kilns';
import { courts, gardens } from './alto-gardens';
import { cistern } from './alto-cistern';
import { theatre } from './alto-theatre';
import { cove } from './alto-beach';
import type { Frame } from './kit';

/** Distrito oriental, junto a la glorieta de la dársena. */
export function parcours(city: Frame): void {
  cistern(city);
  viaduct(city);
  bazaar(city);
  roofs(city);
  furnaces(city);
  courts(city);
  gardens(city);
  theatre(city);
  cove(city);
  city.at(188, 0, -76, 3).visit('parkour', 'Los Altos', 'Levante', 'Sube por las cubiertas y descubre los jardines altos.', undefined, 0, 0);
}
