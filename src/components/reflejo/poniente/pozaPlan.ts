// Coordinates of the sanctuary in the district. Local +Z faces the entrance (+X).
export const baths={x:-198,y:4,z:-52};
export const shrine='poniente-venera',spout='poniente-cano',lampKey='poniente-poza-lucerna-';
export const surface=.126,lip=1.38,nozzle=-2.54,impact=-1.52;
export const tau=Math.PI*2;
export function basin(t:number,r=1){
 const k=r*(1+.072*Math.sin(3*t+.57)+.041*Math.sin(5*t-1.6)+.022*Math.cos(8*t)+.014*Math.cos(13*t+1.6));
 return {x:.048+3.121*k*Math.cos(t),z:-.15+2.449*k*Math.sin(t)};
}
