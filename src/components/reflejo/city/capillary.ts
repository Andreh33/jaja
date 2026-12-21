import { Frame, Q, p, sides, type Paint } from './kit';

const blush:Paint=['cloth','#b18674'];
const leather:Paint=['cloth','#3d312d'];
const ivory:Paint=['tile','#f0eadc'];
const beige:Paint=['stone','#e1d3c3'];
const natural:Paint[]=[['cloth','#1b1512'],['cloth','#38231b'],['cloth','#573124'],['cloth','#783620'],
  ['cloth','#875535'],['cloth','#ad7c55'],['cloth','#c39969'],['cloth','#cfb088'],['cloth','#c7b9ac']];

function shampoo(t:Frame,col:Paint,height:number,pump=false){
  const h=height-.046;
  t.pole(0,h*.5,0,.127,h,col,{shape:'pod',map:'esmalte'});
  t.pole(0,h*.519,0,.131,h*.433,ivory,{map:'esmalte'});
  t.pole(0,h+.016,0,.074,.059,p.brass);
  if(pump)t.box(.041,h+.059,0,.142,.019,.042,p.bronzeDark);
}

export function colourCard(f:Frame,span:number,side:number){
  const w=span-.707;
  const panel=f.box(0,2.01,-.338,w,1.947,.149,beige,{map:'losa'});
  const face=f.trimOn(panel,'near');
  for(const s of sides){
    face.box(s*w*.494,2.017,-.167,.057,1.948,.282,p.bronze);
    face.box(0,2.017+s*.948,-.166,w,.052,.273,p.brass);
    face.box(0,2.017+s*.913,-.131,w-.146,.024,.067,p.light);
  }
  const rack=f.box(0,1.465,.031,w*.88,.073,.424,p.maple);
  const items=f.trimOn(rack,'near');
  if(side<0){
    for(let i=0;i<9;i++){
      const section=face.at(w*(i-4)*.101,2.61,-.17);
      section.box(0,0,0,.276,.079,.12,p.gold);
      section.box(0,-.462,.012,.331,.894,.12,natural[i],{shape:'pleat',rz:.044*Math.sin(i)});
      section.orb(0,.1,.049,.043,.041,.039,p.bronzeDark);
    }
    for(let i=-6;i<=6;i++){
      const colour=i%3===0?leather:i%3===1?blush:ivory;
      shampoo(items.at(i*.327,1.499,.103),colour,i%3?.294:.376,i%3===0);
    }
  }else{
    for(const s of sides){
      const column=items.at(1.298*s,0,0);
      column.box(0,1.678,.073,.93,.35,.313,p.bronzeDark);
      column.box(0,1.865,.073,.967,.044,.379,p.brass);
      for(let i=-2;i<=2;i++)shampoo(column.at(i*.187,1.888,.06),i?ivory:blush,.278+.117*(2-Math.abs(i)),true);
    }
    const model=f.pole(0,1.861,.042,.742,.732,p.walnut,{shape:'flute'});
    const top=f.trimOn(model,'near');
    top.pole(0,2.241,.042,.887,.061,p.brass);
    shampoo(top.at(0,2.277,.044),leather,.462,true);
    for(const i of sides)shampoo(top.at(.251*i,2.277,.044),ivory,.287);
  }
}

function chair(f:Frame,rinsing:boolean){
  const upholstery=rinsing?leather:blush;
  const pitch=rinsing?.55:.12;
  const base=f.pole(0,.206,0,.809,.211,p.bronzeDark,{shape:'bell'});
  const press=f.trimOn(base,'near');
  press.pole(0,.145,0,.84,.069,p.brass,{shape:'disc'});
  f.pole(0,.372,0,.192,.452,p.nickel);
  press.pole(0,.285,0,.231,.221,p.bronze);
  const seat=f.box(0,.604,0,.879,.289,.822,upholstery,{shape:'seat',rx:rinsing?.157:0});
  const arm=f.trimOn(seat,'near');
  for(const s of sides){
    arm.box(s*.418,.755,.006,.136,.346,.701,p.brass,{shape:'pod'});
    arm.box(s*.423,.949,.021,.164,.112,.719,upholstery,{shape:'pod'});
    arm.box(s*.248,.359,-.549,.037,.061,.543,p.brass,{rx:-.521});
  }
  arm.pole(0,.228,-.78,.067,.527,p.nickel,{rz:Q});
  f.box(0,.956,rinsing?.534:.367,.851,.846,.22,upholstery,{shape:'seat',rx:pitch});
}

function station(f:Frame){
  const cabinet=f.box(0,.541,-.361,2.411,.907,.656,p.walnut);
  const detail=f.trimOn(cabinet,'near');
  detail.box(0,.998,-.318,2.504,.078,.789,beige,{map:'losa'});
  detail.box(0,.209,-.064,2.381,.046,.183,p.brass);
  for(const s of sides){
    detail.box(s*.773,.607,.011,.821,.688,.102,p.oak);
    detail.pole(s*.562,.731,.088,.045,.289,p.brass);
    detail.box(s*.838,2.098,-.652,.031,2.225,.154,p.brass);
    detail.pole(s*1.013,2.204,-.339,.049,1.437,p.gold);
    for(const i of sides)detail.pole(s*1.013,2.204+i*.636,-.497,.053,.359,p.brass,{rx:Q});
    detail.pole(s*1.013,2.211,-.33,.076,1.244,p.light);
  }
  const frame=f.pole(0,2.277,-.594,1.941,.145,p.bronzeDark,{rx:Q,shape:'disc'});
  const m=f.trimOn(frame,'near');
  m.pole(0,2.277,-.481,1.846,.094,p.light,{rx:Q,shape:'disc'});
  m.pole(0,2.277,-.444,1.77,.124,p.brass,{rx:Q,shape:'disc'});
  m.pole(0,2.277,-.392,1.697,.057,p.mirror,{rx:Q,opaque:true,shape:'disc'});
  m.box(0,2.132,-.642,.139,2.484,.196,p.walnut);
  for(let i=0;i<3;i++)shampoo(detail.at(-.962+i*.189,1.038,-.105),i===1?p.walnut:ivory,.248+i*.067,true);
  detail.pole(.866,1.145,-.191,.206,.245,p.bronzeDark,{shape:'vessel'});
  for(let i=0;i<5;i++)detail.pole(.911-i*.03,1.335,-.175,.031,.298,i%2?p.brass:p.iron,{rz:i*.125-.201});
  chair(f.at(0,0,1.386),false);
}

function wash(f:Frame){
  chair(f.at(0,0,1.551,2),true);
  const ped=f.pole(0,.568,.427,.527,.949,p.bronzeDark,{shape:'flute'});
  const taps=f.trimOn(ped,'near');
  taps.pole(0,.159,.427,.719,.077,p.bronze);
  const bowl=f.box(0,1.107,.488,.771,.364,.721,ivory,{shape:'basin',map:'esmalte'});
  const inner=f.trimOn(bowl,'near');
  inner.pole(0,.992,.484,.086,.061,p.nickel);
  inner.box(0,1.278,.771,.216,.054,.171,p.rubber,{shape:'pod'});
  inner.pole(0,1.333,.203,.053,.264,p.nickel);
  inner.pole(0,1.466,.277,.041,.192,p.nickel,{rx:Q});
  for(const s of sides)inner.pole(s*.148,1.299,.239,.062,.081,p.brass);
}

export function studioHair(f:Frame){
  f.pave(0,-7.494,14.611,14.76,beige,.104).map='plaza';
  for(const s of sides){
    for(const z of [-3.686,-10.761])station(f.at(s*5.853,0,z,-s));
    wash(f.at(s*4.067,0,-12.779,-s));
    const accent=f.box(s*7.139,2.273,-7.284,.093,4.444,2.845,beige,{map:'losa'});
    const edge=f.trimOn(accent,'near');
    for(const j of sides)edge.box(s*7.048,2.286,-7.284+1.394*j,.119,4.221,.056,p.brass);
    const panel=f.box(s*5.828,2.175,-.994,1.577,2.926,.116,p.cream);
    const interior=f.trimOn(panel,'near');
    for(let i=0;i<7;i++)interior.box(s*5.821+.196*(i-3),2.153,-1.082,.139,2.954,.134,p.oak);
  }
}
