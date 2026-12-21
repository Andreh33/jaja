import {
  Box3, BufferGeometry, CatmullRomCurve3, Float32BufferAttribute, LatheGeometry, Shape, ExtrudeGeometry,
  CylinderGeometry, SphereGeometry,
  TubeGeometry, Vector2, Vector3
} from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { SurfaceMesh } from './street-mesh';
import {soffit} from './ray';

export type Foundry='dowel'|'bead'|'backSlat'|'castEnd'|'footing'|'clayPot'|'casting'|'stoneUrn'|'turning'|'glassHouse'|
  'fanShade'|'wale'|'bentwood'|'steppedPot'|'flutedStone'|'cloche'|'bracket'|'fluteNeck'|'spandrel'|'voussoir'|'springer'|'keystone'|'moulding'|'finial';

type Pair=readonly [number,number];

function normalize(geometry:BufferGeometry){
  const pos=geometry.getAttribute('position') as Float32BufferAttribute;
  const box=new Box3().setFromBufferAttribute(pos);
  const mid=box.getCenter(new Vector3()),size=box.getSize(new Vector3());
  geometry.translate(-mid.x,-mid.y,-mid.z);
  geometry.scale(1/size.x,1/size.y,1/size.z);
  return geometry;
}

function assemble(inputs:BufferGeometry[]){
  const nonIndexed=inputs.map(g=>g.index?g.toNonIndexed():g);
  const result=mergeGeometries(nonIndexed,false);
  for(const geometry of new Set([...nonIndexed,...inputs]))geometry.dispose();
  return normalize(result);
}

/** Profiles are measured as [height, radius]. Non-uniform scale is applied by
 * the instance matrix. Separate sharp courses preserve a rim under raking sun. */
function turned(points:Pair[],steps=16){
  const profile=points.map(([y,r])=>new Vector2(r,y));
  return normalize(new LatheGeometry(profile,steps));
}

function tube(points:[number,number,number][],radius:number,tessellation=12,sides=6){
  const path=new CatmullRomCurve3(points.map(([x,y,z])=>new Vector3(x,y,z)),false,'centripetal');
  return new TubeGeometry(path,tessellation,radius,sides);
}

function casting(){
  // Spanish cast-iron bench cheek. Branches join the curved foot behind the
  // seat and form a hand-rest. The old fillet is itself a three-dimensional rib.
  const bits:BufferGeometry[]=[];
  const rib=(path:Pair[],r:number,n:number,x=0)=>{
    bits.push(tube(path.map(([z,y])=>[x,y,z]),r,n));
  };
  rib([[-.332,.042],[-.188,.192],[-.142,.311],[-.213,.459],[-.288,.613],[-.343,.919]],.041,10);
  rib([[.238,.041],[.151,.225],[.131,.32],[.144,.428],[.226,.558],[.198,.686],[-.014,.726],[-.289,.727]],.037,11);
  rib([[-.277,.399],[-.037,.366],[.086,.383],[.277,.408]],.034,6);
  rib([[-.151,.267],[-.003,.178],[.157,.265]],.018,5);
  rib([[.141,.267],[.041,.309],[-.021,.285],[-.03,.22],[.022,.19],[.068,.217],[.05,.249]],.016,9);
  rib([[-.226,.476],[-.128,.544],[-.047,.661],[-.082,.718],[-.191,.693],[-.188,.612],[-.157,.609]],.017,9);
  for(const x of [-.018,.018])rib([[-.333,.936],[-.294,.763],[-.209,.481],[-.138,.356],[-.154,.218],[-.276,.053]],.011,7,x);
  return assemble(bits);
}

function bentwood(){
  const profile:Pair[]=[[-.218,.298],[-.167,.518],[-.152,.709],[-.181,.816],[-.12,.889],[0,.917],[.12,.889],[.181,.816],[.152,.709],[.167,.518],[.218,.298]];
  const back=tube(profile.map(([x,y])=>[x,y,-.211-(y-.433)*.06]),.026,17);
  const supports=[-.082,.082].map(x=>tube([[x,.482,-.16],[x,.551,-.185],[x,.719,-.218],[x,.889,-.222]],.014,6));
  return assemble([back,...supports]);
}

function edgeBeam(){
  const section=new Shape();
  section.moveTo(-.5,-.192);
  section.lineTo(-.492,.133);
  section.quadraticCurveTo(-.492,.216,-.404,.235);
  section.quadraticCurveTo(0,.271,.421,.235);
  section.quadraticCurveTo(.48,.241,.494,.179);
  section.lineTo(.5,-.194);
  section.closePath();
  const mesh=new ExtrudeGeometry(section,{depth:9.66,steps:1,bevelEnabled:true,
    bevelSegments:1,bevelThickness:.062,bevelSize:.034,curveSegments:2});
  mesh.rotateY(Math.PI*.5);
  return normalize(mesh);
}

function canopy(){
  const m=new SurfaceMesh();
  const arc=Math.PI/4,bays=8,steps=6,lines=5;
  for(let i=0;i<bays;i++){
    let last:number[]=[];
    for(let n=0;n<lines;n++){
      const row:number[]=[];
      const t=n/(lines-1),r=.037+.962*t;
      for(let j=0;j<=steps;j++){
        const s=j/steps,v=4*s*(1-s);
        const a=(i+s)*arc;
        const radius=r*(1-.076*v);
        const y=1-.842*t-.159*Math.sin(t*Math.PI)-.114*v*t+.011*Math.sin(j*3.47);
        row.push(m.vertex(radius*Math.sin(a),y,radius*Math.cos(a),1.01-.107*v-.033*(i%2)));
      }
      if(n>0)for(let k=0;k<steps;k++){
        m.face(last[k],row[k],row[k+1],last[k+1]);
      }
      last=row;
    }
    const hem:number[]=[];
    for(let j=0;j<=steps;j++){
      const s=j/steps,v=4*s*(1-s),a=(i+s)*arc;
      const r=1-.076*v;
      hem.push(m.vertex(r*Math.sin(a),-.068-.03*v-.041*Math.sin(s*Math.PI*3),r*Math.cos(a),.77));
    }
    for(let j=0;j<steps;j++)m.face(last[j],hem[j],hem[j+1],last[j+1]);
  }
  return m.finish();
}

function cornerHook(){
  const parts:BufferGeometry[]=[];
  for(const s of [-1,1])parts.push(tube([
    [s*.079,.193,-.258],[s*.077,.198,-.107],[s*.038,.068,.071],[s*.018,.133,.188],[s*.009,.161,.094]
  ],.016,10));
  parts.push(tube([[0,.327,-.254],[0,.151,-.128],[0,.021,.022],[0,.084,.173],[0,.205,.251]],.027));
  return assemble(parts);
}

function archSegment(solid:boolean){
  // The cut has a 2:1 ellipse. The soffit is continuous across the joint of
  // two spandrels. The deeper voussoir sits in front, with an inset drip.
  const path=new Shape();
  if(solid){
    path.moveTo(-.5,.5);
    path.lineTo(.5,.5);
    path.lineTo(.5,-.5);
    for(let i=soffit.length-1;i>=0;i--)path.lineTo(soffit[i].x,soffit[i].y);
    path.closePath();
    return new ExtrudeGeometry(path,{depth:1,bevelEnabled:false}).translate(0,0,-.5);
  }
  path.moveTo(1,0);
  path.lineTo(1.139,0);
  path.bezierCurveTo(1.139,.6293,.6293,1.139,0,1.139);
  path.lineTo(0,1);
  path.bezierCurveTo(.55228,1,1,.55228,1,0);
  path.closePath();
  return normalize(new ExtrudeGeometry(path,{steps:1,depth:.097,bevelSegments:1,
    bevelThickness:.014,bevelSize:.008,curveSegments:12}));
}

// A cut block tapers towards the intrados. Giving both arrises a small
// radius leaves a real mortar shadow when neighbouring wedges meet.
function radialStone(key:boolean){
  const half=key?.371:.416;
  const path=new Shape();
  path.moveTo(-half,-.5);
  path.lineTo(half,-.5);
  path.lineTo(.5,.5);
  path.lineTo(-.5,.5);
  path.closePath();
  return normalize(new ExtrudeGeometry(path,{depth:2.55,bevelEnabled:true,
    bevelSize:.012,bevelThickness:.016,bevelSegments:1}));
}

function cornice(){
  const path=new Shape();
  path.moveTo(0,0);
  for(const [x,y] of [[.85,0],[.85,.077],[.71,.077],[.71,.123],[.592,.123],[.592,.16],
    [.613,.179],[.638,.2],[.669,.23],[.671,.253],[.653,.276],[.632,.29],[.621,.314],
    [.626,.338],[.659,.362],[.738,.391],[.808,.404],[.861,.413],[.889,.419],
    [.904,.453],[.904,.51],[.83,.51],[.83,.574],[.979,.574],[.979,.683],
    [.899,.699],[.899,.776],[1,.776],[1,.958],[.021,.998],[0,.963]])path.lineTo(x,y);
  path.closePath();
  const extrusion=new ExtrudeGeometry(path,{steps:1,depth:5,bevelEnabled:false});
  extrusion.rotateY(-Math.PI*.5);
  return normalize(extrusion);
}

export function foundry(name:string):BufferGeometry|undefined{
  switch(name){
    case 'spandrel':return archSegment(true);
    case 'springer':return radialStone(false);
    case 'keystone':return radialStone(true);
    case 'voussoir':return archSegment(false);
    case 'moulding':return cornice();
    case 'finial':return turned([
      [0,.001],[0,.369],[.052,.399],[.119,.392],[.143,.357],[.229,.394],
      [.282,.287],[.293,.338],[.341,.332],[.371,.277],[.446,.379],[.537,.46],
      [.62,.487],[.754,.409],[.851,.357],[.917,.254],[.959,.13],[1,.001]
    ],14);
    case 'dowel':return new CylinderGeometry(.5,.5,1,7);
    case 'bead':return new SphereGeometry(.5,8,5);
    case 'backSlat':return edgeBeam();
    case 'castEnd':return casting();
    case 'bracket':return cornerHook();
    case 'bentwood':return bentwood();
    case 'fanShade':return canopy();
    case 'fluteNeck':return turned([
      [0,.001],[0,.443],[.041,.459],[.072,.383],[.177,.368],[.208,.42],[.371,.358],
      [.432,.311],[.654,.224],[.751,.234],[.8,.296],[.879,.287],[.942,.206],[1,.194],[1,.001]
    ],14);
    case 'footing':return turned([
      [0,.001],[0,.432],[.047,.466],[.11,.451],[.126,.344],[.139,.34],[.151,.366],
      [.183,.36],[.201,.301],[.228,.268],[.483,.236],[.577,.257],[.596,.232],[.707,.223],
      [.737,.287],[.761,.287],[.779,.262],[.811,.223],[.858,.149],[.901,.145],
      [.922,.171],[.949,.167],[1,.124],[1,.001]
    ],14);
    case 'clayPot':return turned([
      [0,.001],[0,.372],[.066,.388],[.098,.386],[.127,.356],[.281,.421],[.541,.454],
      [.719,.462],[.754,.479],[.801,.474],[.84,.456],[.893,.474],[.916,.502],
      [.958,.509],[.988,.495],[1,.435],[.966,.416],[.717,.397],[.692,.001]
    ],24);
    case 'casting':return turned([
      [0,.001],[0,.39],[.07,.481],[.116,.476],[.163,.308],[.218,.322],[.271,.296],
      [.42,.238],[.546,.197],[.614,.209],[.687,.286],[.763,.331],[.814,.457],
      [.901,.472],[.95,.456],[1,.438],[1,.001]
    ]);
    case 'stoneUrn':return turned([
      [0,.001],[0,.389],[.039,.411],[.141,.41],[.168,.361],[.276,.354],[.316,.371],
      [.407,.388],[.598,.427],[.792,.474],[.812,.493],[.848,.482],[.89,.492],
      [.901,.515],[.981,.512],[1,.486],[1,.421],[.958,.4],[.921,.399],[.801,.358],[.772,.001]
    ],24);
    case 'turning':return turned([
      [0,.001],[0,.474],[.056,.482],[.103,.421],[.129,.463],[.192,.458],[.239,.378],[.276,.294],
      [.361,.268],[.722,.236],[.758,.271],[.794,.293],[.809,.33],[.844,.34],[.862,.291],
      [.902,.335],[.966,.194],[1,.027],[1,.001]
    ],14);
    case 'glassHouse':return turned([
      [0,.001],[0,.33],[.066,.354],[.103,.416],[.753,.493],[.887,.499],[.967,.449],[1,.376],[1,.001]
    ],10);
    case 'wale':return turned([
      [0,.001],[0,.499],[.06,.5],[.111,.463],[.148,.417],[.182,.329],[.248,.307],
      [.691,.273],[.763,.297],[.846,.381],[.907,.416],[.946,.414],[.983,.409],[1,.371],[1,.001]
    ],24);
    case 'steppedPot':return turned([
      [0,.001],[0,.464],[.063,.479],[.111,.44],[.189,.433],[.714,.469],[.751,.497],
      [.781,.479],[.857,.452],[.927,.496],[.993,.466],[1,.412],[.975,.396],[.914,.397],[.844,.001]
    ],14);
    case 'flutedStone':return turned([
      [0,.001],[0,.436],[.26,.459],[.339,.464],[.377,.467],[.401,.471],[.825,.481],
      [.849,.499],[.899,.499],[.912,.468],[.965,.459],[1,.478],[1,.001]
    ],14);
    case 'cloche':return turned([
      [0,.001],[0,.496],[.054,.497],[.092,.462],[.167,.457],[.293,.399],[.437,.357],
      [.623,.263],[.741,.177],[.843,.132],[.897,.159],[.959,.12],[1,.109],[1,.001]
    ],14);
  }
}
