import { sea } from '../ground';
import { finish, tinted, type Point } from './batch';
import { Frame } from './frame';
import { shoreline, type Edge, type Scenery } from './land';
import { mooringBit } from './skiff';

export const floatLine = -.408;
export const offset = 2.826;
const step = .192;
const cleat = 1.612;
const span = 2.384;
export const fasts:Point[]=[[-span,floatLine+.069,cleat],[span,floatLine+.069,cleat]];

/** Set out the inclined jetties before laying the revetment. Leave the landings
 * clear, as well as an extra metre for heave and the overhang of the outboards. */
export function berths(edges:Edge) {
  const { north,west,south,x,z }=shoreline(edges);
  return [
    { name:'Cabotaje', x:x-8, z:north, yaw:Math.PI, paint:0x126870 },
    { name:'La brisa', x:x+37, z:north, yaw:Math.PI, paint:0xad5034 },
    { name:'Nácar', x:west, z:z+6, yaw:-Math.PI*.5, paint:0xd9cfaf },
    { name:'Rocío', x:west, z:south-11.4, yaw:-Math.PI*.5, paint:0x1f5666 },
  ];
}

function coil(f:Frame) {
  const ink=0xc4a279;
  let p:Point=[.039,.016,0];
  for(let i=1;i<=53;i++){
    const t=i*.651, r=.039+i*.00261;
    const q:Point=[Math.cos(t)*r,.015,Math.sin(t)*r*.82];
    f.beam(p,q,.012,ink,finish.oak,.012,4);
    p=q;
  }
  f.beam(p,[-.264,.015,-.144],.012,ink,finish.oak);
  f.beam([-.264,.015,-.144],[-.61,.015,-.065],.012,ink,finish.oak);
}

export function jetties(context:Scenery) {
  const {compact,build}=context;
  for(const [key,berth] of berths(context.edges).entries()) {
    build('Pantalán · '+berth.name,b=>{
      const f=new Frame(b,berth.x,floatLine,berth.z,berth.yaw);
      // The boards stop outside the walkable quay. Two staggered treads
      // account for the difference between quay height and freeboard.
      f.box(0,-.116,1.,5.81,.124,1.58,0x382d24,finish.oak);
      for(let i=0;i<8;i++){
        const tone=tinted(0x986e4a,.88+.17*Math.sin(i*12.037+key));
        f.box(0,-.034,.318+i*step,5.756,.067,step-.008,tone,finish.oak);
      }
      f.box(0,-.091,1.799,5.88,.159,.088,0x76513a,finish.oak);
      f.box(0,-.127,1.845,5.875,.079,.047,0x2e3332,finish.metal);
      const side=key%2?1:-1;
      const middle=f.at(.89*side,0,0);
      for(let i=0;i<2;i++) {
        const y=.068+i*.129;
        middle.box(0,y,.411-i*.087,1.284,.128,.462-i*.134,0x75513c,finish.oak);
        middle.box(0,y+.054,.542-i*.147,1.33,.047,.259,0xab8764,finish.oak);
      }
      for(const sign of [-1,1]) {
        const x=sign*2.792;
        for(const z of [.411,1.644]){
          const g=f.at(x,0,z);
          g.beam([0,sea-floatLine-.42,0],[0,.303,0],.106,0x61513b,finish.oak,.092,9,true);
          g.beam([0,.239,0],[0,.323,0],.103,0x46514f,finish.metal,.103,9,true);
          g.beam([0,.323,0],[0,.351,0],.101,0x777e70,finish.metal,.013,9,true);
          b.near(()=>{
            g.beam([0,.047,0],[0,.076,0],.105,0x343936,finish.metal,.105,9,true);
            g.beam([0,-.342,0],[0,-.19,0],.108,0x343936,finish.metal,.108,9);
          });
        }
        f.box(sign*span,.008,cleat,.268,.017,.127,0x494945,finish.metal);
        mooringBit(f,sign*span,.011,cleat,1.17);
      }
      b.near(()=>{
        for(let i=0;i<8;i++)for(const x of [-2.64,-.63,1.72,2.64]) {
          const g=f.at(x,0,.319+i*step);
          g.beam([0,-.007,0],[0,.002,0],.013,0x584838,finish.metal,.013,5,true);
        }
        if(!compact&&key%2===0)coil(f.at(-2.01,0,1.179,.38));
      });
    });
  }
}
