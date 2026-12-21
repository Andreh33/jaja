import {p,Q,sides,type Frame} from '../city/kit';

const alabaster=['tile','#fff3dc'] as const;
const blue=['wood','#33687a'] as const;

function amphora(f:Frame,x:number,z:number,h:number){
  const host=f.pole(x,h*.5,z,h*.721,h,alabaster,{shape:'amphora'});
  const t=f.trimOn(host,'medium');
  t.pole(x,.051,z,h*.656,.102,p.timber,{shape:'outerRing'});
  t.pole(x,.118,z,h*.549,.096,p.brick,{shape:'outerRing'});
}

function crate(f:Frame,x:number,z:number,y=0){
  const host=f.box(x,y+.221,z,.824,.442,.551,p.timber,{map:'roble'});
  const t=f.trimOn(host,'medium').at(x,y,z);
  for(const s of sides){
    for(let i=0;i<3;i++)t.box(0,.084+i*.143,s*.282,.859,.117,.037,i===1?p.oak:p.maple);
    for(const n of sides)t.box(s*.35,.217,.289*n,.094,.452,.056,p.oak);
  }
  t.pole(0,.465,0,.385,.235,p.chalk,{shape:'dome'});
  t.pole(.173,.477,.047,.35,.167,p.ivory,{shape:'dome'});
  t.pole(-.222,.461,-.067,.284,.141,p.ivory,{shape:'dome'});
}

function buoy(f:Frame,x:number,y:number,z:number){
  const buoy=f.box(x,y,z,.811,.811,.15,p.coral,{shape:'lifering',map:'tela'});
  const t=f.trimOn(buoy,'medium').at(x,y,z);
  for(let i=0;i<4;i++){
    const a=Q*(i+.5);
    t.box(.272*Math.cos(a),.272*Math.sin(a),0,.149,.087,.157,p.ivory,{rz:a,shape:'cornerStone',map:'tela'});
  }
  t.pole(0,.374,0,.119,.342,blue,{rx:Q});
  t.pole(0,.79,0,.032,.679,p.oak,{shape:'hemp'});
}

// The stair doubles back into the cool storage arcade under the mill.
export function storehouse(f:Frame){
  const wall=f.box(0,1.778,0,3.728,2.025,.218,p.cobalt,{map:'azulejo'});
  const t=f.trimOn(wall,'medium');
  t.box(0,1.778,.13,3.588,1.797,.039,alabaster,{shape:'salinas'});
  for(const s of sides){
    t.box(0,1.778+s*1.029,.056,3.917,.127,.251,p.chalk,{shape:'moulding'});
    t.box(s*1.894,1.778,.019,.106,2.012,.259,p.sand);
    t.pole(s*2.186,2.334,.167,.089,.51,p.bronzeDark,{rx:Q});
    for(const n of sides)t.pole(s*2.186+n*.194,2.103,.383,.026,.441,p.bronzeDark);
    t.pole(s*2.186,1.905,.383,.481,.169,p.ironBlue,{shape:'footing'});
    t.pole(s*2.186,2.387,.383,.41,.204,p.ironBlue,{shape:'copperDome'});
    f.pole(s*2.186,2.104,.383,.326,.398,p.light,{shape:'cloche'});
  }
  const bench=f.box(0,.559,.329,3.086,.146,.681,p.limestone,{shape:'moulding'});
  const t2=f.trimOn(bench,'medium');
  for(const s of sides)t2.pole(s*1.201,.26,.301,.41,.543,p.sand,{shape:'turning'});
  for(let i=0;i<5;i++){
    const x=-1.173+i*.593;
    const shell=f.pole(x,.716,.37,.268,.181,p.terracotta,{shape:'clayPot'});
    const t=f.trimOn(shell,'medium');
    t.pole(x,.808,.37,.182,.047,p.ivory,{shape:'disc'});
    t.pole(x,.857,.37,.039,.096,p.light,{shape:'cloche'});
  }
  amphora(f,-2.46,.607,1.091);
  amphora(f,-3.254,.483,1.212);
  amphora(f,-3.953,.617,.786);
  buoy(f,3.651,1.875,.119);
  crate(f,2.649,.329);
  crate(f,3.677,.342);
  crate(f,4.659,.362);
  const hoist=f.box(3.64,3.012,.512,2.468,.197,.193,p.walnut);
  const fastening=f.trimOn(hoist,'medium');
  for(const s of sides){
    fastening.pole(3.64+s*1.021,2.804,.242,.131,.711,p.ironBlue,{rx:.898});
    fastening.pole(3.64+s*.751,2.704,.511,.054,.662,p.timber,{shape:'hemp'});
    fastening.pole(3.64+s*.751,2.242,.496,.129,.367,p.brass,{shape:'finial',rx:Math.PI});
  }
}

export function millstones(f:Frame){
  const spare=f.pole(-4.561,.482,.343,1.589,.998,p.dust,{shape:'disc',map:'granito'});
  const ring=f.trimOn(spare,'medium');
  ring.pole(-4.561,.981,.343,.337,.048,p.shadow,{shape:'disc'});
  ring.pole(-4.561,.982,.343,1.546,.067,p.stone,{shape:'outerRing'});
  for(let i=0;i<18;i++){
    const a=2*Math.PI*i/18;
    ring.box(-4.561+.461*Math.sin(a),.987,.343+.461*Math.cos(a),.026,.018,.546,p.stone,{ry:a+.27});
  }
  crate(f,-4.915,-2.719);
  crate(f,-3.812,-2.698);
  amphora(f,5.104,-4.427,1.414);
  amphora(f,5.076,-3.469,1.071);
  amphora(f,5.094,-2.587,1.056);
  for(const s of sides){
    const pot=f.pole(s*4.968,.309,1.803,.915,.669,p.terracotta,{shape:'clayPot'});
    const t=f.trimOn(pot,'medium');
    t.box(s*4.968,.987,1.803,1.029,.915,.974,['plant','#88ab99'],{shape:'westAgave'});
    t.pole(s*4.968,.587,1.803,.771,.055,p.walnut,{shape:'disc'});
  }
}
