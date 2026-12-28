import type { Front } from './facades';
import type { Bay } from './fracture';

// Choose once per cadastral shell. The distant mass, close-up fronts, side
// elevations and broken pieces must agree even if they stream independently.
export type DoorHead = 'arch' | 'segment' | 'hood' | 'crown';

type Coat = {
  col: number;
  base: number;
  groundCoat?: number;
  skirt: 'wash' | 'granite' | 'rubble' | 'ceramic' | 'brick' | 'checker' | 'mosaic';
  trim?: number;
  gate?: number;
  blind?: number;
  iron?: number;
  frieze?: 'diamond' | 'lattice';
  head?: DoorHead;
  clad?: boolean;
  brick?: boolean;
  stone?: boolean;
};

const chalk: Coat = { col: 0xf3f1ea, base: 0x9a9892, skirt: 'granite' };
const slate: Coat = { col: 0xf1f0eb, base: 0x686b70, skirt: 'wash', trim: 0x5d6169 };
const sand: Coat = { col: 0xeee2cf, base: 0x766a62, skirt: 'granite', trim: 0xaca092 };
const pebble: Coat = { col: 0xefe9dc, base: 0xb9a892, skirt: 'rubble', gate: 0x303636 };
const wheat: Coat = { col: 0xeec296, base: 0x938683, skirt: 'granite', trim: 0xf6e3ba, gate: 0x393030 };
const cream: Coat = { col: 0xefe1c9, base: 0xc3ac98, skirt: 'granite', trim: 0xc99c6b };
const exposed: Coat = { col: 0xb66b51, base: 0xa9998c, skirt: 'granite', trim: 0xebe1ca, brick: true };
const clay: Coat = { col: 0xeee9e2, base: 0xac5035, skirt: 'brick', trim: 0xa4482d };
const rose: Coat = { col: 0xf5f2e9, base: 0xa28072, skirt: 'ceramic', trim: 0xece7da };
const biscuit: Coat = { col: 0xe8d3b1, base: 0x90685d, skirt: 'ceramic', trim: 0xb38468 };
const ochre: Coat = { col: 0xf3eddc, base: 0xbf7751, skirt: 'ceramic', trim: 0xd8a24e };
const fieldstone: Coat = { col: 0xe4c6a3, base: 0xc59d68, skirt: 'rubble', trim: 0xb47153, gate: 0x305739 };
const white: Coat = { col: 0xf3f0e9, base: 0x9c978f, skirt: 'wash', gate: 0x3c5143 };
const cork: Coat = { col: 0xead8bf, base: 0x998474, skirt: 'mosaic', trim: 0x918c89, iron: 0x272731 };
const blush: Coat = { col: 0xeecab0, base: 0x534239, skirt: 'wash', trim: 0xf0edde, blind: 0x8eaa76, iron: 0x384438 };
const russet: Coat = { col: 0xf4ebd9, base: 0xc07b58, skirt: 'checker', trim: 0xb46a48 };
const lozenge: Coat = { col: 0xeee1cd, base: 0xa39e98, skirt: 'granite', trim: 0x978e84, frieze: 'diamond', iron: 0x343032 };
const lattice: Coat = { col: 0xe8c999, base: 0xba8969, skirt: 'ceramic', trim: 0xc9845d, frieze: 'lattice' };

// Material landmarks from the local street survey. The keys identify
// existing shells, with no change to the openings or their use.
const observed: Partial<Record<number, Coat>> = {
  // Montijo · Zurbarán, Luis Chamizo, Teide, José Alarcón and Reyes Católicos.
  9634: slate,
  7401: wheat,
  8101: { ...sand, base: 0x544e4f, trim: 0x645b5c },
  8062: { ...white, base: 0x44567c, trim: 0x394977 },
  6522: cream,
  8359: { ...white, base: 0x8e969f, gate: 0x704638 },
  8365: wheat,
  // Hernán Cortés, Travesía and Santa Ana.
  10360: { ...cork, frieze: 'diamond', gate: 0x28272f },
  12382: { ...cork, col: 0xf3f0e7, gate: 0x91a7af },
  9964: blush,
  // Carreras and Elvira Quintana. Their blind returns have separate coats.
  9027: { ...white, base: 0x395886 },
  12687: { ...chalk, gate: 0x282b2a },
  12686: chalk,
  12948: { ...chalk, base: 0x818386, trim: 0xeee9df, iron: 0x252928 },
  // Diego Caballero · the corner and its return overlook the tree walk.
  9586: { ...white, base: 0x918a87, trim: 0xcbbba4 },
  9588: { ...white, base: 0x918a87, trim: 0xcbbba4, iron: 0x28292b, blind: 0xe7e6df },
  9585: { ...white, base: 0x918a87, trim: 0xcbbba4 },
  // Puebla · Silos, San Juan, Marqués de la Vega, Luna and Guadiana.
  15462: { ...cream, col: 0xc4734c, trim: 0xe9d9bc, gate: 0x342c28 },
  18198: { ...fieldstone, head: 'segment' },
  17587: rose,
  17589: clay,
  15516: { ...rose, base: 0x674f44 },
  15518: { ...white, base: 0x377966, trim: 0x3d7c6d },
  15405: { ...pebble, base: 0x997e55 },
  15407: biscuit,
  // María Auxiliadora, Emigrante, Conde Vallellano and Badajoz.
  17296: russet,
  17300: russet,
  17784: lattice,
  17787: lattice,
  17469: { ...lozenge, head: 'arch' },
  16890: clay,
  16889: { ...pebble, base: 0xc6966c, trim: 0xc6966c },
  16239: { ...pebble, col: 0xe0c7a2, base: 0xe0c7a2, stone: true },
  // José Manuel Carrasco, Pablo Neruda and Pintor Murillo.
  18190: { ...chalk, base: 0x78797b },
  16545: { ...rose, base: 0xb65a41, trim: 0xac5035 },
  16604: { ...clay, col: 0xf1dfbc, base: 0xcf9169, trim: 0xc98d72, gate: 0x9a623b, blind: 0x36563d, iron: 0x293830 },
  15460: { ...sand, col: 0xd8875b, trim: 0xf0e9dd, gate: 0x52654d },
  15464: { ...chalk, col: 0xd8875b, gate: 0x52654d },
  15445: { ...white, col: 0xc47654, groundCoat: 0xb93539, base: 0x858587, trim: 0xf6ede5, blind: 0xe7e2db, iron: 0x26262a },
  15442: { ...cream, trim: 0xd8ae6d },
  // Rosario · the bank opposite the side entrance of the church.
  17018: { ...chalk, col: 0xeee4d6, base: 0x858889, trim: 0xf6f2e8, blind: 0xe7e6e2, iron: 0x272825 },

  // Street survey, ordered by observation point in Montijo (M) and Puebla (P).
  // Each selection shares a full finish with nearby houses. The exceptions
  // are the observed paint, reveal stone, window ironwork and door head.
  // M03 – M13
  8636: { ...chalk, base: 0xbaa692, trim: 0xfff9eb, gate: 0x723e27, iron: 0x272629, head: 'crown' },
  8635: { ...chalk, col: 0xede5d3 },
  9165: { ...chalk, col: 0xe9bf78, base: 0xe1d2b2 },
  9169: { ...chalk, col: 0xedd7aa, base: 0xabaaa3 },
  8305: { ...cream, base: 0xab9c8b, trim: 0xddd4c5, iron: 0x484744 },
  8302: { ...white, base: 0xbab8aa },
  8565: { ...chalk, base: 0xc4b8aa, trim: 0xe2dfd3, gate: 0x343632 },
  8563: { ...chalk, base: 0xc2b19b, trim: 0xd6ccbb, gate: 0x292821, head: 'arch' },
  8462: { ...chalk, base: 0x85878a, gate: 0x272a28, iron: 0x262929 },
  8460: { ...cream, col: 0xedeae3, trim: 0xb3a286, iron: 0x262929 },
  10113: { ...clay, base: 0xbb7052, trim: 0xbd704e, iron: 0x303131, head: 'segment' },
  10210: { ...white, col: 0xe3b761, base: 0xa64c37, trim: 0xf7f3e8, iron: 0x292b28 },
  6530: { ...white, base: 0x486b88 },
  // M14 – M23
  9792: { ...chalk, base: 0xb4a28d, gate: 0x272729 },
  9866: { ...chalk, base: 0xb4a28d, gate: 0x304137 },
  7222: { ...white, base: 0xb9b5ad, gate: 0x46482d },
  7223: { ...white, base: 0xb9b5ad },
  9207: { ...cream, col: 0xe5cba7, trim: 0xede5d3, gate: 0x324839 },
  9208: { ...cream, col: 0xdda44d, base: 0xb4afa5, trim: 0xf0e4d4, gate: 0x345042 },
  7873: { ...pebble, col: 0xf4f1eb, base: 0x695e57, trim: 0xccb99a, gate: 0xe8e4d9 },
  7876: { ...chalk, col: 0xdba44a, base: 0x85817c, iron: 0x292928 },
  4260: { ...pebble, col: 0xf6efe2, gate: 0xd2c1a8, iron: 0xffede6, groundCoat: 0xdb9f43 },
  4261: { ...pebble, col: 0xf6efe2, gate: 0xfbf1e4, iron: 0xf4ede4, groundCoat: 0xdb9f43 },
  4263: { ...pebble, col: 0xf6efe2, gate: 0xfbf1e4, iron: 0xf4ede4, groundCoat: 0xdb9f43 },
  5120: { ...white, base: 0xb8aa99, gate: 0x815a43 },
  6819: { ...white, base: 0xba5139, trim: 0xbc573d, gate: 0x9b552e, iron: 0x272825 },
  6817: { ...white, base: 0x718356, trim: 0x738555, gate: 0x4b603e, iron: 0x292821 },
  5714: { ...clay, base: 0x6d8971, trim: 0x7b8b72 },
  5712: { ...biscuit, col: 0xefe4d0, base: 0x936e56, trim: 0xd1ba8c, gate: 0x65351f, iron: 0x272827, head: 'arch' },
  11259: { ...white, col: 0xe1b540, base: 0x305844, gate: 0x315745 },
  11321: { ...exposed, base: 0xbfa78f },
  4637: { ...cream, trim: 0xb4a287 },
  4636: { ...chalk, base: 0x888884, gate: 0x262825, iron: 0x272728 },
  4634: { ...pebble, gate: 0x365440 },
  // M26 – M39
  3605: { ...white, base: 0x7e8286, iron: 0x333331 },
  3603: { ...white, base: 0x638577 },
  3610: { ...rose, base: 0xbc6042, trim: 0xb04f3c },
  3608: { ...fieldstone, col: 0xf4e4cc, base: 0x89714f, trim: 0xdda65e, gate: 0xece4d0, iron: 0xf0ede5 },
  11543: { ...white, base: 0x93979c, gate: 0xe1dfdb },
  11542: { ...white, base: 0x93979c, gate: 0xe1dfdb },
  3862: { ...rose, col: 0xe9d2b3, base: 0xbc7054, trim: 0xa96048, gate: 0xe5d9c5 },
  3861: { ...chalk, col: 0xdfad57, base: 0x956e56 },
  3544: { ...cork, col: 0xf1eee5, base: 0xb7a991, trim: 0x9e8e7c, gate: 0x5e4430, iron: 0x335946 },
  3140: { ...biscuit, col: 0xdcbbb0, base: 0xbf917d, trim: 0xb58a76, gate: 0x393638, iron: 0x302f2e },
  7821: { ...pebble, base: 0xe7cba8, col: 0xe0c69e, trim: 0xcbb596 },
  11912: { ...chalk, base: 0xbbb6a7, gate: 0x985931 },
  12023: { ...pebble, gate: 0x324430 },
  12021: { ...clay, base: 0x9b764f, trim: 0xf1e8d8, gate: 0x79482d },
  // M40 – M49
  6357: { ...chalk, col: 0xe6ce97, trim: 0xfff9ed, iron: 0x262926 },
  5182: { ...sand, col: 0xd8c297, gate: 0x51604b },
  9315: { ...exposed, base: 0x987b68, gate: 0x7d8184 },
  8991: { ...pebble, base: 0xaf8668, gate: 0x45322b },
  8989: { ...white, base: 0x95979d, iron: 0xd2d4d7, head: 'segment' },
  5618: { ...pebble, base: 0x977c61, gate: 0x683937 },
  5617: { ...pebble, base: 0x977c61, gate: 0x683937 },
  9880: { ...fieldstone, col: 0xe8b687, base: 0x96704e, trim: 0xac6941, gate: 0x693f2a, iron: 0x49392c, head: 'segment' },
  4967: { ...chalk, base: 0x89919b },
  10797: { ...chalk, base: 0x83868a, gate: 0x393734 },
  11687: { ...white, col: 0xddaf7a, base: 0xa9664c, iron: 0x404141 },
  // M52 – M64
  5396: { ...chalk, base: 0xe0d5be, trim: 0xf7f4e9, iron: 0x292929 },
  5393: { ...pebble, col: 0xf5efe5, base: 0x8d7359, trim: 0x927b62, gate: 0x302623, iron: 0x282524 },
  5449: { ...cream, col: 0xe2be84, base: 0x998572 },
  5448: { ...chalk, col: 0xbbb4a8, base: 0x8b8379, trim: 0x8a847b, clad: true, gate: 0x513027, iron: 0x2b2d2b },
  5445: { ...white, base: 0x909294, gate: 0x403431, iron: 0x303233 },
  5765: { ...chalk, base: 0xe7e7de, trim: 0x406996, gate: 0x355b8a },
  5763: { ...white, base: 0x69453a, trim: 0xb98a6a, gate: 0x945434 },
  10838: { ...chalk, col: 0xf0d4a0, base: 0xbcae99, trim: 0xfff4df, gate: 0xab6638, iron: 0xf7eee4, head: 'arch' },
  9756: { ...cream, col: 0xe1bf8b, base: 0xbea47d, trim: 0xf8efdb, gate: 0x282825, iron: 0x292721, head: 'crown' },
  9760: { ...cream, col: 0xe1bf8b, base: 0xbea47d, trim: 0xf8efdb, gate: 0x282825, iron: 0x292721, head: 'crown' },
  6849: { ...clay, col: 0xeddcc8, base: 0xcf9577, trim: 0xd8ae84, gate: 0x834829, iron: 0x292725 },
  6846: { ...chalk, base: 0xb5b4ac, gate: 0x89847d },
  4526: { ...chalk, col: 0xc56343, base: 0x8c9295, trim: 0xb7684f, gate: 0xf0ece6, iron: 0x292929 },
  // M69 – M87
  3321: { ...exposed, col: 0xc59368, base: 0xbdaa94, trim: 0xe4dbc9 },
  8134: { ...white, col: 0xbb4539, base: 0x56282d, trim: 0xfaf4eb },
  7404: { ...white, base: 0x8e7b6e, trim: 0xb88863, iron: 0x272828 },
  6433: { ...white, col: 0xdfd9cf, base: 0x8c8479, gate: 0x354d39, head: 'arch' },
  6436: { ...white, col: 0xeedfcc, base: 0x37312b, gate: 0x3a3530 },
  7802: { ...white, col: 0xefe0c6, base: 0xb26c52, trim: 0xc48d6e, iron: 0x34312d },
  7832: { ...exposed, col: 0xb06f4a, base: 0xbba485, trim: 0xece7db, gate: 0xf3eee2, iron: 0xf5f3ea, head: 'arch' },
  8119: { ...sand, col: 0xc1a486, base: 0x725f50, trim: 0xbaa28f },
  6526: { ...sand, col: 0xe8d7b6, base: 0x8b8579, trim: 0xb7715c, iron: 0x343128 },
  6516: { ...chalk, col: 0xdcc392, base: 0xc8b492, trim: 0xad8c61, gate: 0x2d2e31, iron: 0x262625 },
  // P03 – P13
  16478: { ...white, base: 0xb3b3b0, gate: 0x3e4c33 },
  16359: { ...clay, base: 0xbd7c5a, trim: 0xe2c09f, gate: 0x71442c },
  16435: { ...chalk, col: 0xe8dfcc, base: 0xb3a995, trim: 0xddd2c0, gate: 0x3d3c36, head: 'arch' },
  15577: { ...white, col: 0xece3d0, base: 0xece3d0 },
  16045: { ...chalk, col: 0xede6d7, base: 0xb4aa98, trim: 0xb49c6a, iron: 0xf1eeeb },
  15753: { ...chalk, col: 0xe9decc, base: 0xb4a999, gate: 0x32332d },
  15752: { ...white, base: 0x95979d, trim: 0x848384, iron: 0x2e2e2a },
  16852: { ...white, base: 0xdddcd7, gate: 0x30402a, iron: 0x282928 },
  16154: { ...rose, col: 0xead9b7, base: 0xc28b6e, trim: 0xb37755, gate: 0x7e442e, iron: 0x4b3b37, head: 'segment' },
  16152: { ...white, base: 0x86858a, trim: 0x807d7a, gate: 0x79462c },
  16150: { ...cream, col: 0xe9d5a5, base: 0x7b7f85, trim: 0x6c7379, gate: 0x463a34, iron: 0x323536, head: 'arch' },
  16148: { ...biscuit, col: 0xedd5b3, base: 0xba9076, trim: 0xa6715a, gate: 0x753e2b },
  // P14 – P24
  18037: { ...clay, base: 0x994931, trim: 0xc26140, iron: 0x443a32, head: 'hood' },
  15530: { ...white, base: 0xccc6b6, gate: 0xb7bdc2 },
  15701: { ...cream, col: 0xf2eee6, base: 0xc7ad8a, trim: 0x8f5842, gate: 0x814730, iron: 0x313127, head: 'hood' },
  15699: { ...biscuit, col: 0xf2ebd8, base: 0xcfb088, trim: 0x93543e, gate: 0x5d3727, iron: 0x282d2c, head: 'hood' },
  15050: { ...exposed, col: 0xb3674a, base: 0x8d9198 },
  18281: { ...rose, col: 0xf6f1e7, base: 0xba8665, trim: 0x9f775e, gate: 0x694030 },
  18280: { ...rose, col: 0xf6f1e7, base: 0xba8665, trim: 0x9f775e, gate: 0x694030 },
  18688: { ...cream, col: 0xede4d6, base: 0xbaa891, trim: 0x80766b, frieze: 'diamond', gate: 0x724830, iron: 0x2e2d2b },
  16203: { ...chalk, base: 0xbea880, gate: 0x8d9597 },
  16259: { ...white, col: 0xba965e, base: 0x92744e },
  18535: { ...cream, col: 0xecdbbb, base: 0xc1b29d, trim: 0xe0af72, gate: 0x92522d, iron: 0x463024, head: 'segment' },
  15979: { ...chalk, base: 0xbbad9b, gate: 0x4a4442 },
  // P30 – P42
  17961: { ...white, base: 0x4c3237, gate: 0x573533 },
  16105: { ...white, base: 0x353735, gate: 0x343534, iron: 0x2a2b29 },
  16033: { ...cork, col: 0xdac5b9, base: 0x81797d },
  15282: { ...white, base: 0x31363e, gate: 0x30333a, iron: 0x282828 },
  17347: { ...biscuit, col: 0xe7d8b8, base: 0x945632, trim: 0xebdfc4, gate: 0xf0efe6, iron: 0x4b3d2c, head: 'segment' },
  17346: { ...rose, col: 0xcbac93, base: 0xbaa18c, trim: 0xe3c8a9, gate: 0x8b4e2c },
  16944: { ...biscuit, col: 0xedd8af, base: 0x534537, trim: 0xe8e2d5, iron: 0xdfd6c9 },
  16943: { ...white, base: 0x65804c, trim: 0xccc7a5, gate: 0x593421, iron: 0x3c4b35, head: 'segment' },
  16974: { ...cream, col: 0xefe2c4, trim: 0xc78350, iron: 0x9c7658 },
  16232: { ...exposed, col: 0xc27757, base: 0xc8bba2, groundCoat: 0xf0e5d4 },
  15655: { ...cork, col: 0xe0c191, base: 0x947657, trim: 0xc69151, gate: 0xdee0d7, iron: 0x352d28 },
  14964: { ...white, col: 0xeeeae1, base: 0x87878a },
  14965: { ...white, col: 0xeeeae1, base: 0x87878a },
  15693: { ...cream, col: 0xe6cb9d, base: 0x968b7e, trim: 0xf4efdc, gate: 0x464c55, iron: 0x302f2e },
  15688: { ...exposed, col: 0xcc9873, base: 0xd4a079, trim: 0xebd9c1, gate: 0xeae9e8, iron: 0x2a3036 },
  15468: { ...biscuit, col: 0xf4f1ed, base: 0x835a4a },
  // P46 – P53
  18254: { ...white, col: 0xe0ddd7, base: 0xcdc5bb, gate: 0x403832 },
  18256: { ...chalk, base: 0xbcae99, trim: 0xf3eee8, gate: 0x895431 },
  18360: { ...rose, col: 0xd6b08b, base: 0xcc9a78, trim: 0xbc9874, gate: 0x95918a },
  18375: { ...exposed, col: 0xbb7048, base: 0xcaad8c, trim: 0xf6efe2, gate: 0xf6f1e7, iron: 0xf3ede3 },
  17446: { ...pebble, col: 0xf0deb0, base: 0xb6814f, trim: 0xc9865f, gate: 0x583723, iron: 0x302a27, head: 'hood' },
  16119: { ...white, base: 0xc6c4b8, gate: 0x496636 },
  16160: { ...white, base: 0xbbbcb6, gate: 0x386338 },
  16162: { ...white, base: 0xb7b9b6, gate: 0x4b753b },
  16295: { ...pebble, base: 0xbf975b, trim: 0xccad7e, gate: 0x94908a, iron: 0x3e3a32 },
  16129: { ...white, base: 0xbb5739, trim: 0xc06141 },
  18499: { ...exposed, col: 0xd99f79, base: 0xc18a6f, trim: 0xda9f7d, iron: 0x3d302a },
  18497: { ...cream, col: 0xe6b787, base: 0xb3a89a, trim: 0xce8855, gate: 0x2d2726, iron: 0x302927, head: 'hood' },
  // P56 – P65
  17985: { ...cream, col: 0xeddaaa, base: 0xddb9a0, trim: 0xbc7959, gate: 0x46664c, iron: 0x57584a },
  17867: { ...white, base: 0xddd9cf, gate: 0x973f30 },
  18426: { ...pebble, col: 0xedd1a7, base: 0xad7c4c, trim: 0xcb703b, gate: 0xece4d6, iron: 0x34302d },
  15640: { ...clay, base: 0x9a473f, trim: 0x9a473f, gate: 0x733624 },
  15642: { ...pebble, base: 0x9e7a53, gate: 0x4b3026 },
  15673: { ...clay, base: 0x8b684d, trim: 0xf2eee7, gate: 0x393635 },
  15672: { ...rose, base: 0xb35338, trim: 0xc96641, gate: 0x89532c },
  16971: { ...cream, col: 0xe3d4b8, base: 0x897c6c, trim: 0xede8db, gate: 0x48423f },
  16983: { ...white, base: 0x707279, gate: 0x504c48 },
  15978: { ...cream, col: 0xdfd2b1, base: 0xccbb9e, trim: 0xf3ecdc, iron: 0x373537 },
  15976: { ...cream, col: 0xe6cfb2, base: 0xbdad9c, trim: 0xbaafa8, gate: 0x744333, iron: 0x3a3937, head: 'crown' },
  15974: { ...chalk, base: 0x85878c, trim: 0x88888b, gate: 0x24252a, iron: 0x2d2b29 },
  15972: { ...cream, col: 0xefd9b7, base: 0xe2d4b8, trim: 0xf6f1e7, gate: 0x805130, iron: 0x31302d },
  17313: { ...white, base: 0xb9b7b0, gate: 0x303230 },
  16999: { ...cream, col: 0xddbf9c, base: 0xa1988d, trim: 0xbd9a72, gate: 0x536f68 },
  16998: { ...cream, col: 0xddbf9c, base: 0xa1988d, trim: 0xbd9a72, gate: 0x536f68 },
  // P69 – P81
  15188: { ...white, base: 0x9b9891, trim: 0xedeae2, gate: 0x444549, head: 'segment' },
  15420: { ...white, col: 0xefeadf, base: 0xbbb8ae, gate: 0xece4d1 },
  17399: { ...rose, col: 0xf5e7cc, base: 0xcd7653, trim: 0xc87455, gate: 0x91582f, iron: 0x403d38 },
  17401: { ...white, base: 0xe2d7c6, trim: 0xd7bd9b, gate: 0x563529, head: 'arch' },
  17981: { ...white, base: 0xe9e6db, gate: 0x30332f },
  17982: { ...chalk, col: 0xe6d6bb, base: 0xbfbaae, iron: 0x353333, head: 'arch' },
  17074: { ...chalk, col: 0xe7c09f, base: 0xbbafa1, trim: 0xeee7dc, gate: 0x884c30, iron: 0x373330 },
  16014: { ...pebble, base: 0x594431 },
  16011: { ...pebble, base: 0xb47450, iron: 0x363530 },
  17389: { ...chalk, base: 0x9f9692, trim: 0xe8d7ba, gate: 0x834728, iron: 0x3e3a34 },
  17416: { ...cream, col: 0xf1ebe1, base: 0xb7a592, trim: 0xe3af80, gate: 0x915231, iron: 0x343336 },
  17076: { ...cream, col: 0xdbc09a, base: 0xb89f87, trim: 0xbe9773, gate: 0x45342f },
  17071: { ...rose, col: 0xdb8871, base: 0xb99e83, trim: 0xf3dfc5, gate: 0x7f4e35, iron: 0x2d2c2d },
  18199: { ...chalk, base: 0xb19a75, trim: 0x929eab, gate: 0xdee0de, iron: 0x3b3d40, head: 'arch' },
  18196: { ...white, base: 0xddd9d2, gate: 0xf0efea },
  18194: { ...white, base: 0x929290, trim: 0x777977, iron: 0x343636, head: 'arch' },
};

// Elsewhere the combinations are representative, not a survey of each home.
// Keep some common lime and granite in both towns, and reserve most exposed
// brick for taller blocks. No draw from the stream shared with interior bays.
const montijo = [chalk, sand, white, slate, pebble, chalk, wheat, sand, cream, rose, white, exposed, cork, blush, chalk, slate];
const puebla = [white, rose, chalk, clay, biscuit, white, ochre, slate, fieldstone, rose, sand, exposed, russet, lozenge, white, lattice];
export function streetCoat(town: 0 | 1, id: number, floors: number): Coat {
  const fixed = observed[id];
  if (fixed) return fixed;
  const key = Math.imul(id ^ (id >>> 9), 0x9e3779b1) >>> 0;
  if (floors > 2 && key / 4294967296 < (town ? .23 : .34)) return exposed;
  const set = town ? puebla : montijo;
  return set[((key ^ (key >>> 16)) >>> 0) % set.length];
}

// Give unrecorded street doors a few of the traditional heads. Pick once
// per house without advancing the random stream shared by its window bays.
export function doorHead(town: 0 | 1, id: number, floors: number): DoorHead | undefined {
  if (observed[id]) return observed[id].head;
  if (floors > 2) return;
  const choice = (Math.imul(id, 0x452a17cf) >>> 0) % 18;
  if (choice < 2) return 'crown';
  if (choice < 4) return town ? 'hood' : 'arch';
  if (choice === 4) return 'segment';
}

export type Rect = { left: number; right: number; bottom: number; top: number };
const eps = 0.002;

// Work in the same facade coordinates as the unbroken panel. A shop may
// occupy just one part of a cadastral edge, with a different local origin.
export function cutsFor(front: Pick<Front, 'x' | 'z' | 'yaw' | 'edgeId'>, holes: readonly Bay[]) {
  const c = Math.cos(front.yaw),
    s = Math.sin(front.yaw);
  const cuts: Rect[] = [];
  for (const bay of holes) {
    if (bay.face !== front.edgeId) continue;
    const x = (bay.x - front.x) * c - (bay.z - front.z) * s;
    const left = x - bay.w * 0.5,
      right = x + bay.w * 0.5;
    const bottom = bay.y - bay.h * 0.5,
      top = bay.y + bay.h * 0.5;
    const prior = cuts[cuts.length - 1];
    // Bays arrive in storey and column order. Coalesce each run of holes,
    // leaving a single break edge through a multi-bay opening.
    if (
      prior &&
      Math.abs(prior.bottom - bottom) < eps &&
      Math.abs(prior.top - top) < eps &&
      Math.abs(prior.left - right) < eps
    )
      prior.left = left;
    else cuts.push({ left, right, bottom, top });
  }
  return cuts;
}

function overlaps(a: Rect, b: Rect) {
  return (
    a.left < b.right - eps && a.right > b.left + eps && a.bottom < b.top - eps && a.top > b.bottom + eps
  );
}
// Clip only the existing instance. Never cover an opening with a new wall.
// A photograph, label or non-planar fitting is removed as one object.
export function retained(
  cuts: readonly Rect[],
  x: number,
  y: number,
  w: number,
  h: number,
  split: boolean,
): boolean | Rect[] {
  const original = { left: x - w * 0.5, right: x + w * 0.5, bottom: y - h * 0.5, top: y + h * 0.5 };
  let pieces: Rect[] | undefined;
  for (const cut of cuts) {
    if (!overlaps(original, cut)) continue;
    if (!split) return false;
    const next: Rect[] = [];
    for (const a of pieces ?? [original]) {
      if (!overlaps(a, cut)) {
        next.push(a);
        continue;
      }
      const { left, right, bottom, top } = a;
      const lo = Math.max(left, cut.left),
        hi = Math.min(right, cut.right);
      if (lo - left > eps) next.push({ left, right: lo, bottom, top });
      if (right - hi > eps) next.push({ left: hi, right, bottom, top });
      if (cut.bottom - bottom > eps) next.push({ left: lo, right: hi, bottom, top: cut.bottom });
      if (top - cut.top > eps) next.push({ left: lo, right: hi, bottom: cut.top, top });
    }
    if (!next.length) return false;
    pieces = next;
  }
  return pieces ?? true;
}
