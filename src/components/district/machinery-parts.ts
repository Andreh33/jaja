import {ExtrudeGeometry,Shape} from 'three'
import {flat,unit,type Joinery} from './interiors-shared'
import {TAU,type XYZ} from './vehicles-kit'

const {PI,sin,cos}=Math;
const orange='#fc530c', dark='#222326', rubber='#343133', grey='#62646a', chrome='#b9bdc2', ivory='#f3f1e7';
const face:XYZ=[PI/2,0,0];

// Native side elevation of the 120 Mark II. Each assembly pivots around its mount.
function cast(c:Joinery,profile:number[][],z:number,depth:number,colour:string,bevel=.019,material=c.matte) {
  const shape=new Shape();
  for(let n=0;n<profile.length;n++){
    const [x,y]=profile[n];
    if(n===0)shape.moveTo(x,y);
    else shape.lineTo(x,y);
  }
  shape.closePath();
  const geometry=new ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelThickness:bevel,bevelSize:bevel,bevelSegments:2});
  c.mesh(material,geometry,[0,0,z-depth/2],flat,unit,colour);
}
export function bolt(c:Joinery,x:number,y:number,z:number,r=.031){
  c.pipe([x,y,z],r,.021,'#17191b',c.brass,face,1,10);
  c.block([x,y,z+.012],[r*1.1,r*.14,.005],grey,c.matte,0,[0,0,x]);
  c.block([x,y,z+.013],[r*.14,r*1.1,.005],grey,c.matte,0,[0,0,x]);
}
function startingHandle(c:Joinery){
  const silver='#535256';
  cast(c,[[.886,1.1],[.954,1.048],[1.121,.938],[1.098,.802],[1.157,.768],[1.255,.896],[1.451,.821],[1.485,.894],[.963,1.174]],.621,.101,rubber,.021);
  c.line(c.matte,[[.973,1.176,.672],[1.247,1.047,.672],[1.452,.923,.672]],.013,10,false,silver);
  c.pipe([1.101,.803,.501],.058,.27,grey,c.brass,face);
}
export function grip(c:Joinery){
  // Continuous tubular front grip and the open safety guard with three slots.
  const path:XYZ[]=[
    [.422,.059,-.261],[.331,.031,.437],[.293,.07,.63],[.271,.227,.681],
    [.292,1.052,.684],[.358,1.54,.552],[.421,1.664,.314],[.48,1.664,-.392],
    [.537,1.471,-.559],[.609,.971,-.57],[.634,.632,-.551],
  ];
  c.line(c.matte,path,.093,38,false,'#434346');
  c.line(c.matte,[[.253,.209,.762],[.265,.819,.767],[.316,1.376,.706],[.407,1.656,.537]],.01,18,false,grey);
  for(const z of [-.417,.383]){
    c.line(c.matte,[[.244,.91,z],[-.012,1.174,z],[-.162,1.582,z],[-.189,1.954,z]],.061,15,false,rubber);
    c.pipe([.206,.973,z],.086,.096,grey,c.brass,face);
    bolt(c,.206,.973,z+.065,.041);
  }
  for(const [x,y] of [[-.147,1.538],[-.166,1.734],[-.187,1.94]]){
    c.block([x,y,-.021],[.129,.085,.869],rubber,c.matte,.035);
  }
  c.block([-.112,1.412,-.022],[.093,.204,.796],rubber,c.matte,.028,[0,0,.172]);
}
export function engine(c:Joinery){
  cast(c,[[-.072,.152],[-.091,.605],[.001,.907],[.29,1.116],[1.076,1.245],[1.397,1.179],[1.525,1.012],[1.45,.228],[1.188,.104],[.21,.06]],0,.73,orange,.047);
  cast(c,[[1.319,1.061],[1.589,.996],[2.104,.815],[2.218,.676],[2.173,.272],[2.108,.181],[1.183,.132],[1.229,.223],[2.033,.307],[2.054,.604],[1.41,.844]],0,.287,orange,.041);
  c.block([1.832,.945,-.007],[.523,.079,.161],rubber,c.matte,.033,[0,0,-.339]);
  c.line(c.matte,[[1.47,.739,0],[1.587,.656,0],[1.68,.608,0]],.045,9,false,dark);
  c.block([1.583,.713,.003],[.075,.216,.082],dark,c.matte,.022,[0,0,-.39]);
  c.line(c.matte,[[1.31,1.06,.383],[1.43,.957,.386],[1.468,.705,.39],[1.382,.482,.398],[1.139,.356,.41]],.008,20,false,'#ac3414');
  c.block([1.368,.805,.391],[.091,.115,.038],'#19181a',c.matte,.014);
  c.block([1.354,.843,.418],[.08,.042,.024],'#b41f12');
  for(const [x,y,z] of [[1.382,.66,.398],[2.156,.681,.191],[1.633,.239,.181],[1.223,.971,.39],[.118,.616,.393]])bolt(c,x,y,z);
  c.pipe([1.195,.296,.412],.142,.103,rubber,c.matte,face,1,28);
  c.pipe([1.195,.296,.476],.121,.042,dark,c.matte,face,1,28);
  c.block([1.195,.296,.517],[.063,.226,.069],grey,c.matte,.013,[0,0,-.529]);
  c.block([.091,.507,.396],[.123,.198,.016],'#191515',c.matte,.005,[0,0,-.39]);
  for(let i=0;i<6;i++)c.block([.083+i*.008,.429+i*.024,.407],[.068,.007,.008],ivory);
  c.pipe([.031,.237,.405],.123,.091,dark,c.matte,face,1,28);
  c.block([.031,.237,.487],[.221,.056,.055],grey,c.matte,.014,[0,0,-.46]);
  // Fan and flywheel, visible beneath the starter cover in the exploded view.
  c.pipe([.719,.553,.403],.365,.044,grey,c.brass,face,1,32);
  c.trim([.719,.553,.432],.342,.015,chrome);
  for(let j=0;j<21;j++){
    const a=TAU*j/21;
    c.block([.719+.229*sin(a),.553+.229*cos(a),.457],[.038,.183,.041],chrome,c.brass,0,[0,0,-a+.252]);
  }
  c.pipe([.719,.553,.453],.116,.069,dark,c.matte,face);
  c.pipe([.719,.553,.502],.07,.037,chrome,c.brass,face,1,6);
  for(let i=0;i<7;i++)c.block([.5,.998+i*.054,0],[.568,.032,.797],i%2?'#a29f9c':'#56595d',c.brass);
}
export function cowl(c:Joinery){
  cast(c,[[.134,.885],[.279,1.166],[.739,1.213],[.898,1.157],[1.09,.785],[1.09,.407],[.994,.168],[.813,.094],[.397,.096],[.246,.235]],.517,.121,'#f7510c',.041);
  c.pipe([.666,.478,.571],.383,.084,orange,c.matte,face,1,44);
  c.trim([.666,.478,.612],.365,.008,'#c43c02',c.matte);
  for(let i=0;i<8;i++){
    const x=.354+i*.064,y=.945-.066*((i-4)/4)**2;
    for(const delta of [-.086,.078]){
      c.block([x,y+delta,.617],[.035,.133,.018],'#291e1a',c.matte,.006,[0,0,-.034]);
    }
  }
  for(const side of [-1,1])for(let i=0;i<9;i++){
    const theta=(i-4)*.154;
    c.block([.67+side*.41*cos(theta),.468+.407*sin(theta),.591],[.071,.029,.019],dark,c.matte,0,[0,0,side*theta*.274]);
  }
  c.block([.673,.47,.625],[.517,.303,.019],'#f2edeb',c.matte,.008);
  c.block([.673,.466,.633],[.466,.007,.009],'#767471');
  c.block([.668,.144,.615],[.017,.11,.015],'#dd4103');
  startingHandle(c);
}
export function hood(c:Joinery){
  cast(c,[[.017,1.129],[.111,1.341],[.562,1.356],[.82,1.538],[1.249,1.35],[1.407,1.149],[1.415,1.029],[1.126,1.09],[.931,1.25],[.731,1.259],[.254,1.218]],-.013,.877,orange,.027);
  c.line(c.matte,[[.63,1.39,.454],[.83,1.508,.454],[1.202,1.355,.452],[1.357,1.226,.448]],.013,12,false,'#ff7b32');
  c.pipe([1.124,1.202,.458],.095,.035,'#c63408',c.matte,face);
  bolt(c,1.124,1.207,.486,.056);
  c.block([.328,1.388,.043],[.292,.017,.399],ivory);
  for(let i=0;i<4;i++)c.block([.244+.049*i,1.398,.043],[.017,.004,.293],dark);
}
export function guide(c:Joinery){
  const blade=[[-2.207,.539],[-2.318,.557],[-2.382,.605],[-2.391,.693],[-2.357,.769],[-2.286,.805],[-2.178,.815],[-1.733,.821],[-1.033,.819],[-.478,.809],[.091,.783],[.19,.727],[.202,.608],[.048,.554],[-.694,.535]];
  cast(c,blade,-.13,.052,'#d7d4d0',.009,c.brass);
  // Individual links follow the nose instead of a static printed border.
  for(let n=0;n<36;n++){
    const x=-2.244+n*.0628;
    for(const dir of [-1,1]){
      const y=dir===1?.836-.02*((x+1.559)/1.495)**2:.519+.022*((x+1.187)/1.34)**2;
      c.block([x,y,-.132],[.061,.026,.076],dark,c.brass,0,[0,0,(x+1)*-.026*dir]);
      if(n%2===0)c.block([x+.019,y+.017*dir,-.121],[.037,.031,.061],grey,c.brass,0,[0,0,-.339]);
      c.pipe([x-.015,y,-.089],.007,.014,chrome,c.brass,face,1,6);
    }
  }
  for(let i=0;i<11;i++){
    const a=PI*i/10;
    c.block([-2.26-.156*sin(a),.679+.148*cos(a),-.13],[.052,.033,.074],dark,c.brass,0,[0,0,a]);
  }
  for(const x of [-2.239,-1.944]){
    c.pipe([x,.687,-.088],.019,.009,grey,c.brass,face);
    c.pipe([x,.687,-.081],.012,.011,ivory,c.brass,face);
  }
  c.block([.149,.69,-.143],[.295,.22,.102],dark,c.brass,.036);
}
