import { BufferAttribute } from 'three';
import {
  Casting,
  bake,
  type Vec,
  type Layout,
  ink,
  rubber,
  trim,
  roof,
  paint,
  steel,
  mesh,
  reflector,
  enamel,
  seat,
  led,
  window,
  windshield,
  backlight,
  underglow,
  points,
  sides,
  mix,
  sin,
  cos,
  PI,
} from './layout';

// Casting batches each panel in row order. Preserve its native coordinates
// for ceramic edges, the sun band and heater wires on the curved backlight.
// The two bytes replace the glazing's unused three-byte vertex colour.
class Glazing extends Casting {
  private readonly uv: number[] = [];
  override panel(cols: number, rows: number, at: (u: number, v: number) => Vec, color: string, flip = false) {
    super.panel(cols, rows, at, color, flip);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) this.uv.push(Math.round(255 * i / cols), Math.round(255 * j / rows));
  }
  geometry() {
    return bake(this).deleteAttribute('color').setAttribute('uv', new BufferAttribute(new Uint8Array(this.uv), 2, true));
  }
}

export function coach(l: Layout, mobile: boolean) {
  const c = new Casting(),
    glass = new Glazing(),
    door = new Casting(),
    pane = new Glazing();
  const {
    id,
    F,
    J,
    L,
    bottom,
    arch,
    R,
    wall,
    top,
    head,
    beltline,
    baseWidth,
    windowW,
    canopy,
    A,
    B,
    C,
    D,
    post,
    doorA,
    doorB,
    ends,
  } = l;
  const count = mobile ? 14 : 22;
  const archAt = (z: number, u: number, s: number, off: number): Vec =>
    wall(z - arch * cos(u * PI), R + arch * sin(u * PI), s, off);
  const spans = [-L, J - arch, J + arch, doorA, doorB, F - arch, F + arch, L];
  // Use one rail at the wheel centre height. Both edges of a wheel opening
  // then have *exactly* the same vertices as their neighbouring panels.
  const levels = mobile
    ? [0, 0.068, 0.18, 0.291, 0.406, 0.533, 0.794, 1]
    : [0, 0.054, 0.12, 0.176, 0.225, 0.286, 0.349, 0.422, 0.512, 0.631, 0.816, 1];
  const depth = (v: number) => levels[Math.round(v * (levels.length - 1))];
  const corners = (s: number, u: number, v: number, lower = false) => {
    const z = s * L;
    const h = top(z, u * baseWidth(z))[1];
    const y = lower ? mix(R, bottom, v) : mix(h, R, depth(v));
    return ends(s, u * wall(z, y, 1)[0], y);
  };
  for (const s of sides) {
    for (let j = 0; j < spans.length - 1; j++) {
      const a = spans[j],
        b = spans[j + 1],
        well = j === 1 || j === 5;
      const target = j === 3 && s === 1 ? door : c;
      const zAt = (u: number) => mix(a, b, well ? (1 - cos(u * PI)) * 0.5 : u);
      const divisions = well ? count : j === 3 ? (mobile ? 9 : 16) : j === 0 || j === 6 ? 9 : mobile ? 4 : 7;
      target.panel(
        divisions,
        levels.length - 1,
        (u, v) => {
          const t = depth(v);
          const z = well ? mix(mix(a, b, u), zAt(u), t * t * t) : zAt(u);
          const y = well ? R + arch * sin(PI * u) : R;
          return wall(z, mix(beltline(z), y, t), s);
        },
        paint,
        s < 0,
      );
      if (well) {
        const axle = (a + b) * 0.5;
        c.panel(
          count,
          1,
          (u, v) => {
            const p = archAt(axle, u, s, 0);
            p[0] -= 0.262 * v * s;
            return p;
          },
          rubber,
          s > 0,
        );
        c.panel(
          count,
          3,
          (u, v) =>
            wall(
              axle - (arch + 0.034 * v) * cos(u * PI),
              R + (arch + 0.034 * v) * sin(u * PI),
              s,
              0.013 + 0.005 * sin(v * PI) - v * 0.009,
            ),
          l.suv ? ink : paint,
        );
        c.line(
          points(count, (u) => archAt(axle, u, s, 0.005)),
          0.0075,
          ink,
          count,
        );
        for (const k of sides)
          c.panel(
            4,
            1,
            (u, v) => {
              const p = wall(axle + arch * k, mix(bottom, R, u), s);
              p[0] -= 0.262 * v * s;
              return p;
            },
            ink,
          );
      } else {
        target.panel(divisions, 4, (u, v) => wall(zAt(u), mix(R, bottom, v), s), paint, s < 0);
        target.panel(
          divisions,
          1,
          (u, v) => {
            const p = wall(zAt(u), bottom, s);
            p[0] -= s * 0.166 * v;
            return p;
          },
          ink,
        );
        if (j === 0 || j === 6)
          target.panel(divisions, 1, (u, v) => wall(zAt(u), bottom + v * 0.031, s, 0.003), rubber);
      }
    }
    for (const z of [doorA, doorB]) {
      const strip = points(4, (v) => wall(z, mix(bottom, R, v), s, 0.0015));
      for (let j = levels.length - 2; j >= 0; j--)
        strip.push(wall(z, mix(beltline(z), R, levels[j]), s, 0.0015));
      c.line(strip, 0.0037, ink, strip.length - 1);
      if (s > 0)
        door.panel(1, 16, (u, v) => wall(z, mix(bottom, beltline(z), v), s, -0.017 - u * 0.091), seat);
    }
    const front = s > 0 ? door : c;
    front.panel(
      7,
      4,
      (u, v) => wall(mix(doorA, doorB, u), mix(bottom, beltline(mix(doorA, doorB, u)), v), s, -0.093),
      seat,
    );
    front.block(
      [s * (l.W - 0.217), l.belt - 0.206, (doorA + doorB) * 0.5],
      [0.111, 0.083, 0.614],
      seat,
      0.024,
    );
    front.line(
      [
        [s * (l.W - 0.24), l.belt - 0.166, 0.034],
        [s * (l.W - 0.248), l.belt - 0.122, 0.193],
        [s * (l.W - 0.228), l.belt - 0.119, 0.246],
      ],
      0.013,
      steel,
      3,
    );
    for (const entry of l.coupe ? [false] : [false, true]) {
      const z = entry ? J + 0.304 : doorA + 0.158;
      const aim = entry ? c : front;
      const y = beltline(z) - 0.139;
      aim.ball(wall(z, y, s, 0.002), [0.022, 0.031, 0.102], ink, undefined, 8);
      aim.line(
        points(7, (u) => wall(z + (u - 0.5) * 0.177, y + 0.009 + u * 0.002, s, 0.009 + 0.019 * sin(u * PI))),
        0.014,
        trim,
        7,
      );
      if (entry) {
        // The shut line runs down the rear quarter, round the wheel well
        // and back to the sill, instead of ending in mid-panel.
        const radius = arch + 0.059;
        const corner = 1.17;
        const seam = points(6, u => wall(J + radius, mix(bottom + 0.064, R, u), s, 0.004));
        for (let i=1;i<=8;i++) {
          const angle=corner*i/8;
          seam.push(wall(J+radius*cos(angle),R+radius*sin(angle),s,0.004));
        }
        const shoulder=J+radius*cos(corner);
        for (let i=1;i<=5;i++)
          seam.push(wall(shoulder,mix(R+radius*sin(corner),beltline(shoulder),i/5),s,0.004));
        c.line(seam,0.0038,ink,seam.length-1);
      }
    }
    // Upper moulding, curved glass and the three load-bearing pillars.
    const breaks = [0, l.coupe ? 0.207 : l.hatch ? 0.122 : 0.18, post - 0.013, post + 0.014, 0.978, 1];
    for (let j = 0; j < 5; j++) {
      const a = breaks[j],
        b = breaks[j + 1],
        moving = s === 1 && j === 3;
      const chassis = moving ? door : c,
        skin = j % 2 === 0 ? chassis : moving ? pane : glass;
      const n = j === 3 ? 10 : j === 1 || j === 0 ? 5 : 1;
      skin.panel(n, 5, (u, v) => canopy(s, mix(a, b, u), v), j % 2 ? window : j === 2 ? ink : paint, s > 0);
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.021, 0.001)),
        0.021,
        ink,
        n,
      );
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.025, 0.014)),
        0.007,
        trim,
        n,
      );
      chassis.line(
        points(n, (u) => canopy(s, mix(a, b, u), 0.966, 0.001)),
        0.022,
        j % 2 ? ink : paint,
        n,
      );
      if (j === 3 || j === 1)
        for (const edge of [a, b])
          chassis.line(
            points(6, (v) => canopy(s, edge, v)),
            0.018,
            ink,
            6,
          );
    }
    c.panel(18, 2, (u, v) => canopy(s, u, 1 - 0.057 * v, 0.013), paint);
    c.line(
      points(15, (u) => canopy(s, u, 1)),
      0.021,
      paint,
      15,
    );
    // The same cowl surface defines the window gasket, wipers and bonnet.
    const z = s > 0 ? B : A;
    const screen = (u: number, v: number, pad = 0) => l.screen(s, u, v, pad);
    glass.panel(count, 7, (u, v) => screen(2 * u - 1, v), s < 0 ? backlight : windshield, s < 0);
    if (s < 0) {
      const cover = screen(0, 0);
      // The privacy shelf screens the rear wheel arches from the backlight.
      c.panel(
        14,
        2,
        (u, v) => {
          const x = (u - 0.5) * l.baseWidth(A) * 1.98;
          return [x, cover[1] - 0.078 - 0.054 * (2 * u - 1) ** 2, A - 0.02 + v * (l.hatch ? 0.56 : 0.35)];
        },
        ink,
      );
      c.line(
        points(8, (u) => screen((u - 0.5) * 0.45, 0.926, 0.006)),
        0.009,
        ink,
        8,
      );
      c.line(
        points(8, (u) => screen((u - 0.5) * 0.39, 0.921, 0.012)),
        0.006,
        reflector,
        8,
      );
      if (l.hatch) {
        c.line(
          points(8, (u) => screen(-0.027 + u * 0.687, 0.127 + 0.015 * sin(u * PI), 0.015)),
          0.009,
          ink,
          8,
        );
        c.line(
          [screen(0, 0.039, 0.022), screen(0.134, 0.106, 0.029), screen(0.326, 0.14, 0.024)],
          0.014,
          rubber,
          3,
        );
        c.ball(screen(0, 0.039, 0.021), [0.034, 0.032, 0.026], ink, undefined, 8);
      }
    }
    for (const v of [0, 1]) {
      c.line(
        points(count, (u) => screen(2 * u - 1, v)),
        0.019,
        ink,
        count,
      );
      c.line(
        points(count, (u) => screen(2 * u - 1, v ? 0.984 : 0.017)),
        0.011,
        seat,
        count,
      );
    }
    for (const k of sides) {
      c.line(
        points(7, (v) => screen(k, v)),
        0.038,
        paint,
        7,
      );
      c.line(
        points(7, (v) => screen(k * 0.955, v)),
        0.013,
        ink,
        7,
      );
      if (s > 0) {
        c.line(
          points(6, (u) => screen(0.423 * k - 0.348 + u * 0.635, 0.072 + 0.019 * u, 0.014)),
          0.009,
          ink,
          6,
        );
        c.line(
          [screen(0.39 * k - 0.41, 0.014, 0.017), screen(0.39 * k - 0.159, 0.083, 0.018)],
          0.008,
          ink,
          1,
        );
      }
    }
    const end = (u: number, v: number) => top(mix(z, L * s, v), u * baseWidth(mix(z, L * s, v)));
    c.panel(count, mobile ? 10 : 17, (u, v) => end(u * 2 - 1, v), s === 1 ? led : paint, s > 0);
    for (const k of sides) {
      c.line(
        points(15, (u) => end(k * (0.672 + 0.131 * (1 - u) ** 1.781), u)),
        0.0039,
        ink,
        15,
      );
      c.line(
        points(18, (u) => end(k, u)),
        0.006,
        paint,
        18,
      );
    }
    // The full bumper and the two return walls meet at the same samples.
    // No bridge strip, which used to fold back behind the fender.
    c.panel(count, levels.length - 1, (u, v) => corners(s, 2 * u - 1, v), paint, s > 0);
    c.panel(count, 4, (u, v) => corners(s, 2 * u - 1, v, true), paint, s > 0);
    c.line(
      points(count, (u) => end(u * 2 - 1, 1)),
      0.006,
      ink,
      count,
    );
  }
  c.panel(
    count,
    mobile ? 7 : 12,
    (u, v) => {
      const z = mix(C, D, v);
      return head(z, windowW(z) * (u * 2 - 1));
    },
    roof,
    true,
  );
  // An opening behind the swinging door exposes a deep rubber seal.
  for (const s of sides) {
    const z = s > 0 ? doorB : doorA;
    c.panel(2, 6, (u, v) => wall(z, mix(bottom, beltline(z), v), 1, -0.042 - 0.127 * u), ink);
  }
  c.block([0, bottom + 0.027, 0], [l.W * 1.315, 0.076, 2 * L - 0.734], ink, 0);
  // Follow the shoulder in both axes so the fuel door remains flush on
  // narrow rear wings. Use a single recessed perimeter in the shell batch.
  const fuelZ = J - 0.334, fuelY = beltline(fuelZ) - 0.117;
  c.panel(mobile ? 16 : 24, 1, (u,v) => {
    const r = 0.071 + v * 0.006;
    return wall(fuelZ + cos(2*PI*u)*r, fuelY + sin(2*PI*u)*r, -1, 0.005);
  }, ink);
  if (!l.coupe) {
    // Integrated aerial. Split the two painted sides along the crown.
    for (const side of sides) c.panel(8,3,(u,v)=>{
      const z=C+0.111+0.204*u;
      const point=head(z,side*0.038*sin(PI*u)**0.55*(1-v));
      point[1]+=v*0.078*sin(PI*u)*(1.43-u)-0.002;
      return point;
    },paint,side>0);
  }
  if (id === 4 || id === 9) {
    for (const s of sides) {
      const intake = (u: number, v: number, d: number) => {
        const near = J + arch + 0.066 + 0.026 * (1 - v);
        const remote = doorA - 0.041 - 0.144 * (1 - v) ** 2;
        const z = mix(near, remote, u);
        const y = mix(0.291 + 0.142 * u, beltline(z) - 0.118 - 0.053 * u, v);
        return wall(z, y, s, 0.009 + d);
      };
      c.panel(mobile ? 5 : 9, 6, (u, v) => intake(u, v, 0), mesh);
      for (const v of [0, 1]) {
        c.panel(11, 2, (u, k) => intake(u, v + (v - 0.5) * 0.117 * k, 0.033 * (1 - k) * (1 - u)), paint);
        c.line(
          points(11, (u) => intake(u, v, 0.031 * (1 - u))),
          0.008,
          enamel,
          11,
        );
      }
      for (let j = 1; j <= 4; j++) {
        const f = j / 5;
        c.panel(7, 1, (u, v) => intake(u, f + 0.028 * v, 0.003 + 0.011 * v), enamel);
      }
      c.panel(4, 8, (u, v) => intake(u * 0.197, v, 0.049 * (1 - u ** 2)), enamel);
      c.line(
        points(9, (v) => intake(0, v, 0.046)),
        0.011,
        paint,
        9,
      );
      c.line(
        points(9, (v) => intake(1, v, 0.004)),
        0.006,
        enamel,
        9,
      );
    }
    for (let j = 0; j < 6; j++) {
      const Z = J - 0.481 + 0.064 * j;
      const span = id === 9 ? 1.24 - j * 0.115 : 0.972;
      c.panel(mobile ? 6 : 11, 1, (u, v) => top(Z + v * 0.039, (u - 0.5) * span, 0.013 + 0.006 * v), enamel);
    }
  }
  if (id === 7) {
    // The widened arches and hanging mudflaps stay attached to the body
    // as the suspension moves. The flaps sit behind, clear of the wheels.
    for (const s of sides) for (const z of [J, F]) {
      c.line(points(count,u=>archAt(z,u,s,0.011)),0.019,rubber,count);
      c.block([s*l.track/2, R-0.085, z-arch-0.013], [0.213,0.271,0.019],rubber,0);
    }
  }
  if (id === 8) {
    // A row of bright vertical vents in the front wing of the sport saloon.
    for (const s of sides) for (let i=0;i<3;i++) {
      const z=doorB+0.035+i*0.042;
      c.line([wall(z,0.51,s,0.009),wall(z+0.034,0.697,s,0.009)],0.014,ink,1);
      c.line([wall(z,0.51,s,0.021),wall(z+0.034,0.697,s,0.021)],0.006,trim,1);
    }
  }
  if (id === 6) {
    // Load rails follow the roof crown and meet it at three rubber feet.
    // Separate quarter glass and tall D-pillar lamps distinguish the estate.
    for (const s of sides) {
      const rail = (u:number, lift:number):Vec => {
        const z=mix(C+0.094,D-0.123,u);
        const p=head(z,s*(windowW(z)-0.086));
        p[1]+=lift;
        return p;
      };
      c.line(points(12,u=>rail(u,0.048)),0.019,steel,12);
      for (const u of [0,0.51,1]) c.line([rail(u,-0.009),rail(u,0.047)],0.03,rubber,1);
      c.panel(2,7,(u,v)=>canopy(s,0.211+u*0.024,v,0.007),ink,s>0);
      c.line(points(9,v=>l.screen(-1,s*0.992,0.023+v*0.59,0.023)),0.027,reflector,9);
    }
  }
  if (id === 5) {
    // Split the stepped rub strip at the front door's actual hinge.
    for (const s of sides) {
      for (const [a,b] of [[J+arch+0.04,doorA-0.017],[doorA+0.017,doorB-0.017]]) {
        const target=s===1&&a>doorA?door:c;
        target.panel(7,2,(u,v)=>wall(mix(a,b,u),0.411+v*0.062,s,0.012),rubber,s>0);
      }
    }
  }
  // Recessed strips mounted under the sills, clear of the wheel arches.
  for (const side of sides) {
    const z0 = J + arch + 0.035, z1 = F - arch - 0.035;
    c.block([side * (l.W - 0.091), bottom - 0.007, (z0 + z1) * 0.5], [0.028, 0.018, z1 - z0], underglow, 0);
  }
  return { c, glass, door, pane };
}
