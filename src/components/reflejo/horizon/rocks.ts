import { berths } from './berths';
import { sea } from '../ground';
import { basin } from '../geography';
import { finish, limit, random, smooth, turn, type Point } from './batch';
import type { wash } from './wash';
import { Frame } from './frame';
import { shoreline, type Scenery } from './land';

const basalt = [0x696963,0x868479,0x998e7c,0x868682,0x998f80,0x868077,0x837868];

/** Irregular angular stones with eroded shoulders, wet sides and a single cleft cap. */
function boulder(f: Frame, next: () => number, width: number, height: number, depth: number, small: boolean) {
  const count=small?5:7;
  const bottom: Point[] = [], ribs: Point[]=[], top:Point[]=[];
  const ink=basalt[Math.floor(next()*basalt.length)];
  const drift=(next()-.5)*.51;
  const r=next()*turn;
  const pitch=(next()-.5)*.43;
  const cap:Point=[drift*width*.58,height*(.391+.11*next()),(next()-.5)*depth*.3];
  for(let i=0;i<count;i++) {
    const a=turn*(i+(next()-.5)*.19)/count+r;
    const dx=Math.cos(a)*width*(.337+.19*next()),dz=Math.sin(a)*depth*(.351+.165*next());
    const axis=height*(drift*dx/width+pitch*dz/depth);
    bottom.push(f.p(dx,-height*.63,dz));
    const k=.74+.27*next(), j=.38+.21*next();
    const x=dx*k+cap[0]*.37, z=dz*k+cap[2]*.31;
    const y=height*(.123+.16*next())+axis;
    ribs.push(f.p(x,y,z));
    top.push(f.p(cap[0]+j*(x-cap[0]),Math.max(y,cap[1]+axis*.79-(next()-.26)*height*.135),cap[2]+j*(z-cap[2])));
  }
  f.b.shoulder(bottom,ribs,top,f.p(...cap),ink);
}

/** Stone revetments soften the rectangular collision footprint without adding
 * inaccessible streets. The four main routes end at clean landing points. */
export function revetment(context: Scenery, edge:ReturnType<typeof wash>) {
  const { build, edges, compact }=context;
  const { east, west, south, north, x, z, w, d }=shoreline(edges);
  const slips=berths(edges);
  const runs: [number,number,number,number,number[]][]=[
    [x,north,Math.PI,2*w,[-65,-25,25,65]],
    [(west-basin.x)*.5,south,0,-basin.x-west,[-130,-basin.x]],
    [east,z,Math.PI*.5,2*d,[-31,12,62,81,85,89,93]],
    [west,z,-Math.PI*.5,2*d,[-31,12,62]],
    [(east+basin.x)*.5,south,0,east-basin.x,[130,basin.x]],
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
          const along = angle===0||side===0?p[0]:p[2];
          let margin=1;
          for(const lane of lanes) margin*=smooth(3.83,6.36, Math.abs(along-lane));
          for(const slip of slips) {
            if (slip.yaw===angle) margin*=smooth(4.79,7.23,Math.abs(along-(angle===0||side===0?slip.x:slip.z)));
          }
          return margin;
        };
        const apron=(u:number)=>{
          const corner=smooth(.74,.97,2*Math.abs(u)/width);
          const rock=.43+.42*Math.cos(u*.17+angle)+.21*Math.sin(u*.39+side)+.18*Math.cos(u*.059+side);
          return inlet(u)*(.16+corner*4.25+(angle===0?4.9:2.86)*limit(rock));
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
              const diameter=(1.18+1.47*next())*(j===0?1:.86);
              const offset=.62+Math.max(0,extent-.79)*j/count;
              const h=.81+next()*.89;
              const level=Math.min(-.46,sea+.18+(next()-.5)*.56+j*-.22);
              const size=Math.min(3.78,1.92+extent*.54);
              const place=f.at(u,level,offset,next()*.67-.32);
              edge.add(place.x,place.z,place.yaw,diameter,size,angle===0?1.:.674);
              if(j>0)batch.near(()=>boulder(place,next,diameter,h,size,true));
              else boulder(place,next,diameter,h,size,compact);
            }
          }
          u+=.97+.54*next()+(compact?.29:0);
        }
        for (const sign of [-1,1]) {
          const u=sign*width*.5;
          if(angle===0&&Math.abs(cx+u)<=basin.x+.5)continue;
          if(Math.abs(u-start)>.1&&Math.abs(u-end)>.1)continue;
          for(let j=0;j<(compact?9:17);j++){
            const offset=next()*4.21;
            const size=1.36+next()*1.97;
            const a=f.at(u+offset*sign,sea+next()*.24,.44+next()*4.41,next()*2.6);
            const h=1.22+next()*.86;
            edge.add(a.x,a.z,a.yaw,size,size*.87,.93);
            if(j>8)batch.near(()=>boulder(a,next,size,h,size*.87,compact));
            else boulder(a,next,size,h,size*.87,compact);
          }
        }
      });
      edge.finish();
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
