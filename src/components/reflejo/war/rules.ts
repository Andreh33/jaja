export type Gun = 0|1|2|3;
export const kit=[
 {name:'M4',optic:'ACOG',mag:30,delay:.094,load:1.55,damage:34,reach:112,spread:.009,zoom:37,report:'rifle',projectiles:1},
 {name:'Escopeta',optic:'Corredera',mag:8,delay:.69,load:2.08,damage:26,reach:53,spread:.066,zoom:51,report:'shotgun',projectiles:9},
 {name:'Tirador',optic:'6×',mag:6,delay:.91,load:2.24,damage:175,reach:205,spread:.003,zoom:21,report:'sniper',projectiles:1},
 {name:'Lanzacohetes',optic:'HE',mag:1,delay:.8,load:2.61,damage:225,reach:164,spread:.001,zoom:49,report:'rocket',projectiles:1}
] as const;
export type WarAction='trigger'|'scope'|'toggleScope'|'magazine'|'grenade'|'missile'|'next'|'previous'|'one'|'two'|'three'|'four'|'restore'|'skip';
export const warKeys:Record<string,WarAction>={
 KeyX:'trigger',KeyF:'scope',KeyR:'magazine',KeyG:'grenade',KeyQ:'missile',KeyV:'next',
 Digit1:'one',Digit2:'two',Digit3:'three',Digit4:'four',KeyT:'restore',KeyN:'skip'
};
export type Radar={x:number;z:number;heavy:boolean;flash:boolean};
export type BattleFrame={
 owned?:number;pickup?:string;
 danger?:{angle:number;distance:number;seconds:number};
 host:boolean;shared:boolean;waiting:boolean;gun:Gun;round:number;incoming:number;left:number;kills:number;personalBest:number;health:number;
 bullets:number;time:number;load:number;aim:number;stock:number;chain:number;missiles:number;
 mark:number;feed:string;bonus:string;alert:number;hurt:number;from:number;dead:boolean;radar:Radar[];
 side:number;last:number;scope:boolean;grenadeTime:number;
};
const recordKey='latech-guerra-record-1';
export function best(n=0){
 try{
  const prev=Math.max(0,Number(localStorage.getItem(recordKey))||0);
  if(n>prev)localStorage.setItem(recordKey,String(n));
  return Math.max(n,prev);
 }catch{return n}
}
export const waveSize=(round:number)=>Math.min(96,8+round*4+Math.floor(round/4)*3);
export const unitLimit=(round:number,mobile:boolean)=>Math.min(mobile?18:26,round*2+8);
export const armour=(kind:number,round:number)=>(kind===2?176:kind===1?52:78)+Math.min(56,(round-1)*4);
export const powerUp=(chain:number)=>chain%15===0?'barrage':chain%5===0?'strike':chain%3===0?'supply':'';
export const gunIndex=(current:Gun,action:WarAction):Gun=>{
 const selected=['one','two','three','four'].indexOf(action);
 return (selected>=0?selected:action==='previous'?(current+3)%4:action==='next'?(current+1)%4:current) as Gun;
};

// A short sequence of sample spheres follows the stance, including a distinct
// helmet hit volume. Test the closest surface, not the centre of the model.
type XYZ={x:number;y:number;z:number};
export const duckDrop=.54;
export function contact(origin:XYZ,ray:XYZ,feet:XYZ&{crouch?:number},kind:number,max:number,assist=0){
 const x=feet.x-origin.x,z=feet.z-origin.z;
 const line=x*ray.x+z*ray.z;
 const spread=(kind===2?.35:.282)+assist;
 let head=false,nearest=max;
 for(let part=0;part<5;part++){
  const y=feet.y-origin.y+(part===4?1.622:.274+.329*part)-
    (feet.crouch??0)*duckDrop*Math.min(1,part*.34);
  const reach=part===4?.19+assist*.65:part<2?spread*.83:spread;
  const dot=line+y*ray.y;
  if(dot<=0||dot-reach>nearest)continue;
  const depth=reach*reach-(x*x+y*y+z*z-dot*dot);
  if(depth<0)continue;
  const d=Math.max(0,dot-Math.sqrt(depth));
  if(d<nearest){nearest=d;head=part===4}
 }
 return nearest<max?{distance:nearest,head}:undefined;
}

export class Score {
 health=100;round=1;kills=0;chain=0;missiles=0;stock=3;
 personalBest=best();
 idle=0;protection=0;overdrive=0;
 get dead(){return this.health<=0}
 kill(){
  if(this.dead)return '';
  this.kills++;this.chain++;
  if(this.kills>this.personalBest)this.personalBest=best(this.kills);
  const reward=powerUp(this.chain);
  if(reward==='strike'||reward==='barrage')this.missiles=Math.min(5,this.missiles+(reward==='strike'?1:2));
  if(reward==='supply'){this.stock=Math.min(6,this.stock+1);this.health=Math.min(100,this.health+9)}
  if(reward==='barrage')this.overdrive=10;
  return reward;
 }
 hurt(amount:number,blast=false){
  if(this.dead||(!blast&&this.protection>0)||amount<=0)return false;
  this.health=Math.max(0,this.health-amount);
  this.idle=0;this.protection=.26;
  return true;
 }
 clear(){
  this.health=Math.min(100,this.health+32);this.stock=Math.min(6,this.stock+2);this.round++;
 }
 step(dt:number){
  if(this.dead)return;
  this.overdrive=Math.max(0,this.overdrive-dt);
  this.idle+=dt;this.protection=Math.max(0,this.protection-dt);
  if(this.idle>4.5)this.health=Math.min(100,this.health+dt*6.7);
 }
}
