import { count, wrap } from './street';

// A stop at every window. The car accelerates slightly before the follow camera and brakes at the curb.
export const stay=4.862, crossing=2.883, cadence=stay+crossing;
export const tourLength=(count-1)*cadence+stay;
function ease(input:number) {
  const x=Math.max(0,Math.min(1,input));
  return x*x*(3-2*x);
}

export function sampleTour(seconds:number, origin:number) {
  const age=Math.max(0,Math.min(tourLength,seconds));
  const stop=Math.min(count-1,Math.floor(age/cadence));
  const time=age-stop*cadence;
  const phase=stop===count-1?0:(time-stay)/crossing;
  const movement=ease(phase);
  const ahead=ease(phase+.064)-movement;
  const swing=Math.sin(Math.PI*movement);
  const index=wrap(origin+stop+(movement>=.5?1:0));
  return {
    index, position:origin+stop+movement,
    swing,
    car: -1.32 + ahead*11.8 - 13.82*(1-ease(age/1.53)),
    action: time>.548 && phase<.063,
    done: age>=tourLength,
  };
}

