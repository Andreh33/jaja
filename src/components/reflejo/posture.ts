import type { Body, Ground } from './ground';

export type Posture = 'standing' | 'crouching' | 'prone';

// Battle owns the grab/charge slots. Keep feet, jump and sprint unchanged in
// the shared eight-bit pose. In free play these bits retain their old meaning.
const crouch = 16,
  prone = 64;
export const postureMask = crouch | prone;
const dimensions = {
  standing: { eyes: 1.578, tall: 1.63, bits: 0 },
  crouching: { eyes: 1.055, tall: 1.205, bits: crouch },
  prone: { eyes: 0.42, tall: 0.58, bits: prone },
} as const;
export function combatPosture(action: number): Posture {
  return action & prone ? 'prone' : action & crouch ? 'crouching' : 'standing';
}
export const combatEye = (action: number) => dimensions[combatPosture(action)].eyes;
const tapGap = 335;

export function combatMovement(body: Body, ground: Ground) {
  let current: Posture = 'standing';
  let tapped = -Infinity;
  let eyes: number = dimensions.standing.eyes;
  const clearTap = () => {
    tapped = -Infinity;
  };

  function reset() {
    current = 'standing';
    clearTap();
    eyes = dimensions.standing.eyes;
    delete body.tall;
  }
  function lower(now: number, touch = false) {
    if (body.swimming || !body.grounded || ground.mounting(body)) return false;
    const second = current === 'crouching' && (touch || (now >= tapped && now - tapped <= tapGap));
    if (current === 'standing') current = 'crouching';
    else if (second) current = 'prone';
    tapped = second ? -Infinity : now;
    return true;
  }
  function rise() {
    clearTap();
    if (current === 'standing') return 'jump';
    const target = current === 'prone' ? 'crouching' : 'standing';
    const tall = dimensions[target].tall;
    if (!ground.safe({ x: body.x, y: body.y, z: body.z, tall })) return 'blocked';
    current = target;
    // Reserve room above before moving the eye up. While dropping, keep
    // enough collision height that the eye cannot enter a lintel first.
    body.tall = Math.max(body.tall ?? dimensions.standing.tall, tall);
    return 'rise';
  }
  function step(dt: number) {
    if (body.swimming || ground.mounting(body)) {
      if (current !== 'standing' || body.tall !== undefined) reset();
      return;
    }
    const target = dimensions[current];
    if (eyes !== target.eyes) {
      eyes += (target.eyes - eyes) * (1 - Math.exp(-dt * (current === 'prone' ? 16 : 20)));
      if (Math.abs(eyes - target.eyes) < 0.001) eyes = target.eyes;
    }
    if (current === 'standing') {
      if (body.tall !== undefined) delete body.tall;
    } else body.tall = Math.max(target.tall, eyes + 0.052);
  }
  function speed(requested: number) {
    if (current === 'standing') return requested;
    // Stick deflection keeps its precision, including a full-tilt stick
    // normally used for sprinting. Shift cannot bypass the crawl limit.
    return current === 'prone' ? Math.min(0.82, requested * 0.36) : Math.min(1.59, requested * 0.696);
  }
  return {
    step,
    lower,
    rise,
    speed,
    clearTap,
    reset,
    get eyes() {
      return eyes;
    },
    get bits() {
      return dimensions[current].bits;
    },
    get posture() {
      return current;
    },
  };
}

// Reserve only movement chords while a fullscreen battle is active.
// Browsers that don't implement this API still support tap-and-release.
type GameKeyboard = { lock(codes: string[]): Promise<void>; unlock(): void };
export function combatKeyboard(keyboard?: GameKeyboard) {
  let active = false;
  function enable(next: boolean) {
    if (active === next || !keyboard?.lock) return;
    active = next;
    try {
      if (next) void keyboard.lock(['KeyW', 'KeyA', 'KeyS', 'KeyD']).catch(() => {});
      else keyboard.unlock();
    } catch {
      /* Keyboard lock is optional and may be denied. */
    }
  }
  return enable;
}

// Holding the left key must not hide W/A/S/D, sight or fire from the
// rest of the input handler. Right Ctrl and menu shortcuts stay native.
export function postureKeys() {
  let left = false;
  return {
    down(e: Pick<KeyboardEvent, 'altKey' | 'metaKey' | 'ctrlKey' | 'code' | 'repeat'>, active: boolean) {
      if (e.altKey || e.metaKey) return 'native';
      if (active && e.code === 'ControlLeft') {
        const fresh = !left && !e.repeat;
        left = true;
        return fresh ? 'lower' : 'held';
      }
      if (
        e.ctrlKey &&
        !(active && left && /^(Key[WASDFX]|Space|Shift(Left|Right)|Arrow(Left|Right|Up|Down))$/.test(e.code))
      )
        return 'native';
      return 'game';
    },
    up(code: string) {
      if (code === 'ControlLeft') left = false;
    },
    reset() {
      left = false;
    },
  };
}
