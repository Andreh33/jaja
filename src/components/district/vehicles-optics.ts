import { DoubleSide, MeshStandardMaterial, type Material } from 'three';
import { type Coachwork, type XYZ, mix, PI, TAU, cosine, sine, smooth, profile, points } from './vehicles-kit';
import { type Measures, type Finishes, half, nickel, piano, SIDES, silver } from './vehicles-body';

type Mould=(u:number,v:number,raise?:number)=>XYZ;

// A contour starts at the centre of the bumper and wraps round the wing.
// This gives the lenses, running lights and their gaskets the same curvature.
function wrap(m:Measures,end:number,d:number){
  return (station:number,y:number,raise=0):XYZ=>{
    const band=.8;
    const x=end*(half-Math.max(0,station-band));
    const top=m.belt(x);
    const rim=m.side(x,Math.min(top,y),d);
    const p=station<=band?m.face(end,rim[2]*(station/band),y):rim;
    const angle=Math.min(1,station/band)**3*.69+smooth((station-band)/.218)*(PI/2-.69);
    const rise=Math.max(0,y-top);
    p[0]+=end*(cosine(angle)*raise-.44*rise);
    p[1]=y;
    p[2]+=d*(sine(angle)*raise-.18*rise);
    return p;
  };
}

function rim(c:Coachwork,mat:Material,shape:Mould,depth:number,thickness:number,hex:string,steps=22){
  const outline=[
    ...points(steps,u=>shape(u,0,depth)),
    ...points(4,v=>shape(1,v,depth)).slice(1),
    ...points(steps,u=>shape(1-u,1,depth)).slice(1),
    ...points(4,v=>shape(0,1-v,depth)).slice(1,-1),
  ];
  c.line(mat,outline,thickness,steps*2+10,true,hex);
}

function circle(c:Coachwork,mat:Material,shape:Mould,x:number,y:number,rx:number,ry:number,inner:number,raise:number,hex:string){
  c.patch(mat,20,1,(u,v)=>{
    const r=mix(inner,1,v);
    return shape(x+rx*cosine(u*TAU)*r,y+ry*sine(u*TAU)*r,raise);
  },true,hex);
}

// The glass follows the sheet metal, while the projector barrels point
// almost straight ahead. Their optical axes do not follow the sweep of the wing.
function headlights(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  const {golf}=m;
  const low=profile(golf?
    [[0,.729],[.153,.722],[.703,.733],[.918,.751],[1,.783]]:
    [[0,.747],[.102,.743],[.597,.786],[.87,.827],[.953,.863],[1,.911]]);
  const high=profile(golf?
    [[0,.857],[.28,.892],[.643,.923],[.844,.941],[.958,.938],[1,.914]]:
    [[0,.784],[.162,.891],[.352,.97],[.765,1.048],[.935,1.066],[1,1.026]]);
  for(const d of SIDES){
    const skin=wrap(m,1,d);
    const lamp:Mould=(u,v,r=0)=>{
      const s=golf?mix(.355+v*.071,.97+.126*v,u):mix(.469+.033*v,1.013+.059*v,u);
      const y=mix(low(u),high(u),v);
      return skin(s,y,.008+r);
    };
    c.patch(f.gloss,road?15:31,road?4:9,lamp,d>0);
    if(!road){
      rim(c,f.trim,lamp,.002,.009,'#0d1013',24);
      rim(c,f.bright,lamp,.006,.0037,'#777e8a',24);
      c.patch(f.bright,30,7,(u,v)=>lamp(.032+u*.932,mix(.166,.887,v),.006),d>0,'#2c343e');
      // Baffles behind each lamp pick up the sky differently from the piano black reflector.
      for(let i=0;i<16;i++) {
        const dx=.074+.055*i;
        c.patch(f.bright,1,2,(u,v)=>lamp(dx+u*.011+v*.024,.181+v*.687,.008),d>0,'#484b51');
      }
    }
    const lowerGuide=(u:number)=>golf?.183+.034*u:.119+.163*(1-smooth(u/.179));
    const guide=(u:number,v:number)=>lamp(.027+.929*u,lowerGuide(u)+v*(road?.094:.057),.021);
    c.patch(f.lamp,road?14:32,1,guide,d>0);
    if(golf){
      c.patch(d>0?f.signal:f.bright,18,1,(u,v)=>lamp(.168+u*.653,.038+v*.067,.014),d>0,'#767b86');
      if(!road){
        for(let i=0;i<14;i++){
          c.patch(f.bright,1,1,(u,v)=>lamp(.145+i*.05+.019*u,.065+.083*v,.015),d>0,i%3===0?'#ab866e':silver);
        }
      }
    }else{
      c.patch(f.lamp,6,1,(u,v)=>lamp(.023+.042*v+.119*u*u,lowerGuide(0)+u*.54,.021),d>0);
    }
    for(const middle of (golf?[.312,.71]:[.389,.712])){
      if(road){
        circle(c,f.lamp,lamp,middle,.61,.039,.127,.002,.032,silver);
        continue;
      }
      const rx=golf?.139:.146;
      const reflector:Mould=(u,v,offset=0)=>{
        const lift=golf?.326+.536*v:.21+.64*v;
        const inset=(1-smooth(v/.27)+smooth((v-.82)/.18))*(golf?.201:.244);
        const edge=Math.pow(Math.abs(2*u-1),3);
        const x=middle+rx*(2*u-1)*(1-inset)+(golf?.024:.036)*(v-.5);
        // Keep the lens apertures level even as the lens narrows to a
        // point. The secondary reflector sits closer to the outer wing.
        const lateral=(x-middle)/(high(middle)-low(middle));
        const skew=(golf?.039:.123)*lateral;
        return lamp(x,lift+.038*edge-skew,.011+offset);
      };
      c.patch(f.bright,7,5,reflector,d>0,golf?'#6e7177':'#9aa3ae');
      c.patch(f.trim,7,4,(u,v)=>reflector(.058+u*.877,.054+v*.892,.004),d>0,piano);
      c.line(f.bright,[
        reflector(.044,.749,.009),reflector(.046,.252,.009),reflector(.146,.119,.009),
        reflector(.74,.096,.009),reflector(.866,.178,.009),reflector(.933,.839,.009),
      ],golf?.004:.0045,13,false,'#dfe6f3');
      if(golf){
        circle(c,f.bright,reflector,.478,.571,.253,.393,.02,.009,'#6d747f');
        circle(c,f.gloss,reflector,.478,.571,.225,.346,.01,.012,'#ffffff');
        circle(c,f.bright,reflector,.478,.571,.135,.196,.01,.014,'#3f556a');
        circle(c,f.lamp,reflector,.438,.671,.063,.072,.01,.018,'#ffffff');
        c.patch(f.bright,4,2,(u,v)=>reflector(.154+.694*u,.776+v*.127,.019),d>0,'#bcc4cf');
        c.patch(f.lamp,3,2,(u,v)=>reflector(.694+.163*u+.05*v,.196+v*.589,.019),d>0);
      }else{
        for(let i=0;i<2;i++)for(let j=0;j<2;j++){
          c.patch(f.bright,3,3,(u,v)=>reflector(.109+i*.412+u*.361,.132+j*.384+v*.326,.009+.003*sine(v*PI)),d>0,'#8e9ba8');
          c.patch(f.bright,3,2,(u,v)=>reflector(.135+i*.413+u*.306,.18+j*.384+v*.238,.012+.003*sine(u*PI)),d>0,'#465766');
          c.patch(f.bright,3,2,(u,v)=>reflector(.151+i*.413+u*.278,.242+j*.384+v*.167,.016+.003*sine(u*PI)),d>0,'#94aec4');
          c.patch(f.led,2,1,(u,v)=>reflector(.164+i*.413+u*.195,.311+j*.384+v*.086,.02),d>0);
        }
      }
    }
    if(!road) {
      // A restrained, optically clear outer lens catches the long overhead
      // strips without erasing the individual light cells underneath.
      const lens=c.studio.material('vehicle/outer-lens',()=>new MeshStandardMaterial({
        color:'#65717a',metalness:.517,roughness:.064,transparent:true,
        opacity:.146,envMapIntensity:1.75,side:DoubleSide,depthWrite:false,
      }));
      c.patch(lens,26,6,(u,v)=>lamp(.007+u*.984,.019+v*.961,.006+.038*Math.pow(sine(PI*u)*sine(PI*v),.64)),d>0);
    }
  }
}

// Pitch is fixed in metres. The surrounding frame curves inwards at the
// bottom of the grille, clipping its outer cells instead of stretching them.
function honeycomb(c:Coachwork,f:Finishes,mid:Mould,span:(v:number)=>number,road:boolean) {
  const horizontal=.069,vertical=.0858;
  const corners=[[1,0],[.5,1],[-.5,1],[-1,0],[-.5,-1],[.5,-1],[1,0]];
  for(let row=0;row<11;row++){
    const y=.067+row*vertical;
    const k=(row%2)*1.5;
    for(let i=-3;i<=3;i++){
      const z=horizontal*(i*3+k);
      if(Math.abs(z)>span(y)-.063)continue;
      const polygon=(u:number,v:number,raise:number)=>{
        const id=Math.round(u*6);
        const a=corners[id][0],b=corners[id][1];
        const py=Math.max(.014,Math.min(.986,y+vertical*v*b));
        const px= Math.max(.02,Math.min(.98,.5+(z+a*horizontal*v)/(2*span(py))));
        return mid(px,py,raise);
      };
      c.patch(f.bright,6,1,(u,v)=>polygon(u,.828+v*.176,.012+.003*v),false,road?'#686f76':'#6d747a');
      if(!road) {
        c.patch(f.trim,6,1,(u,v)=>polygon(u,.828,.001+v*.012),false,'#232629');
        c.patch(f.bright,6,1,(u,v)=>polygon(u,.965+v*.037,.015-.002*v),false,'#999a9a');
      }
    }
  }
  for(const d of SIDES)for(let i=0;i<5;i++){
    const y=.067+vertical*(2*i+1);
    const x0=horizontal*(Math.floor(((span(y)-.064)/horizontal)/3)*3+.478);
    c.patch(f.trim,6,2,(u,v)=>{
      const py=y+(v-.5)*.043;
      const z=mix(x0,span(py)-.012,u);
      return mid(.5+d*.5*z/span(py),py,.011+.008*sine(PI*v));
    },d>0,'#383d43');
  }
  if(!road){
    const lens:Mould=(u,v,r=0)=>mid(.5+.063*u,.871+.14*v,.024+r);
    circle(c,f.gloss,lens,0,0,.625,.628,.001,.004,piano);
    circle(c,f.bright,lens,0,0,.253,.251,.003,.008,'#939ba4');
    circle(c,f.gloss,lens,0,0,.211,.207,.003,.011,piano);
    circle(c,f.bright,lens,-.084,.061,.061,.052,.001,.015,silver);
  }
}

function grille(c:Coachwork,m:Measures,f:Finishes,road:boolean){
  const {face,golf}=m;
  const zSpan=profile(golf?[[0,.37],[1,.437]]:[[0,.401],[.076,.483],[.625,.627],[.753,.643],[.924,.557],[1,.482]]);
  const mid:Mould=(u,v,r=0)=>{
    const a=2*u-1;
    const z=zSpan(v)*a;
    const y=golf?mix(.733,.858,v):mix(.398,.781,v)-Math.pow(a,4)*(.037*v-.009);
    return face(1,z,y,.012+r);
  };
  c.patch(f.dark,road?14:30,road?7:16,mid,true,'#07090e');
  if(!golf)honeycomb(c,f,mid,zSpan,road);
  rim(c,f.gloss,mid,.003,golf?.008:.018,piano,road?10:21);
  if(golf){
    for(const v of [.196,.643]){
      c.patch(f.bright,18,1,(u,w)=>mid(u,v+.076*w,.017),true,v<.3?silver:'#606a73');
    }
    if(!road)for(let i=0;i<=12;i++){
      c.patch(f.trim,1,3,(u,v)=>mid(i*.077+.025+.009*u,v,.006),true,'#171c22');
    }
  }else{
    rim(c,f.bright,mid,.011,.009,'#85878b',road?10:25);
  }

  const chin:Mould=(u,v,r=0)=>{
    const span=golf?.613-.148*v+.008*sine(PI*v):.722-.176*v;
    return face(1,span*(u*2-1),mix(golf?.282:.247,golf?.521:.383,v),.018+r);
  };
  c.patch(f.trim,24,7,chin,true,'#030507');
  if(!road){
    rim(c,f.trim,chin,.002,.013,piano);
    for(let i=1;i<12;i++){
      c.patch(f.dark,1,5,(u,v)=>chin(i/12+.004*(u-.5),v,.006),true,'#191a1c');
    }
    for(let i=0;i<(golf?4:3);i++){
      c.patch(f.trim,22,2,(u,v)=>chin(u,.104+i*(golf?.23:.332)+v*.039,.013+sine(PI*v)*.007),true,'#27292b');
    }
  }
  for(const d of SIDES) {
    const skin=wrap(m,1,d);
    const vent:Mould=(u,v,r=0)=>{
      const inner=golf?.693-v*.128-.009*sine(PI*v):.537+.089*v+.024*sine(PI*v);
      const outer=golf?.888+.016*sine(PI*v):.938+.033*sine(PI*v);
      const z=mix(inner,outer,u);
      const y=golf?mix(.343,.508,v)+u*.018:mix(.274,.493,v)+.091*u*v;
      return skin(z,y,.007+r);
    };
    c.patch(f.dark,road?5:12,road?3:7,vent,d>0,'#090d14');
    if(!golf&&!road){
      c.patch(f.gloss,15,4,(u,v)=>vent(u,.401*v,.006),d>0);
      c.patch(f.bright,13,1,(u,v)=>vent(u,.414+.051*v,.029),d>0,'#7c7f84');
      c.patch(f.gloss,16,2,(u,v)=>skin(.492+.433*u,.365+.038*v+.051*u,.034+.011*sine(PI*v)),d>0);
      c.patch(f.bright,16,1,(u,v)=>skin(.493+.43*u,.402+.011*v+.051*u,.033),d>0,'#555963');
      const flap=points(22,t=>skin(.593+.045*cosine(TAU*t),.494+.048*sine(TAU*t),.006));
      c.line(f.trim,flap.slice(0,-1),.0025,22,true,'#141921');
    }
    if(!road) {
      rim(c,f.trim,vent,.002,golf?.011:.015,piano,11);
      for(const row of [.22,.601]){
        c.patch(f.bright,14,2,(u,v)=>vent(u,row+.058*v,.013+sine(PI*v)*.004),d>0,row>.6&&golf?silver:'#343841');
      }
      if(golf){
        c.patch(f.bright,7,3,(u,v)=>vent(.655+.239*u,.662+.246*v,.018+.003*sine(v*PI)),d>0,'#595957');
        for(let i=0;i<5;i++)c.patch(f.bright,1,1,(u,v)=>vent(.666+i*.046+.029*u,.681+.194*v,.022),d>0,i%2===0?'#b8b8b8':'#848593');
        circle(c,f.bright,vent,.773,.82,.057,.061,.001,.025,'#d7c6ba');
      }else{
        circle(c,f.bright,vent,.798,.777,.108,.151,.001,.008,'#545659');
        circle(c,f.gloss,vent,.798,.777,.103,.119,.001,.012,piano);
        circle(c,f.bright,vent,.798,.777,.087,.107,.001,.017,'#9b9997');
        circle(c,f.lamp,vent,.776,.79,.026,.067,.001,.02,'#dedede');
      }
      for(const z of [.365,.69]){
        const outline=points(16,t=>skin(z+.014*cosine(TAU*t),.613+.014*sine(TAU*t),.002));
        c.line(f.trim,outline.slice(0,-1),.0025,16,true,'#5a5f64');
      }
    }
    c.patch(f.gloss,20,2,(u,v)=>skin(u*.902,.257+u*u*.028+.022*v,.022),d>0);
    if(!road){
      c.patch(f.bright,20,1,(u,v)=>skin(u*.893,.256+u*u*.028+.009*v,.025),d>0,golf?nickel:'#474d59');
      if(golf) {
        const cap=(u:number,v:number)=>skin(.562+.091*u+.018*v,.657+.037*v+.005*u,.002);
        rim(c,f.trim,cap,.001,.0016,'#666870',9);
      }
    }
  }
}

function taillights(c:Coachwork,m:Measures,f:Finishes,road:boolean) {
  const {face,golf}=m;
  const bottom=profile(golf?
    [[0,.883],[.12,.845],[.43,.843],[.821,.86],[1,.894]]:
    [[0,.973],[.162,.916],[.551,.898],[.823,.926],[1,.964]]);
  const upper=profile(golf?
    [[0,.991],[.116,1.027],[.694,1.055],[1,1.027]]:
    [[0,1.02],[.176,1.039],[.682,1.097],[.936,1.082],[1,1.06]]);
  const redCrystal=c.paint('ruby','#ffffff',.22,.195);
  const led=c.studio.material('vehicle/taillight',()=>new MeshStandardMaterial({
    color:'#fff1d2',emissive:'#ff3b0d',emissiveIntensity:1.438,side:DoubleSide,
  }));
  for (const d of SIDES) {
    const skin=wrap(m,-1,d);
    const glass:Mould=(u,v,r=0)=>{
      const lo=golf?.329+.023*v:.24+.06*v;
      const hi=golf?1.188-.04*v:1.285-.142*v;
      return skin(mix(lo,hi,u),mix(bottom(u),upper(u),v),.017+r);
    };
    c.patch(redCrystal,road?14:33,road?3:6,glass,d<0,'#750520');
    rim(c,f.trim,glass,.001,.012,'#22171a',road?10:21);
    c.patch(redCrystal,road?12:28,road?2:6,(u,v)=>glass(.023+.956*u,.05+.881*v,.006),d<0,'#bb0821');
    const strip=(u:number,v:number,t=0)=>glass(.096+u*.851,.547+v*.252+.063*sine(PI*u),.011+t);
    c.patch(f.red,road?14:28,2,strip,d<0);
    if(!road) {
      c.patch(led,28,1,(u,v)=>strip(u,.192+.311*v,.004),d<0);
      if(golf){
        c.patch(f.stop,11,2,(u,v)=>glass(.036+.129*v+.694*u,.251+v*.122,.01),d<0);
        c.patch(f.stop,10,2,(u,v)=>glass(.774+v*.107+.081*u,(.202+.479*v),.009),d<0);
        c.patch(f.reverse,7,2,(u,v)=>glass(.047+.233*u,.104+.136*v,.013),d<0);
        c.patch(d>0?f.signal:f.bright,10,1,(u,v)=>glass(.354+.357*u,.103+.12*v,.013),d<0,nickel);
      }else{
        c.patch(f.red,13,2,(u,v)=>glass(.614+.117*u-.093*v*v,.134+.541*v,.012),d<0);
        c.patch(led,4,6,(u,v)=>glass(.653+.039*u-.102*v*v,.166+.469*v,.014),d<0);
        c.patch(f.reverse,7,1,(u,v)=>glass(.191+.328*u,.19+.143*v,.013),d<0);
      }
      const seam=golf?.327:.375;
      c.line(f.trim,points(6,u=>glass(seam-.018*u,u,.019)),.006,6,false,'#240812');
      for(let i=0;i<32;i++) {
        const x=.033+.0297*i;
        c.patch(redCrystal,1,1,(u,v)=>glass(x+.007*u,.439+v*.070,.012),d<0,'#ff5537');
      }
    }
    const reflector:Mould=(u,v,r=0)=>skin(golf?.524+.304*u+.044*v:.754+.069*u+.01*v,golf?.469+.037*v+.043*u:.513+.157*v,.011+r);
    c.patch(redCrystal,11,2,reflector,d<0,'#8e041c');
    if(!road) {
      rim(c,f.trim,reflector,0,.005,piano,10);
      c.patch(f.red,9,1,(u,v)=>reflector(.021+.948*u,.37+v*.202,.003),d<0);
    }
    // Rear valance, diffuser and twin-walled exhaust housings.
    const apron:Mould=(u,v,r=0)=>skin(.937*u,mix(m.floor+.015,golf?.369:.459,v)+(.034*v*u*u),.012+r);
    c.patch(f.trim,20,4,apron,d<0,golf?'#262933':'#15191f');
    if(!road) {
      c.line(f.gloss,points(20,u=>apron(u,1,.005)),.012,19);
      c.patch(f.bright,16,2,(u,v)=>apron(.97*u,.812+.067*v,.008),d<0,'#545d68');
      for(let i=0;i<3;i++){
        const s=(golf?.105:.153)*(i+.76);
        c.patch(f.gloss,1,3,(u,v)=>apron(s,.067+.587*v,.009+u*.037),d>0);
      }
      const z=d*(golf?.631:.66),y=golf?.261:.324;
      const port:Mould=(u,v,r=0)=>{
        const rx=golf?.098:.127,ry=golf?.051:.057;
        const sq=(x:number)=>Math.sign(x)*Math.abs(x)**.642;
        const a=u*TAU;
        return [face(-1,z,y,.044+r)[0],y+sq(sine(a))*ry*v,z+sq(cosine(a))*rx*v];
      };
      c.patch(f.dark,26,1,(u,v)=>port(u,v,.014),false,piano);
      c.patch(f.bright,26,3,(u,v)=>port(u,.793+.21*v,.018+.005*sine(PI*v)),false,silver);
      c.patch(f.bright,26,1,(u,v)=>port(u,1,mix(.017,-.09,v)),false,'#5f6670');
      for(const z of [.286,.699])c.line(f.trim,points(16,t=>skin(z+.012*cosine(TAU*t),.505+.012*sine(TAU*t),.003)),.0024,18,false,'#666870');
    }
  }
  if(!road) {
    const latch=points(12,u=>face(-1,(u-.5)*.51,.814+.019*sine(PI*u),.006));
    c.line(f.trim,latch,.012,16,false,piano);
    c.line(f.bright,points(14,u=>face(-1,(u-.5)*.555,.826+.026*sine(PI*u),.018)),.007,15,false,silver);
  }
  c.patch(f.gloss,20,2,(u,v)=>face(-1,(u-.5)*1.462,.574+.018*v+.025*(2*u-1)**2,.007),false);
}

export function lights(c:Coachwork,m:Measures,f:Finishes,road:boolean) {
  headlights(c,m,f,road);
  grille(c,m,f,road);
  taillights(c,m,f,road);
}
