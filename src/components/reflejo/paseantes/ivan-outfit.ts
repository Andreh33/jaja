import { joint, rest } from './rig';
import { phoneGrip } from './model-limbs';
import { fixed, side, type Pattern, type Section, type Vec } from './model-pattern';

const { sin, cos, abs, PI, max } = Math;
const navy = fixed(0x151e2f), rib = fixed(0x1e2839);
const cream = fixed(0xead8b9), cotton = fixed(0xdac6a6);
const skin = fixed(0xce936f, 1), silver = fixed(0xd0d5da, 4), black = fixed(0x141619, 6);
const stone = fixed(0x88846f), charcoal = fixed(0x1a1b1e);

// Pattern.bake skins the continuous high-detail strips at the elbow and
// knee. Lower detail keeps the two pieces separate with overlapping cuffs.
export function articulated(j: number, lower: Section[], upper: Section[]) {
  const offset = rest[j+1][1] - rest[j][1];
  return lower.map(([y,w,d,x,z]): Section => [y+offset,w,d,x,z]).concat(upper);
}

export function bareNeck(m: Pattern) {
  m.joint = joint.head;
  m.cut(skin, [[-.067,.064,.061,0,.011], [.012,.048,.053,0,.009],
    [.053,.049,.062,0,.014],[.092,.056,.063,0,.014]], m.count(15,8,5), 1,
    (p,a,k) => {
      const sinew=Math.exp(-((Math.abs(a-PI)-2.38+.175*k)**2)*13);
      if(m.near)p[2]-=.0032*sinew;
      return .93-.21*cos(a)-.135*k+.091*sinew;
    }, false);
}

// Alternating facets pick up small silver highlights without modelling
// separate rings at subpixel scale. The mid-distance chain is a smooth cord.
export function silverChain(m: Pattern, n: number, width: number, at: (t: number) => Vec) {
  const path: Vec[] = [], sizes: number[] = [];
  for (let i=0; i<=n; i++) {
    path.push(at(i/n));
    sizes.push(width*(m.near ? (i%2 ? .72 : 1.13) : 1.18));
  }
  m.cord(silver,path,sizes,m.near ? 4 : 3);
}

export function bareHand(m: Pattern, s: number, device=false) {
  m.joint = s < 0 ? joint.leftHand : joint.rightHand;
  if (!m.near) {
    m.cut(skin, [[-.158,.015,.025,-s*.014],[-.079,.023,.04],[.018,.021,.029]],m.far?4:6,.76);
    return;
  }
  m.cut(skin, [[-.098,.015,.032,-s*.002],[-.079,.021,.04],[-.041,.022,.04],
    [-.014,.02,.031],[.018,.024,.029]], 9,.78, (_,a) => .948+.052*sin(a)*s);
  if(device&&s>0){phoneGrip(m,skin);return}
  // Progressively curl the fingers from index to little finger. The thumb
  // projects forwards, leaving the back of the hand clear of the fingers.
  for (let i=0; i<4; i++) {
    const z=(i-1.5)*.0177, tip=[-.158,-.17,-.163,-.146][i];
    m.cord(skin, [[.003*s,-.084,z],[-.001*s,-.112,z*1.03],
      [-s*(.011+.002*i),tip+.014,z],[-s*(.019+.003*i),tip,z*.95]],
      [.0098,.009,.0079,.0057],5);
  }
  m.cord(skin, [[0,-.031,-.023],[-.014*s,-.051,-.041],[-.023*s,-.076,-.049],
    [-.029*s,-.094,-.043]], [.016,.014,.011,.0082],6);
}

function shirt(m: Pattern, light: boolean) {
  m.joint = joint.chest;
  const seams: Section[] = [
    [-.145,.18,.13],[-.129,.187,.134],[-.125,.184,.131],[-.097,.188,.132],
    [-.057,.18,.126],[-.025,.183,.126],[.012,.165,.122],[.05,.164,.119,0,.002],[.123,.171,.12],
    [.194,.18,.127,0,-.004],[.241,.185,.126,0,-.005],[.289,.195,.112],
    [.313,.197,.104,0,.004],[.34,.17,.092,0,.007],[.363,.11,.08,0,.009],
    [.372,.075,.069,0,.011],
  ];
  const rows=m.near ? seams : (m.far ? [0,9,12,15] : [0,4,7,10,12,13,15]).map(i=>seams[i]);
  m.cut(light?cream:navy,rows,m.count(24,12,7),.918,(p,a,k) => {
    const y=p[1], gather=max(0,1-abs(y+.054)*8), side=abs(sin(a));
    const tension=max(0,1-abs(y-.221)*7)*side;
    const wave=sin(7*a+4*y)+gather*sin(9*a-18*y)+.73*sin(13*a+8*y)+gather*sin(6*a+55*y)+
      1.7*tension*sin(5*abs(a)-y*38);
    if(light) {
      p[0]*=.966;
      p[1]+=.019*max(0,1-y*5);
    }
    if (m.near) {
      p[0]+=.0034*wave*sin(a);
      p[2]-=(.0032*wave+.0044*gather*sin(3*a+33*y))*cos(a);
      if (y<.036) p[1]+=.004*sin(3*a)+.0065*side*sin(4*a+26*y);
    }
    return (k===0?.73:.97)-.22*side**5+.088*wave-.22*max(0,(y-.32)*18)*max(0,cos(a));
  });
  if (m.far) return;
  m.cut(light?cotton:rib, [[.362,.094,.079,0,.01],[.367,.085,.077,0,.01],
    [.377,.073,.069,0,.01]],m.near?20:10,.95,(_,a,k)=>.75+.11*k-.07*cos(a));
  // The chain is tucked into the front neckline. Only its nape and sides
  // come out over the ribbing.
  if (m.near && !light) silverChain(m,36,.0033,t => {
    const a=1.02+4.24*t;
    return [.064*sin(a),.378-.022*cos(a),.01-.064*cos(a)];
  });
}

function watch(m: Pattern) {
  m.cut(black,[[-.239,.028,.034],[-.216,.029,.035]],m.near?12:7,.94,undefined,false);
  if (!m.near) return;
  m.cut(fixed(0x28282a,4),[[-.248,.0045,.014,-.03],[-.243,.006,.02,-.03],
    [-.212,.006,.02,-.03],[-.207,.0045,.014,-.03]],8,.32);
  m.cut(fixed(0x101a22,5),[[-.245,.001,.012,-.036],[-.241,.0015,.018,-.036],
    [-.214,.0015,.018,-.036],[-.21,.001,.012,-.036]],8,.31);
  m.cord(silver,[[-.038,-.234,.007],[-.038,-.227,0],[-.038,-.218,.008]],.0008,4);
  m.cord(black,[[-.03,-.218,.019],[-.03,-.218,.022]],.0033,6);
}

function arm(m: Pattern, s: number, light: boolean) {
  m.joint=s<0?joint.leftArm:joint.rightArm;
  const sleeve: Section[]=[
    [-.238,.073,.083,.005*s],[-.224,.073,.083,.005*s],[-.219,.071,.081,.005*s],
    [-.133,.069,.078],[-.071,.066,.079],[-.028,.065,.078,-.006*s],
    [.002,.058,.068,-.017*s],[.023,.048,.052,-.038*s],[.03,.034,.04,-.055*s],[.033,.022,.031,-.072*s],
  ];
  m.cut(light?cream:navy,m.near?sleeve:(m.far?[0,6]:[0,3,5,8]).map(i=>sleeve[i]),m.count(13,8,4),.943,
    (p,a,k) => {
      const pleat=sin(6*a-p[1]*9);
      if (light && p[1]<0) p[1]*=.823;
      if (m.near) {
        p[2]+=.0031*pleat;
        p[1]+=.006*sin(a)*s;
      }
      return (k?.94:.69)+.063*pleat-.17*max(0,-s*sin(a));
    });
  const upper: Section[]=[[-.322,.039,.043],[-.295,.039,.043,0,.004],
    [-.27,.043,.046],[light?-.174:-.215,.049,.051]];
  const lower: Section[]=[[-.255,.022,.027],[-.222,.025,.031],[-.172,.028,.034],
    [-.108,.036,.041],[-.069,.041,.046],[-.043,.042,.045],[.026,.036,.04]];
  if (m.near) {
    m.cut(skin,articulated(m.joint,lower.slice(0,-1),upper),14,.966,(_,a,k) =>
      (k===9?.66:.983)-.06*max(0,-s*sin(a)));
  } else m.cut(skin,[upper[0],upper[3]],m.far?4:7);
  m.joint=s<0?joint.leftForearm:joint.rightForearm;
  if (!m.near) m.cut(skin,m.far?[lower[0],lower[6]]:[lower[0],lower[4],lower[6]],m.far?4:7);
  if (!m.far && s<0 && !light) watch(m);
  if (m.near && s>0 && light) m.cut(black,[[-.229,.027,.033],[-.225,.027,.033]],14,1,undefined,false);
  if (m.near && s>0 && !light) silverChain(m,30,.003,t => {
    const a=t*2*PI;
    return [.026*sin(a),-.229+.006*cos(a),-.033*cos(a)];
  });
  bareHand(m,s,light);
}

type Outfit = 'ivan' | 'andres' | 'cristian' | 'luis';

function trainer(m: Pattern, s: number, light: boolean) {
  m.joint = s<0 ? joint.leftFoot : joint.rightFoot;
  const canvas = fixed(light ? 0xdfd8c8 : 0x202126);
  const suede = fixed(light ? 0xc1b59f : 0x111215,3);
  const rubber = fixed(light ? 0xe7e2d4 : 0x18181a,6);
  if (m.far) {
    m.cut(canvas,[[-.085,.058,.134,0,-.061],[-.027,.058,.119,0,-.05],[.033,.044,.059]],4,.54);
    return;
  }
  const sole: Section[]=[
    [-.085,.055,.123,0,-.059],[-.079,.059,.136,0,-.062],
    [-.063,.06,.139,0,-.063],[-.055,.058,.134,0,-.061],
  ];
  m.cut(rubber,m.near?sole:[sole[0],sole[3]],m.near?12:7,.651,(p,a,k) => {
    p[1]+=.008*max(0,cos(a))**7;
    return k ? .97 : .58;
  });
  const upper: Section[]=[
    [-.06,.058,.132,0,-.06],[-.043,.058,.127,0,-.058],[-.028,.056,.117,0,-.05],
    [-.019,.054,.096,0,-.036],[.008,.05,.077,0,-.014],[.032,.044,.056],
  ];
  m.cut(canvas,m.near?upper:[upper[0],upper[3],upper[5]],m.near?12:7,.76,(p,a) => {
    p[0]-=.004*s*max(0,cos(a));
    return .94+.07*sin(2*a);
  });
  if (!m.near) return;
  m.panel(suede,4,2,(u,v)=>[s*(.057-.004*v-.009*(2*u-1)**2),-.051+.021*v+.012*u,
    -.13+.153*u+.019*v],s<0);
  for (let i=0;i<4;i++) {
    const y=-.015+i*.009,z=-.129+i*.014;
    m.cord(rubber,[[-.026,y-.005,z],[0,y,z-.006],[.026,y-.005,z]],.0026,4);
  }
}

function leg(m: Pattern, s: number, who: Outfit) {
  const cargo=who==='ivan'||who==='andres', cloth=who==='ivan'?stone:charcoal;
  const shadow=fixed(who==='ivan'?0x756f5b:0x101115);
  m.joint=s<0?joint.leftThigh:joint.rightThigh;
  const top: Section[]=[
    [-.455,.066,.071],[-.424,.069,.077,0,-.005],[-.391,.066,.076],
    [-.354,.071,.081],[-.295,.077,.089],[-.213,.081,.099],
    [-.127,.086,.105],[-.058,.09,.112],[.032,.085,.104],
  ];
  const calf: Section[]=[
    [-.383,.05,.056],[-.364,.056,.059],[-.353,.059,.062],[-.337,.054,.058],
    [-.313,.061,.067],[-.224,.059,.063,0,.007],[-.142,.065,.076,0,.012],
    [-.101,.065,.073,0,.011],[-.061,.062,.07],[.035,.063,.071],
  ];
  const rows=m.near ? articulated(m.joint,calf.slice(0,-1),top)
    : (m.far?[0,8]:[0,4,6,8]).map(i=>top[i]);
  m.cut(cloth,rows,m.count(12,7,4),.892,(p,a,k) => {
    const fold=sin(5*a+11*p[1])+.57*sin(9*a+24*p[1]);
    // Let the inside seams reach the rise, then taper into the thigh.
    const rise=Math.min(1,max(0,(p[1]+.164)/.116))*max(0,-s*sin(a));
    p[0]-=.016*s*rise;
    p[2]-=.025*rise*Math.tanh(4*cos(a));
    if (m.near) {
      p[0]+=.0027*fold;
      p[1]+=.005*sin(a*2+p[1]*21);
      p[2]+=.0034*sin(a*3+13*p[1]);
    }
    return .964+.055*fold-.145*max(0,-s*sin(a))-(k?0:.09);
  });
  if (!m.far && cargo) {
    const x=.079*s;
    const pocket: Section[]=[[-.293,.012,.056,x],[-.283,.017,.066,x],
      [-.17,.017,.067,x],[-.142,.011,.062,x]];
    m.cut(cloth,m.near?pocket:[pocket[0],pocket[3]],m.near?8:4,.36);
    m.cut(shadow,[[-.187,.004,.065,s*.097],[-.144,.007,.067,s*.09]],m.near?8:4,.38);
    if (m.near) {
      m.cord(shadow,[[s*.096,-.285,-.029],[s*.097,-.19,-.029]],.0018,4);
      m.cord(shadow,[[s*.075,-.145,-.058],[s*.065,-.1,-.078],[s*.052,-.059,-.097]],.002,4);
    }
  } else if (!m.far && s<0 && who==='cristian') {
    const tape=fixed(0xd2d1cb);
    m.panel(tape,1,2,(u,v)=>[-.077-.005*v,-.284+.079*v,-.033+.01*u],true);
    if (m.near) for (let j=0;j<5;j++)
      m.cord(tape,[[-.082-.001*j,-.193+j*.018,-.033],[-.082-.001*j,-.19+j*.018,-.028],
        [-.082-.001*j,-.193+j*.018,-.023]],.0012,3);
  }
  if (!m.near) {
    m.joint=s<0?joint.leftShin:joint.rightShin;
    m.cut(cloth,m.far?[calf[0],calf[9]]:[calf[0],calf[6],calf[9]],m.far?4:7,.9);
  }
  trainer(m,s,who==='ivan'||who==='luis');
}

export function trousers(m: Pattern, who: Outfit) {
  m.joint=joint.hips;
  const hips: Section[]=[[-.071,.103,.06],[-.047,.149,.089,0,.008],
    [.006,.162,.109,0,.007],[.072,.154,.107],[.114,.149,.103]];
  m.cut(who==='ivan'?stone:charcoal,m.near?hips:[hips[0],hips[2],hips[4]],
    m.count(14,8,5),.878,(p,a,k) => {
      if (!k) p[1]+=.018*(1-abs(sin(a)));
      return k?.941:.73;
    });
  for (const s of side) leg(m,s,who);
}

function shortSleeves(m: Pattern, light: boolean) {
  shirt(m,light);
  bareNeck(m);
  for (const s of side) arm(m,s,light);
  trousers(m,light?'luis':'ivan');
}

export function ivanOutfit(m: Pattern) { shortSleeves(m,false); }
export function luisOutfit(m: Pattern) { shortSleeves(m,true); }
