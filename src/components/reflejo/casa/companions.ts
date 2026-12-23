import * as T from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import type { Pet } from './pets';

export function companion(kind: Pet, coat: string) {
  const puppy = kind === 'dog',
    kitten = kind === 'cat',
    pig = kind === 'cavy';
  const root = new T.Group(),
    body = new T.Group(),
    head = new T.Group(),
    tail = new T.Group();
  const skin = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.89 });
  const wet = new T.MeshStandardMaterial({ vertexColors: true, roughness: 0.23 });
  const ivory = '#fff4df',
    pink = '#ee988b',
    nose = puppy ? '#241718' : '#e88481',
    ear = puppy ? '#8a4c26' : kitten ? coat : '#854122';
  const white = '#fffdf8',
    brown = '#482326';
  const parts = new Map<T.Group, T.BufferGeometry[]>(),
    legs: T.Group[] = [],
    eyes: T.Group[] = [],
    ears: T.Group[] = [];
  const h = puppy ? 0.31 : kitten ? 0.205 : 0.107;
  root.add(body);
  body.add(head, tail);
  body.scale.setScalar(h);
  const standing = pig ? 0.59 : kitten ? 0.93 : 1;
  body.position.y = standing * h;
  head.position.set(0, pig ? 0.079 : kitten ? 0.56 : 0.536, pig ? 0.612 : 0.69);
  tail.position.set(0, 0.15, -0.71);
  function add(
    g: T.Group,
    geo: T.BufferGeometry,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: string,
    pitch = 0,
    roll = 0,
    yaw = 0,
  ) {
    const rgb = new T.Color(color),
      attr = geo.attributes.position,
      arr = new T.BufferAttribute(new Float32Array(attr.count * 3), 3);
    for (let i = 0; i < attr.count; i++) {
      const k = 0.95 + attr.getY(i) * 0.08 + 0.014 * Math.sin(attr.getX(i) * 38 + attr.getZ(i) * 21);
      arr.setXYZ(i, rgb.r * k, rgb.g * k, rgb.b * k);
    }
    geo.setAttribute('color', arr);
    geo.scale(a, b, c);
    geo.applyMatrix4(new T.Matrix4().makeRotationFromEuler(new T.Euler(pitch, yaw, roll)));
    geo.translate(x, y, z);
    if (!parts.has(g)) parts.set(g, []);
    parts.get(g)!.push(geo.index ? geo.toNonIndexed() : geo);
    if (geo.index) geo.dispose();
  }
  function oval(
    g: T.Group,
    x: number,
    y: number,
    z: number,
    a: number,
    b: number,
    c: number,
    color: string,
    pitch = 0,
    roll = 0,
    yaw = 0,
  ) {
    const n = a > 0.27 ? 26 : a > 0.1 ? 16 : 12;
    add(g, new T.SphereGeometry(1, n, Math.round(n * 0.72)), x, y, z, a, b, c, color, pitch, roll, yaw);
  }
  function curve(g: T.Group, pts: number[][], width: number, color: string) {
    const path = new T.CatmullRomCurve3(pts.map(([x, y, z]) => new T.Vector3(x, y, z)));
    add(g, new T.TubeGeometry(path, 9, width, 5, false), 0, 0, 0, 1, 1, 1, color);
  }
  // Rounded back, white bib and collar
  oval(
    body,
    0,
    0,
    -0.082,
    pig ? 0.56 : kitten ? 0.403 : 0.465,
    pig ? 0.531 : 0.515,
    pig ? 0.91 : 0.862,
    coat,
  );
  oval(body, 0, -0.064, 0.394, pig ? 0.51 : 0.449, pig ? 0.475 : 0.49, 0.449, ivory);
  oval(body, 0, -0.17, 0.23, 0.369, 0.376, 0.528, ivory);
  if (pig) {
    oval(body, 0, 0.03, -0.415, 0.52, 0.49, 0.61, '#603324');
    oval(body, 0, 0.043, -0.102, 0.569, 0.505, 0.455, coat);
  } else {
    oval(body, 0, 0.388, 0.57, 0.427, 0.164, 0.398, kitten ? '#b24b42' : '#157373', -0.34);
    oval(body, 0, 0.209, 0.914, 0.094, 0.1, 0.036, '#e5af52');
    oval(body, 0, 0.227, 0.946, 0.044, 0.035, 0.011, '#fff0af');
    curve(
      tail,
      kitten
        ? [
            [0, 0, 0],
            [0.04, 0.205, -0.29],
            [0.14, 0.757, -0.402],
            [0.37, 1.128, -0.34],
            [0.484, 1.036, -0.32],
          ]
        : [
            [0, 0, 0],
            [0.037, 0.173, -0.3],
            [0.113, 0.478, -0.467],
            [0.16, 0.629, -0.47],
          ],
      kitten ? 0.095 : 0.114,
      coat,
    );
    oval(
      tail,
      kitten ? 0.479 : 0.155,
      kitten ? 1.043 : 0.645,
      kitten ? -0.324 : -0.47,
      0.102,
      0.164,
      0.098,
      ivory,
      0.19,
      kitten ? 0.35 : -0.23,
    );
  }
  const w = pig ? 0.568 : kitten ? 0.665 : 0.627;
  oval(head, 0, 0, 0, w, pig ? 0.489 : kitten ? 0.565 : 0.581, pig ? 0.543 : 0.568, coat);
  if (pig) oval(head, 0, 0.06, 0.273, 0.165, 0.437, 0.29, ivory);
  if (puppy) oval(head, 0, 0.112, 0.361, 0.134, 0.417, 0.218, ivory, -0.1);
  for (const side of [-1, 1]) {
    const flap = new T.Group();
    head.add(flap);
    ears.push(flap);
    if (kitten) {
      flap.position.set(side * 0.41, 0.322, -0.044);
      // Profile the triangular ear from a rounded base to a soft tip.
      for (const inside of [false, true]) {
        const shape = new T.SphereGeometry(1, 20, 16),
          p = shape.attributes.position;
        for (let i = 0; i < p.count; i++) {
          const v = p.getY(i);
          p.setX(i, p.getX(i) * (1 - 0.66 * v) + side * 0.32 * v);
          p.setZ(i, p.getZ(i) * (1 - 0.52 * v));
        }
        shape.computeVertexNormals();
        add(
          flap,
          shape,
          0,
          inside ? 0.107 : 0.068,
          inside ? 0.097 : 0,
          inside ? 0.137 : 0.228,
          inside ? 0.243 : 0.355,
          inside ? 0.077 : 0.145,
          inside ? pink : coat,
        );
      }
    } else if (puppy) {
      flap.position.set(side * 0.455, 0.319, -0.035);
      oval(flap, side * 0.124, -0.266, 0.019, 0.212, 0.445, 0.299, ear, 0.13, 0.255 * side, 0.088 * side);
      oval(flap, side * 0.161, -0.458, 0.107, 0.166, 0.251, 0.225, ear, 0.12, 0.17 * side);
    } else {
      flap.position.set(side * 0.448, 0.297, -0.04);
      oval(flap, 0, 0, 0, 0.173, 0.162, 0.083, ear, -0.31, -side * 0.37, side * 0.69);
      oval(
        flap,
        side * 0.031,
        -0.009,
        0.063,
        0.134,
        0.117,
        0.052,
        '#cd8072',
        -0.31,
        -side * 0.37,
        side * 0.69,
      );
    }
    oval(head, 0.286 * side, -0.125, 0.247, 0.302, 0.227, 0.241, coat);
    const x = (pig ? 0.374 : kitten ? 0.284 : 0.257) * side,
      z = pig ? 0.39 : kitten ? 0.49 : 0.511;
    const eye = new T.Group();
    head.add(eye);
    eyes.push(eye);
    eye.position.set(x, 0.053, z);
    eye.rotation.y = side * (pig ? 0.78 : 0.4);
    const r = pig ? 0.104 : kitten ? 0.131 : 0.117;
    oval(eye, 0, 0, 0, r, r * 1.082, r * 0.618, kitten ? '#8cbdb0' : '#6d4031');
    oval(eye, 0, 0.012, r * 0.222, r * 0.878, r * 0.967, r * 0.535, '#16111b');
    oval(eye, -r * 0.284, r * 0.415, r * 0.686, r * 0.254, r * 0.251, r * 0.097, white);
    oval(eye, r * 0.318, -r * 0.227, r * 0.71, r * 0.116, r * 0.125, r * 0.077, '#e7ebff');
    if (puppy) oval(head, side * 0.279, 0.234, 0.446, 0.09, 0.04, 0.039, '#f8d7a4', 0, -0.22 * side);
    if (!pig) oval(head, side * 0.387, -0.105, 0.451, 0.08, 0.04, 0.018, '#e89b88', 0, 0.032, side * 0.414);
    const tip = puppy ? 0.698 : pig ? 0.569 : 0.559;
    oval(head, 0.108 * side, -0.148, puppy ? 0.546 : 0.447, 0.193, 0.151, puppy ? 0.182 : 0.128, ivory);
    curve(
      head,
      [
        [0, -0.128, tip + 0.034],
        [0, -0.173, tip + 0.026],
        [0.06 * side, -0.192, tip + 0.03],
        [0.122 * side, -0.165, tip + 0.03],
      ],
      0.011,
      brown,
    );
    if (!puppy)
      for (let k = 0; k < 3; k++) {
        const y = -0.105 - 0.043 * k;
        curve(
          head,
          [
            [side * 0.201, y, 0.557],
            [side * 0.451, y + 0.011 * (1 - k), 0.572],
            [side * (pig ? 0.689 : 0.822), y + 0.061 * (1 - k), 0.511],
          ],
          0.0048,
          '#e8dbc3',
        );
      }
    for (const end of [-1, 1]) {
      const limb = new T.Group();
      body.add(limb);
      legs.push(limb);
      limb.position.set(side * (pig ? 0.278 : 0.248), -0.177, 0.48 * end);
      const length = standing - 0.177;
      if (!pig) oval(limb, 0, -length * 0.391, 0, 0.147, length * 0.51, 0.163, end > 0 ? ivory : coat);
      oval(
        limb,
        0,
        -length + (pig ? 0.087 : 0.118),
        0.051,
        pig ? 0.113 : 0.156,
        pig ? 0.083 : 0.121,
        pig ? 0.158 : 0.206,
        pig ? '#eeb29c' : ivory,
      );
      for (const toe of [-1, 0, 1])
        oval(limb, toe * 0.071, -length + 0.068, 0.16, 0.053, 0.064, 0.086, pig ? '#f3bfad' : ivory);
    }
  }
  if (puppy) {
    oval(head, 0, -0.244, 0.656, 0.119, 0.097, 0.04, brown);
    oval(head, 0, -0.306, 0.703, 0.084, 0.093, 0.037, '#ed8183', -0.38);
  }
  const tip = puppy ? 0.745 : pig ? 0.582 : 0.598;
  oval(head, 0, -0.082, tip, puppy ? 0.105 : 0.072, puppy ? 0.068 : 0.044, 0.05, nose);
  oval(head, -0.022, -0.061, tip + 0.047, 0.02, 0.008, 0.005, puppy ? '#bdada1' : '#ffd2b8');
  // A single draw per joint, including the fine facial details.
  const merged: T.BufferGeometry[] = [];
  for (const [parent, geos] of parts) {
    const buffer = mergeGeometries(geos);
    merged.push(buffer);
    geos.forEach((g) => g.dispose());
    const mesh = new T.Mesh(buffer, eyes.includes(parent) ? wet : skin);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    parent.add(mesh);
  }
  function pose(time: number, walking: boolean, attention: number) {
    const freq = puppy ? 9 : kitten ? 7.4 : 12,
      beat = time * freq;
    const phase = time % (puppy ? 4.7 : kitten ? 5.3 : 3.64);
    const blink = 1 - 0.97 * Math.max(0, 1 - Math.abs(phase - 0.11) / 0.099);
    eyes.forEach((eye) => (eye.scale.y = blink));
    body.position.y = h * (standing + 0.021 * Math.sin(walking ? 2 * beat : time * 3.4));
    head.rotation.set(
      (walking ? 0.048 * Math.sin(beat) : 0.074 * Math.sin(2 * time)) - 0.255 * attention,
      0.153 * Math.sin(time * 1.42),
      (0.064 + 0.209 * attention) * Math.sin(time * 2.7),
    );
    tail.rotation.y = (0.416 + 0.51 * attention) * Math.sin(time * (puppy ? 9 : 3));
    ears.forEach(
      (g, i) => (g.rotation.z = (i === 0 ? 1 : -1) * (0.083 * Math.sin(time * 3 + i) + attention * 0.16)),
    );
    legs.forEach(
      (leg, j) => (leg.rotation.x = walking ? Math.sin(beat) * (j === 0 || j === 3 ? 0.457 : -0.457) : 0),
    );
  }
  return {
    root,
    pose,
    dispose() {
      merged.forEach((g) => g.dispose());
      skin.dispose();
      wet.dispose();
    },
  };
}
