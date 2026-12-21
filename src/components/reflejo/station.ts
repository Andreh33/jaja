import {lines,tagCoach,reshape,stationHands} from './metro-tags';
import {bore} from './railway';
import {Frame,p,Q,sides,trim,type Paint} from './city/kit';
import {throughArch} from './city/arcades';
import {bedrock,festivalLevel as concourse,tunnelLevel as service,foundation} from './geography';

const fixed={fixed:true};
const ocean:Paint=['tile','#255858'];
const terrazzo:Paint=['stone','#ac9b86'];
const cove:Paint=['light','#fbe6ac'];

// The real portals pierce both the shadow caster and its collidable surface.
// Breakable finishes can be replaced without ever losing a way out.
function shell(f:Frame){
 for(const [w,n,e,s] of foundation){
  // Short uniform spans, not a city-wide collider in every grid cell.
  const k=Math.ceil((e-w)/15),r=Math.ceil((s-n)/16);
  const a=(e-w)/k,b=(s-n)/r;
  for(let i=0;i<k;i++)for(let j=0;j<r;j++){
   f.box(w+(i+.5)*a,-.25,n+(j+.5)*b,a,.5,b,p.sand,{...fixed,map:'losa'});
  }
 }
 for(const s of sides){
  const shell=reshape(f.box(s*75.71,-6.2,-112,.58,11.8,78,p.brickDark,fixed),{y:-2.91,h:5.22});
  const wall=f.trimOn(shell);
  for(const [a,b] of [[-151,-143.41],[-137.41,-123.88],[-117.88,-73]])wall.box(s*75.71,-8.16,(a+b)*.5,.58,5.28,b-a,p.brickDark,{map:'ladrillo'});
  f.box(0,-6.2,-112+s*38.71,152,11.8,.58,p.brickDark,fixed);
 }
 f.box(0,bedrock-.1,-112,152,.2,78,p.slate,fixed);
 // The concourse is cut in three places for the lower platform stairs.
 for(let i=0;i<10;i++){
  const x=-68.4+15.2*i;
  f.box(x,concourse-.22,-84.5,15.2,.44,23,terrazzo,{...fixed,map:'plaza'});
  f.box(x,service-.22,-112,15.2,.44,78,p.stone,{...fixed,map:'losa'});
 }
}

function entrance(f:Frame,s:number,outer:boolean){
 const x=s*(outer?68:23),end=s*(outer?58:13);
 const flight=f.at(x,0,-88,s);
 const n=30;
 const drop=-concourse/n,going=10/n;
 for(let i=0;i<n;i++){
  const h=(i+1)*drop;
  const z=-(i+.5)*going;
  const step=flight.box(0,-h-.139,z,5.84,.278,going,p.limestone,{...fixed,tread:drop,map:'granito',ry:Math.PI});
  const edge=flight.trimOn(step,'near');
  edge.box(0,-h+.002,z-going*.5+.039,5.801,.006,.072,p.brass);
  edge.box(0,-h-.041,z-going*.5-.006,5.814,.042,.016,p.dark);
  if(i%3===0)for(const d of sides)edge.box(d*2.568,-h-.098,z-going*.5-.015,.26,.034,.018,cove);
 }
 flight.box(0,-2.74,.096,6.03,5.38,.191,p.brickDark,fixed);
 const run=Math.hypot(10,concourse);
 for(const d of sides){
  const wall=flight.box(d*2.97,-2.7,-5,.204,5.4,10,ocean,{...fixed,map:'azulejo'});
  const t=flight.trimOn(wall,'medium');
  for(const z of [-1,-3,-5,-7,-9]){
   const y=.54*z;
   t.box(d*2.846,y+.14,z,.06,.923,.092,p.brass);
   t.box(d*2.745,y+.67,z,.23,.047,.061,p.bronze);
  }
  for(const h of [.31,.76]){
   t.box(d*2.644,h-2.7,-5,.069,run,.069,p.brass,{shape:'cylinder',rx:Math.atan2(10,5.4)});
  }
  // Ceramic courses and thin lines of golden brass follow the pitch of the stair.
  for(const delta of [0,.16])t.box(d*2.862,.92-2.7+delta,-5,.023,.079,run,p.ivory,{rx:-Math.atan(.54)});
  const rail=flight.box(d*3.052,.318,-5,.323,.636,10.01,ocean,{map:'azulejo'});
  const metal=flight.trimOn(rail);
  metal.box(d*3.052,.653,-5,.362,.096,10.079,p.limestone);
  for(let j=0;j<12;j++){
   const z=-.16-j*.88;
   metal.pole(d*3.052,.903,z,.043,.475,p.iron);
   metal.orb(d*3.052,1.121,z,.075,.075,.075,p.brass);
  }
  metal.box(d*3.052,1.154,-5,.075,10.04,.075,p.bronze,{shape:'cylinder',rx:Q});
  flight.pole(d*3.048,1.67,-.23,.154,3.34,p.iron);
  flight.orb(d*3.048,3.426,-.23,.426,.468,.426,cove);
 }
 flight.box(0,.438,-10.07,6.41,.876,.31,ocean,{map:'azulejo'});
 flight.box(0,.915,-10.07,6.47,.098,.346,p.limestone,trim);
 flight.box(0,2.966,-.23,6.28,.577,.22,p.petrol,{solid:false,text:outer?'LÍNEA 01 · MUELLES':'LÍNEA 01 · CENTRO',ink:p.ivory[1]});
 flight.box(0,2.626,-.23,5.662,.046,.2,cove,trim);
 const lower=f.at(end-s*1.57,concourse,-88,-s);
 const board=lower.box(0,3.44,0,5.74,.548,.184,p.petrol,{solid:false,text:outer?'SALIDA · PASEO':'SALIDA · PLAZA',ink:p.ivory[1]});
 const strut=lower.trimOn(board);
 for(const a of sides)strut.pole(a*1.94,4.27,0,.074,1.173,p.iron);
 strut.box(0,3.143,0,5.64,.045,.14,cove);
}

const opal:Paint=['light','#b3eee3'];
const river:Paint=['tile','#337c74'];
const signal:Paint=['steel','#c74122'];

function lowerStair(f:Frame){
 const n=30;
 const down=(concourse-service)/n,run=10/n;
 for(let j=0;j<n;j++){
  const y=-(j+1)*down,z=-run*(j+.5);
  const riser=f.box(0,y-.151,z,6.58,.302,run+.001,p.cornice,{...fixed,tread:down,ry:Math.PI,map:'granito'});
  const g=f.trimOn(riser,'medium');
  g.box(0,y+.004,z-.114,6.55,.008,.072,p.brass);
  g.box(0,y-.042,z-.169,6.55,.026,.008,ocean);
  if(j%4===0)for(const d of sides)g.box(d*2.72,y-.092,z-.174,.34,.044,.009,opal);
 }
 for(const s of sides){
  const guard=f.box(s*3.39,-2.16,-5,.178,1.116,11.38,ocean,{rx:-Math.atan(.54),map:'azulejo'});
  const top=f.trimOn(guard);
  top.box(s*3.39,-1.553,-5,.143,11.396,.143,p.brass,{shape:'cylinder',rx:Math.atan2(10,5.4)});
  const y=-(concourse-service);
  for(let i=0;i<5;i++){
   const height=5.4-(i+.5)*1.08;
   const panel=f.box(s*3.396,y+height*.5,-1-2*i,.191,height,2.01,ocean,{fixed:true,map:'azulejo'});
   f.trimOn(panel).box(s*3.495,y+height*.5,-1-2*i,.037,height,.1,p.brass);
  }
  const lamp=f.pole(s*3.39,1.002,-.048,.186,2.13,p.bronze);
  const metal=f.trimOn(lamp);
  metal.orb(s*3.39,2.116,-.048,.431,.437,.431,cove);
  metal.pole(s*3.39,1.891,-.048,.207,.141,p.iron);
 }
 const route=f.box(0,3.301,.739,5.82,.748,.224,p.petrol,{...trim,text:'↓   ANDENES   1 · 2',ink:p.ivory[1]});
 const t=f.trimOn(route);
 for(const d of sides)t.pole(d*1.8,4.166,.739,.064,1.47,p.bronze);
 t.box(0,2.9,.739,5.58,.048,.193,opal);
}

function rail(f:Frame,w:number){
 const sill=f.box(0,.134,0,w,.268,.335,ocean);
 const t=f.trimOn(sill);
 t.box(0,.271,0,w,.048,.35,p.cornice);
 const frame=f.box(0,.683,0,w,.82,.063,p.glass);
 const g=f.trimOn(frame);
 g.box(0,1.089,0,.082,w,.082,p.brass,{shape:'cylinder',rz:Q});
 const bars=Math.ceil(w/1.76);
 for(let j=0;j<=bars;j++){
  const x=(j/bars-.5)*(w-.055);
  g.pole(x,.668,0,.086,.838,p.iron);
  g.pole(x,.366,0,.121,.155,p.brass);
 }
}

// Low vaults on the street level open out onto a taller train shed.
// The ceramic frieze and the brass string course are continuous across bays.
function capital(f:Frame,h:number,thick:number){
 const foot=f.pole(0,.388,0,thick+.166,.776,p.limestone,{shape:'flutedStone',map:'granito'});
 const cast=f.trimOn(foot,'medium');
 cast.pole(0,.182,0,thick+.217,.364,ocean);
 cast.pole(0,.729,0,thick+.217,.069,p.brass);
 const pillar=f.pole(0,h*.5+.24,0,thick,h-.84,ocean,{map:'azulejo'});
 const upper=f.trimOn(pillar);
 for(const d of sides){
  upper.pole(0,h-.413+d*.073,0,thick+.087,.059,p.brass);
  upper.pole(0,.914+d*.046,0,thick+.026,.044,p.ivory);
 }
 upper.pole(0,h-.18,0,thick+.212,.329,p.cornice,{shape:'fluteNeck'});
 upper.box(0,h-.019,0,thick+.241,.102,thick+.241,p.iron,{shape:'moulding'});
 const n=8;
 for(let j=0;j<n;j++){
  const a=j*2*Q*2/n;
  upper.pole(Math.sin(a)*thick*.5,h*.5+.29,Math.cos(a)*thick*.5,.035,h-1.42,p.bronzeDark);
 }
}

function pendant(f:Frame,length:number,width:number,colour:Paint){
 const host=f.pole(0,-length*.5,0,.057,length,p.bronzeDark);
 const t=f.trimOn(host);
 t.pole(0,-.093,0,width*.51,.17,p.iron,{shape:'finial'});
 t.pole(0,-length+.068,0,.136,.172,p.brass);
 t.pole(0,-length,0,width,.124,p.bronzeDark,{shape:'moulding'});
 t.pole(0,-length-.109,0,width+.048,.111,p.brass);
 t.orb(0,-length-.27,0,width*.93,.6*width,width*.93,colour);
 t.pole(0,-length-.246-width*.29,0,.106,.112,p.bronze,{shape:'finial'});
}

function hall(f:Frame){
 const deck=f.at(0,concourse,0);
 for(const z of [-82.33,-93.53]){
  for(let i=0;i<13;i++){
   const x=-72+12*i+6;
   if(i<12){
    capital(deck.at(x,0,z),3.12,.88);
    if(i>0)throughArch(deck.at(x-6,3.12,z),11.97,.7,1.767,p.cornice,ocean);
   }
   pendant(deck.at(x-6,4.876,z),1.16,.862,cove);
  }
  for(const s of sides)throughArch(deck.at(s*70.67,3.12,z),9.235,.7,1.767,p.cornice,ocean);
 }
 for(let i=0;i<12;i++){
  const x=-66+12*i;
  const opening=Math.abs(x)===18||Math.abs(x)===66;
  if(!opening)throughArch(deck.at(x,3.12,-87.93,1),11.12,.686,1.764,p.limestone,river);
  throughArch(deck.at(x,3.12,-77.87,1),8.992,.686,1.764,p.limestone,river);
  const span=opening?10.92:21.8,mid=opening?-78.96:-84.4;
  const roof=deck.box(x,4.837,mid,.33,.111,span,p.ivory);
  const mount=deck.trimOn(roof);
  for(const d of sides)mount.box(x+d*.244,4.819,mid,.087,.134,span,ocean);
 }
 for(let j=0;j<20;j++){
  const x=-72.2+j*7.6;
  const panel=deck.box(x,2.447,-73.72,7.598,4.89,.291,p.ivory,{map:'azulejo'});
  const t=deck.trimOn(panel);
  t.box(x,.65,-73.916,7.61,1.3,.19,ocean);
  t.box(x,1.348,-73.984,7.609,.096,.073,p.brass);
  t.box(x,1.469,-73.979,7.609,.126,.069,river);
  t.box(x,4.248,-73.934,7.609,.137,.254,river);
  t.box(x,4.402,-73.964,7.609,.205,.317,p.cornice,{shape:'moulding'});
  t.box(x,4.201,-74.075,7.609,.042,.082,cove);
  for(let i=0;i<8;i++){
   const a=x-3.316+i*.948;
   t.box(a,3.976,-73.884,.198,.198,.023,ocean,{rz:Q*.5});
  }
 }
 for(const s of sides){
  const outer=f.at(75.31*s,concourse,-84.56,-s);
  for(const z of [-7.4,0,7.4]){
   const wing=outer.box(z,2.443,0,7.395,4.9,.295,p.ivory,{map:'azulejo'});
   const g=outer.trimOn(wing);
   g.box(z,.68,.193,7.4,1.36,.137,ocean);
   g.box(z,1.363,.224,7.4,.167,.134,p.brass);
   g.box(z,3.713,.196,7.4,.14,.12,river);
   g.box(z,4.29,.274,6.6,.083,.32,cove);
  }
  outer.sign(0,2.53,.237,6.18,.85,'CENTRAL  ·  01',river);
 }
 for(let i=0;i<11;i++){
  const x=-60+12*i;
  const ties=deck.box(x,.004,-78.79,11.99,.008,.535,ocean,trim);
  const marks=deck.trimOn(ties);
  for(const a of sides)marks.box(x,.007,-78.79+.356*a,12,.014,.078,p.brass);
  marks.box(x,.011,-78.79,11.967,.004,.106,p.ivory);
  if(i%2===1)pendant(deck.at(x,4.87,-78.76),1.305,.913,opal);
 }
 for(const x of [-48,0,48]){
  for(const s of sides){
   const line=deck.box(x+s*2.39,.006,-87.42,.235,.012,16.71,ocean,trim);
   deck.trimOn(line).box(x+s*2.24,.006,-87.42,.06,.012,16.71,p.brass);
  }
 }
}

function shed(f:Frame){
 const subway=f.at(0,service,0);
 // A mezzanine edge with a line of inspection arches under the balcony.
 for(const k of [-72,-60,-48,-36,-24,-12,0,12,24,36,48,60,72]){
  for(const z of [-84,-95.667]){
   capital(subway.at(k,0,z),3.124,.92);
   if(k!==72)throughArch(subway.at(k+6,3.124,z),12,.59,1.77,p.brick,p.limestone);
  }
  if(k%24===0){
   const beacon=subway.box(k,4.474,-89.3,.14,.834,.11,p.iron);
   const accent=subway.trimOn(beacon);
   accent.box(k,4.093,-89.3,3.1,.19,.54,p.steel);
   accent.box(k,3.959,-89.3,2.966,.083,.46,opal);
  }
 }
 for(const s of [-1,1]){
  const lining=subway.at(37.72*s,0,-95.94);
  for(let i=0;i<6;i++){
   const x=(i-2.5)*12.55;
   const band=lining.box(x,5.136,-.074,12.549,.394,.438,p.ivory,{...trim,map:'azulejo'});
   const g=lining.trimOn(band);
   g.box(x,5.293,-.291,12.551,.151,.062,river);
   g.box(x,5.076,-.294,12.551,.28,.061,ocean);
   g.box(x,4.881,-.291,12.551,.12,.099,p.brass);
  }
 }
 for(const x of [-70,-50,-30,-10,10,30,50,70]){
  for(const z of [-109.55,-132.83,-148]){
   const at=subway.at(x,0,z);
   capital(at,6.516,1.342);
   if(x<70)throughArch(at.at(10,6.516,0),20,1.009,3.78,p.brickDark,p.sand);
   if(z===-109.55&&Math.abs(x)!==50)throughArch(at.at(0,6.516,6.737,1),13.56,.792,3.78,p.limestone,ocean);
   if(z===-132.83)throughArch(at.at(0,6.516,11.64,1),23.31,.849,3.78,p.limestone,ocean);
   if(z===-148)throughArch(at.at(0,6.516,7.585,1),15.252,.74,3.78,p.brick,p.limestone);
   for(const a of sides){
    const fixture=at.at(0,0,a*.761,a===1?0:2);
    const bulb=fixture.pole(0,3.823,.279,.367,1.3,opal);
    const t=fixture.trimOn(bulb);
    for(const dir of sides){
     t.box(0,3.86+dir*.533,.157,.14,.102,.456,p.bronzeDark);
     t.pole(0,3.823+dir*.64,.279,.419,.158,p.brass,{shape:'moulding'});
     for(const m of sides)t.pole(m*.152,3.821,.279+dir*.107,.033,1.279,p.bronzeDark);
    }
   }
  }
  for(const d of sides){
   const col=subway.at(d*75.185,0,-128,-d);
   const wall=col.box(x*.302,3,0,6.028,6,.388,p.ivory,{map:'azulejo'});
   const edges=[-151,-143.41,-137.41,-130.63,-123.88,-117.88,-111,-104,-97];
   const i=(x+70)/20;
   const a=edges[i],b=edges[i+1];
   if(i===1||i===4){
    reshape(wall,{z:(a+b)*.5,y:service+5.58,w:b-a,h:.84});
    continue;
   }
   reshape(wall,{z:(a+b)*.5,w:b-a});
   const t=col.trimOn(wall);
   const centre=d*((a+b)*.5+128);
   t.box(centre,.93,.196,b-a,1.86,.091,ocean);
   t.box(centre,1.961,.197,b-a,.205,.152,p.brass);
   t.box(centre,4.843,.197,b-a,.867,.078,ocean);
  }
 }
 for(let i=0;i<7;i++){
  const x=-60+20*i;
  for(const z of [-102.4,-120.88,-140.41]){
   const anchor=subway.at(x,10.271,z);
   pendant(anchor,z===-120.88?3.443:4.601,1.55,cove);
   for(let j=0;j<4;j++){
    const a=Q*j;
    const d=1.074;
    const y=z===-120.88?-3.424:-4.582;
    const cast=anchor.box(.55*Math.cos(a),y,.55*Math.sin(a),1.114,.089,.092,p.bronze,{ry:-a});
    anchor.trimOn(cast).orb(d*Math.cos(a),y+.15,d*Math.sin(a),.449,.494,.449,cove);
   }
  }
 }
 for(let i=0;i<10;i++){
  const x=-67.5+i*15;
  for(const z of [-99.88,-113.03,-127.6,-135.52,-145.11]){
   const ceiling=subway.box(x,10.218,z,14.995,.14,.693,p.iron);
   const tr=subway.trimOn(ceiling);
   for(const a of sides){
    tr.box(x,10.06,z+.29*a,14.991,.203,.09,p.bronzeDark);
    tr.box(x,9.966,z+.29*a,14.988,.088,.145,p.brass);
   }
   for(let j=-2;j<=2;j++)tr.box(x+3*j,10.035,z,.039,.249,.784,p.iron);
  }
  const wall=subway.box(x,5.058,-150.34,14.998,10.1,.295,p.clay,{map:'ladrillo'});
  const g=subway.trimOn(wall);
  g.box(x,1.038,-150.14,15,2.076,.22,p.coal);
  g.box(x,2.12,-150.14,15,.122,.27,p.sand);
  for(const a of sides)g.box(x,6.431+a*.277,-150.033,15,.134,.287,p.sand,{shape:'moulding'});
 }
}

function permanentWay(f:Frame){
 const anchors=[];
 for(let j=0;j<10;j++){
  const x=-67.5+15*j;
  const bed=f.box(x,.032,0,14.995,.064,4.84,p.shadow,{fixed:true,map:'granito'});
  anchors.push(bed);
  const g=f.trimOn(bed);
  for(let i=0;i<20;i++){
   const a=x-7.125+i*.75;
   g.box(a,.083,0,.259,.095,2.77,p.timber,{map:'roble'});
   for(const s of sides)g.box(a,.126,s*.838,.214,.043,.344,p.bronzeDark);
  }
  for(const s of sides){
   const rail=f.box(x,.164,s*.838,15,.168,.132,p.iron,{map:'acero'});
   const side=f.trimOn(rail);
   side.box(x,.245,s*.838,14.999,.051,.157,p.nickel);
   side.box(x,.138,s*.838,14.999,.045,.243,p.iron);
   const platform=f.box(x,.128,s*3.13,15,.256,2.929,p.limestone,{fixed:true,map:'plaza'});
   const kerb=f.trimOn(platform);
   kerb.box(x,.266,s*1.77,14.999,.021,.205,p.curb);
   kerb.box(x,.268,s*2.319,14.999,.027,.242,p.sun);
   kerb.box(x,.268,s*2.01,14.999,.015,.118,p.dark);
   for(let j=0;j<15;j++){
    kerb.box(x+j-7,.269,s*1.778,.019,.017,.19,p.iron);
    kerb.box(x+j-7,.282,s*2.319,.008,.015,.23,p.bronze);
   }
  }
  for(const s of sides){
   const pipe=f.box(x,6.12,s*.57,.074,15,.074,p.bronze,{rz:Q,shape:'cylinder',solid:false});
   const t=f.trimOn(pipe);
   t.box(x,7.77,s*.57,.067,3.737,.067,p.iron,{shape:'dowel'});
   t.box(x,9.78,s*.57,.119,.933,.122,p.iron);
  }
 }
 for(const s of sides){
  const turn=f.at(s*74.759,0,0,-s);
  const buffer=turn.box(0,1.3,0,3.204,.674,.563,p.coral);
  reshape(buffer,{z:f.z+s*3.63,w:.52,y:service+.21,h:.42,color:'#31393c'});
  const anchor=turn.orb(0,1.862,0,.299,.376,.299,['light','#fa4439']);
  reshape(anchor,{z:f.z+s*3.63,y:service+1.91,surface:'steel',color:'#282738'});
  const rail=f.at(75*s,0,0,s>0?0:2);
  const fixedBed=anchors[s<0?0:9];
  bore(rail.trimOn(fixedBed,'far'));
 }
}

const ivory:Paint=['steel','#f8f6f1'];
const carriageGreen:Paint=['steel','#fffdf8'];
const plum:Paint=['steel','#861341'];
const orange:Paint=['steel','#ed720b'];
const windowBand:Paint=['steel','#30353c'];
const enamel={map:'esmalte'} as const;

function frameSide(bay:Frame,index:number){
 const group='coche-'+Math.round(bay.x)+'-'+Math.round(bay.z);
 const door=index===1||index===6;
 if(door){
  for(const a of sides){
   const upright=bay.box(.97*a,1.746,0,.186,2.31,.149,ivory,{...enamel,group});
   const t=bay.trimOn(upright,'medium');
   t.box(.865*a,1.758,0,.026,2.383,.15,p.steel);
   t.box(.974*a,.923,.083,.194,.101,.031,plum);
   t.box(.974*a,1.045,.083,.194,.053,.031,orange);
   t.pole(.787*a,1.712,-.061,.049,1.671,p.brass);
   for(const b of sides)t.box(.855*a,1.712+b*.806,-.061,.143,.063,.071,p.brass);
   t.box(.981*a,1.546,.09,.156,.264,.039,p.bronzeDark);
   t.orb(.981*a,1.546,.128,.097,.097,.058,opal);
  }
  const sill=bay.box(0,.433,.12,1.876,.129,.451,p.iron);
  bay.trimOn(sill).box(0,.488,.33,1.861,.045,.049,p.sun);
  const arch=bay.box(0,2.961,0,2.146,.223,.181,ivory,enamel);
  bay.trimOn(arch).box(0,2.838,.029,1.814,.042,.127,opal);
  return;
 }
 const body=bay.box(0,1.043,0,2.139,.981,.18,carriageGreen,enamel);
 const mould=bay.trimOn(body);
 mould.box(0,.923,.091,2.14,.101,.034,plum);
 mould.box(0,1.045,.097,2.141,.053,.041,orange);
 mould.box(0,1.623,.079,2.141,.241,.084,ivory);
 mould.box(0,1.105,-.099,2.135,.811,.066,p.oak);
 const glass=bay.box(0,2.193,0,1.923,1.29,.043,p.sea);
 const trim=bay.trimOn(glass,'medium');
 for(const a of sides){
  trim.box(a*.984,2.2,.024,.178,.962,.142,windowBand);
  trim.box(a*.894,2.2,0,.045,.953,.071,p.rubber);
  trim.box(0,2.2+a*.466,.061,2.14,.052,.045,p.rubber);
  trim.box(a*.86,2.2,.06,.02,.946,.031,p.lead);
 }
 trim.box(0,2.789,.073,2.14,.216,.062,ivory);
 trim.box(0,2.2,.041,2.136,.94,.021,['glass','#233844']);
 bay.box(0,2.923,0,2.14,.234,.14,ivory,enamel);
 const couch=bay.box(0,.942,-.44,1.933,.247,.569,p.russet,{shape:'subwayBench'});
 const upholstery=bay.trimOn(couch,'near');
 upholstery.box(0,1.25,-.218,1.932,.565,.146,p.russet,{rx:-.155,shape:'subwayBench'});
 for(const a of sides){
  upholstery.box(a*.664,.743,-.417,.093,.438,.335,p.iron);
  upholstery.pole(a*.945,1.719,-.756,.038,2.386,p.nickel);
  upholstery.box(a*.945,1.171,-.533,.052,.059,.501,p.nickel);
 }
 for(let i=-3;i<=3;i++)upholstery.box(i*.245,1.312,-.292,.01,.358,.021,p.bronzeDark,{rx:-.155});
}

function cabShell(g:Frame) {
 const black:Paint=['steel','#11171f'];
 g.box(9.7435,1.9105,0,2.507,3.125,2.998,['steel','#ffffff'],{shape:'regionalCab',map:'esmalte'});
 g.box(9.196,2.388,0,1.34,1.356,2.561,black,{shape:'carNose'});
 g.box(10.04,3.169,0,.108,.205,.706,black,{shape:'carNose',rz:.491});
 g.box(10.171,2.94,0,.059,.127,2.034,black,{shape:'carNose',rz:.501});
 g.box(10.906,.604,0,.081,.235,.167,black,{shape:'carNose',rz:-.48});
 g.box(11.029,.609,0,.204,.027,.039,['steel','#ae3723'],{rz:-.47});
 for(const d of sides){
  g.box(10.692,1.846,.786*d,.113,.304,.456,black,{shape:'carNose',rz:.49});
  g.pole(10.739,1.842,d*.761,.218,.088,p.nickel,{rz:-Q,shape:'trainLamp'});
  g.pole(10.751,1.842,d*.761,.173,.086,p.rubber,{rz:-Q,shape:'trainLamp'});
  g.pole(10.079,3.18,d*.086,.16,.082,p.nickel,{rz:-Q,shape:'trainLamp'});
  g.box(10.322,.984,d*1.382,.628,.321,.212,ivory,{shape:'carNose',ry:.405*d});
  g.box(8.865,1.988,d*1.500,.518,1.820,.014,p.zinc);
  g.box(8.865,1.988,d*1.508,.492,1.799,.019,ivory);
  g.box(8.865,2.358,d*1.519,.338,.733,.014,windowBand);
  g.box(8.865,2.358,d*1.527,.308,.707,.015,['steel','#46525c']);
  g.box(9.034,1.792,d*1.535,.025,.113,.028,p.steel);
 }
 // Paired linkage of the single windscreen wiper.
 for(const d of sides)g.box(10.56,2.254,.397+.023*d,.018,.98,.019,black,{rx:.913,rz:.30});
 g.box(10.447,2.453,.786,.032,.548,.036,p.rubber,{rz:.498});
 g.box(10.996,1.263,0,1.236,.284,.013,plum,{shape:'fenfeMark',ry:Q});
 for(const side of sides){
  const s=g.at(0,0,0,side>0?0:2);
  s.box(side*7.881,1.373,1.51,.807,.179,.012,plum,{shape:'fenfeMark'});
 }
}

function coach(f:Frame,cab:boolean,tail:boolean){
 const floor=f.box(0,.444,0,17.249,.284,3.028,p.steel,{shape:'carApron'});
 const edge=f.trimOn(floor);
 edge.box(0,.59,0,17.132,.039,2.613,p.timber,{map:'roble'});
 for(const s of sides){
  for(const i of [-1,1]){
   const x=s*5.2+i*.669;
   const beam=f.box(x,.331,0,.23,.192,2.63,p.iron);
   const g=f.trimOn(beam);
   for(const side of sides){
    g.pole(x,.505,side*.874,.52,.167,p.zinc,{rx:Q,shape:'railRim'});
    g.box(x,.391,side*1.07,.865,.162,.369,p.iron);
    g.box(x,.451,side*1.297,.881,.123,.119,p.steel);
    g.pole(x,.457,side*1.36,.222,.168,p.lead,{rx:Q,shape:'railRim'});
   }
  }
 }
 for(let i=0;i<8;i++){
  const x=(i-3.5)*2.14;
  for(const s of sides)frameSide(f.at(x,0,s*1.411,s>0?0:2),i);
  const roof=f.box(x,3.217,0,2.137,.464,3.016,ivory,{shape:'carRoof',map:'acero'});
  const rack=f.trimOn(roof);
  rack.box(x,2.988,0,2.141,.225,2.71,ivory);
  rack.box(x,2.859,0,1.81,.076,.334,cove);
  for(const s of sides){
   rack.box(x,2.807,s*.855,.047,2.14,.047,p.nickel,{shape:'dowel',rz:Q});
   rack.pole(x,2.884,s*.855,.037,.239,p.nickel);
   rack.box(x,2.988,s*1.486,2.14,.235,.062,ivory);
   rack.box(x,3.13,s*1.505,2.14,.064,.037,ivory);
   for(const j of sides)rack.box(x+j*.565,3.437,s*.66,.32,.034,1.16,p.lead);
  }
 }
 for(const s of sides){
  const end=f.at(s*8.554,0,0,s);
  if(s<0||!cab){
   for(const d of sides){
    const endPanel=end.box(d*1.041,1.729,0,.885,2.34,.132,carriageGreen);
    if(tail&&s<0&&d===1){
     reshape(endPanel,{w:2.897,z:f.z});
     cabShell(f.at(0,0,0,2).trimOn(endPanel));
    }
   }
   end.box(0,2.831,0,1.473,.282,.127,p.iron);
   continue;
  }
  const tip=f.box(9.074,1.09,0,1.051,1.423,2.932,carriageGreen,{...enamel,shape:'carNose'});
  cabShell(f.trimOn(tip));
  for(const d of sides){
   end.box(.775*d,2.289,.723,1.374,1.09,.125,p.glass,{rx:-.228});
   end.box(1.411*d,2.287,.367,.115,1.303,.89,ivory);
   end.box(.721*d,2.313,.839,.041,.901,.051,p.rubber,{rz:.68*d,rx:-.228});
  }
  const trim=end.box(0,2.282,.785,.126,1.216,.143,ivory,{rx:-.228});
  end.trimOn(trim).box(0,2.84,.337,2.864,.129,.87,p.iron);
  const cap=f.box(9.004,3.147,0,1.071,.65,2.941,carriageGreen,{shape:'carNose',map:'esmalte'});
  f.trimOn(cap).box(9.528,3.067,0,.046,.388,1.791,p.shadow,{shape:'destination'});
  const display=end.sign(0,3.092,1.023,1.84,.363,'',windowBand,cove);
  reshape(display,{x:display.x+(f.yaw===0?.36:-.36)});
 }
}

function clock(f:Frame,scale:number){
 const rim=f.pole(0,0,0,scale,.202,p.bronzeDark,{rx:Q,shape:'dial'});
 const t=f.trimOn(rim,'medium');
 t.pole(0,0,.097,scale*.798,.033,cove,{rx:Q});
 for(let k=0;k<60;k++){
  const a=k*Math.PI/30;
  const R=scale*(k%5===0?.332:.36);
  t.box(R*Math.sin(a),R*Math.cos(a),.118,scale*(k%5===0?.023:.007),scale*(k%5===0?.093:.032),.019,p.iron,{rz:-a});
 }
 const hands=[[-Q*.82,-Math.PI/21600,.213,.042,p.iron],[Q*.79,-Math.PI/1800,.289,.034,p.iron],[0,-Math.PI/30,.344,.014,p.coral]] as const;
 let i=0;
 for(const [angle,speed,h,width,paint] of hands){
  const z=.134+i*.021;
  const hand=f.box(0,scale*(h*.5-.041),z,width*scale,h*scale,.019,paint);
  const sign=Math.round(Math.cos(f.yaw));
  f.animate(hand,0,0,z,'z',0,undefined,angle*sign);
  stationHands.set(hand,speed*sign);
  i++;
 }
 t.pole(0,0,.19,.075*scale,.095,p.brass,{rx:Q});
}
function panel(f:Frame,line:string,paint:Paint,large=false){
 const w=large?5.76:4.191;
 const sign=f.box(0,0,0,w,.74,.168,paint,{...trim,text:line,ink:p.ivory[1]});
 const edge=f.trimOn(sign);
 for(const a of sides){
  edge.box(0,a*.375,0,w+.047,.028,.214,p.brass);
  edge.box(a*(w*.5+.013),0,0,.039,.791,.211,p.brass);
 }
 edge.box(0,.446,.016,w-.043,.08,.224,cove);
 return edge;
}

function platformClock(f:Frame,line:string,invert=false){
 const paint=invert?p.petrol:signal;
 const edge=panel(f,line,paint,true);
 for(const s of sides){
  edge.pole(2.412*s,1.658,0,.067,2.533,p.iron);
  edge.pole(2.412*s,2.84,0,.142,.352,p.brass);
 }
 const brace=f.box(0,2.891,0,9.864,.245,.244,p.steel);
 const d=f.trimOn(brace);
 for(const a of sides){
  d.box(4.576*a,4.92,0,.16,4.11,.16,p.iron);
  d.box(4.576*a,3.359,0,1.49,.129,.229,p.bronzeDark,{rz:Q*.5*a});
 }
 clock(f.at(0,1.489,0),1.868);
 const back=f.at(0,0,-.139,2);
 back.sign(0,0,0,5.742,.723,'↑    SALIDA · PLAZA',p.petrol);
 clock(back.at(0,1.489,.067),1.868);
}

function seating(f:Frame){
 const bench=f.box(0,.451,0,3.392,.103,.58,p.maple,{shape:'subwayBench'});
 const under=f.trimOn(bench,'medium');
 for(const a of sides){
  under.box(a*1.283,.259,0,.181,.482,.552,p.iron,{shape:'castEnd'});
  under.box(a*1.283,.078,-.044,.239,.116,.714,p.steel);
  under.box(a*1.283,.71,-.322,.074,.899,.089,p.iron,{rx:-.177});
  under.box(a*1.285,.626,.168,.088,.374,.087,p.iron);
  under.box(a*1.285,.792,-.023,.074,.089,.51,p.bronze);
  under.pole(a*1.285,.82,.238,.091,.103,p.brass);
 }
 for(let i=0;i<5;i++)under.box(0,.5,-.206+i*.106,3.37,.021,.015,p.walnut);
 const back=f.box(0,.917,-.344,3.304,.383,.089,p.oak,{rx:-.155,shape:'subwayBench'});
 const grain=f.trimOn(back,'near');
 for(const a of sides){
  grain.box(0,.92+a*.073,-.293-a*.011,3.305,.014,.017,p.walnut);
  for(const z of sides)grain.orb(1.283*a,.924+z*.128,-.284-z*.02,.031,.042,.022,p.brass);
 }
}

function ticketWindow(f:Frame,index:number){
 const base=f.box(0,.48,0,4.32,.96,2.01,ocean,{map:'azulejo'});
 const ledge=f.trimOn(base);
 ledge.box(0,1.024,0,4.517,.161,2.616,p.timber,{shape:'moulding'});
 ledge.box(0,.34,1.018,4.312,.073,.066,p.brass);
 ledge.box(0,.18,1.038,4.364,.217,.078,p.iron);
 const canopy=f.box(0,3.063,0,4.521,.45,2.3,p.timber,{shape:'moulding'});
 const t=f.trimOn(canopy);
 t.box(0,3.301,0,4.672,.122,2.425,p.bronze);
 t.box(0,3.408,0,4.79,.138,2.541,p.walnut);
 t.box(0,2.811,-.3,3.844,.062,.371,cove);
 t.box(0,2.795,1.073,4.372,.058,.099,p.brass);
 for(const s of sides){
  const node=f.at(s*2.087,0,0);
  node.box(0,1.939,0,.102,1.852,1.894,p.sea);
  for(const d of sides){
   const post=node.pole(0,1.967,d*.949,.151,1.851,p.timber);
   const detail=node.trimOn(post);
   detail.pole(0,2.801,d*.949,.247,.097,p.bronze);
   detail.pole(0,1.164,d*.949,.227,.157,p.brass);
  }
  const wicket=f.box(1.031*s,1.937,.947,1.961,1.763,.071,p.mirror);
  const c=f.trimOn(wicket);
  for(let i=0;i<8;i++){
   const x=(i+.5)*.24;
   c.pole(x*s,2.194,.993,.026,1.171,p.brass);
  }
  c.box(1.031*s,1.581,.989,1.967,.066,.132,p.timber);
  c.pole(1.031*s,1.871,1.055,.248,.096,p.bronzeDark,{rx:Q});
  c.pole(1.031*s,1.871,1.118,.16,.062,p.nickel,{rx:Q});
  c.box(1.031*s,1.122,1.078,.694,.034,.41,p.brass);
  c.box(1.031*s,1.143,1.155,.592,.009,.256,p.iron);
 }
 f.pole(0,1.974,.94,.171,1.766,p.iron);
 const sign=f.sign(0,3.094,1.204,3.31,.405,'BILLETES    0'+index,p.pine);
 f.trimOn(sign).box(0,3.315,1.217,3.487,.043,.194,cove);
}

function furniture(f:Frame){
 const deck=f.at(0,concourse,0);
 for(const s of sides){
  ticketWindow(deck.at(s*40,0,-89.42),s<0?1:2);
  ticketWindow(deck.at(s*29,0,-89.42),s<0?3:4);
  clock(deck.at(s*34.54,2.88,-73.956,2),1.623);
  for(const x of [6,21,30,39,49,67])seating(deck.at(s*x,0,-74.659,2));
  for(const x of [18,63])panel(deck.at(s*x,2.385,-84.821),x===18?'PLAZA  ·  CENTRO':'PASEO  ·  MUELLES',ocean,true);
  for(const x of [7,53])panel(deck.at(s*x,2.561,-74.163,2),'LÍNEA  01',river);
 }
 const low=f.at(0,service,0);
 platformClock(low.at(0,3.552,-112.247),'1    CENTRAL   →',true);
 platformClock(low.at(40,3.552,-135.92),'2    ←   CENTRAL');
 platformClock(low.at(-40,3.552,-135.92),'2    ←   CENTRAL');
 for(const s of sides){
  panel(low.at(s*23.411,3.067,-96.127,2),'↑   SALIDA',p.petrol);
  for(const x of [6,22,44,58]){
   seating(low.at(x*s,0,-111.479,2));
   seating(low.at(x*s,0,-130.763));
   seating(low.at(x*s,0,-148.845));
  }
 }
}

export function trainSet(f:Frame,x:number,z:number,s:number,level:number){
  const train=f.at(x,level,z,s);
  const first=f.city.parts.length;
  for(let i=0;i<3;i++){
   coach(train.at(-i*17.82,0,0),i===0,i===2);
   if(i<2){
    const gangway=train.at(-i*17.82-8.91,0,0);
    gangway.box(0,.501,0,.827,.171,1.517,p.steel);
    for(const d of sides)gangway.box(0,1.762,d*.644,.662,2.412,.119,p.rubber);
    gangway.box(0,2.89,0,.724,.139,1.275,p.steel);
   }
  }
  for(let n=first;n<f.city.parts.length;n++)tagCoach(f.city.parts[n],s/2);
}
export function undergroundStation(f:Frame){
 shell(f);hall(f);shed(f);furniture(f);
 for(const z of [-120.88,-140.41])permanentWay(f.at(0,service,z));
 for(const [x,z,s] of [[-12,-120.88,0],[32,-140.41,2]]){
  trainSet(f,x,z,s,service);
 }
 for(const x of [-48,0,48])lowerStair(f.at(x,concourse,-96));
 for(const [a,b] of [[-75.5,-51.49],[-44.51,-3.49],[3.49,44.51],[51.49,75.5]]){
  const k=Math.round((b-a)/4.3);
  for(let i=0;i<k;i++)rail(f.at(a+(b-a)*(i+.5)/k,concourse,-95.936),(b-a)/k);
 }
 for(const s of sides){
  entrance(f,s,false);entrance(f,s,true);
 }
 // Append after the station shell to preserve the established damage IDs.
 for(const [index,line] of lines.entries())trainDoors(f,index,line.origin,line.z,service);
 f.at(0,concourse,-80,0).visit('intercambiador','Estación Central','Subsuelo','Dos galerías bajo la plaza. Busca los azulejos verdes para volver a la calle.',undefined,0,0).y=concourse;
}
export function trainDoors(f:Frame,index:number,origin:number,z:number,level:number){
 for(const k of [-1,0,1]){
  const centre=origin+k*17.82;
  for(const off of sides)for(const side of sides)for(const sign of sides){
   const door=f.at(centre+off*5.35,level,z+side*1.548,side>0?0:2);
   const x=sign*1.263;
   const panel=door.box(x,1.707,0,.828,2.25,.029,p.sea);
   const g=door.trimOn(panel);
   g.box(x,1.108,0,.827,1.05,.069,ivory,enamel);
   g.box(x,2.734,0,.827,.196,.069,ivory,enamel);
   for(const d of sides){
    g.box(x+d*.364,2.132,0,.098,1.014,.069,carriageGreen,enamel);
    g.box(x+d*.313,2.132,0,.033,1.007,.056,p.rubber);
    g.box(x,2.132+d*.49,0,.628,.034,.057,p.rubber);
   }
   g.box(x,1.045,.042,.82,.053,.021,orange);
   g.box(x,.923,.042,.827,.101,.023,plum);
   g.box(x-sign*.404,1.707,0,.018,2.243,.094,p.rubber);
   g.pole(x-sign*.236,1.313,.068,.029,.264,p.nickel);
   tagCoach(panel,index,-side*sign*.85);
  }
 }
}
