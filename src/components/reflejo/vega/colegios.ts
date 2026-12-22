import * as T from 'three';
import type { Part } from '../city';
import { crown } from '../orchard';
import { edge, type Valley, type Shell } from './data';
import { Yard } from './puebla';
import { magnolia } from './puebla-jardines';
import { plazaBreeze } from './montijo-breeze';
import { parked, parkedSolids, type Parked } from './eurospar-parking';

type Point=[number,number,number];
const {sin,cos,hypot,PI,atan2}=Math;
const ivory=0xefe9d8,iron=0x435355,red=0xb3433b,steel=0x728388;
const ground=1,rubber=2,brick=3,glass=4,roof=5,metal=6;
const cx=3010,cz=1264;
// Court footprints in the gap between the measured wings and the park.
// Tangent along the short axis, local +Z along the playing direction.
const fields=[[3010.22,1263.29,.009,21.69,41.09],[3020.94,1294.37,-PI/2+.009,18.25,42.34]] as const;
const grove=[[3030.67,1244.41,4.73],[3034.73,1255.39,4.22],[3032.63,1271.76,4.87],[3051.73,1283.52,5.24]];
const lights=[[2996.2,1242.81],[3024.42,1241.37],[2996.38,1281.55],[3024.86,1282.55],[3044.68,1286.35]];
const board=0xeff1df;
const cross=(x:number,z:number,a:number,u:number,v:number):[number,number]=>[x+cos(a)*u-sin(a)*v,z+sin(a)*u+cos(a)*v];

function field(f:Yard,w:number,d:number,mobile:boolean){
  // Tessellate the slab and the markings at similar intervals to keep
  // both at the same grade when the terrain displacement is applied.
  const quad=(x:number,z:number,width:number,depth:number,y:number,tint:number,k=0)=>
    f.quad([x-width*.5,y,z-depth*.5],[x-width*.5,y,z+depth*.5],[x+width*.5,y,z+depth*.5],
      [x+width*.5,y,z-depth*.5],tint,k);
  for(let j=0;j<20;j++)for(let i=0;i<10;i++)
    quad(w*((i+.5)/10-.5),d*((j+.5)/20-.5),w/10,d/20,.046,0xb85b5b,rubber);
  function stripe(x:number,z:number,l:number,along=false,tint=ivory){
    const n=Math.ceil(l/2.5);
    for(let i=0;i<n;i++){
      const t=l*((i+.5)/n-.5);
      quad(x+(along?0:t),z+(along?t:0),along?.079:l/n,along?l/n:.079,.057,tint);
    }
  }
  const short=w*.5-1.071,long=d*.5-1.465;
  stripe(0,0,2*short);
  f.ring(0,.058,0,2.952,.085,ivory,0,44);
  for(const s of [-1,1]){
    stripe(short*s,0,2*long,true);
    stripe(0,long*s,2*short);
    for(const t of [-1,1])stripe(3.018*t,(long-2.057)*s,4.114,true);
    stripe(0,(long-4.114)*s,6.11);
    const arc=(j:number,r:number):Point=>[r*cos(PI*j/22),.058,s*(long-r*sin(PI*j/22))];
    for(let j=0;j<22;j++)f.quad(arc(j,6.02),arc(j+1,6.02),arc(j+1,6.101),arc(j,6.101),ivory);
    // Futsal frames with striped uprights, angled stays and laced net.
    const z=s*long,back=z+s*.93;
    for(const t of [-1,1]){
      const x=1.55*t;
      for(let j=0;j<9;j++)f.box(x,.042+(j+.5)*.227,z,.082,.227,.082,j%2?red:ivory);
      f.rod([x,.101,z],[x,.101,back],.027,steel,metal);
      f.rod([x,2.073,z],[x,1.836,back],.027,steel,metal);
      f.rod([x,.101,back],[x,1.836,back],.025,steel,metal);
    }
    for(let j=-6;j<=6;j++)f.box(j*.244,2.117,z,.244,.082,.082,j%2?red:ivory);
    f.rod([-1.55,1.836,back],[1.55,1.836,back],.025,steel,metal);
    const n=mobile?18:32;
    for(let j=0;j<n;j++){
      const x=3.1*((j+.5)/n-.5);
      f.panel(x,.97,back,.009,1.742,0xcccdbd);
      f.quad([x,1.832,back],[x+.009,1.832,back],[x+.009,2.071,z],[x,2.071,z],ivory);
    }
    for(let j=1;j<=n/2;j++)f.panel(0,.107+3.46*j/n,back+.005,3.102,.009,ivory);
    // Cross-court hoops on freestanding swept supports.
    for(const t of [-1,1]){
      const x=s*(w*.5+.321),u=x-s*1.381,v=t*d*.25;
      f.rod([x,.036,v],[x,2.743,v],.064,iron,metal);
      f.rod([x,2.723,v],[u,3.48,v],.061,iron,metal);
      f.rod([x,2.193,v],[u,3.208,v],.036,steel,metal);
      f.box(u,3.576,v,.079,1.062,1.796,board);
      for(const k of [-1,1]){
        f.box(u-s*.046,3.394,v+k*.296,.019,.466,.044,red);
        f.box(u-s*.046,3.394+.215*k,v,.019,.042,.625,red);
      }
      f.box(u-s*.115,3.119,v,.201,.054,.113,red);
      f.ring(u-s*.389,3.121,v,.24,.029,red,0,18);
      for(let j=0;j<10;j++){
        const a=j*PI/5;
        f.quad([u-s*.389+.219*cos(a),3.12,v+.219*sin(a)],
          [u-s*.381+.219*cos(a),3.12,v+.219*sin(a)],
          [u-s*.381+.114*cos(a+.42),2.804,v+.114*sin(a+.42)],
          [u-s*.389+.114*cos(a+.42),2.804,v+.114*sin(a+.42)],ivory);
      }
    }
  }
}

function schoolWindows(f:Yard,row:Shell,index:number,mobile:boolean){
  const face=edge(row,index,(index+1)%row[5][0]);
  const h=row[0]*.01,levels=row[3],pitch=h/levels;
  const n=Math.floor((face.w-.27)/3.08);
  if(!n || row[8].some(([i])=>i===index))return;
  f.place(face.x-cx,face.z-cz,-face.yaw);
  const bay=(face.w-.352)/n;
  const east=row[4]===17765&&index===6;
  if(east)f.panel(0,h*.5,.014,face.w,h,0xf5ebd7);
  f.box(0,.344,.038,face.w,.672,.091,0xa29680);
  f.box(0,h-.134,.092,face.w,.24,.237,0xdacdb4);
  for(let j=0;j<levels;j++){
    const y=j*pitch+pitch*.548,high=pitch*.441;
    for(let i=0;i<n;i++){
      const x=bay*(i+.5-n*.5),w=bay*.775;
      f.box(x,y,.049,w+.134,high+.169,.11,0xcac1ab);
      f.panel(x,y,.111,w+.033,high+.061,0x242d32);
      f.panel(x,y,.123,w,high,0x536879,glass);
      f.box(x,y-high*.5-.093,.111,w+.193,.088,.251,ivory);
      for(const t of [-1,1])f.box(x+t*w/6,y,.148,.046,high,.058,ivory);
      f.box(x,y+.234*high,.142,w,.047,.044,ivory);
      if(east){
        const shade=high*(.21+.53*(1+sin(i*3.13+j*2.7))*.5);
        f.box(x,y+high*.5-shade*.5,.185,w,shade,.043,0xe3d5bb);
        for(let l=.072;l<shade;l+=.084)f.panel(x,y+high*.5-l,.211,w,.009,0xb7ab92);
      }
      if(!mobile){
        for(const t of [-1,1])f.box(x+t*w*.5,y,.138,.039,high,.065,ivory);
        f.box(x,y+high*.5+.049,.128,w+.058,.104,.121,0x88857c);
        if(!j)for(let k=-6;k<=6;k++)
          f.panel(x+k*w/13,y,.189,.014,high,iron,metal);
      }
    }
  }
  f.place();
}
// One hand-drawn atlas for the name, two gates and six painted walls.
const bands=[24.41,12.58,5.08,20.87,22.33,9,9.64,6.37,7.06];
function murals(mobile:boolean){
  if(typeof document==='undefined')return;
  const canvas=document.createElement('canvas');
  canvas.width=mobile?1024:2048;
  canvas.height=canvas.width*bands.length/16;
  const c=canvas.getContext('2d');
  if(!c)return;
  let seed=1273;
  const rnd=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
  const ochre='#ffc45d',milk='#f3ecdb',blue='#193c71',pink='#e57683';
  const colors=['#d45358','#ee9159',ochre,'#74ae65','#42b9c9','#4971bd','#8867a2'];
  const oval=(x:number,y:number,r:number,h:number,tone:string,a=0)=>{
    c.fillStyle=tone;c.beginPath();c.ellipse(x,y,r,h,a,0,PI*2);c.fill();
  };
  const path=(p:number[],tone:string,stroke=0)=>{
    c.beginPath();c.moveTo(p[0],p[1]);
    for(let i=2;i<p.length;i+=2)c.lineTo(p[i],p[i+1]);
    if(stroke){c.lineWidth=stroke;c.strokeStyle=tone;c.stroke();}
    else {c.closePath();c.fillStyle=tone;c.fill();}
  };
  for(let row=0;row<bands.length;row++){
    const w=bands[row]*64;
    c.save();
    c.scale(canvas.width/2048,canvas.width/2048);
    c.translate(0,row*128);
    c.scale(2048/w,1);
    c.beginPath();c.rect(0,0,w,128);c.clip();
    const paper=c.createLinearGradient(0,0,w,0);
    const paint=[['#4985ad','#4cb1c0'],['#4cb1c0','#3d7197'],['#1a2539','#171c2a'],
      ['#b2d8e4','#faf6dd'],['#faf6dd','#cee7cc'],['#3c7cbb','#568ec8'],['#ded9ce','#f4e5cf'],[milk,milk],
      ['#252a31','#141922']][row];
    paper.addColorStop(0,paint[0]);paper.addColorStop(1,paint[1]);
    c.fillStyle=paper;c.fillRect(0,0,w,128);
    if(row<2){
      for(let j=0;j<w/7;j++){
        const x=w*rnd(),y=128*rnd(),k=5+rnd()*24;
        path([x,y,x+k*.6,y+1.4,x+k,y-.7],j%3?'#7fcbd5':'#3e829f',.7+rnd());
      }
      for(let i=0;i<Math.floor(w/86);i++){
        const x=35+(w-70)*rnd(),y=24+rnd()*82;
        if(i%3===0){
          oval(x,y,38,12,'#386e66',.13);oval(x-3,y-3,35,10,'#8ca85b',.13);
          for(let j=-3;j<=3;j++)oval(x+j*3,y-10,4,13,j%2?'#f2adbd':milk,.41*j);
          oval(x,y-8,6,3,ochre);
        }else{
          path([x-21,y,x-38,y-17,x-36,y+15],i%2?ochre:pink);
          oval(x,y,25,11,i%2?'#f39b45':'#dc7584',-.13);
          oval(x+15,y-4,4,4,milk);oval(x+16,y-4,2,2,blue);
          path([x-3,y-6,x-13,y-17,x+11,y-11],ochre);
          for(let j=0;j<3;j++)oval(x+28+j*5,y-9-5*j,1.8,1.8,milk);
        }
      }
      for(let i=0;i<Math.floor(w/46);i++){
        const x=rnd()*w,h=28+84*rnd();
        for(let j=-2;j<=2;j++)path([x,128,x+j*11,128-h*rnd(),x+2,128],j%2?'#779d54':'#3a6e4e');
        path([x,128,x-6,124-h],'#687837',1.8);
        oval(x-6,124-h,3,11,'#823e31',-.094);
      }
    }else if(row===2){
      for(let j=0;j<410;j++)oval(w*rnd(),128*rnd(),.5+rnd(),.81,j%2?'#516d92':milk);
      for(let j=0;j<3;j++)for(let i=0;i<386;i++){
        const a=i/37+j*PI*2/3,r=i*.163,b=.05+.17*rnd();
        oval(w*.5+2.32*r*cos(a),64+r*sin(a),1.6+7*b,1.1+4*b,i%5?'#5ea4ef':'#8de0e5',a);
      }
      oval(w/2,64,16,8,milk);
      for(let i=0;i<w;i+=8)path([i,0,i,128],'#11182f55',1);
    }else if(row===3||row===4){
      for(let i=0;i<145;i++){
        const x=rnd()*w,y=rnd()*128;
        path([x,y,x+129*rnd()-61,y+128*rnd()-64,x+38*rnd(),y+67*rnd()-31],i%2?'#8675731b':'#ffffff41');
      }
      for(let i=0;i<12;i++){
        const x=w*(i+.48)/12,y=62+24*sin(4.7*i+row),r=15+rnd()*21;
        oval(x,y,r,r,colors[(i+row)%7]);
        c.save();c.clip();
        for(let j=-2;j<=2;j++)oval(x,y+j*r*.46,r*1.13,r*.088,j%2?'#ffffff66':'#45244955',-.221);
        oval(x+r*.31,y+r*.29,r*.86,r*.83,'#2d275031');c.restore();
        if(i%2)c.strokeStyle=blue;
        if(i%2){
          c.beginPath();c.ellipse(x,y,1.61*r,.346*r,-.347,0,PI);c.lineWidth=3.65;c.stroke();
        }
        for(let j=0;j<7;j++)oval(x+59*rnd(),y+48*rnd(),1.77,1.79,blue);
      }
    }else if(row===5){
      c.fillStyle='#704f87';c.fillRect(0,0,w,18);
      for(let i=0;i<9;i++){
        const x=i*76+23,y=48+31*rnd();
        oval(x,134,91,42,i%2?'#5c9470':'#3b7165');
        path([x-15,107,x-15,y,x+15,y,x+15,107],milk);
        path([x-21,y,x,y-24,x+21,y],i%2?pink:ochre);
        oval(x,y+13,5,7,blue);oval(x,105,6,12,blue);
        for(let j=0;j<4;j++)oval(x+64*rnd(),21+24*rnd(),1.63,1.63,ochre);
      }
      oval(w*.74,53,21,21,milk);oval(w*.74+8,46,19,19,'#568ec8');
    }else if(row===6){
      for(let i=0;i<7;i++){
        c.beginPath();c.moveTo(0,36+9*i);
        c.bezierCurveTo(154,-19+9*i,241,129+9*i,w,34+9*i);
        c.lineWidth=10;c.strokeStyle=colors[i];c.stroke();
      }
      for(let j=0;j<5;j++){
        const x=63+j*118,y=36+23*(j%2);
        for(const s of [-1,1])path([x+s*18,y+17,x+s*7,y+39],blue,1.3);
        oval(x,y,25,29,colors[j]);oval(x,y,16,29,milk);oval(x,y,8,29,colors[(j+3)%7]);
        path([x-8,y+38,x+8,y+38,x+6,y+49,x-6,y+49],'#83522e');
      }
    }else if(row===8){
      // Hand-painted initials on just the left leaf of the black gate.
      for(let j=0;j<68;j++){
        const x=12+173*rnd(),y=30+69*rnd();
        oval(x,y,1+rnd()*6,1+rnd()*7,colors[j%7]);
      }
      const tags=[[42,36,32,89],[93,41,69,38,61,89,89,88],[66,65,84,62],
        [151,36,123,36,111,53,117,64,143,69,136,87,104,89]];
      c.lineJoin='round';c.lineCap='round';
      for(const size of [25,19,12])tags.forEach((g,i)=>
        path(g,size===25?'#161c32':size===19?milk:[pink,ochre,ochre,'#37bdc8'][i],size));
      for(let i=0;i<w;i+=8)path([i,0,i,128],'#11182f55',1);
    }else{
      c.fillStyle='#25394c';c.font='600 35px sans-serif';c.textAlign='center';
      c.fillText('enrique díez-canedo',w*.5,81,w-23);
    }
    for(let j=0;j<w*1.23;j++){
      const y=128*rnd();
      oval(w*rnd(),y,.26+rnd(),.23+rnd(),j%2?'#ffffff29':'#402b2e2f');
    }
    c.restore();
  }
  const tex=new T.CanvasTexture(canvas);
  tex.colorSpace=T.SRGBColorSpace;tex.anisotropy=2;
  return tex;
}

const prints=new WeakMap<Yard,number[]>();
function picture(f:Yard,row:number,y:number,z:number,w:number,h:number){
  const coords=prints.get(f)??[];
  prints.set(f,coords);
  const n=Math.ceil(w/2.5),lo=1-(row+.986)/bands.length,hi=1-(row+.014)/bands.length;
  while(coords.length<f.material.length*2)coords.push(0,0);
  for(let i=0;i<n;i++){
    const left=i/n,right=(i+1)/n;
    f.panel(w*((i+.5)/n-.5),y,z,w/n,h,0xffffff,10);
    coords.push(left,lo,right,lo,right,hi,left,hi);
  }
}

function schoolFront(f:Yard,h:number){
  const peach=0xe7be96;
  // The two wings sit a metre in front of the centre doors.
  for(const [x,z] of [[2981.39,1239.21],[2990.395,1239.25]]){
    f.place(x-cx,z-cz,PI);
    f.box(0,h*.5,.014,6.35,h,.123,peach);
    f.box(0,h-.151,.096,6.458,.291,.207,0xf2e5ce);
    f.box(0,.388,.096,6.351,.737,.118,0xaa9885);
    for(const s of [-1,1])f.box(s*3.095,h*.5,.076,.156,h,.118,0xeccba9);
  }
  f.place(2985.89-cx,1240.33-cz,PI);
  f.box(0,h*.5,.021,2.669,h,.084,0xac795b);
  f.panel(0,1.411,.071,2.309,2.812,0x263336);
  for(const s of [-1,1]){
    f.panel(s*.541,1.514,.088,1.027,2.35,0x425968,glass);
    f.box(s*.105,1.275,.135,.027,.41,.068,ivory);
    f.box(s*1.173,1.498,.159,.149,2.996,.281,ivory);
  }
  f.box(0,2.79,.179,2.439,.147,.311,ivory);
  f.box(0,3.073,.881,2.813,.139,1.917,0xb3ada0);
  f.box(0,3.162,.915,2.832,.047,1.947,steel,metal);
  f.box(0,h*.5+.887,.422,2.572,h-2.022,.446,0xbeb9ac);
  for(const s of [-1,1]){
    const x=1.526*s;
    f.quad([0,h+1.303,1.367],[x,h+.07,1.367],[x,h+.07,-3.14],[0,h+1.303,-3.14],0xcac9be,metal);
    f.quad([0,h+1.303,1.367],[x,h+.07,1.367],[x,h-.265,1.367],[0,h-.265,1.367],0xd9d8cd);
    f.rod([0,h+1.303,1.413],[x,h+.07,1.413],.071,ivory);
  }
  f.place(2990.446-cx,1239.25-cz,PI);
  f.box(0,4.441,.143,5.119,1.071,.134,0xaaa79c);
  picture(f,7,4.441,.214,5.054,1.024);
  f.box(0,5.488,.156,.774,.774,.095,0x268052);
  for(let i=0;i<4;i++)f.box((i-1.5)*.084,5.466,.212,.041,.356,.019,0xf1eddc);
  f.place(2981.39-cx,1239.21-cz,PI);
  for(let j=0;j<3;j++){
    const u=(j-1)*1.582;
    f.rod([u,3.839,.132],[u,5.916,1.614],.019,steel,metal,.016);
    for(let i=0;i<9;i++){
      const p=(a:number,b:number):Point=>[u+a*1.17,5.794-b*.851-.199*a+.051*sin(8*a),1.511+.15*sin(8*a+j)];
      const tones=[[0x308659,0xeee9da,0x232727],[0xb42e34,0xedbe38,0xb42e34],[0x234889,0x234889,0x234889]][j];
      for(let k=0;k<3;k++){
        const a=i/9,b=(i+1)/9,top=j===1?[0,.25,.75,1]:[0,1/3,2/3,1];
        f.quad(p(a,top[k]),p(a,top[k+1]),p(b,top[k+1]),p(b,top[k]),tones[k],9);
      }
    }
  }
  f.place();
}

function yardMaterial(clock:T.IUniform<T.Vector2>,atlas?:T.Texture){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.844});
  mat.customProgramCacheKey=()=>'canedo-exterior-2-'+Number(!!atlas);
  mat.onBeforeCompile=shader=>{
    shader.uniforms.canedoTime=clock;
    if(atlas){
      shader.uniforms.schoolArt={value:atlas};
      shader.vertexShader='attribute vec2 schoolInk; varying vec2 vInk;\n'+shader.vertexShader
        .replace('#include <begin_vertex>','#include <begin_vertex>\n vInk=schoolInk;');
      shader.fragmentShader='uniform sampler2D schoolArt; varying vec2 vInk;\n'+shader.fragmentShader
        .replace('#include <color_fragment>','#include <color_fragment>\n if(vCanedo.w>9.5) diffuseColor.rgb*=texture2D(schoolArt,vInk).rgb;');
    }
    const varying='varying vec4 vCanedo;\n';
    shader.vertexShader='attribute float coat;\n'+varying+
      shader.vertexShader.replace('#include <begin_vertex>',
        '#include <begin_vertex>\n vCanedo=vec4(position,coat);');
    shader.fragmentShader=varying+`
      uniform vec2 canedoTime;
      float courtHash(vec2 q){
        vec3 p=fract(q.xyx*vec3(.1132,.2175,.141));
        p+=dot(p,p.yzx+26.184);
        return fract((p.x+p.y)*p.z);
      }
      float courtNoise(vec2 q){
        vec2 st=floor(q),p=fract(q);
        p=p*p*(3.-2.*p);
        return mix(mix(courtHash(st),courtHash(st+vec2(1.,0.)),p.x),
          mix(courtHash(st+vec2(0.,1.)),courtHash(st+1.),p.x),p.y);
      }
    `+shader.fragmentShader.replace('#include <normal_fragment_maps>',`
      #include <normal_fragment_maps>
      int coating=int(vCanedo.w+.5);
      vec2 site=vCanedo.xz;
      if(coating==1||coating==2||coating==5){
        float speckle=(courtHash(floor(site*98.))-.5)*(1.-smoothstep(.007,.061,length(fwidth(site))));
        float grain=courtNoise(site*8.6);
        float bleach=courtNoise(site*.646);
        diffuseColor.rgb*=.826+.167*bleach+.152*grain+.236*speckle;
        if(coating==2){
          diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.387,.248,.197),smoothstep(.719,.934,bleach*.69+.31*grain)*.425);
        }else{
          vec2 spacing=coating==5?vec2(5.71,.343):vec2(.266,.266);
          vec2 p=site*spacing;
          float aa=length(fwidth(p));
          vec2 st=abs(fract(p+.5)-.5);
          float seam=(1.-smoothstep(.004,.01+aa,min(st.x,st.y)))*(1.-smoothstep(.06,.32,aa));
          diffuseColor.rgb*=.943+.122*courtHash(floor(p))-.239*seam;
        }
      } else if(coating==8){
        diffuseColor.rgb*=.844+.21*courtNoise(site*.687)+.117*courtNoise(site*19.7);
      } else if(coating==4){
        vec3 ray=inverseTransformDirection(reflect(-normalize(vViewPosition),normal),viewMatrix);
        float sky=smoothstep(-.124,.52,ray.y);
        float light=step(.657,courtHash(floor(vCanedo.xy/vec2(3.21,3.54))+floor(vCanedo.z/3.13)));
        diffuseColor.rgb*=.32+.89*sky;
        totalEmissiveRadiance+=vec3(.037,.068,.107)*sky*(1.-canedoTime.y)+
          vec3(.277,.205,.117)*light*canedoTime.y;
        roughnessFactor=.237;
      } else if(coating==6){
        metalnessFactor=.443;roughnessFactor=.393;
      } else if(coating==7){
        totalEmissiveRadiance+=vec3(1.,.823,.614)*(.12+1.853*canedoTime.y);
      }
    `);
  };
  return mat;
}

function wings(f:Yard,row:Shell,mobile:boolean){
  const id=row[4],h=row[0]*.01;
  const faces:Record<number,number[]>={
    17761:[2,5],17764:[1,5,6,7],17765:[0,6,7,11],17766:[0,15,16,19],
  };
  for(const i of faces[id]??[])schoolWindows(f,row,i,mobile);
  if(id===17765){
    schoolFront(f,h);
    f.place(2985.94-cx,1249.67-cz);
    // The terracotta roof has a raised central rooflight.
    for(const side of [-1,1]){
      const x=side*7.761;
      f.quad([x,h+.032,-10.51],[x,h+.032,10.51],[0,h+.082,10.51],[0,h+.082,-10.51],0xb35e44,roof);
      f.box(x,h+.024,0,.138,.096,21.126,ivory);
      for(const z of [-10.49,10.49])
        f.quad([x,h,z],[x,h+.032,z],[0,h+.082,z],[0,h,z],0xc09974);
    }
    f.box(0,h+.084,0,2.273,.067,4.522,ivory);
    f.box(0,h+.119,0,1.804,.023,4.077,0x97bcc0,glass);
    for(let i=-2;i<=2;i++)f.box(0,h+.139,i*.836,1.943,.027,.048,steel,metal);
  }else if(id===17766){
    f.place(2984.77-cx,1293.66-cz,.005);
    for(let i=0;i<5;i++){
      const x=-7.287+i*3.611;
      f.box(x,h+.041,0,3.62,.077,50.737,i%2?0xa9a89a:0xb8b8ac,roof);
      f.box(x-1.773,h+.11,0,.107,.079,50.716,0x8e928a,metal);
    }
    for(const s of [-1,1])f.box(s*9.038,h+.177,0,.213,.362,50.794,ivory);
  }
  f.place();
}

// North setback leaves space for the circulation lane and the entrance.
const bins=[[2977.22,1233.88],[2978.53,1233.86],[2979.84,1233.84]];
function corner(f:Yard){
  f.place(2988.77-cx,1233.27-cz,PI);
  f.rod([0,.058,0],[0,5.91,0],.075,steel,metal,.047,8);
  const p=(a:number):Point=>[0,5.91+1.273*sin(a),1.27*(1-cos(a))];
  for(let i=0;i<8;i++)f.rod(p(.196*i),p(.196*(i+1)),.047,steel,metal);
  f.box(0,7.143,1.399,.287,.141,.768,iron,metal);
  f.box(0,7.065,1.388,.237,.035,.659,ivory,7);
  f.rod([0,2.447,.066],[0,2.447,.131],.321,red,0,.321,24);
  f.rod([0,2.447,.132],[0,2.447,.143],.257,0x2d5895,0,.257,24);
  f.rod([-.182,2.63,.151],[.181,2.265,.151],.036,red);
  for(const [i,[x,z]] of bins.entries()){
    f.place(x-cx,z-cz);
    f.box(0,.638,0,1.148,.906,.896,0x525f5b);
    f.box(0,1.141,0,1.188,.141,.926,[0x417456,0x37678d,0xc0a53c][i]);
    for(const s of [-1,1]){
      f.rod([s*.46,.181,-.305],[s*.54,.181,-.305],.111,iron);
      f.panel(.392*s,.689,-.451,.119,.201,ivory);
    }
  }
  f.place();
}
const fences=[
  [2975.46,1235.28,2994.10,1235.01],
  [2996.42,1234.99,3039.62,1234.47],
  [3044.68,1234.42,3086.84,1233.93],
];
const eastGate=[3086.84,1233.93,3093.91,1233.86] as const;
function boundary(f:Yard){
  let row=0;
  for(let j=fences.length-1;j>=0;j--){
    const [a,b,x,z]=fences[j];
    const w=f.face(x-cx,z-cz,a-cx,b-cz);
    const count=Math.ceil(w/3.27);
    for(let i=0;i<count;i++){
      const u=w*((i+.5)/count-.5);
      f.box(u,1.009,0,w/count,2.018,.251,0xded7c7,brick);
      f.box(u,2.025,0,w/count,.085,.317,0xc0b29c);
      f.box(u,.142,.017,w/count,.228,.274,0x94897c);
    }
    const cut=[9,20.87,24.41][j]/w;
    const end=j===2?1-5.08/w:1;
    const run=(l:number,r:number,k:number)=>{
      const width=f.face(x-cx+(a-x)*l,z-cz+(b-z)*l,x-cx+(a-x)*r,z-cz+(b-z)*r);
      picture(f,k,1.107,.143,width,1.678);
    };
    run(0,cut,row++);run(cut,end,row++);
    if(j===2){
      run(end,1,row++);
      f.box(0,1.161,.096,5.103,2.186,.064,0x1e2224);
      for(const s of [-1,1])f.box(s*2.519,1.141,.186,.063,2.163,.098,0x262524);
    }
  }
  // The eastern end meets the residence. The other two gates remain open.
  const [a,b,u,v]=eastGate;
  const width=f.face(u-cx,v-cz,a-cx,b-cz);
  for(const s of [-1,1]){
    f.box(s*width*.25,1.083,0,width*.5-.017,2.095,.121,0x1b2024,metal);
    f.box(s*(width*.5-.079),1.11,0,.139,2.193,.197,0x31343b,metal);
    f.box(s*.054,1.079,.089,.057,2.033,.076,0x222531,metal);
    for(let i=1;i<=12;i++)f.box(s*width*i/26,1.083,-.075,.026,2.043,.044,0x262a30,metal);
  }
  picture(f,8,1.078,.065,width-.256,2.009);
  for(const y of [.109,2.076])f.box(0,y,.088,width,.069,.074,0x303235,metal);
  f.box(-.138,1.004,.126,.26,.115,.071,steel,metal);
  // The black pedestrian leaves fold against the wall to leave a clear path.
  for(const [x,z] of [[2994.1,1235.01],[2996.42,1234.99],[3039.62,1234.47],[3044.68,1234.42]]){
    f.place(x-cx,z-cz);
    f.box(0,1.136,0,.138,2.269,.367,0x252a29,metal);
    if(x<3000){
      const u=x<2995?-1:1;
      f.box(.529*u,1.093,.204,1.057,2.096,.101,0x292d2d,metal);
      for(let i=0;i<8;i++)f.box((i+.5)*.131*u,1.107,.264,.018,2.093,.027,iron);
    }
  }
  f.place();
  for(const [x,z] of lights){
    f.place(x-cx,z-cz);
    f.rod([0,.021,0],[0,6.823,0],.089,steel,metal,.052,8);
    f.box(0,6.723,0,1.39,.071,.074,steel,metal);
    for(const s of [-1,1]){
      f.box(s*.491,6.83,0,.528,.318,.183,iron,metal);
      f.panel(s*.491,6.824,x<cx?.096:-.096,.463,.258,ivory,7);
    }
  }
  f.place();
}

// The row nearest the gates and its marked foot crossing are in the
// aerial view. Keep the two paths across the forecourt open at all times.
const cars:Parked[]=[
  [-28.31,-33.95,.024,0x535f77],[-23.21,-33.92,PI-.022,0xd1d4d0],
  [-20.72,-34.06,PI+.017,0x829397],[2.5,-34.39,.018,0xebe4d6,true],
];
function forecourt(f:Yard,mobile:boolean){
  for(let i=0;i<20;i++)for(let j=0;j<4;j++){
    const x=2975.32-cx+i*3.448,a=1220.72-cz+j*3.07-i*.03;
    f.quad([x,.036,a],[x,.036,a+3.07],[x+3.448,.036,a+3.04],[x+3.448,.036,a-.03],0x68676a,8);
  }
  for(const [a,count] of [[2975.45,7],[2998.43,16]]){
    for(let i=0;i<=count;i++){
      const x=a+i*2.489,z=1230.028-(x-2975.32)*.0088;
      f.box(x-cx,.043,z-cz,.082,.008,4.775,ivory);
      if(i<count)f.box(x+1.246-cx,.043,z+2.356-cz,2.489,.008,.077,ivory);
    }
  }
  for(let i=0;i<6;i++)f.box(2995.24-cx,.044,1221.44+i*.964-cz,2.752,.009,.483,ivory);
  for(let j=0;j<20;j++){
    const x=2975.32+j*3.448,z=1233.994-j*.03;
    f.box(x+1.724-cx,.045,z-cz,3.448,.067,2.054,0x944f4a,ground);
    if((x>2989.5&&x<2997.3)||x>3039.47)continue;
    f.box(x+1.724-cx,.066,z-1.071-cz,3.448,.091,.171,0xada99d);
  }
  const first=f.material.length;
  for(const car of cars)parked(f,car,mobile);
  for(let j=first;j<f.material.length;j++){
    if(f.material[j]===1)f.material[j]=metal;
    else if(f.material[j]===21)f.material[j]=glass;
  }
}

export function colegiosSolids():Part[]{
  const parts:Part[]=parkedSolids({x:cx,z:cz,yaw:0},cars);
  function wall(x:number,z:number,w:number,d:number,h:number,a=0,y=h*.5){
    parts.push({x,z,w,d,h,y,ry:-a,fixed:true,surface:'stone',color:'#b8b8ab'});
  }
  for(const [x,z,a,w,d] of fields){
    for(const s of [-1,1]){
      const end=(d*.5-1.465)*s;
      for(const t of [-1,1]){
        wall(...cross(x,z,a,t*1.55,end+.451*s),.09,1.003,2.145,a);
        wall(...cross(x,z,a,s*(w*.5+.321),t*d*.25),.138,.138,3.026,a);
      }
      wall(...cross(x,z,a,0,end+.931*s),3.124,.056,1.844,a);
      wall(...cross(x,z,a,0,end),3.142,.092,.096,a,2.117);
    }
  }
  wall(2988.77,1233.27,.151,.151,5.91);
  for(const [x,z] of bins)wall(x,z,1.148,.896,1.212);
  for(const [x,z] of lights)wall(x,z,.183,.183,6.826);
  for(const [x,z] of grove)wall(x,z,.302,.302,2.635);
  for(const [a,b,x,z] of fences)wall((a+x)*.5,(b+z)*.5,hypot(x-a,z-b),.249,2.069,atan2(z-b,x-a));
  const [a,b,x,z]=eastGate;
  wall((a+x)*.5,(b+z)*.5,hypot(x-a,z-b),.187,2.176,atan2(z-b,x-a));
  return parts;
}

export function colegios(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[],atlas=murals(mobile);
  function make(f:Yard,name:string,id?:number){
    const g=new T.Group();
    g.name=name;
    g.position.set(cx,0,cz);
    const clock={value:new T.Vector2()};
    const geo=f.finish(),coords=prints.get(f);
    if(coords){
      while(coords.length<f.material.length*2)coords.push(0,0);
      geo.setAttribute('schoolInk',new T.Float32BufferAttribute(coords,2));
    }
    const mesh=new T.Mesh(geo,yardMaterial(clock,coords?atlas:undefined));
    if(id===undefined)mesh.material.userData.vegaPaving=true;
    mesh.castShadow=mesh.receiveShadow=true;
    g.add(mesh);
    g.userData.tick=(t:number,dusk:number)=>clock.value.set(t,dusk);
    if(id!==undefined)g.userData.shellId=id;
    groups.push(g);
    return {g,clock};
  }
  const f=new Yard();
  // Subdivided apron extending up to the classroom elevations.
  function paving(x:number,z:number,n:number,m:number,w:number,d:number){
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const a=x-cx+w*i/n,b=z-cz+d*j/m,u=a+w/n,v=b+d/m;
      f.quad([a,.019,b],[a,.019,v],[u,.019,v],[u,.019,b],0xbdb7a5,ground);
    }
  }
  paving(2993.94,1235.13,15,23,55.22,68.873);
  paving(2975.51,1235.34,1,7,2.597,28.499);
  paving(2978.14,1235.34,4,1,15.78,3.795);
  for(const [x,z,a,w,d] of fields){
    f.place(x-cx,z-cz,a);
    field(f,w,d,mobile);
  }
  f.place();
  boundary(f);
  corner(f);
  forecourt(f,mobile);
  for(const [x,z,h] of grove){
    magnolia(f,x-cx,z-cz,h,mobile);
    f.place();
    f.ring(x-cx,.058,z-cz,.929,.926,0x897150,0,18);
    f.ring(x-cx,.061,z-cz,.981,.085,0xe5d6b7,0,18);
  }
  const {g,clock}=make(f,'IES Enrique Díez-Canedo · Patio y deportes');
  const geo=crown({x:1,y:0,z:0,w:1,d:1,h:1,foliage:'orange',surface:'plant',color:'#9fa166'},mobile);
  const mat=new T.MeshStandardMaterial({map:canopy,alphaTest:.32,side:T.DoubleSide,vertexColors:true,roughness:.778});
  const foliage=new T.InstancedMesh(geo,mat,grove.length);
  foliage.customDepthMaterial=plazaBreeze(mat,clock);
  for(const [i,[x,z,h]] of grove.entries()){
    const m=new T.Matrix4().makeRotationY(i*2.39);
    m.scale(new T.Vector3(5.41+i*.28,4.36,5.121));
    m.setPosition(x-cx,h,z-cz);
    foliage.setMatrixAt(i,m);
  }
  foliage.castShadow=foliage.receiveShadow=true;
  g.add(foliage);
  g.userData.dispose=()=>{foliage.dispose();atlas?.dispose();};
  for(const [rows] of Object.values(data.tiles))for(const row of rows){
    if(![17761,17764,17765,17766].includes(row[4]))continue;
    const walls=new Yard();
    wings(walls,row,mobile);
    if(walls.ids.length)make(walls,'IES Enrique Díez-Canedo · Aulas',row[4]);
  }
  return groups;
}
