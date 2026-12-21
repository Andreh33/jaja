import type { Frame, Paint } from './kit';
import { Q, p, sides } from './kit';
import { alto as c, guard, ledge, line, pier, seedOf, climb, span, tau } from './alto-kit';

type Route = readonly [number,number,number,number,number][];
/** Centres, metres above mean pavement and landing widths. A clear path
 * connects the old kilns to the missing bay of the market balustrade.
 * The short return through the first four drying beds works at low speed. */
export const kilnCourse:Route=[
  [140.213,-46.941,.569,2.861,3.078], [144.22,-47.163,1.117,2.701,2.853],
  [148.293,-47.298,1.721,2.609,2.725], [152.753,-47.191,2.113,3.217,3.748],
  [157.107,-46.963,2.643,2.701,3.133], [161.262,-46.644,3.127,2.629,3.239],
  [165.242,-46.821,3.541,2.718,3.28], [169.674,-47.163,4.054,3.228,3.763],
  [174.062,-47.431,4.669,2.667,3.12], [178.211,-46.977,5.174,2.687,2.994],
  [182.326,-46.842,5.639,2.603,3.181], [186.358,-46.942,6.125,2.903,3.498],
  [191.371,-46.948,6.3,2.641,3.1],
];

function kiln(f:Frame,width:number,height:number,depth:number,variation:number) {
  const rim=height-.177;
  const outer=f.pole(0,rim*.5,0,width*.96,rim,c.brick,{map:'ladrillo'});
  const t=f.trimOn(outer,'medium');
  t.pole(0,.122,0,width,.244,c.biscuit,{map:'granito'});
  if(height>1.3){
    for(let i=1;i<height/.86;i++){
      const y=i*.789;
      t.pole(0,y,0,width*.998,.121,i%3?c.deep:c.slate,{shape:'cylinder'});
      if(i%3===0)t.pole(0,y+.082,0,width*1.011,.036,c.copper,{detail:'near'});
    }
    const opening=Math.min(1.121,height*.618);
    for(const s of sides){
      const mouth=t.at(0,0,s*width*.478,s===1?0:2);
      mouth.box(0,opening*.5,.003,width*.519,opening,.052,p.soot,{map:'corcho'});
      mouth.box(0,opening*.73,.054,width*.547,opening*.641,.089,c.biscuit,{shape:'vaultRib'});
      mouth.box(0,opening*.472,.058,width*.48,opening*.738,.091,c.deep,{shape:'pickets'});
      mouth.box(0,.16,.066,width*.562,.158,.172,c.biscuit,{shape:'coping'});
    }
  }
  const cap=f.box(0,height-.088,0,width,.176,depth,variation===1?c.chalk:p.dust,{shape:'disc',map:'losa'});
  const cover=f.trimOn(cap,'medium');
  cover.pole(0,height+.006,0,width*.883,.015,variation?c.slate:c.biscuit,{shape:'disc'});
  cover.pole(0,height+.016,0,width*.752,.011,p.dust);
  cover.box(0,height+.036,0,width*.286,width*.286,.018,c.turquoise,{shape:'rosette',rx:-Q});
}

function brokenGate(f:Frame,h:number,w:number,d:number,tone:Paint){
  const high=h-.279;
  const clear=high-Math.min(1.164,h*.31);
  for(const s of sides){
    pier(f.at(0,0,s*(d-.517)*.5),w,.517,clear,tone);
    f.box(0,(high+clear)*.5,s*(d-.517)*.5,w,high-clear,.517,tone);
  }
  span(f.at(0,clear,0,1),d-1.024,high-clear,w,tone);
  const slab=ledge(f,0,h,0,w,.994*d,c.biscuit,.295);
  const t=f.trimOn(slab,'medium');
  for(const s of sides){
    t.box(0,h-.178,s*d*.489,w,.19,.228,c.chalk,{shape:'castLedge'});
    t.box(0,h+.016,s*d*.342,w*.821,.023,.163,c.turquoise,{map:'azulejo'});
  }
}

/** Enamel markers along a route, rather than a quest or a compulsory arrow. */
export function chevron(f:Frame,width=.4){
  const base=f.box(0,.013,0,width,.024,width,c.bluestone,{shape:'disc',solid:false});
  const t=f.trimOn(base,'medium');
  for(const s of sides)t.box(-.017,.028,width*.087*s,width*.381,.012,width*.086,p.ivory,{ry:s*.724});
}

/** Open steel frames and restrained ceramic relief give each successive
 * landing its own silhouette from the street below. */
function trestle(f:Frame,h:number,w:number,d:number,index:number){
  const leg=h-.201;
  const seed=seedOf(index+55757);
  for(const s of sides){
    const deck=f.at(0,0,s*(d*.5-.249),s===1?0:2);
    const bearing=deck.box(0,leg-.099,0,w,.198,.232,c.deep);
    const truss=deck.trimOn(bearing,'medium');
    for(const sign of sides){
      const x=sign*(w*.5-.328);
      const post=deck.pole(x,leg*.5,0,.167,leg,c.copper,{map:'acero'});
      const t=deck.trimOn(post,'medium');
      t.pole(x,.255,0,.379,.51,c.slate);
      t.pole(x,leg-.221,0,.298,.128,p.bronzeDark);
      line(truss,x,.289,-x,leg-.231,sign*.028,.054,index%2?c.slate:c.deep);
      truss.box(x,leg-.147,0,.291,.204,.331,p.lead,{shape:'gusset'});
    }
    truss.box(.121,leg*.67,.061,.071,.271,.063,c.rust,{rz:-.258,detail:'near'});
  }
  const slices=4;
  for(let i=0;i<slices;i++){
    const z=((i+.5)/slices-.5)*d;
    const shelf=f.box(0,h-.111,z,w+.041,.222,d/slices-.015,seed()>.38?p.timber:c.tobacco,{map:'roble'});
    const trim=f.trimOn(shelf,'near');
    for(const sign of sides){
      trim.pole(sign*(w*.5-.268),h-.004,z,.055,.033,c.slate);
      trim.box(sign*(w*.5-.192),h-.003,z,.078,.024,d/slices-.059,c.amber);
    }
  }
}

function fireTower(f:Frame) {
  const stem=f.pole(0,5.4,0,4.52,10.8,c.brick,{map:'ladrillo'});
  const t=f.trimOn(stem,'medium');
  for(let i=0;i<8;i++){
    const y=.5+1.374*i;
    t.pole(0,y,0,4.664,.153,i?c.deep:p.curb);
    if(i===2)t.pole(0,y+.184,0,4.65,.115,p.ochre);
    for(let j=0;j<4;j++){
      const a=Q*j;
      const x=2.251*Math.sin(a),z=2.251*Math.cos(a);
      t.box(x,y-.497,z,.654,.801,.076,c.slate,{ry:a,shape:'shutterDoor'});
    }
  }
  const flue=f.pole(0,13.441,0,2.918,5.478,p.brickDark,{map:'ladrillo'});
  const ridge=f.trimOn(flue,'medium');
  ridge.pole(0,10.944,0,4.87,.678,c.chalk,{shape:'scallop'});
  ridge.pole(0,15.913,0,3.281,.61,c.chalk,{shape:'outerRing'});
  for(const i of [1,2,3])ridge.pole(0,11.341+i*.996,0,3.019,.131,c.deep);
  f.pole(0,16.217,0,3.334,.181,c.slate);
  const lookout=f.box(0,10.56,0,6.127,.28,6.127,c.biscuit,{shape:'disc'});
  const rail=f.trimOn(lookout,'medium');
  for(let j=0;j<18;j++){
    const a=j*tau/18;
    const x=2.967*Math.sin(a),z=2.967*Math.cos(a);
    rail.pole(x,11.198,z,.049,.972,c.deep);
    if(j===0)continue;
    rail.box(x,11.669,z,1.028,.051,.056,c.copper,{ry:a});
  }
  climb(f.at(0,0,3.076),10.705,.101);
}

export function furnaces(city:Frame){
  const series=kilnCourse.slice(0,-1);
  series.forEach(([x,z,h,w,d],i)=>{
    const f=city.at(x,0,z);
    if(i<3||i===5||i===8)kiln(f,w,h,d,i%3);
    else if(i===7||i===9||i===11)brokenGate(f,h,w,d,i%2?c.brick:p.limestone);
    else trestle(f,h,w,d,i);
    chevron(f.at(w*.284,h+.039,0),.454);
    if(i===7||i===11)climb(f.at(0,0,-.5*d,2),h,.126);
  });
  const stove=city.at(154.274,0,-55.247);
  fireTower(stove);
  const floor=city.at(163.25,0,-47.04);
  const plaque=floor.at(-11.428,0,4.44);
  const host=plaque.box(0,1.099,0,2.997,1.898,.447,c.brick,{map:'ladrillo'});
  const t=plaque.trimOn(host,'medium');
  t.box(0,2.051,0,3.209,.151,.562,c.chalk,{shape:'castLedge'});
  plaque.sign(0,1.458,.222,2.723,.489,'LAS CALDERAS',c.teal,p.ivory).serif=true;
  const back=plaque.at(0,0,-.223,2);
  back.sign(0,1.411,.012,2.724,.46,'ALTOS DE LEVANTE',p.ivory,c.teal).serif=true;
  for(const s of sides)t.box(0,.672,.221*s,2.759,.339,.108,p.ivory,{shape:'brickInlay',ry:s===1?0:Math.PI});
  const long=city.at(171,0,-56.611);
  for(const s of sides){
    pier(long.at(8.151*s,0,0),.97,.872,5.119,c.brick);
    const at=long.at(8.151*s,0,0);
    const flank=at.at(1.134*s,4.961,1.025,1);
    guard(flank,1.309,c.deep,true);
    for(const dir of sides){
      const slope=at.at(dir*.947,0,0,3);
      const beam=slope.box(3.489,4.041,0,6.434,.213,.213,p.timber,{rz:-.205});
      const trim=slope.trimOn(beam,'medium');
      for(let j=0;j<4;j++)trim.box(1.025+j*1.744,4.493-j*.362,0,.209,.536,.219,c.deep);
    }
    for(let i=0;i<4;i++){
      const h=4.935-i*.363;
      const y=h-.103;
      const f=at.at(0,y,1.028+i*1.744);
      const ledge=f.box(0,0,0,2.551,.231,1.349,p.oak);
      const frame=f.trimOn(ledge,'medium');
      frame.box(0,-.211,0,2.236,.238,1.259,p.timber,{shape:'coping'});
      if(i>2)at.box(0,h*.5,1.028+i*1.744,.345,h,.355,c.deep);
    }
  }
  const line=long.pole(0,4.944,0,.826,16.377,c.copper,{rz:Q});
  const band=long.trimOn(line,'medium');
  for(let i=-4;i<=4;i++)band.pole(i*1.717,4.944,0,.937,.106,i%3?p.lead:c.deep,{rz:Q});
}
