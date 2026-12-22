import type { Shopfront } from './shopfront'

// Shared finish IDs from the street renderer. Depth is measured back from z
// so a window, its frame and the objects in the display stay in separate planes.
const plaster = 1,
  plinth = 2,
  brick = 3,
  shutter = 4,
  wood = 5,
  pane = 6,
  ribbed = 7,
  gate = 8,
  iron = 9,
  metal = 13,
  tiles = 14,
  stone = 15,
  flute = 17,
  arch = 18,
  foyer = 19,
  medallion = 21,
  screen = 22,
  fanlight = 23,
  lamp = 27,
  smokedGlass = 28
const chalk = 0xf5f2e7,
  cream = 0xe6dccc,
  graphite = 0x34363b,
  ink = 0x202327,
  steel = 0x919592,
  olive = 0xacc63f,
  orange = 0xe65917,
  gold = 0xbb965b
const both = [-1, 1]
const { sin, cos } = Math

function wall({ f, put, run }: Shopfront, colour: number, roof: number = stone) {
  const { w, h } = f
  put(0, h / 2, 0.055, w, h, 0, colour, plaster, 0.788, 1.04)
  run(0, h - 0.149, 0.183, w, 0.109, 0.174, colour, stone)
  run(0, h - 0.043, 0.219, w, 0.096, 0.217, roof === tiles ? 0xa46241 : 0x9f9b90, roof)
}
function numerals({ put, label }: Shopfront, x: number, y: number, n: string, z = 0.214) {
  const w = 0.163 + n.length * 0.061
  put(x, y, z, w, 0.223, 0.037, chalk, stone)
  label(x, y, z + 0.008, w * 0.77, 0.176, n, 'tile')
}
function transom({ run, put }: Shopfront, x: number, y: number, w: number, h: number, frame = steel) {
  run(x, y, 0.129, w + 0.171, h + 0.128, 0.123, frame, metal)
  put(x, y, 0.137, w, h, 0, ink, foyer)
  run(x, y - h * 0.5, 0.192, w + 0.174, 0.099, 0.19, frame, metal)
}
function door(s: Shopfront, x: number, w: number, top: number, frame = steel) {
  const { run, put } = s
  transom(s, x, (top + 0.114) / 2, w, top - 0.114, frame)
  run(x, 0.084, 0.269, w + 0.203, 0.108, 0.26, steel, stone)
  run(x, top - 0.39, 0.172, w, 0.057, 0.118, frame, metal)
  run(x, top * 0.5, 0.172, 0.051, top - 0.174, 0.076, frame, metal)
  for (const d of both) {
    const u = x + d * 0.124
    run(u, 1.114, 0.231, 0.03, 0.453, 0.035, 0xd4cbbc, metal)
    for (const a of both) put(u, 1.114 + a * 0.191, 0.22, 0.038, 0.033, 0.074, frame, metal)
  }
  put(x - 0.367, 1.443, 0.161, 0.267, 0.356, 0, 0xeee8d7, flute)
  put(x - 0.367, 1.563, 0.165, 0.267, 0.052, 0, frame)
}
function over(
  { put, run }: Shopfront,
  x: number,
  y: number,
  w: number,
  tall: number,
  trim: number,
  rail: boolean,
  k = 1,
) {
  const h = rail ? 2.104 : 1.425
  const mid = y + (rail ? 0.168 : 0.75) + h * 0.5
  put(x, mid, 0.096, w + 0.252, h + 0.227, 0, trim, stone)
  put(x, mid, 0.11, w, h, 0, 0xf1eddf, pane, 1, 1, 0, 0, 0.141 + k * 0.123)
  const blind = (0.152 + 0.168 * Math.abs(sin(x * 1.846 + k))) * h
  put(x, mid + h * 0.5 - blind * 0.5, 0.125, w, blind, 0, 0xdbd6c6, shutter)
  run(x, mid - h * 0.5 - 0.028, 0.219, w + 0.291, 0.075, 0.216, trim, stone)
  if (rail) {
    run(x, y + 0.103, 0.449, w + 0.638, 0.136, 0.437, trim, stone)
    put(x, y + 0.619, 0.434, w + 0.49, 0.861, 0, graphite, screen)
    run(x, y + 1.058, 0.465, w + 0.536, 0.05, 0.05, graphite, iron)
    put(x, y + 0.289, 0.439, w + 0.477, 0.034, 0, graphite, iron)
    for (const a of [-1, 0, 1])
      put(x + a * (w * 0.5 + 0.227), y + 0.619, 0.445, 0.037, 0.833, 0, graphite, iron)
    for (const d of both) run(x + d * (w * 0.5 + 0.234), y + 1.058, 0.436, 0.04, 0.05, 0.39, graphite, iron)
  }
  if (tall > 3.383) run(x, mid + h * 0.5 + 0.123, 0.183, w + 0.389, 0.116, 0.16, trim, stone)
}
function parapet(s: Shopfront, y: number, bays: number, trim: number, rail: boolean) {
  const { f, run } = s
  run(0, y - 0.029, 0.247, f.w, 0.169, 0.244, trim, stone)
  for (let i = 0; i < bays; i++)
    over(s, ((i + 0.5) / bays - 0.5) * f.w, y, (f.w / bays) * 0.452, f.h - y, trim, rail, i)
}
// Accessories are sized relative to the actual survey of each storefront.
function shelves({ put }: Shopfront, x: number, w: number, base: number, rows: number, bays: number) {
  const tones = [0xd58238, 0x377288, 0xcb4941, 0xebe4ca, 0x5e625e, 0xbab278]
  for (let j = 0; j < rows; j++) {
    const y = base + 0.366 * j
    put(x, y, 0.152, w, 0.052, 0, 0xb4a683, metal)
    for (let i = 0; i < bays; i++) {
      const h = 0.143 + 0.156 * Math.abs(cos(i * 1.83 + j))
      const u = x + ((i + 0.5) / bays - 0.5) * w
      put(
        u,
        y + 0.02 + h / 2,
        0.155,
        (w / bays) * 0.83,
        h,
        0,
        tones[(i * 5 + j * 3) % tones.length],
        0,
        0.585,
        0.901,
      )
      if (i % 3 === 0) put(u, y + 0.035 + h * 0.596, 0.158, (w / bays) * 0.66, 0.057, 0, chalk)
    }
  }
}

// The three broad segmental arches and the lime bands are specific to
// Sánchez Rivera. The shop sign fits the fluted fascia above the openings.
function rivera(s: Shopfront) {
  const { f, put, run, label, logo } = s
  const { w, h } = f
  const bay = w / 3
  wall(s, 0xe3e1dc)
  run(0, 0.222, 0.12, w, 0.411, 0.113, 0x555458, plinth)
  for (const i of [-1, 0, 1]) {
    const x = i * bay
    const w = bay * 0.789
    put(x, 1.336, 0.125, w, 2.528, 0, graphite)
    put(x, 2.951, 0.125, w, 0.722, 0, 0x282728, fanlight)
    for (let j = 0; j < 14; j++) {
      const u = (2 * j) / 14 - 1,
        v = u + 1 / 7
      const dy = 0.722 * (u * u - v * v),
        dx = w / 14
      put(
        x + (u + v) * w * 0.25,
        3.312 - 0.361 * (u * u + v * v),
        0.134,
        Math.hypot(dx, dy) + 0.01,
        0.028,
        0,
        0x787777,
        stone,
        1,
        1,
        Math.atan2(dy, dx),
      )
    }
    if (i === 0) door(s, x, 3.346, 2.397, graphite)
    else {
      transom(s, x, 1.391, 3.741, 1.749, graphite)
      shelves(s, x, 3.563, 0.593, 2, 10)
      put(x, 1.391, 0.184, 3.662, 1.681, 0, steel, 30)
      put(x, 1.672, 0.161, 0.882, 0.994, 0, 0xebe4db)
      put(x, 1.902, 0.163, 0.759, 0.204, 0, olive)
      for (let j = 0; j < 3; j++)
        put(x - 0.2 + j * 0.2, 1.466, 0.164, 0.148, 0.316, 0, [0x9dab9e, 0x4c575c, 0x638dad][j])
    }
    run(x, 2.507, 0.205, 3.729, 0.326, 0.099, olive)
    label(x, 2.508, 0.216, 1.591, 0.348, 'ferrOkey', 'brass')
    put(x, 6.527, 0.072, bay * 0.765, 0.701, 0, olive)
    // Printed campaign panels represented as flat illustrations.
    run(x, 4.989, 0.219, 1.574, 1.695, 0.16, graphite, metal)
    put(x, 4.989, 0.224, 1.442, 1.589, 0, 0xe7e6df)
    const suit = [0x394550, 0x395669, 0xd19340][i + 1]
    put(x, 4.541, 0.228, 0.928, 0.664, 0, suit, flute, 0.71, 1)
    put(x, 5.067, 0.229, 0.499, 0.616, 0, 0xbe8662, medallion)
    put(x, 5.371, 0.232, 0.651, 0.423, 0, 0xefb43c, arch)
    put(x, 5.164, 0.234, 0.715, 0.055, 0, 0xe4a525)
    for (const a of both) {
      put(x + a * 0.489, 4.546, 0.235, 0.201, 0.697, 0, suit, 0, 0.79, 1, a * 0.516)
      run(x + a * 1.548, 5.11, 0.234, 0.419, 0.253, 0.157, graphite, metal)
      put(x + a * 1.548, 5.021, 0.239, 0.366, 0.053, 0, chalk, lamp)
    }
    put(x, 4.595, 0.242, 0.583, 0.346, 0, olive, 0, 1, 1, -0.114)
  }
  for (const a of both) {
    const x = a * bay * 0.5
    put(x, 3.621, 0.083, 0.859, 6.508, 0, olive)
    run(x, 2.483, 0.234, 0.351, 0.231, 0.185, graphite, iron)
    put(x, 2.38, 0.239, 0.283, 0.045, 0, chalk, lamp)
    put(x, 1.869, 0.136, 0.45, 0.48, 0.031, 0x8caa33)
    put(x, 1.922, 0.141, 0.182, 0.276, 0, chalk, medallion)
    label(x, 1.738, 0.147, 0.418, 0.113, 'ferrOkey', 'brass')
  }
  run(0, 3.77, 0.242, w * 0.771, 0.703, 0.192, 0x595b59, ribbed)
  label(-w * 0.26, 3.78, 0.248, w * 0.19, 0.464, 'Ferretería', 'brass')
  label(w * 0.113, 3.78, 0.248, w * 0.427, 0.567, 'González del Viejo', 'brass')
  for (const x of [-7.244, -2.729, 2.729, 7.244]) {
    run(x, h + 0.045, 0.118, 0.292, 0.279, 0.124, cream, stone)
    put(x, h + 0.201, 0.105, 0.288, 0.29, 0, steel, medallion)
  }
  logo(0, 2.081, 0.213, 1.452, 0.275, 0xf6f7ec)
  numerals(s, 0, 2.868, '11')
}
function sofas(s: Shopfront) {
  const { put, run, label } = s
  const x = -8.077, w = 10.186
  run(x, 2.992, .26, w, .822, .194, ink, metal)
  label(x, 3.005, .273, 3.518, .498, 'solasofa', 'brass')
  label(x-3.465, 2.984, .273, 1.33, .289, 'sofás', 'brass')
  label(x+3.465, 2.984, .273, 1.98, .289, 'colchones', 'brass')
  door(s, x, 1.798, 2.602, graphite)
  for (const d of both) {
    const mid = x+d*3.036
    put(mid, 1.484, .125, 4.048, 2.207, 0, ink, foyer)
    run(mid, .242, .235, 4.11, .477, .173, 0xd1bc9e, plinth)
    run(mid, .504, .258, 4.122, .06, .202, cream, stone)
    for (const side of both) run(mid+side*2.013, 1.545, .237, .068, 2.117, .147, graphite, iron)
    // Upholstery sits behind the reflection plane of the shop window.
    const fabric = d<0 ? 0xb48b6a : 0x879597
    for (const side of both) {
      run(mid+side*1.14, .6, .176, .093, .163, .04, graphite, iron)
      run(mid+side*1.282, .91, .21, .237, .52, .074, fabric, flute)
      for (let j=0;j<2;j++) {
        const seat = mid+side*(j+.5)*.57
        run(seat, 1.097, .172, .556, .706, .041, fabric, flute)
        run(seat, .773, .211, .56, .211, .072, fabric)
      }
      put(mid+side*.885, 1.074, .197, .363, .357, .023, side===1 ? cream : 0x9f542d, flute, .89, 1, .163*side)
    }
    put(mid, 1.542, .218, 3.959, 2.014, 0, steel, 30)
    run(mid, 2.478, .194, 3.619, .036, .064, chalk, lamp)
  }
}

function colon(s: Shopfront) {
  const { f, put, run, label, logo } = s
  const { w, h } = f
  wall(s, 0xe5bd93)
  const level = (h - 3.51) / 3
  for (let j = 0; j < 3; j++) {
    const y = 3.51 + j * level
    run(0, y - 0.06, 0.34, w, 0.17, 0.317, chalk, stone)
    for (let i = 0; i < 8; i++) {
      const x = w * ((i + 0.5) / 8 - 0.5)
      over(s, x, y, 1.418, level, chalk, i % 3 !== 1, j * 7 + i)
      if (i % 4 === 0) {
        put(x + 1.336, y + 1.801, 0.381, 0.796, 0.51, 0.326, cream, metal)
        put(x + 1.447, y + 1.791, 0.39, 0.402, 0.402, 0, steel, medallion)
      }
    }
  }
  const black = 0x26282a, yellow = 0xe7bf32
  // At nº 24 the two shops on Colón share a building but not a fascia.
  run(0, 1.706, 0.088, w, 3.379, 0.079, chalk, plaster)
  sofas(s)
  door(s, 0, 1.804, 2.622, cream)
  door(s, -2.023, 1.528, 2.632, graphite)
  for (let i=-3;i<=3;i++) run(-2.023+i*.195, 1.34, .256, .025, 2.419, .031, graphite, iron)
  {
    const x = 6.162, width = 9.716, front = .973
    run(x, 1.674, front, width, 3.332, front - 0.025, black, iron)
    run(x, 3.014, front + 0.149, width + 0.064, 0.778, 0.244, black)
    label(x - 2.657, 3.026, front + 0.158, 2.823, 0.547, 'ferrOkey', 'brass')
    label(x + 1.683, 3.026, front + 0.158, 5.276, 0.432, 'González del Viejo', 'brass')
    run(x, 2.674, front + 0.371, width, 0.166, 0.496, black, iron)
    for (const a of both) run(x, 2.676 + a * 0.051, front + 0.38, width, 0.021, 0.023, yellow)
    const u = x, glass = 8.908
    run(x, 0.45, front + 0.067, width, 0.788, 0.126, black, plinth)
    put(u, 1.69, front + 0.01, glass, 1.687, 0, ink, foyer)
    run(u, 0.833, front + 0.093, glass + 0.044, 0.066, 0.109, graphite, iron)
    put(u, 1.69, front + 0.055, glass, 1.634, 0, steel, 30)
    for (let i = 0; i < 4; i++) {
      const col = glass / 4, c = u - glass / 2 + col * (i + 0.5)
      run(c - col / 2, 1.69, front + 0.064, 0.058, 1.702, 0.072, black, iron)
      put(c, 1.645, front + 0.019, col - 0.073, 1.422, 0, 0x554937, flute, 0.395, 0.931)
      for (let j = 0; j < 5; j++) {
        const handle = c + (j - 2) * col * 0.182
        const hue = [0xc95124,0xad4041,0xe29d3f,0x88aa52][(i+j)%4]
        put(handle, 1.749, front + 0.026, 0.064, 0.699, 0, hue, 0, 0.581, 0.944, -0.084)
        put(handle - 0.026, 2.054, front + 0.03, 0.207, 0.105, 0, steel, metal)
        put(handle, 1.121, front + 0.035, col * 0.164, 0.335, 0, hue)
        put(handle, 1.211, front + 0.04, col * 0.144, 0.044, 0, chalk)
      }
    }
    run(u + glass / 2, 1.69, front + 0.064, 0.058, 1.702, 0.072, black, iron)
    put(u, 2.461, front + 0.047, glass - 0.048, 0.064, 0, chalk, lamp)
    door(s, 12.202, 1.49, 2.707, cream)
    logo(x, 2.199, front + .076, 1.193, .287, 0xf6f5ee)
  }
  // Wheelbarrow with sloping tray, tubular stand and rubber wheel.
  const x = 2.668
  run(x, 0.533, 1.702, 0.846, 0.285, 0.508, 0xb2321c, metal)
  for (const d of both) {
    put(x + d * 0.452, 0.545, 1.706, 0.138, 0.289, 0.516, 0xc84429, metal, 0.713, 0.911, -d * 0.371)
    put(x - 0.216 + d * 0.083, 0.237, 1.670, 0.031, 0.393, 0.032, steel, metal, 0.548, 1, -d * 0.369)
    put(x - 0.111, 0.49, 1.460 + d * 0.199, 1.616, 0.039, 0.051, steel, metal, 0.633, 1, -0.271)
  }
  run(x, 0.704, 1.725, 1.123, 0.048, 0.55, 0xe45038)
  put(x + 0.51, 0.239, 1.573, 0.377, 0.377, 0, ink, medallion)
  put(x + 0.51, 0.239, 1.582, 0.179, 0.179, 0, steel, medallion)
  numerals(s, 1.138, 1.952, '24')
}

// Subtle steel and timber figures in the window echo the boutique's rail,
// drop bulbs and the two formal/casual collections visible through the glass.
function display(s: Shopfront, x: number, tone: number, formal: boolean) {
  const { put, run } = s
  run(x, 0.33, 0.213, 1.336, 0.099, 0.149, gold, metal)
  put(x, 1.24, 0.146, 0.039, 1.782, 0, gold)
  put(x, 2.025, 0.16, 0.265, 0.334, 0, 0xd7b99b, medallion)
  put(x, 1.833, 0.16, 0.127, 0.195, 0, 0xd3b394)
  put(x, 1.556, 0.16, 0.403, 0.513, 0, tone, flute, 0.768, 1)
  for (const d of both) {
    put(x + d * 0.261, 1.53, 0.168, 0.146, 0.537, 0, tone, flute, 0.75, 1, d * 0.287)
    if (formal) {
      put(x + d * 0.202, 0.906, 0.164, 0.202, 0.893, 0, tone, flute, 0.73, 1, d * 0.194)
    } else {
      put(x + d * 0.109, 0.887, 0.164, 0.196, 0.869, 0, 0xc0ad99, flute, 0.623, 0.911, d * 0.046)
    }
    put(x + d * 0.127, 0.407, 0.162, 0.209, 0.081, 0, 0x423930)
  }
  if (formal) {
    put(x, 0.899, 0.171, 0.407, 0.917, 0, tone, flute, 0.679, 1)
    for (const d of both) put(x + d * 0.134, 0.918, 0.174, 0.019, 0.864, 0, tone, 0, 0.54, 0.931, d * 0.078)
  }
  put(x, 1.346, 0.177, 0.428, 0.037, 0, gold, metal)
  put(x, 1.649, 0.176, 0.061, 0.092, 0, gold, medallion)
  for (const a of both) put(x + a * 0.053, 1.738, 0.176, 0.014, 0.183, 0, gold, metal, 1, 1, -a * 0.52)
}
function jdc(s: Shopfront) {
  const { f, put, run, logo } = s
  const { w } = f
  wall(s, 0xf5dfcc, tiles)
  parapet(s, 3.719, 3, 0xf3ebdc, true)
  put(0, 1.794, 0.104, w - 0.045, 3.489, 0.098, 0xc6b09b, wood)
  const width = w * 0.34
  for (const d of both) {
    const x = d * w * 0.307
    transom(s, x, 1.591, width, 2.428, graphite)
    put(x, 1.591, 0.219, width - 0.047, 2.39, 0, steel, 30)
    run(x, 0.208, 0.234, width + 0.166, 0.298, 0.21, 0xc6b89f, stone)
    display(s, x - d * 0.456, d < 0 ? 0x963c4b : 0xe9dbcf, d < 0)
    display(s, x + d * 0.54, d < 0 ? 0x3e5261 : 0x5c4840, d < 0)
    for (let j = 0; j < 4; j++) {
      const u = x - 0.957 + j * 0.623,
        drop = 0.241 + 0.308 * (1 + sin(j * 3.905)) * 0.5
      put(u, 2.806 - drop * 0.5, 0.191, 0.013, drop, 0, gold)
      put(u, 2.804 - drop, 0.199, 0.116, 0.159, 0, 0xffdb9c, medallion)
      put(u, 2.804 - drop, 0.206, 0.068, 0.107, 0, 0xffd49d, lamp)
    }
    run(x, 2.808, 0.217, width + 0.22, 0.046, 0.179, gold, metal)
    for (const a of both) run(x + a * (width * 0.5 + 0.126), 1.612, 0.196, 0.038, 2.517, 0.182, gold, metal)
  }
  door(s, 0, w * 0.215, 2.812, 0xae9173)
  run(0, 3.212, 0.233, w - 0.059, 0.786, 0.209, 0xf6efdd, stone)
  run(0, 3.659, 0.311, w - 0.085, 0.126, 0.302, graphite, iron)
  logo(0, 3.205, 0.239, 2.83, 0.763, 0xf6efdd)
  numerals(s, w * 0.5 - 0.182, 2.254, '3')
}
function vehicles(s: Shopfront) {
  const { f, put, run, logo, label } = s
  // Ronda del Valle 70, September 2026. A residential brass gate separates
  // two independent black display windows. The sign spans all three bays.
  const trim = 0xbd6549, black = 0x191c20, brass = 0xc49b50
  wall(s, 0xf2cda5, tiles)
  const { w } = f
  parapet(s, 3.51, 3, trim, true)
  run(0, 0.357, 0.087, w, 0.666, 0.079, 0x868485, plinth)
  run(0, 0.702, 0.1, w, 0.038, 0.064, 0x686966, stone)
  for (const d of both) {
    const x = d * w * 0.324, span = 3.728
    run(x, 1.473, 0.114, span + 0.32, 2.895, 0.088, trim, plaster)
    transom(s, x, 1.493, span, 2.631, black)
    run(x, 0.37, 0.187, span + 0.143, 0.456, 0.068, black, iron)
    run(x, 0.61, 0.192, span + 0.157, 0.035, 0.087, 0x424143, iron)
    if (d < 0) put(x, 1.533, 0.143, span, 1.821, 0, 0x722333, smokedGlass, 0.294, 0.953, 0, 0, 0.23)
    for (const a of both) {
      put(x + a * 0.928, 2.574, 0.153, 1.813, 0.395, 0, black, pane, 0.768, 1, 0, 0, 0.228)
      run(x + a * (span / 2), 1.491, 0.197, 0.063, 2.684, 0.076, black, iron)
    }
    run(x, 1.484, 0.202, 0.068, 2.664, 0.091, black, iron)
    put(x, 1.479, 0.181, span - 0.052, 1.673, 0, steel, 30)
    run(x, 2.341, 0.203, span, 0.068, 0.085, black, iron)
    // The projected 3D stock is added by showWindows in dealership.ts.
    // These lights and ribs show through the open space above the bonnets.
    for (const a of both) {
      put(x + a * 1.382, 1.453, 0.145, 0.042, 1.611, 0, 0x767a80, metal)
      put(x + a * 0.946, 2.152, 0.146, 1.334, 0.028, 0, 0xf0f0ef, lamp)
    }
    run(x, 2.808, 0.211, span + 0.128, 0.074, 0.112, black, iron)
  }
  run(0, 1.499, 0.131, 2.018, 2.826, 0.127, trim, plaster)
  run(0, 1.462, 0.145, 1.709, 2.628, 0.078, black, iron)
  for (const d of both) {
    const x = d * 0.416
    run(x, 0.554, 0.172, 0.806, 0.718, 0.053, 0x8c6632, metal)
    run(x, 0.544, 0.178, 0.694, 0.608, 0.016, brass, metal)
    for (const u of both) run(x + u * 0.392, 1.464, 0.194, 0.046, 2.622, 0.063, brass, metal)
    for (let k = -3; k <= 3; k++) {
      const ox = x + k * 0.096
      run(ox, 1.828, 0.189, 0.019, 1.837, 0.029, brass, metal)
      put(ox, 2.146, 0.201, 0.059, 0.059, 0, brass, metal, 0.74, 1.18, 0.785)
    }
    for (const y of [0.212, 0.913, 1.194, 2.305, 2.747])
      run(x, y, 0.199, 0.823, 0.043, 0.046, brass, metal)
    run(d * 0.102, 1.216, 0.247, 0.039, 0.371, 0.049, brass, metal)
  }
  run(0, 0.103, 0.372, 1.961, 0.159, 0.354, steel, stone)
  run(0, 3.16, 0.194, w - 0.233, 0.451, 0.134, 0xfaf9f4)
  run(0, 3.391, 0.225, w - 0.182, 0.036, 0.202, steel, metal)
  label(-3.578, 3.159, 0.206, 4.615, 0.269, 'Alquiler de Vehículos sin conductor', 'civic')
  label(0.457, 3.159, 0.206, 2.384, 0.289, 'vitalquiler.com', 'tile')
  logo(4.162, 3.16, 0.209, 2.809, 0.421, 0xffffff)
  numerals(s, 1.235, 2.209, '70')
}

// The cream frontage turns onto the long side street on the right,
// marking the corner in a different way from the independent workshop.
function side(s: Shopfront) {
  const { f, put, run, label } = s
  const { w } = f
  wall(s, 0xf1d1b3, tiles)
  parapet(s, 3.664, 6, 0xf6e6ce, true)
  run(0, 6.859, 0.233, w, 0.16, 0.212, 0xd1a164, plaster)
  run(0, 1.819, 0.094, w, 3.571, 0.091, 0xf7f5ef, plaster)
  run(0, 0.412, 0.118, w, 0.764, 0.116, 0xcda983, brick)
  // The number 2A frontage turns the corner onto Reina María Cristina.
  // Three windows lead to the neighbouring residential entrance.
  const blue = 0x213753
  for (let i = 0; i < 3; i++) {
    const x = -w * 0.5 + 2.532 + i * 4.826
    transom(s, x, 1.836, 3.72, 2.028, chalk)
    put(x, 1.836, 0.182, 3.644, 1.987, 0, steel, 30)
    run(x, 0.793, 0.205, 3.914, 0.087, 0.179, cream, stone)
    for (const a of both) run(x + a * 0.633, 1.839, 0.196, 0.042, 2.047, 0.064, chalk, metal)
    for (const a of [-1, 0, 1]) {
      saw(s, x + a * 1.227, 0.942, i % 2 ? 1 : -1)
      saw(s, x + a * 1.227, 1.674, i % 2 ? -1 : 1)
    }
    run(x, 1.612, 0.184, 3.731, 0.038, 0.097, steel, metal)
    put(x, 2.489, 0.201, 3.715, 0.329, 0, blue)
    label(x, 2.489, 0.208, 2.25, 0.288, ['Husqvarna', '05 Maquinaria', 'Bosque y Jardín'][i], 'brass')
  }
  run(-w * 0.5 + 7.346, 3.163, 0.355, 14.688, 0.392, 0.351, blue)
  door(s, 4.814, 1.493, 2.709, 0xb5ab9b)
  run(9.059, 1.409, 0.143, 4.796, 2.693, 0.14, 0x795b43, gate)
  run(-w * 0.5 + 0.539, 2.89, 0.213, 0.914, 0.337, 0.076, chalk, stone)
  label(-w * 0.5 + 0.539, 2.897, 0.221, 0.873, 0.225, 'REINA M. CRISTINA', 'tile')
}
function saw({ put }: Shopfront, x: number, y: number, d: number) {
  put(x + d * 0.238, y + 0.053, 0.16, 0.551, 0.113, 0, 0xbbbdba, metal)
  put(x + d * 0.261, y + 0.054, 0.166, 0.449, 0.037, 0, 0x373f44)
  put(x - d * 0.171, y + 0.124, 0.166, 0.354, 0.259, 0, orange, flute, 0.727, 1.072)
  put(x - d * 0.341, y + 0.168, 0.168, 0.104, 0.333, 0, ink)
  put(x - d * 0.143, y + 0.32, 0.165, 0.249, 0.066, 0, ink)
  put(x - d * 0.125, y + 0.235, 0.167, 0.089, 0.23, 0, ink, 0, 1, 1, d * 0.351)
  put(x - d * 0.217, y + 0.118, 0.17, 0.106, 0.106, 0, chalk, medallion)
}
function machinery(s: Shopfront) {
  const { f, put, run, logo, label } = s
  const { w } = f
  wall(s, 0xf1d1b3, tiles)
  parapet(s, 3.664, 2, 0xf6e6ce, true)
  const blue = 0x213753
  run(0, 1.819, 0.094, w, 3.571, 0.091, 0xf7f5ef, plaster)
  run(0, 0.412, 0.118, w, 0.764, 0.116, 0xcda983, brick)
  for (const d of both) {
    const u = d * 2.137
    transom(s, u, 1.825, 1.583, 1.983, chalk)
    put(u, 1.825, 0.193, 1.522, 1.92, 0, steel, 30)
    for (let i = 0; i < 3; i++) {
      const y = 0.926 + i * 0.568
      put(u, y, 0.151, 1.538, 0.051, 0, cream, metal)
      saw(s, u, y + 0.046, d)
    }
  }
  door(s, 0, 2.161, 2.849, chalk)
  for (const a of both) run(a * 0.569, 0.416, 0.179, 1.012, 0.468, 0.055, chalk, metal)
  run(0, 3.163, 0.355, w, 0.392, 0.352, blue)
  run(0, 3.368, 0.369, w, 0.034, 0.345, 0x5e7181, metal)
  for (const d of both) {
    label(2.226 * d, 3.16, 0.364, 1.898, 0.289, d < 0 ? 'Husqvarna' : 'Bosque y Jardín', 'brass')
  }
  label(0, 3.158, 0.364, 2.184, 0.321, '05 Maquinaria', 'brass')
  logo(0, 2.608, 0.185, 1.876, 0.284, 0xf6f5ee)
  numerals(s, -w * 0.5 + 0.183, 2.028, '2A')
}
function workshop(s: Shopfront) {
  const { f, put, run, label } = s
  const { w } = f
  wall(s, 0xf8f7ef)
  run(0, 0.367, 0.105, w, 0.708, 0.103, 0x888987, plinth)
  const x = -1.087, width = 4.148, blue = 0x183359
  transom(s, x, 1.423, width, 2.548, 0x838585)
  // A real scissor lattice assembled out of crossed straps and verticals.
  const pitch = width / 14
  for (let j = 0; j < 15; j++) {
    const u = x + (j - 7) * pitch
    run(u, 1.426, 0.198, 0.035, 2.526, 0.042, steel, metal)
    if (j === 14) continue
    for (let k = 0; k < 4; k++) {
      const y = 0.483 + k * 0.624
      for (const d of both) put(u + pitch / 2, y, 0.202 + d * 0.006, 0.022, 0.696, 0, steel, metal, 0.67, 1, d * 0.443)
    }
  }
  run(x, 2.797, 0.255, width + 0.236, 0.203, 0.209, steel, ribbed)
  run(2.316, 1.407, 0.14, 1.898, 2.697, 0.137, 0x838182, stone)
  run(2.316, 1.342, 0.161, 1.521, 2.436, 0.065, 0x584933, gate)
  put(2.316, 1.946, 0.167, 1.244, 0.546, 0, 0x3e3a32, pane)
  run(2.316, 0.098, 0.353, 1.805, 0.127, 0.341, steel, stone)
  run(3.154, 2.362, 0.186, 0.182, 0.254, 0.062, graphite, stone)
  label(3.154, 2.362, 0.192, 0.151, 0.236, '7', 'brass')
  run(x, 3.148, 0.205, 4.628, 0.56, 0.176, 0xf9f8f2)
  label(x, 3.144, 0.217, 3.613, 0.526, '05 Maquinaria', 'civic')
  put(x - 1.112, 1.747, 0.224, 1.421, 0.419, 0, blue)
  label(x - 1.112, 1.754, 0.231, 1.287, 0.323, 'Husqvarna', 'brass')
}

export function comercios(s: Shopfront): boolean {
  const { project, address, w } = s.f
  switch (project) {
    case 'autos-rs-montijo':
      vehicles(s)
      return true
    case 'jdc-gallery':
      jdc(s)
      return true
    case 'gonzalez-del-viejo':
      if (address.includes('Colón')) colon(s)
      else rivera(s)
      return true
    case '05-maquinaria':
      if (w > 15) side(s)
      else if (address.includes('Huertas')) workshop(s)
      else machinery(s)
      return true
    default:
      return false
  }
}
