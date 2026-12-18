import { ExtrudeGeometry, Group, MeshBasicMaterial, PlaneGeometry, Shape } from 'three';
import type { Workshop } from './studio';
import { flat, Joinery, unit } from './interiors-shared';
import { smooth, type XYZ } from './vehicles-kit';
import { randomSequence } from './street';

const {PI,cos,sin}=Math;
const kiln='#26272b', carbon='#2e3031', rubber='#101419', silver='#c0c3c6', steel='#696f73';
const ocean='#55d4fc', lacquer='#1d50a0', blue='#13315a', paper='#ebece9';
const face:XYZ=[PI*.5,0,0], sideways:XYZ=[0,0,PI/2];
const id='gonzalez-del-viejo';

function section(c:Joinery,points:number[][],z:number,d:number,colour:string,r=.024){
  const shape=new Shape();
  for(let i=0;i<points.length;i++){
    const [x,y]=points[i];
    if(!i)shape.moveTo(x,y); else shape.lineTo(x,y);
  }
  shape.closePath();
  const g=new ExtrudeGeometry(shape,{depth:d,bevelEnabled:true,bevelThickness:r,bevelSize:r,bevelSegments:2});
  c.mesh(c.matte,g,[0,0,z-d*.5],flat,unit,colour);
}
function screw(c:Joinery,x:number,y:number,z:number,r=.014){
  c.pipe([x,y,z],r,.015,rubber,c.brass,face,1,16);
  c.block([x,y,z+.009],[r*1.14,.004,.004],steel,c.matte,0,[0,0,.81]);
  c.block([x,y,z+.009],[.004,r*1.14,.004],steel,c.matte,0,[0,0,.81]);
}
function battery(c:Joinery){
  const pack=[[.121,.017],[.18,.16],[.27,.243],[.805,.232],[.863,.176],[.883,.042],[.827,.005],[.171,.005]];
  section(c,pack,0,.397,carbon,.016);
  section(c,[[.104,.097],[.217,.271],[.296,.292],[.794,.291],[.889,.238],[.897,.182],[.211,.159]],0,.435,rubber,.015);
  c.block([.196,.196,0],[.087,.133,.219],steel,c.matte,.013,[0,0,-.726]);
  for(let j=0;j<6;j++)c.block([.163+.013*j,.145+.014*j,0],[.037,.007,.176],'#505258',c.matte,0,[0,0,-.726]);
  for(const d of [-1,1]){
    c.block([.594,.092,d*.206],[.466,.128,.021],rubber,c.matte,.008);
    c.block([.59,.189,d*.223],[.228,.035,.012],'#1b3d2c');
    for(let i=0;i<4;i++)c.block([.516+i*.056,.189,d*.23],[.038,.017,.007],i<3?'#7bdf97':'#405045',c.lit);
    for(let i=0;i<5;i++){
      c.block([.316+i*.031,.244,d*.218],[.011,.053,.008],carbon);
    }
    for(const x of [.287,.832])screw(c,x,.098,d*.224);
  }
  c.block([.543,.312,0],[.632,.051,.37],steel,c.matte,.016);
  c.block([.534,.364,0],[.61,.086,.297],kiln,c.matte,.02);
}

function grip(c:Joinery){
  const outline=[[.209,.36],[.266,.45],[.389,.492],[.432,.651],[.361,.929],[.32,.972],[.341,1.129],[.553,1.13],[.58,.994],[.635,.671],[.679,.452],[.789,.397],[.797,.34]];
  section(c,outline,0,.218,carbon,.016);
  section(c,[[.431,.627],[.392,.871],[.45,.911],[.521,.916],[.581,.61],[.649,.478],[.558,.432],[.463,.451]],.103,.021,rubber,.011);
  for(let n=0;n<6;n++)c.block([.49+n*.008,.81-n*.046,.123],[.139,.009,.008],carbon,c.matte,0,[0,0,.164]);
  c.block([.319,.964,0],[.115,.183,.193],ocean,c.matte,.017,[0,0,.088]);
  c.block([.295,.928,.103],[.097,.097,.022],ocean,c.matte,.007);
  c.block([.47,.889,.124],[.149,.035,.017],steel,c.matte,.006,[0,0,.191]);
  c.block([.307,1.104,.072],[.119,.053,.126],ocean,c.matte,.018);
  c.block([.406,1.021,.127],[.159,.022,.021],steel,c.matte,.005);
  c.block([.325,.417,0],[.211,.047,.224],rubber,c.matte,.012,[0,0,.245]);
  c.block([.243,.432,0],[.026,.061,.101],'#f6fff1',c.lit,.003,[0,0,-.761]);
  for(const [x,y] of [[.55,.97],[.594,.574],[.698,.403],[.306,.401]])screw(c,x,y,.127);
}
function motor(c:Joinery){
  const y=1.272;
  // Tapered chuck, locking ring, torque scale and selector. The chuck faces left.
  for(const [x,r,h,k,colour] of [
    [-.353,.04,.055,.73,silver],[-.313,.079,.065,.791,steel],[-.274,.101,.031,.926,silver],
    [-.186,.145,.154,.762,rubber],[-.098,.149,.024,1,steel],[-.062,.151,.06,.986,carbon],
    [-.023,.149,.017,1,ocean],[.066,.173,.154,.973,carbon],[.151,.179,.019,1,silver],
    [.214,.183,.101,1,'#505258'],[.293,.209,.071,.933,kiln],[.467,.218,.36,.961,carbon],
    [.653,.199,.054,1.049,rubber],[.698,.151,.047,1.291,ocean],
  ] as const)c.pipe([x,y,0],r,h,colour,colour===silver||colour===steel?c.brass:c.matte,sideways,k,40);
  for(let n=0;n<32;n++){
    const a=PI*n/16;
    c.block([-.186,y+.127*sin(a),.127*cos(a)],[.149,.012,.014],kiln,c.matte,.003,[-a,0,.18*sin(a)]);
  }
  for(let k=0;k<14;k++){
    const a=k*PI/7;
    c.block([.056,y+.172*sin(a),.172*cos(a)],[.115,.018,.012],rubber,c.matte,0,[-a,0,0]);
    c.block([.086,y+.176*sin(a+.143),.176*cos(a+.143)],[.054,.019,.009],paper,c.matte,0,[-a-.143,0,0]);
  }
  c.block([.436,1.276,0],[.446,.269,.412],carbon,c.matte,.042);
  c.block([.435,1.29,.21],[.311,.121,.023],rubber,c.matte,.011);
  c.block([.382,1.496,0],[.185,.044,.123],ocean,c.matte,.011);
  for(let n=0;n<5;n++)c.block([.347+n*.023,1.521,0],[.01,.012,.096],steel);
  for(const dy of [-1,1]){
    c.block([.449,y+dy*.127,.185],[.341,.021,.036],'#505258',c.matte,.007);
    for(let n=0;n<4;n++)c.block([.274+n*.061,y+dy*.085,.209],[.035,.021,.014],rubber);
    for(let n=0;n<3;n++)c.block([.581+n*.02,y+dy*.069,.198],[.01,.05,.016],rubber);
    for(const x of [.244,.548])screw(c,x,y+dy*.083,.224);
  }
  c.block([.648,1.277,0],[.058,.191,.392],ocean,c.matte,.019);
  c.block([.646,1.277,0],[.079,.077,.401],kiln,c.matte,.012);
  c.block([.494,1.101,0],[.184,.053,.259],ocean,c.matte,.014);
}
function drill(s:Workshop,p:Group){
  const machine=s.group(p,-1.03,1.042,.658);
  machine.scale.setScalar(1.301);machine.rotation.y=.512;
  s.turns.push(()=>{
    const a=s.action(id);
    machine.rotation.y=.476+.382*smooth(a);
  });
  const c=new Joinery(s,'gdv/drill');
  battery(c);grip(c);motor(c);
  c.attach(machine,true);
  s.text(machine,.434,1.297,.231,.243,.095,'FSK',ocean,'italic 900 126px Arial');
  s.text(machine,.487,.096,.219,.182,.098,'21V',paper,'italic 900 116px Arial');
  s.text(machine,.696,.112,.219,.163,.056,'3.0 Ah',paper,'italic 900 111px Arial');
  s.text(machine,.694,.068,.219,.151,.035,'LI-ION','#9dbab4','700 102px Arial');
  s.shadow(p,-.443,1.004,.438,2.139,1.539);
  s.shadow(p,-.443,1.004,.438,1.211,.741);
}

function caseHalf(c:Joinery,lid:boolean){
  const d=lid?.179:.233;
  const main=lid?'#3e4144':'#313439';
  c.block([0,0,.511],[1.632,d,.953],main,c.matte,.048);
  for(const i of [-1,1]){
    c.block([i*.733,d*.391,.511],[.145,.044,.851],rubber,c.matte,.018);
    c.block([i*.797,.061,.51],[.072,.141,1.004],carbon,c.matte,.031);
    c.block([i*.494,.059,.052],[.331,.13,.083],rubber,c.matte,.014);
    c.block([i*.743,.066,.969],[.172,.108,.073],rubber,c.matte,.016);
    for(let j=0;j<6;j++)c.block([i*.835,0,.298+.084*j],[.035,.146,.039],rubber,c.matte,.004);
  }
  for(const z of [.077,.951])c.block([0,.086,z],[1.528,.121,.069],kiln,c.matte,.018);
}
function toolCase(s:Workshop,p:Group) {
  const box=s.group(p,1.392,1.165,-.026);
  box.rotation.y=-.293;
  const tray=new Joinery(s,'gdv/tray');
  caseHalf(tray,false);
  for(const d of [-1,1]){
    tray.pipe([d*.439,.174,.059],.046,.243,rubber,tray.matte,sideways);
    tray.block([d*.497,.066,1.023],[.111,.16,.069],ocean,tray.matte,.009);
    tray.block([d*.497,.101,1.059],[.104,.021,.015],silver,tray.brass);
    tray.block([d*.302,.075,1.085],[.06,.124,.194],kiln,tray.matte,.019);
  }
  tray.block([0,.059,1.161],[.62,.103,.071],rubber,tray.matte,.016);
  tray.block([-.281,.142,.466],[.681,.057,.558],rubber,tray.matte,.026);
  tray.block([-.295,.178,.436],[.478,.035,.417],carbon,tray.matte,.017);
  tray.block([-.295,.199,.461],[.291,.021,.099],rubber,tray.matte,.004);
  for(let k=0;k<6;k++){
    const x=.162+.079*k;
    tray.pipe([x,.142,.403],.014+k*.003,.433+k*.049,silver,tray.brass,face);
    tray.pipe([x,.142,.581+k*.014],.019+k*.003,.104,steel,tray.brass,face);
  }
  tray.block([.345,.161,.466],[.512,.062,.047],ocean,tray.matte,.009);
  tray.attach(box);
  // A removable insert holds hex, PH and PZ bits. It tilts clear when the case opens.
  const bits=s.group(box,-.192,.166,.639);
  const carrier=new Joinery(s,'gdv/bits');
  carrier.block([0,0,0],[.712,.136,.213],kiln,carrier.matte,.016);
  carrier.block([0,.058,0],[.691,.043,.194],ocean,carrier.matte,.011);
  for(let n=0;n<9;n++){
    const x=(n-4)*.073,h=.141+(n%3)*.035;
    carrier.pipe([x,.082,0],.029,.073,carbon,carrier.matte);
    carrier.pipe([x,h*.5+.106,0],.018,h,silver,carrier.brass,flat,1,6);
    carrier.pipe([x,h+.128,0],.019,.051,steel,carrier.brass,flat,.316,6);
    carrier.pipe([x,.159,0],.019,.021,n%2?'#de6a32':'#285748',carrier.matte);
  }
  carrier.attach(bits);

  const hinge=s.group(box,0,.286,.034);
  const lid=s.group(hinge);
  lid.rotation.z=PI;
  const cover=new Joinery(s,'gdv/cover');
  caseHalf(cover,true);
  for(const d of [-1,1]){
    cover.block([d*.359,.016,.532],[.571,.171,.651],carbon,cover.matte,.036);
    cover.block([d*.359,.109,.533],[.511,.01,.58],kiln,cover.matte,.022);
    for(let i=0;i<4;i++)cover.block([d*.355,.122,.282+i*.149],[.426,.036,.023],rubber,cover.matte,.008);
  }
  cover.block([0,-.101,.487],[.754,.052,.291],rubber,cover.matte,.015);
  for(let j=0;j<8;j++)cover.block([-.63+.181*j,-.102,.809],[.104,.054,.064],rubber);
  cover.attach(lid);
  const text=s.text(lid,0,-.13,.495,.497,.239,'FSK',ocean,'italic 900 128px Arial');
  text.rotation.x=PI/2; text.rotation.y=PI;
  s.shadow(p,1.248,1.003,.443,2.875,1.921);
  let progress=0,last=0;
  s.turns.push(t=>{
    const power=s.action(id);
    const dt=Math.max(0,Math.min(.091,t-last));last=t;
    progress+=Math.max(-dt*1.18,Math.min(dt*1.18,power-progress));
    const a=smooth(progress);
    hinge.rotation.x=-1.833*a;
    hinge.position.y=.286-.113*a;
    bits.rotation.x=(1-smooth((a-.337)/.66))*-1.534;
    bits.position.y=.162+.143*smooth((a-.476)/.524);
    box.rotation.x=.175*a;
    box.position.y=1.165+.154*a;
  });
}

// Cobalt pegboard with hand tools, drills, hardware drawers and a hardwood counter.
export function hardware(s:Workshop,p:Group){
  const c=new Joinery(s,'gdv/bench');
  const rng=randomSequence(168936);
  c.block([-.083,.46,.115],[5.887,.918,2.073],blue,c.matte,.013);
  c.block([-.083,.929,.114],[5.998,.137,2.178],'#ce9761',c.matte,.021);
  c.block([-.083,.913,1.211],[5.927,.019,.016],'#ae7341');
  for(const d of [-1,1]){
    c.block([-.083+d*2.813,.419,1.179],[.086,.837,.112],lacquer);
    for(let i=0;i<5;i++){
      const x=-.083+d*2.345;
      c.block([x,.124+.157*i,1.186],[.78,.149,.061],lacquer,c.matte,.009);
      c.block([x,.172+.157*i,1.228],[.707,.023,.024],silver,c.brass);
      c.block([x,.104+.157*i,1.218],[.204,.048,.009],paper);
      c.block([x,.104+.157*i,1.224],[.139,.011,.003],blue);
    }
  }
  c.block([-.083,.439,1.172],[3.605,.731,.073],paper,c.matte,.016);
  const mark=s.material('plate/'+id,()=>new MeshBasicMaterial({
    map:s.photo('/district/brands/'+id+'.webp'),
  }));
  s.animatedPaint.add(mark);
  s.mesh(p,s.geometry('plane',()=>new PlaneGeometry()),mark,-.083,.439,1.213).scale.set(3.486,.636,1);
  s.shadow(p,-.083,.012,.344,8.35,3.54);
  for(const d of [-1,1]){
    const x=d*3.23-.278;
    c.block([x,1.49,-1.62],[1.916,2.948,.129],lacquer,c.matte,.019);
    for(let col=0;col<13;col++)for(let row=0;row<20;row++){
      c.block([x-.813+col*.134,.261+.131*row,-1.55],[.026,.018,.012],blue);
    }
    for(const sy of [.39,1.42,2.69]){
      c.block([x,sy,-1.346],[1.999,.063,.563],paper,c.matte,.013);
      c.block([x,sy+.011,-1.058],[1.989,.017,.031],silver,c.brass);
      c.block([x,sy-.018,-1.045],[1.943,.015,.006],'#e9fff7',c.lit);
    }
    for(let j=0;j<5;j++){
      const col=x-.718+.361*j;
      const length=.438+.051*j;
      c.pipe([col,2.119,-1.44],.033,length,silver,c.brass);
      c.pipe([col,2.021-length*.29,-1.44],.051,.275,j%2?'#e26f34':rubber,c.matte);
      c.pipe([col,2.109-length*.29,-1.44],.053,.032,silver,c.brass);
      if(d<0){
        c.block([col,2.094+length/2,-1.448],[.244,.101,.112],steel,c.brass,.011);
        c.pipe([col+.118,2.094+length/2,-1.448],.062,.081,silver,c.brass,sideways);
      }else{
        c.trim([col,2.133+length/2,-1.44],.097,.03,silver,c.brass);
        c.pipe([col,1.954-length*.395,-1.441],.056,.023,steel,c.brass);
      }
      for(let n=0;n<3;n++){
        const w=.184+rng()*.048;
        c.block([col,.526+n*.288,-1.347],[.306,.263,.408],d>0?'#364255':blue,c.matte,.016);
        c.block([col,.501+n*.288,-1.134],[w,.078,.016],paper);
        c.block([col,.499+n*.288,-1.121],[w*.73,.017,.011],steel);
        c.block([col,.587+n*.288,-1.132],[.16,.037,.064],silver,c.brass);
      }
    }
    s.shadow(p,x,.021,-1.374,3.11,1.381);
  }
  c.attach(p);
  drill(s,p);toolCase(s,p);
}
