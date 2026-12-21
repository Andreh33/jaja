import { Frame, Q, p, sides, type Paint } from './kit';

const core:Paint=['lime','#d8c896'];
const ivory:Paint=['steel','#dfdcd2'];
const charcoal:Paint=['steel','#464950'];
const rust:Paint=['steel','#943c42'];
const dark:Paint=['steel','#222a46'];
const safety:Paint=['steel','#de8539'];

function coil(f:Frame,colour:Paint){
  const spool=f.pole(0,1.173,0,1.792,1.713,colour,{shape:'disc',rz:Q});
  const hub=f.trimOn(spool,'near');
  for(const s of sides){
    const t=hub.at(.86*s,1.173,0,s);
    t.pole(0,0,.012,1.779,.027,p.nickel,{shape:'disc',rx:Q});
    for(let i=0;i<5;i++){
      t.pole(0,0,.03+i*.009,1.701-i*.177,.019,i%2?charcoal:p.zinc,{shape:'disc',rx:Q});
      t.pole(0,0,.037+i*.009,1.684-i*.177,.02,p.nickel,{shape:'disc',rx:Q});
    }
    t.pole(0,0,.086,.715,.052,p.iron,{rx:Q,shape:'disc'});
    t.pole(0,0,.11,.43,.173,p.zinc,{rx:Q,shape:'disc'});
  }
  const stand=f.box(0,.226,0,2.411,.34,2.137,dark);
  const a=f.trimOn(stand,'near');
  for(const s of sides){
    const post=f.box(1.094*s,.825,0,.21,.979,.219,dark);
    const yoke=f.trimOn(post,'near');
    yoke.box(1.091*s,1.317,0,.283,.218,.44,safety);
    yoke.pole(1.097*s,1.182,0,.33,.32,p.nickel,{rz:Q});
    yoke.pole(1.211*s,1.182,0,.21,.114,dark,{rz:Q});
    for(const i of sides){
      a.box(.934*s,.383,i*.877,.422,.121,.173,p.steel);
      a.pole(.939*s,.463,i*.881,.063,.071,p.nickel);
    }
  }
}

function bed(f:Frame,length:number){
  const rack=f.box(0,.652,0,2.483,.558,length,dark,{map:'esmalte'});
  const support=f.trimOn(rack,'near');
  for(const s of sides){
    support.box(s*1.231,.821,0,.117,.273,length+.047,safety);
    support.box(s*1.183,.391,0,.258,.139,length+.093,p.iron);
    for(const j of sides){
      f.box(s*1.096,.263,length*.422*j,.242,.418,.214,p.zinc);
      support.box(s*1.075,.116,length*.422*j,.274,.087,.329,p.iron);
    }
  }
  const count=Math.floor(length/.241);
  for(let i=0;i<count;i++){
    const z=(i-(count-1)*.5)*length/count;
    const axis=i===Math.floor(count*.5)?f:support;
    axis.pole(0,.952,z,.181,2.211,i%3?p.nickel:p.zinc,{rz:Q});
    for(const s of sides)support.pole(1.077*s,.941,z,.117,.287,p.iron,{rz:Q});
  }
}

function mill(f:Frame,colour:Paint){
  bed(f,3.713);
  const samples=f.box(0,1.114,0,1.851,.152,3.844,core);
  const faces=f.trimOn(samples,'near');
  for(const i of sides){
    faces.box(0,1.115+i*.082,.007,1.864,.022,3.836,colour,{map:'esmalte'});
    for(let k=-2;k<=2;k++)faces.box(k*.414,1.115+i*.096,.007,.048,.077,3.829,colour,{map:'esmalte'});
  }
  for(const s of sides){
    const outer=f.at(1.121*s,0,0,s);
    const side=outer.box(0,1.492,0,3.632,.969,.233,ivory);
    const shade=outer.trimOn(side,'near');
    shade.box(0,1.937,0,3.736,.082,.289,safety);
    for(let i=0;i<5;i++){
      const pivot=shade.at((i-2)*.658,1.561,.143);
      pivot.pole(0,0,0,.412,.08,p.zinc,{rx:Q});
      pivot.pole(0,0,.057,.342,.084,dark,{rx:Q});
      pivot.pole(0,0,.118,.189,.064,p.nickel,{rx:Q});
      for(let j=0;j<4;j++)pivot.pole(Math.cos(j*Q)*.139,Math.sin(j*Q)*.139,.119,.024,.059,p.gold,{rx:Q});
    }
  }
  for(let i=-2;i<=2;i++){
    const roller=f.pole(0,1.482,i*.669,.474,2.063,p.nickel,{rz:Q});
    const forming=f.trimOn(roller,'near');
    for(let j=-2;j<=2;j++)forming.pole(j*.412,1.484,i*.669,.589,.053,p.zinc,{rz:Q});
    forming.pole(0,1.487,i*.669,.156,2.372,dark,{rz:Q});
  }
  const panel=f.box(.349,2.163,-1.353,1.763,.722,.413,dark);
  const switchbox=f.trimOn(panel,'near');
  switchbox.box(.349,2.176,-1.139,1.636,.617,.059,p.lead);
  switchbox.box(.011,2.186,-1.093,.776,.439,.081,p.sea,{opaque:true});
  for(let i=0;i<3;i++){
    switchbox.pole(.614+i*.177,2.291,-1.099,.108,.073,i?p.coral:p.weed,{rx:Q});
    switchbox.pole(.613+i*.177,2.093,-1.081,.073,.12,p.iron,{rx:Q});
  }
}

function pack(f:Frame,n:number,colour:Paint){
  const pallet=f.box(0,.156,0,3.392,.238,1.663,p.oak);
  const joists=f.trimOn(pallet,'near');
  for(const j of sides){
    joists.box(0,.272,j*.716,3.454,.089,.293,p.maple);
    joists.box(0,.099,j*.694,3.443,.101,.276,p.timber);
  }
  for(let i=0;i<n;i++){
    const t=f.at(i%2?.041:0,.422+i*.233,0);
    const board=t.box(0,0,0,3.351,.215,1.623,core);
    const shell=t.trimOn(board,'near');
    for(const s of sides){
      shell.box(0,s*.113,0,3.378,.019,1.64,colour,{map:'esmalte'});
      shell.box(0,s*.074,.821,3.359,.061,.041,colour,{map:'esmalte'});
      shell.box(0,.03,-.807,.062,.157,.052,p.lead);
    }
    shell.box(0,.131,0,3.337,.028,1.548,colour,{shape:'comb'});
    if(i===n-1){
      for(const s of sides){
        shell.box(s*1.011,.142,0,.063,.019,1.683,charcoal);
        shell.box(s*1.011,.143-n*.116,.841,.062,n*.233,.02,charcoal);
      }
    }
  }
}

export function production(f:Frame,right:boolean){
  if(right){
    // Full process in the first inspection lane, from a painted steel coil
    // through the five roller stands to the stack ready for dispatch.
    coil(f.at(0,0,-6.658),rust);
    mill(f.at(0,0,-2.899),rust);
    bed(f.at(0,0,.878),3.761);
    const sheet=f.box(0,1.109,.833,1.958,.157,3.988,core);
    const top=f.trimOn(sheet,'near');
    top.box(0,1.197,.829,1.996,.028,4.031,rust,{map:'esmalte'});
    top.box(0,1.22,.829,1.968,.068,3.989,rust,{shape:'pickets'});
    pack(f.at(0,0,6.672,1),4,rust);
  }else{
    pack(f.at(0,0,5.971,1),6,ivory);
    pack(f.at(0,0,1.939,1),3,ivory);
    pack(f.at(0,0,-2.134,1),5,charcoal);
    coil(f.at(0,0,-6.501),charcoal);
  }
}
