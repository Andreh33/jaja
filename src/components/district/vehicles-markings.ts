import { DoubleSide, MeshBasicMaterial, MeshStandardMaterial, type Material, type MeshPhysicalMaterial } from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { type Coachwork, type XYZ, mix, TAU, cosine, sine, points } from './vehicles-kit';
import { type Measures, type Finishes, carbon, ends, nickel, piano, SIDES, silver } from './vehicles-body';

function transfer(c:Coachwork,key:string,draw:(ctx:CanvasRenderingContext2D)=>void,w:number,h:number,lit=false) {
  return c.studio.material('vehicle/mark/'+key,()=>{
    const map=c.studio.texture('veh/'+key,w,h,draw);
    return new MeshStandardMaterial({
      map,side:DoubleSide,roughness:.36,metalness:.1,alphaTest:.39,
      emissive:lit?'#ffffff':'#000000',emissiveMap:lit?map:null,emissiveIntensity:.23,
    });
  });
}
function decals(c:Coachwork,m:Measures,roof=false){
  return c.studio.material('vehicle/livery/'+m.golf+(roof?'/roof':''),()=>{
    const map=c.studio.photo(m.golf?'/district/brands/autoescuela-agora.webp':'/district/brands/autos-rs-montijo.webp');
    if(roof)return new MeshBasicMaterial({map,alphaTest:.321,side:DoubleSide,toneMapped:false});
    return new MeshStandardMaterial({map,alphaTest:.417,roughness:.653,metalness:.031,envMapIntensity:.22,side:DoubleSide,emissiveMap:map,emissive:'#ffffff',emissiveIntensity:.124});
  });
}

// Licence plates carry the shop branding instead of a private vehicle number.
export function plates(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  const {golf,face}=m;
  const plaque=transfer(c,'plate/'+golf,ctx=>{
    ctx.fillStyle='#eeeef2';ctx.fillRect(0,0,640,136);
    ctx.strokeStyle='#11151c';ctx.lineWidth=7;
    ctx.beginPath();ctx.roundRect(3.5,3.5,633,129,12);ctx.stroke();
    ctx.fillStyle='#084296';ctx.fillRect(8,7,67,122);
    ctx.fillStyle='#ffd867';
    for(let i=0;i<12;i++){
      const a=TAU*i/12;
      ctx.beginPath();ctx.arc(41+22*cosine(a),40+22*sine(a),2.6,0,TAU);ctx.fill();
    }
    ctx.fillStyle='#ffffff';ctx.font='600 43px Arial';ctx.textAlign='center';ctx.fillText('E',41,114);
    if(golf){
      ctx.fillStyle='#18191d';ctx.font='bold 104px Arial';ctx.fillText('ÁGORA',347,111);
    }
    ctx.fillStyle='#817e7c';ctx.beginPath();ctx.arc(99,69,4.4,0,TAU);ctx.moveTo(615,69);ctx.arc(611,69,4.4,0,TAU);ctx.fill();
  },640,136);
  for(const end of ends){
    const y=end>0?(golf?.599:.424):(golf?.718:.713);
    const x=face(end,0,y,end===1?.061:.051)[0];
    const w=golf?.635:.61,h=w*.212;
    if(!road)c.mesh(f.trim,new RoundedBoxGeometry(.039,h+.018,w+.022,1,.009),[x-.021*end,y,0],[0,0,0],[1,1,1],piano);
    c.patch(plaque,1,1,(u,v)=>[x,y+(v-.5)*h,end*(.5-u)*w]);
    if(!golf){
      c.patch(decals(c,m),1,1,(u,v)=>[x+end*.002,y+(v-.5)*.084,end*((.5-u)*.458-.029)]);
    }
  }
}

function label(c:Coachwork, key:string, value:string, typeface:string, background:string, color:string){
  return transfer(c,key,ctx=>{
    ctx.fillStyle=background;ctx.fillRect(0,0,384,146);
    ctx.font=typeface;ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle=color;
    ctx.fillText(value,192,79,340);
  },384,146);
}

export function badges(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  const {face,golf}=m;
  for(const end of ends){
    const y=end===1?(golf?.802:.866):(golf?.937:.998);
    const center=face(end,0,y,end===1?(golf?.041:.039):.032);
    const r=golf?.091:.077;
    const project=(u:number,v:number,offset=0):XYZ=>[
      center[0]+end*(offset-(golf?.04:.27)*v*r),y+v*r*(golf?1:.415),-end*u*r
    ];
    const fill=(mat:Material,inside:number,outside:number,offset:number,hex:string)=>{
      c.patch(mat,road?16:36,1,(u,v)=>project(mix(inside,outside,v)*cosine(u*TAU),mix(inside,outside,v)*sine(u*TAU),offset),true,hex);
    };
    fill(f.trim,.001,1.12,-.001,piano);
    fill(f.bright,.862,1,.003,golf?'#dce4ef':'#c6daee');
    if(!road)c.patch(f.bright,36,3,(u,v)=>project((.918+.089*v)*cosine(u*TAU),(.918+.089*v)*sine(u*TAU),.006+.002*sine(v*Math.PI)),true,'#e1e6e9');
    fill(f.trim,.001,.885,.005,golf?'#090d12':'#124485');
    if(golf){
      const strokes=[
        [[-.414,.836],[0,.044],[.414,.836]],
        [[-.875,.317],[-.438,-.62],[-.032,-.011],[.032,-.011],[.438,-.62],[.875,.317]],
      ];
      for(const path of strokes)for(let i=0;i<path.length-1;i++){
        const [x0,y0]=path[i],[x1,y1]=path[i+1];
        const dy=y1-y0,dx=x1-x0,L=Math.hypot(dx,dy);
        c.patch(f.bright,1,1,(u,v)=>project(mix(x0,x1,u)+(v-.5)*.173*dy/L,mix(y0,y1,u)-(v-.5)*.173*dx/L,.008),true,silver);
      }
    } else if(!road){
      const mark=label(c,'ford','Ford','italic 700 133px Georgia','transparent','#f5f9ff');
      c.patch(mark,2,2,(u,v)=>project((u-.5)*1.32,(v-.5)*1.38,.009));
    }
  }
  if(!road && !golf){
    const card=transfer(c,'kuga-card',ctx=>{
      ctx.fillStyle='#f9f8f3';ctx.fillRect(0,0,492,337);
      ctx.fillStyle='#0c243d';ctx.fillRect(6,6,480,325);
      ctx.fillStyle='#fa4350';ctx.fillRect(8,51,476,4);
      ctx.fillStyle='white';ctx.font='600 25px Arial';ctx.textAlign='center';
      ctx.fillText('AUTOS RS  ·  MONTIJO',246,38);
      ctx.font='bold 48px Arial';ctx.fillText('FORD KUGA',246,115);
      ctx.fillStyle='#7390ab';ctx.fillRect(28,139,438,71);
      ctx.fillStyle='#263444';ctx.fillRect(28,210,438,34);
      ctx.fillStyle='#eef4f7';
      ctx.beginPath();ctx.moveTo(119,208);ctx.lineTo(126,176);ctx.lineTo(159,178);
      ctx.lineTo(192,147);ctx.lineTo(284,146);ctx.lineTo(327,175);ctx.lineTo(375,187);ctx.lineTo(379,210);ctx.fill();
      for(const x of [173,322]){
        ctx.fillStyle='#15223a';ctx.beginPath();ctx.arc(x,210,24,0,TAU);ctx.fill();
        ctx.fillStyle='white';ctx.beginPath();ctx.arc(x,210,14,0,TAU);ctx.fill();
      }
      ctx.fillStyle='white';ctx.font='600 19px Arial';ctx.fillText('Vehículos de ocasión',246,283);
      ctx.fillRect(122,301,248,3);
    },492,337,true);
    c.patch(card,3,3,(u,v)=>[.973-.151*v,1.128+.187*v,.58-.241*u-.038*v],false);
    c.patch(f.trim,4,2,(u,v)=>m.top(.449-.031*v,.639+.073*u,-.006),false,'#639949');
    c.patch(f.bright,3,2,(u,v)=>m.top(1.116+.044*v,.34+.123*u,-.006),false,'#b7d4ee');
  }
  if(!road && !golf){
    for(let i=0;i<4;i++){
      const letter='KUGA'[i];
      const name=label(c,'rear/'+letter,letter,'500 141px Arial','transparent','#e2e7e8');
      c.patch(name,2,2,(u,v)=>face(-1,(u-.5)*.115+(i-1.5)*.122,.876+(v-.5)*.074,.016));
    }
  }
  if(!road&&golf){
    const badge=label(c,'r-line','R ˗','italic 900 133px Arial','transparent','#f7f9fc');
    c.patch(badge,4,1,(u,v)=>face(1,.373-.119*u,.771+.043*v,.032));
    const word=label(c,'rear/golf','GOLF','bold 108px Arial','transparent','#333b46');
    c.patch(word,3,2,(u,v)=>face(-1,(u-.5)*.205-.485,.751+(v-.5)*.077,.019));
  }
}

// Side projection of the school's vinyl. One UV field runs across the
// rear quarter, body and sill. This prevents z-fighting between decals and
// the sharply curved steel around the rear wheel.
function vinyl(c:Coachwork,paint:Material){
  const map=c.studio.texture('veh/stripes',1536,640,ctx=>{
    ctx.scale(.75,.83333333);
    ctx.fillStyle='white';ctx.fillRect(0,0,2048,768);
    ctx.scale(2048/3.5,-768/1.5);ctx.translate(2.25,-1.5);
    const blue=ctx.createLinearGradient(-1.73,1.396,-1.719,.776);
    blue.addColorStop(0,'#00a7f8');
    blue.addColorStop(.581,'#00a4ff');
    blue.addColorStop(1,'#00a5ff');
    const patch=(fill:string|CanvasGradient,commands:string)=>{
      ctx.fillStyle=fill;
      ctx.fill(new Path2D(commands));
    };
    // Each ribbon follows the shoulder of the arch in a single path. The
    // white edge of the fender flare is left clear of the lower blue ink.
    patch(blue,'M -2.164 .866 Q -2.118 1.273 -1.867 1.461 C -1.655 1.272 -1.553 1.133 -1.356 1.009 Q -1.029 .686 -.741 .593 C -.308 .444 .785 .469 1.116 .372 L 1.116 .268 L -.957 .387 L -1.261 .49 L -1.536 .805 L -1.947 .841 Z');
    patch('#014999','M -2.169 .846 Q -2.113 1.157 -1.978 1.351 C -1.731 1.109 -1.583 .995 -1.341 .891 Q -1.098 .641 -.818 .524 C -.398 .387 .621 .412 1.116 .315 L 1.116 .267 C .238 .317 -.687 .392 -1.088 .459 L -1.311 .579 L -1.537 .794 L -1.97 .837 Z');
    patch('#8e29b1','M -1.115 .443 C -.77 .389 .397 .344 .707 .269 L -1.114 .264 Z');
    patch('#571074','M -1.115 .387 C -.68 .324 .145 .318 .708 .269 L -1.117 .263 Z');
    patch('#ffffff','M -1.09 .443 C -.694 .387 .437 .337 .719 .264 L .701 .277 C .222 .355 -.712 .399 -1.099 .462 Z');
  });
  (paint as MeshPhysicalMaterial).map=map;
  const b=c.batch(paint);
  for(let i=0;i<b.position.length;i+=3){
    const j=i/3*2;
    const x=b.position[i],y=b.position[i+1];
    b.uv[j]=Math.min(1,Math.max(0,(x+2.25)/3.5));
    b.uv[j+1]=Math.min(1,Math.max(0,y/1.5));
  }
}

export function schoolLivery(c:Coachwork,m:Measures,f:Finishes){
  const {side}=m;
  const mark=decals(c,m);
  const roofMark=decals(c,m,true);
  vinyl(c,f.shell);
  for(const d of SIDES){
    c.patch(mark,28,12,(u,v)=>{
      const x=-.036+d*(u-.5)*1.633;
      return side(x,mix(.578,.889,v)-x*.036,d,.009);
    },d<0);
  }
  // Trapezoidal instructor's roof crown. Print the same mark on both
  // broad faces and a learner plate at the narrow end of each side.
  const plate=transfer(c,'learner',ctx=>{
    ctx.fillStyle='#003b83';ctx.beginPath();ctx.roundRect(0,0,240,240,16);ctx.fill();
    ctx.fillStyle='white';ctx.font='bold 220px Arial';ctx.textAlign='center';ctx.fillText('L',113,201);
  },240,240,true);
  const white=c.paint('sign','#e6e8ed',.031,.574);
  const x=-.851,y=1.733;
  c.mesh(f.trim,new RoundedBoxGeometry(.348,.029,1.192,2,.017),[x,y,0],[0,0,0],[1,1,1],carbon);
  const point=(u:number,v:number,d:number,extra=0):XYZ=>[x+d*(mix(.162,.064,v)+extra),y+.015+v*.186,(.5-u)*mix(1.16,1.061,v)*d];
  for(const end of ends){
    c.patch(white,2,2,(u,v)=>point(u,v,end));
    c.patch(roofMark,4,2,(u,v)=>point(mix(.043,.766,u),mix(.105,.893,v),end,.004));
    c.patch(plate,2,2,(u,v)=>point(mix(.795,.966,u),mix(.094,.909,v),end,.004));
    c.patch(white,2,2,(u,v)=>[x+(u-.5)*mix(.324,.128,v),y+.015+.186*v,end*mix(.58,.5305,v)],end<0);
    c.line(f.bright,points(4,u=>point(u,1,end)),.008,4,false,nickel);
  }
  c.mesh(white,new RoundedBoxGeometry(.138,.018,1.072,1,.009),[x,y+.204,0]);
}
