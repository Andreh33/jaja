import type {Part} from './city';

export type Floor='paving'|'asphalt'|'wood'|'steel'|'ceramic'|'earth'|'felt'|'wading';
export function footMaterial(p:Pick<Part,'map'|'surface'>):Floor{
 if(p.map==='calzada')return 'asphalt';
 if(p.map==='roble'||p.map==='cubierta')return 'wood';
 if(p.map==='azulejo'||p.map==='granito')return 'ceramic';
 switch(p.surface){
  case 'steel':case 'gold':return 'steel';
  case 'tile':case 'glass':return 'ceramic';
  case 'rubber':case 'cloth':return 'felt';
  case 'plant':return 'earth';
  case 'wood':return 'wood';
  default:return 'paving';
 }
}

type Profile=[number,number,number,number,number,number,number,number];
// Heel resonance, shoe bite, rasp, loose grains, ring, decay, pitch of
// the second mode, and sole drag. These are dry signals, before panning.
const profile:Record<Floor,Profile>={
 paving:[161,1470,.135,.011,.158,55,515,.018],
 asphalt:[127,970,.184,.078,.073,54,395,.068],
 wood:[143,591,.147,.025,.225,21,298,.076],
 steel:[109,2270,.196,.071,.172,14,1460,.112],
 ceramic:[177,1840,.132,.007,.16,62,821,.023],
 earth:[72,470,.31,.44,.017,57,191,.36],
 felt:[80,326,.142,.03,.021,57,183,.097],
 wading:[75,1210,.235,.73,.079,26,480,.46],
};

export const soleRate=24000;
const tau=Math.PI*2;
const {sin,exp,abs}=Math;
// A heel thump, the forefoot roll, and a short stochastic surface response.
// Generate a few repeatable one-shots per shoe instead of running audio-rate
// oscillators for every foot of every player in a crowded street.
export function footfall(floor:Floor,variant:number,wet:boolean){
 let seed=42721+8941*variant+(wet?523:0);
 function noise(){
  seed=(Math.imul(seed,1664525)+1013904223)>>>0;
  return seed/2147483648-1;
 }
 const [base,cut,bite,loose,ring,decay,overtone,drag]=profile[floor];
 const body=base*(1+noise()*.058),tone=overtone*(1+noise()*.018);
 const toe=.048+noise()*.011;
 const filter=1-exp(-tau*cut/soleRate);
 const vibration=1-exp(-tau*(body*1.16)/soleRate);
 const table=new Float32Array(Math.round(soleRate*.365));
 let low=0,mid=0,sub=0,chip=0,bubble=0,drop=0;
 const hard=floor==='paving'||floor==='ceramic'||floor==='asphalt';
 const water=floor==='wading'?1:wet?(hard?.105:.31):0;
 const splash=tau*(1100+noise()*360);
 const cloth=floor==='felt'?.61:1;
 const rattle=floor==='wood'||floor==='steel';
 for(let i=0;i<table.length;i++){
  const t=i/soleRate;
  const raw=noise();
  mid+=(raw-mid)*filter;
  low+=(mid-low)*vibration;
  sub+=(low-sub)*.013;
  const press=(1-exp(-640*t))*exp(-35*t);
  const roll=t<toe?0:(1-exp(-370*(t-toe)))*exp(-43*(t-toe));
  const tread=press+.47*roll;
  const snap=(Math.abs(t-toe)<.001||t<.003)?1:0;
  const coarse=exp(-abs(t-.038)*38)*(1-exp(-t*136));
  if(noise()>.975)chip+=noise();
  chip*=.52;
  const bass=sin(tau*body*t*(.81+.46*exp(-t*49)))*.283;
  const thump=(low-sub)*2.09+bass;
  const rasp=bite*2*(mid-low)+drag*raw*.09;
  const strike=sin(tau*t*tone)+.41*sin(tau*t*tone*1.738);
  let sample=thump*tread+rasp*(tread+.21*coarse+.113*snap);
  sample+=ring*strike*(1-exp(-630*t))*exp(-decay*t)*(rattle?.86:.54);
  sample+=loose*chip*coarse*.85;
  if(hard){
   // A narrow heel strike excites several damped, inharmonic modes of
   // masonry. Leave the second step of the sole quieter than the attack.
   const t1=tau*body*t, tap=sin(t1*1.52)+.51*sin(t1*2.39)+.24*sin(t1*4.78);
   const bodyTap=(1-exp(-1810*t))*exp(-58*t);
   const contact=(mid-low)*.87+raw*.16;
   sample=sample*.62+bodyTap*(.222*tap+.16*contact)+.38*contact*exp(-190*t)*(1-exp(-2100*t));
   sample*=exp(-8*t);
  }
  if(water){
   if(noise()>.992){drop=noise();bubble=splash*(1.1+drop*.71)}
   drop*=.982;
   const fizz=(.77*mid+.32*raw+.28*drop*sin(t*bubble));
   sample+=water*fizz*exp(-abs(t-.09)*16)*(1-exp(-98*t));
  }
  table[i]=Math.tanh(sample*1.219)*cloth*Math.min(1,(table.length-i)/420);
 }
 return table;
}