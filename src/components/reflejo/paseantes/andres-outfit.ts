import { joint } from './rig';
import { fixed, side, type Pattern, type Section, type Vec } from './model-pattern';
import { articulated, bareHand, bareNeck, silverChain, trousers } from './ivan-outfit';

const { sin, cos, abs, max, min }=Math;
const black=fixed(0x161719), knits=fixed(0x1e1f21), piping=fixed(0x303033);
const tape=fixed(0x474648), chalk=fixed(0xe4e0d9);
const matte=fixed(0x101114,6), nickel=fixed(0x878a8b,4);

// Both jersey cuts use this profile, with extra ease at the sides of the
// pullover. Sample it again where the zipper, trims and pocket meet the knit.
export function sweatshirt(m: Pattern, pullover: boolean) {
  m.joint = joint.chest;
  const seams: Section[]=[
    [-.162,.181,.132],[-.118,.184,.132],[-.107,.194,.138],[-.087,.195,.143],
    [-.056,.186,.131],[-.03,.187,.134],[.024,.175,.119],[.089,.175,.12],
    [.15,.18,.123],[.216,.188,.127,0,-.004],[.268,.195,.119,0,-.003],
    [.309,.202,.104,0,.003],[.333,.181,.099,0,.007],[.357,.123,.082,0,.01],
    [.375,.082,.073,0,.011],
  ];
  if(pullover) for(const row of seams) {
    row[1]*=1.054;
    row[2]*=1.046;
  }
  const rows=m.near?seams:(m.far?[0,3,11,14]:[0,2,6,9,11,12,14]).map(i=>seams[i]);
  function fold(a: number, y: number) {
    const gather=max(0,1-abs(y+.036)*6);
    const tension=max(0,1-abs(y-.235)*6.8)*abs(sin(a));
    return .002*sin(6*a+8*y)+gather*.005*sin(9*a+13*y)+.0023*sin(13*a+19*y)+
      .005*gather*sin(7*a+43*y)+.007*tension*sin(4*abs(a)-y*37);
  }
  m.cut(black,rows,m.count(21,12,7),.93,(p,a,k) => {
    const pull=m.near?fold(a,p[1]):0;
    p[2]-=pull*cos(a);
    return (k===0?.68:.97)-.22*sin(a)**6+.036*sin(6*a)+pull*19;
  });
  return (x: number,y: number,pad=.005): Vec => {
    let i=1;
    while(i<rows.length-1 && y>rows[i][0]) i++;
    const [a,b]=[rows[i-1],rows[i]];
    const t=max(0,min(1,(y-a[0])/(b[0]-a[0])));
    const w=a[1]*(1-t)+b[1]*t, d=a[2]*(1-t)+b[2]*t;
    const z=(a[4]??0)*(1-t)+(b[4]??0)*t;
    const u=min(.999,abs(x/w)**(1/.93));
    const angle=Math.sign(x)*Math.asin(u);
    return [x,y,z-d*(1-u*u)**.465-(m.near?fold(angle,y)*cos(angle):0)-pad];
  };
}
type Front = ReturnType<typeof sweatshirt>;

function zipper(m: Pattern, front: Front) {
  const segments=m.near?16:6;
  m.panel(matte,1,segments,(u,v)=>front((u-.5)*.021,-.16+.535*v));
  if(!m.near)return;
  // A highlighted row of teeth and a tab lying over the front edge.
  const teeth: Vec[]=[];
  for(let i=0;i<=28;i++) teeth.push(front((i%2-.5)*.002,-.16+i*.535/28,.008));
  m.cord(piping,teeth,.0022,3);
  m.cord(nickel,[front(.002,.371,.014),front(-.007,.341,.015)],[.005,.004],5);
  for(const s of side) {
    const line: Vec[]=[];
    for(let i=0;i<=6;i++) line.push(front(s*(.139+.027*i/6),-.111+i*.135/6,.004));
    m.cord(matte,line,.0033,4);
    m.cord(matte,[line[0],front(s*.153,-.145,.01)],.0035,3);
  }
}

function chestTape(m: Pattern, front: Front) {
  const tones=[tape,tape,chalk,tape];
  for(const s of side) {
    // The four stripes end either side of the zip. The reflective stripe
    // remains legible from a distance when the charcoal ones merge.
    for(let i=0;i<tones.length;i++) {
      if(m.far && i!==2)continue;
      m.panel(tones[i],m.count(6,4,2),1,(u,v) =>
        front(s*(.028+.144*u),.128+i*.024+.063*u+.014*v,.005),s<0);
    }
    if(!m.near)continue;
    m.cord(piping,[front(s*.176,.25),front(s*.154,.31),front(s*.094,.353)],.0016,4);
  }
}

function hood(m: Pattern, front: Front) {
  // A flattened hood slumps between the shoulders. The lip rolls over
  // a darker inside band and joins the raised collar at the nape.
  const drape: Section[]=[
    [.207,.055,.026,0,.116],[.224,.101,.042,0,.111],[.271,.132,.066,0,.098],
    [.338,.143,.078,0,.084],[.362,.137,.072,0,.091],[.38,.123,.046,0,.088],
    [.406,.103,.042,0,.074],
  ];
  const rows=m.near?drape:(m.far?[0,3,6]:[0,2,4,6]).map(i=>drape[i]);
  m.cut(knits,rows,m.count(12,7,5),.88,(p,a,k)=>{
    const valley=max(0,-cos(a))**4;
    p[1]-=valley*(k===0?.002:.032);
    p[2]+=.009*sin(5*a+4*p[1]);
    return .95-.36*valley-.058*sin(6*a);
  });
  if(m.far)return;
  m.cut(black,[[.349,.114,.089,0,.013],[.384,.104,.09,0,.012],[.413,.087,.086,0,.01]],
    m.near?14:8,.95,(p,a) => {
      p[1]-=.028*max(0,cos(a));
      return .907+.085*cos(6*a);
    },false);
  if(m.near) for(const s of side) {
    const tie: Vec=[s*.073,.37,-.061];
    m.cord(matte,[tie,[s*.105,.376,-.068],[s*.121,.362,-.074],
      [s*.115,.349,-.078],[s*.089,.354,-.068],tie],.0018,4);
    m.cord(piping,[[s*.069,.373,-.062],[s*.082,.37,-.063]],.0078,6);
  }
  silverChain(m,m.near?32:10,.0029,t => {
    const u=2*t-1;
    if(abs(u)>.89) return [u*.074,.386-(abs(u)-.89)*.112,-.064+(abs(u)-.89)*.31];
    return front(u*.074,.291+.116*u*u,.015);
  });
}

function arrows(m: Pattern,s: number, sleeve: Section[]) {
  // Chevrons wrap the outside of each short shoulder panel.
  for(let i=0;i<4;i++) {
    if(m.far && i%2)continue;
    m.panel(chalk,m.near?4:2,1,(u,v) => {
      const t=2*u-1;
      const y=-.099-i*.041+.024*abs(t)+.019*v;
      const k=sleeve.findIndex(row=>row[0]>=y);
      const a=sleeve[k-1], b=sleeve[k], f=(y-a[0])/(b[0]-a[0]);
      const w=a[1]*(1-f)+b[1]*f, d=a[2]*(1-f)+b[2]*f;
      const z=.05*t;
      const u0=abs(z/d)**(1/.94);
      const x=(a[3]??0)*(1-f)+(b[3]??0)*f;
      return [x+s*(w*(1-u0*u0)**.47+.0028),y,z];
    },s<0);
  }
}

export function longSleeve(m: Pattern, s: number, pullover: boolean) {
  m.joint=s<0?joint.leftArm:joint.rightArm;
  const upper: Section[]=[
    [-.331,.065,.07],[-.303,.063,.071,0,.006],[-.275,.068,.074],
    [-.248,.064,.071],[-.216,.069,.077],[-.125,.069,.081],
    [-.049,.073,.082,-.005*s],[-.004,.063,.072,-.018*s],
    [.018,.052,.059,-.041*s],[.027,.049,.048,-.057*s],[.032,.032,.039,-.069*s],
  ];
  const hem=pullover && s<0 ? -.198 : -.246;
  const lower: Section[]=[
    [hem,.032,.039],[hem+.037,.036,.043],[hem+.046,.049,.054],
    [-.142,.052,.059],[-.119,.05,.056],[-.094,.06,.065],
    [-.078,.056,.063],[-.056,.063,.066],[.036,.063,.071],
  ];
  const rows=m.near?articulated(m.joint,lower.slice(0,-1),upper)
    :(m.far?[0,7]:[0,4,6,9]).map(i=>upper[i]);
  m.cut(black,rows,m.count(11,7,4),.94,(p,a,k)=>{
    const ripple=sin(a*5+19*p[1]);
    if(m.near){
      p[1]+=.0048*sin(a*2+21*p[1]);
      p[2]-=.003*ripple;
    }
    return (k<2?.83:.987)-.16*max(0,-s*sin(a))+.065*ripple;
  });
  if(!pullover) arrows(m,s,rows);
  m.joint=s<0?joint.leftForearm:joint.rightForearm;
  if(!m.near) m.cut(black,m.far?[lower[0],lower[8]]:[lower[0],lower[3],lower[8]],m.far?4:7,.93);
  if(m.near)m.cut(knits,[[hem-.004,.033,.04],[hem+.033,.037,.044]],10,.94,undefined,false);
  if(pullover && s<0) m.cut(fixed(0xce936f,1),[[-.257,.024,.029],[-.18,.03,.033]],m.count(10,6,4));
  bareHand(m,s,!pullover);
}

export function andresOutfit(m: Pattern) {
  const front=sweatshirt(m,false);
  zipper(m,front);
  chestTape(m,front);
  hood(m,front);
  bareNeck(m);
  for (const s of side) longSleeve(m,s,false);
  trousers(m,'andres');
}
