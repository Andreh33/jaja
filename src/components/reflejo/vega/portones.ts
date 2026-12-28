// Street-facing service gates use an existing ground-floor bay. Count the
// bays outwards from the playable entrance on each side. Zero is a pair,
// one on each side. Matching the face keeps the return of a corner intact.
export type Carriage = {
  colour: number;
  leaf: 'rib' | 'roller' | 'plank' | 'chevron';
};

const plates: Partial<Record<number, Carriage & { face: number; bay: number }>> = {
  // Montijo, from the double gates at M10 to the grey casing at M52.
  8635: { face: 13, bay: -2, colour: 0x8b8b8b, leaf: 'roller' },
  8563: { face: 6, bay: 0, colour: 0x6b6967, leaf: 'rib' },
  9792: { face: 2, bay: 1, colour: 0x272729, leaf: 'rib' },
  9866: { face: 1, bay: -1, colour: 0x304137, leaf: 'rib' },
  7873: { face: 0, bay: 1, colour: 0xf2eee7, leaf: 'rib' },
  5120: { face: 3, bay: 1, colour: 0x815a43, leaf: 'rib' },
  11259: { face: 0, bay: 1, colour: 0x315745, leaf: 'rib' },
  3140: { face: 3, bay: 1, colour: 0x59514f, leaf: 'rib' },
  11912: { face: 1, bay: 1, colour: 0x864522, leaf: 'plank' },
  5448: { face: 3, bay: -1, colour: 0x9ba3a9, leaf: 'rib' },
  // Puebla, including the green and red folded steel at P52 and P56.
  18198: { face: 4, bay: -2, colour: 0x346039, leaf: 'roller' },
  15753: { face: 2, bay: 1, colour: 0x31322d, leaf: 'rib' },
  16852: { face: 3, bay: 2, colour: 0x30402a, leaf: 'rib' },
  18281: { face: 1, bay: 2, colour: 0x8d4a2d, leaf: 'plank' },
  16203: { face: 10, bay: -1, colour: 0x8d9597, leaf: 'rib' },
  18535: { face: 1, bay: 1, colour: 0xf5f2e8, leaf: 'rib' },
  17961: { face: 0, bay: -1, colour: 0x573533, leaf: 'rib' },
  16105: { face: 1, bay: 1, colour: 0x383737, leaf: 'roller' },
  15693: { face: 1, bay: 1, colour: 0x464c55, leaf: 'roller' },
  17469: { face: 5, bay: 1, colour: 0x373533, leaf: 'roller' },
  18256: { face: 1, bay: -1, colour: 0xf2ede7, leaf: 'roller' },
  16160: { face: 0, bay: 0, colour: 0x486941, leaf: 'chevron' },
  16295: { face: 3, bay: 1, colour: 0x94908a, leaf: 'rib' },
  17867: { face: 3, bay: -1, colour: 0x95372d, leaf: 'chevron' },
  18426: { face: 0, bay: -1, colour: 0xede6d6, leaf: 'roller' },
  15672: { face: 2, bay: -1, colour: 0x89532c, leaf: 'rib' },
  16983: { face: 6, bay: -1, colour: 0x504c48, leaf: 'rib' },
  17313: { face: 2, bay: 1, colour: 0x333533, leaf: 'roller' },
  15420: { face: 0, bay: 1, colour: 0xeee3d1, leaf: 'rib' },
  17981: { face: 0, bay: -1, colour: 0x30322e, leaf: 'rib' },
  17074: { face: 4, bay: -1, colour: 0x884c30, leaf: 'plank' },
};

export function carriageAt(id: number | undefined, face: number | undefined, bay: number, pitch: number) {
  const panel = id === undefined ? undefined : plates[id];
  if (!panel || panel.face !== face || pitch < 1.86) return;
  if (panel.bay === 0 ? Math.abs(bay) === 1 : bay === panel.bay) return panel;
}

// Secondary fronts have no pedestrian entrance on this face. Centre the
// closed gate on the surveyed return. Its neighbours retain their own door.
const returns: Partial<Record<number, Carriage & { face: number }>> = {
  9880: { face: 10, colour: 0x703d2a, leaf: 'roller' },
  15282: { face: 4, colour: 0x363837, leaf: 'rib' },
  15673: { face: 3, colour: 0x393635, leaf: 'rib' },
};

export function returnGate(id?: number, face?: number) {
  const panel = id === undefined ? undefined : returns[id];
  if (panel && panel.face === face) return panel;
}
