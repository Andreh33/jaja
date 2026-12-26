import type { Yard } from './puebla';
import type { Site } from './linderos';
import { plaster, greenLed, zinc, glazing, timber } from './avenidas-acabados';
import { type as lettering } from './bazar-nave';

const ivory = 0xeee7d6, ochre = 0xd7b778, iron = 0x262826, glass = 0x354647;
const bronze = 0x785344, marble = 0xc6bbaa, leaf = 0x436a33;
const sides = [-1, 1];

// In this pair the chemist's shop is an existing narrow front volume,
// with a second, taller building behind it. The shop next door was a gap.
export const botica: Site = {
  name: 'Ronda del Valle · farmacia', x: 3234.14, z: -949.905, yaw: .9407133, shell: 6619,
  custom: true, blocks: [],
  dress(f) {
    f.box(0, 1.948, .039, 10.281, 3.891, .103, 0xaba493, plaster);
    f.box(0, 5.603, -.399, 10.278, 3.724, 1.217, ochre, plaster);
    f.box(0, 7.493, -.401, 10.31, .116, 1.279, 0xb19360);
    f.box(0, 3.771, .181, 10.274, .162, .154, 0x967f57);
    for (const x of [-3.627, -.869, 1.663, 3.949]) windowPane(f, x, 5.568, 1.686, 1.712, .246);
    // Motorised blind housing, stone strips and a recessed entrance.
    f.box(1.59, 2.595, .187, 6.636, .144, .276, ivory);
    f.box(1.59, 3.153, .132, 6.721, .949, .071, 0xd6d2c3, plaster);
    lettering(f, 'FARMACIA', 1.601, 3.125, .178, 5.387, .531, 0x106043, .089);
    f.box(-3.434, 1.275, .116, 1.671, 2.526, .103, 0x796c59);
    f.panel(-3.434, 1.207, .173, 1.395, 2.307, bronze, timber);
    f.panel(-3.434, 1.664, .185, 1.199, 1.189, glass);
    for (let i = 0; i < 4; i++) {
      const x = -.811 + i * 1.593;
      f.panel(x, 1.359, .132, 1.568, 2.262, glass, glazing);
      for (let j = 0; j < 5; j++) {
        const y = .482 + .308 * j;
        f.panel(x, y, .143, 1.451, .032, 0x939e89);
        if (i === 1 || i === 2) continue;
        for (let k = 0; k < 8; k++) {
          const tint = [0x698c7d,0xadada1,0x768882,0x677a64][(i+j+k) % 4];
          f.panel(x - .618 + k * .173, y + .091, .15, .137, .146, tint);
        }
      }
      f.box(x - .795, 1.3, .177, .063, 2.428, .068, iron, zinc);
      f.panel(x, 1.081, .209, 1.531, .074, 0x679268);
    }
    for (const s of sides) f.box(1.575 + s * .119, 1.18, .234, .033, .379, .041, 0xaaaa9a, zinc);
    f.box(3.968, 2.179, .178, 1.567, .519, .026, 0x248250);
    lettering(f, 'ABIERTO', 3.968, 2.193, .194, 1.251, .159, ivory, .011);
    f.box(-2.208, 3.111, .572, .101, .112, 1.096, iron, zinc);
    f.place(-2.208, .998, Math.PI / 2);
    for (const [w,h] of [[.913,.365],[.365,.913]]) {
      f.box(0, 3.117, 0, w, h, .129, iron);
      for (const s of sides) f.box(0, 3.117, .067 * s, w - .076, h - .076, .014, 0x0d9933, greenLed);
    }
    f.place();
  },
};

function windowPane(f: Yard, x: number, y: number, w: number, h: number, z: number) {
  f.box(x, y, z, w + .144, h + .156, .093, marble);
  f.panel(x, y, z + .049, w, h, glass, glazing);
  f.box(x, y, z + .067, .055, h, .073, ivory);
  const blind = h * (.347 + f.random() * .553);
  f.box(x, y + (h - blind) / 2, z + .119, w, blind, .044, 0xdad7ca);
  for (let d = .068; d < blind; d += .077)
    f.panel(x, y + h / 2 - d, z + .144, w, .011, 0xbab5a8);
  f.box(x, y - h / 2, z + .069, w + .226, .068, .244, ivory);
}

function balcony(f: Yard, x: number, base: number, w: number, mobile: boolean, pots: boolean) {
  const count = Math.ceil(w / .147);
  f.box(x, base, .366, w + .336, .173, .948, marble);
  f.box(x, base - .137, .292, w + .213, .118, .851, ivory);
  f.box(x, base + .073, .381, w + .391, .074, 1.018, ivory);
  for (const y of [.196, .318, .918, 1.056]) f.box(x, base + y, .809, w, .032, .044, iron, zinc);
  for (const s of sides) f.box(x + s * w * .5, base + 1.055, .408, .046, .041, .836, iron, zinc);
  for (let i = 0; i <= count; i++) {
    const u = x + w * (i / count - .5);
    f.box(u, base + .578, .806, .017, .975, .022, iron, zinc);
    if (i % 3 === 0) f.box(u, base + .571, .805, .043, .098, .049, iron, zinc);
    if (!mobile && i % 4 === 2)
      for (const s of sides) f.arch(u + .061 * s, base + .493, .809, .098, .218, .013, iron, zinc);
  }
  if (!pots) return;
  for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * w * .172;
    f.rod([u,base+.113,.524],[u,base+.352,.524],.119,clay,0,.187,8);
    for (let j = 0; j < 6; j++) {
      const a = j * 2.399, r = .127 + .128 * f.random();
      f.rod([u,base+.317,.52],[u+Math.sin(a)*r,base+.452+f.random()*.37,.52+Math.cos(a)*r],
        .068, j % 3 ? leaf : 0x758843,0,.013,4);
    }
  }
}

const clay = 0xa1533c;
function fruit(f: Yard, x: number, y: number, w: number, h: number) {
  const colors = [0xad3027, 0xcc7537, 0xb9a83b, 0x648037, 0x7d3144, 0x8eaa46];
  f.panel(x, y, .106, w, h, 0x272d26);
  for (let r = 0; r < 5; r++) for (let i = 0; i < 5; i++) {
    const u = x + (i - 2) * w * .187, v = y + (r - 2) * h * .189;
    const s = Math.min(w * .099, h * .093);
    const tint = colors[(r + Math.floor(f.random() * 2)) % colors.length];
    f.quad([u-s,v-s*.34,.132],[u+s*.29,v-s,.132],[u+s,v+s*.41,.132],[u-s*.36,v+s,.132],tint);
    f.quad([u-s*.887,v+s*.412,.146],[u-s*.647,v-s*.877,.146],[u+s*.747,v-s*.743,.146],[u+s*.79,v+s*.821,.146],tint,0,1.21);
    f.panel(u + .016, v + s * .663, .184, s * .67, .023, leaf);
  }
}

function fruitBuilding(f: Yard) {
  // Recede the rear corner against 6622 instead of extruding onto its roof.
  const plan = [-4.894,0,4.894,0,5.765,-8.821,-3.801,-8.821,-4.081,-6.406];
  f.prism(plan,-.053,9.96,ivory,plaster);
}
export const fruteria: Site = {
  name: 'Ronda del Valle · frutería', x: 3239.63, z: -958.29, yaw: 1.0440458,
  custom: true, blocks: [
    [0,4.981,-.102,9.787,9.962,.204,ivory],
    [.311,4.981,-3.285,9.146,9.962,6.163,ivory],
    [.932,4.981,-7.528,8.294,9.962,2.351,ivory],
  ],
  blind: [-1.966,2.61,.251,5.363],
  distant(f) {
    fruitBuilding(f);
    f.box(0,9.994,.106,9.823,.063,.272,ivory);
    f.panel(-1.966,1.316,.043,5.288,2.502,glass);
    f.panel(-1.933,3.012,.154,5.555,.479,0x7d2939);
    for (const y of [4.62,7.77]) for (const x of [-3.241,-.693,2.847])
      f.panel(x,y,.059,1.818,2.038,0x716e62);
  },
  dress(f, _, mobile) {
    fruitBuilding(f);
    for (const y of [3.297,6.438,9.447,9.636,9.949]) {
      f.box(0,y,.054,9.811,.097,.241,0xdacbad);
      f.box(0,y+.045,.106,9.823,.063,.272,ivory);
    }
    for (const base of [3.43,6.579]) {
      f.panel(-1.966,base+1.348,.033,5.211,2.45,0xb6a483,plaster);
      for (const x of [-3.241,-.693]) windowPane(f,x,base+1.192,1.818,2.038,.052);
      windowPane(f,2.847,base+1.195,2.313,2.095,.053);
      for (const [x,w] of [[-1.966,5.253],[2.847,2.581]]) {
        f.arch(x,base+2.335,.181,w,.31,.141,0xe5d9bb);
        for (const s of sides) f.box(x+s*w/2,base+1.201,.16,.135,2.343,.185,ivory);
        balcony(f,x,base,w,mobile,w>4 && base<4);
      }
    }
    for (const y of [4.227,5.276]) {
      f.box(1.024,y,.234,.774,.614,.366,0xdad6c9);
      f.rod([.945,y,.421],[.945,y,.441],.235,iron,zinc,.235,12);
      for (let k = -2; k <= 2; k++) f.panel(.945,y+k*.071,.451,.402,.015,0x8a8882,zinc);
    }
    f.panel(-1.966,1.316,.043,5.288,2.502,glass,15);
    for (const y of [.22,.634,1.065]) for (const x of [-3.185,-.706])
      f.box(x,y,.146,1.389,.039,.127,0x865b37,timber);
    f.box(-1.966,2.62,.242,5.417,.132,.199,0x615850,zinc);
    f.box(-1.966,3.266,.343,2.31,.025,.089,0xffe6bf,2);
    for (const x of [-4.241,.324]) fruit(f,x,1.329,.757,2.425);
    for (const x of [-3.185,-.706]) fruit(f,x,.669,1.351,.931);
    for (const x of [-2.526,-1.401]) f.box(x,1.333,.146,.069,2.489,.096,bronze);
    f.box(-1.933,3.012,.154,5.555,.479,.302,0x7d2939);
    lettering(f,'FRUTAS',-1.93,3.028,.324,1.884,.194,ivory,.011);
    for (let i = 0; i < 16; i++) {
      const u = -4.695 + i*.346, v = u + .346;
      const tint = i%2 ? 0xdbc8a3 : 0xe7d9bb;
      f.quad([u,2.434,1.156],[v,2.434,1.156],[v,2.817,.243],[u,2.817,.243],tint);
      f.panel(u+.173,2.367,1.157,.346,.134,tint);
      f.quad([u,2.302,1.159],[v,2.302,1.159],[v-.061,2.252,1.16],[u+.061,2.252,1.16],tint);
    }
    for (const [u,w] of [[1.841,1.294],[3.927,1.553]]) {
      f.box(u,1.086,.034,w,2.171,.087,iron,timber);
      f.arch(u,2.167,.058,.001,.001,w/2,iron,timber);
      f.arch(u,2.162,.094,w,w/2,.132,0xe1d4b8);
      for (const s of sides) {
        f.box(u+s*(w/2+.065),1.08,.039,.127,2.16,.101,0xe1d4b8);
        f.box(u+s*w*.267,1.195,.089,w*.377,1.717,.03,0x363430,timber);
        f.box(u+s*.089,1.134,.135,.041,.191,.054,bronze,zinc);
      }
    }
  },
};
