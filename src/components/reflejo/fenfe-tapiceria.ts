import * as T from 'three';
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import {assembly} from './pistas-formas';

type Frame=ReturnType<typeof assembly>;
export const silver=0xa9aea9,ivory=0xe7dccc,trim=0x757978,ink=0x252a30;
const upholstery=0x304b74,pad=0x344c64;
const {PI,sin,cos,abs,sign,pow}=Math;
const sides=[-1,1];

export function rounded(f:Frame,x:number,y:number,z:number,w:number,h:number,d:number,r:number,color:number,rx=0){
 f.put(new RoundedBoxGeometry(w,h,d,1,r).rotateX(rx),x,y,z,color);
}

// Each section is the height, half-width, central loft and thickness of
// the foam. Slight hollows separate the lumbar, shoulder and head pads.
const stations=[
 [1.046,.164,-.074,.039],[1.093,.204,-.059,.063],[1.188,.207,-.064,.079],
 [1.273,.206,-.078,.074],[1.284,.205,-.084,.071],[1.298,.205,-.08,.074],
 [1.526,.201,-.114,.073],[1.689,.192,-.133,.075],[1.716,.191,-.135,.069],
 [1.728,.193,-.134,.076],[1.803,.207,-.138,.086],[1.919,.213,-.147,.091],
 [1.974,.206,-.151,.081],[2.001,.187,-.153,.062],[2.013,.16,-.157,.027],
 [2.015,.15,-.157,0],
];
function back(){
 const position:number[]=[],triangles:number[]=[],n=16;
 const soft=(n:number)=>sign(n)*pow(abs(n),.424);
 for(const [j,[height,width,z,loft]] of stations.entries()){
  for(let i=0;i<n;i++){
   const a=2*PI*i/n,u=soft(sin(a)),depth=soft(cos(a));
   const wing=depth>0?loft*pow(abs(u),3.25)*.536:0;
   position.push(width*u,height,z+depth*loft+wing);
   if(j===0)continue;
   const p=j*n+i,q=j*n+(i+1)%n;
   triangles.push(p-n,q-n,p,q-n,q,p);
  }
 }
 const shell=new T.BufferGeometry();
 shell.setAttribute('position',new T.Float32BufferAttribute(position,3));
 shell.setIndex(triangles);shell.computeVertexNormals();
 return shell;
}

// The same warm internal illumination must read in a dark tunnel and
// under direct sunshine. Keep a little actual sky and sunlight response,
// but limit the contribution from outside the roof. No extra light passes.
export function finish(f:Frame,name:string,cloth=false){
 const mesh=f.mesh(name,cloth?.74:.486,.077);
 const material=mesh.material;
 mesh.receiveShadow=false;
 material.customProgramCacheKey=()=>cloth?'md599-fabric-v1':'md599-cabin-v1';
 material.onBeforeCompile=shader=>{
  shader.vertexShader='varying vec3 vCar; varying float vWash;\n'+shader.vertexShader.replace(
   '#include <begin_vertex>',`
   #include <begin_vertex>
   vCar=position;
   vWash=.802+.23*normal.y+.109*normal.z-.065*abs(normal.x);
   `);
  shader.fragmentShader='varying vec3 vCar; varying float vWash;\n'+shader.fragmentShader.replace(
   '#include <opaque_fragment>',`
   float ambientWash=mix(.625,1.,smoothstep(.59,1.32,vCar.y));
   vec3 tintMD=vec3(1.,.976,.921);
   ${cloth?`
    float denim=step(diffuseColor.r*1.41,diffuseColor.b);
    vec2 weave=vCar.xy+vec2(.34,.84)*vCar.z;
    float nearWeave=1.-smoothstep(.0008,.004,length(fwidth(weave)));
    float yarn=sin(dot(weave,vec2(1510.,670.)))*sin(dot(weave,vec2(-62.,1380.)));
    float seam=1.-smoothstep(.0016,.0048,min(abs(vCar.y-1.284),abs(vCar.y-1.716)));
    ambientWash*=1.+denim*(.15*nearWeave*yarn-.187*seam-.162*smoothstep(.206,.272,abs(vCar.x)));
   `:`
    float floorMask=1.-step(.624,vCar.y);
    vec2 grain=floor(vCar.xz*245.);
    float speck=fract(sin(dot(mod(grain,185.),vec2(17.73,49.57)))*4321.77);
    float glint=1.-smoothstep(.004,.012,length(fwidth(vCar.xz)));
    float aisle=1.-smoothstep(.254,.815,abs(vCar.z));
    ambientWash=mix(ambientWash,(.54+.52*aisle)*(1.-glint*.25*step(.894,speck)),floorMask);
    tintMD+=aisle*floorMask*vec3(.113,.041,-.044);
   `}
   vec3 cabinLight=diffuseColor.rgb*ambientWash*vWash*tintMD;
   outgoingLight=cabinLight*.818+min(outgoingLight,diffuseColor.rgb*1.377+.02)*.218;
   #include <opaque_fragment>
   `);
 };
 return mesh;
}

// Local +Z points forward from a pair of seats. A single instanced draw
// carries the two cushions, armrests, power outlets and steel pedestals.
export function pair(){
 const f=assembly();
 for(const d of sides){
  const x=.223*d;
  f.put(back(),x,0,0,upholstery);
  rounded(f,x,1.082,.109,.409,.132,.468,.052,0x2d466d,-.063);
  f.box(x,.994,.096,.408,.076,.465,ivory);
  f.box(x,.941,.047,.357,.043,.382,trim);
  f.box(x,.786,.024,.094,.328,.295,0x88877b);
  f.box(x,.649,.024,.141,.064,.378,trim);
  // Piping along the seat nose and a shallow rear tray.
  f.bar([x-.163,1.094,.343],[x+.163,1.094,.343],.0037,0x5f7391,5);
  f.box(x,1.426,-.203,.338,.313,.039,0xb7b0a7);
  f.box(x,1.436,-.227,.305,.248,.021,ivory);
  f.box(x,1.56,-.241,.057,.032,.016,trim);
 }
 for(const x of [-.437,0,.437]){
  f.box(x,1.126,.057,.04,.235,.49,ivory);
  f.box(x,1.255,-.057,.042,.298,.164,ivory);
  f.bar([x-.026,1.329,-.029],[x+.026,1.329,-.029],.048,0xcac1ae,9);
  const upright=x===0;
  rounded(f,x,upright?1.506:1.336,upright?-.042:.117,.058,.068,.392,.024,pad,upright?PI*.474:0);
  f.box(x,1.201,.305,.027,.014,.006,trim);
 }
 for(const z of [.142,.211]){
  f.box(0,1.25,z,.051,.014,.06,0x101419);
  f.bar([0,1.256,z],[0,1.26,z],.021,0x41484d,10);
  for(const d of sides)f.bar([d*.009,1.26,z],[d*.009,1.262,z],.004,0x08090a,5);
 }
 return finish(f,'599 · Pareja de butacas',true);
}
