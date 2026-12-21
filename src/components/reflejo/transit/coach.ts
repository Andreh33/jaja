import { Metal } from './metal';

const ivory = 0xd9d3bb,
  black = 0x152122,
  carbon = 0x111618,
  window = 0x32484e,
  alloy = 0x879391,
  white = 0xf5ebd3;
const amber = 0xff9522,
  chrome = 0xc0c7bf,
  red = 0xc12d21;
const sides = [-1, 1];
export const axles = [-2.833, 2.788];

export function tyre(mobile: boolean) {
  const b = new Metal();
  b.rod(-0.164, 0, 0, 0.14, 0, 0, 0.92, 0x191b1d);
  b.rod(0.13, 0, 0, 0.176, 0, 0, 0.838, 0x252728);
  b.rod(0.156, 0, 0, 0.181, 0, 0, 0.661, 0x111719);
  b.rod(0.14, 0, 0, 0.196, 0, 0, 0.573, alloy);
  b.rod(0.177, 0, 0, 0.203, 0, 0, 0.487, 0x444c4c);
  b.rod(0.195, 0, 0, 0.23, 0, 0, 0.344, chrome);
  b.rod(0.218, 0, 0, 0.259, 0, 0, 0.182, 0x5c6363);
  for (let i = 0; i < 10; i++) {
    const s = Math.sin((2 * i * Math.PI) / 10),
      c = Math.cos((2 * i * Math.PI) / 10);
    b.rod(0.195, s * 0.205, c * 0.205, 0.205, s * 0.205, c * 0.205, 0.06, 0x181818);
    if (!mobile) b.rod(0.228, s * 0.131, c * 0.131, 0.242, s * 0.131, c * 0.131, 0.036, 0x495252);
  }
  if (!mobile)
    for (let i = 0; i < 32; i++) {
      const angle = (i * Math.PI) / 16;
      b.box(
        -0.007,
        0.456 * Math.cos(angle),
        0.456 * Math.sin(angle),
        0.287,
        0.014,
        0.026,
        0x282826,
        false,
        angle,
      );
    }
  return b.bake();
}
export function leaf() {
  const b = new Metal();
  for (const d of sides) {
    b.box(0, 0, d * 0.243, 0.063, 2.115, 0.061, black);
    b.box(0, d * 0.997, 0, 0.063, 0.121, 0.547, black);
  }
  b.box(0, -0.027, 0, 0.063, 0.096, 0.547, black);
  b.box(-0.036, -0.489, 0, 0.014, 0.848, 0.452, window);
  for (const d of sides) b.box(-0.034, 0, d * 0.251, 0.022, 2.112, 0.014, alloy);
  b.box(0.072, 0, 0, 0.053, 0.063, 0.563, amber);
  b.box(-0.039, -0.027, 0, 0.011, 0.032, 0.546, ivory);
  b.rod(0.103, -0.618, 0, 0.103, 0.615, 0, 0.026, amber);
  return b.bake();
}
export function carriage(tint: number, seed: number, mobile: boolean) {
  const b = new Metal(),
    g = new Metal(),
    l = new Metal();
  // Low floor and raised wheel boxes. Separate openings for the two sets of
  // right-hand doors, a lowered windscreen and the rear ventilation module.
  b.box(0, 0.429, 0, 1.971, 0.32, 9.42, black, true);
  b.box(0, 0.637, 0, 2.34, 0.182, 9.55, 0x504d45);
  b.box(0, 2.932, 0, 2.407, 0.156, 9.664, ivory, true);
  b.box(0, 3.045, -0.59, 1.713, 0.18, 4.914, alloy, true);
  b.box(0, 3.069, -0.46, 1.647, 0.142, 4.421, ivory, true);
  for (const z of [-1.695, 0.735]) {
    b.rod(0, 3.117, z, 0, 3.148, z, 0.875, black);
    b.rod(0, 3.138, z, 0, 3.153, z, 0.716, 0x666d66);
    for (let j = -4; j <= 4; j++) b.box(0, 3.155, z + j * 0.079, 0.806 - 0.021 * j * j, 0.017, 0.024, black);
  }
  const doors = [-1.11, 4.028];
  for (const s of sides) {
    const x = s * 1.185;
    b.box(x, 2.944, 0, 0.091, 0.143, 9.525, tint, true);
    b.box(x, 2.855, 0, 0.095, 0.025, 9.52, ivory);

    b.box(x, 2.736, 0, 0.081, 0.303, 9.598, black);
    b.box(x, 2.578, 0, 0.082, 0.041, 9.589, alloy);
    const runs =
      s < 0
        ? [
            [-4.73, -1.7],
            [-0.52, 3.437],
            [4.62, 4.73],
          ]
        : [[-4.73, 4.73]];
    for (const [a, end] of runs) {
      const z = (a + end) * 0.5,
        len = end - a;
      b.box(x, 1.194, z, 0.08, 0.29, len, tint);
      b.box(x, 1.331, z, 0.084, 0.093, len, ivory);
      b.box(x, 1.387, z, 0.088, 0.034, len, black);
      b.box(x + s * 0.04, 1.262, z, 0.009, 0.014, len, ivory);
      // Visually open tinted windows let the seated passengers read from a distance.
      g.box(x, 1.984, z, 0.028, 1.211, len, 0x698b92);
      for (const u of [a + 0.047, end - 0.047]) b.box(x, 1.985, u, 0.083, 1.2, 0.087, black);
      for (let j = a + 1.245; j < end - 0.3; j += 1.271) {
        b.box(x, 1.985, j, 0.082, 1.202, 0.053, black);
        b.box(x + s * 0.045, 1.985, j, 0.019, 1.182, 0.016, alloy);
      }
      b.box(x, 2.357, z, 0.042, 0.034, len, black);
      const blocks = [a, ...axles.flatMap((k) => [k - 0.56, k + 0.56]).filter((k) => k > a && k < end), end];
      for (let i = 1; i < blocks.length; i++) {
        const hi = blocks[i],
          lo = blocks[i - 1],
          centre = (lo + hi) * 0.5;
        if (axles.some((k) => Math.abs(k - centre) < 0.548)) continue;
        b.box(x, 0.674, centre, 0.079, 0.76, hi - lo, tint);
        b.box(x + s * 0.041, 0.549, centre, 0.008, 0.015, hi - lo, ivory);
        b.box(x + s * 0.041, 0.583, centre, 0.008, 0.011, hi - lo, alloy);
        b.box(x + s * 0.002, 0.347, centre, 0.086, 0.117, hi - lo, black);
        b.box(x + s * 0.003, 0.44, centre, 0.091, 0.038, hi - lo, chrome);
        for (const edge of [lo + 0.023, hi - 0.023])
          b.box(x + s * 0.04, 0.728, edge, 0.014, 0.547, 0.013, black);
      }
    }
    for (const axle of axles) {
      b.box(0.863 * s, 0.843, axle, 0.53, 0.626, 1.17, black, true);
      b.arch(1.235 * s, axle, 0.467, 0.537, black);
      b.arch(1.235 * s, axle, 0.537, 0.559, chrome);
      b.arch(1.225 * s, axle, 0.558, 0.562, tint, true);
      for (const d of sides) b.box(1.191 * s, 0.372, axle + d * 0.544, 0.081, 0.165, 0.051, black);
    }
    for (const z of [-4.284, -1.972, 2.103, 4.713]) {
      b.box(x, 0.506, z, 0.092, 0.102, 0.164, black);
      l.box(s * 1.238, 0.506, z, 0.017, 0.063, 0.111, amber);
    }
    b.box(x, 1.98, -4.572, 0.083, 1.23, 0.322, black);
    b.box(x, 2.669, 4.758, 0.095, 0.395, 0.126, black, true);
    b.box(s * 1.206, 1.774, -4.579, 0.052, 0.433, 0.168, carbon, true);
    b.box(s * 1.233, 1.879, -4.579, 0.017, 0.024, 0.171, amber);
    for (const z of [-3.515, 1.905, 3.567]) b.box(x, 2.951, z, 0.102, 0.049, 0.156, amber, true);
    for (let j = 0; j < 7; j++) b.box(s * 1.229, 0.646 + j * 0.081, -4.006, 0.022, 0.038, 1.032, black);
    for (const end of sides) {
      b.box(1.122 * s, 1.985, 4.718 * end, 0.157, 1.71, 0.155, black, true);
      b.box(1.122 * s, 0.802, 4.718 * end, 0.17, 1.069, 0.162, tint, true);
      l.box(0.916 * s, 2.932, 4.827 * end, 0.111, 0.042, 0.032, end > 0 ? amber : red);
    }
    // Tubular stays and separate, inset safety mirrors.
    b.rod(s * 1.082, 2.612, 4.628, s * 1.339, 2.508, 4.819, 0.049, black);
    b.rod(s * 1.339, 2.508, 4.819, s * 1.322, 2.248, 4.798, 0.046, black);
    b.box(s * 1.325, 2.153, 4.773, 0.164, 0.39, 0.144, black, true);
    b.box(s * 1.325, 2.181, 4.695, 0.131, 0.239, 0.018, alloy, true);
    b.box(s * 1.325, 2.007, 4.696, 0.125, 0.076, 0.018, chrome, true);
  }
  // Nose, tilted glass and destination cabinet.
  b.box(0, 2.733, 4.749, 2.324, 0.402, 0.228, black, true);
  b.box(0, 1.054, 4.72, 2.396, 0.282, 0.294, tint, true);
  b.box(0, 0.752, 4.743, 2.427, 0.358, 0.32, ivory, true);
  b.box(0, 0.478, 4.745, 2.399, 0.249, 0.318, black, true);
  g.box(0, 1.853, 4.804, 2.165, 1.39, 0.04, 0x719196, false, -0.051);
  b.box(0, 1.853, 4.807, 0.044, 1.39, 0.047, black, false, -0.051);
  for (const s of sides) {
    const u = s * 0.573;
    b.rod(u, 1.156, 4.874, u - 0.212, 1.479, 4.867, 0.026, black);
    b.rod(u - 0.563, 1.362, 4.866, u + 0.164, 1.501, 4.866, 0.035, black);
    b.box(0.869 * s, 0.782, 4.89, 0.486, 0.213, 0.053, black, true);
    b.box(0.868 * s, 0.898, 4.887, 0.454, 0.022, 0.042, alloy);
    for (const j of [0, 1, 2])
      b.rod(s * (0.718 + j * 0.147), 0.787, 4.902, s * (0.718 + j * 0.147), 0.787, 4.922, 0.137, alloy);
    b.box(0.793 * s, 0.505, 4.888, 0.294, 0.127, 0.03, alloy, true);
    l.box(0.793 * s, 0.505, 4.907, 0.235, 0.034, 0.018, white);
    for (const i of [0, 1, 2])
      l.rod(
        s * (0.718 + i * 0.147),
        0.787,
        4.906,
        s * (0.718 + i * 0.147),
        0.787,
        4.924,
        0.112,
        i === 2 ? amber : white,
      );
    b.box(s * 1.112, 1.873, 4.812, 0.121, 1.361, 0.115, black, true, -0.05);
    for (const z of [-4.682, -2.116, 1.294, 3.295])
      b.rod(s * 0.653, 0.69, z, s * 0.653, 2.93, z, 0.033, amber);
    b.rod(s * 0.659, 2.437, -4.536, s * 0.659, 2.437, 4.199, 0.035, amber);
  }
  for (let i = 0; i < 4; i++) b.box(0, 0.686 + 0.055 * i, 4.907, 1.04, 0.024, 0.016, black);
  b.box(0, 1.461, -4.746, 2.351, 2.317, 0.24, tint, true);
  b.box(0, 2.609, -4.768, 2.332, 0.633, 0.199, black, true);
  b.box(0, 0.417, -4.776, 2.37, 0.223, 0.227, black, true);
  for (let i = 0; i < 8; i++) b.box(0, 0.646 + i * 0.073, -4.868, 1.654, 0.041, 0.036, black);
  for (const s of sides)
    for (let j = 0; j < 3; j++) {
      b.box(s * 0.967, 0.73 + j * 0.154, -4.851, 0.163, 0.149, 0.055, black);
      l.box(s * 0.967, 0.73 + j * 0.154, -4.881, 0.122, 0.086, 0.02, j === 2 ? amber : red);
    }
  for (const z of doors) {
    for (const s of sides) b.box(-1.156, 1.534, z + s * 0.573, 0.126, 2.127, 0.074, black);
    b.box(-1.028, 0.544, z, 0.378, 0.122, 1.172, black);
    b.box(-1.189, 0.612, z, 0.069, 0.021, 1.135, amber);
  }
  // The driver's station is slightly raised, with a ticket console and wheel.
  b.box(0.635, 1.137, 4.592, 1.001, 0.661, 0.398, black, true);
  // Instrument binnacle. Dial graduations and warning lights share one
  // emissive mesh with the exterior lamps. The cyan strip is the live needle.
  b.box(0.663, 1.51, 4.663, 0.538, 0.194, 0.204, black, true);
  b.box(0.663, 1.524, 4.557, 0.496, 0.151, 0.018, carbon, true);
  b.box(0.663, 1.606, 4.552, 0.529, 0.018, 0.118, black, true);
  b.box(0.66, 1.601, 4.486, 0.503, 0.004, 0.003, 0x617074);
  b.rod(0.66, 1.533, 4.559, 0.66, 1.533, 4.539, 0.139, 0x5d6869);
  b.rod(0.66, 1.533, 4.539, 0.66, 1.533, 4.534, 0.134, 0x0b1214);
  for (let j = 0; j <= 20; j++) {
    const angle = (j / 20 - 0.5) * 4.4;
    const x = Math.sin(angle),
      y = Math.cos(angle);
    const long = j % 2 === 0;
    const inner = long ? 0.047 : 0.054;
    l.rod(
      0.66 + x * inner,
      1.533 + y * inner,
      4.531,
      0.66 + x * 0.061,
      1.533 + y * 0.061,
      4.531,
      long ? 0.0032 : 0.0018,
      j < 17 ? 0xeee7d3 : 0xe78547,
    );
  }
  l.box(0.66, 1.551, 4.526, 0.004, 0.064, 0.003, 0x39e8f4);
  b.rod(0.66, 1.533, 4.529, 0.66, 1.533, 4.521, 0.014, alloy);
  for (const s of sides) {
    const u = 0.66 + s * 0.146;
    b.box(u, 1.534, 4.546, 0.122, 0.079, 0.014, 0x0f1819, true);
    for (let i = 0; i < 8; i++) {
      const v = u + 0.044 - i * 0.012;
      const len = i < (s < 0 ? 5 : 7) ? 0.026 : 0.011;
      l.box(v, 1.515 + len * 0.5, 4.536, 0.008, len, 0.002, i > 5 ? 0xef924a : 0x79a299);
    }
    for (let i = 0; i < 5; i++) l.box(u + 0.043 - i * 0.021, 1.555, 4.535, 0.015, 0.003, 0.001, 0xb7d2ca);
    const edge = 0.66 + s * 0.325;
    b.box(edge, 1.452, 4.511, 0.089, 0.056, 0.19, carbon, true);
    for (let j = 0; j < 4; j++) b.box(edge, 1.481, 4.46 + j * 0.024, 0.071, 0.003, 0.01, alloy);
    b.box(0.66 + s * 0.235, 1.471, 4.562, 0.005, 0.004, 0.211, alloy);
  }
  b.box(0.254, 1.481, 4.414, 0.138, 0.059, 0.245, carbon, true);
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++) {
      const x = 0.215 + 0.039 * i,
        z = 4.339 + j * 0.066;
      b.box(x, 1.511, z, 0.031, 0.013, 0.047, 0x404547, true);
      l.box(x, 1.518, z - 0.01, 0.022, 0.001, 0.005, j === 1 ? 0xdf7c48 : 0xd7d9bb);
    }
  b.box(0.66, 1.389, 4.277, 0.112, 0.105, 0.054, 0x222525, true);
  b.rod(0.66, 1.384, 4.26, 0.66, 1.384, 4.243, 0.056, alloy);
  for (const s of sides) {
    b.rod(0.66 + s * 0.044, 1.373, 4.269, 0.66 + s * 0.181, 1.399, 4.292, 0.036, 0x222526);
    b.rod(0.66 + s * 0.055, 1.378, 4.251, 0.66 + s * 0.146, 1.397, 4.273, 0.007, alloy);
    b.rod(0.66 + s * 0.026, 1.354, 4.267, 0.66 + s * 0.057, 1.255, 4.164, 0.029, black);
  }
  b.box(0.071, 1.257, 4.246, 0.221, 0.28, 0.317, black, true);
  b.box(0.071, 1.406, 4.22, 0.169, 0.035, 0.209, 0x619c99);
  b.rod(0.66, 1.11, 4.466, 0.66, 1.383, 4.281, 0.109, carbon);
  for (let j = 0; j < 30; j++) {
    const t = (j * Math.PI) / 15,
      v = t + Math.PI / 15;
    b.rod(
      0.66 + 0.189 * Math.cos(t),
      1.381 + 0.137 * Math.sin(t),
      4.278 + 0.13 * Math.sin(t),
      0.66 + 0.189 * Math.cos(v),
      1.381 + 0.137 * Math.sin(v),
      4.278 + 0.13 * Math.sin(v),
      0.03,
      black,
    );
  }
  b.box(0.66, 0.93, 3.837, 0.532, 0.253, 0.5, black, true);
  b.box(0.66, 1.362, 3.625, 0.521, 0.733, 0.129, 0x243236, true);
  b.box(0.66, 1.763, 3.619, 0.337, 0.212, 0.133, black, true);
  const driver = new Metal();
  driver.seat(0.66, 3.856, true, seed, mobile);
  b.box(0, 1.094, 4.87, 0.622, 0.045, 0.02, chrome);
  b.rod(0, 1.094, 4.86, 0, 1.094, 4.892, 0.131, chrome);
  b.rod(0, 1.094, 4.891, 0, 1.094, 4.907, 0.092, black);
  for (const side of sides) {
    b.box(0.84 * side, 1.14, 4.852, 0.537, 0.024, 0.051, alloy);
    b.box(0.83 * side, 0.361, 4.887, 0.614, 0.041, 0.067, carbon, true);
    l.box(0.845 * side, 1.186, 4.847, 0.412, 0.018, 0.016, white);
    l.box(1.101 * side, 1.118, -4.878, 0.053, 0.445, 0.024, red);
  }
  for (const s of sides)
    for (let j = 0; j < 9; j++) {
      const z = 2.814 - j * 0.87;
      if (s < 0 && Math.abs(z + 1.11) < 0.79) continue;
      const x = s * 0.834;
      b.box(x, 0.958, z, 0.565, 0.12, 0.492, 0x455b67, true);
      b.box(x, 1.314, z - 0.232, 0.56, 0.717, 0.132, 0x344953, true, -0.097);
      b.box(x, 1.633, z - 0.256, 0.522, 0.117, 0.146, 0xcdbca3, true);
      b.box(x, 0.832, z, 0.064, 0.287, 0.206, alloy);
      if ((j + seed + (s < 0 ? 1 : 0)) % 3 === 0)
        b.seat(x, z, false, seed + j * 5 + (s < 0 ? 7 : 3), mobile);
    }
  return { body: b.bake(), glass: g.bake(), lights: l.bake(), driver: driver.bake() };
}
