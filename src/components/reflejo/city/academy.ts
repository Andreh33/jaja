import { Frame, Q, p, sides, type Paint } from './kit';
import { exhibit, railLight } from './letterpress';
import { campusFacade, classroomBay, playYard } from './campus';
import { arc, stroke } from './masonry';
import { cypress } from './streets';

const id='colegio-santo-tomas';
const ivy:Paint=['steel','#173f2e'];
const green:Paint=['tile','#295336'];
const pea:Paint=['lime','#a8ac73'];

function pupil(f:Frame,seed:number){
  const top=f.box(0,.769,0,1.22,.082,.588,['lime','#cbcdac']);

  const metal=f.trimOn(top,'near');
  metal.box(0,.678,0,1.036,.123,.446,ivy);
  for(const s of sides){
    f.box(s*.508,.372,-.031,.057,.679,.069,ivy,{rx:-.123});
    metal.box(s*.508,.114,-.013,.071,.047,.623,ivy);
  }
  metal.box(.128,.824,-.076,.267,.023,.329,p.paper,{ry:.125});
  metal.box(.261,.841,.098,.222,.018,.018,p.red,{ry:-.137});
  const seat=f.box(0,.456,.535,.468,.096,.433,pea);

  const frame=f.trimOn(seat,'near');
  for(const s of sides){
    f.box(s*.18,.291,.517,.049,.399,.043,ivy);
    frame.box(s*.18,.317,.703,.046,.388,.043,ivy,{rx:.124});
    frame.box(s*.18,.632,.754,.04,.359,.04,ivy,{rx:.144});
  }
  frame.box(0,.818,.77,.453,.211,.072,seed%3?green:pea,{rx:.149});
}

function blackboard(f:Frame){
  const slate=f.box(0,2.228,.12,4.481,1.855,.175,green);
  const frame=f.trimOn(slate,'near');
  for(const i of sides){
    frame.box(0,2.228+i*.932,.161,4.535,.092,.225,p.oak);
    frame.box(i*2.251,2.247,.153,.081,1.913,.227,p.oak);
  }
  frame.box(0,1.291,.348,4.503,.065,.201,p.maple);
  frame.box(-.286,1.36,.349,.247,.057,.122,p.iron);
  for(const i of [-1,0,1])frame.box(1.116+.146*i,1.346,.335,.106,.027,.039,i===0?p.sun:p.ivory);
  // A chalk lesson in similar triangles and arcs.
  const chalk=frame.at(-1.379,2.014,.216);
  stroke(chalk,0,0,1.122,0,0,.021,.014,p.paper);
  stroke(chalk,0,0,0,1.019,0,.021,.014,p.paper);
  stroke(chalk,0,1.019,1.122,0,0,.021,.014,p.paper);
  stroke(chalk,0,0,.508,.584,0,.019,.014,p.sun);
  arc(chalk.at(0,0,0),.32,.32,.001,.02,.012,p.paper,6,0,Q);
  f.sign(1.137,2.534,.176,1.759,.439,'a² + b² = c²',green,p.ivory).serif=true;
}

function orrery(f:Frame){
  const plinth=f.pole(0,.271,0,2.284,.547,p.walnut);
  const a=f.trimOn(plinth,'near');
  for(const [w,y] of [[2.334,.115],[2.277,.429],[2.137,.593]])a.pole(0,y,0,w,.087,p.bronze);
  const table=f.pole(0,.832,0,3.911,.482,p.blue,{shape:'disc'});
  const top=f.trimOn(table,'near');
  top.pole(0,.936,0,4,.074,p.brass,{shape:'disc'});
  top.pole(0,1.083,0,3.847,.038,p.ironBlue,{shape:'disc'});
  f.pole(0,1.427,0,.093,.847,p.gold);
  f.orb(0,1.962,0,.736,.736,.736,p.light);
  const paint:Paint[]=[p.glass,p.coral,p.aqua,p.clay,p.sun,p.gold,p.mint,p.cobalt];
  for(let i=0;i<8;i++){
    const a=2.397*i,x=Math.cos(a),z=Math.sin(a),r=.634+i*.31,h=1.891-.058*i;
    const size=[.112,.141,.174,.116,.391,.338,.255,.212][i];
    const planet=f.orb(x*r,h,z*r,size,size,size,paint[i]);
    const arm=f.trimOn(planet,'near');
    arm.box(x*r*.5,h-.198,z*r*.5,.033,.036,r,p.brass,{ry:Q-a});
    arm.pole(x*r,h-.106,z*r,.022,.217,p.brass);
    if(i===5)arm.pole(x*r,h,z*r,.536,.017,p.cream,{rz:-.53});
    if(i<4)for(let j=0;j<20;j++){
      const theta=.2*Q*j;
      top.box(r*Math.sin(theta),1.109,r*Math.cos(theta),r*.319,.015,.013,p.brass,{ry:theta});
    }
  }
}

function classroom(f:Frame,science:boolean){
  const rear=f.box(0,2.293,-7.781,9.226,4.478,.284,p.dressed);
  const skirting=f.trimOn(rear,'near');
  skirting.box(0,.671,-7.59,9.224,1.342,.132,['tile','#bbb64f']);
  skirting.box(0,1.352,-7.587,9.224,.073,.193,p.maple);
  skirting.box(0,.147,-7.581,9.224,.295,.185,p.walnut);
  if(science){
    orrery(f.at(0,0,-.719));
    exhibit(f.at(0,2.343,-7.534),id,4,3.633,2.141,p.oak);
  }else{
    blackboard(f.at(0,0,-7.623));
    for(let i=-1;i<=1;i++)for(let j=0;j<3;j++)pupil(f.at(2.038*i,0,1.758-1.697*j),i+j);
  }
  for(const i of sides){
    const support=f.box(i*3.48,1.492,-7.169,1.688,2.986,.639,p.oak);
    const cases=f.trimOn(support,'near');
    for(let k=0;k<4;k++){
      const shelf=cases.at(i*3.48,.295+k*.656,-6.827);
      shelf.box(0,0,0,1.689,.089,.581,p.maple);
      for(let j=0;j<7;j++){
        const h=.314+.165*Math.abs(Math.sin(k*21.73+j*1.683));
        shelf.box((j-3)*.158-.133,h*.5+.042,.064,.142,h,.291,[p.blue,p.coral,p.chalk,green,p.walnut][(j+4*k)%5],{rz:j===6?-.211:0});
      }
    }
    const label=f.at(i*3.44,3.479,-7.502);
    label.sign(0,0,0,1.927,.43,i>0?'BIBLIOTECA':science?'CIENCIAS':'AULA  01',ivy,p.ivory).serif=true;
    railLight(f.at(0,4.275,i*3.019),6.282,4);
  }
}

export function academy(f:Frame){
  f.business('orbe','Mirador','Hay una clase de geometría en el aula de la izquierda y un planetario de latón en ciencias.','colegio-santo-tomas',0,10.06);
  const w=27.601,d=17.627;
  f.pave(0,-d*.5,w,d,p.paving,.092).map='plaza';
  f.pave(0,-d*.5,4.363,d,green,.107).map='azulejo';
  campusFacade(f);
  for(const s of sides){
    for(let j=0;j<2;j++)classroomBay(f.at(s*(7.689+4.133*j),0,0),4.131,s+2*j);
    const side=f.at(13.811*s,0,-d*.5,s);
    for(let j=0;j<4;j++)classroomBay(side.at((j-1.5)*d*.25,0,0),d*.25,4+j);
    for(let j=0;j<2;j++)classroomBay(f.at(s*(6.794+4.654*j),0,-d,2),4.664,s+2*j+9);
    const rear=f.box(3.399*s,2.179,-d,2.294,4.363,.464,p.cream);
    f.trimOn(rear,'near').box(3.392*s,.621,-d-.178,2.274,1.248,.323,green);
    const roof=f.box(s*6.913,7.974,-d*.5,13.826,.336,d,p.cornice);
    f.trimOn(roof,'near').box(s*6.911,8.118,-d*.5,13.826,.083,d+.437,p.limestone);
    f.box(s*6.913,4.469,-d*.5,13.822,.234,d,p.dressed);
    f.box(s*6.913,6.237,-d*.5,13.634,3.318,d-.186,p.cream);
    const hall=f.at(4.392*s,0,-d*.5,-s);
    for(const j of sides){
      const wall=hall.at(j*5.564,0,0);
      const barrier=wall.box(0,2.224,0,6.469,4.457,.271,p.dressed);
      const base=wall.trimOn(barrier,'near');
      base.box(0,.659,.093,6.468,1.321,.187,green);
      base.box(0,.21,.093,6.468,.237,.252,p.walnut);
      base.box(0,1.361,.118,6.468,.131,.215,p.maple);
      const slot=(s===1?2:0)+(j===1?1:0);
      exhibit(wall.at(0,2.498,.263),id,slot,slot?2.387:2.762,1.677,p.oak);
    }
    hall.box(0,3.874,0,4.738,1.039,.332,green);
    hall.sign(0,3.839,.236,3.729,.748,s<0?'AULA  01':'CIENCIAS',p.ivory,ivy).serif=true;
    hall.box(0,3.418,.227,4.936,.071,.168,p.brass);
    for(const j of sides){
      hall.box(j*2.319,1.711,.018,.229,3.428,.411,p.timber);
      hall.box(j*2.319,.561,.018,.381,1.126,.473,p.walnut);
    }
    classroom(f.at(9.074*s,0,-d*.5),s>0);
    cypress(f.at(s*11.863,0,2.587),6.867);
  }
  f.box(0,4.148,-d,4.796,.541,.494,p.limestone);
  for(const j of [-3.691,-8.163,-13.598])railLight(f.at(0,4.351,j),4.883,3);
  f.box(0,8.159,-d*.5,w+.253,.132,d+.293,p.paving);
  playYard(f.at(0,0,-23.736));
}
