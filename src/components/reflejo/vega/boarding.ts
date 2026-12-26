// Both the visual leaves and the action gate use this curve. Its inverse
// gives the exact last boarding instant, including the frame before closing.
const gate = .56;
const crossing = .5 - Math.sin(Math.asin(1 - 2*gate) / 3);
export const canBoard = (open: number) => open > gate;

function doors(wait: number, travel: number, end = wait) {
  const opening = wait + travel * crossing;
  const closing = end + travel * crossing;
  return {
    opening, closing,
    amount(arrived: number, left: number) {
      const t = Math.max(0, Math.min(1, Math.min(arrived - wait, left - end) / travel));
      return t*t*(3-2*t);
    },
    notice(arrived: number, left: number) {
      if (arrived < 0) return 'Llega ' + clockText(-arrived);
      if (arrived <= opening) return 'Abriendo';
      if (left <= closing) return 'Cerrado';
      return 'Cierra en ' + Math.ceil(left - closing) + ' s';
    }
  };
}
const pad = (n: number) => String(n).padStart(2,'0');
export const clockText = (n: number) => pad(Math.floor(Math.ceil(n) / 60)) + ':' + pad(Math.ceil(n) % 60);
export const surfaceDoors = doors(.64, 1.21);
export const centralDoors = doors(.38, 1.07, .48);
