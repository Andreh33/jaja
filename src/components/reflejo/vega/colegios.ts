import * as T from 'three';
import type { Part } from '../city';
import { crown } from '../orchard';
import { edge, type Valley, type Shell } from './data';
import { Yard } from './puebla';
import { magnolia } from './puebla-jardines';
import { plazaBreeze } from './montijo-breeze';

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
function yardMaterial(clock:T.IUniform<T.Vector2>){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.844});
  mat.customProgramCacheKey=()=>'canedo-exterior-1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.canedoTime=clock;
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
    `+shader.fragmentShader.replace('#include <metalnessmap_fragment>',`
      #include <metalnessmap_fragment>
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
    17761:[2,5],17764:[1,5,6,7],17765:[0,1,5,6,7,11],17766:[0,15,16,19],
  };
  for(const i of faces[id]??[])schoolWindows(f,row,i,mobile);
  if(id===17765){
    f.place(2985.94-cx,1249.67-cz);
    // The terracotta roof has a raised central rooflight.
    for(const side of [-1,1]){
      const x=side*7.761;
      f.quad([x,h+.087,-10.51],[x,h+.087,10.51],[0,h+.624,10.51],[0,h+.624,-10.51],0xb35e44,roof);
      f.box(x,h+.064,0,.138,.152,21.126,ivory);
      for(const z of [-10.49,10.49])
        f.quad([x,h,z],[x,h+.087,z],[0,h+.624,z],[0,h,z],0xc09974);
    }
    f.box(0,h+.547,0,2.273,.347,4.522,ivory);
    f.box(0,h+.735,0,1.804,.091,4.077,0x97bcc0,glass);
    for(let i=-2;i<=2;i++)f.box(0,h+.789,i*.836,1.943,.053,.048,steel,metal);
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
const fences=[
  [2975.46,1235.28,2992.61,1235.01],
  [2997.97,1234.99,3039.62,1234.47],
  [3044.68,1234.42,3086.84,1233.93],
];
function boundary(f:Yard,mobile:boolean){
  for(const [a,b,x,z] of fences){
    const w=f.face(a-cx,b-cz,x-cx,z-cz);
    const n=Math.ceil(w/3.86),bay=w/n;
    f.box(0,.325,0,w,.65,.269,0xd5c8af,brick);
    f.box(0,.654,0,w,.087,.312,0xd5c7ac);
    for(let i=0;i<=n;i++){
      const u=i*bay-w*.5;
      f.box(u,1.174,0,.191,2.348,.197,0xb7af9c);
      f.box(u,2.337,0,.239,.062,.243,0xe6dcc4);
      if(!i)continue;
      for(const y of [.741,2.183])f.box(u-.5*bay,y,0,bay,.047,.048,iron,metal);
      const bars=mobile?18:26;
      for(let j=1;j<bars;j++)f.panel(u-bay*j/bars,1.456,0,.024,1.441,iron,metal);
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

export function colegiosSolids():Part[]{
  const parts:Part[]=[];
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
  for(const [x,z] of lights)wall(x,z,.183,.183,6.826);
  for(const [x,z] of grove)wall(x,z,.302,.302,2.635);
  for(const [a,b,x,z] of fences)wall((a+x)*.5,(b+z)*.5,hypot(x-a,z-b),.249,2.29,atan2(z-b,x-a));
  return parts;
}

export function colegios(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[];
  function make(f:Yard,name:string,id?:number){
    const g=new T.Group();
    g.name=name;
    g.position.set(cx,0,cz);
    const clock={value:new T.Vector2()};
    const mesh=new T.Mesh(f.finish(),yardMaterial(clock));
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
  boundary(f,mobile);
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
  g.userData.dispose=()=>foliage.dispose();
  for(const [rows] of Object.values(data.tiles))for(const row of rows){
    if(![17761,17764,17765,17766].includes(row[4]))continue;
    const walls=new Yard();
    wings(walls,row,mobile);
    if(walls.ids.length)make(walls,'IES Enrique Díez-Canedo · Aulas',row[4]);
  }
  return groups;
}
