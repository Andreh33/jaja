import * as T from 'three';
import type { Part } from '../city';
import { edge, type Valley, type Shell } from './data';
import { entry } from './access';
import { Yard } from './puebla';
import { board, fixture, groupAt, type Pose } from './mercoguadiana-kit';
import { brick, furnish, lens, plaster, sheet, zinc } from './avenidas-acabados';

type P=[number,number,number];
const {sin,cos,PI}=Math;
const iron=0x242526,white=0xf7f4e9,ivory=0xf2e5c7,sand=0xc6a37f;
const cream=0xffefd0,vanilla=0xf3daaa,peach=0xefc4a0,red=0x922f24;
const stone=26,glass=27,cloth=28;
const sides=[-1,1];
const plots=new Map([
  [17674,4],[17676,7],[14413,1],[14414,0],[14389,0],[14391,1],[14392,4],
]);
export function pueblaFront(id?:number,i?:number){
  return id!==undefined && i!==undefined && plots.get(id)===i;
}
function sites(data:Valley){
  const found=new Map<number,Shell>();
  for(const [rows] of Object.values(data.tiles))for(const row of rows)
    if(plots.has(row[4]))found.set(row[4],row);
  return found;
}
const line={x:2953.31,z:471.17,yaw:Math.atan2(5.8,24.5)};
const signs=[[3.408,8.477],[2.774,-4.844]];
const lamp=[3.35,10.384];
const pots=[-2.827,1.492,2.869];
const faceOf=(row:Shell,i=plots.get(row[4])!)=>edge(row,i,(i+1)%row[5][0]);

export function crucesSolids(data:Valley):Part[]{
  const rows=sites(data),home=rows.get(17676),bar=rows.get(14413);
  const parts:Part[]=[];
  for(const [x,z] of [...signs,lamp])
    parts.push({...fixture(line,x,z,.122,.122,z===lamp[1]?5.62:2.856),shape:'cylinder'});
  if(home){
    const p=faceOf(home);
    // The party wall follows the existing plot at a slight angle.
    parts.push(fixture(p,-7.39,-3.275,6.56,6.55,3.546));
    parts.push(fixture(p,-3.662,-.073,.911,.163,3.546));
    parts.push({...fixture(p,1.502,-1.977,9.361,3.986,2.373),y:5.82,surface:'stone'});
  }
  if(bar)for(const x of pots)parts.push({
    ...fixture(faceOf(bar),x,.264,.593,.453,.627),surface:'stone',
  });
  return parts;
}

// One opaque batch per independently hidden shell. Reuse street lighting
// and its wet-paving material, adding grain only to the dressed plinths.
function finish(g:T.Group,f:Yard,canopy:T.Texture,mobile:boolean){
  furnish(g,f,[],canopy,mobile,true);
  const mesh=g.getObjectByName('Alcorques y mobiliario') as T.Mesh<T.BufferGeometry,T.MeshStandardMaterial>;
  const mat=mesh.material,build=mat.onBeforeCompile;
  mat.customProgramCacheKey=()=> 'vega-puebla-cruces-1';
  mat.onBeforeCompile=(s,r)=>{
    build.call(mat,s,r);
    s.fragmentShader=s.fragmentShader.replace('#include <lights_physical_fragment>',`
      if(layer==26){
        vec2 face=vec2(streetPoint.x+streetPoint.z,streetPoint.y);
        float pebble=kiln(floor(face*151.))-.5;
        float fade=1.-smoothstep(.002,.014,fwidth(face.y));
        float vein=kiln(floor(face*12.))-.5;
        diffuseColor.rgb*=1.+.66*fade*pebble+.143*vein*fine;
        roughnessFactor=.93;
      }else if(layer==27){
        float grazing=1.-clamp(dot(normal,normalize(vViewPosition)),0.,1.);
        diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.39,.55,.68),.086+.37*grazing*grazing);
        roughnessFactor=.213;
      }else if(layer==28){
        vec2 fibre=vec2(streetPoint.x*72.,streetPoint.z*113.);
        diffuseColor.rgb*=1.+(kiln(floor(fibre))-.5)*.084*(1.-smoothstep(.13,.74,fwidth(fibre.x)));
        roughnessFactor=.9;
      }
      #include <lights_physical_fragment>
    `);
  };
}

function crossings(f:Yard){
  const black=0x1d2428,blue=0x11609e;
  for(const [x,z] of signs){
    f.place(x,z);
    f.rod([0,.076,0],[0,2.716,0],.039,0x939698,zinc);
    f.rod([0,.077,0],[0,.166,0],.099,0x60615c,zinc,.093);
    f.box(0,2.463,.063,.713,.713,.039,0x90979b,zinc);
    f.panel(0,2.463,.086,.687,.687,white);
    f.panel(0,2.463,.09,.656,.656,blue);
    f.quad([-.286,2.225,.094],[.286,2.225,.094],[.009,2.736,.094],[-.009,2.736,.094],white);
    for(let i=-2;i<=2;i++)f.panel(i*.096,2.262,.098,.064,.03,black);
    f.rod([.032,2.563,.1],[.032,2.563,.114],.031,black,0,.031,10);
    f.rod([-.018,2.411,.103],[.015,2.529,.103],.032,black);
    for(const d of sides){
      f.rod([-.018,2.416,.103],[d*.091,2.298,.103],.016,black);
      f.rod([0,2.503,.103],[d*.081,2.439,.103],.014,black);
      f.box(0,2.46+d*.179,.034,.597,.028,.043,0x777e81,zinc);
    }
  }
  f.place(lamp[0],lamp[1]);
  f.rod([0,.077,0],[0,.46,0],.136,0x72787a,zinc,.104,10);
  f.rod([0,.454,0],[0,5.576,0],.098,0x929897,zinc,.057,10);
  f.rod([0,5.533,0],[-.444,5.633,0],.052,0x575958,zinc);
  f.box(-.739,5.641,0,.701,.078,.297,0x535b5c,zinc);
  f.box(-.803,5.685,0,.484,.033,.223,0x6a6e6c,zinc);
  f.box(-.771,5.59,0,.51,.039,.216,0xf5ebce,lens);
}

function doorway(f:Yard,row:Shell,col:number,base:number,k=plaster){
  const door=entry(row)!,face=faceOf(row),w=face.w,h=face.h;
  const cut=door.half;
  for(const s of sides){
    const x=s*(w/4+cut/2),span=w/2-cut;
    f.box(x,h*.5,.024,span,h,.065,col,k);
    f.box(x,.409,.061,span,.71,.041,base,stone);
    f.box(x,.769,.087,span,.039,.016,base);
    f.box(s*(cut+.061),1.179,.092,.113,2.29,.116,0xeee1c6);
    f.box(s*(cut+.021),1.177,.049,.034,2.215,.105,0x656361,zinc);
  }
  f.box(0,(h+2.291)/2,.023,cut*2,h-2.291,.066,col,k);
  f.box(0,2.366,.091,cut*2+.245,.148,.118,ivory);
  f.box(0,.084,.093,cut*2+.216,.075,.335,0xbfb5a4,stone);
  f.box(0,h-.096,.07,w,.19,.172,ivory);
  f.box(0,h+.016,.092,w+.029,.053,.233,white);
}

// The lintel is a shallow segment with a recessed inner return. The glass
// and forged bars stay behind the outer arris even at a grazing angle.
function opening(f:Yard,x:number,y:number,w:number,h:number,balcony:boolean,mobile:boolean){
  const top=y+h,trim=.155;
  const at=(i:number,d:number,z:number):P=>{
    const t=i/14-1;
    return [x+t*(w*.5+d),top+.214*(1-t*t)+d,z];
  };
  f.panel(x,y+h/2,.095,w,h,0x273b42,glass);
  for(let i=0;i<28;i++){
    f.quad(at(i,0,.188),at(i+1,0,.188),at(i+1,trim,.188),at(i,trim,.188),cream,plaster);
    f.quad(at(i,0,.093),at(i+1,0,.093),at(i+1,0,.188),at(i,0,.188),0xc9a98c);
    f.quad(at(i,trim,.188),at(i+1,trim,.188),at(i+1,trim,.046),at(i,trim,.046),ivory);
    f.quad([at(i,0,0)[0],top-.004,.095],[at(i+1,0,0)[0],top-.004,.095],
      at(i+1,0,.095),at(i,0,.095),0x726456);
  }
  for(const s of sides){
    f.box(x+s*(w+trim)/2,y+h/2,.12,trim,h,.137,cream,plaster);
    f.box(x+s*(w/2-.039),y+h/2,.111,.063,h,.058,0x766c5b,zinc);
    f.box(x+s*(w/2+.065),top-.051,.163,.232,.088,.134,ivory);
    f.panel(x+s*w*.24,y+h*.756,.104,w*.406,h*.388,0x607786,glass);
  }
  f.box(x,y+h/2,.108,.053,h,.034,0xe3dccb,zinc);
  f.box(x,top-.041,.115,w,.078,.096,ivory);
  f.box(x,top+.276,.195,.184,.201,.06,0xe3c7a2);
  const depth=balcony?.519:.196,reach=balcony?.264:0;
  f.box(x,y-.054,depth*.53,w+trim*2+reach*2,.115,depth+.194,ivory);
  const last=balcony?.929:h-.04,span=w+reach*2;
  for(const dy of [.088,last-.127,last])f.box(x,y+dy,depth,span,.033,.039,iron,zinc);
  for(const s of sides){
    const u=x+s*span*.5;
    f.box(u,y+last/2,depth,.041,last,.045,iron,zinc);
    if(balcony)for(const dy of [.088,last])f.box(u,y+dy,depth/2,.034,.034,depth,iron,zinc);
  }
  const n=Math.ceil(span/.132);
  for(let i=1;i<n;i++){
    const u=x+(i/n-.5)*span;
    f.box(u,y+last/2,depth,.017,last,.019,iron,zinc);
    if(!mobile||i%2===0){
      const shape=(d:number,s:number):P=>[u+d,y+last*.446+s,depth+.008];
      for(const d of sides)for(const s of sides)
        f.rod(shape(0,s*.138),shape(d*.047,0),.008,iron,zinc,.008,4);
    }
  }
}

function garageDoor(f:Yard,x:number,w:number,h:number,tint:number,mobile:boolean){
  f.box(x,h*.5+.039,.094,w,h,.086,tint,sheet);
  const n=Math.ceil(w/.137);
  if(!mobile)for(let i=1;i<n;i++)f.box(x+(i/n-.5)*w,h/2+.033,.145,.013,h-.038,.02,tint,zinc);
  for(const s of sides){
    f.box(x+s*(w/2+.081),h/2+.041,.114,.162,h,.126,cream);
    f.box(x,h*.5+.045+s*(h*.5-.041),.144,w,.079,.047,0x444642,zinc);
  }
  f.box(x,h+.121,.121,w+.324,.164,.136,cream);
  f.box(x,h+.222,.128,w+.367,.054,.172,ivory);
  f.box(x+.039,1.044,.194,.182,.047,.051,0x222522,zinc);
}

function cabrilla(f:Yard,mobile:boolean){
  const half=3.1957;
  // Continue the upper floor over the shorter vestibule. Its side return
  // ends on the rear party line, leaving the Brocense doorway untouched.
  f.prism([-half,.035,6.268,.035,6.268,-4.132,-half,-4.132],3.711,6.991,vanilla,plaster);
  f.box(0,1.889,.024,half*2,3.737,.046,vanilla,plaster);
  for(const [x,w] of [[-2.95,.482],[1.827,2.733]]){
    f.box(x,.467,.074,w,.796,.064,sand,stone);
    f.box(x,.882,.088,w,.044,.089,0xd7b997);
  }
  garageDoor(f,-1.12,3.073,2.58,0x878788,mobile);
  opening(f,1.842,1.017,1.486,1.475,false,mobile);
  for(const x of [-1.654,1.632,4.822])opening(f,x,3.938,1.579,2.014,true,mobile);
  f.box(1.544,3.611,.13,9.532,.145,.238,cream);
  f.box(1.544,3.711,.143,9.551,.063,.272,ivory);
  f.box(1.544,6.752,.088,9.517,.157,.18,0xdac6a0);
  f.box(1.544,6.872,.135,9.575,.107,.316,cream);
  f.box(1.544,6.969,.172,9.606,.088,.399,ivory);
  f.rod([-3.092,.075,.132],[-3.092,6.879,.132],.047,0xb5a98f,zinc);
  for(let i=0;i<5;i++)f.box(-3.092,.385+i*1.418,.139,.11,.042,.105,0x6a665b,zinc);
  // One-storey flat-roofed annex on the empty strip north of the house.
  const path=[-10.67,0,-3.196,0,-4.037,-6.55,-10.67,-6.55];
  f.prism(path,0,3.466,white,plaster);
  f.prism([-10.748,.084,-3.199,.084,-4.046,-6.622,-10.748,-6.622],3.461,3.547,0xccc6b9);
  f.box(-10.68,.251,-3.275,.035,.357,6.55,0xb1a99e,stone);
  f.box(-6.951,.25,.029,7.36,.389,.072,0xb1a99e,stone);
  garageDoor(f,-7.134,4.741,2.664,0x393e41,mobile);
  f.box(-7.117,3.181,.073,7.12,.106,.157,0xebebe3);
  f.box(-10.218,1.623,.073,.226,.237,.099,0xb8b8b2,zinc);
  for(let i=0;i<4;i++)f.box(-10.218,1.573+i*.036,.128,.14,.012,.02,0x535553,zinc);
}

function planter(f:Yard,x:number,mobile:boolean){
  const d=.159,n=mobile?10:17;
  const rings=[[.224,.073],[.212,.139],[.283,.211],[.356,.497],
    [.374,.506],[.381,.573],[.314,.573],[.307,.536]];
  const pt=(i:number,j:number):P=>[x+cos(i*PI/n)*rings[j][0],rings[j][1],d+sin(i*PI/n)*rings[j][0]];
  for(let i=0;i<n;i++){
    for(let j=1;j<rings.length;j++){
      f.quad(pt(i,j-1),pt(i,j),pt(i+1,j),pt(i+1,j-1),j===5?white:j===3?ivory:0xd9cdae,plaster);
    }
    f.quad([x-.009,.534,d],pt(i,7),pt(i+1,7),[x+.009,.534,d],0x634733);
  }
  const leaves=mobile?26:46;
  for(let i=0;i<leaves;i++){
    const t=i*.61803399%1,a=PI*t,r=.19+.223*((i*113)%17/17),high=.782+.312*sin(i*77);
    const p=(j:number,s:number):P=>{
      const q=j/4,w=s*.041*sin(q*PI+.001);
      return [x+r*q*cos(a)-w*sin(a),.542+(high-.542)*sin(q*1.97)-.12*q*q*q,
        d+r*q*sin(a)+w*cos(a)];
    };
    for(let j=0;j<4;j++)f.quad(p(j,-1),p(j+1,-1),p(j+1,1),p(j,1),[0x4c6527,0x657835,0x697330,0x36592d][i%4]);
  }
  for(const s of sides)for(let i=0;i<3;i++){
    const u=x+s*(.072+.035*i),y=.869+.095*sin(i*87+x);
    f.rod([x,.524,d+.083],[u,y,d+.158],.007,0x557131);
    f.rod([u,y,d+.158],[u+.016,y+.067,d+.188],.044,i===2?0xd14246:0xb93438,0,.026,5);
  }
}

function windowFrame(f:Yard,x:number,y:number,w:number,h:number,grille:boolean){
  f.box(x,y,.096,w,h,.05,0x354c56,glass);
  f.panel(x,y+h*.236,.124,w-.043,h*.427,0x6a7c7c,glass);
  const colour=grille?white:0x555453;
  for(const s of sides){
    f.box(x+s*(w*.5-.042),y,.161,.084,h,.104,colour,zinc);
    f.box(x,y+s*(h*.5-.043),.161,w,.086,.102,colour,zinc);
  }
  f.box(x,y,.159,.059,h,.075,colour,zinc);
  f.box(x,y-h*.5,.144,w+.163,.071,.241,ivory,stone);
  if(grille){
    const steps=Math.ceil(w/.135);
    for(let i=1;i<steps;i++)f.box(x+(i/steps-.5)*w,y,.216,.018,h,.016,iron,zinc);
    for(const s of sides)f.box(x,y+s*.304,.219,w,.024,.021,iron,zinc);
  }else for(let i=0;i<3;i++)f.box(x,y+.282+i*.13,.141,w,.043,.039,0xb2b1a2,zinc);
}
function tent(f:Yard,mobile:boolean){
  const at=(i:number,u:number,s:number):P=>{
    const d=2.121*u,fold=sin(i*PI*.5)*.011;
    return [s*(3.344-.047*u),3.327-.742*u+fold,.145+d];
  };
  const n=mobile?7:13;
  for(let i=0;i<n;i++){
    f.quad(at(i,i/n,-1),at(i,i/n,1),at(i+1,(i+1)/n,1),at(i+1,(i+1)/n,-1),
      i%3===0?0xf9eed5:0xf5ebd2,cloth);
  }
  for(const s of sides){
    const x=s*3.175;
    f.rod([x,3.349,.122],[x,2.559,2.274],.026,0xe7d9bd,zinc);
    f.rod([x,2.465,.162],[x,2.812,1.491],.024,0x74746b,zinc);
    f.rod([x,2.812,1.491],[x,2.551,2.255],.021,0x9b9989,zinc);
    f.quad([x-.021,3.347,.142],[x+.021,3.347,.142],[x+.021,2.613,2.265],[x-.021,2.613,2.265],red);
  }
  f.box(0,3.352,.172,6.799,.11,.179,0xcac1ab,zinc);
  f.box(0,2.571,2.252,6.611,.067,.067,ivory,zinc);
  f.box(0,2.411,2.265,6.597,.311,.018,ivory,cloth);
  f.panel(0,2.518,2.278,6.592,.024,red);
  f.panel(0,2.317,2.278,6.592,.016,red);
  for(let j=0;j<34;j++){
    const x=(j-16.5)*.194;
    for(let i=0;i<5;i++){
      const p=(k:number,t:number):P=>[x+(k/5-.5)*.194,2.258-t*.038*sin(k*PI/5),2.269+t*.006];
      f.quad(p(i,0),p(i+1,0),p(i+1,1),p(i,1),ivory,cloth);
    }
  }
}

function gabino(f:Yard,g:T.Group,row:Shell,mobile:boolean){
  doorway(f,row,peach,0xc6b399);
  for(const s of sides){
    windowFrame(f,s*2.114,1.517,2.018,1.537,false);
    f.box(s*.946,1.181,.151,.093,2.194,.118,0x66544a,zinc);
    f.box(s*.979,2.242,.206,.164,.174,.084,0xd6c6a9,zinc);
    f.box(s*.979,2.194,.256,.11,.069,.024,0xffe6b0,lens);
  }
  f.box(0,3.896,.168,6.974,.111,.296,white);
  f.box(0,4.043,.164,7.014,.097,.361,white);
  f.box(0,3.639,.094,6.691,.397,.112,0xf2debd);
  tent(f,mobile);
  for(const x of pots)planter(f,x,mobile);
  // Reuse a single transparent lettering atlas on the cornice and valance.
  board(g,0,3.646,.157,4.619,.355,c=>{
    // The canvas is 4:1 and the narrow fascia is nearly 13:1.
    c.translate(0,128);
    c.scale(1,2.14);
    c.translate(0,-128);
    c.fillStyle='#75291e';c.textBaseline='middle';c.textAlign='center';
    c.font='italic bold 102px Georgia, serif';
    c.fillText('Café - Bar',247,132,463);
    c.font='900 133px Arial, sans-serif';
    c.fillText('GABINO',744,133,503);
  });
  const letters=g.children[0];
  if(letters){
    const valance=letters.clone();
    valance.position.set(0,2.414,2.282);
    valance.scale.set(.643,.537,1);
    g.add(valance);
  }
}

function terrace(f:Yard,row:Shell){
  const id=row[4],w=faceOf(row).w;
  if(id===14414){
    doorway(f,row,0xac5035,0x94816e,brick);
    for(const d of sides){
      f.box(d*.815,1.197,.157,.16,2.24,.072,0x8c8f8b,zinc);
      f.box(d*.723,1.191,-.287,.033,2.234,.619,0x8b8b88,zinc);
    }
    f.box(0,2.331,.153,1.784,.162,.098,0x8c8f8b,zinc);
    f.panel(0,2.632,.112,1.637,.376,0x47535a,glass);
    for(let i=-4;i<=4;i++)f.box(i*.17,2.63,.163,.025,.385,.032,0x92908b,zinc);
    // A metal leaf folded back into the recess keeps the threshold open.
    f.place(-.643,-.658,-1.509);
    f.box(0,1.172,0,1.319,2.176,.059,0x9a9d9c,zinc);
    for(const d of sides){
      f.box(.624*d,1.172,.043,.056,2.12,.025,0x848682,zinc);
      f.box(0,1.172+d*.983,.044,1.271,.054,.03,0x858884,zinc);
    }
    f.box(.504,1.061,.107,.116,.043,.118,0x4e5053,zinc);
    f.place();
    return;
  }
  if(id===17674){
    doorway(f,row,vanilla,sand);
    f.arch(0,2.391,.173,1.462,.197,.139,cream,plaster);
    for(const d of sides)f.box(.826*d,1.233,.148,.176,2.309,.098,cream);
    return;
  }
  doorway(f,row,white,id===14392?0xab9280:0xb4afa3);
  for(const s of sides){
    const x=(w/4+.421)*s;
    const span=Math.min(w/2-1.144,1.553);
    windowFrame(f,x,1.743,span,1.686,true);
    if(w>7)f.box(x,2.712,.171,span+.276,.143,.157,ivory);
  }
  f.rod([-w/2+.088,.093,.173],[-w/2+.088,row[0]*.01,.173],.052,0xb7b9b7,zinc);
}

export function crucesPuebla(data:Valley,mobile:boolean,canopy:T.Texture):T.Group[]{
  const groups:T.Group[]=[];
  function make(name:string,pose:Pose,id?:number){
    const g=groupAt(name,pose,id);
    // Keep silhouettes and street signs farther out than secondary details.
    if(id!==undefined && id!==17676)g.userData.carmenRange=mobile?135:185;
    groups.push(g);
    return g;
  }
  const street=new Yard();
  crossings(street);
  finish(make('Cabrilla · El Brocense',line),street,canopy,mobile);
  for(const [id,row] of sites(data)){
    const f=new Yard();
    const g=make(id===14413?'Café - Bar Gabino':id>=17674?'Cabrilla · Vivienda':'Federico García Lorca',faceOf(row),id);
    if(id===17676)cabrilla(f,mobile);
    else if(id===14413)gabino(f,g,row,mobile);
    else terrace(f,row);
    finish(g,f,canopy,mobile);
  }
  return groups;
}
