import { Frame, Q, p, sides, type Paint } from './kit';

const ochre:Paint=['wood','#aa4b20'];
const glass:Paint=['glass','#475e69'];
const sunscreen:Paint=['cloth','#ede0ca'];
const turf:Paint=['cloth','#747b4f'];

// A model of the house in Roche. The stepped ground-floor porch leaves a
// double-width overhang over the sliding doors. No miniature casts fake light.
function living(f:Frame,front:boolean){
  if(front){
    for(let i=0;i<3;i++){
      const t=f.at(-.524+i*.454,0,0);
      t.box(0,.019,.02,.307,.041,.19,sunscreen);
      t.box(0,.037,-.031,.312,.062,.047,p.chalk);
      t.box(-.126,.031,.011,.029,.052,.161,p.limestone);
      t.box(.118,.031,.011,.034,.052,.161,p.limestone);
    }
    tressle(f.at(.821,0,-.041));
  }else{
    for(let i=-1;i<=1;i++)f.box(i*.147,.021,0,.112,.031,.219,p.sage);
    f.pole(-.579,.102,-.043,.012,.203,p.ivory);
    f.pole(-.579,.211,-.043,.227,.098,p.paper,{shape:'bell'});
  }
}

function tressle(f:Frame){
  f.box(0,.067,0,.262,.011,.09,ochre);
  for(const s of sides){
    f.box(.089*s,.038,0,.021,.063,.071,p.maple);
    f.box(.092*s,.032,.066,.059,.013,.047,p.ivory);
    f.box(.092*s,.056,.084,.057,.063,.017,p.ivory);
  }
}

export function villaModel(f:Frame){
  const plinth=f.box(0,.041,0,2.966,.083,1.58,p.maple);
  const a=f.trimOn(plinth,'near');
  a.box(0,.091,0,2.974,.028,1.587,p.walnut);
  a.box(.012,.112,.004,2.916,.023,1.545,turf);
  a.box(.067,.126,-.097,2.607,.022,1.097,p.limestone);
  for(const s of sides){
    a.box(1.405*s,.183,-.112,.109,.148,1.347,p.leaf);
    a.box(.985*s,.128,.537,.266,.017,.504,p.cornice);
  }
  const deck=f.box(.053,.151,-.193,2.456,.048,.848,p.chalk);
  const pad=f.trimOn(deck,'near');
  pad.box(.041,.135,.527,1.222,.027,.342,p.ivory);
  pad.box(.042,.153,.528,1.174,.023,.295,['glass','#649b99'],{opaque:true});
  const ground=f.box(.044,.358,-.226,2.363,.375,.561,p.walnut);
  const facing=f.trimOn(ground,'near');
  facing.box(.025,.355,.053,2.192,.326,.032,glass,{opaque:true});
  facing.box(.04,.376,-.52,2.246,.307,.035,p.sea,{opaque:true});
  facing.box(1.174,.361,-.073,.17,.402,.633,p.white);
  for(let i=0;i<3;i++)facing.box(-.842+.652*i,.36,.078,.147,.396,.059,ochre);
  for(let i=0;i<8;i++)facing.box(-1.019+.282*i,.359,.081,.017,.362,.038,p.iron);
  living(facing.at(.108,.177,.181),true);
  const terrace=f.box(-.017,.583,-.151,2.617,.152,.905,p.white);
  const deckTrim=f.trimOn(terrace,'near');
  deckTrim.box(-.029,.674,-.166,2.538,.039,.866,p.chalk);
  deckTrim.box(-.024,.731,.259,2.579,.145,.019,p.mirror);
  const room=f.box(.073,.848,-.224,2.237,.351,.564,p.white);
  const detail=f.trimOn(room,'near');
  detail.box(.032,.853,.077,1.987,.333,.053,p.walnut);
  detail.box(.032,.853,.103,1.949,.316,.044,glass,{opaque:true});
  detail.box(1.108,.838,.103,.188,.371,.36,p.limestone);
  detail.box(-.928,.844,.068,.071,.371,.38,p.white);
  for(let i=0;i<3;i++){
    const x=-.608+.551*i;
    detail.box(x,.844,.137,.258,.348,.066,ochre);
    detail.box(x+.273,.839,.142,.019,.326,.031,p.iron);
  }
  for(const s of sides)detail.box(s*1.038+.084,.826,-.203,.177,.244,.371,p.sea,{opaque:true});
  const coping=f.box(.073,1.062,-.131,2.258,.118,.818,p.white);
  const parapet=f.trimOn(coping,'near');
  parapet.box(.163,1.124,-.124,2.054,.031,.711,p.salt);
  parapet.box(.412,1.179,-.273,.596,.116,.331,p.chalk);
  parapet.box(.404,1.224,-.232,.627,.082,.241,p.white);
  living(parapet.at(-.084,1.143,.029),false);
  for(const s of sides){
    parapet.box(1.112*s+.067,1.174,-.135,.031,.116,.828,p.white);
    parapet.box(.063,1.181,s*.376-.117,2.237,.134,.02,p.mirror);
    for(let i=0;i<3;i++){
      parapet.pole(s*.978,1.162,-.311+i*.163,.079,.097,p.terracotta);
      parapet.orb(s*.978,1.232,-.311+i*.163,.131,.137,.136,p.weed);
    }
  }
  // Protected tree outside the air rights, offset from the upper canopy.
  for(const [x,z,rise] of [[-1.339,-.479,.873],[1.359,.411,.534],[-1.271,.296,.459]]){
    const t=a.at(x,.124,z);
    t.pole(0,rise*.469,0,.029,rise,p.walnut);
    for(let i=0;i<3;i++)t.orb((i-1)*.063,rise-.023*(i%2),Math.sin(i*3.4)*.059,.227,.174,.198,[p.weed,p.leaf,p.olive][i]);
  }
  a.box(.793,.221,.733,.927,.159,.059,p.maple,{rx:-.511});
  f.box(.794,.239,.783,.879,.146,.039,p.walnut,{rx:-.511,text:'ROCHE 03',ink:p.ivory[1],solid:false});
}

export function floorPlan(f:Frame){
  const paper=f.box(0,0,0,1.639,.007,1.47,p.paper);
  const pen=f.trimOn(paper,'near');
  for(const s of sides){
    pen.box(0,.007,.617*s,1.388,.009,.009,p.blue);
    pen.box(.694*s,.007,0,.009,.009,1.236,p.blue);
  }
  for(let i=0;i<7;i++){
    const z=(i-3)*.035;
    pen.box(-.522,.008,z,.164,.009,.006,p.iron);
  }
  for(const [x,z,w,d] of [
    [-.344,.161,.51,.025],[-.44,.05,.024,.928],[-.544,-.377,.028,.349],
    [-.092,-.54,.914,.025],[.168,.111,.022,.51],[.414,-.115,.026,.851],
    [.329,.221,.171,.033],[.411,.551,.361,.028],[.166,-.218,.026,.436],
    [.246,-.293,.174,.019],[.019,-.16,.241,.027],[-.124,.029,.023,.282],
    [-.087,.39,.721,.022],[-.019,.194,.053,.379],[-.187,.262,.194,.061],
    [.576,-.243,.024,.677],[.584,.157,.021,.216],
  ])pen.box(x,.011,z,w,.012,d,p.blue);
  for(let i=0;i<5;i++){
    pen.pole(.131,.023,i*.108-.311,.051,.009,p.blue);
    pen.box(-.014,.018,-.192+i*.107,.31,.009,.017,p.ironBlue);
  }
  pen.box(.514,.019,-.411,.071,.028,.167,p.brass);
  pen.pole(.515,.041,-.389,.031,.147,p.walnut,{rx:Q});
}
