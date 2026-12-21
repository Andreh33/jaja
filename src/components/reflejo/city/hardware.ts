import { Frame, Q, p, sides, stairs, type Paint } from './kit';
import { linearLight, marquee } from './letterpress';
import { arcade } from './arcade';
import { warehouseRoof } from './plantroom';

const blue:Paint=['steel','#153468'];
const cobalt:Paint=['steel','#27529a'];
const satin:Paint=['steel','#babbb3'];
const id='gonzalez-del-viejo';

function paintTins(f:Frame,index:number){
  const count=5;
  for(let i=0;i<count;i++){
    const enamel=[p.terracotta,blue,p.teal,p.yellow,p.coral,p.sage][(i+index)%6];
    const center=f.at((i-2)*.47,0,0);
    const tin=center.pole(0,.224,0,.419,.443,enamel);
    const detail=center.trimOn(tin,'near');
    detail.pole(0,.217,0,.428,.21,p.ivory);
    detail.pole(0,.451,0,.446,.029,satin);
    detail.pole(0,.472,0,.382,.018,enamel);
    detail.pole(0,.052,0,.441,.047,p.zinc);
    detail.box(0,.198,.223,.118,.074,.021,blue);
  }
}

function drill(f:Frame,colour:Paint){
  const body=f.box(0,.481,0,.463,.223,.214,colour,{shape:'seat'});
  const t=f.trimOn(body,'near');
  t.pole(.167,.474,0,.231,.184,p.rubber,{rz:Q});
  t.pole(.282,.476,0,.181,.113,p.nickel,{rz:Q});
  t.pole(.398,.476,0,.121,.156,p.iron,{rz:Q});
  t.pole(.532,.476,0,.042,.148,p.nickel,{rz:Q});
  t.pole(-.189,.476,0,.195,.093,p.iron,{rz:Q});
  t.box(.016,.413,.028,.096,.182,.083,p.rubber,{rz:-.408});
  t.box(.057,.342,0,.105,.067,.095,p.coral);
  const battery=f.box(-.063,.073,0,.293,.154,.211,p.rubber);
  const pack=f.trimOn(battery,'near');
  pack.box(-.068,.117,0,.287,.047,.224,colour);
  pack.box(-.063,.063,.112,.114,.037,.021,p.paper);
  f.box(-.069,.276,0,.112,.337,.137,p.iron,{rz:-.229});
}

function toolbox(f:Frame){
  const body=f.box(0,.224,0,.846,.438,.451,p.iron);
  const hinges=f.trimOn(body,'near');
  hinges.box(0,.388,0,.858,.112,.468,p.sun);
  hinges.box(0,.445,0,.86,.036,.448,p.ironBlue);
  hinges.box(0,.553,0,.286,.043,.091,satin);
  for(const s of sides){
    hinges.box(s*.133,.496,0,.051,.114,.093,p.iron);
    hinges.box(s*.269,.338,.239,.088,.153,.033,p.lead);
    hinges.box(s*.269,.363,.261,.064,.057,.024,p.nickel);
  }
}

function rack(f:Frame,colour:boolean){
  const frame=f.box(0,1.671,-.261,2.733,3.319,.193,p.ash);
  const back=f.trimOn(frame,'near');
  for(const i of sides){
    back.box(i*1.311,1.691,.048,.057,3.342,.76,blue);
    back.box(i*1.311,1.691,.423,.064,3.345,.077,cobalt);
    back.box(i*1.309,1.654,.481,.019,3.24,.037,satin,{shape:'louver'});
  }
  for(let j=0;j<4;j++){
    const y=.306+j*.778;
    const shelf=f.box(0,y,.118,2.632,.071,.731,satin);
    f.trimOn(shelf,'near').box(0,y-.012,.476,2.649,.093,.069,cobalt);
    const deck=f.at(0,y+.045,.118);
    if(colour)paintTins(deck,j);
    else if(j===0||j===3)for(const s of sides)toolbox(deck.at(s*.533,0,0));
    else for(const i of [-1,0,1])drill(deck.at(i*.871-.113,0,0),j===1?blue:p.sun);
  }
  const header=f.box(0,3.319,.132,2.784,.28,.854,blue);
  f.trimOn(header,'near').box(0,3.366,.552,2.654,.021,.062,p.nickel);
}

function rolls(f:Frame){
  for(const y of [.812,2.116]){
    f.pole(0,y,0,.072,2.544,p.nickel,{rz:Q});
    for(const i of sides)f.box(i*1.291,y,-.133,.101,.117,.457,p.zinc);
    for(let i=-1;i<=1;i++){
      const reel=f.pole(i*.759,y,0,.807,.57,i===0?p.iron:p.coral,{rz:Q});
      const flange=f.trimOn(reel,'near');
      for(const s of sides)flange.pole(i*.759+.297*s,y,0,1.014,.051,p.timber,{rz:Q});
      for(let j=-4;j<=4;j++)flange.pole(i*.759+.062*j,y,0,.817,.021,i===0?p.rubber:p.red,{rz:Q});
    }
  }
  for(const i of sides)f.box(i*1.31,1.424,-.27,.147,2.839,.217,cobalt);
}

function register(f:Frame){
  const l=f.box(0,.693,0,4.382,1.386,.937,blue);
  const a=f.trimOn(l,'near');
  a.box(0,.169,0,4.449,.324,1.012,p.iron);
  a.box(0,1.384,0,4.597,.09,1.131,p.oak);
  marquee(f.at(0,.771,.632),id,'GONZÁLEZ DEL VIEJO',3.879,.699,blue,false);
  const pos=f.at(.873,1.42,.02);
  const foot=pos.box(0,.093,0,.379,.087,.292,p.ironBlue);
  const stem=pos.trimOn(foot,'near');
  stem.box(0,.274,.021,.068,.296,.057,p.nickel,{rx:.363});
  stem.box(0,.477,0,.647,.411,.069,p.iron,{rx:-.146});
  stem.box(0,.479,-.036,.607,.373,.027,p.glass,{opaque:true,rx:-.146});
  drill(f.at(-.672,1.414,0),p.teal);
}

export function warehouse(f:Frame){
  f.business('llave','Naves','Busca el mostrador de herramientas, los carretes de cable y la escalera exterior a la azotea.',id);
  const roof=arcade(f,{motif:'key',brand:id,width:15.54,depth:18,party:-1,rear:false,paint:p.white,tile:blue,label:'GONZÁLEZ DEL VIEJO'});
  warehouseRoof(roof,'storage');
  f.pave(0,-8.948,14.729,17.832,p.paving,.106).map='losa';
  for(const s of sides){
    const t=f.at(s*5.736,0,-9,-s);
    rack(t.at(-3.594,0,0),s>0);
    rack(t.at(3.594,0,0),s<0);
    for(const i of sides){
      linearLight(f.at(2.539*s,4.346,-8.641+i*3.946,1),3.774,p.ivory);
    }
    const display=f.at(3.682*s,3.587,-10.217);
    display.sign(0,0,0,2.357,.428,s>0?'PINTURA':'JARDÍN',blue,p.white);
    for(const i of sides)display.pole(i*.891,.457,0,.026,.927,satin);
  }
  rolls(f.at(-4.537,0,-2.576));
  register(f.at(4.397,0,-2.786));
  stairs(f.at(9.02,0,-.36),2.42,4.89,17,9.54,p.sand);
  f.box(9.02,4.731,-11.63,2.61,.318,3.61,p.sand);
}
