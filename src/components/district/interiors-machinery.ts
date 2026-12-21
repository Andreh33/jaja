import {
  Group, MeshBasicMaterial, MeshStandardMaterial, PlaneGeometry,
} from 'three';
import type { Workshop } from './studio';
import { Joinery } from './interiors-shared';
import { smooth, TAU, type XYZ } from './vehicles-kit';
import { bolt, grip, engine, cowl, hood, guide } from './machinery-parts';
import { randomSequence } from './street';

const {PI,sin,cos}=Math;
const orange='#fc530c', dark='#222326', rubber='#343133', grey='#62646a', chrome='#b9bdc2', ivory='#f3f1e7';
const face:XYZ=[PI/2,0,0];
const id='05-maquinaria';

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
