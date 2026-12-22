import type { Yard } from './puebla';
import { lens, zinc, stone, tile } from './avenidas-acabados';
import { macadam } from './mercoguadiana-kit';

type Point=[number,number,number];
const { PI,cos,sin }=Math;
const ivory=0xe1dfd5, cream=0xc4b49e, grey=0x9b9f9e, red=0xbc372a, blue=0x1856b3;
const sides=[-1,1];
const worn=25, meadow=26;
const paving=0xaf9e85;

export const lights=[
  [-5.633,-13.364,7.63,0],[5.911,-34.16,8.361,.115],
  [27.337,-33.16,8.361,0],[-26.139,-26.494,8.816,-.394],
];
export const poles=[
  [-23.886,-40.528,PI*.518,'right'],[-30.163,-30.417,PI*.448,'no'],
  [-10.241,-33.056,PI*.486,'no'],[-10.271,-35.519,-PI*.487,'back'],
  [-36.814,-41.143,PI*.436,'round'],[-48.416,-31.481,.156,'round'],
  [-55.722,-41.952,-PI*.417,'round'],[-45.511,-50.032,-PI*.952,'round'],
] as const;

function light(f:Yard,x:number,z:number,h:number,angle:number,mobile:boolean) {
  f.place(x,z,angle);
  const root=h-2.013;
  f.rod([0,.075,0],[0,root,0],.106,grey,zinc,.061,8);
  f.rod([0,.117,0],[0,.526,0],.159,grey,zinc,.114,8);
  f.rod([0,root,0],[0,root+.288,0],.081,grey,zinc,.046);
  for(const s of sides){
    const p=(a:number):Point=>[s*1.686*(1-cos(a)),root+1.929*sin(a),0];
    const n=mobile?5:9;
    for(let i=0;i<n;i++)f.rod(p(1.355*i/n),p(1.355*(i+1)/n),.044,grey,zinc);
    const b=p(1.355),end:Point=[s*1.936,h,0];
    f.rod(b,end,.115,0x6f7473,zinc,.168,8);
    f.rod([b[0]+s*.086,b[1]-.099,0],[s*1.879,h-.133,0],.078,ivory,lens,.102,8);
  }
  f.place();
}

function disk(f:Yard,y:number,z:number,r:number,col:number){
  const pt=(i:number,d:number):Point=>[r*cos(i*PI/20)*d,y+r*sin(i*PI/20),z];
  for(let i=-10;i<10;i++)
    f.quad(pt(i+.004,-1),pt(i+.004,1),pt(i+.996,1),pt(i+.996,-1),col);
}

function arrow(f:Yard,x:number,y:number,a:number,length:number){
  const p=(u:number,v:number,t=0):Point=>[x+length*(u*cos(a)-v*sin(a)),y+length*(u*sin(a)+v*cos(a)),.141+t];
  f.quad(p(-.52,-.088),p(.21,-.088),p(.21,.088),p(-.52,.088),ivory);
  f.quad(p(.089,-.283,.004),p(.532,-.004,.004),p(.532,.004,.004),p(.089,.283,.004),ivory);
}

function signal(f:Yard,[x,z,yaw,kind]:typeof poles[number]){
  f.place(x,z,-yaw);
  const round=kind==='round', y=round?1.402:2.022, r=round?.47:.462;
  f.rod([0,.044,0],[0,kind==='right'?3.386:y+.377,0],.047,grey,zinc);
  if(kind==='back'){
    f.box(0,y,.077,.751,1.012,.076,grey,zinc);
    f.panel(0,y,.121,.702,.977,ivory);
    f.panel(0,y,.129,.633,.915,blue);
    f.quad([-.221,y-.214,.137],[.221,y-.214,.137],[.023,y+.214,.137],[-.023,y+.214,.137],ivory);
    f.box(0,y,-.021,.739,1.003,.061,grey,zinc);
    return;
  }
  f.rod([0,y,.034],[0,y,.094],r,grey,zinc,r,20);
  disk(f,y,.103,r,ivory);
  disk(f,y,.114,r-.027,kind==='no'?red:blue);
  if(kind==='no'){
    f.panel(0,y,.123,.561,.124,ivory);
  } else if (kind==='right'){
    arrow(f,0,y,-.868,.583);
    const triangle=(a:number,d:number,col:number)=>f.quad(
      [-.027,3.126-.586*a,d],[.027,3.126-.586*a,d],[.507*a,3.126+.294*a,d],[-.507*a,3.126+.294*a,d],col);
    triangle(1.02,.049,grey);
    triangle(1,.066,red);
    triangle(.73,.079,ivory);
  } else{
    for(let k=0;k<3;k++){
      const a=2*PI*k/3;
      arrow(f,.251*cos(a),y+.251*sin(a),a+PI/2,.346);
      for(let j=0;j<4;j++){
        const p=(t:number,d:number):Point=>[d*cos(a+t),y+d*sin(a+t),.135];
        const u=.49+j*.269,v=u+.269;
        f.quad(p(u,.217),p(u,.276),p(v,.276),p(v,.217),ivory);
      }
    }
    f.box(-.908,1.042,.029,1.373,.565,.07,0x544e43);
    f.box(-1.435,.715,0,.068,.771,.071,grey,zinc);
    for(const x of [-1.238,-.687])for(const s of sides)
      f.quad([x,1.041,.072],[x-.211,1.041+s*.241,.072],[x+.017,1.041+s*.241,.072],[x+.228,1.041,.072],ivory);
  }
}

// The carriageway ties into both surveyed centre lines. The foot crossing
// stays on axis with the gate even where the western lanes begin to flare.
export function pavingAndLights(f:Yard,mobile:boolean){
  const lane=[-32.32,-45.671,-14.001,-45.281,17.274,-51.574,36.044,-52.991,
    36.044,-14.971,5.712,-14.971,-4.961,-14.69,-7.41,-15.08,-7.41,-16.348,
    -24.44,-16.348,-24.44,-11.668,-24.012,-1.89,-38.1,-1.89,-39.827,-22.944,-33.164,-28.217];
  // Above the generated kerb strips in the old centreline dataset,
  // falling back to parking grade before the last two zebra stripes.
  f.ground([...lane.slice(0,8),36.044,-21.126,-38.497,-21.126,...lane.slice(-4)],.091,0x777576,macadam);
  f.ground([-38.497,-21.126,36.044,-21.126,...lane.slice(8,-4)],.046,0x777576,macadam);
  f.quad([-38.497,.046,-21.126],[36.044,.046,-21.126],[36.044,.091,-21.126],[-38.497,.091,-21.126],0x777576);
  // A rounded yellow kerb encloses the waiting area at the gates.
  const path=[-6.872,-.018,-6.872,-14.227,-6.648,-14.761,-6.046,-15.097,-5.389,-15.129,
    -4.814,-14.927,-3.611,-14.718,-2.116,-14.981,36.044,-14.981,36.044,-.018];
  f.prism(path,.031,.119,paving,tile);
  for(let i=2;i<=16;i+=2){
    const w=f.face(path[i],path[i+1],path[i+2],path[i+3]);
    f.box(0,.084,0,w,.091,.156,0xbe9145);
  }
  f.place();
  f.ground([-27.942,-1.856,-24.067,-11.329,-6.884,-11.329,-6.884,-.021,-27.942,-.021],.104,0x778242,meadow);
  f.ground([-38.527,-2.015,-38.527,-12.011,-27.65,-12.011,-27.65,-.022,-38.527,-.022],.092,0xab9f89,stone);
  for(const s of sides){
    const left=s<0?-11.416:2.375,right=s<0?-2.375:36.044;
    const edge=(x:number)=>-34.177+.042*x;
    const island=[left+.63,edge(left)-1.746,right-.63,edge(right)-1.746,
      right-.17,edge(right)-1.521,right,edge(right)-1.069,right,edge(right)+1.069,
      right-.17,edge(right)+1.521,right-.63,edge(right)+1.746,left+.63,edge(left)+1.746,
      left+.17,edge(left)+1.521,left,edge(left)+1.069,left,edge(left)-1.069,left+.17,edge(left)-1.521];
    f.prism(island,.046,.169,cream,stone);
    f.ground(island.map((u,i)=>i%2===0?u+(u<(left+right)*.5?.14:-.14):u+(u<edge(island[i-1])?.135:-.135)),
      .176,0x95944c,meadow);
  }
  f.prism([-2.47,-36.018,2.47,-35.857,2.47,-32.344,-2.47,-32.533],.047,.113,0xc0ad9e,tile);
  for(const [z,count] of [[-36.62,10],[-31.697,18]]){
    const dir=z<-34?-1:1;
    for(let i=0;i<count;i++){
      const v=z+dir*i*.952;
      f.box(.042,v < -21.126 ? .096 : .051,v,4.676,.005,.481,ivory,worn);
    }
    if(dir<0) f.box(3.144,.096,z-4.284,.216,.005,9.221,ivory,worn);
    else {
      f.box(-3.144,.096,-26.643,.216,.005,11.035,ivory,worn);
      f.box(-3.144,.051,-18.111,.216,.005,6.03,ivory,worn);
    }
  }
  for(const x of [-22.163,-16.783,-11.403]){
    f.box(x,.052,-17.269,.087,.009,.838,ivory,worn);
    f.box(x,.052,-19.158,.087,.009,.723,ivory,worn);
    f.box(x,.052,-19.691,1.119,.009,.076,ivory,worn);
  }
  // Triangular entry splitter and diagonal exclusion hatching.
  const tip=[-26.13,-41.971,-22.124,-40.259,-26.069,-39.486];
  f.prism(tip,.046,.171,ivory,stone);
  f.ground([-25.886,-41.654,-22.754,-40.287,-25.846,-39.701],.18,0x82925b,meadow);
  for(const s of sides){
    f.place(-24.68,s>0?-39.691:-41.365,s>0?-.19:.399);
    f.box(0,.122,0,1.131,.115,.095,red);
  }
  for(let i=0;i<5;i++){
    const x=-21.85+1.361*i;
    f.place(x,-40.284,.512);
    f.box(0,.096,0,.186,.004,2.576-.325*i,ivory,worn);
  }
  f.place();
  for(const [x,z,h,angle] of lights)light(f,x,z,h,angle,mobile);
  for(const p of poles)signal(f,p);
  f.place();
}

export const paintShader=`
  if(layer==25){
    vec2 g=streetPoint.xz;
    float granule=kiln(floor(g*57.));
    float crack=kiln(floor(g*11.+granule*.38));
    float fade=smoothstep(.22,.62,.65*crack+.35*granule);
    float track=smoothstep(.2,1.48,abs(abs(g.y+34.2)-5.8));
    float detail=1.-smoothstep(.06,.68,fwidth(g.x*9.));
    diffuseColor.rgb=mix(vec3(.172,.168,.157),diffuseColor.rgb,(.24+.74*mix(.65,fade,detail))*(.64+.35*track));
  } else if(layer==26){
    vec2 g=streetPoint.xz;
    float tufts=kiln(floor(g*14.));
    float grass=kiln(floor(g*93.));
    float clusters=kiln(floor(g*2.7+tufts*.34));
    diffuseColor.rgb*=.72+.41*tufts+.31*grass;
    diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.195,.229,.071),clusters*.68);
  }
  #include <lights_physical_fragment>
`;
