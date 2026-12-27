import * as T from 'three';
import type {Part} from './city';

export const patterns=["cal","plaza","ladrillo","calzada","roble","acero","losa","teja","adoquin","azulejo","tela","cubierta","corteza","corcho","granito","bronce"] as const;
type Pattern=typeof patterns[number];
const palette:Record<Part['surface'],Pattern>={
 lime:'cal',brick:'ladrillo',stone:'losa',glass:'acero',wood:'roble',steel:'acero',gold:'bronce',
 cloth:'tela',plant:'corteza',rubber:'calzada',light:'acero',tile:'azulejo',slate:'granito'
};
const metres=[2,2,1.05,2.4,1.82,1.46,1.72,1.65,2.22,1.12,.74,2.35,.86,2.33,2.28,1.26];
const relief=[.0025,.0048,.012,.002,.003,.00054,.0015,.028,.012,.002,.0012,.012,.009,.0026,.006,.00087];
export function surface(part:Part):readonly [number,number,number,number]{
 const {w,h,d,surface,shape='box',y,fixed}=part;
 if(part.map==='esmalte')return [5,1.42,.00064,.13] as const;
 let chosen=palette[surface];
 const thin=h<.38,large=Math.max(w,d)>1.95;
 if(surface==='slate'){
  if(fixed&&thin&&large)chosen='calzada';
  else if(Math.min(w,h,d)<.12||!large)chosen='acero';
 }
 if(surface==='stone'&&thin&&large&&Math.min(w,d)>.44)chosen=fixed||y<.38?'plaza':'losa';
 if(surface==='wood'){
  if(h>1.3&&shape==='cylinder')chosen='corteza';
  else if(thin&&large&&Math.min(w,d)>1)chosen='cubierta';
 }
 if(surface==='tile'){
  if(shape!=='box'||Math.max(w,h,d)<.87||Math.min(w,h)<.18)chosen='losa';
  if(y>3.1&&w>2.65&&d>2.65&&part.color==='#c85438')chosen='teja';
 }
 if(surface==='brick'&&h<.25)chosen='losa';
 if(surface==='lime'&&fixed&&y<=.2&&large&&Math.min(w,d)>.5)chosen='adoquin';
 if('map' in part&&part.map)chosen=part.map as Pattern;
 const i=patterns.indexOf(chosen);
 const influence=surface==='light'||surface==='glass'?.02:surface==='rubber'?.3:surface==='plant'?.24:surface==='steel'?.7:shape==='dome'?.73:1;
 return [i,metres[i],relief[i],influence] as const;
}

export function atlas(limit=8192,manager?:T.LoadingManager):{
 albedo:{value:T.Texture};normalSheet:{value:T.Texture};active:{value:number};heightActive:{value:number};
 reliefSteps?:T.IUniform<number>;detail?:(anisotropy:number)=>void;dispose:()=>void;
}{
 const blank=new T.DataTexture(new Uint8Array([220,220,220,255]),1,1);
 const neutral=new T.DataTexture(new Uint8Array([128,128,159,255]),1,1);
 blank.needsUpdate=neutral.needsUpdate=true;
 const albedo={value:blank as T.Texture},normalSheet={value:neutral as T.Texture};
 const active={value:0},heightActive={value:0};
 let stopped=false,anisotropy=0;
 function detail(n:number){
  anisotropy=Math.min(n,16);
  for(const [texture,base] of [[albedo.value,4],[normalSheet.value,2]] as const){
   const next=anisotropy||base;
   if(texture.anisotropy!==next){texture.anisotropy=next;texture.needsUpdate=true}
  }
 }
 const touch=navigator.maxTouchPoints>0;
 const device=navigator as Navigator&{deviceMemory?:number;connection?:{saveData?:boolean}};
 const loader=new T.TextureLoader(manager);
 const handset=touch||(device.deviceMemory??8)<8;
 const low=!!device.connection?.saveData||(device.deviceMemory??8)<=3;
 const size=low||limit<4096?2:handset||limit<8192?4:8;
 const retries=new Set<ReturnType<typeof setTimeout>>();
 function stream(kind:'materiales'|'relieve',k:number,target:{value:T.Texture},weight:{value:number},retry=false){
  loader.load('/district/reflejo/'+kind+'-'+k+'k.webp',texture=>{
   if(stopped){texture.dispose();return}
   texture.flipY=false;texture.colorSpace=T.NoColorSpace;texture.anisotropy=anisotropy||(kind==='relieve'?2:4);
   texture.minFilter=T.LinearMipmapLinearFilter;texture.magFilter=T.LinearFilter;
   texture.needsUpdate=true;
   const before=target.value;target.value=texture;
   weight.value=1;before.dispose();
  },undefined,()=>{
   if(stopped)return;
   if(k>(kind==='relieve'?1:2))stream(kind,k/2,target,weight);
   else if(!retry){
    // Retry only the smallest atlas after the normal resolution fallback.
    const timer=setTimeout(()=>{
     retries.delete(timer);
     if(!stopped)stream(kind,k,target,weight,true);
    },kind==='relieve'?1050:850);
    retries.add(timer);
   }
  });
 }
 stream('materiales',size,albedo,active);
 stream('relieve',size/2,normalSheet,heightActive);
 return {albedo,active,normalSheet,heightActive,reliefSteps:{value:0},detail,dispose(){
  stopped=true;
  for(const timer of retries)clearTimeout(timer);
  retries.clear();
  albedo.value.dispose();normalSheet.value.dispose();
 }};
}
