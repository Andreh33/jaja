import { Frame, Q, p, sides, type Paint } from './kit';

const ash:Paint=['wood','#8d624d'];
const anodised:Paint=['steel','#343333'];
const alabaster:Paint=['lime','#eee9db'];
const net:Paint=['cloth','#cdc3ae'];
const lagoon:Paint=['tile','#668f91'];

function suite(f:Frame,w:number,h:number,n:number){
  const inner=f.box(0,0,-.076,w,h,.148,p.soot);
  const reveals=f.trimOn(inner);
  for(const s of sides){
    const curtain=(.169+.061*Math.sin(10.73*n*s))*w;
    const x=(w-curtain)*.5*s;
    reveals.box(x,0,.027,curtain,h-.047,.1,net);
    for(let i=0;i<5;i++)reveals.box(x+curtain*.185*(i-2),0,.085,curtain*.063,h-.071,.062,p.paper);
    reveals.box((w-.053)*s*.5,0,.161,.064,h,.22,anodised);
  }
  for(const s of sides){
    const glass=f.box(s*w*.25,0,.137,w*.496,h-.038,.054,n%3?p.sea:p.glass);
    const trim=f.trimOn(glass);
    trim.box((s-.868)*w*.25,0,.207,.066,h,.121,anodised);
    for(const i of sides)trim.box(s*w*.25,(h-.079)*i*.5,.205,w*.5,.081,.153,anodised);
  }
  reveals.box(0,.034,.221,w,.057,.091,anodised);
  reveals.box(.129,-.113,.26,.034,.331,.089,p.nickel);
}

function brise(f:Frame,w:number,h:number,paint:Paint){
  const skin=f.box(0,0,.192,w,h,.329,paint);
  const battens=f.trimOn(skin);
  const count=Math.floor(w/.108);
  for(let i=0;i<count;i++)battens.box((i-(count-1)*.5)*w/count,0,.369,w*.642/count,h,.094,paint);
  for(const s of sides)battens.box(s*w*.492,0,.211,.039,h,.437,p.walnut);
}

/** White rendered fascia wrapping a line of recessed bronze sliding sashes.
 * The oak fins overlap the opening as on the Ciudad Jardín elevations. */
function manorFront(f:Frame,w:number,upper:number,side=false){
  const unit=(w-.918)/3;
  for(let i=-1;i<=1;i++){
    const t=f.at(unit*i,1.779,0);
    const screenWidth=unit*(side?.518:i===0?.29:.338);
    const glassWidth=unit-screenWidth;
    const reverse=upper===0?1:-1;
    suite(t.at(screenWidth*.5*reverse,0,.051),glassWidth,2.749,3*upper+i+1);
    brise(t.at(-glassWidth*.5*reverse,0,.073),screenWidth,2.75,side?p.plaster:ash);
  }
  for(const s of sides){
    const surround=f.box((w-.437)*.5*s,1.799,.251,.478,3.54,.998,alabaster);
    const lintel=f.trimOn(surround);
    lintel.box((w-.855)*.5*s,1.776,.216,.118,2.866,.798,p.dressed);
    lintel.box((w-.929)*.5*s,1.786,.259,.047,2.879,.393,p.nickel);
  }
  const bottom=f.box(0,.236,.297,w+.039,.499,.937,alabaster);
  const sill=f.trimOn(bottom);
  sill.box(0,.458,.297,w-.037,.04,.987,p.putty);
  sill.box(0,.031,.202,w-.161,.058,.881,anodised);
  const top=f.box(0,3.421,.189,w+.017,.566,1.194,alabaster);
  const reveal=f.trimOn(top);
  reveal.box(0,3.132,.179,w-.934,.059,.792,p.plaster);
  reveal.box(0,3.107,.477,w-1.153,.016,.063,p.light);
}

/** Articulated arm awning with two folding elbows, roller, end caps and valance.
 * Depth is measured from the cassette against the wall, not along the fabric. */
export function foldingArms(f:Frame,w:number,d:number,cloth:Paint,steel:Paint=anodised,pitch=.178){
  const length=d/Math.cos(pitch),fall=d*Math.tan(pitch);
  const tube=f.pole(0,0,.133,.294,w+.074,steel,{rz:Q,shape:'disc',map:'esmalte'});
  const cap=f.trimOn(tube);
  cap.pole(0,.003,.138,.191,w+.113,p.nickel,{rz:Q});
  cap.box(0,.036,.089,w-.087,.229,.234,steel,{map:'esmalte'});
  const roof=f.box(0,.041-fall*.5,d*.5+.121,w-.302,.034,length,cloth,{rx:pitch,canvas:'sheet'});
  const clothEdge=f.trimOn(roof);
  for(let i=-1;i<=1;i++)clothEdge.box(i*w*.246,.048-fall*.5,d*.5+.121,.011,.044,length,p.linen,{rx:pitch,canvas:'sheet'});
  f.box(0,-fall-.033,d+.119,w+.036,.146,.179,steel,{rx:pitch,map:'esmalte'});
  for(const s of sides){
    const edge=(w/2-.133)*s;
    cap.pole((w/2+.065)*s,0,.126,.305,.057,steel,{rz:Q,shape:'disc',map:'esmalte'});
    cap.box(edge,-.123,.067,.196,.42,.242,steel);
    cap.pole(edge,-.221,.199,.092,.183,p.nickel);
    const swing=Math.min(w*.14,d*.225);
    for(const j of sides){
      const offset=d*(.5+j*.25);
      clothEdge.box(edge-s*swing*.5,-fall*offset/d-.113,.133+offset,.092,.082,Math.hypot(swing,d*.5),
        steel,{ry:s*j*Math.atan(2*swing/d)});
      const pivot=clothEdge;
      pivot.pole(edge-s*swing,-fall*.5-.122,d*.5+.126,.135,.117,steel);
      pivot.pole(edge-s*swing,-fall*.5-.171,d*.5+.126,.066,.059,p.nickel);
      if(j>0)pivot.box(edge,-fall-.101,d+.109,.121,.149,.27,steel);
    }
  }
}

function noaFront(f:Frame,w:number,side=false){
  const opening=(w-2.156)*.5;
  for(const s of sides){
    const bay=f.at((opening*.5+.426)*s,0,0);
    suite(bay.at(0,1.647,.072),opening,2.847,3*s);
    const curb=bay.box(0,.131,.193,opening,.249,.922,p.putty);
    const returnEdge=bay.trimOn(curb);
    returnEdge.box(0,.223,.223,opening,.059,.965,p.nickel);
    const corner=f.box((w*.5-.312)*s,1.775,.094,.681,3.557,.589,p.white);
    f.trimOn(corner).box((w*.5-.313)*s,1.79,.402,.627,3.527,.043,p.limestone);
    if(!side)foldingArms(bay.at(0,3.18,.298),opening-.158,s===1?1.945:2.537,
        s===1?p.linen:['cloth','#363637'],s===1?anodised:p.white,s===1?.258:.161);
  }
  f.box(0,1.639,.201,.963,3.25,.586,p.white);
  const roof=f.box(0,3.363,.257,w+.132,.613,1.188,p.white);
  const trim=f.trimOn(roof);
  trim.box(0,3.179,.798,w+.073,.348,.099,p.maple);
  for(let i=0;i<3;i++)trim.box(0,3.075+i*.124,.853,w+.039,.021,.036,ash);
}

export function villas(f:Frame,w:number,d:number,noa:boolean){
  const upper=noa?1:2;
  for(let i=0;i<upper;i++){
    const a=f.at(0,i*3.69,0);
    for(const j of [-1,0,1]){
      const x=j*w/3;
      const body=a.box(x,1.721,-d*.5,w/3,3.47,d-.427,alabaster);
      const skin=a.trimOn(body);
      skin.box(x,1.734,-.221,w/3-.016,3.471,.139,p.coal);
      a.box(x,3.55,-d*.5,w/3,.28,d+.32,p.white);
    }
    for(const s of sides){
      const span=a.at(0,0,s===1?0:-d,s===1?0:2);
      if(noa)noaFront(span,w,s!==1);
      else manorFront(span,w,i,s!==1);
      // The service stairs run flush with both gables. Keep their 2 m landings
      // clear without pushing shutters, lights or a gutter through the railing.
      const flank=a.at((w/2-.195)*s,0,-d*.5,s);
      for(const j of [-1,0,1]){
        const v=flank.at(j*d*.313,1.968,0);
        const window=v.box(0,0,.193,2.839,1.731,.089,p.sea,{opaque:true});
        const trim=v.trimOn(window);
        for(const x of [-1,0,1]){
          trim.box(1.397*x,0,.252,.071,1.771,.126,anodised);
          trim.box(0,.851*x,.256,2.91,.068,.134,anodised);
        }
        trim.box(0,-.921,.193,3.001,.088,.332,p.putty);
      }
    }
  }
  const roof=f.at(0,3.69*upper,-d*.5);
  for(const s of sides){
    const edge=roof.at(0,0,s*(d*.5-.051),s===1?0:2);
    const kerb=edge.box(0,.119,0,w,.252,.318,p.white);
    const trim=edge.trimOn(kerb);
    trim.box(0,.261,0,w-.018,.065,.336,p.nickel);
    for(let j=-2;j<=2;j++){
      const pane=edge.box(j*w*.2,.652,0,w*.195,.914,.059,p.mirror);
      const rail=edge.trimOn(pane);
      for(const t of sides)rail.box(j*w*.2+w*.087*t,.35,0,.078,.395,.113,anodised);
      rail.box(j*w*.2,1.11,0,w*.2,.053,.069,p.nickel);
    }
  }
  return roof;
}

export function scaleVilla(f:Frame,w:number,s:number){
  const width=w*.76;
  const frame=f.box(0,1.184,0,width+.197,.311,.594,p.putty);
  const model=f.trimOn(frame);
  model.box(0,1.107,.013,width+.251,.068,.61,ash);
  const wing=width*.579;
  const cantilever=width*.814;
  f.box(0,1.674,-.057,width-.178,.694,.477,p.limestone);
  model.box(width*.139*s,1.685,.103,wing,.592,.212,p.sea,{opaque:true});
  model.box(-width*.313*s,1.765,.164,width*.204,.619,.186,p.oak);
  f.box(-width*.066*s,2.071,.041,cantilever+.29,.128,.518,p.white);
  f.box(-width*.073*s,2.383,-.031,cantilever,.603,.399,p.blue);
  const detail=f.box(-width*.066*s,2.736,.014,cantilever+.29,.129,.538,p.white);
  const skin=f.trimOn(detail);
  for(const x of sides)skin.box(x*cantilever*.49-width*.073*s,2.398,.064,.186,.642,.453,p.white);
  for(let i=-4;i<=4;i++)skin.box(i*cantilever*.101-width*.071*s,2.375,.192,.053,.613,.061,p.iron);
  for(let j=0;j<2;j++)for(let i=-2;i<=2;i++)skin.box((j-.5)*cantilever*.483+i*.054-width*.066*s,2.376,.209,.038,.61,.087,p.oak);
  for(let i=0;i<5;i++)skin.box(width*.137*s+wing*.214*(i-2),1.671,.23,.033,.638,.049,anodised);
  model.box(0,1.408,.24,width*.92,.096,.183,lagoon);
}
