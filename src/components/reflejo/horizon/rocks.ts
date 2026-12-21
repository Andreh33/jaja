import { sea } from '../ground';
import { finish, limit, random, smooth, tinted, turn, type Point } from './batch';
import { Frame } from './frame';
import { shoreline, type Scenery } from './land';

const basalt = [0x514f47,0x64625c,0x7d776d,0x787777,0x827c6c,0x6a6b63,0x766c61];

/** Irregular angular stones with eroded shoulders, wet sides and a single cleft cap. */
function boulder(f: Frame, next: () => number, width: number, height: number, depth: number, small: boolean) {
  const count=small?5:7;
  const bottom: Point[] = [];
  const top: Point[] = [];
  const ink=basalt[Math.floor(next()*basalt.length)];
  const drift=(next()-.5)*.51;
  const r=next()*turn;
  for(let i=0;i<count;i++) {
    const a=turn*(i+(next()-.5)*.17)/count+r;
    const dx=Math.cos(a)*width*(.32+.18*next()),dz=Math.sin(a)*depth*(.35+.15*next());
    bottom.push([dx,-height*.57,dz]);
    top.push([dx*(.55+.47*next())+drift*width*.43,height*(.14+.24*next()+drift*dx/width),dz*(.46+.47*next())]);
  }
  const cap:Point=[drift*width,height*(.48+.1*next()),(next()-.5)*depth*.3];
  for(let i=0;i<count;i++) {
    const j=(i+1)%count;
    f.quad(bottom[i],bottom[j],top[j],top[i],ink,finish.basalt,.31);
    f.tri(top[i],top[j],cap,tinted(ink,.91+.19*next()),finish.basalt);
  }
}

/** Stone revetments soften the rectangular collision footprint without adding
 * inaccessible streets. The four main routes end at clean landing points. */
export function revetment(context: Scenery) {
  const { build, edges, compact }=context;
  const { east, west, south, north, x, z, w, d }=shoreline(edges);
  const runs: [number,number,number,number,number[]][]=[
    [x,north,Math.PI,2*w,[-65,-25,25,65]],
    [x,south,0,2*w,[0]],
    [east,z,Math.PI*.5,2*d,[-31,12,62]],
    [west,z,-Math.PI*.5,2*d,[-31,12,62]],
  ];
  for (let side=0;side<runs.length;side++) {
    const [cx,cz,angle,width,lanes] = runs[side];
    const parts=Math.ceil(width/91);
    for(let section=0;section<parts;section++) {
      const next=random(300754+side*321+section*19);
      const n=width/parts;
      const start=n*section-width*.5;
      const end=start+n;
      build('Escollera · '+side+' · '+section, batch=>{
        const f=new Frame(batch,cx,0,cz,angle);
        const inlet=(u:number)=>{
          const p=f.p(u,0,0);
          const along = side<2?p[0]:p[2];
          let margin=1;
          for(const lane of lanes) margin*=smooth(3.83,6.36, Math.abs(along-lane));
          return margin;
        };
        const apron=(u:number)=>{
          const corner=smooth(.74,.97,2*Math.abs(u)/width);
          const rock=.43+.42*Math.cos(u*.17+angle)+.21*Math.sin(u*.39+side)+.18*Math.cos(u*.059+side);
          return inlet(u)*(.16+corner*4.25+(side===1?4.9:2.86)*limit(rock));
        };
        // Damp masonry under the walk and the mouldings of the seawall.
        const wall=f.at((start+end)*.5,-.88,0);
        wall.panel(0,0,.059,n,1.63,0x776c59,finish.masonry,.34);
        wall.box(0,.761,.094,n,.197,.16,0xbeae91,finish.masonry);
        wall.panel(0,-.013,.071,n,.47,0x4c5545,finish.masonry,.24);
        for(let i=start+.78;i<end;i+=7.27) {
          if(apron(i)>1.24 || inlet(i)<.6)continue;
          f.box(i,-.63,.118,.41,1.07,.21,0x343936,finish.metal);
          f.box(i,-.65,.245,.21,1.09,.12,0x1d2c2d,finish.metal);
        }
        let u=start;
        while(u<end) {
          const extent=apron(u);
          if(extent>.47) {
            const count=1+(extent>2.91?1:0)+(extent>5.6&&!compact?1:0);
            for (let j=0;j<count;j++) {
              const diameter=(1.34+.95*next())*(j===0?1:.81);
              const offset=.62+Math.max(0,extent-.79)*j/count;
              const h=.91+next()*.91;
              const level=Math.min(-.46,sea+.18+(next()-.5)*.56+j*-.22);
              boulder(f.at(u,level,offset,next()*.54),next,diameter,h,Math.min(3.78,1.92+extent*.54),compact || j>0);
            }
          }
          u+=.97+.54*next()+(compact?.29:0);
        }
        for (const sign of [-1,1]) {
          const u=sign*width*.5;
          if(Math.abs(u-start)>.1&&Math.abs(u-end)>.1)continue;
          for(let j=0;j<(compact?9:17);j++){
            const offset=next()*4.21;
            const size=1.36+next()*1.97;
            boulder(f.at(u+offset*sign,sea+next()*.24,.44+next()*4.41,next()*2.6),next,size,1.26+next()*.98,size*.87,compact);
          }
        }
      });
    }
  }
}

export function shoals(context: Scenery) {
  const { build, edges, compact }=context;
  const { east, west, north, south }=edges;
  // Outlying spits point to the entrance instead of mirroring one another.
  for(const sign of [-1,1]) {
    const start=sign===1?east+45:west-48;
    const next=random(4582+sign*192);
    build(sign===1?'Punta de la Piedra':'Boca de la Ría',b=>{
      const g = new Frame(b,start,sea,south+(sign===1?-6:6),sign===1?-.86:.58);
      const length=sign===1?56:35.8;
      const step=compact?1.86:1.04;
      for(let i=-1;i<length;i+=step) {
        const rise=smooth(length,length*.75,i);
        const half=2.61+rise*.91;
        for(const side of [-.84,.12,.87]) {
          const p=i+next()*.67;
          const h=1.1+rise*1.14+next()*.67;
          const x=half*side;
          boulder(g.at(x,.36-Math.abs(x)*.23,p,next()*turn),next,3.8,h,3.53,compact);
        }
      }
      g.box(0,.68,length*.485,2.52,1.63,length,0x786c5b,finish.masonry,.34);
      const head=g.at(0,0,length-1.6);
      head.beam([0,-1.34,0],[0,2.01,0],2.34,0x8f8475,finish.masonry,2.21,12,true);
      head.beam([0,2.,0],[0,2.34,0],2.32,0xc0ad8e,finish.masonry,2.32,12,true);
      const beacon=sign===1?0x289461:0xbc4432;
      for(let i=0;i<4;i++) head.beam([0,2.28+i*1.14,0],[0,3.42+i*1.14,0],1.01-i*.086,i%2?beacon:0xf1dfc2,finish.metal,.924-i*.086,12,true);
      head.beam([0,6.84,0],[0,6.98,0],1.15,0x433e38,finish.metal,1.15,12,true);
      head.beam([0,6.98,0],[0,7.88,0],.37,beacon,finish.bulb,.37,8,true);
      head.beam([0,7.88,0],[0,8.29,0],.61,0x403c37,finish.metal,.07,8,true);
    });
  }
  build('Roca de la aduana', batch=>{
    const f = new Frame(batch,west-36,0,north-28,.2);
    const next=random(8587);
    for(let i=0;i<48;i++) {
      const scale=3+next()*6;
      boulder(f.at((next()-.5)*13,1.07+next()*3,(next()-.5)*14,next()*turn),next,scale,scale,scale*.79,compact);
    }
  });
}
