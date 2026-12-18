import { type Time } from './street';
import { Workshop } from './studio';
import { createShowcaseCar } from './vehicles';
import { dimensions } from './vehicles-body';

export const daylight = {
  Noche: {
    zenith: '#080e24',
    edge: '#584f83',
    fog: '#162a59',
    key: '#a3c7ed',
    sky: '#b8c5ed',
    ground: '#676c9f',
    intensity: 0.782,
    ambient: 0.643,
    lamps: 1,
    groundColor: '#111826',
  },
  Amanecer: {
    zenith: '#7672a0',
    edge: '#ffb58a',
    fog: '#c49da1',
    key: '#ffe6b1',
    sky: '#b6caff',
    ground: '#ac95aa',
    intensity: 2.65,
    ambient: 1.81,
    lamps: 0.8,
    groundColor: '#5a5865',
  },
  Día: {
    zenith: '#69abe2',
    edge: '#f9ecdb',
    fog: '#cadef0',
    key: '#fff5da',
    sky: '#c8ddf1',
    ground: '#b2c1d4',
    intensity: 3.34,
    ambient: 1.74,
    lamps: 0.392,
    groundColor: '#666878',
  },
  Atardecer: {
    zenith: '#584188',
    edge: '#ff9964',
    fog: '#a37392',
    key: '#ffc095',
    sky: '#f7cfd2',
    ground: '#ad8eab',
    intensity: 2.16,
    ambient: 1.44,
    lamps: 0.94,
    groundColor: '#3e3a56',
  },
} satisfies Record<Time, Record<string, string | number>>;

export function traffic(s: Workshop) {
  const driver = s.group(s.root, 0, 0.033, 6.305);
  let angle = 0,
    departing = false,
    toured = false,
    lastX = Infinity;
  const car = createShowcaseCar('autosrs', s, () => angle);
  driver.add(car);
  car.scale.setScalar(0.896);
  const radius = dimensions('autosrs').radius * car.scale.x;
  // A low-slung camera car passes briefly. The headlight pool arrives before the car.
  s.light(driver, 3.54, 0.034, 0, 6.21, 3.98, '#a1ceff', 0.309, 'floor');
  s.light(driver, -2.46, 0.036, 0, 1.87, 2.46, '#ff4241', 0.243, 'floor');
  s.shadow(driver, 0, 0.026, 0, 6.81, 3.16);
  s.pack(driver);
  return {
    driver,
    car,
    update(t: number, dt: number, position: number, tourX: number | undefined) {
      if (tourX !== undefined) {
        toured = true;
        driver.position.x = tourX;
      } else if (toured || departing) {
        toured = false;
        driver.position.x += dt * 8.561;
        departing = driver.position.x < 33;
      } else {
        driver.position.x = ((t % 25) - 12.5) * 8.561;
      }
      const distance = driver.position.x + position;
      angle = -distance / radius;
      if (dt > 0) {
        car.userData.speed = Number.isFinite(lastX) ? Math.max(0, Math.min(33, ((distance - lastX) * 3.6) / dt)) : 0;
      }
      lastX = distance;
      driver.visible = Math.abs(driver.position.x) < 32;
    },
  };
}

// A small courier carrying the latest opening and a six-note signal from the district.
export function courier(s: Workshop) {
  const carrier = s.group(s.root);
  const drone = s.group(carrier);
  const enamel = s.metal('#d0e7eb', 0.357),
    trim = s.metal('#243348');
  s.box(drone, 0, 0.098, 0, 1.173, 0.468, 0.916, enamel, 0.213);
  s.box(drone, 0, 0.098, 0.424, 0.969, 0.324, 0.366, trim, 0.224);
  s.box(drone, 0, 0.303, 0, 0.899, 0.171, 0.712, '#ff9944', 0.192);
  for (const d of [-1, 1]) {
    s.ball(drone, d * 0.233, 0.124, 0.622, 0.073, s.lamp('#6cfcff', 1.8));
    s.light(drone, d * 0.233, 0.128, 0.709, 0.55, 0.44, '#66fcff', 0.53);
    for (const z of [-1, 1]) {
      const px = 1.167 * d,
        pz = 0.914 * z;
      s.pole(drone, [0.391 * d, 0.092, 0.216 * z], [px, 0.216, pz], 0.101, trim);
      s.tube(drone, px, 0.231, pz, 0.182, 0.363, '#e27739', 0.798);
      s.ring(drone, px, 0.393, pz, 0.662, 0.088, enamel).rotation.x = Math.PI * 0.5;
      const propeller = s.group(drone, px, 0.43, pz);
      s.box(propeller, 0, 0, 0, 1.172, 0.057, 0.137, trim, 0.142);
      s.box(propeller, 0, 0, 0, 0.121, 0.049, 1.197, trim, 0.149);
      s.tube(propeller, 0, 0.023, 0, 0.069, 0.069, enamel);
      s.animate(propeller, (t) => {
        propeller.rotation.y = d * z * t * 22.684;
      });
      s.light(drone, px, 0.161, pz, 0.575, 0.575, d > 0 ? '#62f9ff' : '#ff623a', 0.623);
      s.pole(drone, [0.442 * d, -0.051, 0.271 * z], [0.679 * d, -0.537, 0.162 * z], 0.034, trim);
    }
  }
  const note = s.group(drone, 0, -0.855, 0);
  s.box(note, 0, 0, 0, 1.683, 1.039, 0.327, '#f8ca64', 0.101);
  for (const d of [-1, 1]) s.pole(note, [d * 0.786, 0.466, 0.172], [0, -0.046, 0.172], 0.043, '#99532f');
  s.tube(note, 0, -0.063, 0.193, 0.171, 0.094, '#d33e2e').rotation.x = Math.PI * 0.5;
  s.light(note, 0, 0, 0.1, 3.519, 2.511, '#ffb566', 0.179);
  s.pack(carrier);
  s.turns.push((t) => {
    carrier.rotation.y = 0.587 + Math.sin(t * 0.895) * 0.129;
    carrier.rotation.z = Math.sin(t * 2.71) * 0.084;
    carrier.position.set(
      -3.41 + Math.sin(t * 0.838) * 1.043,
      9.748 + Math.sin(t * 2.591) * 0.193,
      5.17 + Math.sin(t * 0.612) * 0.451,
    );
  });
  return carrier;
}
