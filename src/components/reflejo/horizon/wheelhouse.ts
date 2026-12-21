import { finish, turn, type Point } from './batch';
import { Frame } from './frame';
import { cable, lantern, marine, salt, steel, timber } from './hulls';

const brass=0xb08a4d, wood=0x9b5434, gloss=0xe0d4bc;

/** Life ring with four reflective strips, a loose grab line and supports.
 * All coordinates lie in a vertical plane just in front of the cabin. */
function ring(f:Frame,compact:boolean) {
  const count=compact?16:24;
  const r=.311;
  const points=(t:number,s:number,z:number):Point=>[s*Math.cos(t),s*Math.sin(t),z];
  for(let i=0;i<count;i++){
    const a=turn*i/count,b=turn*(i+1)/count;
    const c=i%(count/4)>0?0xef501f:salt;
    f.beam(points(a,r,0),points(b,r,0),.079,c,finish.enamel,.078,compact?5:7);
    if(!compact){
      const offset=(u:number)=>r+.065+.087*Math.sin(u*2)**2;
      f.beam(points(a,offset(a),0),points(b,offset(b),0),.012,0xcac0ad,finish.oak);
    }
  }
  for(const s of [-1,1]) {
    f.beam([.187*s,-.26,-.146],[.187*s,-.27,.065],.029,steel);
    f.beam([.187*s,-.27,.065],[.187*s,-.195,.078],.029,steel);
  }
}

/** A continuous deckhouse, narrowing at deck level. Real sloped glass
 * panels sit slightly inside the metal mullions, above the timber doors. */
export function wheelhouse(f:Frame,compact:boolean) {
  const lower=1.258,belt=2.166,top=3.494;
  const profile=(s:number):Point[]=>[
    [-.59,lower,1.455*s],[3.16,lower,1.455*s],
    [3.19,belt,1.455*s],[3.484,top,1.455*s],[-.59,top,1.455*s],
  ];
  const back=profile(-1),front=profile(1);
  for(let i=1;i<5;i++)
    f.quad(front[i],back[i],back[(i+1)%5],front[(i+1)%5],i===2?marine:gloss,finish.enamel,.69);
  for(const sign of [-1,1]){
    const p=f.at(1.37,1.3,1.455*sign,sign===1?0:Math.PI);
    const v=profile(sign);
    f.quad(v[0],v[1],v[2],[-.59,belt,v[0][2]],gloss,finish.enamel,.62);
    f.quad([-.59,belt,v[0][2]],v[2],v[3],v[4],gloss,finish.enamel);
    p.box(-1.348*sign,.99,.019,.948,1.904,.061,wood,finish.oak);
    p.panel(-1.348*sign,1.439,.056,.703,.695,0x293f47,finish.pilot);
    p.box(-1.348*sign,.984,.089,.836,.079,.063,wood,finish.oak);
    p.box(-1.348*sign,.541,.058,.696,.632,.033,timber,finish.oak);
    p.box(-1.348*sign,.157,.046,.832,.131,.091,timber,finish.oak);
    p.box(.642*sign,.844,.017,2.966,.091,.092,marine,finish.enamel);
    for(let i=0;i<3;i++){
      const window=p.at((i-.377)*.833*sign,1.524,.027);
      window.box(0,0,0,.801,1.09,.076,0x244047,finish.metal);
      window.panel(0,0,.041,.694,.939,0x325965,finish.pilot);
      window.box(0,.468,.057,.744,.061,.092,salt,finish.enamel);
      window.box(0,-.489,.067,.719,.056,.059,salt,finish.enamel);
    }
    const edge=f.at(0,0,sign*1.48);
    edge.beam([-1.,1.34,.348*sign],[-.87,3.54,.207*sign],.048,steel);
    edge.beam([-.85,3.54,.207*sign],[2.99,3.54,.207*sign],.048,steel);
    f.beam([3.17,belt,1.455*sign],[3.47,top,1.455*sign],.11,salt,finish.metal,.153,7);
    f.beam([3.16,lower,1.455*sign],[3.17,belt,1.455*sign],.11,salt,finish.metal,.11,7);
    ring(p.at(.839*sign,.516,.138),compact);
    f.b.near(()=>{
      const k=-1.349*sign;
      p.beam([k+.261*sign,.862,.114],[k+.426*sign,.862,.114],.031,brass);
      p.beam([k+.328*sign,.828,.064],[k+.328*sign,.828,.11],.042,brass);
      for(const r of [.44,1.04,1.55])p.box(k-.439*sign,r,.066,.094,.126,.041,brass,finish.metal);
      for(let j=0;j<4;j++)p.box(-.643*sign,.223+j*.122,.043,.402,.067,.068,0x5c6664,finish.metal);
      p.beam([-1.828*sign,.073,.131],[-1.828*sign,1.887,.151],.036,steel);
      p.beam([-.867*sign,.073,.131],[-.867*sign,1.887,.151],.036,steel);
    });
  }
  f.box(1.37,3.509,0,4.489,.168,3.447,marine,finish.enamel);
  f.box(1.37,3.609,0,4.522,.071,3.562,0x225d6e,finish.enamel);
  f.box(1.37,3.678,0,4.436,.093,3.51,salt,finish.enamel);
  // A three-piece raked windshield, including the central wiper.
  for(let i=-1;i<=1;i++) {
    const z=.913*i;
    f.quad([3.237,2.255,z-.393],[3.237,2.255,z+.393],
      [3.501,3.37,z+.393],[3.501,3.37,z-.393],0x2d4556,finish.pilot);
    f.beam([3.186,belt,z-.448],[3.506,top,z-.448],.06,salt,finish.enamel,.062,6);
    f.beam([3.23,2.167,z-.46],[3.23,2.167,z+.46],.073,salt,finish.enamel,.075,6);
    f.b.near(()=>{
      f.beam([3.537,3.38,z+.127],[3.372,2.739,z-.13],.017,cable);
      f.beam([3.295,2.482,z-.247],[3.434,2.984,z+.021],.019,cable);
    });
  }
  f.beam([3.186,belt,1.351],[3.506,top,1.351],.06,salt,finish.enamel,.062,6);
  f.box(3.21,1.8,0,.088,.464,1.135,0x224148,finish.enamel);
  f.box(3.274,1.8,0,.073,.36,1.044,0x1b2c2d,finish.pilot);
  // Spare inflated raft under a lashing, lifejackets and roof work lamps.
  f.beam([.397,4.079,-.48],[.397,4.079,.651],.29,salt,finish.enamel,.29,10,true);
  for(const s of [-1,1]) {
    f.beam([.397,4.079,.363*s],[.397,4.079,.363*s+.062],.307,steel,finish.metal,.307,10);
    f.beam([.397,3.709,.363*s],[.397,3.921,.363*s],.069,steel);
    f.box(3.317,3.769,.891*s,.193,.233,.264,steel,finish.metal);
    f.box(3.425,3.762,.891*s,.042,.154,.205,lantern,finish.bulb);
  }
}
