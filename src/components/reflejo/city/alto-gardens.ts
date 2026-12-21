import type { Frame, Paint } from './kit';
import { Q, p, sides } from './kit';
import { alto as c, guard, line, seedOf, tau } from './alto-kit';

const sepia:Paint=['stone','#b39c7c'];
const brick:Paint=['stone','#965f48'];
const light:Paint=['stone','#b3ac9d'];

/** Conditioned, walkable surfaces. The avenue is above this 3 cm historical
 * layer. All paving uses the same world atlas scale as the rest of the city. */
export function courts(city:Frame) {
  const block=(x1:number,z1:number,x2:number,z2:number,dye:Paint,coarse=false)=>{
    const nx=Math.ceil((x2-x1)/17.621),nz=Math.ceil((z2-z1)/17.621);
    const w=(x2-x1)/nx,d=(z2-z1)/nz;
    for(let i=0;i<nx;i++)for(let j=0;j<nz;j++){
      const x=x1+(i+.5)*w,z=z1+(j+.5)*d;
      const stone=city.pave(x,z,w,d,dye,.036);
      stone.map=coarse?'adoquin':'plaza';
    }
  };
  block(136,-152,222,-135,sepia,true);
  block(136,-135,217,-113,p.dust);
  block(136,-113,217,-88.5,c.biscuit,true);
  block(136,-88.5,217,-61.562,p.salt);
  block(136,-61.562,188.4,-39.442,p.paving,true);
  block(188.4,-61.562,217,-20.3,light);
  block(136,-39.442,188.4,-20.3,p.stone);
  block(136,-20.3,217,30,p.dust,true);
  block(217,-135,222,30,p.salt);
  for(let i=0;i<8;i++){
    const x=141+i*10;
    const channel=city.pave(x,-107.749,10,.536,brick,.047);
    channel.map='ladrillo';
    const seam=city.trimOn(channel,'medium');
    seam.pave(x,-107.688,10,.047,c.biscuit,.051);
    seam.pave(x,-107.837,10,.06,c.biscuit,.051);
    seam.pave(x,-107.762,10,.044,c.slate,.056);
    if(i%2===0){
      const grill=seam.pave(x+1.929,-107.739,.618,.381,c.deep,.063);
      grill.shape='gully';
    }
  }
  for(const z of [-133.943,-90.742,-61.659,-38.708,-19.266,26.715]) {
    const row=city.pave(176.5,z,81,.229,c.slate,.051);
    row.map='granito';
    const edge=city.trimOn(row,'medium');
    for(const s of sides)edge.pave(176.5,z+s*.179,81,.085,p.cornice,.055);
  }
  for(const x of [138.321,216.618,221.452]) {
    for(const [a,b] of [[-152,-81.011],[-71.089,30]]){
      const d=b-a;
      const path=city.pave(x,(a+b)*.5,.268,d,c.slate,.046);
      path.map='granito';
      const edge=city.trimOn(path,'medium');
      for(const s of sides)edge.pave(x+s*.191,(a+b)*.5,.066,d,p.cornice,.057);
      if(x===221.452)edge.pave(x,(a+b)*.5,.139,d,c.rust,.069).map='ladrillo';
    }
  }
  const route=city.pave(162.678,-46.984,52.394,6.14,brick,.056);
  route.map='ladrillo';
  const lines=city.trimOn(route,'medium');
  for(const s of sides){
    lines.pave(162.678,-46.984+s*2.83,52.394,.25,light,.06).map='granito';
    lines.pave(162.678,-46.984+s*2.581,52.394,.039,c.cobalt,.062);
    for(let i=0;i<12;i++){
      lines.pave(140.291+4.124*i,-46.984+s*2.739,.334,.331,c.turquoise,.067,Q*.5);
    }
  }
  // Old glazed river compass, worn at the two gates.
  const gate=city.at(202,0,-76);
  for(const [r,y,tint] of [[21.4,.039,p.dust],[20.7,.043,c.teal],[20.39,.049,c.chalk],
    [16.87,.053,brick],[16.381,.058,c.biscuit]] as const) {
    const paver=gate.pole(0,y-.014,0,r,.028,tint,{fixed:true,shape:'disc',solid:false});
    paver.map=r===20.7?'azulejo':'plaza';
  }
  const compass=gate.pave(0,0,9.004,9.004,c.cobalt,.059,Q*.5);
  const t=gate.trimOn(compass,'medium');
  for(let i=0;i<24;i++){
    const a=i*tau/24;
    const u=Math.sin(a),v=Math.cos(a);
    t.pave(9.43*u,9.43*v,.125,1.064,c.cobalt,.055,a);
    t.pave(9.388*u,9.388*v,.354,.354,brick,.059,a+Q*.5);
    t.pave(9.388*u,9.388*v,.217,.217,p.ivory,.061,a+Q*.5);
  }
}

export function lamppost(f:Frame) {
  const pole=f.pole(0,2.073,0,.119,4.146,c.deep);
  const t=f.trimOn(pole,'medium');
  t.pole(0,.348,0,.364,.623,p.iron,{shape:'footing',detail:'near'});
  t.pole(0,3.719,0,.169,.174,c.brick);
  t.pole(0,4.09,0,.227,.162,p.brass);
  t.pole(0,4.203,0,.437,.131,p.steel,{shape:'cone'});
  t.pole(0,4.471,0,.332,.477,p.light);
  t.pole(0,4.787,0,.513,.253,c.deep,{shape:'cone'});
  t.pole(0,4.981,0,.051,.172,p.brass);
  for(const s of sides)t.pole(s*.159,4.51,0,.026,.64,c.deep);
}

function pine(f:Frame,h:number,width:number,aspect:'orange'|'cypress'|'palm'='orange',seed=0) {
  const crown=h*.56;
  const trunk=aspect==='palm'?h*.776:h*.538;
  const tree=f.pole(0,trunk*.5,0,.3,trunk,p.timber,{map:'corteza'});
  const t=f.trimOn(tree,'medium');
  t.pole(0,.094,0,.85,.132,p.walnut,{map:'corcho'});
  t.pole(0,.122,0,.549,.122,p.iron,{shape:'castCover',detail:'near'});
  if(aspect==='orange'){
    for(const s of sides){
      t.pole(.363*s,trunk*.843,.017,.106,trunk*.622,p.walnut,{rz:-s*.715});
    }
  }
  const top=f.orb(0,trunk+.19*crown,0,width,crown,width*(.932+.09*Math.sin(seed)),aspect==='orange'?p.leaf:p.pine,{foliage:aspect});
  if(seed)top.ry=Math.sin(seed*1.681)*Math.PI;
}

export function parterre(f:Frame,w:number,d:number,h:number,style:'orange'|'cypress'|'palm',seed:number) {
  const rim=f.box(0,.19,0,w,.381,d,p.cornice,{map:'losa',shape:'saltSlab'});
  const t=f.trimOn(rim,'medium');
  t.box(0,.372,0,w-.211,.068,d-.23,p.walnut,{shape:'saltSlab',map:'corcho'});
  const shape=style==='palm'?5.331:style==='orange'?4.756:2.331;
  pine(f.at(0,.289,0),h,shape,style,seed);
  for(const s of sides){
    t.orb(s*w*.248,.644,.195,w*.493,.846,d*.731,seed%2?p.weed:p.leaf,{foliage:'bush',detail:'near'});
  }
}

export function settle(f:Frame,width:number){
  const host=f.box(0,.497,0,width,.124,.661,p.oak,{map:'roble'});
  const t=f.trimOn(host,'medium');
  for(const s of sides) {
    t.box(0,.561,.151*s,width-.086,.013,.024,p.walnut);
    t.box(.374*width*s,.284,0,.232,.431,.563,c.slate);
    t.pole(.408*width*s,.657,-.302,.063,.862,c.deep,{rx:-.138});
    t.box(.408*width*s,.726,-.056,.059,.059,.412,c.deep);
  }
  t.box(0,.882,-.368,width-.107,.213,.057,c.tobacco,{rx:-.137});
  t.box(0,1.026,-.397,width-.084,.063,.066,p.oak,{rx:-.137});
}

export function basin(f:Frame,size:number){
  const border=f.pole(0,.352,0,size,.567,c.biscuit,{map:'losa',shape:'disc'});
  const trim=f.trimOn(border,'medium');
  trim.pole(0,.609,0,size+.168,.168,c.chalk,{shape:'disc'});
  trim.pole(0,.707,0,size-.581,.056,c.teal,{shape:'disc',map:'azulejo'});
  trim.pole(0,.754,0,size-.64,.017,p.mirror,{shape:'disc'});
  f.pole(0,1.306,0,.714,1.38,c.chalk,{shape:'turning'});
  f.pole(0,1.874,0,size*.396,.424,c.copper,{shape:'basin',map:'bronce'});
  f.pole(0,2.371,0,.239,.657,c.deep,{shape:'flutedStone'});
  f.orb(0,2.737,0,.244,.299,.244,p.brass);
  for(let j=0;j<20;j++){
    const a=j*tau/20;
    trim.box((size*.5+.011)*Math.sin(a),.418,(size*.5+.011)*Math.cos(a),
      size*.14,.271,.068,p.ivory,{shape:'brickInlay',ry:a});
  }
}

/** A second, quieter route circles the old irrigation ponds. The low
 * ledges are suitable for assisted vaults, with open ground between. */
function orchard(f:Frame) {
  const next=seedOf(21638);
  for(const s of sides){
    for(let i=0;i<6;i++) {
      const x=(i-2.5)*5.243;
      const at=f.at(x,0,8.334*s);
      parterre(at,3.719,2.788,6.263+next()*1.97,'orange',i+s+2);
      if(i%2!==0)settle(at.at(0,0,-1.98*s,s===1?2:0),2.441);
    }
    const length=21.863;
    const pond=f.at(s*8.01,0,0);
    const tray=pond.box(0,.363,0,10.718,.674,6.038,c.chalk,{shape:'saltSlab'});
    const t=pond.trimOn(tray,'medium');
    t.box(0,.702,0,10.357,.063,5.673,c.teal,{map:'azulejo'});
    t.box(0,.738,0,10.327,.047,5.583,p.mirror);
    for(const n of sides){
      const curb=pond.box(0,.802,2.934*n,10.736,.288,.417,c.biscuit,{shape:'coping'});
      const lip=pond.trimOn(curb,'medium');
      lip.box(0,.842,3.113*n,10.701,.154,.077,c.cobalt,{shape:'brickInlay'});
      pond.box(5.143*n,.802,0,.427,.277,5.621,c.biscuit,{shape:'saltSlab'});
    }
    for(let i=0;i<5;i++){
      const x=(i-2)*1.941;
      const h=1.317+Math.sin(i*.68)*.428;
      const stone=pond.pole(x,h*.5,(i%2?.409:-.443)*s,.978,h,c.slate,{map:'granito'});
      const t=pond.trimOn(stone,'medium');
      t.pole(x,h-.026,(i%2?.409:-.443)*s,1.083,.116,c.chalk,{shape:'disc'});
      t.box(x,h+.057,(i%2?.409:-.443)*s,.579,.579,.021,c.turquoise,{shape:'rosette',rx:-Q});
    }
    const end=f.at(s*17.761,0,0,1);
    guard(end.at(-2.914,0,0),3.833,c.deep);
    guard(end.at(2.914,0,0),3.833,c.deep);
    lamppost(end.at(-6.411,0,0));
    lamppost(end.at(6.411,0,0));
    for(const n of sides)parterre(f.at(s*(length*.5+3.822),0,n*3.481),1.822,1.811,8.23,'cypress',9);
  }
  basin(f.at(0,0,0),3.418);
}

function portico(f:Frame,length:number,width:number,seed:number){
  const count=Math.floor(length/4.615);
  const a=length*.5,b=width*.5;
  for(let i=0;i<=count;i++){
    const x=-a+i*length/count;
    for(const s of sides){
      const host=f.pole(x,1.711,b*s,.216,3.423,p.timber,{map:'roble'});
      const t=f.trimOn(host,'medium');
      t.pole(x,.292,b*s,.332,.584,p.curb);
      t.pole(x,3.249,b*s,.372,.191,p.oak);
      line(t,x,2.416,x+(i<count?.637:-.637),3.256,b*s,.142,c.tobacco);
      if((i+seed)%2===0)t.orb(x,2.471,b*s,.684,2.641,.602,p.leaf,{foliage:'vine'});
    }
    f.box(x,3.414,0,.206,.181,width+.611,p.oak);
    if(i===count)continue;
    const d=length/count;
    const center=x+d*.5;
    for(const s of sides)f.box(center,3.365,s*b,d,.203,.216,p.timber);
    for(let j=0;j<4;j++){
      const tx=x+(j+.5)*d*.25;
      const trellis=f.box(tx,3.577,0,.376,.151,width+.443,p.timber);
      const t=f.trimOn(trellis,'medium');
      t.box(tx,3.643,0,.327,.072,width+.561,p.oak);
      if((i+j+seed)%3===0)t.orb(tx,3.683,.885*Math.cos(i),d*.633,.651,width*.84,p.weed,{foliage:'vine'});
    }
    if(i%2===0)settle(f.at(center,0,b*.753,2),2.598);
  }
}

export function gardens(city:Frame) {
  const next=seedOf(6934);
  orchard(city.at(160.718,0,-21.919));
  for(let i=0;i<9;i++){
    const z=-141+i*19.887;
    const f=city.at(219.33,0,z,3);
    parterre(f,3.577,2.306,8.647+next()*1.721,'palm',5+i);
    lamppost(f.at(4.197,0,.248));
    if(i%2===0)settle(f.at(-4.616,0,-.139),2.687);
  }
  for(const [x,z,count] of [[144.667,-97,5],[141.441,-139.814,11],[142.482,-35.994,6],[188.677,-14.38,4]]){
    for(let i=0;i<count;i++){
      const at=city.at(x+i*7.293,0,z+next()*.401);
      parterre(at,3.947,2.413,6.741+next()*1.738,i%3===0?'cypress':'orange',i);
      if(i%2===0)lamppost(at.at(2.551,0,.203));
    }
  }
  for(const [x,z] of [[188.932,-83.171],[189.26,-69.711],[208.591,-85.338],[213.137,-67.861],
    [186.164,-94.331],[149.432,-57.744],[204.866,-14.531],[177.817,-40.882],
    [186.87,-21.006],[211.363,-140.71],[146.118,-53.886]]){
    lamppost(city.at(x,0,z));
  }
  for(const [x,z,t] of [[172.084,-110.33,0],[183.243,-109.991,0],[195.823,-109.211,0],
    [211.97,-109.31,0],[189.981,-90.39,1],[142.161,-53.166,1],[164.136,-41.474,0]]){
    const at=city.at(x,0,z,t);
    parterre(at,2.59,1.974,5.183+next(), 'orange',t);
    settle(at.at(2.777,0,0),2.221);
  }
  for(const x of [142.318,164.931,189.219]){
    portico(city.at(x+7.61,0,-145.626),15.237,3.699,Math.round(x));
  }
  portico(city.at(196.871,0,-9.41),23.261,3.49,771);
  portico(city.at(181.67,0,-22.161,1),12.866,3.411,21);
  const entrance=city.at(187.992,0,-76);
  for(const s of sides){
    parterre(entrance.at(2.623,0,s*4.518),2.526,2.449,7.982,'cypress',3);
    settle(entrance.at(5.717,0,s*5.243,s<0?0:2),2.394);
  }
  for(const s of sides){
    const row=city.at(149.334,0,-76+9.416*s);
    for(let i=0;i<4;i++){
      const x=(i-1.5)*5.856;
      const at=row.at(x,0,s*.188*Math.cos(i),s>0?2:0);
      parterre(at,3.951,2.638,6.212+next()*1.923,i===3?'cypress':'orange',i+3);
      if(i%2===0)lamppost(at.at(2.84,0,.33));
      if(i===2)settle(at.at(0,0,1.932),2.511);
    }
    const walk=row.pave(0,0,23.901,4.809,p.paving,.061);walk.map='adoquin';
    row.trimOn(walk,'medium').pave(0,s*2.293,23.861,.189,p.ivory,.073).map='losa';
  }
  const courtyard=city.at(205.999,0,-92.476);
  basin(courtyard,5.771);
  for(const s of sides){
    settle(courtyard.at(4.883*s,0,0,s===1?3:1),3.134);
    parterre(courtyard.at(s*5.104,0,4.987),2.916,2.146,5.738,'orange',1);
  }
}
