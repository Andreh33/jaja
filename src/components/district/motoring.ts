import { MeshBasicMaterial, ShaderMaterial, type Group } from 'three';
import type { Workshop } from './studio';
import { black, steel } from './studio';
import { mural, plane, finish } from './surfaces';
import { tree, hedge } from './foliage';
import type { Season } from './street';

// An illuminated diagram hangs over the practice bay. Its curved approach and three cones
// echo the physical exercise below. Keep the text upright for the driver's side of the glass.
function diagram(s: Workshop) {
  return s.texture('driving-diagram', 1536, 768, (ctx) => {
    const line = (width: number, stroke: string, path: string) => {
      ctx.lineWidth = width;
      ctx.strokeStyle = stroke;
      ctx.stroke(new Path2D(path));
    };
    const bubble = (x: number, y: number, r: number, fill: string) => {
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = fill;
      ctx.fill();
    };
    const label = (x: number, y: number, text: string, size: number, color = '#effcff') => {
      ctx.font = 'bold ' + size + 'px Arial';
      ctx.fillStyle = color;
      ctx.fillText(text, x, y);
    };
    const paper = ctx.createLinearGradient(0, 0, 1536, 768);
    paper.addColorStop(0, '#1c2552');
    paper.addColorStop(1, '#0c122d');
    ctx.fillStyle = paper;
    ctx.fillRect(0, 0, 1536, 768);
    ctx.strokeStyle = '#4b78b442';
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 32; i++) for (let j = 0; j < 16; j++) ctx.strokeRect(i * 48, j * 48, 48, 48);
    label(246, 102, 'Giro a la derecha', 78);
    label(1230, 94, 'ÁGORA', 62, '#6defff');
    line(3, '#628fc877', 'M65 150 H1472');
    ctx.lineJoin = 'round';
    ctx.lineCap = 'butt';
    const road = 'M -12 343 H 646 C 878 343 974 463 974 667 V 780';
    for (const [color, size] of [
      ['#8bbadc', 306],
      ['#182444', 297],
      ['#51759b', 275],
    ] as const)
      line(size, color, road);
    ctx.setLineDash([35, 28]);
    line(7, '#a5badb', road);
    ctx.setLineDash([]);
    for (let j = 0; j < 6; j++) line(9, '#a9b5b4', 'M' + (87 + j * 147) + ' 499V731');
    line(9, '#a9b5b4', 'M87 727H822');
    for (let k = 0; k < 3; k++) {
      const x = 388 + k * 125,
        y = 247;
      bubble(x, y, 25, '#93420a');
      bubble(x, y, 19, '#ff815a');
      bubble(x, y, 9, '#fff5da');
    }
    const route = 'M 328 408 H 631 C 822 408 892 534 892 643';
    ctx.shadowColor = '#36ddfe';
    ctx.shadowBlur = 27;
    line(16, '#7cffff', route);
    line(14, '#7cffff', 'M847 600L892 661L937 600');
    ctx.shadowBlur = 0;
    for (const x of [126, 742]) {
      ctx.fillStyle = '#bad0e0';
      ctx.beginPath();
      ctx.roundRect(x, 565, 84, 133, 19);
      ctx.fill();
      ctx.fillStyle = '#273858';
      ctx.fillRect(x + 9, 598, 66, 21);
      ctx.fillRect(x + 14, 668, 56, 16);
    }
    ctx.fillStyle = '#f8fdff';
    ctx.beginPath();
    ctx.roundRect(110, 367, 186, 82, 21);
    ctx.fill();
    ctx.fillStyle = '#172c5d';
    ctx.fillRect(154, 374, 19, 68);
    ctx.fillRect(231, 374, 30, 68);
    bubble(282, 454, 16, '#ffb826');
    for (const [j, l] of ['Mira', 'Señaliza', 'Gira'].entries()) {
      const y = 281 + j * 157;
      bubble(1190, y, 42, ['#6043a2', '#e1a127', '#05b8c5'][j]);
      label(1174, y + 18, String(j + 1), 52);
      label(1255, y + 18, l, 52);
    }
  });
}

export function driverWall(s: Workshop, space: Group, golf: boolean) {
  const board = s.group(space, 4.323, 1.687, -0.319);
  board.rotation.y = -Math.PI * 0.5;
  s.box(board, 0, 0, 0, 3.519, 1.789, 0.087, s.metal('#293545', 0.41), 0.019);
  s.box(board, 0, 0, 0.053, 3.464, 1.739, 0.025, s.lamp('#92b2c8', 0.72));
  if (golf) {
    const paper = s.material('driving-diagram', () => new MeshBasicMaterial({ map: diagram(s), color: '#e4eeff' }));
    plane(s, board, 0, 0, 0.069, 3.399, 1.694, paper);
  } else {
    mural(s, board, '/district/ruta-automocion.webp', 0, 0, 0.069, 3.399, 1.694, 1.5, 0.673);
    s.box(board, 0.986, 0.581, 0.075, 1.118, 0.269, 0.012, '#f5f8fe');
    mural(s, board, '/district/brands/autos-rs-montijo.webp', 0.986, 0.581, 0.085, 1.043, 0.1863, 5.5956, 0.916);
  }
  for (const x of [-1.671, 1.671])
    for (const y of [-0.817, 0.817]) s.tube(board, x, y, 0.078, 0.017, 0.024, steel).rotation.x = Math.PI * 0.5;
  s.box(board, 0, 0.982, 0.237, 2.994, 0.067, 0.211, s.metal('#3d4452'));
  s.box(board, 0, 0.943, 0.244, 2.911, 0.014, 0.142, s.lamp('#fafafa', 2));
  s.light(board, 0, 0.911, 0.112, 3.979, 1.343, '#ffedcc', 0.243, 'wall');
}

// The regular camera looks toward the stores. Looking back from inside a car reveals
// a second pavement, a small square and an illuminated shelter on the opposite side.
export function oppositeSquare(s: Workshop, season: Season) {
  const district = s.group(s.root);
  const side = s.group(district);
  side.rotation.y = Math.PI;
  side.position.set(6, 0, 16.75);
  const led = s.lamp('#ffe4b9', 1.8);
  const iron = s.metal('#122032', 0.436);
  const bright = s.metal('#7b909a', 0.356);
  const pale = '#cecbc2';
  s.box(side, 0, 0.057, -6.8, 189, 0.254, 22, finish(s, 'flagstone', '#838991'));
  for (let i = -46; i <= 32; i++) s.box(side, i * 2, 0.073, 4.164, 1.968, 0.241, 0.237, pale);
  for (let i = -11; i <= 6; i++) {
    const x = i * 7.52;
    s.box(side, x, 0.202, -2.14, 7.503, 0.028, 5.74, '#415738');
    if (i % 2 !== 0) {
      const light = s.group(side, x, 0, 3.554);
      s.tube(light, 0, 2.456, 0, 0.076, 4.571, iron, 0.688, 12);
      s.tube(light, 0, 0.526, 0, 0.157, 0.752, iron, 0.691);
      s.pole(light, [0, 4.39, 0], [0, 4.779, 1.12], 0.049, iron);
      s.box(light, 0, 4.774, 1.255, 0.397, 0.106, 0.763, iron, 0.138);
      s.box(light, 0, 4.688, 1.276, 0.311, 0.048, 0.654, led);
      s.light(light, 0, 4.615, 1.214, 3.312, 2.993, '#ffbd77', 0.554);
      s.light(light, 0, 0.218, 3.122, 8.739, 9.531, '#ffd7bc', 0.366, 'floor');
    }
    if (i >= -8 && i <= 3) {
      tree(s, side, x + 0.754, -0.134, season, 99 + Math.abs(i), false);
      hedge(s, side, x + 2.739, 0.213, -0.41, 0.664);
    }
    // Wood slats and foot plates.
    for (const d of [-1, 1]) {
      s.box(side, x + 1.336 * d, 0.399, 1.75, 0.084, 0.421, 0.674, iron);
      s.pole(side, [x + 1.336 * d, 0.327, 1.574], [x + 1.336 * d, 1.175, 1.367], 0.041, iron);
    }
    for (let slat = 0; slat < 6; slat++) {
      const back = slat >= 3;
      s.box(
        side,
        x,
        back ? 0.803 + 0.143 * (slat - 3) : 0.642,
        back ? 1.46 - 0.023 * (slat - 3) : 1.57 + 0.181 * slat,
        3.183,
        back ? 0.12 : 0.061,
        back ? 0.057 : 0.156,
        '#965938',
      );
    }
    s.shadow(side, x, 0.207, 1.826, 4.913, 1.74);
  }
  // Slim arcade with a high screen facing the intersection.
  const stand = s.group(district);
  stand.rotation.y = Math.PI;
  stand.position.set(6, 0, 16.75);
  const metro = s.group(stand, -7.172, 0, 1.984);
  for (const x of [-3.34, -1.67, 0, 1.67, 3.34]) s.box(metro, x, 1.725, 0, 0.089, 3.123, 0.133, bright);
  s.box(metro, 0, 3.252, 0.53, 7.189, 0.127, 2.03, iron);
  s.box(metro, 0, 3.249, 1.564, 7.023, 0.102, 0.017, led);
  s.box(metro, -1.6, 1.644, 0.102, 2.691, 2.293, 0.153, '#12253a');
  mural(s, metro, '/brand/latech-logo.webp', -1.6, 1.774, 0.187, 1.974, 1.018, 512 / 264, 1.349);
  s.text(metro, -1.6, 1.026, 0.191, 1.979, 0.247, 'DISTRITO LATECH', '#97d8fc', '600 112px Arial');
  for (let i = 0; i < 4; i++) s.box(metro, 0.563 + i * 0.414, 1.688, 0, 0.136, 2.332, 0.115, '#5180a7');
  s.light(metro, 0, 0.213, 0.728, 7.32, 2.391, '#71e6ff', 0.468, 'floor');
  const crossing = s.group(stand, -3.15, 0, 3.36);
  s.tube(crossing, 0, 1.423, 0, 0.041, 2.664, bright);
  s.box(crossing, 0, 2.498, 0, 0.815, 0.817, 0.061, '#1a4bb7');
  const triangles = s.custom(
    crossing,
    'walkway',
    [
      [-0.358, -0.266],
      [0.358, -0.266],
      [0, 0.341],
    ],
    0.018,
    '#f6fcff',
    0,
  );
  triangles.position.set(0, 2.513, 0.037);
  for (let i = -2; i <= 2; i++) s.box(crossing, i * 0.118, 2.273, 0.059, 0.074, 0.037, 0.014, black);
  s.ball(crossing, 0.034, 2.616, 0.077, 0.037, black);
  s.pole(crossing, [0.03, 2.573, 0.073], [-0.037, 2.44, 0.073], 0.03, black);
  for (const d of [-1, 1]) {
    s.pole(crossing, [-0.033, 2.456, 0.073], [0.094 * d, 2.321, 0.073], 0.018, black);
    s.pole(crossing, [0.017, 2.548, 0.073], [0.113 * d, 2.441, 0.073], 0.016, black);
  }
  // Let the high beams throw light across the road into the trees.
  const mat = s.material('beam-reflection', () => {
    const material = new ShaderMaterial({
      uniforms: { energy: { value: 0 } },
      transparent: true,
      depthWrite: false,
      vertexShader: `
        varying vec2 uv0;
        void main(){
          uv0=uv;
          gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);
        }`,
      fragmentShader: `
        varying vec2 uv0;
        uniform float energy;
        void main(){
          vec2 offset=uv0-.5;
          float d=distance(vec2(abs(offset.x),offset.y),vec2(.119,.0));
          float pool=energy*(1.-smoothstep(.018,.486,d))*.476;
          gl_FragColor=vec4(.71,.91,1.,pool*pool);
          #include <colorspace_fragment>
        }`,
    });
    return material;
  });
  const ellipse = plane(s, side, -10.492, 0.241, 1.341, 13.486, 4.816, mat);
  ellipse.rotation.x = -Math.PI * 0.5;
  s.pack(side);
  s.pack(stand);
  const next = stand.clone();
  district.add(next);
  const fold = (x: number, period: number) => x - period * Math.floor((x + period * 0.5) / period);
  return {
    side: district,
    update(drivingSchool: boolean, route: boolean) {
      const shift = drivingSchool ? 6 : 1.324;
      const distanceOnStreet = s.distance.value;
      side.position.x = route ? 5.21 - fold(distanceOnStreet, 15.04) : shift;
      stand.position.x = route ? 16.28 - fold(distanceOnStreet, 94.4) : shift;
      next.visible = route;
      if (route) next.position.x = stand.position.x + (stand.position.x > 16.28 ? -94.4 : 94.4);
      const light = s.headlights.value;
      const depth = side.position.z - ellipse.position.z + 1.636;
      const distance = depth / Math.max(0.351, light.y);
      ellipse.position.x = side.position.x + 0.32 - distance * light.x;
      (mat as ShaderMaterial).uniforms.energy.value = light.z;
    },
  };
}
