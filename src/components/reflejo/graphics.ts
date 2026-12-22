export const graphicsLevels=['performance','balanced','ultra'] as const;
export type GraphicsLevel=typeof graphicsLevels[number];
export type GraphicsValues=Readonly<{
 target?:1440|2160|4320;
 dynamic?:boolean;
 scale:number;
 shadows:GraphicsLevel;
 reflections:GraphicsLevel;
 effects:GraphicsLevel;
 world:GraphicsLevel;
}>;
export type GraphicsSettings={profile:'auto'|'qhd'|'uhd'|'8k'|GraphicsLevel}|{profile:'custom';values:GraphicsValues};

function preset(scale:number,level:GraphicsLevel):GraphicsValues{
 return {scale,shadows:level,reflections:level,effects:level,world:level};
}
export const presets={
 performance:preset(70,'performance'),
 balanced:preset(85,'balanced'),
 ultra:preset(100,'ultra'),
 qhd:{...preset(100,'ultra'),target:1440 as const},
 uhd:{...preset(100,'ultra'),target:2160 as const},
 '8k':{...preset(100,'ultra'),target:4320 as const},
};
const slot='latech-reflejo-graficos-v1';
function validLevel(value:unknown):value is GraphicsLevel{
 return graphicsLevels.some(level=>level===value);
}
export function readGraphics():GraphicsSettings{
 try{
  const data=JSON.parse(localStorage.getItem(slot)??'null');
  if(validLevel(data?.profile)||data?.profile==='qhd'||data?.profile==='uhd'||data?.profile==='8k')return {profile:data.profile};
  if(data?.profile==='custom'&&data.values){
   const {scale,shadows,reflections,effects,world,target}=data.values;
   if(Number.isInteger(scale)&&scale>=50&&scale<=100&&scale%5===0&&
    validLevel(shadows)&&validLevel(reflections)&&validLevel(effects)&&validLevel(world)){
    return {profile:'custom',values:{scale,shadows,reflections,effects,world,
     ...(target===1440||target===2160||target===4320?{target}:{}),
     ...(target===4320&&data.values.dynamic===true?{dynamic:true}:{})}};
   }
  }
 }catch{/* Private browsing can block storage. */}
 return {profile:'auto'};
}
export function keepGraphics(value:GraphicsSettings){
 try{localStorage.setItem(slot,JSON.stringify(value));return true}
 catch{return false}
}

// Match the long edge of a 16:9 panel. Other aspect ratios keep their shape
// inside the same pixel budget. Never request an unsupported framebuffer.
export function renderRatio(w:number,h:number,native:number,values:GraphicsValues,side:number,view:ArrayLike<number>){
 const edge=values.target===4320?7680:values.target===2160?3840:2560;
 const ratio=values.target?Math.min(edge/Math.max(w,h),Math.sqrt(edge*values.target/(w*h))):native;
 return Math.min(ratio*(values.scale/100),side/w,side/h,view[0]/w,view[1]/h);
}

// Never infer VRAM from the maximum texture dimension alone. One full 8K
// HDR colour/depth pair already needs 380 MiB before the browser's backbuffer.
export function cinemaBudget(mobile:boolean,memory?:number,software=false){
 return !software && (memory===undefined ? !mobile : memory>=(mobile?8:6));
}
export function renderPlan(w:number,h:number,native:number,values:GraphicsValues,side:number,
 view:ArrayLike<number>,allowCinema:boolean,scale=values.scale){
 const wanted=values.target===4320;
 const scaled=scale===values.scale?values:{...values,scale};
 const requested=renderRatio(w,h,native,scaled,Infinity,[Infinity,Infinity]);
 const max=renderRatio(w,h,native,scaled,side,view);
 const limited=wanted&&(!allowCinema||max+1e-8<requested);
 // Cap instead of multiplying an already lowered scale by a second 50%.
 const ratio=limited?Math.min(max,renderRatio(w,h,native,presets.uhd,side,view)):max;
 return {ratio,limited,cinema:wanted&&!limited};
}

// One extra step below Performance for high-density screens under sustained load.
const steps=[preset(55,'performance'),presets.performance,presets.balanced,presets.ultra];
export function graphicsController(mobile:boolean,initial:GraphicsSettings){
 let index=mobile?1:2;
 let settings=initial;
 let seconds=0,frames=0,headroom=0,cooldown=0,holdUpgrade=0;
 let limit=100;
 function current(){
  if(settings.profile==='custom')return settings.values;
  return settings.profile==='auto'?steps[index]:presets[settings.profile];
 }
 function select(next:GraphicsSettings){
  settings=next;
  limit=100;
  seconds=frames=headroom=cooldown=holdUpgrade=0;
 }
 function sample(dt:number){
  const values=current();
  const dynamic=values.target===4320&&values.dynamic;
  if(settings.profile!=='auto'&&!dynamic)return false;
  // Ignore tab switches and isolated long stalls. Only count actual play time.
  if(!(dt>0&&dt<(dynamic?1:.25))){seconds=frames=headroom=0;return false}
  if(holdUpgrade>0)holdUpgrade-=dt;
  if(cooldown>0){cooldown-=dt;return false}
  seconds+=dt;frames++;
  if(seconds<2)return false;
  const average=seconds/frames;
  seconds=frames=0;
  if(dynamic){
   // Change the pixel count only. World detail, effects, and the saved
   // resolution ceiling stay intact. Slow recovery avoids resize thrashing.
   const before=Math.min(limit,values.scale);
   headroom=average<.026?headroom+1:0;
   if(average>.038&&before>50){
    limit=Math.max(50,before-(average>.055?20:10));
    cooldown=3;holdUpgrade=12;
   }else if(holdUpgrade<=0&&headroom>=3&&before<values.scale){
    limit=Math.min(values.scale,before+5);
    headroom=0;cooldown=3;
   }
   return Math.min(limit,values.scale)!==before;
  }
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
 return {current,select,sample,renderScale:()=>Math.min(limit,current().scale)};
}
