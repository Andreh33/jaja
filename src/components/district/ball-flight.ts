// Coordinates are in the sports window's local frame, metres and seconds.
export const hoop={x:1.566,y:2.177,z:-.288,radius:.445};
export const ballRadius=.23;
export const shotTime=1.067;
const floor=.115+ballRadius;
const gravity=9.81;
const launch=(hoop.y-floor+.5*gravity*shotTime**2)/shotTime;
const entry=gravity*shotTime-launch;
const impact=Math.sqrt(entry**2+2*gravity*(hoop.y-floor));
export const groundTime=shotTime+(impact-entry)/gravity;

// Return the exact ballistic position at a given moment. Evaluating each bounce from its
// time of impact keeps the landing identical at 24, 60 and 120 fps.
export function ballAt(age:number){
  const t=Math.max(0,age);
  if(t<shotTime){
    const u=t/shotTime;
    return {
      x:.103+(hoop.x-.103)*u,
      y:floor+launch*t-.5*gravity*t*t,
      z:1.012+(hoop.z-1.012)*u,
      roll:-5.5*u,
      stretch:0,
    };
  }
  const elapsed=t-shotTime;
  const response=Math.max(0,elapsed-.028);
  // The net takes up the horizontal speed and sways, then releases the ball.
  const stretch=Math.sin(response*18)*Math.exp(-response*5.7);
  let y=hoop.y-entry*elapsed-.5*gravity*elapsed*elapsed;
  let bounce=t-groundTime;
  const travel=1-Math.exp(-Math.max(0,bounce)*1.61);
  if(bounce>=0){
    let speed=impact*.533;
    y=floor;
    while(speed>.132){
      const duration=2*speed/gravity;
      if(bounce<=duration){
        y+=speed*bounce-.5*gravity*bounce*bounce;
        break;
      }
      bounce-=duration;
      speed*=.577;
    }
  }
  return {
    x:hoop.x+.211*travel,
    y:Math.max(floor,y),
    z:hoop.z+1.317*travel,
    roll:-5.5-travel*3.732,
    stretch,
  };
}
