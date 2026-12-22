import {edge,type Shell} from './data';
import type {Part as Solid} from '../city';
import type {Front,Part} from './facades';
import type {Bay} from './fracture';
import {cutsFor,retained} from './revestimiento';

// Each pair of front edges is staggered. A fence drawn across both edges
// would take up the footway. Only the recessed bay gets a courtyard.
const recesses=[4,2,4,2,4,2];
export function aljucen(id?:number):id is number{
  return id!==undefined && id>=12941 && id<=12946;
}
const fenceZ=.934,depth=.193;
function spans(width:number,door:boolean){
  const end=width*.5-.123;
  if(!door)return [{x:0,w:2*end}];
  return [-1,1].map(s=>({x:s*(end+.85)*.5,w:end-.85}));
}
export function aljucenSolids(row:Shell,entrance?:number,holes:Bay[]=[]):Solid[]{
  const i=recesses[row[4]-12941];
  if(i===undefined)return [];
  const f=edge(row,i,i+1),c=Math.cos(f.yaw),s=Math.sin(f.yaw);
  // Keep the fence after a roof strike. Only a hole in the matching
  // facade removes it. Use the same panel cuts as the visible ironwork.
  const cuts=cutsFor({...f,edgeId:i},holes),parts:Solid[]=[];
  function add(x:number,y:number,w:number,h:number){
    parts.push({x:f.x+c*x+s*fenceZ,z:f.z-s*x+c*fenceZ,y,w,h,d:depth,
      ry:f.yaw,color:'#575857',surface:'stone',fixed:true,group:'vega-casa'});
  }
  for(const {x,w} of spans(f.w,entrance===i)){
    const remaining=retained(cuts,x,.9125,w,1.725,true);
    if(remaining===true)add(x,.9125,w,1.725);
    else if(remaining)for(const {left,right,top,bottom} of remaining){
      add((left+right)*.5,(top+bottom)*.5,right-left,top-bottom);
    }
  }
  return parts;
}

export function patioAljucen(f:Front,mobile:boolean){
  if(!aljucen(f.shellId))return;
  const {w,h,shellId:id}=f;
  const patio=f.edgeId===recesses[id-12941],side=[-1,1];
  const parts:Part[]=[],cream=0xefe3c1,black=0x252728,granite=0xaaa79f;
  const stone=15,iron=9,metal=13,glazing=6;
  function put(x:number,y:number,z:number,w:number,h:number,d:number,colour:number,code:number,rx=0,rz=0){
    parts.push({x,y,z,w,h,d,colour,code,rx,rz,seed:.129+.688*Math.abs(Math.sin(x*11+y+id)),bottom:.82,top:1});
  }
  function opening(bottom:number,height:number,width:number,grille:boolean){
    const mid=bottom+height*.5;
    put(0,mid,.096,width+.191,height+.152,.063,granite,stone);
    put(0,mid,.119,width,height,.024,0x293030,iron);
    put(0,mid,.122,width-.086,height-.092,0,0x486573,glazing);
    put(0,mid,.165,.053,height,.047,0xe6e1d6,metal);
    const blind=.129+.435*Math.abs(Math.sin(id+f.seed*.77+bottom));
    put(0,bottom+height-blind*.5,.192,width-.038,blind,.033,0xeee7d7,4);
    put(0,bottom-.06,.24,width+.277,.088,.18,0xbfb9aa,stone);
    if(grille){
      for(let j=-4;j<=4;j++)put(width*j*.104,mid,.209,.017,height,mobile?0:.027,black,iron);
      for(const b of [.09,.84])put(0,bottom+height*b,.233,width,.031,.044,black,iron);
    }
  }
  put(0,.285,.058,w,.568,.055,granite,2);
  put(0,.588,.091,w,.041,.09,0xbeb9ac,stone);
  put(0,h-.178,.188,w,.154,.166,0xf5f2e9,stone);
  put(0,h-.072,.231,w,.064,.209,0xc0bcae,stone);
  opening(h-2.161,1.298,1.272+(id%3)*.131,false);
  if(f.threshold){
    for(const s of side)put(s*.814,1.196,.139,.179,2.351,.121,granite,stone);
    put(0,2.369,.141,1.798,.145,.12,granite,stone);
    put(1.026,1.429,.129,.117,.198,.051,black,metal);
    put(1.026,1.409,.141,.064,.062,.025,0xd7b178,metal);
  }else opening(.908,1.386,1.372,true);
  if(!patio)return parts;

  // Slope from the wall cassette down to the cream-edged valance. Each
  // stripe continues over the leading edge and has its own scalloped hem.
  const width=w-.328,count=Math.round(width/.528)*4,strip=width/count;
  // Keep the entire angled panel, including its rectangular source bounds,
  // clear of the 2.29 m storefront cut-out in openStore().
  const drop=.369,projection=.88,top=3.046-(id%3)*.038,lip=top-drop;
  const cloth=[cream,0x724837,cream,0x84293b];
  put(0,top+.035,.174,width+.151,.124,.154,0xd6cbb2,metal);
  for(let i=0;i<count;i++){
    const x=(i+.5-count*.5)*strip,colour=cloth[i%4],hem=.124+(i%2)*.018;
    put(x,top-drop*.5,.1+projection*.5,strip+.0006,Math.hypot(drop,projection),0,colour,1,
      -Math.atan2(projection,drop));
    put(x,lip-hem*.5,.981,strip,hem+.004,0,colour,1);
    if(!mobile)put(x,lip-hem,.982,strip,.012,0,cream,1);
  }
  put(0,lip-.021,.979,width+.072,.043,.071,0xafa691,metal);
  for(const s of side){
    const x=s*(width*.5-.044);
    put(x,lip-.009,.971,.031,.044,.938,0xd1c7b5,metal);
    put(x,lip+.178,.562,.032,.846,.037,0xb6b0a1,metal,-1.173);
  }
  const bays=spans(w,!!f.threshold);
  for(const {x,w:span} of bays){
    put(x,.306,fenceZ+depth*.5,span,.489,depth,granite,2);
    put(x,.552,fenceZ+.113,span+.037,.061,.226,0xc9c4b8,stone);
    const posts=Math.ceil(span/.127);
    for(let i=0;i<=posts;i++){
      const end=i===0||i===posts,u=x+(span-.049)*(i/posts-.5);
      put(u,1.174,fenceZ+.018,end?.046:.017,1.204,end?.052:.021,black,iron);
      if(end)put(u,1.781,fenceZ+.027,.061,.044,.061,0x3c3934,metal);
      else if(!mobile&&i%2)put(u,1.356,fenceZ+.028,.039,.096,.036,0x554b41,iron);
    }
    for(const y of [.643,1.623,1.753])put(x,y,fenceZ+.026,span,.032,.052,black,iron);
  }
  const pot=bays[id%bays.length],x=pot.x;
  for(const s of side){
    put(x+s*.18,.642,.956,.032,.039,.334,black,iron);
    put(x+s*.18,.739,.639,.032,.207,.027,black,iron);
  }
  put(x,.761,.835,.524,.204,.211,0xb4664d,stone);
  put(x,.865,.846,.559,.043,.226,0xd49272,stone);
  for(let i=-3;i<=3;i++){
    const px=x+.066*i,head=.967+.073*Math.sin(5.32*i+id);
    put(px,head,.873,.086,.328,.065,i%2?0x3c603b:0x688244,11,0,-.214*i);
    if(i%2)put(px,head+.139,.913,.081,.068,.071,id%2?0xc84351:cream,11,0,i);
  }
  return parts;
}
