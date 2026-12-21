import * as T from "three";
import {workshop,type Kiln,carbon,leather,rubber,webbing,metal,enamel,energy,charge,cloth,glass,lamp,ivory,H} from "./figures/kiln";
import {glazes} from "./figures";
import type {Avatar} from "./controls";

const palm='#24282b',nubuck='#454747',crease='#0f1114',slate='#343c42',buckle='#b27443', baffle='#7f715a';
type XYZ=[number,number,number];

function finger(w:Kiln,hand:T.Bone,i:number,sign:number){
 const isThumb=i===0;
 const length=[.076,.084,.093,.088,.073][i];
 const r=[.014,.0118,.0116,.0113,.0108][i];
 const x=[-.039,-.035,-.011,.012,.035][i]*sign;
 const y=[.046,.102,.107,.099,.085][i];
 const z=[-.011,.001,.002,.001,-.004][i];
 const segments:T.Bone[]=[];
 let root=hand,offset=y;
 for(let j=0;j<3;j++){
  const bend=w.bone(root,"flexor "+i+"."+j,j?0:x,offset,j?0:z);
  const a=length*[.425,.318,.257][j],d=r*(1-j*.064);
  w.lathe(bend,j===0?palm:nubuck,leather,[0,0,0],[
   [-d*.78,0,0],[-d*.58,d*.78,d*.74],[.001,d,d*1.03],[a*.31,d*1.02,d],
   [a*.67,d*.99,d*.95],[a,d*.97,d*.89],[a+.006,d*.61,d*.63],[a+.0082,0,0]
  ],[0,0,0],14,.79);
  w.puck(bend,crease,rubber,[0,a*.6,-.0048],[d*.84,a*.333,d*.65],[0,0,0],12,.75);
  if(j<2){
   w.puck(bend,j?palm:slate,carbon,[0,a*.29,.0072],[d*.88,a*.346,d*.55],[0,0,0],16,.58);
   for(const v of [.64,.77,.9]){
    w.puck(bend,crease,webbing,[0,a*v,.0081],[d*.86,.0012,.00245],[0,0,0],12,.72);
   }
  }else if(i===1||isThumb)w.puck(bend,baffle,leather,[0,a*.64,.008],[d*.7,.005,.002],[0,0,0],10,.54);
  segments.push(bend);root=bend;offset=a;
 }
 return (close:number,spread:number,point:number)=>{
  const t=close*(i===1?1-point:1);
  const [a,b,c]=segments;
  if(isThumb){
   a.rotation.set(-.31-t*.69,sign*-.8,sign*(.79+.41*spread-.55*t),'ZXY');
   b.rotation.set(-.14-t*.55,-.15*sign,-.36*sign);
   c.rotation.x=-.24-t*.52;
  }else{
   a.rotation.set(-.073-t*(.65+i*.096),sign*(i-2)*.066,sign*(2.14-i)*(.064+.099*spread),'ZXY');
   b.rotation.x=-.08-t*1.46;
   c.rotation.x=-.08-t*.86;
  }
 }
}

function mitt(w:Kiln,paint:string,sign:number,kind:number){
 const arm=w.bone(w.rig,sign>0?"Pulso":"Restauración");
 const hand=w.bone(arm,'Muñeca');
 w.lathe(arm,paint,cloth,[0,0,0],[
  [-.426,.078,.073,.02*sign,0],[-.238,.068,.071],[-.166,.066,.059,.006,-.007,.014],
  [-.148,.067,.068,.004,0,.011],[-.125,.063,.057,.003,0,-.013],[-.114,.061,.061,.004,0,-.012],
  [-.074,.052,.054,.001,0,.011],[-.062,.056,.055,.001,0,.006],[-.042,.045,.045],[-.037,0,0]
 ],[0,0,0],24,.91);
 w.lathe(arm,crease,webbing,[0,0,0],[
  [-.105,.063,.063],[-.101,.065,.065],[-.077,.059,.059],[-.073,.057,.057]
 ],[0,0,0],24);
 w.lathe(arm,nubuck,leather,[0,0,0],[
  [-.068,0,0],[-.059,.052,.053],[-.051,.053,.054],[-.035,.051,.046],[-.024,.047,.045],[-.02,.04,.038],[.008,.037,.031],[.02,0,0]
 ],[0,0,0],28);
 w.puck(arm,palm,rubber,[0,-.036,0],[.054,.015,.05],[0,0,0],32);
 w.puck(arm,buckle,metal,[0,-.045,0],[.055,.0022,.051],[0,0,0],32);
 w.puck(arm,paint,enamel,[0,-.026,0],[.0545,.0031,.051],[0,0,0],32);
 w.puck(arm,crease,rubber,[0,-.086,.059],[.028,.018,.009],[0,0,0],20,.39);
 for(let i=0;i<5;i++){
  w.puck(arm,i===kind?ivory:baffle,i===kind?lamp:metal,[(i-2)*.008,-.086,.069],[.0024,.008,.0013],[0,0,-.21],8,.46);
 }
 w.lathe(hand,palm,leather,[0,0,0],[
  [-.021,0,0],[-.015,.034,.028],[.003,.036,.031],[.027,.043,.033],
  [.05,.048,.03,-.002*sign,0],[.077,.048,.026,0,0,.004],[.095,.045,.02,-.003*sign,0,.003],[.106,.037,.014,-.006*sign,0],[.113,0,0]
 ],[0,0,0],26,.81);
 w.oval(hand,nubuck,leather,[-.031*sign,.039,-.014],[.022,.035,.02],[-.22,0,.3*sign]);
 w.oval(hand,crease,rubber,[.004*sign,.058,-.017],[.038,.036,.016]);
 w.puck(hand,nubuck,leather,[.002*sign,.052,.022],[.036,.039,.009],[0,0,.06*sign],22,.63);
 for(let i=-1;i<=1;i++)w.bar(hand,baffle,webbing,[i*.016,.03,.032],[i*.022,.088,.026],.00081);
 const face:XYZ=[H-.112,0,.035*sign];
 const disk=(r:number,z:number,shade:string,coat:number,h=.002)=>w.puck(hand,shade,coat,[0,.047,z],[r,h,r],face,44);
 disk(.029,.032,crease,rubber,.005);
 disk(.0262,.036,buckle,metal);
 disk(.0241,.038,slate,carbon);
 disk(.0207,.0385,crease,glass);
 w.hoop(hand,paint,energy,[0,.047,.0405],.0188,.00165,face,44);
 w.hoop(hand,baffle,metal,[0,.047,.0412],.013,.00067,face,32);
 for(let j=0;j<18;j++){
  const a=j*Math.PI/9;
  w.puck(hand,j%3===0?ivory:slate,j%3===0?lamp:metal,[Math.cos(a)*.0155,.047+Math.sin(a)*.0155,.0415],[.0016,.00051,.00065],[.014,0,a],8,.46)
 }
 w.puck(hand,ivory,charge,[0,.047,.042],[.004,.00075,.004],face,8,.35);
 for(let i=0;i<4;i++){
  const x=(i-1.5)*sign;
  w.oval(hand,crease,carbon,[x*.0226,.092-Math.max(0,i-1)*.006,.018],[.012,.013,.008],[-.32,0,-.06*x],16);
  w.puck(hand,slate,metal,[x*.0226,.094-Math.max(0,i-1)*.006,.025],[.006,.0053,.00195],[0,0,0],10,.61);
 }
 for(const s of [-1,1])w.puck(hand,nubuck,leather,[.038*s,.056,.012],[.009,.028,.012],[.02,.43*s,0],12,.62);
 const digits=Array.from({length:5},(_,i)=>finger(w,hand,i,sign));
 return {arm,hand,digits};
}

/** First-person rig. Actual joints are rendered by the main scene, but occupy
 * the last opaque pass so a wall within arm's reach cannot clip the glove. */
export function gauntlets(camera:T.PerspectiveCamera,avatar:Avatar,mobile:boolean){
 const paint=glazes[avatar.color].color;
 const w=workshop(mobile);
 const arms=[mitt(w,paint,-1,avatar.kind),mitt(w,paint,1,avatar.kind)];
 const cast=w.fire(2.42);
 cast.root.name='Guantes de campo';
 cast.root.traverse(node=>{
  if(node instanceof T.Mesh){
   node.layers.set(2);node.castShadow=false;node.receiveShadow=true;node.frustumCulled=false;
   // Compress clip depth, preserving per-finger hidden surface removal.
   const m=node.material as T.MeshStandardMaterial;
   m.onBeforeCompile=((prev)=>function(shader,renderer){
    prev.call(m,shader,renderer);
    shader.vertexShader=shader.vertexShader.replace('#include <project_vertex>',
     '#include <project_vertex>\n gl_Position.z=mix(-gl_Position.w,gl_Position.z,.024);');
   })(m.onBeforeCompile);
   m.customProgramCacheKey=()=> 'first-view-01';
  }
 });
 cast.root.renderOrder=20;
 cast.tint.value.set(paint);
 camera.layers.enable(2);camera.parent!.add(cast.root);
 let pressing=0,lift=0,flight=0,returning=0,held=0,raised=0,greet=0;
 let gait=0,walk=0;
 const {max,sin,min,tan}=Math,damp=T.MathUtils.damp;
 return {
  update(dt:number,time:number,visible:boolean,load:number,shot:number,repair:number,carry:boolean,wave:number,flying:boolean,swimming:boolean,speed:number,air:boolean){
   cast.root.visible=visible;cast.root.position.copy(camera.position);cast.root.quaternion.copy(camera.quaternion);
   if(!visible){raised=0;return}
   const active=max(shot>0?.9:0,carry?1:0,load>=0?.58+.42*load:0);
   pressing=damp(pressing,active,active?16:9,dt);
   held=damp(held,carry?1:0,11,dt);
   returning=damp(returning,repair>0?1:0,14,dt);
   lift=damp(lift,air?.95:0,7,dt);
   flight=damp(flight,flying?1:0,7,dt);
   walk=damp(walk,min(speed/5,1.35)*(air?0:1),7,dt);
   raised=damp(raised,1,6,dt);
   greet=damp(greet,wave>0?1:0,13,dt);
   gait+=min(speed*2.15,13)*dt;
   const blast=shot>0?sin(Math.PI*max(0,1-shot/.28)):0;
   const mend=repair>0?sin((1-repair/.51)*Math.PI):0;
   const power=max(load,blast,mend,held*.59);
   cast.pulse.value=.075+.82*power;
   if(returning>.26)cast.tint.value.set('#86ffdb');else cast.tint.value.set(paint);
   const portrait=camera.aspect<.94;
   const depth=portrait?.46:.448;
   const fieldY=depth*tan(camera.fov*Math.PI/360);
   const fieldX=fieldY*Math.min(1.65,camera.aspect);
   const size=Math.min(1.08,fieldX/(portrait?.236:.33));
   const bob=sin(time*2.26)*.005+walk*.005*sin(gait*2);
   for(let i=0;i<arms.length;i++){
    const {arm,hand,digits}=arms[i],s=i?1:-1;
    const pulse=i?pressing:Math.max(returning,.48*pressing*held);
    const signal=i?0:greet;
    const salute=signal*sin(time*11);
    const act=max(pulse,signal);
    const running=sin(gait)*walk*s;
    const paddle=swimming?sin(time*4.6+s*1.6):0;
    const a=act*(portrait?.59:.39)+flight*.165+lift*.07;
    const y=-((portrait?1.18:1.174)-a)-(i?0:portrait?.026:.09)+running*.087+paddle*.19+signal*(portrait?.25:.36)+.184*flight+max(blast,mend)*.085;
    arm.position.set(
     s*fieldX*((portrait?.665:.72)-act*.198+flight*.15+salute*.108+running*.034),
     fieldY*(y-.66*(1-raised))+bob,
     -depth+size*(.077*running-.085*pulse-.143*blast-.05*mend-.069*flight+.121*paddle));
    arm.scale.setScalar(size);
    arm.rotation.set(-.83+.28*signal-.29*flight,-s*(.22+.26*pulse),s*(.51-.22*signal+.18*salute),'YXZ');
    hand.rotation.set(.22-.34*flight-.2*pulse+.26*signal+.06*paddle,-s*(.25+.32*act-.44*signal),s*(.06*running+.22*salute),'ZXY');
    const curl=max(.015,min(1,.57+.17*walk-.41*pulse-.55*signal-.39*flight-.19*lift+.23*held));
    for(const f of digits)f(curl,Math.min(1,act+.63*flight),i?pressing*.66:0);
   }
  },
  dispose:cast.dispose
 };
}
