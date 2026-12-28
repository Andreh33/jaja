import type { Block, Lane, Shell, Valley } from './data';
import { edition } from './edition';
import { pedestrianStreets } from './peatonales';

// IGN PNOA-MA, EPSG:25829 (703200+x, 4308633-z). Local estimates for this
// edition only. Leave the source survey, tile membership, damage offsets and
// ordering of streets alone. Coordinates are cm on the ground, dm on the map.
const source: string = '25d0ded19cafcb';
type Anchor = [number, number, number, number];
const shifts: Anchor[] = [
  // Felipe Trigo, south of the workshops.
  [414673, -37770, 414523, -37520],
  [411837, -39350, 411706, -39150],
  [410119, -40338, 410018, -40135],
  // Align the corner of Ramón y Cajal and the two frontages of Huerta.
  [354097, -69692, 354481, -69813],
  [355740, -67162, 356080, -67162],
  // East walk of the Modesto Cabezas garden.
  [369922, -34343, 369540, -34252],
  [370883, -30566, 370477, -30566],
  [371844, -26789, 371520, -26789],
  // Short entrances at Zurbarán and Huertecilla end outside the walls.
  [368804, -41932, 370905, -42812],
  [325108, -80185, 324931, -79969],
  // Elvira Quintana at Aljucén.
  [415588, -105433, 416150, -105624],
  [414540, -108660, 415010, -108818],
  // Número 2 joins Hornos east of the shed. Last arm follows the yard front.
  [453653, -10793, 454745, -10970],
  [456209, -13598, 456634, -13312],
  [451839, -8824, 456475, -9878],
  // The missing 5 m at Cruz is a public T junction, including the crossing.
  [308410, 103686, 307921, 103680],
  [307921, 103577, 307921, 103680],
  [310932, 94707, 310932, 94690],
  // Iglesia in Puebla ends west of Emigrante, beside the workshop.
  [291444, 81149, 291286, 81149],
];

// Match the original breaks in the cadastral wall even where the facade
// was shortened. The room bitmap indexes every subsequent roof from here.
const romero = [309873,95059,308577,94977,308639,93749,309817,93854,309793,94352,311239,94457,311187,95167];
export const panelLayout = (row: Shell) =>
  edition === source && row[4] === 18327 && row[6][0] === 309803 ? romero : row[6];

const originals = new WeakMap<Valley, Valley>();
export const furnitureSurvey = (data: Valley) => originals.get(data) ?? data;
const key = (x: number, z: number) => x * 1_000_000 + z;
const moves = new Map(shifts.map(a => [key(a[0], a[1]), a]));
function road(lane: Lane): Lane {
  const [x,z,u,v] = lane;
  // At Concepción Arenal the old approach passed 60 cm from the
  // corner of parcel 9606. Project the north mouth of Antonio Rodas
  // onto the through lane (M06, OSM 89714278 and PNOA-MA).
  if(x===364100 && z===-46907 && u===364746) {
    const next=lane.slice() as Lane;
    next[0]=363750; next[1]=-46788;
    return next;
  }
  const a = moves.get(key(x,z)), b = moves.get(key(u,v));
  if (!a && !b) return lane;
  const next = lane.slice() as Lane;
  if (a) { next[0] = a[2]; next[1] = a[3]; }
  if (b) { next[2] = b[2]; next[3] = b[3]; }
  // Opposite cul-de-sacs, separated by parcel 6436.
  if (x === 326444 && z === -81853 && u === 325108) {
    next[2] = 326330; next[3] = -81734;
  }
  // The other end of this T is a through lane. Don't move its Emigrante
  // junction along with the short approach from Iglesia (OSM 91239057).
  if (x === 291444 && z === 81149 && u === 292146) {
    next[2] = 291291; next[3] = 80372;
  }
  if (x === 308192 && z === 94651 && u === 310932) next[4] = 456;
  if (x === 415588 && z === -105433 && u === 414540) next[4] = 469;
  if (x === 456209 && z === -13598) next[4] = 490;
  if (x === 453653 && z === -10793) next[4] = 462;
  if (x === 414673 && z === -37770) next[4] = 392;
  if (x === 354097 && z === -69692) next[4] = 292;
  return next;
}

function streets(data: Valley) {
  // The compiled map has fewer vertices and rounds half-decimetres either
  // way. Select by original start point, then replace the entire polyline,
  // including every adjoining approach of a moved junction.
  const paths = new Map<number, [number, number[]]>([
    // Two T junctions, offset from the neighbouring mouth of Tajo.
    [key(35280,-11348), [35932, [35280,-11348,35932,-11540,36131,-11596,36404,-11673,36470,-11692,37177,-12267]]],
    [key(36279,-11095), [36860, [36279,-11095,36323,-11114,36860,-11350,37100,-11537,37754,-12098]]],
    [key(44506,-10575), [45572, [44506,-10575,45451,-10897,45572,-10939,46283,-11189]]],
    [key(28969,8026), [29215, [28969,8026,29129,8037,29215,8043]]],
    [key(36410,-4691), [36084, [36410,-4691,36375,-4679,36084,-4580,35807,-4524]]],
    [key(28827,8556), [28955, [28827,8556,28955,8507,29070,8450,29102,8406,29123,8205,29129,8115,29129,8037]]],
    [key(41512,-3738), [41467, [41512,-3738,41452,-3752,41171,-3915,41002,-4014]]],
    [key(41012,-4034), [40948, [41002,-4014,40948,-4073]]],
    [key(35410,-6969), [35902, [35448,-6981,35608,-6716,35738,-6463,35902,-6210,35911,-6202]]],
    [key(35434,-7079), [35426, [35434,-7079,35426,-6991,35448,-6981]]],
    [key(36992,-3434), [37280, [36954,-3425,37048,-3057,37152,-2679,37280,-2301]]],
    [key(36880,-4193), [37104, [37091,-4281,37104,-4288]]],
    [key(32644,-8185), [32511, [32644,-8185,32633,-8173]]],
    [key(41559,-10543), [41454, [41615,-10562,41501,-10882,42333,-11162,42312,-11846]]],
    [key(45365,-1079), [45184, [45475,-1097,45648,-988]]],
    [key(45901,-1661), [45876, [45901,-1661,45876,-1640,45663,-1331,45475,-1097]]],
    [key(30819,9465), [31367, [30819,9465,31093,9469,31367,9476]]],
  ]);
  let split = false;
  for (const line of data.network) {
    const [,i,k,xy] = line;
    if (k > 1 || i < 0) continue;
    if(xy[0]===36410 && xy[1]===-4691 && xy[2]===36475) {
      line[3]=[36375,-4679,36475,-4279];
      continue;
    }
    const start = paths.get(key(xy[0],xy[1]));
    if (start && start[0] === xy[2]) {
      line[3] = start[1];
      if (i === 193) split = true;
    } else for (let j = 0; j < xy.length; j += 2) {
      const p = key(xy[j], xy[j + 1]);
      if (p === key(30841,10369) || p === key(30792,10358)) { xy[j] = 30792; xy[j+1] = 10368; }
      if (p === key(35410,-6969)) { xy[j] = 35448; xy[j+1] = -6981; }
      if (p === key(36992,-3434)) { xy[j] = 36954; xy[j+1] = -3425; }
      if (p === key(41559,-10543)) { xy[j] = 41615; xy[j+1] = -10562; }
      if (p === key(45365,-1079)) { xy[j] = 45475; xy[j+1] = -1097; }
    }
  }
  if (split) data.network.push([0,193,0,[32493,-7997,32283,-7852]]);
  data.streets = data.streets.map(s => s[0] === 0 && s[1] === 197 && s[2] === 4107.75
    ? [0,197,4106.62,-397.60,s[4],s[5]] : s);
}

// Puebla, Pintor Murillo between Silos and Pintor Rosales. The public
// carriageway continues across this gap (OSM 382626734, PNOA-MA). Keep
// both IGN junctions and follow the southern frontage into the slight bend.
function pintorMurillo(data: Valley) {
  const block = data.tiles[33511];
  if (!block || data.names[39] !== 'Calle Pintor Murillo' ||
      data.network.some(([t,i,,xy]) => t === 1 && i === 39 && xy[0] === 26887)) return;
  const link: Lane[] = [
    [268869,96153,265064,95751,474,0,39,1,0],
    [265064,95751,264677,95840,474,0,39,1,0],
  ];
  // Only append, after taking the survey snapshot. Existing damage slots
  // and furniture positions must stay identical even in later sectors.
  data.tiles[33511] = [block[0],block[1].concat(link)];
  const cm = [link[0][0],link[0][1]];
  let span = 0;
  for (const [x,z,u,v] of link) {
    cm.push(u,v);
    span += Math.hypot(u-x,v-z) / 100;
  }
  data.network.push([1,39,0,cm.map(p => Math.round(p/10))]);
  const index = data.streets.findIndex(([t,i]) => t === 1 && i === 39);
  if (index >= 0) {
    const [t,i,x,z,yaw,length] = data.streets[index];
    data.streets[index] = [t,i,x,z,yaw,Math.round(length + span)];
  }
}

// OSM 357058081 and the municipal diversion via Isaac Peral. Centre the
// narrow carriageway between the two cadastral fronts, keeping the through
// streets intact for the bus, traffic and their existing damage addresses.
function hipolito(data: Valley) {
  const block = data.tiles[45485], name = 'Calle Hipólito Gragera Barragán';
  if (!block || data.names.includes(name) || data.names[252] !== 'Calle Isaac Peral') return;
  const i = data.names.length;
  data.names = [...data.names,name];
  const lane: Lane = [361311,-115961,363227,-111139,310,0,i,0,0];
  data.tiles[45485] = [block[0],[...block[1],lane]];
  data.network.push([0,i,0,[36131,-11596,36323,-11114]]);
  data.streets.push([0,i,3622.69,-1135.5,-2.7634,52]);
}

// OSM 654903085. Keep the public branch visible in PNOA-MA up to the
// park path. The continuation along the fenced yard is not a through road.
function puntoLimpio(data: Valley) {
  const name = 'Calle del Punto Limpio';
  if (!data.tiles[56486] || data.names.includes(name) || data.names[110] !== 'Carretera Estación') return;
  const i = data.names.length;
  data.names = [...data.names,name];
  const xy = [454506,-108971,455645,-105942,456690,-102940,456090,-99500,
    455590,-96500,455080,-93500,454420,-89900,453550,-85089];
  const sectors = [56486,57486,57487,56487,56488,56488,56489];
  for (let j = 0; j < sectors.length; j++) {
    const id = sectors[j], k = j * 2;
    const lane: Lane = [xy[k],xy[k+1],xy[k+2],xy[k+3],477,0,i,0,0];
    const [plots,lanes] = data.tiles[id] ?? [[],[]];
    data.tiles[id] = [plots,[...lanes,lane]];
  }
  data.network.push([0,i,0,xy.map(p=>Math.round(p/10))]);
  data.streets.push([0,i,4557.15,-972.5,2.9764,245]);
}

export function alignStreets(data: Valley) {
  if (edition !== source || originals.has(data)) return;
  const tiles = { ...data.tiles };
  for (const [id, block] of Object.entries(data.tiles)) {
    const [plots, lanes] = block;
    let next: Block | undefined;
    for (let j = 0; j < lanes.length; j++) {
      if (lanes[j][5] > 1) continue;
      const moved = road(lanes[j]);
      if (moved === lanes[j]) continue;
      next ??= [plots.slice(), lanes.slice()];
      next[1][j] = moved;
    }
    const i = plots.findIndex(r => r[4] === 18327);
    if (i >= 0 && plots[i][6].every((v,j) => v === romero[j])) {
      // Only the shallow north frontage is roofed. Its former southern
      // edge coincided with the *opposite* houses across Calle el Romero.
      next ??= [plots.slice(), lanes.slice()];
      const row = plots[i].slice() as Shell;
      row[6] = [309803,94266,308617,94193,308639,93749,309817,93854,309806,94212,311239,94319,311236,94377];
      row[7] = [5,6,0,5,0,4,4,0,1,1,2,3,1,3,4];
      next[0][i] = row;
    }
    if (next) tiles[+id] = next;
  }
  originals.set(data, { ...data });
  data.tiles = tiles;
  streets(data);
  pedestrianStreets(data);
  pintorMurillo(data);
  hipolito(data);
  puntoLimpio(data);
}
