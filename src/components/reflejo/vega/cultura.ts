import * as T from 'three';
import { Yard, letters } from './puebla';

// Artist's interiors, not surveyed floor plans. The same 12.6 × 15.3 m
// envelope and clear entrance apron serve all five multiplayer arrivals.
type Obstacle = [number, number, number, number, number, number];
type Point = [number, number, number];
type Signs = ReturnType<typeof letters>;
const { sin, cos, PI } = Math;
const brass = 0xc49956, walnut = 0x5d3527, oak = 0xad7040, alabaster = 0xf6eedc;
const ink = 0x21232a, pine = 0x184541, velvet = 0x932039, wine = 0x5a1226;
const sides = [-1, 1];
const grain = 1, ceramic = 2, lamp = 3, carpet = 4;

function roomLight(stage: boolean) {
  const mat = new T.MeshStandardMaterial({ vertexColors: true, side: T.DoubleSide, roughness: .78 });
  mat.customProgramCacheKey = () => 'vega-cultura-1';
  mat.onBeforeCompile = (s) => {
    s.uniforms.uTheatre = { value: stage ? 1 : 0 };
    const vars = 'varying vec3 roomP; varying float roomCoat;\n';
    s.vertexShader = vars + 'attribute float coat;\n' + s.vertexShader.replace(
      '#include <begin_vertex>', '#include <begin_vertex>\nroomP=position; roomCoat=coat;'
    );
    s.fragmentShader = vars + 'uniform float uTheatre;\n' + s.fragmentShader.replace(
      '#include <normal_fragment_begin>', `
      #include <normal_fragment_begin>
      vec3 p=roomP;
      float wall=min(6.3-abs(p.x),7.65-abs(p.z));
      float ao=.62+.38*smoothstep(.03,.61,wall+p.y);
      if(p.y<.03){
        vec2 a=vec2(abs(p.x),p.z);
        vec2 bench=abs(a-vec2(2.21,2.304))-vec2(.27,1.52);
        vec2 plinth=abs(a-vec2(2.51,-2.974))-vec2(.418,.418);
        float gallery=min(max(bench.x,bench.y),max(plinth.x,plinth.y));
        float row=abs(mod(a.y+1.7865,1.337)-.6685)-.28;
        float seat=max(row,max(abs(a.x-2.932)-1.77,abs(a.y-1.556)-3.177));
        float d=mix(gallery,min(seat,a.y+3.138),uTheatre);
        ao*=.53+.47*smoothstep(-.075,.26,d);
      }
      float mote=fract(52.982*fract(dot(floor(p*223.),vec3(.06711,.00523,.04382))));
      vec3 tone=diffuseColor.rgb*(.96+.08*mote)*ao;
      int kind=int(roomCoat+.5);
      if(kind==1){
        float v=p.z+p.y*.1+.013*sin(2.4*p.x+sin(7.*p.z));
        tone*=.95+.075*sin(v*138.)*(1.-smoothstep(.007,.03,fwidth(v)))+.038*sin(v*33.);
        roughnessFactor=.42;
      }
      if(kind==2)roughnessFactor=.21;
      if(kind==4){
        float edge=abs(abs(p.x)-.92);
        tone=mix(tone,vec3(.46,.22,.06),1.-smoothstep(.013,.025,edge));
      }
      // Shallow pools follow the lamps over the pictures and the proscenium.
      float spot=1.-smoothstep(.29,2.38,length(vec2(mod(p.z+uTheatre*3.15,3.5)-1.75,(p.y-2.1)*.68)));
      float art=spot*smoothstep(3.,6.,abs(p.x))+.65*(1.-smoothstep(-7.3,-4.6,p.z));
      float stage=1.-smoothstep(.88,4.4,length(vec2(abs(p.x)-1.7,p.z+5.33)));
      float pool=mix(.39+.37*art,.22+.61*stage+.16*spot,uTheatre);
      diffuseColor.rgb=tone*mix(.47,.32,uTheatre);
      totalEmissiveRadiance+=tone*pool*vec3(1.,.921,.811);
      if(kind==3)totalEmissiveRadiance+=tone*2.35;
      `
    );
  };
  return mat;
}

// Layered paper-cut landscapes, from evening sun to a night cyclorama.
// The silhouette of each bank is continuous across the adjacent panels.
function panorama(f: Yard, w: number, y: number, h: number, seed: number, night = false) {
  const sky = [0xf8b474,0xb9dbcf,0xf5c990,0xe79663,0xe0b597,0x92bdc7,0xf4bc8b,0x97bcc0];
  const blue = [0x345975,0x284963,0x1e3854,0x152939,0x315e6b];
  const earth = [0xb57461,0x846355,0x3c6563,0xb66b32,0xdd9c42];
  f.panel(0,y+h/2,.081,w,h,night ? 0x15253e : sky[seed%8]);
  const sunX = w*.26*cos(seed*1.52+.65);
  f.rod([sunX,y+.707*h,.084],[sunX,y+.707*h,.088],h*.132,night?0xfee8b9:0xffe6a3,night?lamp:0,h*.132,24);
  if (night) for(let j=0;j<68;j++) {
    const x=(f.random()-.5)*w, v=(.57+f.random()*.42)*h;
    if(Math.hypot(x-sunX,v-.707*h)<.15*h)continue;
    const r=.009+.018*f.random();
    f.panel(x,y+v,.091,r,r,alabaster,lamp);
  }
  for(let bank=0;bank<5;bank++){
    const n=night ? 32 : 14;
    const top=(t:number)=>y+h*(.525-bank*.095+.051*sin(8*t+bank*1.77+seed)+.033*sin(t*21+bank));
    const col=night?blue[bank]:bank===4&&seed%2===0?0x488a8b:earth[bank];
    const z=.096+bank*.009;
    for(let i=0;i<n;i++){
      const a=i/n,b=(i+1)/n,x=(a-.5)*w,u=(b-.5)*w;
      f.quad([x,y,z],[u,y,z],[u,top(b),z],[x,top(a),z],col,0,.92+f.random()*.11);
    }
  }
  for(let i=0;i<(night?15:6);i++){
    const x=(f.random()-.5)*w*.78, v=y+.195*h, rise=(.054+f.random()*.107)*h;
    f.panel(x,v+rise*.5,.144,h*.078,rise,night?0x719398:alabaster);
    f.panel(x,v+rise*.72,.15,h*.019,h*.029,night?brass:ink,night?lamp:0);
    f.panel(x,v+rise,.151,h*.091,h*.018,night?ink:0x9f4331);
  }
}

function gallery(f: Yard, sign: Signs, solids: Obstacle[], mobile: boolean) {
  const works=['La acequia','Barbecho','El vado','Tierra roja','El canal','Las eras','La orilla','Secano'];
  function display(w:number,h:number,i:number,label:string){
    const y=1.89-h/2;
    f.box(0,1.89,.034,w+.25,h+.25,.069,walnut,grain);
    f.panel(0,1.89,.071,w+.184,h+.184,brass);
    f.panel(0,1.89,.075,w+.143,h+.143,alabaster);
    panorama(f,w,y,h,i);
    sign.add(f,0,y-.274,.036,.82,.162,label,'#efe6d2','#473f32',true);
  }
  f.place(0,-7.635);
  display(6.25,2.04,8,'Vegas Bajas');
  for(const s of sides){
    f.place(s*4.74,-7.63);
    f.arch(0,2.33,.047,1.43,.738,.084,brass);
    for(const d of sides)f.box(.755*d,1.165,.038,.084,2.33,.066,brass);
    f.box(0,1.595,.117,.037,1.21,.213,brass);
    f.rod([0,2.11,.16],[0,2.69,.16],.136,alabaster,lamp,.171,10);
    for(let i=0;i<4;i++){
      const z=3.5*(i-1.5);
      f.place(s*6.28,z,s*PI*.5);
      display(i===1?2.45:2.08,i===2?1.93:1.438,i+(s<0?4:0),works[i+(s<0?4:0)]);
      f.rod([0,4.10,.83],[0,3.91,.83],.047,ink);
      f.rod([0,3.92,.83],[0,3.641,.641],.089,ink,0,.123,10);
      f.rod([0,3.646,.645],[0,3.633,.635],.102,alabaster,lamp,.102,10);
    }
    // A matched pair of glazed jars on separate exhibition plinths.
    const x=s*2.51;
    f.place(x,-2.974);
    solids.push([x,-2.974,1.012,1.012,1.981,0]);
    f.box(0,.071,0,.802,.142,.802,walnut);
    f.box(0,.511,0,1.012,.924,1.012,alabaster);
    sign.add(f,0,.716,.514,.611,.139,s<0?'Barro':'Vidriado','#f4e9d2');
    const glaze=s<0?0xb9653e:0x246e6e;
    let r=.202,y=.973;
    for(const [v,t,c] of [[1.06,.213,glaze],[1.405,.389,glaze],[1.504,.417,brass],[1.562,.421,alabaster],[1.731,.362,glaze],[1.841,.182,glaze],[1.943,.182,glaze],[1.981,.226,brass]]){
      f.rod([0,y,0],[0,v,0],r,c,ceramic,t,mobile?12:24);
      r=t;y=v;
    }
    f.rod([0,1.981,0],[0,1.986,0],.176,0x2b1812,0,.176,16);
    for(const d of sides){
      const a:Point=[d*.188,1.829,0], b:Point=[d*.475,1.756,0];
      f.rod(a,b,.045,glaze,ceramic);
      f.rod(b,[d*.377,1.51,0],.045,glaze,ceramic);
    }
    f.place(s*2.21,2.304);
    solids.push([s*2.21,2.304,.626,3.181,.472,0]);
    for(const d of sides)f.box(0,.202,d*1.109,.487,.404,.152,ink);
    for(let j=-1;j<2;j++)f.box(j*.216,.423,0,.195,.098,3.181,oak,grain);
  }
}

function theatre(f:Yard, sign:Signs, solids:Obstacle[], mobile:boolean){
  // Low stage with flush apron and a free central route, including the wings.
  f.box(0,.122,-5.398,12.58,.244,4.52,walnut,grain);
  solids.push([0,-5.398,12.58,4.52,.244,0]);
  f.box(0,.197,-3.128,12.569,.059,.054,brass);
  for(let i=0;i<19;i++)
    f.box(0,.248,-7.519+i*.236,12.574,.008,.232,i%3===0?oak:0xa26642,grain);
  f.place(0,-7.629);
  panorama(f,12.563,.246,3.966,3,true);
  f.place();
  for(const s of sides){
    // Facets bunch into a tieback at waist height and flare over the apron.
    const n=mobile?32:64;
    const pleat=(u:number,v:number):Point => [
      s*(6.284-(1.899-.474*sin(v*PI)+.37*v*v)*u),
      .254+3.99*v,
      -3.706+.115*cos(16*PI*u)+.054*sin(PI*v)
    ];
    const levels=[0,.383,.409,.668,1];
    for(let i=0;i<n;i++)for(let j=1;j<levels.length;j++){
      const a=i/n,b=(i+1)/n,u=levels[j-1],v=levels[j];
      f.quad(pleat(a,u),pleat(b,u),pleat(b,v),pleat(a,v),
        j===2?brass:velvet,0,.72+.26*cos((i+.5)*16*PI/n));
    }
    const tip:Point=[s*4.68,1.202,-3.467];
    f.rod(pleat(.94,.396),tip,.022,brass);
    f.rod(tip,[tip[0],.947,tip[2]],.036,brass,0,.082);
    solids.push([5.468*s,-3.696,1.64,.282,4.225,0]);
    for(const z of [-1.4,2.1,5.6]){
      f.place(s*6.28,z,s*PI*.5);
      f.box(0,1.86,.043,2.962,3.366,.073,walnut,grain);
      f.panel(0,1.86,.084,2.903,3.294,wine);
      for(const d of sides)f.box(d*1.387,1.86,.093,.027,3.236,.032,brass);
      f.box(0,2.052,.137,.299,.679,.092,brass);
      f.rod([0,2.153,.214],[0,2.591,.214],.108,alabaster,lamp,.178,8);
      f.rod([0,2.155,.162],[0,2.155,.215],.081,walnut);
    }
    f.place();
    for(let i=0;i<5;i++){
      const z=-1.118+i*1.337;
      solids.push([s*2.932,z,3.593,.72,1.093,0]);
      for(let j=0;j<5;j++){
        const x=s*(1.498+j*.717);
        f.box(x,.217,z,.154,.434,.383,ink);
        f.box(x,.482,z-.062,.629,.142,.541,velvet);
        f.box(x,.751,z+.238,.608,.646,.156,wine);
        f.box(x,.842,z+.148,.565,.482,.084,velvet);
        f.box(x,.679,z+.345,.135,.064,.061,brass);
        if(!mobile)f.rod([x-.29,.988,z+.215],[x+.29,.988,z+.215],.108,velvet);
      }
      for(let j=0;j<=5;j++){
        const x=s*(1.139+j*.717);
        f.box(x,.443,z,.063,.563,.422,ink);
        f.box(x,.728,z,.083,.059,.528,walnut,grain);
      }
    }
  }
  f.place();
  f.box(0,3.975,-3.821,12.6,.55,.336,wine);
  for(let i=-2;i<=2;i++){
    const hem=(j:number,t:number):Point=>[i*2.521+j*2.521/14-1.261,3.891-.427*sin(PI*j/14)+t,-3.479];
    for(let j=0;j<14;j++){
      f.quad(hem(j,0),hem(j+1,0),hem(j+1,.056),hem(j,.056),brass);
      f.quad(hem(j,.056),hem(j+1,.056),hem(j+1,.8),hem(j,.8),velvet,0,.73+.22*cos(j*2.8));
    }
  }
  sign.add(f,0,3.885,-3.455,2.531,.444,'VEGAS BAJAS','#561629','#ffe0a2',true);
  f.rod([-6.3,4.039,-1.895],[6.3,4.039,-1.895],.049,ink);
  for(let i=-3;i<=3;i++){
    const x=1.543*i;
    f.rod([x,4.04,-1.896],[x*.962,3.729,-2.163],.108,ink,0,.175,10);
    f.rod([x*.962,3.733,-2.16],[x*.961,3.71,-2.182],.136,i%2?0xa9d0ff:0xffe6a3,lamp,.136,10);
  }
  f.box(0,.005,.984,2.096,.01,8.225,wine,carpet);
}

export function interiorCultura(mobile: boolean, puebla: boolean): T.Group {
  const root = new T.Group(), f = new Yard(), sign=letters(), solids:Obstacle[]=[];
  root.name=puebla?'Puebla · Teatro':'Montijo · Sala de exposiciones';
  root.userData.solids=solids;
  const wall=puebla ? 0x493132 : 0xe9deca;
  f.box(0,-.076,0,12.8,.152,15.6,puebla?0x54352a:0xbf8656,grain);
  f.box(0,4.316,0,12.8,.132,15.6,puebla?ink:alabaster);
  for(const s of sides){
    f.box(0,2.125,s*7.767,12.8,4.25,.236,s<0&&!puebla?pine:wall);
    f.box(s*6.397,2.125,0,.204,4.25,15.593,wall);
    f.box(s*6.281,.119,0,.093,.238,15.361,walnut,grain);
    f.box(s*6.192,4.063,0,.229,.374,15.538,walnut,grain);
    f.box(s*6.165,3.923,0,.229,.032,15.476,brass);
    f.box(0,.121,s*7.627,12.568,.242,.062,walnut,grain);
  }
  for(let i=-2;i<=2;i++){
    const z=3.465*i;
    f.box(0,4.141,z,12.372,.218,.204,puebla?ink:walnut,grain);
    if(!puebla||i>=0){
      f.box(0,4.019,z,3.412,.087,.129,brass);
      f.box(0,3.963,z,3.289,.047,.103,alabaster,lamp);
    }
  }
  if(puebla)theatre(f,sign,solids,mobile);
  else gallery(f,sign,solids,mobile);
  f.place(0,7.646,PI);
  f.box(0,1.473,.064,2.528,2.946,.131,walnut,grain);
  for(const s of sides){
    const x=s*.558;
    f.box(x,1.391,.158,1.107,2.782,.064,puebla?wine:pine);
    f.panel(x,1.809,.192,.867,1.506,brass);
    f.panel(x,1.809,.196,.815,1.451,0x293533);
    f.box(x,.934,.243,.933,.066,.094,brass);
    sign.add(f,3.592*s,1.894,.039,2.491,.488,s>0?'Casa de la Cultura':puebla?'Puebla de la Calzada':'Montijo',
      puebla?'#521727':'#1c473e','#ffe6b4',true);
  }
  sign.add(f,0,3.206,.099,.928,.253,'SALIDA','#1f755f','#ffffff');
  const mesh=new T.Mesh(f.finish(),roomLight(puebla));
  mesh.name=root.name;
  root.add(mesh);
  sign.append(root);
  return root;
}
