/** Metres on public paths. A number is the facing direction for a stop
 * (north = 0). Adjacent kerbs delimit a marked pedestrian crossing. */
export type Stop = [x:number, z:number, activity?:number|'kerb'|'meet'];
export type Walk = {count:number; stops:Stop[]};
const north=0, east=-Math.PI*.5, west=-east, south=Math.PI;
const path=(count:number,...stops:Stop[]):Walk=>({count,stops});

// Sharing the first stop at both ends marks a continuous circuit.
const tour=(count:number,...stops:Stop[])=>path(count,...stops,stops[0]);

export const walks:Walk[]=[
 // Plaza de los estudios and the approach to the lift bridge.
 path(4,[-20,1,north],[-13,2.4],[-6,2.1,'meet'],[1.2,1.4],[4,2.5,south],[14,2],[20,-1,north]),
 path(3,[-17,5.4,north],[-13,3.8],[-8,3.7],[-2,5.1],[-1.2,12],[-2.8,20.2],[-1.8,28.2],[-3,35,south]),
 tour(3,[18,6,north],[13,3.3],[8,3.3],[6.5,6.9],[1.3,8.4],[2.5,18.3],[1.4,25.3],[2.6,32.4],[1.3,37,south],[-.1,34],[-.6,19],[.6,8],[1,2.4],[9,1.3],[13,3.8]),
 path(3,[-18,16.9,south],[-7.573,16.5,'kerb'],[-7.573,7.3,'kerb'],[-6.3,3.7],[-2,-.4,north],[5,.32],[7.573,3.1],[7.573,7.3,'kerb'],[7.573,16.5,'kerb'],[19,16.5,south]),
 // Estación Alameda, council forecourt and gardens.
 tour(3,[-18,-36.7,north],[-7,-36.7],[0,-36.9,'meet'],[9,-36.5],[18,-36.9,north],[12,-39.2],[5,-39.1],[-5,-38.9],[-14,-39]),
 path(2,[-19,-27.1,south],[-7,-27.05],[5,-27.13],[18,-27.12,south]),
 path(3,[-17,-70.8,south],[-4,-71],[0,-71,'kerb'],[0,-81,'kerb'],[-4,-84],[-4,-95,north]),
 tour(3,[-27,-82,west],[-17,-82],[-8,-82.8,'meet'],[4,-83.3],[15,-82.5],[29,-82,east],[20,-80.42],[5,-81.4],[-14,-81],[-21,-81.94]),
 path(1,[8,-84,west],[9.8,-93],[10,-98,north]),
 // From the lighthouse to the southern abutment.
 tour(3,[-2,56,north],[-2.4,61],[-1.2,70],[-4.1,74],[-4.4,79,east],[-2,80],[2,80],[4.3,76],[2.5,68],[2,56,north]),
 path(2,[3,56,north],[1.2,61],[2,70],[4.4,74],[4.3,79,west]),
];
for(const s of [-1,1]){
 const crossing=s<0?65:66.65;
 const edge=s<0?60:62.6;
 const outside=s<0?70:70.8;
 const walk=(count:number,...points:Stop[])=>walks.push(path(count,...points.map(([x,z,a]):Stop=>[x*s,z,a])));
 // Shop windows and school. Crossing the near or far carriageway.
 walk(3,[13,6.25,north],[20.6,6.31,'kerb'],[29.4,6.31,'kerb'],[37,6.46,north],[53,6.31,north],[edge,6.31,'kerb'],[outside,6.31,'kerb'],[71.9,6.93],[76,6.9,north]);
 walk(3,[80,6.92,north],[92,6.895,'meet'],[106,6.9,north],[119,6.86]);
 if(s<0)walk(2,[29.7,16.75,south],[41,16.96],[53.5,16.66,south],[edge,16.69]);
 else walk(2,[34,16.17,south],[41,16.16],[53.5,15.94,south],[55,16.2]);
 walk(3,[13,-36.6,north],[20.6,-37.49,'kerb'],[29.4,-37.49,'kerb'],[44,-37.2,north],[edge,-37.45,'kerb'],[outside,-37.45,'kerb'],[87,-37.43,north]);
 if(s>0)walk(2,[83,-26.12,south],[94,-26.14,south],[112,-25.91]);
 else walk(2,[31,-26.25,south],[47,-26.36],[58,-26.21,south]);
 walk(1,[28.69,-25,north],[28.73,-11],[28.68,5,south]);
 if(s>0)walk(1,[crossing+3.72,-26,north],[crossing+3.72,-8],[crossing+3.73,6,south]);
 // Canal, its moorings, and the walkways past workshops and baths.
 walk(3,[3,38.13,south],[18,38.2],[23.6,38.38],[28.5,38.14],[32,38.17,south],[47,38.14],[57,38.2,south]);
 walk(3,[4.3,56.1,north],[20.6,56.31,'kerb'],[29.4,56.584,'kerb'],[42,56.7,north],[edge,56.584,'kerb'],[outside,56.584,'kerb'],[83,56.7,north]);
 walk(2,[76,66.65,south],[96,66.6,south],[114,66.7]);
 walk(1,[9,82.41,north],[13,82.31],[16,80,north]);
 walk(2,[31,82.46,north],[43,82.33],[58,82.6,north]);
 if(s>0)walk(2,[73,91.46,south],[89,91.55,south],[110,91.5]);
 // Northern gardens, library and theatre. Outer ring.
 walk(3,[29,-81.95,north],[39.584,-81.96,'kerb'],[39.584,-71,'kerb'],[32,-70.9,south]);
 walk(3,[72,-82,north],[88.111,-81,'kerb'],[88.111,-71,'kerb'],[112,-70.91,south]);
 if(s<0)walk(2,[70,-83.25,north],[89,-84.23],[92,-91,north]);
 else walk(2,[70,-82.08,north],[95,-82.43],[98,-91,north]);
 walk(1,[55.2,-85],[55.2,-97.814,'kerb'],[45.8,-97.814,'kerb'],[44.68,-107],[45,-122,north]);
 walk(1,[124.6,-65,north],[125,-53,'kerb'],[135,-53,'kerb'],[135,-38,south]);
}
walks.push(
 path(2,[71.5,16.8,south],[82,16.45,south],[95,16.8],[109,16.55,south]),
 path(2,[-115.4,17,north],[-115.4,24],[-116.25,28,south]),
 path(2,[-83,-27.12,south],[-94,-27.14,south],[-108,-27.11]),
 path(2,[34,-27.08,south],[47,-27.06],[55,-27.09,south]),
 // On the outer quay, follow the sea wall behind the crane rails.
 tour(2,[-60,112,north],[-44,115.3,south],[-36,113],[-33,106,west],[-37,109],[-52,110],[-59,109]),
 tour(2,[-13,114,south],[0,115.8],[13,114,south],[5,104,north],[-4,104],[-7,109]),
 path(1,[36,110,north],[44,114.2],[59,115.2,south]),
 // The climb to Los Altos, the gardens and the open market.
 path(2,[159,-70.67,south],[144.28,-71,'kerb'],[144.28,-81,'kerb'],[161,-81.44,north]),
 tour(3,[160,-82,north],[165,-85],[171,-89],[182,-88,'meet'],[189,-79],[189,-74],[183,-68],[175,-64,south],[165,-66],[160,-70],[144.28,-71,'kerb'],[144.28,-81,'kerb']),
 path(2,[169,-63,north],[183,-63.5],[193,-63],[201,-62,south]),
 // Mountain footpaths, valley platforms and hilltop observatory.
 path(2,[-136,-31,east],[-141.6,-36],[-139.3,-47],[-140.3,-59],[-147.2,-64.7,south]),
 path(1,[-155,-86.05,north],[-152,-83],[-147,-82,south]),
 tour(2,[-188,-128,west],[-194,-128.5],[-202,-128,north],[-201,-130],[-194,-130,north],[-188,-129.3]),
 path(1,[-196,44,north],[-186,44.3],[-182,42,north]),
 path(1,[-196,152,west],[-193,151.8],[-187,151.2,south])
);
