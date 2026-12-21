import { lake, roads } from './atlas';

type Context = CanvasRenderingContext2D;

export function districtChart() {
  const street = new Path2D(
    roads.join(' ') + ' M-136 87C-175 85 -143 147 -187 146S-204 116 -182 103S-162 53 -198 47 M222 87H350',
  );
  const water = new Path2D(lake);
  const green = new Path2D(
    'M-221 -175H-138V163H-221Z M139 -152H211V27H139Z M-65 -70H-26V-34H-65Z M-115 64 H-68 V84H-115Z M69 65H116 V85H69Z M25 -58H64 V-34H25Z M137 41H216V154H137Z',
  );
  const civic = new Path2D('M-38 -151H38V-103H-38Z M-116 -144H-70V-95H-116Z M70 -146H121V-95H70Z');

  const cable = new Path2D('M-148 -62L-196 43');
  function district(c: Context, bridge: number, scale?: number) {
    c.fillStyle = scale ? '#58706b' : '#294050';
    c.fillRect(-222, -176, 444, 340);
    c.fillStyle = scale ? '#39665b' : '#2e504d';
    c.fill(green);
    c.strokeStyle = scale ? '#f5e4bd' : '#7695a6';
    c.lineWidth = 5;
    c.stroke(street);
    c.fillStyle = scale ? '#ab8559' : '#5e6466';
    c.fill(civic);
    c.fillStyle = '#133347';
    c.fill(water);
    c.strokeStyle = '#69a4b690';
    c.lineWidth = 1.2;
    c.stroke(water);
    c.fillStyle = bridge ? '#fb7150' : '#b4d2da';
    c.fillRect(-1.86, 39, 3.72, 16.2);
    c.fillStyle = scale ? '#f5e4bd' : '#7d9aae';
    c.fillRect(222, 81, 128, 12);
    c.beginPath();
    c.arc(0, 94, 5, 0, Math.PI * 2);
    c.fillStyle = '#c7dce5';
    c.fill();
    c.beginPath();
    c.arc(0, -88, 5, 0, Math.PI * 2);
    c.fillStyle = '#17384c';
    c.fill();
    c.lineWidth = 1.8;
    c.strokeStyle = '#91c6db';
    c.stroke();
    if (scale) {
      c.lineWidth = 1.8;
      c.strokeStyle = '#142d39';
      c.setLineDash([3, 3]);
      c.stroke(cable);
      c.setLineDash([]);
    }
  }

  return district;
}
