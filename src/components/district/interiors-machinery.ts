import {
  ExtrudeGeometry, Group, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry, Shape,
} from 'three';
import type { Workshop } from './studio';
import { flat, Joinery, unit } from './interiors-shared';
import { smooth, TAU, type XYZ } from './vehicles-kit';
import { randomSequence } from './street';

const {PI,sin,cos}=Math;
const orange='#fc530c', dark='#222326', rubber='#343133', grey='#62646a', chrome='#b9bdc2', ivory='#f3f1e7';
const face:XYZ=[PI/2,0,0];
const id='05-maquinaria';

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
function bolt(c:Joinery,x:number,y:number,z:number,r=.031){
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
function grip(c:Joinery){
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
function engine(c:Joinery){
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
function cowl(c:Joinery){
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
function hood(c:Joinery){
  cast(c,[[.017,1.129],[.111,1.341],[.562,1.356],[.82,1.538],[1.249,1.35],[1.407,1.149],[1.415,1.029],[1.126,1.09],[.931,1.25],[.731,1.259],[.254,1.218]],-.013,.877,orange,.027);
  c.line(c.matte,[[.63,1.39,.454],[.83,1.508,.454],[1.202,1.355,.452],[1.357,1.226,.448]],.013,12,false,'#ff7b32');
  c.pipe([1.124,1.202,.458],.095,.035,'#c63408',c.matte,face);
  bolt(c,1.124,1.207,.486,.056);
  c.block([.328,1.388,.043],[.292,.017,.399],ivory);
  for(let i=0;i<4;i++)c.block([.244+.049*i,1.398,.043],[.017,.004,.293],dark);
}
function guide(c:Joinery){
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
function label(s:Workshop,p:Group,x:number,y:number,z:number,w:number,h:number,tag:string){
  const ink=s.material('label-05/'+tag,()=>new MeshBasicMaterial({
    transparent:true,depthWrite:false,alphaTest:.1,
    map:s.texture('part-number/'+tag,768,132,ctx=>{
      ctx.textAlign='center';ctx.textBaseline='middle';
      ctx.fillStyle=tag==='120 Mark II'?'#272629':'#102968';
      ctx.font='bold 110px Arial';ctx.fillText(tag,384,72,686);
      if(tag==='Husqvarna'){
        ctx.lineWidth=7;ctx.strokeStyle='#102968';
        ctx.beginPath();ctx.roundRect(21,27,64,78,15);ctx.stroke();
        ctx.font='bold 54px Arial';ctx.fillText('H',53,71,47);
        for(let i=0;i<3;i++)ctx.fillRect(27+i*22,11,7,18);
      }
    }),
  }));
  s.animatedPaint.add(ink);
  const surface=s.mesh(p,s.geometry('plane',()=>new PlaneGeometry()),ink,x,y,z);
  surface.scale.set(w,h,1);
}
function machine(s:Workshop,frame:Group){
  const build=(name:string,draw:(c:Joinery)=>void)=>{
    const material=new Joinery(s,'05/'+name);
    draw(material);
    const group=s.group(frame);
    material.attach(group,true);
    return group;
  };
  build('motor',engine);
  const top=build('hood',hood);
  const front=build('brake',grip);
  const reel=build('starter',cowl);
  const rail=build('bar',guide);
  label(s,rail,-1.286,.674,-.087,1.036,.189,'Husqvarna');
  label(s,reel,.687,.539,.656,.478,.116,'Husqvarna');
  label(s,reel,.726,.402,.654,.322,.086,'120 Mark II');
  // Four separate fasteners float out of the side cover in the exploded illustration.
  const screws=build('bolts',c=>{
    for(const [x,y] of [[.348,.788],[.994,.782],[.363,.257],[.944,.237]]){
      c.pipe([x,y,.557],.013,.111,chrome,c.brass,face);
      bolt(c,x,y,.619,.023);
    }
  });
  const sequence:[Group,XYZ,number][]=[
    [screws,[.343,.08,1.075],0],
    [reel,[.167,.032,.682],.088],
    [top,[.164,.337,-.031],.234],
    [front,[-.46,.086,.196],.354],
    [rail,[-.818,-.071,.019],.413],
  ];
  let last=0,progress=0;
  s.turns.push(t=>{
    const goal=s.action(id);
    const dt=Math.max(0,Math.min(.1,t-last));last=t;
    progress+=Math.max(-dt*1.03,Math.min(dt*1.03,goal-progress));
    for(const [part,axis,offset] of sequence){
      const amount=smooth((progress-offset)/.565);
      part.position.set(...axis).multiplyScalar(amount);
    }
    const a=smooth(progress);
    frame.rotation.y=-.143-.511*a;
    frame.rotation.x=.066+.091*a;
    frame.position.set(-.237+.56*a,1.106+.097*a,.358-.263*a);
  });
}

function retailWall(s:Workshop,p:Group){
  // The actual Montijo shop uses horizontal silver tracks, pale oak and orange product guards.
  const c=new Joinery(s,'05/wall');
  const green='#1b3d2c';
  const plinth='#e1ca9f';
  for(const dir of [-1,1]){
    const x=dir<0?-3.436:2.833;
    c.block([x,1.462,-1.567],[1.804,2.911,.111],'#dbd8cb');
    for(let n=0;n<19;n++){
      c.block([x,.139+n*.144,-1.493],[1.799,.133,.036],ivory);
      c.block([x,.21+n*.144,-1.481],[1.794,.007,.012],grey,c.brass);
    }
    c.block([x,2.785,-1.448],[1.764,.255,.088],'#163272');
    c.block([x,.184,-1.281],[1.836,.325,.639],plinth);
    c.block([x,.038,-1.265],[1.837,.067,.623],green);
    for(let a=0;a<3;a++){
      const y=.402+a*.783;
      c.block([x,y,-1.136],[1.864,.039,.693],plinth);
      c.block([x,y,-.799],[1.847,.023,.011],chrome,c.brass);
      for(const sign of [-1,1])c.block([x+sign*.736,y-.132,-1.459],[.025,.227,.072],chrome,c.brass);
      c.block([x+.024,y+.241,-1.111],[.582,.362,.273],orange,c.matte,.056);
      c.block([x-.549,y+.219,-1.089],[.712,.136,.096],'#fb620e',c.matte,.029);
      c.line(c.matte,[[x-.053,y+.057,-.913],[x-.079,y+.504,-.941],[x+.03,y+.563,-1.227],[x+.041,y+.387,-1.292]],.031,15,false,rubber);
      c.line(c.matte,[[x+.287,y+.334,-1.099],[x+.593,y+.257,-1.099],[x+.635,y+.089,-1.099],[x+.238,y+.072,-1.099]],.035,12,false,orange);
      c.pipe([x+.098,y+.178,-.968],.111,.036,dark,c.matte,face);
      c.block([x+.115,y+.184,-.93],[.159,.088,.017],ivory);
      for(let z=0;z<5;z++){
        c.block([x+.02+z*.035,y+.328,-.959],[.014,.087,.021],rubber);
        c.block([x+.044+z*.023,y+.199,-.917],[.013,.018,.013],grey);
      }
      c.block([x+.091,y+.384,-.939],[.197,.038,.049],rubber,c.matte,0,[0,0,-.483]);
      c.block([x-.489,y+.161,-1.052],[.615,.013,.046],'#d4400a');
      c.block([x+.228,y+.092,-.948],[.067,.07,.063],grey,c.matte,.012);
      c.block([x+.429,y+.331,-1.109],[.226,.022,.063],rubber,c.matte,.007,[0,0,-.255]);
      c.block([x-.107,y+.173,-.961],[.067,.112,.02],rubber,c.matte,.008);
      c.block([x+.069,y+.447,-1.115],[.326,.073,.238],orange,c.matte,.019,[0,0,-.104]);
      c.block([x+.517,y+.246,-1.097],[.032,.073,.048],rubber,c.matte,.011);
      c.block([x-.232,y+.385,-1.118],[.036,.27,.198],rubber,c.matte,.009,[0,0,.261]);
      c.block([x+.616,y-.046,-.781],[.279,.106,.019],ivory);
      for(let j=0;j<3;j++)c.block([x+.603,y-.017-.024*j,-.767],[.182-j*.026,.009,.009],grey);
    }
    s.text(p,x,2.794,-1.398,1.465,.198,'Husqvarna',ivory,'700 119px Arial');
    s.shadow(p,x,.008,-1.194,3.257,1.43);
  }
  // Sales counter. Satin steel edge and a continuous band of local signage.
  c.block([-.301,.446,.411],[5.344,.857,1.738],green,c.matte,.046);
  c.block([-.301,.149,.428],[5.184,.297,1.759],'#24382a');
  c.block([-.301,.927,.404],[5.536,.151,1.921],plinth,c.matte,.025);
  c.block([-.301,.834,1.303],[5.398,.064,.086],chrome,c.brass);
  c.block([-.301,.806,1.317],[5.34,.023,.071],'#fff4d8',c.lit);
  for(let n=0;n<46;n++)c.block([-2.864+n*.114,.481,1.281],[.071,.606,.047],n%4?'#264334':'#354c33');
  c.block([-.313,.472,1.341],[3.548,.571,.069],ivory,c.matte,.021);
  const plate=s.material('05-front',()=>new MeshBasicMaterial({map:s.photo('/district/brands/05-maquinaria.webp'),transparent:true,depthWrite:false,alphaTest:.023}));
  s.animatedPaint.add(plate);
  s.mesh(p,s.geometry('plane',()=>new PlaneGeometry()),plate,-.313,.475,1.382).scale.set(3.144,.437,1);
  s.shadow(p,-.372,.015,.447,7.37,3.11);
  s.shadow(p,.413,1.005,.34,4.117,1.656,.86);
  c.attach(p);
}
function timber(s:Workshop,p:Group){
  const rng=randomSequence(136);
  const rings=s.texture('05-timber',256,256,ctx=>{
    ctx.fillStyle='#c69559';ctx.fillRect(0,0,256,256);
    for(let i=0;i<50;i++){
      ctx.strokeStyle=i%3?'#a5662855':'#eec18f88';ctx.lineWidth=.5+rng()*1.613;
      ctx.beginPath();
      for(let j=0;j<=96;j++){
        const a=TAU*j/96,r=2.908*i+.737*sin(5*a)+.849*cos(6*a)+rng()*.64;
        ctx.lineTo(117+r*cos(a),122+r*sin(a));
      }
      ctx.stroke();
    }
  });
  const bark=s.material('05-timber',()=>new MeshStandardMaterial({
    map:rings,roughness:.877,bumpMap:rings,bumpScale:.0015,
  }));
  s.animatedPaint.add(bark);
  const c=new Joinery(s,'05/timber');
  for(const [x,y,z,sz] of [[-3.57,.313,.541,.338],[-3.063,.284,.699,.298],[-3.343,.86,.454,.26],[2.685,.32,.721,.321],[3.233,.294,.532,.297]]){
    const piece=s.group(p,x,y,z);piece.rotation.x=PI*.5;
    s.tube(piece,0,0,0,sz,1.129,bark,1,24);
    for(let i=0;i<28;i++){
      const a=i/28*TAU;
      c.block([x+sin(a)*sz,y+cos(a)*sz,z],[sz*.242,.024+rng()*.027,1.102+rng()*.037],['#573a29','#7a4829','#8f6237','#442d22'][Math.floor(rng()*4)],c.matte,0,[0,0,-a]);
    }
    s.shadow(p,x,.012,z,1.153,2.43);
  }
  c.attach(p);
}

export function machinery(s:Workshop,p:Group){
  retailWall(s,p);
  timber(s,p);
  const frame=s.group(p,-.237,1.106,.358);
  frame.scale.setScalar(.94);
  machine(s,frame);
}
