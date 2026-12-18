// A tap can begin and end between physics frames. Keep one edge until
// consumed, preserving held directions for simultaneous jumps.
export function arcadeTouchPad() {
  let held = 0;
  let pressed = 0;
  return {
    set(bit: number, down: boolean) {
      if (down) {
        pressed |= bit;
        held |= bit;
      } else {
        held &= ~bit;
      }
    },
    read() {
      const mask = held | pressed;
      pressed = 0;
      return mask;
    },
    reset() { held = 0; pressed = 0; },
  };
}
