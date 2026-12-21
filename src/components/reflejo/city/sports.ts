import { Frame, Q, p, sides, type Paint } from './kit';
import { exhibit, marquee, post, railLight } from './letterpress';
import { merchandise } from '../vehicles';
import { shed } from './arcade';
import { stroke } from './masonry';

const blue:Paint=['steel','#1f3064'];
const red:Paint=['steel','#b93232'];
const white:Paint=['steel','#eceae2'];
const grass:Paint=['cloth','#22463b'];
const lime:Paint=['cloth','#cad13c'];
const id='zonasport';

function rack(f:Frame,s:number){
  const front=f.box(0,2.447,.066,2.953,4.871,.517,blue);
  const a=f.trimOn(front);
  for(let i=0;i<8;i++){
    a.box((i-3.5)*.352,2.442,.347,.19,4.792,.106,blue);
    a.box(-.981+.277*i,4.19,.401,.118,1.187,.092,i<5?red:p.ivory,{rz:-.343});
  }
  a.box(0,.419,.233,2.984,.834,.464,p.curb);
  a.box(0,.938,.294,2.991,.099,.441,red);
  exhibit(f.at(0,2.289,.517),id,s===1?1:0,2.553,1.559,blue);
}

function store(f:Frame){
  const d=9.9,w=19.8;
  shed(f.at(0,0,-4.95),w,d,4.95,p.zinc,blue);
  f.pave(0,-d*.5,w,d,p.maple,.092).map='cubierta';
  for(const s of sides){
    rack(f.at(8.352*s,0,0),s);
    const glass=f.box(s*4.52,2.052,.08,4.848,3.719,.112,p.mirror);
    const frame=f.trimOn(glass);
    frame.box(s*4.522,.291,.097,4.825,.542,.388,blue);
    for(const i of [-1,0,1])frame.box(s*4.521+i*2.351,2.041,.079,.114,3.803,.267,blue);
    frame.box(s*4.526,1.115,.151,4.767,.129,.039,p.white);
    frame.box(s*4.526,1.237,.151,4.767,.091,.039,red);
    const post=f.box(s*2.053,2.059,.086,.221,4.116,.349,blue);
    const spot=f.trimOn(post);
    spot.box(s*2.053,2.064,.272,.062,3.71,.067,p.light);
    const cap=f.box(s*4.903,3.973,.948,9.811,.186,2.078,blue);
    const trim=f.trimOn(cap);
    trim.box(s*4.931,3.959,1.978,9.923,.156,.208,red);
    trim.box(s*4.934,3.851,1.776,9.393,.043,.066,p.light);
    for(let i=0;i<6;i++)trim.box(s*(.339+i*1.854),3.833,.926,.073,.13,1.869,p.lead);
    railLight(f.at(0,4.558,-4.763+s*2.467),14.157,7);
    exhibit(f.at(s*6.376,2.561,-9.613),id,s<0?2:3,2.919,1.909,blue);
    const wall=f.box(s*13.583,2.844,-5.859,7.653,5.657,.462,blue);
    const padding=f.trimOn(wall);
    padding.box(s*13.584,5.573,-5.613,7.679,.156,.319,red);
    for(let i=-5;i<=5;i++)padding.box(s*13.582+.648*i,2.683,-5.567,.472,5.133,.154,blue);
    const wallCap=f.box(s*13.577,.091,-3.185,7.545,.151,5.443,p.paving,{fixed:true,solid:false});
    f.trimOn(wallCap).pave(s*13.577,-3.185,7.284,5.198,p.asphalt,.178);
  }
  const header=f.box(0,4.949,.247,19.818,1.98,.594,white);
  const liner=f.trimOn(header);
  for(const i of sides){
    liner.box(0,4.929+i*1.001,.356,19.873,.169,.727,i===1?blue:red);
    for(let j=0;j<4;j++)liner.box(i*(6.55+.681*j),4.944,.552,.327,1.611,.122,j===3?red:blue,{rz:-i*.391});
  }
  marquee(f.at(0,5.115,.703),id,'ZONA SPORT',11.991,2.414,blue,false);
  const scoreboard=f.at(-13.511,3.046,-5.299);
  scoreboard.sign(0,1.163,0,4.828,.689,'DESDE 1998',blue,p.ivory);
  scoreboard.sign(0,-.249,0,5.823,1.934,'15    ·    30',p.iron,p.brass);
  const panel=f.box(-13.612,.743,-5.356,6.273,1.315,.266,p.ironBlue);
  f.trimOn(panel).box(-13.612,1.361,-5.198,6.371,.079,.328,p.nickel);
  const board=f.box(13.517,2.592,-5.463,3.624,2.721,.257,p.ironBlue);
  const back=f.trimOn(board,'near');
  for(const i of sides)back.box(13.517+1.709*i,2.587,-5.449,.061,2.864,.321,p.lead);
  exhibit(f.at(13.517,2.592,-5.297),id,4,3.454,2.552,p.lead);
  merchandise(f,id);
}

function net(f:Frame){
  // The posts sit 914 mm outside the tramlines. Keeping the centre strap
  // a metre east of the public crossing leaves a clear way to the entrance.
  for(const s of sides){
    const support=f.pole(6.399*s,.698,0,.113,1.188,blue);
    const screw=f.trimOn(support);
    screw.pole(6.399*s,1.297,0,.152,.069,p.nickel);
    screw.pole(6.399*s,.201,0,.172,.158,p.lead);
    screw.pole(6.399*s,.983,.071,.091,.112,p.gold,{rx:Q});
    screw.box(6.399*s,.904,.129,.035,.158,.037,p.zinc);
    const x=3.195*s;
    const tape=f.box(x,1.113,0,6.409,.064,.037,p.linen,{rz:s*.0247});
    const mesh=f.trimOn(tape);
    mesh.box(x,.193,0,6.398,.036,.028,grass);
    for(let i=0;i<9;i++){
      const tx=s*(.362+i*.711),height=.829+.0169*i;
      mesh.box(tx,.188+height*.5,0,.711,height,.019,p.iron,{shape:'pickets'});
      mesh.box(x,.26+i*.093,.014,6.37,.011,.014,p.iron,{rz:i*s*.0025});
    }
    const ball=f.orb(x*.71,.211,s*1.264,.122,.123,.123,lime);
    f.trimOn(ball).pole(x*.71,.212,s*1.264,.127,.013,p.ivory,{rz:-.71});
  }
  f.box(0,.618,.022,.063,.916,.064,p.ivory);
}

function tennis(f:Frame){
  f.pave(0,0,30.837,15.913,['stone','#bd613b'],.147).map='corcho';
  f.pave(0,0,23.77,10.97,['stone','#b75b34'],.151).map='corcho';
  for(const s of sides){
    f.pave(11.885*s,0,.068,10.999,p.white,.156);
    f.pave(0,5.485*s,23.824,.061,p.white,.157);
    f.pave(0,4.115*s,23.821,.059,p.white,.157);
    f.pave(6.4*s,0,.061,8.231,p.white,.159);
    f.pave(11.731*s,0,.223,.057,p.white,.161);
    f.pave(14.866*s,0,.139,15.787,p.chalk,.154);
  }
  f.pave(0,0,12.815,.053,p.white,.161);
  net(f.at(0,0,0,1));
  const chair=f.at(0,0,-6.947);
  for(const s of sides){
    const leg=chair.box(s*.433,1.097,0,.071,1.969,.083,blue);
    const strut=chair.trimOn(leg);
    strut.box(s*.433,1.117,.426,.076,2.117,.079,blue,{rx:-.351});
    strut.box(s*.433,2.162,.237,.072,.571,.084,blue);
    strut.box(s*.433,2.457,.113,.067,.068,.547,blue);
  }
  for(let i=0;i<6;i++)chair.box(0,.319+.284*i,.734-.111*i,.834,.067,.126,p.lead);
  chair.box(0,2.135,0,.867,.122,.591,p.white);
  chair.box(0,2.329,-.279,.847,.399,.087,p.white);
  const shade=chair.box(0,3.563,.01,1.793,.211,1.521,grass,{rx:.113});
  const hood=chair.trimOn(shade);
  for(const s of sides)hood.box(s*.428,2.881,-.276,.057,1.554,.057,blue);
}

function stand(f:Frame){
  for(let i=0;i<6;i++){
    const step=f.box(0,.143*(i+1),-.663*i,15.773,.286*(i+1),.663,p.limestone,{tread:.286});
    const rows=f.trimOn(step);
    rows.box(0,.286*(i+1)-.012,-.663*i+.277,15.664,.019,.092,blue);
    if(i===2||i===4)for(let j=-5;j<=5;j++){
      if(j===0)continue;
      const chair=f.box(j*1.331,.286*(i+1)+.076,-.663*i,.473,.155,.497,j%2?blue:red);
      const shell=f.trimOn(chair);
      shell.box(j*1.331,.286*(i+1)+.302,-.663*i-.189,.483,.352,.079,j%2?blue:red,{rx:-.167});
    }
  }
  for(const s of sides){
    const lamp=f.pole(8.527*s,4.812,-2.337,.171,9.591,blue);
    const tower=f.trimOn(lamp);
    tower.pole(8.527*s,1.071,-2.337,.252,2.136,white);
    tower.box(8.527*s,9.143,-2.337,2.796,1.56,.223,p.iron);
    tower.box(8.527*s,9.898,-2.337,2.929,.142,.733,p.zinc);
    for(let j=-2;j<=2;j++)for(const r of sides)tower.pole(s*8.527+j*.543,9.143+r*.369,-2.139,.459,.262,p.light,{rx:Q});
  }
}

export function sportsCourt(f:Frame){
  f.business('cancha','Mirador','Cruza la pista de tierra batida hasta la tienda de deporte y sube a la grada para ver el saque.',id,0,5.61);
  const c=f.at(0,0,-8.707);
  c.pave(0,0,42,18.42,grass,.09).map='corcho';
  tennis(c.at(1.37,0,0));
  for(const s of sides)stand(c.at(s*17.331,0,0,-s));
  store(f.at(0,0,-19.01));
  post(f.at(-4.263,0,.79),id,'ZONA SPORT',2.597,1.949,blue,true);
  const baseline=f.at(-11.706,0,.237);
  const low=baseline.box(0,.732,0,8.794,1.333,.185,grass);
  baseline.trimOn(low).box(0,1.378,.04,8.863,.097,.197,p.white);
  for(const s of sides)baseline.pole(s*4.371,.819,0,.094,1.626,p.zinc);
  const panel=baseline.sign(0,.729,.149,6.991,1.053,'ZONA SPORT',blue,p.ivory);
  panel.brand=id;
  for(const s of sides)stroke(baseline.trimOn(low),3.398*s,.117,4.228*s,1.381,.116,.112,.046,red);
}
