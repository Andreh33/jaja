import type { Shell } from './data';
import type { Front, Part } from './facades';

// Colón, facing north. The projecting bays, corner splays and set-back
// attics are separate parcels in the base map. Add only the visible portion
// of those returns, never a new address, doorway or collision volume.
const additional: Record<number, number[]> = {
  5997: [0], 5998: [1], 5941: [1], 7041: [1],
  7062: [11], 6018: [2], 7115: [2], 7117: [0, 2, 7, 9, 11, 13],
};
export function colonEdges(row: Shell): Shell[8] {
  const extra = additional[row[4]];
  if (!extra) return row[8];
  const result = row[8].slice();
  for (const i of extra)
    if (i < row[5][0] && !result.some(([face]) => i === face)) result.push([i, -1]);
  return result;
}

const chalk = 0xf2eee5, vanilla = 0xead9b9, sandstone = 0xce945c, salmon = 0xe6a28d,
  red = 0xb2342b, oxblood = 0x802d39, graphite = 0x292c30, black = 0x1d2123,
  aluminium = 0xbcbeb6, cobalt = 0x18448b, pine = 0x305846, clay = 0xb9694a;
const plaster = 1, plinth = 2, brick = 3, shutter = 4, pane = 6, gate = 8, iron = 9,
  cloth = 10, metal = 13, stone = 15, foyer = 19, screen = 22, light = 27,
  lacquer = 28, reflection = 30;
type Style = {
  edges: number[];
  paint: number;
  masonry?: boolean;
  awning?: number;
  balconies?: 'glass' | 'white' | 'black';
};
const blocks: Record<number, Style> = {
  // Orense, Pedro de Alvarado and Granada. The three existing shop signs
  // and awnings are in the street batch (colon-frentes).
  5997: { edges: [0], paint: chalk, balconies: 'glass' },
  5998: { edges: [1], paint: chalk, balconies: 'glass' },
  5941: { edges: [1], paint: vanilla },
  7040: { edges: [9], paint: chalk, balconies: 'black' },
  7041: { edges: [1], paint: chalk },
  6011: { edges: [1], paint: 0xf1dfbf, balconies: 'black' },
  // González del Viejo has an authored facade at 5054:0. These are the
  // separate ochre upper floors and shop windows farther up the avenue.
  5054: { edges: [17, 18], paint: 0xcf9863, balconies: 'black' },
  6016: { edges: [0], paint: clay, masonry: true },
  6014: { edges: [2, 3], paint: salmon },
  6021: { edges: [0, 7], paint: sandstone, awning: vanilla, balconies: 'black' },
  7062: { edges: [11, 12, 13], paint: 0xe9a78f },
  6018: { edges: [1, 2], paint: chalk, balconies: 'black' },
  6017: { edges: [1, 2], paint: 0xf1daba, awning: oxblood, balconies: 'black' },
  7067: { edges: [1], paint: clay, masonry: true },
  7068: { edges: [7], paint: 0xa6573c, masonry: true },
  7071: { edges: [0], paint: 0xf1d5bc },
  // Juan de Austria. The small returns wrap around the white corner under
  // the exposed red brick of the taller, recessed residential building.
  6061: { edges: [1], paint: 0xb86555, awning: vanilla, balconies: 'white' },
  6058: { edges: [1, 2], paint: clay, masonry: true, awning: pine, balconies: 'white' },
  6056: { edges: [5], paint: 0xb26448, masonry: true, awning: pine, balconies: 'white' },
  7066: { edges: [1], paint: 0xddc69f },
  7064: { edges: [6, 7, 8], paint: 0xddc69f },
  7114: { edges: [2], paint: chalk },
  7115: { edges: [2], paint: chalk },
  7116: { edges: [1], paint: chalk },
  7117: { edges: [0, 2, 7, 9, 11, 13], paint: 0xb9684a, masonry: true },
};

export function colonPaint(id: number) {
  const block = blocks[id];
  if (block) return { col: block.paint, brick: !!block.masonry };
}

// Use the district's instanced materials and shared lettering atlas. All
// depths are measured to the outermost face of the part in facade space.
export function colonFacade(f: Front, mobile: boolean): Part[] | undefined {
  const { shellId: id, edgeId: edge, w, h } = f;
  if (id === undefined || edge === undefined || f.project || f.place) return;
  const style = blocks[id];
  if (!style?.edges.includes(edge)) return;
  const parts: Part[] = [];
  function put(x: number, y: number, z: number, width: number, height: number,
    d: number, colour: number, code: number, rz = 0) {
    const seed = .053 + .86 * Math.abs(Math.sin(x * 13.11 + y * 1.733 + f.seed));
    const p: Part = { x, y, z, w: width, h: height, d, colour, code, seed, rz,
      rx: 0, bottom: .795, top: 1.015 };
    parts.push(p);
    return p;
  }
  const band = (y: number, z: number, height: number, col: number, code = stone) =>
    put(0, y, z, w, height, z - .02, col, code);
  const letter = (text: string, x: number, y: number, z: number, width: number,
    height: number, font: NonNullable<Part['label']>['style'] = 'vigara') => {
    put(x, y, z, width, height, 0, chalk, 0).label = { text, style: font };
  };
  const splay = id === 7117 || id === 5998 || id === 7041;
  const shop = id === 5997 || id === 5941;
  const school = id === 6016;
  const tinted = id === 7064 || id === 7066;
  const entry = id === 7067 || id === 7068;
  const wings = id === 7114 || id === 7115 || id === 7116;
  const start = id === 5998 ? 9.93 : id === 7041 ? 9.44 : id === 7117 ? 3.82 : shop ? 3.68 : 0;
  if (start >= h - .24) return parts;
  const base = shop || splay ? start : f.floors === 1 ? h : Math.min(3.59, h / f.floors + .271);
  const floors = splay ? id === 7117 ? 2 : 1 : f.floors - 1;
  const rise = (h - base) / Math.max(1, floors);
  put(0, (h + start) / 2, .041, w, h - start, .034, style.paint, style.masonry ? brick : plaster);
  band(h - .091, .203, .18, chalk);
  band(h - .196, .16, .035, aluminium, metal);

  function shade(x: number, y: number, width: number, depth: number, fall: number, col: number) {
    const lip = y - fall;
    put(x, y, .225, width + .047, .097, .185, chalk, metal);
    const sheet = put(x, y - fall / 2, .179 + depth / 2, width, Math.hypot(fall, depth),
      0, col, cloth);
    sheet.rx = -Math.atan2(depth, fall);
    sheet.seed = .25;
    put(x, lip - .073, .179 + depth, width, .152, 0, col, cloth).seed = .25;
    put(x, lip, .192 + depth, width, .025, .024, chalk, metal);
    if (!mobile) for (const s of [-1, 1]) {
      const arm = put(x + s * (width / 2 - .036), lip - .163, .166 + depth / 2,
        .026, Math.hypot(depth, .323), .031, aluminium, metal);
      arm.rx = Math.atan2(depth, .323);
    }
  }
  function balcony(x: number, y: number, width: number, full: boolean) {
    const clear = style.balconies === 'glass';
    const color = clear ? aluminium : style.balconies === 'black' ? black : chalk;
    const front = clear ? 1.023 : full ? .832 : .51;
    put(x, y, front, width, .14, front - .023, chalk, stone);
    put(x, y - .091, front - .082, width - .075, .051, front - .136, 0xb9a892, plinth);
    for (const u of [-1, 1]) {
      put(x + u * (width - .047) / 2, y + .567, front - .031, .036, .964, .038, color, iron);
      put(x + u * (width - .047) / 2, y + 1.042, front - .031, .045, .045, front - .105, color, iron);
    }
    for (const a of [.123, 1.046])
      put(x, y + a, front, width, .047, .053, color, metal);
    if (clear) {
      put(x, y + .58, front - .031, width - .086, .895, 0, 0x71a1ab, reflection);
      const count = Math.ceil(width / 1.502);
      for (let k = 1; k < count; k++)
        put(x + width * (k / count - .5), y + .58, front, .021, .881, .031, color, metal);
    } else {
      put(x, y + .578, front - .024, width - .055, .909, 0, color, screen);
      put(x, y + .916, front, width, .023, .034, color, iron);
      if (full) for (const d of [-.25, 0, .25])
        put(x + d * width, y + .58, front, .041, .946, .052, color, iron);
    }
  }
  function windowBay(x: number, floor: number, width: number, balconyDoor: boolean) {
    const sill = floor + (balconyDoor ? .086 : .794);
    const top = floor + Math.min(rise - .421, 2.45), height = top - sill;
    if (height < .38) return;
    const y = (top + sill) / 2;
    const frame = style.masonry ? 0x563832 : chalk;
    put(x, y, .088, width + .097, height + .117, .057, frame, metal);
    const glass = put(x, y, .097, width, height, 0, tinted ? 0x528e92 : frame, tinted ? lacquer : pane);
    if (tinted) glass.seed = .31;
    if (width > 1.28) put(x, y, .115, .039, height, .028, frame, metal);
    put(x, sill - .063, .197, width + .181, .082, .156, chalk, stone);
    if (tinted) return;
    const blind = height * (.08 + .229 * Math.abs(Math.sin(x * 2.327 + y * 1.144)));
    put(x, top - blind / 2, .127, width, blind, .041, chalk, shutter);
    if (!mobile) for (const s of [-1, 1])
      put(x + s * (width / 2 + .027), y, .151, .048, height + .083, .064, frame, metal);
    if (school || id === 7040 && !balconyDoor)
      put(x, y, .163, width, height, 0, black, screen);
  }
  const full = style.balconies === 'glass' || style.balconies === 'white';
  const count = Math.max(1, Math.round(w / (tinted ? 2.396 : 3.292)));
  const pitch = (w - .392) / count;
  for (let level = 0; level < floors; level++) {
    const y = base + level * rise;
    band(y + .011, .16, .137, tinted ? vanilla : chalk);
    if (tinted) band(y + .326, .126, .507, 0xc3aa82);
    if (full) balcony(0, y + .029, w - .278, true);
    for (let j = 0; j < count; j++) {
      // The adjacent white bay of 7116 masks this lower opening.
      if (id === 7117 && edge === 2 && !level && !j) continue;
      const x = pitch * (j + .5 - count / 2);
      const door = full || style.balconies === 'black' && (id === 6018 || (j + level) % 3 !== 1);
      const width = Math.min(tinted ? 2.36 : 1.84, pitch * (tinted ? .88 : door ? .604 : .49));
      windowBay(x, y + .077, width, door);
      if (door && !full) balcony(x, y + .059, width + .426, false);
      if (style.awning && (full || (j + level) % 3 !== 0))
        shade(x, y + Math.min(rise - .29, 2.669), pitch * (full ? .962 : .783),
          full ? 1.116 : .842, .39 + .27 * Math.abs(Math.sin(level + j * 2)), style.awning);
    }
  }
  if (shop || splay) return parts;

  function lattice(x: number, y: number, width: number, height: number) {
    // Scissor grilles have a row of pinned X-shaped steel leaves.
    const count = Math.max(2, Math.round(width / (mobile ? .619 : .427)));
    const dx = width / count, dy = height / 2;
    for (let j = 0; j < count; j++) {
      const u = x + dx * (j + .5 - count / 2);
      for (const s of [-1, 1]) for (const t of [-1, 1])
        put(u, y + dy * s / 2, .203 + t * .009, .023, Math.hypot(dx, dy),
          0, aluminium, iron, t * Math.atan2(dx, dy));
      if (!mobile) put(u, y, .211, .036, height, 0, aluminium, iron);
    }
  }
  function storefront(u: number, span: number, color: number) {
    const n = Math.max(1, Math.round(span / 2.863)), step = (span - .168) / n;
    const top = Math.min(2.542, base - .741);
    for (let j = 0; j < n; j++) {
      const x = u + step * (j + .5 - n / 2), width = step - .115;
      const sill = j === 0 || wings ? .111 : .328;
      const y = (sill + top) / 2, height = top - sill;
      put(x, y, .114, width, height, .086, color, metal);
      put(x, y, .122, width - .122, height - .097, 0,
        tinted ? 0x63989a : color, tinted ? lacquer : foyer).seed = .276;
      put(x, y, .148, .048, height, .042, color, metal);
      put(x, top - .369, .151, width, .047, .049, color, metal);
      if (id === 6061) lattice(x, y, width, height);
      else if (j === 0) for (const s of [-1, 1])
        put(x + .109 * s, 1.153, .178, .027, .483, .049, aluminium, metal);
    }
  }

  const bar = id === 6021 && edge === 7;
  const tobacco = id === 6018;
  const winner = id === 6011;
  const versus = id === 7062 && edge === 12;
  const clearance = f.threshold ? 1.074 : .114;
  const width = w / 2 - .119 - clearance;
  const center = clearance + width / 2;
  band(.204, .087, .4, tinted ? 0xaf9671 : 0x938778, plinth);
  if (id === 7071) {
    // Keep the existing central opening and both ends of this boundary.
    // The palms are in the pavement strip in front of this wall.
    band(.414, .14, .735, salmon, plaster);
    band(.81, .173, .061, vanilla);
    band(h - .329, .15, .197, salmon, plaster);
    for (const s of [-1, 1]) for (const x of [.929, w * .304, w * .5 - .144]) {
      put(s * x, h * .497, .219, .227, h - .238, .183, salmon, plaster);
      put(s * x, h - .172, .276, .285, .127, .234, chalk, stone);
    }
    return parts;
  }
  if (school || entry) {
    // The upper brickwork and downpipes continue above the roller gates.
    const n = Math.max(1, Math.round(w / 3.81));
    const step = (w - .328) / n;
    for (let j = 0; j < n; j++) {
      const x = step * (j + .5 - n / 2);
      const panel = step - .31;
      const top = Math.min(2.755, base - .383);
      put(x, top / 2, .109, panel, top, .082, black, iron);
      put(x, top / 2, .118, panel - .146, top - .105, 0, school ? graphite : cobalt, gate);
      put(x, top, .19, panel + .136, .111, .155, aluminium, stone);
      if (school) put(x, top * .577, .127, panel - .188, top * .666, 0, black, screen);
      else if (!mobile) for (let i = 0; i < 4; i++)
        put(x + (.32 + .115 * i) * panel - .496 * panel, top - .367, .146, .211, .143,
          .023, 0x426273, lacquer).seed = .17;
    }
    return parts;
  }
  if (w < 4.99 || !f.threshold && !versus && !tobacco) storefront(0, w, tinted ? chalk : graphite);
  else for (const s of [-1, 1]) storefront(s * center, width, graphite);
  if (tinted) {
    band(base - .446, .184, .547, 0xc3aa82);
    band(base - .118, .211, .094, chalk);
  }
  if (winner || versus || bar || tobacco) {
    const signY = Math.min(base - .489, 3.037);
    const span = tobacco && !f.threshold ? w - .175 : Math.min(width, bar ? 10.214 : 11.714);
    const x = tobacco && !f.threshold ? 0 : (bar ? -1 : 1) * (clearance + span / 2);
    const background = winner ? 0xc12122 : versus ? 0x18181a : bar ? vanilla : red;
    put(x, signY, .268, span, .718, .235, background, metal);
    put(x, signY + .391, .351, span + .092, .072, .312, winner ? black : chalk, metal);
    put(x, signY + .346, .334, span - .095, .017, .042, chalk, light);
    const name = winner ? 'WINNER' : versus ? 'VERSUS' : bar ? 'Bar La Morena' : 'TABACOS';
    letter(name, x, signY, .28, Math.min(span - .325, bar ? 5.113 : 3.95), .589,
      bar ? 'cafe' : tobacco ? 'gold' : 'vigara');
    if (winner || versus) for (const s of [-1, 1]) {
      const u = x + s * (span / 2 - .106);
      put(u, 1.388, .265, .212, 2.582, .232, black, metal);
      for (let j = 0; j < 3; j++)
        put(x + s * (span / 2 - .341 - j * .343), signY, .277, .146, .691, 0,
          winner ? black : chalk, metal, -.428);
      put(x, signY + s * .321, .29, span, .034, .04, winner ? black : chalk, metal);
    }
    if (bar) for (const s of [-1, 1])
      shade(x + s * span / 4, signY - .303, span / 2 - .027, 1.483, .352, vanilla);
  }
  return parts;
}
