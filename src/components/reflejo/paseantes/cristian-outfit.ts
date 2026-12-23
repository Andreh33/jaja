import { joint } from './rig';
import { fixed, side, type Pattern, type Vec } from './model-pattern';
import { trousers } from './ivan-outfit';
import { longSleeve, sweatshirt } from './andres-outfit';

const fleece=fixed(0x191a1c), binding=fixed(0x242529), cord=fixed(0x0e0e0e);
const red=fixed(0xc22928,6), bezel=fixed(0x161719,4), lcd=fixed(0x29342f,5);

function pocket(m: Pattern, front: ReturnType<typeof sweatshirt>) {
  const edge=(u: number,v: number): Vec => {
    const w=.127-.036*v*v;
    return front((2*u-1)*w,-.093+.138*v,.008+.005*Math.sin(v*Math.PI));
  };
  m.panel(fleece,m.near?10:4,m.near?6:2,edge);
  if(!m.near)return;
  m.cord(binding,Array.from({length:11},(_,i)=>edge(i/10,1)),.0025,4);
  for(const s of side) {
    // Folded edges cast a narrow lip over the two slanted openings.
    const u=s<0?0:1;
    const seam=Array.from({length:7},(_,i)=>edge(u,i/6));
    m.cord(cord,seam,.0047,4);
    m.cord(binding,seam.map(([x,y,z])=>[x-.004*s,y,z-.002]),.0037,4);
  }
}

function strings(m: Pattern, front: ReturnType<typeof sweatshirt>) {
  for(const s of side) {
    const path: Vec[]=[];
    const n=m.near?12:5;
    for(let i=0;i<=n;i++) {
      const t=i/n;
      const x=s*(.049+.008*Math.sin(3*t+s*.46));
      path.push(front(x,.375-t*(.274-.012*s),.007));
    }
    const [x,y,z]=path[n];
    m.cord(cord,path,.0035,m.near?5:3);
    if(!m.near)continue;
    m.cord(fixed(0x343638,4),[[x,y,z],[x,y-.017,z]],.0043,6);
    m.oval(binding,path[0],[.007,.007,.004],6,3);
  }
}

function sportsWatch(m: Pattern) {
  m.joint=joint.leftForearm;
  m.cut(red,[[-.242,.029,.035],[-.21,.031,.037]],m.near?14:7,.94,undefined,false);
  if(!m.near)return;
  m.cut(red,[[-.252,.006,.02,-.032],[-.246,.009,.025,-.032],
    [-.206,.009,.025,-.032],[-.2,.006,.02,-.032]],8,.3);
  m.cut(bezel,[[-.249,.003,.018,-.04],[-.245,.004,.023,-.04],
    [-.207,.004,.023,-.04],[-.203,.003,.018,-.04]],8,.29);
  m.cut(lcd,[[-.242,.001,.017,-.044],[-.21,.001,.017,-.044]],8,.3);
  for(const s of side) {
    m.cord(bezel,[[-.035,-.226+s*.011,.024],[-.035,-.226+s*.011,.027]],.0033,5);
    m.cord(red,[[-.0455,-.226+s*.008,-.01],[-.0455,-.226+s*.008,.01]],.001,4);
  }
}

export function cristianOutfit(m: Pattern) {
  const front=sweatshirt(m,true);
  if (!m.far) {
    pocket(m,front);
    strings(m,front);
  }
  for(const s of side)longSleeve(m,s,true);
  if(!m.far)sportsWatch(m);
  trousers(m,'cristian');
}
