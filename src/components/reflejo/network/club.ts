/** Shared vocabulary. Only the server can mint an award or a theatre result. */
export const storyKinds = [
  'fiesta','cultivo','feria','negocio','boda','destrozos','carrera','taxi',
  'pesca','viaje','bar','futbol','tenis','foto','rescate',
] as const;
export type ClubStory = typeof storyKinds[number];
export type ClubEvent = {
  at: number;
  kind: ClubStory | 'teatro' | 'mantel' | 'maleta' | 'fundacion' | 'local' | 'garaje' | 'reto'
    | 'subasta' | 'entrada' | 'despedida' | 'concurso';
  by: string;
  points: number;
};
export const crests = ['Golondrina', 'Rayo', 'Corona', 'Trébol', 'Estrella'] as const;
export const colors = [
  ['#75f4dc','#0e3944'], ['#ffcc6f','#60272b'], ['#f5efc7','#215749'],
  ['#badbff','#23315c'], ['#ffd4c3','#783250'], ['#eff3ee','#2f343b'],
] as const;
export const venues = ['Peña de la plaza', 'Patio de albero', 'Taller de la estación', 'Azotea del pueblo'] as const;
export type ClubDesign = {
  name:string; crest:number; colors:number; venue:number;
  floor?:number; seating?:number; lighting?:number;
};
export type ClubMember = {
  id:string; name:string; seat:number; marks:number; visits:number; credits:number;
  victories:number; trophies:number[]; rivals:Record<string,number>; prizeDay?:number;
};
export const souvenirs=['Llave de Puebla', 'Medallón de El Molino', 'Copa de la Vega', 'Farol de Barbaño', 'Naranja de oro'] as const;
export const festivities=['Verbena','Boda','Despedida'] as const;
export const prizes=['Rey de la pista','Mejor discurso','Mejor disfraz'] as const;
export type Auction = {id:number;item:number;seller:string;bidder?:string;amount:number;ends:number};
export type Party = {
  id:number;theme:number;host:string;fee:number;guests:string[];votes:Record<string,string>;
  starts:number;ends:number;closed?:boolean;winner?:string;
};
export type Duel = {
  id:number;host:string;opponent:string;accepted:boolean;
  progress:Record<string,number>;passed:Record<string,number>;start:number;ends:number;winner?:string;
};
export type RaceTarget = {x:number;y:number;z:number;yaw:number;zone:string;hint:string;id:string;name:string};
// Four drivable cross-sections along Colón → Concepción Arenal → Autos RS.
export const raceCourse:RaceTarget[]=[
  {x:3135.12,z:36.78,yaw:-.2,name:'Salida · Avenida Colón'},
  {x:3278.38,z:-351.42,yaw:1.28,name:'1/3 · Concepción Arenal'},
  {x:3094.97,z:-458.10,yaw:.55,name:'2/3 · Júcar'},
  {x:3046.8,z:-702.05,yaw:-.78,name:'Meta · Autos RS'},
].map((p,i)=>({...p,y:.12,zone:'Montijo',hint:'Pique de la cuadrilla · Pasa por el control al volante',id:'vega-pique-'+i}));
export function nextControl(race:Duel|undefined,player:string,now:number) {
  if(!race?.accepted||race.winner||now>=race.ends||![race.host,race.opponent].includes(player))return;
  const gate=race.progress[player];
  return !race.start ? raceCourse[0] : raceCourse[gate];
}
export type ClubRequest = {id:string; name:string; at:number};
export type Club = ClubDesign & {
  version:number; founder:string; created:number; balance:number; visits:number; wins:number;
  members:ClubMember[]; requests:ClubRequest[]; history:ClubEvent[];
  garage:number[]; venues:number[];
  auction?:Auction; party?:Party; duel?:Duel; initiated:number[];
};
export type ClubOrder =
  | {kind:'publish'; story:ClubStory}
  | {kind:'approve'|'decline'|'remove'; player:string}
  | {kind:'decorate'; design:ClubDesign}
  | {kind:'garage'; car:number}
  | {kind:'auction';item:number}
  | {kind:'bid';id:number;amount:number}
  | {kind:'event';theme:number;fee:number}
  | {kind:'ticket'|'settleAuction'|'closeEvent'|'accept'|'cancel';id:number}
  | {kind:'ballot';id:number;player:string}
  | {kind:'duel';player:string}
  | {kind:'gate';id:number;gate:number};
export type Programme = {evening:number; step:number; at:number; lastMiss?:number};
export type Proposal = {evening:number; step:number};
export const performanceDay = (ms:number) => Math.floor((ms+3600000)/86400000);
export const roomPrice = 150;
export const garageLimit = 5;
export const journalLimit = 32;
export const inviteTime = 15 * 60_000;
export const clubLifetime = 90 * 86_400_000;
export function validClubName(value:string) {
  return value.length >= 2 && value.length <= 24 && /^[\p{L}\p{N}][\p{L}\p{N} ._-]*$/u.test(value);
}
