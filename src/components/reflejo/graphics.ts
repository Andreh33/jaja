export const graphicsLevels=['performance','balanced','ultra'] as const;
export type GraphicsLevel=typeof graphicsLevels[number];
export type GraphicsValues=Readonly<{
 scale:number;
 shadows:GraphicsLevel;
 reflections:GraphicsLevel;
 effects:GraphicsLevel;
 world:GraphicsLevel;
}>;
export type GraphicsSettings={profile:'auto'|GraphicsLevel}|{profile:'custom';values:GraphicsValues};

function preset(scale:number,level:GraphicsLevel):GraphicsValues{
 return {scale,shadows:level,reflections:level,effects:level,world:level};
}
export const presets={
 performance:preset(70,'performance'),
 balanced:preset(85,'balanced'),
 ultra:preset(100,'ultra'),
};
const slot='latech-reflejo-graficos-v1';
function validLevel(value:unknown):value is GraphicsLevel{
 return graphicsLevels.some(level=>level===value);
}
export function readGraphics():GraphicsSettings{
 try{
  const data=JSON.parse(localStorage.getItem(slot)??'null');
  if(validLevel(data?.profile))return {profile:data.profile};
  if(data?.profile==='custom'&&data.values){
   const {scale,shadows,reflections,effects,world}=data.values;
   if(Number.isInteger(scale)&&scale>=50&&scale<=100&&scale%5===0&&
    validLevel(shadows)&&validLevel(reflections)&&validLevel(effects)&&validLevel(world)){
    return {profile:'custom',values:{scale,shadows,reflections,effects,world}};
   }
  }
 }catch{/* Private browsing can block storage. */}
 return {profile:'auto'};
}
export function keepGraphics(value:GraphicsSettings){
 try{localStorage.setItem(slot,JSON.stringify(value));return true}
 catch{return false}
}

// One extra step below Performance for high-density screens under sustained load.
const steps=[preset(55,'performance'),presets.performance,presets.balanced,presets.ultra];
export function graphicsController(mobile:boolean,initial:GraphicsSettings){
 let index=mobile?1:2;
 let settings=initial;
 let seconds=0,frames=0,headroom=0,cooldown=0,holdUpgrade=0;
 function current(){
  if(settings.profile==='custom')return settings.values;
  return settings.profile==='auto'?steps[index]:presets[settings.profile];
 }
 function select(next:GraphicsSettings){
  settings=next;
  seconds=frames=headroom=cooldown=holdUpgrade=0;
 }
 function sample(dt:number){
  if(settings.profile!=='auto')return false;
  // Ignore tab switches and isolated long stalls. Only count actual play time.
  if(!(dt>0&&dt<.25)){seconds=frames=headroom=0;return false}
  if(holdUpgrade>0)holdUpgrade-=dt;
  if(cooldown>0){cooldown-=dt;return false}
  seconds+=dt;frames++;
  if(seconds<2)return false;
  const average=seconds/frames;
  seconds=frames=0;
  headroom=average<.018?headroom+1:0;
  if(average>(mobile ? .036 : .026)&&index>0){
   index--;
   // Give a newly lowered setting time to settle before trying it again.
   cooldown=4;
   holdUpgrade=24;
  }else if(holdUpgrade<=0&&headroom>=4&&index<steps.length-1){
   index++;
   headroom=0;cooldown=2;
  }else return false;
  return true;
 }
 return {current,select,sample};
}
