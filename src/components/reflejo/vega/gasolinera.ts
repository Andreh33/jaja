import { paintBar } from '../road-wear';
import * as T from 'three';
import type { Valley } from './data';
import type { Part } from '../city';
import { Yard } from './puebla';
import { furnish, lens, stone, tile, zinc } from './avenidas-acabados';
import { approachCycle } from './gasolinera-carril';
import { barrierBase } from './barriers';
import { claim, type Slice, type Masking } from './masking';

// Same local basis as the neighbouring shop and its car park. Measured
// building outlines are 4055–4058. The service lanes and open sides are
// approximations from the street, not private interior plans.
const ox=3069.52,oz=275.94,yaw=1.4119926706370742;
const white=0xe6e5db, silver=0x9ca5a5, blue=0x17417a, dark=0x252c34, glass=0x425968;
type Point=[number,number,number];
type Block=[number,number,number,number,number,number,number,number?];
type Site=[x:number,z:number,angle:number,blocks:Block[]];
const pump: Site=[-65.234,-8.291,.166,[[0,4.997,0,18.55,.47,7.043,blue]]];
const wash: Site=[-44.07,-.069,.176,[[0,3.713,0,5.535,.285,22.415,white]]];
const office: Site=[-61.58,-24.12,.167,[[0,1.773,0,20.003,3.546,5.656,white],[-7.654,1.541,-5.24,4.61,3.08,4.87,white]]];
const shop: Site=[-64.48,8.429,.142,[[0,1.412,0,7.428,2.824,6.248,white]]];
const shed: Site=[-38.74,-26.041,.029,[[0,1.647,0,7.005,3.294,6.012,white]]];
const fences: Site[]=[];
for(const [x,z,u,v] of [
  [-56.57,14.334,-60.421,13.859],[-48.24,15.316,-38.635,16.523],
  [-32.58,17.355,-31.169,17.539],[-33.27,17.14,-34.213,-19.94],
  [-38.731,-29.112,-66.763,-34.121],[-71.517,-25.271,-77.171,7.221],
])fences.push([(x+u)/2,(z+v)/2,Math.atan2(v-z,u-x),[[0,.858,0,Math.hypot(u-x,v-z),1.714,.087,silver]]]);
for(const x of [-5.47,5.47]) {
  pump[3].push([x,.149,0,1.037,.248,4.237,0xb4b3ad],
    [x,2.504,-.52,.403,4.786,.341,blue,zinc],[x,1.084,.834,.712,1.769,.436,white]);
}
for(const s of [-1,1]){
  wash[3].push([s*2.636,1.713,10.05,.159,3.398,2.035,white]);
  for(const z of [-10.811,-5.42,.174,5.687,10.937])
    wash[3].push([s*2.633,1.818,z,.136,3.642,.173,silver,zinc]);
}
wash[3].push([2.641,1.171,-.942,.103,2.342,19.564,white]);
const sites=[pump,wash,office,shop,shed,...fences];

export function gasolineraSolids(): Part[] {
  return sites.flatMap(site=>{
    const [x,z,a,blocks]=site, rail=fences.indexOf(site);
    return blocks.map(([u,y,v,w,h,d,col]):Part=>{
      const angle=yaw-a;
      return {
        x:ox+x*Math.cos(yaw)+z*Math.sin(yaw)+u*Math.cos(angle)+v*Math.sin(angle),
        z:oz-x*Math.sin(yaw)+z*Math.cos(yaw)-u*Math.sin(angle)+v*Math.cos(angle),
        y,w,h,d,ry:angle,fixed:true,surface:'steel',color:'#'+col.toString(16).padStart(6,'0'),
        ...(rail>=0?{breakaway:barrierBase.gasolinera+rail}:{}),
      };
    });
  });
}

// Compact, hand-drawn strokes for the fascia and pump fuel grades.
const strokes:Record<string,string[]>={
  L:['050040'],A:['002540','1131'],V:['052045'],D:['00053544413000'],O:['0115354441301001'],
  S:['451504031242413000'],E:['45050040','0232'],I:['2025'],
  '9':['43413010','4202030415354443'],'5':['4505033342413000'],
};
function label(f:Yard,word:string,x:number,y:number,z:number,size:number){
  const pitch=size*1.17;
  for(let i=0;i<word.length;i++){
    const u=x+(i-(word.length-1)/2)*pitch;
    for(const line of strokes[word[i]]){
      const p=(j:number):Point=>[u+(Number(line[j])-2)*size*.187,y+(Number(line[j+1])-2.5)*size*.2,z];
      for(let j=2;j<line.length;j+=2){
        const [a,b]=p(j-2),[c,d]=p(j), angle=Math.atan2(d-b,c-a);
        const dx=.065*size*Math.sin(angle),dy=.065*size*Math.cos(angle);
        f.quad([a+dx,b-dy,z],[c+dx,d-dy,z],[c-dx,d+dy,z],[a-dx,b+dy,z],white);
      }
    }
  }
}

function forecourt(f:Yard,mobile:boolean) {
  f.box(0,4.721,0,18.62,.092,7.11,white);
  f.box(0,5.242,0,18.613,.052,7.086,silver,zinc);
  for(const u of [-7.982,0,7.982]){
    f.box(u,4.664,0,.276,.042,4.754,silver,zinc);
    for(const z of [-1.47,1.47])f.box(u,4.637,z,.164,.022,1.471,white,lens);
  }
  for(const x of [-5.47,5.47]){
    const grade=x<0?'95':'DIESEL';
    label(f,grade,x,5,3.531,.321);
    f.box(x,.745,.84,.733,.976,.455,x<0?0x307455:blue);
    f.box(x,1.577,1.061,.554,.471,.026,dark);
    f.panel(x,1.626,1.078,.43,.127,0xb2d4b8);
    f.panel(x,1.431,1.078,.341,.053,silver);
    f.box(x,1.993,.833,.848,.122,.587,blue);
    f.box(x,2.915,-.518,.57,.97,.526,white);
    f.box(x,2.923,-.249,.476,.79,.023,blue);
    label(f,x<0?'95':'D',x,2.92,-.23,.155);
    for(const s of [-1,1]){
      const u=x+s*.441;
      f.box(u,1.343,.849,.103,.371,.126,s<0?0xc43924:0x469452);
      const points:Point[]=[[u,1.212,.847],[u+s*.098,.514,.764],[u+s*.19,.441,.373],
        [u+s*.26,.626,.144],[u+s*.24,1.712,.171],[u,1.86,.639]];
      for(let i=1;i<points.length;i++)f.rod(points[i-1],points[i],.023,dark,0,.023,mobile?4:6);
      const z=1.863*s;
      f.rod([x-.38,.592,z],[x+.38,.592,z],.046,0xdfb146,zinc);
      for(const d of [-1,1])f.rod([x+d*.354,.214,z],[x+d*.354,.604,z],.043,0xe5ae42,zinc);
      for(let i=-1;i<=1;i++)paintBar(f,x+2.982*s,.098,i*2.18,.076,1.206,white);
    }
  }
}

function washing(f:Yard,mobile:boolean) {
  f.box(0,3.526,11.231,5.53,.511,.163,blue);
  label(f,'LAVADO',0,3.524,11.324,.295);
  for(const z of [-9.872,-4.637,1.369,6.081]){
    f.box(0,3.52,z,5.31,.124,.111,silver,zinc);
    f.box(0,3.447,z,2.671,.05,.083,white,lens);
    for(const side of [-1,1])f.box(2.586*side,2.739,z,.047,.769,.383,blue);
    f.box(0,.102,z,4.979,.019,.193,0x353834);
    for(let i=-11;i<=11;i++)f.box(i*.211,.116,z,.026,.014,.194,silver,zinc);
  }
  for(const s of [-1,1]){
    f.box(s*1.897,.099,0,.113,.044,21.481,0xa5abb1,zinc);
    f.box(s*2.578,2.937,0,.119,.149,21.402,blue);
    // Suspended hoses and alternating bristle discs leave the centre open.
    const u=1.868*s;
    f.rod([u,3.492,4.748],[u,3.492,5.684],.048,steelGrey,zinc);
    f.rod([u,3.492,5.684],[u,1.233,5.821],.021,dark);
    f.box(u,1.164,5.824,.08,.314,.085,0xbd3924);
    for(let i=0;i<12;i++)
      f.rod([u,.169+i*.221,.19],[u,.391+i*.221,.19],i%3?.417:.395,i%4?blue:0x539ac6,0,.418,mobile?7:12);
  }
}
const steelGrey=0x898e8f;
function kiosk(f:Yard,w:number,d:number,h:number) {
  f.box(0,h,0,w+.341,.155,d+.464,white);
  f.box(0,h-.151,0,w+.135,.198,d+.288,blue);
  f.box(0,.419,0,w+.053,.82,d+.043,0x637b8d);
  const n=Math.floor(w/1.26);
  for(let i=0;i<n;i++){
    const x=(i+.5-n/2)*w/n;
    if(i===n-1){
      f.box(x,1.163,d*.5+.057,.968,2.17,.071,blue);
      f.panel(x,1.316,d*.5+.099,.831,1.653,glass);
      f.box(x-.33,1.147,d*.5+.136,.037,.302,.048,silver,zinc);
    }else{
      f.box(x,1.523,d*.5+.033,w/n-.073,1.176,.068,silver,zinc);
      f.panel(x,1.525,d*.5+.073,w/n-.134,1.089,glass);
      f.panel(x,1.943,d*.5+.076,w/n-.141,.185,0x657880);
    }
  }
  f.box(0,h-.427,d*.5+.418,w,.077,.922,bone);
}
const bone=0xd4d0c8;

export function gasolinera(data:Valley,mobile:boolean,canopy:T.Texture,masks?:Masking):T.Group[] {
  if(!data.tiles)return [];
  const slices:Slice[]=[];
  const root=new T.Group(),f=new Yard();
  root.name='Avenida de la Puebla · estación de servicio y lavado';
  root.position.set(ox,0,oz);
  root.rotation.y=yaw;
  f.quad([-76.47,.087,11.53],[-31.22,.087,18.563],[-31.23,.087,-33.16],[-68.873,.087,-38.21],0xb8b3a8,stone);
  for(const site of sites){
    const [x,z,a,parts]=site;
    f.place(x,z,a);
    for(const box of parts){
      if(fences.includes(site)){
        const first=f.ids.length;
        const w=box[3], n=Math.ceil(w/2.1);
        // The curb, mesh and panels all follow each pair of posts.
        for(let i=0;i<=n;i++){
          const left=w*(i/n-.5),mid=left+w/(2*n);
          f.box(left,1.069,0,.056,1.521,.057,silver,zinc);
          if(i===n)continue;
          f.box(mid,.214,0,w/n,.423,.204,bone,stone);
          if(site===fences[1])f.box(mid,.968,0,w/n,1.128,.058,white);
          for(let j=0;j<=5;j++)f.panel(mid,.462+j*.254,0,w/n,.018,steelGrey,zinc);
        }
        const count=Math.ceil(w/(mobile?.258:.154));
        for(let i=1;i<count;i++)f.panel(w*(i/count-.5),1.051,.015,.008,1.23,silver,zinc);
        claim(slices,barrierBase.gasolinera+fences.indexOf(site),first,f.ids.length);
      }else f.box(...box);
    }
    if(site===pump)forecourt(f,mobile);
    if(site===wash)washing(f,mobile);
    if(site===office)kiosk(f,20,5.66,3.55);
    if(site===shop)kiosk(f,7.43,6.25,2.82);
    if(site===shed)kiosk(f,7,6,3.29);
  }
  f.place();
  f.quad([-56.24,.095,17.74],[-48.6,.095,18.57],[-49.192,.095,5.18],[-57.58,.095,4.28],0xaca89c,tile);
  for(let x=-56.581;x<-49.223;x+=1.054)paintBar(f,x,.109,12.41,.481,2.381,white);
  approachCycle(f,mobile);
  const furniture=furnish(root,f,[],canopy,mobile);
  masks?.indexed(furniture,slices);
  return [root];
}
