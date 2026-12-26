import type { Yard } from './puebla';
import type { Box, Site } from './linderos';
import { bark, stone, tile, timber, wild, zinc } from './avenidas-acabados';
import { inlay } from './firme-local';
import type { Pair } from './parques-plano';

// The planted island follows the two one-way carriageways of León XIII.
// The transverse paths follow the breaks visible in the PNOA orthophoto.
// Trees, benches and the bicycle belong to this recreation.
const origin:Pair=[2529.35,707],yaw=.08;
const c=Math.cos(yaw),s=Math.sin(yaw);
const width=5.26,length=42;
const floor=.094;
export function walkGrade(x:number,z:number){
  const u=x-origin[0],v=z-origin[1];
  if(Math.abs(u)>9||Math.abs(v)>43)return;
  if(Math.abs(u*c-v*s)<=width && Math.abs(u*s+v*c)<=length)return floor;
}
const trees:Pair[]=[[-3.61,-38.7],[3.62,-35.7],[3.52,-27.9],[-3.71,-16.5],
  [3.52,-14.4],[-3.72,-6.32],[3.58,-4.7],[-3.55,5.1],[3.72,10.3],
  [-3.6,15.77],[3.61,25.9],[-3.77,29.67],[-3.61,36.1],[3.51,37.31]];
const seats:Pair[]=[[2.59,-32.1],[-2.59,-11.34],[2.59,14.4],[-2.59,32.96]];
const cycle:Pair=[-3.413,-6.38];
const blocks:Box[]=[
  ...trees.map(([x,z]):Box=>[x,1.66,z,.35,3.32,.35,0x714833]),
  ...seats.map(([x,z]):Box=>[x,.56,z,.49,.94,1.74,0x815130]),
  [cycle[0],.65,cycle[1],.32,1.12,1.66,0x366857],
];
type Point=[number,number,number];

function bicycle(f:Yard,mobile:boolean){
  const black=0x232524,steel=0xa7a39a,frame=0x21736c,leather=0x613720;
  const point=(u:number,y:number,v=0):Point=>[v-y*.115,y+floor,u];
  const n=mobile?16:24;
  for(const z of [-.533,.533]){
    const hub=point(z,.34);
    const rim=(i:number)=>point(z+.322*Math.cos(2*Math.PI*i/n),.34+.322*Math.sin(2*Math.PI*i/n));
    for(let i=0;i<n;i++){
      f.rod(rim(i),rim(i+1),.023,black,0,.023,5);
      if(i%2===0)f.rod(hub,rim(i),.0042,steel,zinc,.0042,3);
    }
    f.rod(point(z,.34,-.063),point(z,.34,.063),.022,steel,zinc);
  }
  const crank=point(-.129,.305),saddle=point(-.288,.88),bridge=point(.39,.788),rear=point(-.533,.34);
  f.rod(crank,saddle,.021,frame,zinc);
  f.rod(crank,point(.354,.694),.028,frame,zinc);
  f.rod(bridge,point(-.25,.78),.02,frame,zinc);
  f.rod(crank,rear,.018,frame,zinc);
  f.rod(rear,point(-.24,.754),.016,frame,zinc);
  f.rod(point(.533,.34),point(.344,1.027),.018,steel,zinc);
  f.rod(point(.344,1.027,-.305),point(.344,1.027,.305),.015,steel,zinc);
  f.rod(point(-.129,.305,-.153),point(-.129,.305,.153),.016,steel,zinc);
  for(const side of [-1,1]){
    f.rod(point(.344,1.027,side*.305),point(.274,1.015,side*.305),.024,black);
    f.box(...point(-.129,.305,side*.154),.074,.042,.093,black);
  }
  f.box(...point(-.265,.914),.164,.061,.231,leather,timber);
  f.box(...point(-.484,.526),.054,.04,.031,0xc43221);
}

export const leon:Site={
  name:'León XIII · paseo',x:origin[0],z:origin[1],yaw,custom:true,blocks,
  dress(f,leaves,mobile){
    function rect(x:number,z:number,a:number,b:number,y:number,color:number,coat:number){
      inlay(f,[[x-a,z-b],[x+a,z-b],[x+a,z+b],[x-a,z+b]],origin,yaw,y,color,coat,2.5);
    }
    rect(0,0,width,length,floor,0xd2b396,stone);
    for(const side of [-1,1]){
      rect(side*1.93,0,.117,length,floor+.003,0xa46e52,tile);
      for(const z of [-31.5,-10.5,10.5,31.5]){
        rect(side*3.77,z,1.272,8.52,floor+.004,0x778040,wild);
        rect(side*2.35,z,.116,8.72,floor+.004,0xab8365,tile);
      }
    }
    for(const [x,z] of trees){
      const h=3.19+.44*Math.sin(z), w=4.23+.72*Math.cos(z*2);
      f.rod([x,.014,z],[x+.062,h,z],.207,0x725139,bark,.119,7);
      leaves.push([x,h+.91,z,w,3.25,w*.98,x,0x95ac66]);
      for(const sign of [-1,1]){
        const a=x+sign*.94,b=z+sign*Math.sin(z*1.79);
        f.rod([x+.043,h-.94,z],[a,h+.23,b],.087,0x766047,bark,.035,5);
        leaves.push([a,h+.64,b,w*.64,2.42,w*.75,z,sign>0?0x83a06b:0x9ca86e]);
      }
    }
    for(const [x,z] of seats) {
      f.place(x,z);
      const side=Math.sign(x);
      for(const d of [-.73,.73]){
        f.box(0,.302,d,.396,.439,.066,0x333735,zinc);
        f.rod([side*.192,.506,d],[side*.277,.998,d],.032,0x333735,zinc);
      }
      for(let i=-1;i<=1;i++){
        f.box(.159*i,.548,0,.148,.056,1.74,0x996543,timber);
        f.box(side*(.189+i*.021),.824+i*.119,0,.057,.107,1.74,0x985e39,timber);
      }
    }
    f.place(...cycle);
    bicycle(f,mobile);
  }
};
