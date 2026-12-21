/** Physical and visual shores use the same world-space ellipse. */
export const strand={x:-93.134,z:132.916,rx:14.021,rz:8.329,y:-1.813,rise:1.777};

export function wetTop(angle:number,radius:number){
  const scale=Math.max(0,Math.min(1,(radius-.44)*2.1));
  return .008*scale*(3.92+2*Math.sin(angle*5.0-.17)+Math.sin(angle*11.0)+Math.cos(angle*21.0));
}
