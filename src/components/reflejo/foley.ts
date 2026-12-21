import type {Surface} from './city';

export const rate=24000;
const tau=Math.PI*2;
export type Cue='collapse'|'fracture'|'timber'|'shatter'|'alloy'|'leaves'|'impact'|'burst'|'rifle'|'shotgun'|'sniper'|'clip'|'rocket'|'strike'|'train'|'horn'|'brake'|'splash'|'vault'|'door'|'passCar'|'passBus';
export function fracture(material:Surface):Cue{
 switch(material){
  case 'tile':case 'light':case 'glass':return 'shatter';
  case 'steel':case 'gold':return 'alloy';
  case 'wood':return 'timber';
  case 'cloth':case 'plant':return 'leaves';
  case 'rubber':return 'impact';
  default:return 'fracture';
 }
}
export function tape(seed:number){
 let state=seed>>>0;
 return ()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/2147483648-1};
}
const duration:Record<Cue,number>={
 collapse:3.58,fracture:.78,timber:.51,shatter:1.04,alloy:1.03,leaves:.42,impact:.28,
 burst:1.63,rifle:.495,shotgun:.724,sniper:.994,clip:.247,rocket:1.07,
 strike:2.16,train:3.34,horn:.46,brake:2.27,splash:.55,vault:.38,door:.69,passCar:2.06,passBus:2.54
};

// The front and rear tyres pass the listener at different times. Model
// their broadband tread noise separately from the firing order, intake
// rasp and the bus's rear-mounted six-cylinder engine. A changing acoustic
// delay shifts the harmonics through closest approach without a pitch cut.
export const passing={passCar:{speed:10.35,axle:2.68},passBus:{speed:7.8,axle:5.86}};
function pass(data:Float32Array,bus:boolean,random:()=>number){
 const {speed,axle}=bus?passing.passBus:passing.passCar;
 const dt=1/rate,half=axle*.5;
 const separation=bus?3.15:2.68;
 const lateral=separation*separation;
 const rpm=(bus?1230:2220)*(1+random()*.036);
 const engine=bus?-half:half;
 let low=0,mid=0,road=0,air=0,tread=0,bleed=0;
 let phase=0,previous=0;
 for(let i=0;i<data.length;i++){
  const t=i*dt,x=speed*t-8;
  const a=x+half,b=x-half,m=x+engine;
  const front=separation/Math.sqrt(lateral+a*a);
  const rear=separation/Math.sqrt(lateral+b*b);
  const d=Math.sqrt(lateral+m*m);
  const tail=separation/d;
  const wave=1/(1+speed*m/(343*d));
  const rough=random(),rub=random(),airflow=random();
  low+=.012*(rough-low);mid+=.077*(rough-mid);
  road+=.27*(rub-road);tread+=.61*(rub-tread);
  bleed+=.065*(airflow-bleed);air+=.392*(airflow-air);
  phase+=tau*dt*rpm/60*wave*(1+.006*t+.014*mid);
  const cycle=(bus?3:2)*phase;
  const exhaust=Math.sin(cycle)+.61*Math.sin(2*cycle+.58)+.39*Math.sin(3*cycle+.91);
  const growl=.22*Math.sin(phase+.3)+.28*Math.sin(phase+cycle-.41)+.23*Math.sin(cycle*4+.13);
  const motor=(exhaust+growl)*(bus?.157:.097)*tail*(.87+.49*mid+.07*Math.sin(phase*.5));
  const rolling=(mid-low)*(bus?.85:.57)*(.58*front+.78*rear);
  const treadNoise=(tread-road)*(.107*front*front+.093*rear*rear);
  const gust=(air-bleed)*(.076*front+.059*rear);
  const fade=Math.min(1,t/.35,(data.length-1-i)*dt/.55);
  const amplitude=fade*fade*(3-2*fade);
  const body=motor+rolling+treadNoise+gust+(bus?.046*tail*(rub-road)*Math.max(0,Math.sin(cycle)):0);
  previous+=.003*(body-previous);
  data[i]=(body-previous)*amplitude;
 }
}

// Shape independent acoustic events offline. A thump, the first failure,
// then small late contacts. Damped modes are second order resonators.
export function foley(kind:Cue,variation=0){
 const rng=tape((variation+1)*137+kind.charCodeAt(1)*617);
 const data=new Float32Array(Math.ceil(duration[kind]*rate));
 function ring(at:number,hz:number,gain:number,decay:number){
  const r=Math.exp(-1/(rate*decay)),phase=tau*hz/rate;
  const a=2*r*Math.cos(phase),b=r*r;
  const end=Math.min(data.length,(at+decay*8)*rate);
  let u=gain*Math.sin(phase),v=0;
  for(let i=Math.floor(at*rate);i<end;i++){
   data[i]+=u;
   const next=a*u-b*v;v=u;u=next;
  }
 }
 function grit(at:number,low:number,high:number,vol:number,life:number,attack=.00061){
  const first=Math.floor(at*rate),end=Math.min(data.length,first+Math.ceil((life*7+attack)*rate));
  const l=1-Math.exp(-tau*low/rate),h=1-Math.exp(-tau*high/rate);
  const decay=Math.exp(-1/(life*rate));
  let bottom=0,top=0,envelope=vol;
  for(let i=first;i<end;i++){
   const v=rng();
   bottom+=(v-bottom)*l;top+=(v-top)*h;
   const f=(i-first)/(attack*rate);
   data[i]+=(top-bottom)*envelope*Math.min(1,f);
   if(f>=1)envelope*=decay;
  }
 }
 function drop(at:number,hz:number,to:number,gain:number,seconds:number){
  const start=Math.floor(rate*at),end=Math.min(data.length,start+Math.ceil(rate*seconds*7));
  let phase=0,vol=gain;
  const f=Math.exp(-1/(rate*seconds));
  for(let i=start;i<end;i++){
   phase+=tau*(to+(hz-to)*(vol/gain)**3)/rate;
   data[i]+=Math.sin(phase)*vol;
   vol*=f;
  }
 }
 function crack(energy:number){
  drop(.001,216,62,.74*energy,.039);
  grit(0,480,10800,.86*energy,.015);
  grit(.004,50,903,1.52*energy,.072);
 }
 switch(kind){
  case 'passCar':case 'passBus':pass(data,kind==='passBus',rng);break;
  case 'door':
   // Lock tongue, rollers on the top rail and a rubber end stop.
   grit(.002,218,5138,.63,.009);ring(.003,1230,.14,.016);ring(.009,433,.21,.023);
   for(let j=0;j<20;j++){
    const t=.027+j*.021;
    const power=Math.sin((j+.5)*Math.PI/20);
    grit(t,77,980+rng()*166,.53*power,.023,.013);
    ring(t,293+power*132+rng()*11,.046*power,.016);
   }
   drop(.462,209,59,.63,.036);grit(.456,63,1056,.82,.041);
   ring(.481,653,.08,.037);break;
  case 'alloy':
   crack(.82);
   for(const f of [182,409,802,1099,1777,2834])ring(.002,f+f*rng()*.048,.34/(1+f*.0015),.173+rng()*.051);
   for(let j=0;j<7;j++)ring(.093+.044*j,1931+rng()*1088,.084/(1+j*.35),.06);break;
  case 'shatter':
   crack(.53);grit(.011,2500,10200,.51,.069);
   for(let j=0;j<55;j++){
    const t=.019+((rng()+1)*.5)**2*.81;
    const gain=.16/(1+t*4),f=4250+rng()*3080;
    ring(t,f,gain,.008+.028*(rng()+1));ring(t,f*1.234,gain*.46,.018);
    grit(t,1500,10000,gain*2.7,.004);
   }break;
  case 'timber':
   crack(.65);
   for(let j=0;j<12;j++){
    const t=.007+.017*j+rng()*.007,f=373+rng()*207;
    grit(t,290,7261,.45,.008);ring(t,f,.25,.016);
    ring(t,f*2.36,.108,.011);
   }
   grit(.114,124,1670,1.04,.081);break;
  case 'leaves':case 'splash':case 'vault':
   for(let j=0;j<12;j++){
    const t=(rng()+1)*.113;
    grit(t,kind==='leaves'?1050:86,3000+rng()*1640,.37,.036,.012);
    if(kind==='splash')drop(t,320+rng()*186,680+rng()*264,.059,.022);
   }
   if(kind==='vault'){crack(.51);grit(.097,48,690,1.86,.043,.039)}break;
  case 'fracture':case 'impact':
   crack(.88);grit(.029,91,3800,.61,.09);
   if(kind==='impact')break;
   for(let i=0;i<32;i++){
    const at=.051+.143*(1+rng())**2,level=.397/(1+at*3);
    grit(at,128+rng()*86,5309,level*1.63,.011);
    ring(at,420+rng()*306,level,.014);
   }break;
  case 'collapse':{
   // Short failures lead into several overlapping low impacts. Late debris
   // gets progressively smaller, brighter and more widely spaced.
   grit(0,39,231,3.8,.66,.097);
   grit(.03,161,1820,.7,.39,.11);
   for(let i=0;i<11;i++){
    const at=.027+i*.088+.023*rng();
    const a=1/(1+at*.88);
    drop(at,113+rng()*37,32+8*rng(),.66*a,.15);
    grit(at,24,414+201*rng(),2.13*a,.19);
    ring(at,66+25*rng(),.34*a,.239);
   }
   for(let i=0;i<106;i++){
    const t=.044+2.96*((rng()+1)*.5)**1.92;
    const gain=.54/(1+t*1.25);
    grit(t,158,3041+1774*rng(),gain,.028);
    ring(t,548+397*rng(),gain*.49,.021);
    if(i%7===0)ring(t,1323+348*rng(),gain*.16,.131);
   }
   break;
  }
  case 'burst':case 'strike':{
   const large=kind==='strike';
   crack(.925);grit(.006,35,284,3.8,.29);grit(.031,196,3500,1.14,.135);
   drop(.014,125,large?35:48,1.2,.206);
   for(let j=0;j<(large?16:9);j++){
    const t=.072+j*.081+.057*rng();
    grit(t,27,340+rng()*214,1.93/(1+t*1.8),.19);
    grit(t,210,5132,.33/(1+t*4),.053);
   }break;
  }
  case 'rifle':case 'sniper':case 'shotgun':{
   const scale=kind==='rifle'?1:kind==='sniper'?1.9:1.46;
   grit(0,670,11180,1.69,.0087);drop(.0017,387,95/scale,.792,.027*scale);
   grit(.002,72,1770,2.4,.032*scale);grit(.01,315,5000,.56,.046*scale);
   for(const lag of [.033,.071,.127,.188]){
    grit(lag*scale,86,1017,.41/(1+lag*8),.068*scale);
    if(kind==='shotgun')grit(lag*.21,130,4911,.61,.012);
   }
   ring(.061,2240,.16,.009);grit(.055,543,8594,.41,.007);break;
  }
  case 'clip':
   for(const t of [0,.017,.081,.121,.156]){
    grit(t,520,7190,.714,.008);ring(t,850+340*rng(),.29,.032);
    ring(t,3130+1480*rng(),.193,.012);
   }break;
  case 'rocket':
   grit(0,145,4987,.66,.23,.47);grit(.09,27,465,2,.25,.49);
   drop(0,512,119,.078,.86);break;
  case 'horn':
   for(const f of [405,501]){
    for(let i=1;i<=6;i++){
     for(let j=0;j<rate*.384;j++){
      const t=j/rate;
      data[j]+=Math.sin(tau*i*f*t+.89*Math.exp(-t*48))*.241/i*Math.min(1,t*70,Math.max(0,(.384-t)*18));
     }
    }
   }break;
  case 'brake':
   // Reservoir valve and the smaller, delayed discharge from the rear axle.
   for(const [t,g] of [[0,1],[1.218,.55]]){
    grit(t,210,2140,.7*g,.036,.004);
    ring(t+.002,263,.137*g,.054);ring(t+.008,670,.068*g,.043);
    grit(t+.01,1730,10600,1.3*g,.219,.039);
    grit(t+.024,403,4920,.93*g,.306,.054);
    grit(t+.088,166,2081,.44*g,.31,.095);
    drop(t+.015,2460,1650,.018*g,.143);
   }
   break;
  case 'train':
   grit(0,29,181,4.4,.86,1.27);grit(.051,199,2301,.49,.61,1.46);
   for(let j=0;j<13;j++){
    const t=.286+j*.18;
    const w=Math.min(1,t,2.84-t);
    for(const d of [0,.052]){grit(t+d,85,1103,1.7*w,.039);ring(t+d,179,.35*w,.041)}
   }
   drop(1.3,1364,741,.04,.58);break;
 }
 let peak=.003;
 for(let i=0;i<data.length;i++){
  data[i]=Math.tanh(data[i]*1.37)*Math.min(1,i/7,(data.length-i)/410);
  peak=Math.max(peak,Math.abs(data[i]));
 }
 for(let i=0;i<data.length;i++)data[i]*=.89/peak;
 return data;
}
