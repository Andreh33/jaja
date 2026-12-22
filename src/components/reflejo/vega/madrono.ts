import * as T from 'three';
import type { Part } from '../city';
import { crown } from '../orchard';
import { Yard } from './puebla';
import { magnolia, palmStem } from './puebla-jardines';
import { bench } from './puebla-hierro';
import { plazaBreeze } from './montijo-breeze';
import { inlay } from './firme-local';
import type { Pair } from './parques-plano';

type Point=[number,number,number];
const { sin, cos, PI }=Math;
// Local frame bounded by Madroño, the two branches of Santo Toribio and Castaño.
// The southern planting follows the perspective from the Madroño crossing.
const ox=3114.25,oz=598,angle=.086;
const palms=[
  [-10.47,34.04,.91,2.38,1.98],
  [-4.45,34.6,1.76,6.12,4.37],
  [.51,35.14,1.06,3.54,3.04],
  [5.72,35.39,1.36,3.76,3.77],
  [10.85,35.74,1.49,5.63,4.12],
  [-3.85,22.45,6.84,6.3,5.65],
  [3.59,22.26,7.43,6.08,5.59],
] as const;
const grove=[
  [-12.29,18.48,5.21,6.63,6.91],[12.72,17.92,4.31,6.37,5.09],
  [10.62,9.74,4.04,5.33,4.48],[-10.22,5.74,3.89,5.52,4.68],
  [-8.98,-6.27,4.06,6.04,5.41],[8.93,-10.01,4.55,5.46,4.72],
  [10.93,-24.12,4.21,5.72,4.47],[-10.09,-26.34,4.59,6.4,5.52],
  [-5.62,-32.62,3.93,5.09,4.66],[7.54,-33.15,4.22,5.65,4.81],
] as const;
const lamps=[[1.26,39.96],[2.43,17.2],[-2.41,1.52],[2.46,-18.54],[-2.42,-35.62]];
const benches=[[-2.36,15.46],[2.44,6.04],[-2.35,-8.4],[2.41,-23.7],[-2.37,-31.06]];
const stone=0xbaa98c,iron=0x373936,frost=0xf5ebd2;
const lawn=2,path=3,bulb=4;

export function madronoSolids():Part[]{
  const parts:Part[]=[];
  function obstacle(u:number,v:number,w:number,d:number,h:number,round=true){
    const x=ox+cos(angle)*u+sin(angle)*v,z=oz-sin(angle)*u+cos(angle)*v;
    parts.push({x,z,w,h,d,y:h*.5,ry:angle,fixed:true,surface:'stone',color:'#857966',
      ...(round?{shape:'cylinder' as const}:{})});
  }
  for(const [x,z,h] of palms)obstacle(x,z,.69,.69,h);
  for(const [x,z,h] of grove)obstacle(x,z,.34,.34,h);
  for(const [x,z] of lamps)obstacle(x,z,.143,.143,4.45);
  for(const [x,z] of benches){
    obstacle(x,z,.64,2.02,1.06,false);
    obstacle(x,z+1.67,.43,.43,.98);
  }
  return parts;
}

function grounds(f:Yard,mobile:boolean){
  // The park remains flush with the surrounding public pavement.
  const pad=(x:number,z:number,w:number,d:number,y:number,tint:number)=>{
    inlay(f,[[x-w/2,z-d/2],[x+w/2,z-d/2],[x+w/2,z+d/2],[x-w/2,z+d/2]],
      [ox,oz],angle,y,tint,path);
  };
  pad(0,0,32.2,81.1,.094,0xcac6b9);
  const corners=[[-14.28,-38.9],[14.28,-38.9],[14.28,38.93],[-14.28,38.93]];
  const edge:number[]=[];
  for(const [x,z] of corners){
    const a=PI*.5*(x<0?(z<0?2:1):(z<0?3:0));
    for(let i=0;i<6;i++)edge.push(x+.895*cos(a+PI*i/10),z+.895*sin(a+PI*i/10));
  }
  // The straight sides also need intermediate vertices at kerb height.
  const rim:Pair[]=[];
  for(let i=0;i<edge.length;i+=2){
    const a=edge[i],b=edge[i+1],u=edge[(i+2)%edge.length],v=edge[(i+3)%edge.length];
    const steps=Math.ceil(Math.hypot(u-a,v-b)/2.5);
    for(let k=0;k<steps;k++)rim.push([a+(u-a)*k/steps,b+(v-b)*k/steps]);
  }
  f.wall(rim.flat(),.081,.122,0xb1a592);
  inlay(f,rim,[ox,oz],angle,.122,0xb1a592,0);
  inlay(f,rim.map(([u,v])=>[u*.993,v*.993]),[ox,oz],angle,.128,0x899048,lawn);
  pad(0,-6.091,3.704,66.272,.139,0xd7c9ae);
  for(const side of [-1,1])pad(side*1.846,-6.11,.121,66.247,.147,stone);
  // A pair of rounded cross paths serves the benches and the tall palms.
  for(const z of [25.51,-15.31]){
    for(let i=0;i<32;i++){
      const pt=(j:number,t:number):Point=>[(j-16)*.948,.155,z+1.74*sin(PI*j/32)+t];
      f.quad(pt(i,-1.14),pt(i,1.14),pt(i+1,1.14),pt(i+1,-1.14),0xd6c6a9,path);
      for(const d of [-1,1])f.quad(pt(i,1.14*d),pt(i,1.267*d),pt(i+1,1.267*d),pt(i+1,1.14*d),stone);
    }
  }
  for(const [x,z] of benches){
    f.box(x,.133,z+.362,1.098,.023,3.478,0xcbb99c,path);
    f.place(x,z,-Math.sign(x)*PI*.5);
    bench(f,0,0,mobile);
    f.place(x,z+1.67);
    f.rod([0,.136,0],[0,.886,0],.057,iron);
    f.rod([0,.365,0],[0,.954,0],.152,0x48534c,0,.204,12);
    f.rod([0,.956,0],[0,.973,0],.208,0x191d1b,0,.208,12);
    f.ring(0,.975,0,.216,.043,iron,0,12);
    for(let j=0;j<12;j++){
      const a=j*PI/6;
      f.rod([.158*cos(a),.399,.158*sin(a)],[.2*cos(a),.934,.2*sin(a)],.009,iron,0,.009,3);
    }
    f.place();
  }
}

function lamppost(f:Yard,x:number,z:number,modern:boolean){
  f.place(x,z);
  f.rod([0,.084,0],[0,.387,0],.107,iron,0,.082,8);
  f.rod([0,.373,0],[0,4.014,0],.072,iron,0,.039,8);
  if(modern){
    for(const side of [-1,1]){
      f.rod([0,3.987,0],[side*.144,4.221,0],.017,iron);
      f.rod([side*.144,4.221,0],[side*.176,4.371,0],.017,iron);
    }
    f.rod([0,4.255,0],[0,4.377,0],.119,frost,bulb,.201,12);
    f.rod([0,4.355,0],[0,4.422,0],.255,iron,0,.247,12);
    f.rod([0,4.422,0],[0,4.464,0],.247,0xb3a893,0,.126,12);
  }else{
    for(const side of [-1,0,1]){
      const u=side*.51,y=4.123-Math.abs(side)*.265;
      if(side){
        f.rod([0,3.279,0],[u,3.599,0],.035,iron);
        f.rod([u,3.581,0],[u,y,0],.035,iron);
      }
      f.rod([u,y-.139,0],[u,y-.071,0],.056,iron,0,.137,6);
      f.rod([u,y-.071,0],[u,y+.223,0],.113,frost,bulb,.152,6);
      f.rod([u,y+.223,0],[u,y+.359,0],.197,iron,0,.029,6);
      for(const s of [-1,1])f.rod([u+.112*s,y-.069,0],[u+.158*s,y+.226,0],.012,iron);
    }
  }
  f.place();
}

function young(f:Yard,x:number,z:number,h:number,r:number,mobile:boolean){
  f.place(x,z);
  const width=r*.037+.25;
  const radius=(t:number)=>width*(.91+.118*sin(PI*t*1.5)-.238*t*t);
  for(let i=0;i<6;i++){
    const a=i/6,b=(i+1)/6;
    f.rod([0,.113+(h-.113)*a,0],[0,.113+(h-.113)*b,0],radius(a),0x6a4830,0,radius(b),11);
  }
  // Old frond bases wrap the trunk in interlocking diagonal rows.
  const n=mobile?9:13,rows=Math.ceil(h*(mobile?7:10));
  for(let j=0;j<rows;j++)for(let i=0;i<n;i++){
    const a=(i+.5*(j%2))*2*PI/n,t=(j+.5)/rows;
    const at=(u:number,v:number,d:number):Point=>{
      const b=a+u*PI/n,k=t+v/rows,l=radius(k)+d;
      return [cos(b)*l,.133+(h-.133)*k,sin(b)*l];
    };
    f.quad(at(0,-.84,.006),at(-1,0,.019),at(0,.93,.062),at(1,0,.019),
      [0x9f7753,0x8c694d,0xaf8963,0x856147][(i+j*3)%4]);
  }
  f.place();
}
function surface(clock:T.IUniform<T.Vector2>){
  const mat=new T.MeshStandardMaterial({vertexColors:true,side:T.DoubleSide,roughness:.86});
  mat.customProgramCacheKey=()=>'madrono-lawn-1';
  mat.onBeforeCompile=shader=>{
    shader.uniforms.squareClock=clock;
    const varying='varying vec3 vGarden;\n';
    shader.vertexShader='attribute float coat;\n'+varying+shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n vGarden=vec3(position.xz,coat);');
    shader.fragmentShader=varying+`
      uniform vec2 squareClock;
      float gardenSeed(vec2 uv) {
        vec3 a=fract(uv.xyx*vec3(.244,.158,.216));
        a+=dot(a,a.yzx+31.865);
        return fract((a.x+a.y)*a.z);
      }
      float gardenPatch(vec2 uv) {
        vec2 i=floor(uv), f=fract(uv);
        f=f*f*(3.-2.*f);
        return mix(mix(gardenSeed(i),gardenSeed(i+vec2(1.,0.)),f.x),
                   mix(gardenSeed(i+vec2(0.,1.)),gardenSeed(i+1.),f.x),f.y);
      }
    `+shader.fragmentShader.replace('#include <color_fragment>',`
      #include <color_fragment>
      vec2 p=vGarden.xy;
      int kind=int(vGarden.z+.5);
      if(kind==2||kind==3){
        float speckle=(gardenSeed(floor(p*107.))-.5)*(1.-smoothstep(.004,.072,length(fwidth(p))));
        if(kind==2){
          float worn=gardenPatch(p*.47)*.64+gardenPatch(p*1.78)*.36;
          float tuft=gardenPatch(p*24.4)-.5;
          diffuseColor.rgb*=mix(vec3(.48,.84,.71),vec3(1.47,.84,.84),smoothstep(.24,.78,worn));
          diffuseColor.rgb*=.94+tuft*.51+speckle*.54;
        }else{
          vec2 uv=p*2.;
          vec2 line=abs(fract(uv+.5)-.5);
          vec2 seam=1.-smoothstep(vec2(.003),vec2(.014)+fwidth(uv),line);
          float fade=1.-smoothstep(.022,.243,length(fwidth(uv)));
          diffuseColor.rgb*=.944+.106*gardenSeed(floor(uv))-.36*max(seam.x,seam.y)*fade+speckle*.239;
        }
      } else if(kind==4){
        totalEmissiveRadiance+=vec3(1.,.693,.37)*(.31+1.93*squareClock.y);
      }
    `);
  };
  return mat;
}

export function madrono(mobile:boolean,canopy:T.Texture):T.Group{
  const group=new T.Group();
  group.name='Plaza de Santo Toribio · Madroño';
  group.position.set(ox,0,oz);
  group.rotation.y=angle;
  const f=new Yard(),time={value:new T.Vector2()};
  grounds(f,mobile);
  for(const [x,z] of lamps)lamppost(f,x,z,z>39);
  const leaves=new T.MeshStandardMaterial({
    roughness:.774,side:T.DoubleSide,vertexColors:true,alphaTest:.32,map:canopy,emissive:0x171f0d
  });
  const depth=plazaBreeze(leaves,time);
  const trees:T.InstancedMesh[]=[];
  for(const kind of ['palm','orange'] as const){
    const palm=kind==='palm',list=palm?palms:grove;
    const g=crown({x:1,y:0,z:0,w:1,d:1,h:1,foliage:kind,surface:'plant',color:'#838543'},mobile);
    if(palm){
      // Pruning removes the long drooping skirt from this row of young palms.
      const pos=g.getAttribute('position');
      for(let j=0;j<pos.count;j++){
        const d=Math.hypot(pos.getX(j),pos.getZ(j));
        pos.setY(j,pos.getY(j)+.615*d*d+.49*d);
      }
      g.computeBoundingSphere();
    }
    const mesh=new T.InstancedMesh(g,leaves,list.length);
    mesh.name=palm?'Palmeras de Madroño':'Arboleda de Santo Toribio';
    const m=new T.Matrix4(),v=new T.Vector3();
    for(const [i,[x,z,h,w,l]] of list.entries()){
      if(palm){
        if(i<5)young(f,x,z,h,w,mobile);
        else palmStem(f,x,z,mobile,h);
      }else magnolia(f,x,z,h,mobile);
      f.place();
      f.ring(x,.131,z,palm?.682:.956,palm?.665:.939,0x766342,0,15);
      m.makeRotationY(i*2.39);
      m.scale(v.set(w,l,w*(palm?1:.886)));
      m.setPosition(x+(palm&&i>4?.064:0),palm?h+.053*l:h,z+(palm&&i>4?.07:0));
      mesh.setMatrixAt(i,m);
      mesh.setColorAt(i,new T.Color(palm?[0xeef2bc,0xfff6b6,0xe8edbd][i%3]:[0xc0dfca,0xdbe5cb,0xe1eccc][i%3]));
    }
    mesh.castShadow=mesh.receiveShadow=true;
    mesh.customDepthMaterial=depth;
    group.add(mesh);
    trees.push(mesh);
  }
  const base=new T.Mesh(f.finish(),surface(time));
  base.castShadow=base.receiveShadow=true;
  group.add(base);
  group.userData.tick=(elapsed:number,night:number)=>time.value.set(elapsed,night);
  group.userData.dispose=()=>{for(const t of trees)t.dispose();};
  return group;
}
