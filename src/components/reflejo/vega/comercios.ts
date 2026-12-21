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
  canvas = 10,
  metal = 13,
  tiles = 14,
  stone = 15,
  cladding = 16,
  flute = 17,
  arch = 18,
  foyer = 19,
  medallion = 21,
  screen = 22,
  fanlight = 23,
  lamp = 27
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
function awning({ put, run }: Shopfront, x: number, y: number, w: number, cloth: number) {
  put(x, y, 0.465, w, 0.794, 0.038, cloth, canvas, 0.773, 1, 0, -1.077, 0.21)
  run(x, y - 0.273, 0.806, w, 0.193, 0.04, cloth)
  for (const d of both) run(x + d * (w * 0.5 - 0.137), y - 0.204, 0.799, 0.037, 0.038, 0.69, steel, metal)
}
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
function colon(s: Shopfront) {
  const { f, put, run, label, logo } = s
  const { w, h } = f
  wall(s, 0xe4d6be)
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
  run(0, 1.706, 0.088, w, 3.379, 0.079, 0xe1dfd0, stone)
  run(0, 0.291, 0.134, w, 0.506, 0.128, 0x6a6a69, plinth)
  for (const d of both) {
    const x = d * 5.061
    transom(s, x, 1.573, 5.724, 1.934, steel)
    shelves(s, x, 5.497, 0.623, 2, 10)
    put(x, 1.931, 0.162, 1.82, 0.647, 0, olive)
    label(x, 1.936, 0.17, 1.603, 0.443, 'ferrOkey', 'brass')
    transom(s, d * 11.599, 1.506, 2.658, 2.041, steel)
    put(d * 11.59, 2.89, 0.178, 3.396, 0.563, 0.052, 0xb7afa4, shutter)
    put(d * 8.766, 1.684, 0.181, 0.476, 3.306, 0.159, olive)
  }
  door(s, 0, 3.48, 2.564, graphite)
  door(s, 9.705, 1.198, 2.561, steel)
  run(-9.618, 1.312, 0.181, 1.297, 2.462, 0.075, 0x585452, gate)
  run(0, 3.021, 0.233, 18.002, 0.918, 0.208, olive)
  logo(0, 3.029, 0.244, 5.322, 0.885, 0xfdfdf9)
  for (const d of both) {
    label(d * 5.636, 3.013, 0.248, 4.81, 0.478, d < 0 ? 'Ferretería' : 'Hogar y jardín', 'civic')
    awning(s, d * 5.083, 2.446, 5.649, 0xb7c74b)
  }
  numerals(s, 1.991, 1.952, '24')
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
  wall(s, 0xf2eee6)
  const { w } = f
  parapet(s, 3.867, 4, 0xe1e1dc, false)
  put(0, 1.952, 0.097, w, 3.772, 0, 0x57595a, cladding)
  run(0, 0.229, 0.158, w, 0.367, 0.133, 0x525051, plinth)
  const blue = 0x203e6e
  for (const d of both) {
    const x = d * 3.45
    transom(s, x, 1.626, 4.76, 2.698, 0xa7aaaa)
    for (let j = -1; j < 2; j++) run(x + j * 1.231, 1.604, 0.179, 0.059, 2.709, 0.055, steel, metal)
    // Car display behind the shutter line, modelled in shallow relief.
    const colour = d < 0 ? 0x839090 : 0xd9d6d1
    const c = x + d * 0.599
    put(c, 0.97, 0.151, 1.826, 0.539, 0, colour, 0, 0.561, 1)
    put(c, 1.512, 0.152, 1.872, 0.584, 0, colour, fanlight)
    put(c, 1.497, 0.154, 1.69, 0.494, 0, 0x303738, fanlight)
    put(c, 1.218, 0.158, 1.702, 0.101, 0, colour, metal)
    put(c, 0.929, 0.16, 0.961, 0.283, 0, graphite, ribbed)
    put(c, 0.791, 0.162, 1.331, 0.097, 0, 0x2d3034)
    put(c, 1.043, 0.164, 0.153, 0.064, 0, steel, medallion)
    for (const a of both) {
      put(c + a * 0.689, 0.53, 0.162, 0.279, 0.356, 0, ink)
      put(c + a * 0.719, 0.832, 0.162, 0.272, 0.106, 0, ink, ribbed)
      put(c + a * 0.58, 1.397, 0.156, 0.284, 0.133, 0, 0x596366, medallion)
      put(c + a * 0.627, 1.3, 0.157, 0.467, 0.031, 0, 0x111921, iron, 1, 1, a * 0.219)
      put(c + a * 0.887, 1.217, 0.161, 0.267, 0.089, 0, colour, metal)
      put(c + a * 0.685, 1.05, 0.163, 0.376, 0.098, 0, chalk, lamp, 1, 1, a * 0.144)
    }
    put(c, 0.872, 0.166, 0.514, 0.099, 0, chalk)
    put(c - 0.225, 0.875, 0.168, 0.044, 0.097, 0, blue)
    for (const j of [1.961, 2.387]) put(x, j, 0.152, 4.771, 0.061, 0, 0xc4d2d7, metal)
    run(x, 2.832, 0.197, 4.899, 0.243, 0.182, 0x919592, ribbed)
    run(x, 3.426, 0.217, 4.899, 0.663, 0.171, 0xefece7, metal)
    label(x + d * 0.791, 3.443, 0.226, 2.404, 0.209, d < 0 ? 'VENTA · OCASIÓN' : 'ALQUILER', 'tile')
  }
  door(s, 0, 1.592, 2.813, 0x9ca6a6)
  run(0, 3.396, 0.25, 5.949, 0.884, 0.143, chalk)
  logo(0, 3.414, 0.257, 5.649, 0.831, 0xffffff)
  for (const d of both) run(0, d * 0.445 + 3.371, 0.277, w, 0.046, 0.239, d < 0 ? 0xcc2d29 : blue, metal)
  numerals(s, 0.932, 2.202, '70')
}

// The cream frontage turns onto the long side street on the right,
// marking the corner in a different way from the independent workshop.
function side(s: Shopfront) {
  const { f, put, run, label } = s
  const { w } = f
  wall(s, 0xf5ebd7, tiles)
  run(0, 0.378, 0.129, w, 0.69, 0.105, 0x806454, plinth)
  parapet(s, 3.664, 6, 0xf0e3c9, true)
  run(0, 6.859, 0.233, w, 0.16, 0.212, 0xd1a164, plaster)
  for (let i = 0; i < 6; i++) {
    const x = w * ((i + 0.5) / 6 - 0.5)
    if (i === 1 || i === 4) {
      run(x, 1.421, 0.142, 2.369, 2.69, 0.13, 0x705038, gate)
      put(x, 2.917, 0.138, 2.369, 0.448, 0, graphite, arch)
    } else {
      run(x, 1.833, 0.149, 1.451, 2.176, 0.139, 0xe6d6bc, plaster)
      put(x, 1.812, 0.151, 1.286, 1.922, 0, 0x5f554c, pane)
      put(x, 1.799, 0.201, 1.354, 1.985, 0, 0x3c3934, screen)
    }
  }
  run(-w * 0.5 + 0.539, 2.91, 0.191, 0.871, 0.513, 0.093, chalk, stone)
  label(-w * 0.5 + 0.539, 2.9, 0.197, 0.778, 0.283, 'BARBAÑO', 'tile')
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
  wall(s, 0xf2e5cf, tiles)
  parapet(s, 3.633, 2, 0xf3e7d2, true)
  const blue = 0x203d5d
  run(0, 1.861, 0.094, w, 3.611, 0.086, 0xd8d5c6, cladding)
  run(0, 0.23, 0.124, w, 0.344, 0.118, blue, plinth)
  for (const d of both) {
    const u = d * 2.013
    transom(s, u, 1.651, 2.189, 2.257, steel)
    run(u, 0.292, 0.219, 2.29, 0.418, 0.201, blue)
    for (let i = 0; i < 3; i++) {
      const y = 0.635 + i * 0.581
      put(u, y, 0.151, 2.077, 0.051, 0, cream, metal)
      for (let j = 0; j < 2; j++) saw(s, u + (j - 0.5) * 0.995, y + 0.04, d)
    }
    put(u, 2.554, 0.162, 2.116, 0.361, 0, blue)
    label(u, 2.55, 0.169, 1.494, 0.251, d < 0 ? 'Husqvarna' : 'Jardinería', 'brass')
  }
  door(s, 0, 1.49, 2.765, steel)
  run(0, 3.19, 0.229, w - 0.096, 0.843, 0.181, 0xecefe9, metal)
  logo(0, 3.191, 0.236, 4.954, 0.774, 0xf7f7f3)
  run(0, 2.794, 0.271, w - 0.079, 0.058, 0.222, 0x456736)
  numerals(s, -w * 0.5 + 0.196, 2.023, '2A')
}
function workshop(s: Shopfront) {
  const { f, put, run, logo, label } = s
  const { w } = f
  wall(s, 0xddcdb3)
  put(0, 1.495, 0.069, w, 2.883, 0, 0xd6ac8b, brick)
  run(0, 0.223, 0.126, w, 0.349, 0.115, 0x8e8d87, plinth)
  run(-1.188, 1.394, 0.166, 4.105, 2.71, 0.155, graphite, iron)
  put(-1.19, 1.388, 0.176, 3.884, 2.618, 0, 0x989d99, ribbed)
  for (let j = 0; j < 4; j++) put(-2.526 + j * 0.893, 1.745, 0.182, 0.71, 0.256, 0, graphite, pane)
  run(1.751, 1.204, 0.147, 1.192, 2.292, 0.135, 0x4c5551, gate)
  put(1.765, 1.971, 0.154, 0.949, 0.493, 0, 0x3e3a32, pane)
  run(2.943, 1.775, 0.18, 0.729, 0.897, 0.162, 0x807d72, shutter)
  run(0, 3.086, 0.261, w, 0.734, 0.237, 0xf3f2ea, metal)
  logo(-1.267, 3.109, 0.273, 4.419, 0.665, 0xf8f8ed)
  put(2.265, 3.08, 0.271, 2.463, 0.561, 0, 0x354f37)
  label(2.254, 3.08, 0.279, 2.303, 0.257, 'SERVICIO TÉCNICO', 'brass')
  run(0, 2.691, 0.389, w, 0.068, 0.34, 0x405e44)
  numerals(s, 2.451, 2.156, '7')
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
