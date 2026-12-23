import type { Vehicle } from './types';

export const branches = [
  { x: 37.62, z: 14.69, y: 0.05, yaw: 0 },
  { x: 3043.8, z: -706.57, y: 0.072, yaw: Math.PI + 0.80306 },
];
export function showroom(p: {x:number;y:number;z:number}) {
  const branch = p.x > 350 ? 1 : 0;
  const site = branches[branch];
  return Math.abs(p.y)<2.7 && Math.hypot(p.x-site.x,p.z-site.z)<31 ? branch : -1;
}

export const phase = (now:number) => {
  const elapsed = now % 180000;
  const voting = elapsed < 150000;
  return { round:Math.floor(now/180000), voting, seconds:Math.ceil(((voting?150000:180000)-elapsed)/1000) };
};
export type Vote = { round:number; car:number; owner:string };
export type Showcase = { round:number; entries:Array<{
  id:number; driver:string; player:number; branch:number; plate?:string; votes:number; selected:boolean;
}> };
type Attendee = { id:string; seat:number; online:boolean; vote?:Vote };

// Only the server builds standings. Driving out of the meeting or switching
// drivers withdraws the entry. A vote is tied to both car and driver.
export function standings(now:number, vehicles:Vehicle[], people:Attendee[], self:string):Showcase {
  const {round} = phase(now);
  const entries = vehicles.flatMap(v=>{
    const driver=v.driver;
    const player = people.find(p=>p.online&&p.id===driver);
    const branch = showroom(v);
    if(!driver||!player||branch<0||Math.abs(v.speed)>1||(v.damage??0)>=1)return [];
    const votes=people.filter(p=>p.id!==driver&&p.vote?.round===round&&p.vote.car===v.id&&p.vote.owner===driver);
    return [{id:v.id,driver,player:player.seat+1,branch,plate:v.plate,votes:votes.length,selected:votes.some(p=>p.id===self)}];
  });
  return {round,entries:entries.sort((a,b)=>b.votes-a.votes||a.player-b.player)};
}