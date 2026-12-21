import type { Frame } from './kit';
import { Q, p, sides } from './kit';
import { alto as c, guard, climb, ledge, line, rotate, seedOf, span, tau } from './alto-kit';
import { lamppost, parterre, settle } from './alto-gardens';

const half=8, arc=.161, tier=.346;
const radius=20.574, pitch=2*radius*Math.tan(arc*.5), deck=5.229;

function catwalk(f:Frame,index:number){
  const column=f.at(pitch*.5,0,0);
  if(index!==-1){
    const pier=column.pole(0,1.743,0,.446,3.486,p.clay,{map:'ladrillo'});
    const t=column.trimOn(pier,'medium');
    t.box(0,.281,0,.682,.562,.682,c.slate,{shape:'castLedge'});
    t.pole(0,3.294,0,.558,.308,c.chalk);
    t.box(0,3.472,0,.729,.19,.708,c.chalk,{shape:'castLedge'});
    if(index===-half){
      const column=f.at(-pitch*.5,0,0);
      column.pole(0,1.74,0,.446,3.48,p.clay,{map:'ladrillo'});
    }
    f.box(pitch*.5,4.165,0,.401,1.499,.552,c.brick);
  }
  if(index!==-1&&index!==0)span(f.at(0,3.541,0),pitch-.371,1.323,.543,c.brick);
  const paving=ledge(f,0,deck,0,pitch+.201,1.954,c.chalk,.397);
  const fascia=f.trimOn(paving,'medium');
  fascia.box(0,4.905,.893,pitch+.169,.178,.371,p.ivory,{shape:'castLedge'});
  fascia.box(0,5.121,.925,pitch+.207,.196,.146,c.copper,{shape:'brickInlay'});
  const rail=f.at(0,deck,.921);
  if(index===3||index===-4){
    for(const s of sides)guard(rail.at(s*1.164,0,0),1.079,c.deep,true);
  }else{
    guard(rail,pitch+.124,c.deep,true);
    fascia.box(.163,5.879,.926,1.514,.452,.096,c.copper,{shape:'twinScroll'});
  }
  if(index%2===0) {
    const lamp=column.pole(0,6.292,.918,.148,.326,c.deep);
    const head=column.trimOn(lamp,'medium');
    head.pole(0,6.452,.918,.179,.124,p.brass);
    head.pole(0,6.711,.918,.281,.421,p.light);
    head.pole(0,6.997,.918,.478,.217,c.deep,{shape:'cone'});
  }
}

/** Half-round seating is divided into independent stone voussoirs. The
 * unobstructed middle alley continues through to the gardens outside.
 * A staircase at each side provides a second running line. */
function audience(f:Frame){
  const random=seedOf(84290);
  span(f.at(0,3.497,radius-.168),2*pitch-.379,1.392,.502,c.brick);
  for(let i=-half;i<half;i++){
    const a=arc*(i+.5);
    const u=Math.sin(a),v=Math.cos(a);
    rotate(f,radius*u,0,radius*v,a,q=>catwalk(q,i));
    if(i===-1||i===0)continue;
    const edge=18.262;
    rotate(f,edge*u,0,edge*v,a,q=>{
      const skirting=q.box(0,1.326,0,2.911,2.544,.057,p.clay,{map:'ladrillo'});
      const fascia=q.trimOn(skirting,'medium');
      fascia.box(0,2.459,.038,2.906,.271,.194,c.chalk,{shape:'castLedge'});
      fascia.box(0,2.133,.033,2.729,.326,.098,c.chalk,{shape:'brickInlay'});
      fascia.box(0,1.148,.057,1.041,1.407,.071,c.deep,{shape:'shutterDoor'});
      for(const s of sides)fascia.box(1.37*s,1.158,.048,.161,2.453,.218,p.cornice);
    });
    const steps=i===-5||i===4;
    for(let n=0;n<8;n++){
      const r=9.151+n*1.217;
      const w=2*r*Math.tan(arc*.5);
      const h=tier*(n+1);
      const x=r*u,z=r*v;
      if(steps){
        rotate(f,x,0,z,a,q=>{
          for(const s of sides){
            const y=h+(s-1)*tier*.25;
            const step=q.box(0,y*.5,.306*s,w+(s===1?.146:.049),y,.617,c.chalk,
              {tread:tier*.5,ry:Math.PI,map:'losa'});
            const t=q.trimOn(step,'near');
            t.box(0,y-.018,.306*s+.24,w-.145,.039,.043,c.copper);
          }
        });
        continue;
      }
      const top=f.box(x,h*.5,z,w+.023,h-.009,1.193,n%2?c.ochre:c.biscuit,{ry:a,map:'losa'});
      const t=f.trimOn(top,'medium');
      const d=(r-.187);
      t.box(u*d,h+.063,v*d,w-.067,.179,.809,random()>.39?c.chalk:p.salt,
        {shape:'saltSlab',ry:a,map:'granito'});
      t.box(u*(d-.393),h-.132,v*(d-.393),w-.203,.137,.051,c.brick,{ry:a});
    }
  }
  for(const s of sides){
    const a=s*arc*3.49;
    const u=Math.sin(a),v=Math.cos(a);
    rotate(f,u*(radius+.982),0,v*(radius+.982),a,q=>climb(q,deck,.084));
    const x=Math.sin(a)*18.658,z=Math.cos(a)*18.658;
    f.pole(x,1.452,z,.266,2.904,c.copper);
    f.box(x,2.916,z,1.727,.211,1.188,c.copper,{ry:a});
  }
}

function pipes(f:Frame){
  const heights=[2.825,2.263,1.814,1.517,1.239];
  for(let j=0;j<heights.length;j++){
    const h=heights[j],x=.421*j;
    const pipe=f.pole(x,h*.5,0,.285,h,p.brass,{map:'bronce'});
    const t=f.trimOn(pipe,'near');
    t.pole(x,h-.087,0,.313,.126,c.deep);
    t.pole(x,h-.011,0,.339,.122,p.bronze);
    t.pole(x,h+.027,0,.282,.088,c.carbon);
    t.box(x,.512,.114,.136,.14,.088,c.carbon);
    t.box(x,.413,.124,.147,.068,.091,p.gold);
  }
  f.box(.836,.192,0,2.146,.398,.637,p.walnut);
  f.box(.836,.361,0,2.233,.107,.727,p.maple,{shape:'castLedge'});
}

function stage(f:Frame){
  const h=1.073;
  for(let j=0;j<7;j++){
    const d=6.131+(1-Math.abs(j-3)/3)*1.47;
    const x=(j-3)*2.192;
    const podium=f.box(x,h*.5,(d-6.131)*.5,2.192,h,d,c.brick,{map:'ladrillo'});
    const t=f.trimOn(podium,'medium');
    t.box(x,h-.091,(d-6.084)*.5,2.201,.196,d+.067,c.chalk,{shape:'castLedge'});
    t.box(x,h-.513,d-3.065,2.004,.393,.093,p.ivory,{shape:'brickInlay'});
    t.box(x,h+.018,(d-6.143)*.5,2.181,.041,d,p.oak,{map:'roble'});
    if(j>0&&j<6)continue;
    for(let k=0;k<6;k++){
      const y=h*(1-k/6);
      f.box(x,y*.5,d-2.871+.368*k,2.192,y,.372,p.limestone,{tread:h/6});
    }
  }
  for(const s of sides){
    const wall=f.box(7.352*s,1.717,-.76,.694,2.129,4.961,c.brick,{map:'ladrillo'});
    const t=f.trimOn(wall,'medium');
    t.box(7.352*s,2.735,-.762,.911,.239,5.21,c.chalk,{shape:'castLedge'});
    t.pole(7.352*s,2.829,1.322,.38,.631,c.copper,{shape:'turning'});
    t.orb(7.352*s,3.184,1.322,.351,.407,.351,p.light);
    pipes(f.at(s===1?3.119:-4.78,h,-1.265));
  }
  const cover=f.box(0,6.278,-.733,15.913,7.088,6.083,c.turquoise,
    {shape:'bandShell',solid:false,map:'azulejo'});
  const crown=f.trimOn(cover,'far');
  crown.box(0,6.243,2.253,15.879,7.013,.229,c.chalk,{shape:'vaultRib'});
  crown.box(0,6.245,2.434,15.479,6.851,.168,p.brass,{shape:'vaultRib'});
  for(let i=0;i<12;i++){
    const a=Math.PI*(i+.5)/12;
    const x=Math.cos(a),y=Math.sin(a);
    crown.box(x*7.791,2.754+y*6.897,2.531,.258,.141,.113,p.light,{rz:a-Q});
  }
  f.box(0,3.231,-2.962,5.687,4.467,.419,c.deep);
  f.box(0,3.588,-3.643,5.836,5.149,1.279,c.brick,{map:'ladrillo'});
  f.box(0,6.187,-3.639,6.081,.269,1.486,p.ivory,{shape:'castLedge'});
  f.box(0,6.317,-3.733,6.165,.113,1.628,c.copper);
  const rear=f.at(0,h,-4.308,2);
  for(let j=0;j<6;j++){
    const y=h*(1-j/6);
    rear.box(0,-h+y*.5,j*.363+.194,2.184,y,.373,p.limestone,{tread:h/6});
  }
  for(const s of sides){
    const wall=rear.box(2.043*s,-.317,.391,1.588,1.658,2.181,c.brick,{map:'ladrillo'});
    const trim=rear.trimOn(wall,'medium');
    trim.box(2.043*s,.423,.394,1.678,.186,2.269,p.cornice,{shape:'castLedge'});
    trim.box(2.043*s,.518,.354,1.346,.046,1.83,p.walnut);
    trim.orb(2.043*s,.646,.465,1.612,1.122,1.664,p.weed,{foliage:'bush'});
  }
  const door=rear.box(0,1.213,0,1.957,2.42,.253,p.timber,{shape:'shutterDoor'});
  const jamb=rear.trimOn(door,'medium');
  for(const s of sides){
    jamb.box(.978*s,1.206,.073,.141,2.411,.227,p.ivory);
    jamb.box(.091*s,1.077,.152,.048,.352,.063,p.brass);
    jamb.box(1.897*s,2.603,.095,1.437,2.243,.179,c.copper,{shape:'shutterDoor'});
    jamb.box(1.883*s,1.429,.163,1.537,.127,.237,c.biscuit,{shape:'castLedge'});
  }
  jamb.box(0,2.522,.078,2.343,.281,.391,p.cornice,{shape:'castLedge'});
  const curtain=f.box(0,3.671,-2.547,5.109,5.515,.232,c.wine,{shape:'shutterDoor',rz:Q});
  const valance=f.trimOn(curtain,'medium');
  valance.box(0,5.961,-2.081,6.034,.261,.162,p.brass,{shape:'castLedge'});
  const clef=f.at(0,h,-2.097);
  clef.pole(0,2.339,0,.127,3.367,p.gold,{rz:-.164});
  for(const s of sides)clef.box(s*.443,2.317+s*.81,.095,1.907,1.221,.139,p.gold,{shape:'twinScroll',rz:.57*s});
  const title=f.sign(0,6.297,.219,5.672,.796,'LA CONCHA',c.deep,p.ivory);
  title.serif=true;
  const rig=f.trimOn(title,'medium');
  for(const s of sides){
    rig.box(0,6.297+.404*s,.221,5.773,.061,.17,p.brass);
    rig.pole(s*2.35,7.549,.105,.055,1.798,p.ironBlue);
  }
  const keys=f.box(-.799,1.754,.885,2.023,.211,.824,p.walnut);
  const detail=f.trimOn(keys,'near');
  for(const s of sides){
    line(detail,-.801-.67*s,h,-.801+.67*s,1.683,.885,.076,c.deep);
    detail.pole(-.803-.673*s,h+.081,.885,.073,.683,c.deep,{rx:Q});
  }
  for(let i=0;i<38;i++){
    const x=-1.751+i*.052;
    detail.box(x,1.801,1.127,.049,.119,.431,p.ivory);
    if(i%7!==2&&i%7!==6)detail.box(x+.024,1.865,1.084,.034,.069,.271,p.soot);
  }
  const stand=f.pole(1.75,h+.724,1.639,.046,1.453,c.deep);
  const mic=f.trimOn(stand,'near');
  mic.pole(1.75,h+.043,1.639,.47,.091,c.deep);
  mic.pole(1.75,h+1.441,1.639,.055,.487,p.steel,{rx:1.074});
  mic.orb(1.75,h+1.331,1.423,.108,.13,.106,c.slate);
}

/** A pair of timber workshops points at the curved lighting walk. One
 * side is a steep jump route, the other has a slower stair and a rope. */
function loft(f:Frame,left:boolean){
  const tone=left?c.teal:c.biscuit;
  const block=f.box(0,1.323,0,6.759,2.638,4.273,left?c.apricot:p.brick,{map:left?'cal':'ladrillo'});
  const t=f.trimOn(block,'medium');
  t.box(0,.224,0,6.837,.448,4.391,p.curb,{map:'granito'});
  t.box(0,2.594,0,6.891,.273,4.489,c.chalk,{shape:'castLedge'});
  for(const s of sides){
    const face=t.at(0,0,s*2.145,s>0?0:2);
    face.box(0,1.133,0,1.271,2.26,.162,p.walnut);
    face.box(0,1.169,.087,1.102,2.157,.081,p.timber,{shape:'shutterDoor'});
    face.box(.454,1.166,.177,.053,.233,.059,p.brass);
    for(const i of sides){
      const x=2.078*i;
      face.box(x,1.447,0,1.527,1.411,.143,p.soot);
      face.box(x,1.494,.052,1.344,1.249,.137,p.steel,{shape:'leadPane'});
      face.box(x,.794,.151,1.614,.101,.359,c.chalk);
    }
    const flank=t.at(s*3.395,0,0,s>0?1:3);
    flank.box(0,1.457,0,2.351,1.258,.149,p.ironBlue);
    flank.box(0,1.443,.091,2.265,1.153,.101,tone,{shape:'shutterDoor'});
  }
  for(const s of sides){
    const plate=ledge(f,s*1.751,2.894,0,3.519,4.471,p.cornice);
    const t=f.trimOn(plate,'medium');
    t.box(s*1.751,2.901,0,3.457,.028,4.295,tone,{map:'azulejo'});
  }
  for(const s of sides){
    for(let i=0;i<4;i++){
      const post=f.pole((i-1.5)*2.206,4.077,s*1.822,.151,2.366,p.ironBlue);
      if(i===0||i===3){
        const feet=f.trimOn(post,'medium');
        feet.pole((i-1.5)*2.206,3.06,1.822*s,.274,.344,p.brass);
        feet.pole((i-1.5)*2.206,5.008,1.822*s,.317,.169,p.steel);
      }
    }
    f.box(0,5.039,s*1.822,6.721,.201,.166,p.timber);
  }
  for(let i=0;i<8;i++){
    const plank=f.box((i-3.5)*.924,5.161,0,.898,.136,4.441,i%2?p.oak:c.tobacco,{map:'roble'});
    const t=f.trimOn(plank,'near');
    if(i===3||i===4)continue;
    for(const s of sides)t.box((i-3.5)*.923,5.234,1.985*s,.824,.021,.101,p.ivory);
  }
  const low=f.at(0,0,2.271);
  if(left)climb(low,5.23,.093);
  else{
    for(let i=0;i<9;i++){
      const high=.289*(10-i);
      low.box(0,high*.5,.403+i*.521,2.319,high,.522,p.timber,{tread:.289});
    }
    low.box(0,.134,5.163,2.317,.263,.485,c.slate,{tread:.263});
    climb(f.at(3.682,0,.396,1),deck,.091);
  }
}

function strings(f:Frame,sign:number){
  const a=sign*5.96,b=sign*21.143;
  const subdivisions=20;
  const height=(t:number)=>6.277-1.2*Math.sin(Math.PI*t)+t*.29;
  const wire=f.at(a,0,-2.496);
  const post=wire.pole(0,3.039,0,.102,6.079,c.carbon);
  const trim=wire.trimOn(post,'medium');
  trim.pole(0,6.172,0,.076,.409,c.amber);
  const u=b-a,v=12.337;
  const length=Math.hypot(u,v);
  rotate(f,a,0,-2.496,-Math.atan2(v,u),q=>{
    for(let i=1;i<=subdivisions;i++){
      const t0=i/subdivisions,l=(i-1)/subdivisions;
      const x=length*t0;
      const top=height(t0);
      const thread=line(q,length*l,height(l),x,top,0,.037,c.carbon);
      thread.solid=false;
      const t=q.trimOn(thread,'medium');
      t.pole(x,top-.073,0,.065,.132,p.iron);
      t.orb(x,top-.182,0,.099,.156,.114,i%7?p.light:p.coral);
    }
  });
  const strut=f.pole(b,5.901,9.841,.092,1.386,c.carbon);
  const support=f.trimOn(strut,'near');
  support.pole(b,6.61,9.841,.113,.132,c.amber);
}

export function theatre(city:Frame){
  const f=city.at(176,0,2.286);
  audience(f);
  stage(f.at(0,0,-.786));
  const court=f.pole(0,.037,2.181,16.078,.025,c.cobalt,{fixed:true,solid:false,shape:'disc'});
  const floor=f.trimOn(court,'medium');
  floor.pole(0,.039,2.181,15.731,.032,p.sand,{shape:'disc'});
  floor.pole(0,.051,2.181,14.515,.025,c.turquoise,{shape:'disc'});
  floor.pole(0,.056,2.181,14.115,.027,p.paving,{shape:'disc'});
  for(let j=0;j<20;j++){
    const a=tau*j/20;
    floor.pave(7.537*Math.sin(a),2.181+7.537*Math.cos(a),.325,.325,c.rust,.067,a+.5*Q);
  }
  const next=seedOf(8791);
  for(const s of sides){
    loft(f.at(24.59*s,0,9.176),s===-1);
    strings(f,s);
    for(let i=0;i<6;i++) {
      const x=s*(11.627+1.763*i);
      const z=4.783+.982*Math.cos(i*.901);
      const h=.63+i*.384;
      const cap=f.pole(x,h*.5,z,1.413,h,i%2?p.salt:c.brick,{map:'ladrillo'});
      const t=f.trimOn(cap,'medium');
      t.pole(x,h-.062,z,1.49,.234,c.chalk);
      t.pole(x,h+.067,z,1.068,.053,c.cobalt);
    }
    for(let k=0;k<4;k++){
      const at=f.at(s*31.874,0,.341+6.759*k,s===1?3:1);
      parterre(at,3.617,2.194,7.043+next()*2.38,k%2?'palm':'orange',k+4);
      if(k%2===0)settle(at.at(0,0,1.754),2.968);
      if(k%2===1)lamppost(at.at(2.932,0,.367));
    }
    for(const [x,z] of [[11.235,-3.583],[20.445,-3.088],[23.658,19.647],[16.299,21.672]]){
      const at=f.at(s*x,0,z);
      parterre(at,3.891,2.231,5.176+next()*2.804,'orange',Math.round(x));
      lamppost(at.at(s*2.428,0,.308));
    }
  }
}
